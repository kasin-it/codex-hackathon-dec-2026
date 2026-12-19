import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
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

export async function deliver(dir:string, row:Lead, revision:string, send:(email:string,draft:NonNullable<Lead['draft']>)=>Promise<string>, today=warsawDay()){
  const {recipient,draft}=approvedMessage(row,revision,today)
  const file=receipt(dir,row)
  mkdirSync(join(dir,'delivery'),{recursive:true,mode:0o700})
  if(existsSync(file))throw Error('Already attempted. Check the delivery record.')
  const record={key:row.key,revision,at:new Date().toISOString()}
  // Reserve before contacting the provider. Reconcile ambiguous timeouts manually.
  writeFileSync(file,JSON.stringify({...record,status:'reserved'}),{flag:'wx',mode:0o600})
  const messageId=await send(recipient,draft)
  writeFileSync(file,JSON.stringify({...record,status:'accepted',messageId}))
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
