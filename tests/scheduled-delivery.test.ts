import test from 'node:test'
import assert from 'node:assert/strict'
import { scheduledDelivery, simulatorDelivery, type Ledger } from '../src/scheduled-delivery.ts'
import { buildQueue, inputSchema } from '../src/pipeline.ts'
import type {Queue} from '../src/dashboard/render.ts'

const created='2026-12-19T07:00:00.000Z',today=created.slice(0,10)
const data=inputSchema.parse({
  clients:[{id:'one',org:'Test',contact:'Tester',role:'Lead',roleSource:'https://example.org/staff',roleVerified:true,
    email:'owner@example.org',topics:['rd'],permission:'granted',purposes:['alert'],alerts:true,consentRef:'fixture'}],
  calls:[{id:'rd',topics:['rd'],title:'Research',url:'https://example.org',evidence:'Fixture',deadline:'2027-01-30'}]
})
const rows=buildQueue(data,[],today)
const batch:Queue={created,day:today,mode:'live',failed:[],counts:{},data,rows,activity:{state:'complete',started:created,updated:created,stages:[]}}
const {key,revision}=rows[0]
const env={RESEND_API_KEY:'fake',RESEND_FROM:'sender@example.org',WATERFLOW_STORAGE:'cloud',VERCEL_ENV:'production',
  WATERFLOW_APPROVED_SEND:JSON.stringify({key,revision,day:today})}
function ledger(){
  const ids=new Set<string>()
  const store:Ledger={async reserve(id){if(ids.has(id))return false;ids.add(id);return true},
    async accept(id,provider){assert.ok(ids.has(id));assert.equal(provider,'accepted')}}
  return store
}
test('automatic delivery fails closed without an exact dated operator approval and a clean completed scan',async()=>{
  const send=async(changes:Partial<Queue>,config={})=>
    scheduledDelivery({...batch,...changes},created,{...env,...config},ledger(),async()=>assert.fail('Unexpected call'),today)
  assert.equal((await send({},{WATERFLOW_APPROVED_SEND:''})).status,'disabled')
  for(const changes of [{failed:['warning']},{created:'other'},{activity:undefined},{day:'2026-12-18'},
     {rows:[{...rows[0],status:'hold' as const}]},{rows:[{...rows[0],revision:'0'.repeat(20)}]}])
    assert.equal((await send(changes)).status,'held')
  for(const change of [{VERCEL_ENV:'preview'},{WATERFLOW_DEMO:'1'},{WATERFLOW_APPROVED_SEND:JSON.stringify({key,revision,day:'2026-12-18'})}])
    assert.equal((await send({},change)).status,'held')
})
test('concurrent scheduled invocations share one reservation, provider failure cannot retry',async()=>{
  const store=ledger()
  let calls=0
  const send=()=>scheduledDelivery(batch,created,env,store,async(_,init)=>{
    ++calls
    assert.deepEqual(JSON.parse(String(init?.body)).to,['owner@example.org'])
    return Response.json({id:'accepted'})
  },today)
  assert.deepEqual((await Promise.all([send(),send()])).map(r=>r.status).sort(),['accepted','blocked_or_reserved'])
  assert.equal(calls,1)
  const failed=ledger()
  await assert.rejects(scheduledDelivery(batch,created,env,failed,async()=>new Response(null,{status:500}),today))
  assert.equal((await scheduledDelivery(batch,created,env,failed,async()=>assert.fail(),today)).status,'blocked_or_reserved')
})
test('one synthetic test, no client, cc, bcc, or reply route supplied by configuration',async()=>{
  const store=ledger()
  const send=()=>simulatorDelivery(store,{...env,RESEND_REPLY_TO:'wrong@example.org'},async(_,init)=>{
    const payload=JSON.parse(String(init?.body))
    assert.deepEqual(payload.to,['delivered@resend.dev'])
    assert.deepEqual(Object.keys(payload).sort(),['from','subject','text','to'])
    assert.match(payload.text,/fikcyjny program/)
    return Response.json({id:'accepted'})
  })
  assert.equal((await send()).status,'accepted')
  assert.equal((await send()).status,'blocked_or_reserved')
})
