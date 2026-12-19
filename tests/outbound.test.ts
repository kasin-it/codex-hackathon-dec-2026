import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { deliver, receipt, resend } from '../src/delivery.ts'
import { findEmail } from '../src/enrich.ts'
import { buildQueue, inputSchema, profile, type Profile } from '../src/pipeline.ts'

const today = '2026-12-19'
const demo = inputSchema.parse(JSON.parse(readFileSync(new URL('../fixtures/demo.json', import.meta.url), 'utf8')))
const call = demo.calls.find(c => c.topics.includes('eurogrants'))!
const client = profile.parse({
  ...demo.clients[0], org: 'Sample Lab', contact: 'Anna Testowa', email: 'anna@example.org',
  role: 'Project lead', roleVerified: true, roleSource: 'https://example.org/staff/anna',
  permission: 'granted', purposes: ['alert'], consentRef: 'test-opt-in-42'
})
const alert = (p: Profile = client, opportunity = call) =>
  buildQueue({ clients: [p], signals: [], calls: [opportunity] }, [], today)[0]
const unexpected = async () => assert.fail('Unexpected transport call')
const resendEnv={RESEND_API_KEY:'fake',RESEND_FROM:'sender@example.org',RESEND_REPLY_TO:'replies@example.org'}
test('Resend receives only the explicitly reviewed plaintext email once',async t=>{
  const dir=directory(t),row=alert()
  let requests=0
  const send=resend(row.revision,resendEnv,async(url,init)=>{
    requests++
    assert.equal(url,'https://api.resend.com/emails')
    assert.equal(init?.method,'POST')
    assert.equal(init?.redirect,'error')
    const headers=new Headers(init?.headers)
    assert.equal(headers.get('Authorization'),'Bearer fake')
    assert.equal(headers.get('Idempotency-Key'),'waterflow/'+row.revision)
    assert.deepEqual(JSON.parse(String(init?.body)),{
      from:resendEnv.RESEND_FROM,to:[client.email],reply_to:resendEnv.RESEND_REPLY_TO,...row.draft
    })
    return Response.json({id:'accepted-test'})
  })
  await assert.rejects(deliver(dir,row,'wrong',send,today),/changed/)
  assert.equal(await deliver(dir,row,row.revision,send,today),'accepted-test')
  await assert.rejects(deliver(dir,row,row.revision,send,today),/Already attempted/)
  assert.equal(requests,1)
})
test('Resend refuses incomplete config and reserves an unconfirmed attempt without leaking the response',async t=>{
  assert.throws(()=>resend('rev',{RESEND_API_KEY:'fake'}),/RESEND_FROM/)
  const dir=directory(t),row=alert()
  const send=resend(row.revision,resendEnv,async()=>Response.json({error:'sensitive data'},{status:403}))
  await assert.rejects(deliver(dir,row,row.revision,send,today),{message:'Resend HTTP 403. Check delivery history before retrying.'})
  assert.equal(JSON.parse(readFileSync(receipt(dir,row),'utf8')).status,'reserved')
  await assert.rejects(deliver(dir,row,row.revision,send,today),/Already attempted/)
})
function directory(t: TestContext) {
  const path = mkdtempSync(join(tmpdir(), 'waterflow-outbound-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  return path
}

test('verified roles, documented consent, purpose and applicant type are independently required', async t => {
  const dir = directory(t)
  const missing: Partial<Profile>[] = [
    { roleVerified: false }, { roleSource: undefined }, { role: undefined },
    { contact: undefined }, { email: undefined }, { consentRef: undefined },
    { permission: 'unknown' }, { purposes: ['retry'] }, { audience: [] }
  ]
  for (const change of missing) {
    const row = alert({ ...client, ...change })
    assert.equal(row.status, 'hold')
    await assert.rejects(deliver(dir, row, row.revision, unexpected, today), /Held/)
    assert.equal(existsSync(receipt(dir, row)), false)
  }
})

test('an opt-out on a different profile for the same address suppresses all contact', () => {
  const suppressed = profile.parse({ id: 'former', org: 'Other', permission: 'opted-out', email: 'ANNA@example.org' })
  const [row] = buildQueue({ clients: [client, suppressed], signals: [], calls: [call] }, [], today)
  assert.equal(row.status, 'hold')
  assert.ok(row.reasons.includes('opt-out'))
  assert.equal(row.draft, null)
})

test('only the approved revision can be delivered, once per client and call even after an extension', async t => {
  const dir = directory(t)
  const row = alert()
  const extended = alert(client, { ...call, deadline: '2027-04-24' })
  assert.equal(row.status, 'review')
  assert.notEqual(extended.revision, row.revision)
  await assert.rejects(deliver(dir, extended, row.revision, unexpected, today), /changed/)
  await assert.rejects(deliver(dir, row, row.revision, unexpected, call.deadline), /window/)
  const sent = await deliver(dir, row, row.revision, async (email, draft) => {
    assert.equal(email, client.email)
    assert.deepEqual(draft, row.draft)
    return 'mock-acceptance'
  }, today)
  assert.equal(sent, 'mock-acceptance')
  const record = JSON.parse(readFileSync(receipt(dir, row), 'utf8'))
  assert.equal(record.status, 'accepted')
  assert.equal(record.revision, row.revision)
  await assert.rejects(deliver(dir, extended, extended.revision, unexpected, today), /Already attempted/)
})

test('changing draft text or recipient in place invalidates the approval', async t => {
  const dir = directory(t)
  const row = alert()
  for (const edited of [
    { ...row, draft: { ...row.draft!, text: 'Different message' } },
    { ...row, client: { ...client, email: 'another@example.org' } }
  ]) {
    await assert.rejects(deliver(dir, edited, row.revision, unexpected, today), /changed/i)
    assert.equal(existsSync(receipt(dir, edited)), false)
  }
})

test('an ambiguous SMTP timeout reserves the delivery until manual reconciliation', async t => {
  const dir = directory(t)
  const row = alert()
  await assert.rejects(deliver(dir, row, row.revision, async () => { throw Error('timeout') }, today), /timeout/)
  assert.equal(JSON.parse(readFileSync(receipt(dir, row), 'utf8')).status, 'reserved')
  await assert.rejects(deliver(dir, row, row.revision, unexpected, today), /Already attempted/)
})

test('BetterContact requests work email only, without modifying the client or consent', async () => {
  const missing = { ...client, email: undefined, permission: 'unknown' as const, consentRef: undefined }
  const before = structuredClone(missing)
  let ref=''
  const fake: typeof fetch = async (url, init) => {
    assert.equal(url, 'https://app.bettercontact.rocks/api/v2/async')
    assert.equal(init?.method, 'POST')
    assert.equal(new Headers(init?.headers).get('X-API-Key'), 'mock')
    const body=JSON.parse(String(init?.body))
    ref=body.data[0].custom_fields.ref
    assert.match(ref,/^[a-f0-9]{20}$/)
    assert.deepEqual(body, {
      data:[{first_name:'Anna',last_name:'Testowa',company:client.org,custom_fields:{ref}}],
      enrich_email_address:true,enrich_phone_number:false
    })
    return Response.json({success:true,id:'req-1'},{status:201})
  }
  const receipt = await findEmail(missing,'mock',fake)
  assert.equal(receipt.status,'pending')
  assert.equal(receipt.requestId,'req-1')
  const read=(status:string,enriched=true):typeof fetch=>async(url,init)=>{
    assert.equal(url,'https://app.bettercontact.rocks/api/v2/async/req-1')
    assert.equal(init?.method,'GET')
    assert.equal(new Headers(init?.headers).get('X-API-Key'),'mock')
    if(status==='processing')return Response.json({status},{status:202})
    return Response.json({status:'terminated',data:[{enriched,custom_fields:[{name:'ref',value:ref}],
      contact_email_address:'candidate@example.org',contact_email_address_status:status}]})
  }
  const check=(status:string,enriched=true)=>findEmail(missing,'mock',read(status,enriched),receipt.requestId)
  assert.equal((await check('processing')).status,'pending')
  assert.equal((await check('deliverable')).candidate,'candidate@example.org')
  assert.equal((await check('deliverable',false)).candidate,null)
  assert.equal((await check('catch_all')).candidate,null)
  await assert.rejects(findEmail({...missing,org:'Different employer'},'mock',read('deliverable'),'req-1'),/do not match/)
  await assert.rejects(findEmail(missing,'mock',unexpected,'../invalid'),/Invalid request ID/)
  assert.deepEqual(missing, before)
  await assert.rejects(findEmail(missing, 'mock', async () => new Response(null, { status: 202 })), /202/)
  for (const p of [client, { ...missing, roleVerified: false }, { ...missing, contact: 'Company office' },
    { ...missing, role: 'Recruiter' }, { ...missing, permission: 'opted-out' as const }]) {
    await assert.rejects(findEmail(p, 'mock', unexpected), /verified named role/)
  }
})
