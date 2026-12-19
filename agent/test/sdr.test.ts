import test from 'node:test'
import assert from 'node:assert/strict'
import daily from '../agent/tools/list_sdr_briefs.ts'
import one from '../agent/tools/sdr_brief.ts'

test('team analysts can inspect the SDR queue and a single brief with no calls to providers',async t=>{
  process.env.WATERFLOW_WORKSPACE='demo'
  process.env.WATERFLOW_DEMO='1'
  const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected request')})
  const caller=(workspace:string)=>({session:{auth:{current:{authenticator:'waterflow',attributes:{role:'analyst',workspace}}}}} as never)
  await assert.rejects(async()=>daily.execute({},caller('other')),/authorized/)
  const batch=await daily.execute({lane:'retry'},caller('demo')) as {briefs:{key:string}[]}
  assert.equal(batch.briefs.length,1)
  const {key}=batch.briefs[0]
  await assert.rejects(async()=>one.execute({key},caller('other')),/authorized/)
  const brief=await one.execute({key},caller('demo')) as {summary:string,sendAllowed:boolean}
  assert.match(brief.summary,/Legal \(Communication\) Design Mindset/)
  assert.equal(brief.sendAllowed,false)
  assert.equal(spy.mock.callCount(),0)
})
