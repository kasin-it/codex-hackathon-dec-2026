import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { InboundInput } from './analyze.ts'

const mailbox=z.email().max(254).toLowerCase()
const envelope=z.object({
  from:mailbox, to:z.array(mailbox).max(100),
  subject:z.string().max(500).regex(/^[^\x00-\x1f\x7f]*$/u)
})
const eventData=envelope.extend({email_id:z.uuid(),created_at:z.iso.datetime({offset:true})})
const received=envelope.extend({
  id:z.uuid(), headers:z.record(z.string(),z.string()),
  text:z.string().nullish(), html:z.string().nullish(),
  authentication:z.object({dmarc:z.string().nullish()}).nullish(),
  reply_to:z.array(mailbox).nullish()
})

class TooLarge extends Error {}

// Bound both the webhook and the uncompressed API response, even for chunked bodies.
async function bytes(input:Request|Response,max:number){
  if(Number(input.headers.get('content-length'))>max)throw new TooLarge()
  const reader=input.body?.getReader()
  if(!reader)throw Error('Missing body')
  const chunks:Uint8Array[]=[]
  let total=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)return Buffer.concat(chunks,total)
    total+=value.byteLength
    if(total>max){
      await reader.cancel().catch(()=>{})
      throw new TooLarge()
    }
    chunks.push(value)
  }
}

// https://docs.svix.com/receiving/verifying-payloads/how-manual
// Verify the exact bytes before JSON parsing. Svix can supply two v1 signatures during rotation.
function authentic(headers:Headers,raw:Buffer,key:Buffer){
  const id=headers.get('svix-id'),timestamp=headers.get('svix-timestamp')
  if(!id||!/^[-\w]{1,128}$/.test(id)||!timestamp||!/^\d{10}$/.test(timestamp))return false
  if(Math.abs(Math.floor(Date.now()/1000)-Number(timestamp))>300)return false
  const signature=createHmac('sha256',key).update(id+'.'+timestamp+'.').update(raw).digest('base64')
  const expected=Buffer.from('v1,'+signature)
  return (headers.get('svix-signature')??'').split(' ').some(item=>{
    const value=Buffer.from(item)
    return value.length===expected.length&&timingSafeEqual(value,expected)
  })
}

function automatic(mail:z.infer<typeof received>){
  // Neither signed delivery nor a published address establishes sender identity or consent.
  if(mail.authentication?.dmarc?.toLowerCase()==='fail')return true
  if(mail.reply_to?.some(address=>address!==mail.from))return true
  if(/^(?:automatic reply|auto[- ]?reply|out of office|odpowiedź automatyczna|automatyczna odpowiedź|delivery status notification)(?:$|[\s:])/iu.test(mail.subject))return true
  return Object.entries(mail.headers).some(([name,value])=>{
    const field=name.trim().toLowerCase()
    if(/^(?:from|sender|reply-to|to|subject|return-path)$/.test(field)&&/[\r\n\0]/.test(value))return true
    if(field==='auto-submitted')return !/^no(?:;|$)/i.test(value.trim())
    if(field==='return-path')return !value.trim()||value.trim()==='<>'
    if(field==='content-type')return /^multipart\/report/i.test(value)
    if(field==='precedence')return /\b(?:bulk|list|junk|auto[-_]?reply)\b/i.test(value)
    return /^(?:list-id|list-unsubscribe|x-loop|x-autoreply|x-autorespond|x-auto-response-suppress)$/.test(field)
  })
}

async function plainText(mail:z.infer<typeof received>){
  let text=mail.text?.trim()
  if(!text&&mail.html){
    // Parse locally. Never load a remote image, link, raw MIME file or attachment.
    const {load}=await import('cheerio')
    const $=load(mail.html)
    $('script,style,template,noscript,svg,iframe,[hidden]').remove()
    $('br').replaceWith('\n')
    $('div,li,p,tr').append('\n')
    text=$('body').text().trim()
  }
  if(!text||text.length>32000||text.includes('\0'))return
  return text.replace(/\r\n?/g,'\n')
}

export async function receiveResend(request:Request,ingest:(input:InboundInput)=>Promise<unknown>,
  env:NodeJS.ProcessEnv=process.env,call:typeof fetch=fetch){
  const reply=(status:number)=>new Response(null,{status,headers:{'cache-control':'no-store'}})
  const secret=env.RESEND_WEBHOOK_SECRET?.trim(),apiKey=env.RESEND_INBOUND_API_KEY?.trim()
  const recipients=z.array(mailbox).min(1).safeParse(env.WATERFLOW_INBOUND_TO?.split(',').map(s=>s.trim()))
  if(!secret||!/^whsec_[A-Za-z0-9+/]{22,256}={0,2}$/.test(secret)||!apiKey||!recipients.success)return reply(503)
  const key=Buffer.from(secret.slice(6),'base64')
  let event:unknown
  try{
    const raw=await bytes(request,128*1024)
    if(!authentic(request.headers,raw,key))return reply(401)
    event=JSON.parse(raw.toString('utf8'))
  }catch(error){return reply(error instanceof TooLarge?413:400)}
  const hook=z.object({type:z.string(),data:z.unknown()}).safeParse(event)
  if(!hook.success)return reply(400)
  if(hook.data.type!=='email.received')return reply(200)
  const parsed=eventData.safeParse(hook.data.data)
  if(!parsed.success)return reply(400)
  const {email_id:id,from,created_at:receivedAt,subject}=parsed.data
  const to=parsed.data.to.find(address=>recipients.data.includes(address))
  const self=[...recipients.data,env.RESEND_FROM,env.RESEND_REPLY_TO]
  if(!to||self.some(s=>s?.trim().toLowerCase()===from)||
     /^(?:mailer-daemon|postmaster|no[-_.]?reply|do[-_.]?not[-_.]?reply|bounce)(?:\+[^@]*)?@/i.test(from))return reply(200)

  // email.received omits message text. Fetch only the signed ID with the separate read credential.
  try{
    const result=await call('https://api.resend.com/emails/receiving/'+id+'?html_format=cid',{
      method:'GET',headers:{Authorization:'Bearer '+apiKey},redirect:'error',signal:AbortSignal.timeout(8000)
    })
    if(!result.ok){await result.body?.cancel();return reply(502)}
    const mail=received.parse(JSON.parse((await bytes(result,1024*1024)).toString('utf8')))
    if(mail.id!==id||mail.from!==from||!mail.to.includes(to)||mail.subject!==subject)return reply(502)
    if(automatic(mail))return reply(200)
    const text=await plainText(mail)
    if(!text)return reply(200)
    // The durable ingest operation deduplicates id across legitimate retries and concurrent workers.
    await ingest({id,from,to,subject,text,receivedAt:new Date(receivedAt).toISOString()})
    return reply(200)
  }catch(error){
    // Permanent input limits are not retryable. Never expose API errors, body text or credentials.
    return reply(error instanceof TooLarge?200:503)
  }
}
