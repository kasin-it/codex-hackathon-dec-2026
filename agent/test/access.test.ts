import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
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
  assert.deepEqual(await status.execute({},{session:{auth:{current:await auth('analyst')}}} as never),{mode:'demo',sending:false})
  await assert.rejects(async()=>status.execute({},{session:{auth:{current:null}}} as never))
  const scan=(await import('../agent/tools/scan_grants.ts')).default
  const list=(await import('../agent/tools/list_leads.ts')).default
  const inspect=(await import('../agent/tools/inspect_lead.ts')).default
  const draft=(await import('../agent/tools/review_draft.ts')).default
  const caller=async (role:string)=>({session:{auth:{current:await auth(role)}}})
  const review=await caller('reviewer')
  const analyst=await caller('analyst')
  const result=await scan.execute({},analyst as never) as {lanes:Record<string,number>}
  assert.deepEqual(result.lanes,{retry:1,award:1,intent:1,alert:1})
  const rows=await list.execute({query:'SWPS'},analyst as never) as {leads:{key:string}[]}
  const key=rows.leads[0].key
  const lead=await inspect.execute({key},analyst as never) as {revision:string}
  assert.ok(!('draft' in lead))
  const request={key,revision:lead.revision}
  assert.ok(draft.approval)
  await assert.rejects(async()=>draft.execute(request,analyst as never))
  const preview=await draft.execute(request,review as never) as {previewOnly:boolean}
  assert.equal(preview.previewOnly,true)
  const stale=await draft.execute({...request,revision:'0'.repeat(20)},review as never) as {error:string}
  assert.match(stale.error,/Stale/)
})
