import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import nodemailer from 'nodemailer'
import { digest, type Lead, warsawDay } from './pipeline.ts'

export function receipt(dir:string, row:Lead){
  // A changed deadline must not create another alert for an already notified client.
  return join(dir,'delivery',digest([row.client?.id,row.call?.id??row.key])+'.json')
}

export async function deliver(dir:string, row:Lead, revision:string, send:(email:string,draft:NonNullable<Lead['draft']>)=>Promise<string>, today=warsawDay()){
  const {revision:stored, ...content}=row
  if(!row.draft||row.status!=='review'||row.reasons.length||!row.client?.email||
    stored!==revision||digest(content)!==revision)
    throw Error('Held, missing or changed draft')
  if((row.call && (row.call.deadline<=today||row.call.opens&&row.call.opens>today))||
    (row.signal?.expires&&row.signal.expires<=today)) throw Error('Outside application window')
  const file=receipt(dir,row)
  mkdirSync(join(dir,'delivery'),{recursive:true,mode:0o700})
  if(existsSync(file))throw Error('Already attempted. Check the delivery record.')
  const record={key:row.key,revision,at:new Date().toISOString()}
  // Reserve before SMTP. An ambiguous timeout needs reconciliation, never an automatic retry.
  writeFileSync(file,JSON.stringify({...record,status:'reserved'}),{flag:'wx',mode:0o600})
  const messageId=await send(row.client.email,row.draft)
  writeFileSync(file,JSON.stringify({...record,status:'accepted',messageId}))
  return messageId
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
