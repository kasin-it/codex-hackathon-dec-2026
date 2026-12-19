import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { SignJWT } from 'jose'
import { audience, issuer, authenticate, requireAccess, signingKey } from '../lib/auth.ts'

process.env.WATERFLOW_WORKSPACE = 'team'
process.env.WATERFLOW_JWT_SECRET = randomBytes(32).toString('hex')

async function auth(role:string, claims:Record<string,unknown> = {}){
  const token = await new SignJWT({
    aud:audience, iss:issuer, exp:Math.floor(Date.now()/1000)+120, sub:'user',
    role, workspace:'team', ...claims,
  }).setProtectedHeader({alg:'HS256'}).sign(signingKey())
  return authenticate(new Request('https://localhost/eve/v1/session',{headers:{authorization:'Bearer '+token}}))
}

test('analysts can inspect, while reviewers can also preview',async()=>{
  const analyst=await auth('analyst')
  const reviewer=await auth('reviewer')
  assert.notEqual(analyst?.principalId,reviewer?.principalId)
  requireAccess(analyst)
  assert.throws(()=>requireAccess(analyst,true))
  requireAccess(reviewer,true)
  assert.throws(()=>requireAccess(null))
})

test('JWT must have valid role, expiration, workspace, issuer, audience and subject',async()=>{
  assert.equal(await auth('admin'),null)
  for(const claims of [{exp:0},{exp:undefined},{workspace:'other'},{iss:'other'},{aud:'other'},{sub:''}]){
    assert.equal(await auth('reviewer',claims),null)
  }
  assert.equal(await authenticate(new Request('https://localhost/eve/v1/session')),null)
})

test('fixture tools expose four paths and gate a specific draft revision',async()=>{
  process.env.WATERFLOW_DEMO='1'
  const status=(await import('../agent/tools/pipeline_status.ts')).default
  const scan=(await import('../agent/tools/scan_grants.ts')).default
  const list=(await import('../agent/tools/list_leads.ts')).default
  const inspect=(await import('../agent/tools/inspect_lead.ts')).default
  const draft=(await import('../agent/tools/review_draft.ts')).default
  type Context=Parameters<typeof status.execute>[1]
  const caller=async (role?:string)=>({session:{auth:{current:role?await auth(role):null}}} as Context)
  const review=await caller('reviewer')
  const analyst=await caller('analyst')
  assert.partialDeepStrictEqual(await status.execute({},analyst),{mode:'demo',sending:false,blockers:{held:4}})
  await assert.rejects(async()=>status.execute({},await caller()))
  const result=z.object({lanes:z.unknown()}).parse(await scan.execute({},analyst))
  assert.deepEqual(result.lanes,{retry:1,award:1,intent:1,alert:1})
  const rows=z.object({leads:z.array(z.object({key:z.string()}))}).parse(await list.execute({query:'SWPS'},analyst))
  const key=rows.leads[0].key
  const lead=z.looseObject({revision:z.string()}).parse(await inspect.execute({key},analyst))
  assert.ok(!('draft' in lead))
  const request={key,revision:lead.revision}
  assert.ok(draft.approval)
  await assert.rejects(async()=>draft.execute(request,analyst))
  assert.partialDeepStrictEqual(await draft.execute(request,review),{previewOnly:true})
  const stale=await draft.execute({...request,revision:'0'.repeat(20)},review)
  assert.match(z.object({error:z.string()}).parse(stale).error,/Stale/)
})
