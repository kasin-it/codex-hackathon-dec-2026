import { neon } from '@neondatabase/serverless'
import { validWorkspace } from './workspace.ts'
import { writeAtomic } from './atomic-file.ts'
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import nodemailer from 'nodemailer'
import { digest, type Lead, warsawDay } from './pipeline.ts'

export function deliveryKey(row:Lead){
  // A changed deadline must not create another alert for an already notified client.
  return digest([row.client?.id,row.call?.id??row.key])
}

export function receipt(dir:string, row:Lead){
  return join(dir,'delivery',deliveryKey(row)+'.json')
}

export function approvedMessage(row:Lead,revision:string,today:string){
  const {revision:stored, ...content}=row
  if(!row.draft||row.status!=='review'||row.reasons.length||!row.client?.email||
    stored!==revision||digest(content)!==revision)
    throw Error('Held, missing or changed draft')
  if((row.call && (row.call.deadline<=today||row.call.opens&&row.call.opens>today))||
    (row.signal?.expires&&row.signal.expires<=today)) throw Error('Outside application window')
  return {recipient:row.client.email,draft:row.draft}
}

export type Ledger={
  reserve:(id:string,revision:string,senderKey:string)=>Promise<boolean>
  accept:(id:string,providerId:string)=>Promise<void>
}

type History=Map<string,'reserved'|'accepted'>
export function cloudLedger(env:NodeJS.ProcessEnv=process.env){
  const {WATERFLOW_WORKSPACE:workspace,DATABASE_URL:url}=env
  if(env.WATERFLOW_STORAGE!=='cloud'||!validWorkspace(workspace)||!url?.trim())
    throw Error('Missing cloud configuration for delivery history')
  const sql=neon(url)
  return {
    async history(ids:string[]):Promise<History>{
      const rows=await sql`SELECT delivery_key, accepted_at IS NOT NULL AS accepted
        FROM public.waterflow_delivery WHERE workspace=${workspace} AND delivery_key=ANY(${ids}::text[])`
      return new Map(rows.map(row=>[row.delivery_key,row.accepted?'accepted':'reserved']))
    },
    async reserve(id:string,revision:string,senderKey:string){
      const rows=await sql`INSERT INTO public.waterflow_delivery (workspace,delivery_key,revision)
        SELECT ${workspace},${id},${revision}
        WHERE NOT EXISTS (SELECT 1 FROM public.waterflow_inquiry
          WHERE workspace=${workspace} AND sender_key=${senderKey} AND intent='opt-out')
        ON CONFLICT DO NOTHING RETURNING delivery_key`
      return rows.length===1
    },
    async accept(id:string,providerId:string){
      const rows=await sql`UPDATE public.waterflow_delivery SET accepted_at=now(),provider_id=${providerId}
        WHERE workspace=${workspace} AND delivery_key=${id} AND accepted_at IS NULL RETURNING delivery_key`
      if(rows.length!==1)throw Error('Missing delivery reservation')
    }
  }
}

function localLedger(dir:string,row:Lead):Ledger{
  const file=receipt(dir,row)
  const record={key:row.key,revision:row.revision,at:new Date().toISOString()}
  return {
    async reserve(){
      mkdirSync(join(dir,'delivery'),{recursive:true,mode:0o700})
      try{
        writeFileSync(file,JSON.stringify({...record,status:'reserved'}),{flag:'wx',mode:0o600})
        return true
      }catch(error){
        if((error as NodeJS.ErrnoException).code==='EEXIST')return false
        throw error
      }
    },
    async accept(_,messageId){
      writeAtomic(file,JSON.stringify({...record,status:'accepted',messageId}))
    }
  }
}

function localHistory(dir:string,ids:string[]):History{
  const path=join(dir,'delivery')
  let files:Set<string>
  try{files=new Set(readdirSync(path))}
  catch(error){
    if((error as NodeJS.ErrnoException).code==='ENOENT')return new Map()
    throw error
  }
  const history:History=new Map()
  for(const id of ids){
    if(!files.has(id+'.json'))continue
    // An interrupted exclusive write still owns the key.
    const raw=readFileSync(join(path,id+'.json'),'utf8')
    history.set(id,'reserved')
    try{if(JSON.parse(raw)?.status==='accepted')history.set(id,'accepted')}
    catch{ /* Leave incomplete receipts reserved. */ }
  }
  return history
}

function configuredCloud(env:NodeJS.ProcessEnv){
  if(env.WATERFLOW_STORAGE==='cloud')return cloudLedger(env)
  if(env.VERCEL||env.VERCEL_ENV)throw Error('Set WATERFLOW_STORAGE=cloud for hosted delivery history')
  if(env.WATERFLOW_STORAGE==='local')return
  if(env.WATERFLOW_STORAGE!==undefined||env.DATABASE_URL!==undefined||env.WATERFLOW_WORKSPACE!==undefined||
    env.BLOB_READ_WRITE_TOKEN!==undefined)
    throw Error('Set WATERFLOW_STORAGE explicitly to cloud or local for delivery history')
}

export async function deliveryHistory(rows:Lead[],dir?:string,env:NodeJS.ProcessEnv=process.env):Promise<History>{
  const cloud=configuredCloud(env)
  const ids=[...new Set(rows.map(deliveryKey))]
  if(!cloud)return localHistory(dir||env.WATERFLOW_DIR||'.waterflow',ids)
  const history=await cloud.history(ids)
  // The CLI also honors receipts from before the operator enabled cloud storage.
  if(dir)for(const [id,status] of localHistory(dir,ids))if(!history.has(id))history.set(id,status)
  return history
}

// Project onto public lead keys only. Keep provider IDs and client-derived keys private.
export async function attemptsByLead(rows:Lead[],dir?:string){
  const history=await deliveryHistory(rows,dir)
  const attempts:History=new Map()
  for(const row of rows){
    const state=history.get(deliveryKey(row))
    if(state)attempts.set(row.key,state)
  }
  return attempts
}

type Send=(email:string,draft:NonNullable<Lead['draft']>)=>Promise<string>
export async function deliverOnce(row:Lead,revision:string,send:Send,today:string,ledger:Ledger){
  const {recipient,draft}=approvedMessage(row,revision,today)
  const id=deliveryKey(row)
  if(!await ledger.reserve(id,revision,digest(['sender',recipient.toLowerCase()])))return null
  const messageId=await send(recipient,draft)
  await ledger.accept(id,messageId)
  return messageId
}

// Explicit directory only, including isolated simulations with cloud credentials in the environment.
export async function deliver(dir:string,row:Lead,revision:string,send:Send,today=warsawDay()){
  const messageId=await deliverOnce(row,revision,send,today,localLedger(dir,row))
  if(messageId===null)throw Error('Already attempted. Check the delivery record.')
  return messageId
}

export async function deliverConfigured(dir:string,row:Lead,revision:string,send:Send,today=warsawDay(),env:NodeJS.ProcessEnv=process.env){
  const cloud=configuredCloud(env)
  if(!cloud)return deliver(dir,row,revision,send,today)
  const local=localLedger(dir,row)
  // Acquire the global reservation first, then protect the old CLI directory too.
  const messageId=await deliverOnce(row,revision,send,today,{
    async reserve(id,rev,sender){
      if(localHistory(dir,[id]).has(id))return false
      return await cloud.reserve(id,rev,sender)&&await local.reserve(id,rev,sender)
    },
    async accept(id,provider){
      await cloud.accept(id,provider)
      await local.accept(id,provider)
    }
  })
  if(messageId===null)throw Error('Already attempted or opted out. Check the delivery record.')
  return messageId
}

export function resend(revision:string,env:NodeJS.ProcessEnv=process.env,request=fetch){
  const parsed=z.object({
    RESEND_API_KEY:z.string().trim().min(1), RESEND_FROM:z.email(), RESEND_REPLY_TO:z.email().optional()
  }).safeParse(env)
  if(!parsed.success)throw Error('Check RESEND_API_KEY, RESEND_FROM and optional RESEND_REPLY_TO')
  const {RESEND_API_KEY,RESEND_FROM,RESEND_REPLY_TO}=parsed.data
  return async(to:string,draft:NonNullable<Lead['draft']>)=>{
    const response=await request('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json',
        'Idempotency-Key':'waterflow/'+revision},
      body:JSON.stringify({from:RESEND_FROM,to:[to],reply_to:RESEND_REPLY_TO,subject:draft.subject,text:draft.text})
    }).catch(()=>{throw Error('Resend request failed. Check delivery history before retrying.')})
    if(!response.ok)throw Error('Resend HTTP '+response.status+'. Check delivery history before retrying.')
    const result=z.object({id:z.string().min(1)}).safeParse(await response.json().catch(()=>null))
    if(!result.success)throw Error('Missing Resend message ID. Check delivery history before retrying.')
    return result.data.id
  }
}
export function mailTransport(revision:string){
  const provider=process.env.WATERFLOW_MAIL_PROVIDER ??
    (process.env.RESEND_API_KEY!==undefined||process.env.RESEND_FROM!==undefined?'resend':'smtp')
  if(provider==='resend'){
    if(!process.env.RESEND_FROM||/@(?:[\w-]+\.)*resend\.dev$/i.test(process.env.RESEND_FROM))
      throw Error('Set RESEND_FROM to a verified sender before using a reviewed live draft')
    return resend(revision)
  }
  if(provider==='smtp')return smtp()
  throw Error('Expected WATERFLOW_MAIL_PROVIDER=resend or smtp')
}
export function smtp(){
  const env=z.object({SMTP_HOST:z.string().min(1), SMTP_USER:z.string().min(1), SMTP_PASS:z.string().min(1),
    SMTP_FROM:z.email(), SMTP_PORT:z.enum(['465','587']).default('465')}).parse(process.env)
  const transport=nodemailer.createTransport({host:env.SMTP_HOST,port:Number(env.SMTP_PORT),
    secure:env.SMTP_PORT==='465',requireTLS:true,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},
    disableFileAccess:true,disableUrlAccess:true})
  return async(to:string,draft:NonNullable<Lead['draft']>)=>{
    const result=await transport.sendMail({from:env.SMTP_FROM,to,...draft})
    if(!result.accepted.length)throw Error('No recipient accepted')
    return result.messageId
  }
}
