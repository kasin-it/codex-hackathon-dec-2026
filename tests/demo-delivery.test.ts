import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import fixture from '../fixtures/demo.json' with {type:'json'}
import { demoDelivery } from '../src/demo-delivery.ts'
import { tempDir } from './temp-dir.ts'

const today='2026-12-19'
const env={RESEND_FROM:'sender@example.org',RESEND_API_KEY:'fake',RESEND_REPLY_TO:'wrong@example.org'}
function setup(t:TestContext){
  const root=tempDir(t)
  const data={...fixture,clients:[{org:'Private',email:'private@example.org'}]}
  const batch={data,day:today,mode:'live',failed:[],scanId:'a'}
  writeFileSync(join(root,'latest-live-run'),'a')
  const save=(changes={})=>writeFileSync(join(root,'current.json'),JSON.stringify({...batch,...changes}))
  save()
  return {root,save,data}
}

test('live public agreement → simulator-only profile → revision approval → one provider receipt',async t=>{
  const {root}=setup(t)
  const preview=await demoDelivery(root,[],{},async()=>assert.fail(),today)
  assert.equal(preview.initialHolds.length,2)
  assert.equal(preview.qualification,'review')
  assert.equal(preview.recipient,'delivered@resend.dev')
  assert.ok(!existsSync(join(root,'delivery-demo')))
  const args=['--approve-test',preview.revision]
  await assert.rejects(demoDelivery(root,[...args,'other@example.org'],env,async()=>assert.fail(),today),/Preview first/)
  await assert.rejects(demoDelivery(root,[args[0],'wrong'],env,async()=>assert.fail(),today),/Preview first/)
  const result=await demoDelivery(root,args,env,async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails')
    assert.deepEqual(JSON.parse(String(init?.body)),{from:env.RESEND_FROM,to:['delivered@resend.dev'],...preview.draft})
    const approval=JSON.parse(readFileSync(join(root,'delivery-demo','approval.json'),'utf8'))
    assert.equal(approval.revision,preview.revision)
    assert.ok(approval.actor&&approval.approvedAt&&approval.reason)
    return Response.json({id:'simulator-id'})
  },today)
  assert.ok('messageId' in result&&result.messageId==='simulator-id')
  await assert.rejects(demoDelivery(root,args,env,async()=>assert.fail(),today),/Already attempted/)
  assert.equal(existsSync(join(root,'delivery')),false)
  writeFileSync(join(root,'current.json'),'{}')
  const replay=await demoDelivery(root,['--receipt'],{},async()=>assert.fail(),'2028-01-01')
  assert.ok('messageId' in replay&&replay.messageId==='simulator-id')
  assert.equal(replay.revision,preview.revision)
  const file=join(root,'delivery-demo','approval.json')
  const saved=JSON.parse(readFileSync(file,'utf8'))
  writeFileSync(file,JSON.stringify({...saved,recipient:'other@example.org'}))
  await assert.rejects(demoDelivery(root,['--receipt'],{},async()=>assert.fail()),/Inconsistent/)
})

test('simulator refuses offline, stale, partial, substituted or superseded evidence',async t=>{
  const {root,save,data}=setup(t)
  const run=()=>demoDelivery(root,[],{},async()=>assert.fail(),today)
  for(const changes of [{mode:'demo'},{mode:'offline'},{day:'2026-12-18'},{failed:['calls']},{scanId:'b'},
    {data:{signals:[]}},{data:{signals:[...data.signals,...data.signals]}},
    {data:{signals:data.signals.map(s=>({...s,applicationId:'changed'}))}}]){
    save(changes)
    await assert.rejects(run(),/live scan|agreement/)
  }
  save()
  writeFileSync(join(root,'partial.json'),'{}')
  await assert.rejects(run(),/live scan/)
})
