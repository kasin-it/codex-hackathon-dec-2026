import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { existsSync, writeFileSync } from 'node:fs'
import { neonConfig } from '@neondatabase/serverless'
import { deliver, deliverConfigured, deliveryHistory, deliveryKey, receipt } from '../src/delivery.ts'
import { scheduledDelivery } from '../src/scheduled-delivery.ts'
import { buildQueue, digest, inputSchema } from '../src/pipeline.ts'
import type { Queue } from '../src/dashboard/render.ts'
import { tempDir } from './temp-dir.ts'

const today='2026-12-19',created=today+'T09:00:00.000Z'
const data=inputSchema.parse({
  clients:[{id:'one',org:'Test',contact:'Tester',role:'Lead',roleSource:'https://example.org/staff',roleVerified:true,
    email:'Owner@example.org',topics:['rd'],permission:'granted',purposes:['alert'],alerts:true,consentRef:'fixture'}],
  calls:[{id:'rd',topics:['rd'],title:'Research',url:'https://example.org',evidence:'Fixture',deadline:'2027-01-30'}]
})
const [row]=buildQueue(data,[],today)
const id=deliveryKey(row)
const batch:Queue={created,day:today,mode:'live',failed:[],counts:{},data,rows:[row],
  activity:{state:'complete',started:created,updated:created,stages:[]}}
const cloud={WATERFLOW_STORAGE:'cloud',WATERFLOW_WORKSPACE:'one',DATABASE_URL:'postgres://unit:fixture@unit.example.org/db',
  VERCEL_ENV:'production',RESEND_API_KEY:'fake',RESEND_FROM:'sender@example.org',
  WATERFLOW_APPROVED_SEND:JSON.stringify({key:row.key,revision:row.revision,day:today})}
const unexpected=async()=>assert.fail('Unexpected provider request')

// Exercise the real Neon adapter, replacing only its HTTP transport.
function database(t:TestContext){
  const before=neonConfig.fetchFunction
  t.after(()=>{neonConfig.fetchFunction=before})
  const db={reserved:false,accepted:false,optOut:false,offline:false}
  neonConfig.fetchFunction=async(_:string,init:RequestInit)=>{
    if(db.offline)throw Error('offline')
    const {query,params}=JSON.parse(String(init.body))
    const result=(rows:string[][])=>Response.json({fields:[{name:'delivery_key',dataTypeID:25},
      {name:'accepted',dataTypeID:16}],rows})
    if(query.startsWith('INSERT')){
      assert.match(query,/waterflow_inquiry[\s\S]+intent='opt-out'[\s\S]+ON CONFLICT DO NOTHING/)
      assert.match(params[2],/^[0-9a-f]{20}$/)
      assert.deepEqual(params,['one',id,params[2],'one',digest(['sender','owner@example.org'])])
      if(db.optOut||db.reserved)return result([])
      db.reserved=true
    }else if(query.startsWith('UPDATE')){
      assert.deepEqual(params,['provider-id','one',id])
      assert.ok(db.reserved)
      db.accepted=true
    }else{
      assert.match(query,/SELECT delivery_key[\s\S]+WHERE workspace=\$1 AND delivery_key=ANY/)
      assert.deepEqual(params,['one','{"'+id+'"}'])
      if(!db.reserved)return result([])
    }
    return result([[id,db.accepted?'t':'f']])
  }
  return db
}

test('CLI and schedule race for one workspace reservation and read the same provider result',async t=>{
  database(t)
  const dir=tempDir(t)
  let calls=0
  const send=async()=>{calls++;return 'provider-id'}
  const schedule=()=>scheduledDelivery(batch,created,cloud,undefined,async()=>Response.json({id:await send()}),today)
  const cli=()=>deliverConfigured(dir,row,row.revision,send,today,cloud)
  const [manual,scheduled]=await Promise.all([cli().catch(error=>error.message),schedule()])
  if(manual==='provider-id')assert.equal(scheduled.status,'blocked_or_reserved')
  else{assert.match(manual,/Already attempted/);assert.equal(scheduled.status,'accepted')}
  assert.equal((await deliveryHistory([row],undefined,cloud)).get(id),'accepted')
  assert.equal((await deliveryHistory([row],dir,cloud)).get(id),'accepted')
  assert.equal((await schedule()).status,'blocked_or_reserved')
  await assert.rejects(deliverConfigured(tempDir(t),row,row.revision,send,today,cloud),/Already attempted/)
  assert.equal(calls,1)
})

test('scheduled timeout blocks CLI across directories and revisions',async t=>{
  database(t)
  await assert.rejects(scheduledDelivery(batch,created,cloud,undefined,async()=>{throw Error('timeout')},today),/request failed/)
  const [edited]=buildQueue({...data,calls:[{...data.calls[0],deadline:'2027-03-01'}]},[],today)
  assert.notEqual(edited.revision,row.revision)
  assert.equal((await deliveryHistory([edited],tempDir(t),cloud)).get(deliveryKey(edited)),'reserved')
  await assert.rejects(deliverConfigured(tempDir(t),edited,edited.revision,unexpected,today,cloud),/Already attempted/)
})

test('cloud CLI refuses opt-outs, invalid configuration and database failures without falling back',async t=>{
  const db=database(t),dir=tempDir(t)
  const cli=(env:NodeJS.ProcessEnv)=>deliverConfigured(dir,row,row.revision,unexpected,today,env)
  db.optOut=true
  await assert.rejects(cli(cloud),/opted out/)
  db.offline=true
  await assert.rejects(cli(cloud),/offline/)
  await assert.rejects(deliveryHistory([row],dir,cloud),/offline/)
  for(const env of [{...cloud,DATABASE_URL:''},{...cloud,WATERFLOW_WORKSPACE:'invalid.'},
    {WATERFLOW_STORAGE:'cluod'},{DATABASE_URL:cloud.DATABASE_URL},{WATERFLOW_STORAGE:'local',VERCEL:'1'}])
    await assert.rejects(cli(env),/configuration|WATERFLOW_STORAGE/)
  assert.equal(existsSync(receipt(dir,row)),false)
})

test('local agent sees CLI receipts, including incomplete writes, and simulator ignores cloud configuration',async t=>{
  const dir=tempDir(t),db=database(t)
  const env={WATERFLOW_STORAGE:'local',WATERFLOW_DIR:dir,WATERFLOW_WORKSPACE:'one'}
  const before=process.env
  t.after(()=>{process.env=before})
  process.env={...cloud}
  await deliver(dir,row,row.revision,async()=>'simulated',today)
  assert.equal(db.reserved,false)
  assert.equal((await deliveryHistory([row],undefined,env)).get(id),'accepted')
  writeFileSync(receipt(dir,row),'{')
  assert.equal((await deliveryHistory([row],undefined,env)).get(id),'reserved')
  for(const config of [env,cloud])await assert.rejects(deliverConfigured(dir,row,row.revision,unexpected,today,config),/Already attempted/)
  assert.equal(db.reserved,false)
})

test('CLI reports reservations after restart and never exposes a provider ID in the history field',async t=>{
  const dir=tempDir(t)
  writeFileSync(join(dir,'current.json'),JSON.stringify(batch))
  const run=(...args:string[])=>{
    const result=spawnSync(process.execPath,['src/cli.ts',...args],{env:{WATERFLOW_DIR:dir},encoding:'utf8',timeout:15000})
    assert.equal(result.status,0,result.stderr)
    return JSON.parse(result.stdout)
  }
  await deliverConfigured(dir,row,row.revision,async()=>'private-provider-id',today,{})
  assert.equal(run('list')[0].status,'attempted')
  const shown=run('show',row.key)
  assert.equal(shown.attempted,true)
  assert.equal(shown.delivery,'accepted')
  assert.ok(!JSON.stringify(shown).includes('private-provider-id'))
})

test('failed acceptance write keeps the CLI reservation and blocks a later schedule',async t=>{
  const db=database(t),dir=tempDir(t)
  await assert.rejects(deliverConfigured(dir,row,row.revision,async()=>{
    db.offline=true
    return 'provider-id'
  },today,cloud),/offline/)
  db.offline=false
  assert.equal((await deliveryHistory([row],undefined,cloud)).get(id),'reserved')
  assert.equal((await scheduledDelivery(batch,created,cloud,undefined,unexpected,today)).status,'blocked_or_reserved')
})
