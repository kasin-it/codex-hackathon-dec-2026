import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import { receiveResend } from '../src/inbound/resend.ts'
import type { InboundInput } from '../src/inbound/analyze.ts'

const key=Buffer.from('local synthetic fixture material')
const env={
  RESEND_WEBHOOK_SECRET:'whsec_'+key.toString('base64'),RESEND_INBOUND_API_KEY:'synthetic-reader',
  WATERFLOW_INBOUND_TO:'research@example.org, leads@example.org',RESEND_FROM:'agent@example.org'
}
const id='198b297b-7451-4f4a-9fd8-86c6bc7232bc'
const created_at='2026-12-19T10:12:34.000Z'
const envelope={from:'Alice@example.net',to:['LEADS@example.org'],subject:'Budżet projektu'}
const event={type:'email.received',created_at,data:{...envelope,email_id:id,created_at}}
const mail={...envelope,id,headers:{from:'A. Example <Alice@example.net>','Auto-Submitted':'no'},
  text:'Dzień dobry,\r\nProszę o ofertę.',html:'<p>Unused HTML</p>',attachments:[{id:'unused'}]}

function webhook(payload:unknown=event,offset=0){
  const body=JSON.stringify(payload,null,2)
  const timestamp=String(Math.floor(Date.now()/1000)+offset)
  const msg='msg_synthetic'
  const signature=createHmac('sha256',key).update([msg,timestamp,body].join('.')).digest('base64')
  return new Request('https://example.org/inbound/resend',{method:'POST',body,headers:{
    'svix-id':msg,'svix-timestamp':timestamp,'svix-signature':'v1,rotating v1,'+signature,
    'Content-Type':'application/json'
  }})
}

function simulate(get:()=>Response=()=>Response.json(mail)){
  const messages:InboundInput[]=[],calls:{url:string,options?:RequestInit}[]=[]
  const run=(request:Request,settings:NodeJS.ProcessEnv=env)=>receiveResend(request,async input=>{
    messages.push(input)
  },settings,async (url,options)=>{
    calls.push({url:String(url),options})
    return get()
  })
  return {run,messages,calls}
}

test('signed raw bytes permit exactly one bounded read and submit a minimal plaintext message',async()=>{
  const {run,messages,calls}=simulate()
  const response=await run(webhook())
  assert.equal(response.status,200)
  assert.equal(response.headers.get('cache-control'),'no-store')
  assert.equal(await response.text(),'')
  assert.equal(calls.length,1)
  const {url,options}=calls[0]
  assert.equal(url,'https://api.resend.com/emails/receiving/'+id+'?html_format=cid')
  assert.equal(options?.method,'GET')
  assert.equal(options?.redirect,'error')
  assert.equal(new Headers(options?.headers).get('authorization'),'Bearer synthetic-reader')
  assert.deepEqual(messages,[{id,from:'alice@example.net',to:'leads@example.org',subject:envelope.subject,
    text:'Dzień dobry,\nProszę o ofertę.',receivedAt:created_at}])
})

test('signature validation fails closed on tampering, unsigned or stale requests and missing configuration',async()=>{
  const {run,messages,calls}=simulate()
  for(const name of ['svix-id','svix-timestamp','svix-signature']){
    const unsigned=webhook()
    unsigned.headers.delete(name)
    assert.equal((await run(unsigned)).status,401)
  }
  for(const seconds of [-600,600])assert.equal((await run(webhook(event,seconds))).status,401)
  const original=webhook()
  assert.equal((await run(new Request(original.url,{headers:original.headers,method:'POST',body:JSON.stringify(event)}))).status,401)
  for(const field of ['RESEND_WEBHOOK_SECRET','RESEND_INBOUND_API_KEY','WATERFLOW_INBOUND_TO']){
    assert.equal((await run(webhook(),{...env,[field]:'',RESEND_API_KEY:'sending-only'})).status,503)
  }
  assert.equal((await run(webhook(),{...env,WATERFLOW_INBOUND_TO:'*@example.org'})).status,503)
  assert.equal(calls.length+messages.length,0)
})

test('only allowlisted recipients and valid received message IDs can trigger a read',async()=>{
  const {run,messages,calls}=simulate()
  assert.equal((await run(webhook({...event,type:'email.sent'}))).status,200)
  for(const data of [{to:['other@example.org'],received_for:['leads@example.org']},{from:'AGENT@example.org'},
    {from:'research@example.org'},{from:'mailer-daemon@example.net'},{from:'no-reply@example.net'}]){
    assert.equal((await run(webhook({...event,data:{...event.data,...data}}))).status,200)
  }
  for(const data of [{email_id:'../redirect'},{subject:'inject\r\nbcc: b@example.net'},{subject:'a'.repeat(501)},
    {from:'Sender <malformed@example.net>'},{created_at:'unknown'}]){
    assert.equal((await run(webhook({...event,data:{...event.data,...data}}))).status,400)
  }
  const tooLarge=webhook({...event,extra:'a'.repeat(129*1024)})
  assert.equal((await run(tooLarge)).status,413)
  assert.equal(calls.length+messages.length,0)
})

test('automated mail, mismatching reply addresses and unsafe headers never enter research',async()=>{
  for(const change of [
    {headers:{'Auto-Submitted':'auto-replied'}},{headers:{'Precedence':'bulk'}},
    {headers:{'X-Loop':'yes'}},{headers:{'return-path':'<>'}},{headers:{'List-ID':'bulk'}},
    {headers:{'X-Auto-Response-Suppress':'All'}},{headers:{'content-type':'multipart/report; report-type=delivery-status'}},
    {headers:{'Reply-To':'sender@example.org\r\nBcc: other@example.org'}},{reply_to:['alias@example.com']},
    {authentication:{dmarc:'fail'}},{subject:'Automatyczna odpowiedź: urlop'}
  ]){
    const {run,messages}=simulate(()=>Response.json({...mail,...change}))
    const request=webhook({...event,data:{...event.data,subject:change.subject??mail.subject}})
    assert.equal((await run(request)).status,200)
    assert.equal(messages.length,0)
  }
})

test('HTML-only mail is reduced locally, no assets or attachments fetched, oversized and empty messages skipped',async()=>{
  const {run,messages,calls}=simulate(()=>Response.json({...mail,text:null,
    html:'<style>hidden</style><p>Projekt &amp; grant</p><script>hidden</script><img src="https://example.org/">'}))
  assert.equal((await run(webhook())).status,200)
  assert.equal(messages[0].text,'Projekt & grant')
  assert.equal(calls.length,1)
  for(const text of ['','\u0000','x'.repeat(32001),'x'.repeat(1024*1024)]){
    const fixture=simulate(()=>Response.json({...mail,text,html:null}))
    assert.equal((await fixture.run(webhook())).status,200)
    assert.equal(fixture.messages.length,0)
  }
})

test('mismatched API metadata, provider outages and failed durable storage ask for retry without disclosure',async()=>{
  for(const response of [Response.json({...mail,id:'198b297b-7451-4f4a-9fd8-86c6bc7232bd'}),
    Response.json({...mail,from:'other@example.net'}),Response.json({...mail,to:['other@example.org']}),
    Response.json({...mail,subject:'changed'}),new Response('private details',{status:429})]){
    const {run,messages}=simulate(()=>response)
    const result=await run(webhook())
    assert.equal(result.status,502)
    assert.equal(await result.text(),'')
    assert.equal(messages.length,0)
  }
  const result=await receiveResend(webhook(),async()=>{throw Error('private storage detail')},env,async()=>Response.json(mail))
  assert.equal(result.status,503)
  assert.equal(await result.text(),'')
})
