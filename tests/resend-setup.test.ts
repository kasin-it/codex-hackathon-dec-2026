import assert from 'node:assert/strict'
import test from 'node:test'
import {checkResend,resendMode,testResend} from '../src/resend-setup.ts'
import {mailTransport} from '../src/delivery.ts'

const key={RESEND_API_KEY:'synthetic'}
const configured={...key,RESEND_FROM:'team@example.org'}
test('Resend distinguishes restricted keys, bad credentials and missing sender without sending',async()=>{
  assert.equal(resendMode({}),'unconfigured')
  assert.equal(resendMode(key),'test')
  assert.equal(resendMode({...key,RESEND_FROM:'other@resend.dev'}),'invalid')
  assert.equal(resendMode({...key,RESEND_FROM:'not an email'}),'invalid')
  assert.equal(resendMode(configured),'manual')
  const result=await checkResend(configured,async(url,init)=>{
    assert.equal(url,'https://api.resend.com/domains?limit=1')
    assert.equal(init?.method,'GET')
    assert.equal(init?.redirect,'error')
    return Response.json({name:'restricted_api_key',message:'private'},{status:401})
  })
  assert.deepEqual(result,{access:'restricted',mode:'manual'})
  assert.equal((await checkResend(configured,async()=>Response.json({name:'invalid_api_key'},{status:401}))).access,'unconfirmed')
})
test('Resend simulator is fixed to a synthetic email and never accepts a real lead address',async()=>{
  let posts=0
  const result=await testResend({...configured,RESEND_REPLY_TO:'other@example.org'},async(_,init)=>{
    posts++
    const body=JSON.parse(String(init?.body))
    assert.equal(body.from,configured.RESEND_FROM)
    assert.deepEqual(body.to,['delivered@resend.dev'])
    assert.equal(body.reply_to,undefined)
    assert.match(new Headers(init?.headers).get('idempotency-key')!,/^waterflow\/simulator-/)
    return Response.json({id:'simulator-id'})
  })
  assert.equal(result.status,'accepted')
  assert.equal(posts,1)
  await assert.rejects(testResend({}),/Missing/)
})
test('live delivery refuses the Resend simulator sender',t=>{
  const before=process.env
  process.env={...key,RESEND_FROM:'onboarding@resend.dev'}
  t.after(()=>{process.env=before})
  assert.throws(()=>mailTransport('revision'),/verified sender/)
})
