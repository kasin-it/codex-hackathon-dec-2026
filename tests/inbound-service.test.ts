import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ingest,inquiries} from '../src/inbound/service.ts'
import {buildQueue,inputSchema,warsawDay} from '../src/pipeline.ts'
import type {Queue} from '../src/dashboard/render.ts'

test('synthetic inquiries are persisted once without sender or body and rechecked before a preview',async t=>{
  t.mock.method(globalThis,'fetch',()=>{throw Error('Network disabled')})
  const day=warsawDay(),org='Uniwersytet SWPS'
  const data=inputSchema.parse({signals:[{org,id:'grant',kind:'signed',title:'Test',
    url:'https://example.test/grant',evidence:'Fixture',at:day}]})
  const batch:Queue={data,day,created:new Date().toISOString(),mode:'live',failed:[],counts:{},rows:buildQueue(data,[],day)}
  const input={id:'8f7af3e4-2819-4c06-bc49-da6ef00fc3cc',from:'synthetic@swps.pl',to:'inbox@example.test',
    receivedAt:batch.created,subject:'Test',text:'Jak złożyć wniosek?'}
  type Store=NonNullable<Parameters<typeof ingest>[1]>
  const saved:Awaited<ReturnType<Store['page']>>=[]
  const store:Store={
    async insert(record){if(saved.length)return false; saved.push(record);return true},
    async attach(id,media){assert.equal(id,input.id);saved[0].media=media},
    async page(){return saved}
  }
  const load=async()=>batch
  const work:Promise<void>[]=[]
  for(let i=0;i<2;i++)await ingest(input,store,load,async query=>{
    assert.deepEqual(query,{organization:org,domain:'swps.pl'})
    return {items:[],warnings:[]}
  },pending=>work.push(pending))
  await Promise.all(work)
  assert.equal(work.length,1)
  assert.doesNotMatch(JSON.stringify(saved),/synthetic|wniosek|inbox@/)
  const read=(reviewer=false)=>inquiries({id:input.id},reviewer,store,load).then(r=>r.items[0])
  assert.equal('draft' in await read(),false)
  assert.equal('draft' in await read(true),true)
  saved[0].orgKey='another-match'
  assert.equal((await read(true)).status,'hold')
  assert.equal('draft' in await read(true),false)
})
