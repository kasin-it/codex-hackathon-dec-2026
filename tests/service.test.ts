import assert from 'node:assert/strict'
import { tempDir } from './temp-dir.ts'
import test, { type TestContext } from 'node:test'
import { z } from 'zod'
import { agentAction, dashboardQueue } from '../src/service.ts'
import { dashboardData } from '../src/dashboard/render.ts'
import { deliver } from '../src/delivery.ts'
import { loadBatch, saveBatch } from '../src/storage.ts'
import { warsawDay } from '../src/pipeline.ts'

function isolate(t:TestContext){
  const dir=tempDir(t)
  const env=process.env
  process.env={...env,WATERFLOW_WORKSPACE:'demo',WATERFLOW_DIR:dir,WATERFLOW_STORAGE:'local'}
  for(const name of ['WATERFLOW_DEMO','WATERFLOW_CLIENTS_JSON','VERCEL','VERCEL_ENV']) delete process.env[name]
  t.after(()=>{process.env=env})
}
const lead=z.looseObject({key:z.string(),revision:z.string(),lane:z.string()})
const list=z.looseObject({leads:z.array(lead),total:z.number(),nextQuery:z.string().nullable()})
const snapshot={
  version:1,day:warsawDay(),created:new Date().toISOString(),counts:{intent:21},
  signals:Array.from({length:21},(_,i)=>({
    id:'notice-'+i,org:'Example '+i,kind:'intent',url:'https://example.org/notice/'+i,
    title:'Grant application '+i,at:warsawDay(),evidence:'We are preparing an application.',
  })),calls:[],
}
test('demo replays all four paths in isolation and discloses a preview only for a matching revision',async t=>{
  isolate(t)
  process.env.WATERFLOW_DEMO='1'
  process.env.WATERFLOW_CLIENTS_JSON='invalid-secret'
  const request=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected network request')})
  const scan=list.parse(await agentAction('scan',{}))
  assert.equal(scan.mode,'demo')
  assert.equal(scan.saved,false)
  assert.equal(scan.total,4)
  assert.deepEqual(new Set(scan.leads.map(r=>r.lane)),new Set(['retry','alert','intent','award']))
  for(const {key,revision,lane} of scan.leads){
    const filtered=list.parse(await agentAction('list',{query:lane}))
    assert.equal(filtered.total,1)
    assert.equal(filtered.leads[0].key,key)
    assert.equal(filtered.leads[0].draft,undefined)
    const details=lead.parse(await agentAction('show',{key}))
    assert.equal(details.draft,undefined)
    assert.ok(details.signal||details.call)
    assert.equal(details.revision,revision)
    const preview=lead.parse(await agentAction('draft',{key,revision}))
    assert.equal(preview.previewOnly,true)
    assert.equal(preview.status,'hold')
    assert.match(JSON.stringify(preview.draft),/Dzień dobry/)
    const stale=await agentAction('draft',{key,revision:'a'.repeat(20)})
    assert.doesNotMatch(JSON.stringify(stale),/Dzień dobry/)
  }
  assert.equal(request.mock.callCount(),0)
  assert.equal(await loadBatch(),null)
})

test('service pages results, keeps client records private and rechecks opt-outs on draft',async t=>{
  isolate(t)
  assert.match(JSON.stringify(await agentAction('list',{})),/Run a scan first/)
  await saveBatch(snapshot)
  const client={id:'secret-id',org:'Example 0',contact:'Sensitive Name',email:'private@example.org',
    role:'Coordinator',roleSource:'https://example.org/role',roleVerified:true,
    permission:'granted',purposes:['intent'],consentRef:'secret-ref'}
  process.env.WATERFLOW_CLIENTS_JSON=JSON.stringify([client])
  const first=list.parse(await agentAction('list',{query:'intent'}))
  assert.equal(first.total,21)
  assert.equal(first.leads.length,8)
  assert.equal(first.nextQuery,'intent page:2')
  const second=list.parse(await agentAction('list',{query:first.nextQuery!}))
  assert.equal(second.total,21)
  assert.equal(new Set([...first.leads,...second.leads].map(r=>r.key)).size,16)
  const {key,revision,status}=first.leads[0]
  assert.equal(status,'review')
  const evidence=await agentAction('show',{key})
  assert.doesNotMatch(JSON.stringify([first,evidence]),/private@|Sensitive Name|secret-id|secret-ref/)
  process.env.WATERFLOW_CLIENTS_JSON=JSON.stringify([{...client,permission:'opted-out'}])
  const changed=await agentAction('draft',{key,revision})
  assert.match(JSON.stringify(changed),/Stale or changed/)
  const suppressed=lead.parse(await agentAction('show',{key}))
  assert.equal(suppressed.status,'hold')
  const blocked=await agentAction('draft',{key,revision:suppressed.revision})
  assert.match(JSON.stringify(blocked),/Draft unavailable/)
  assert.doesNotMatch(JSON.stringify(blocked),/Dzień dobry/)
})
test('untrusted arguments and malformed configuration cannot inject profiles or disclose credentials',async t=>{
  isolate(t)
  process.env.WATERFLOW_CLIENTS_JSON='secret-value'
  await assert.rejects(agentAction('list',{}),error=>error instanceof Error&&!error.message.includes('secret-value'))
  await assert.rejects(agentAction('scan',{query:'override'}),/Invalid/)
  await assert.rejects(agentAction('draft',{key:'a'.repeat(20)}),/Invalid/)
  // @ts-expect-error Simulate malformed arguments from an external tool client.
  await assert.rejects(agentAction('list',{clients:[]}),/Invalid/)
  // @ts-expect-error Sending is intentionally not an agent action.
  await assert.rejects(agentAction('send',{}),/Invalid/)
})

test('agent and hosted dashboard see a CLI delivery without exposing the provider receipt',async t=>{
  isolate(t)
  await saveBatch(snapshot)
  process.env.WATERFLOW_CLIENTS_JSON=JSON.stringify([{id:'test',org:'Example 0',contact:'Tester',
    email:'owner@example.org',role:'Lead',roleSource:'https://example.org/staff',roleVerified:true,
    permission:'granted',purposes:['intent'],consentRef:'fixture'}])
  const [row]=(await dashboardQueue())!.rows
  await deliver(process.env.WATERFLOW_DIR!,row,row.revision,async()=>'private-provider-id')
  const details=lead.parse(await agentAction('show',{key:row.key}))
  const page=list.parse(await agentAction('list',{}))
  const view=dashboardData((await dashboardQueue())!,false)
  for(const entry of [details,page.leads[0],view.rows[0]]){
    assert.equal(entry.delivery,'accepted')
    assert.equal(entry.attempted,true)
    assert.doesNotMatch(JSON.stringify(entry),/private-provider-id/)
  }
})
test('stale evidence blocks a preview even with the current revision',async t=>{
  isolate(t)
  await saveBatch({...snapshot,day:'2000-01-01'})
  const result=list.parse(await agentAction('list',{}))
  assert.equal(result.stale,true)
  const {key,revision}=result.leads[0]
  const draft=await agentAction('draft',{key,revision})
  assert.doesNotMatch(JSON.stringify(draft),/Dzień dobry/)
})
test('unavailable sources report partial failure and preserve the last successful snapshot',async t=>{
  isolate(t)
  await saveBatch(snapshot)
  t.mock.method(globalThis,'fetch',async()=>new Response('unavailable',{status:503}))
  t.mock.method(console,'error',()=>{})
  t.mock.method(console,'warn',()=>{})
  const result=z.object({failed:z.array(z.string()),partial:z.boolean(),saved:z.boolean()}).parse(await agentAction('scan',{}))
  assert.equal(result.partial,true)
  assert.equal(result.saved,false)
  assert.ok(result.failed.length>0)
  assert.deepEqual(await loadBatch(),snapshot)
})
