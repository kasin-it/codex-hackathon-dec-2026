import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tempDir } from './temp-dir.ts'
import { reviewEndpoint } from '../src/dashboard/reviews.ts'
import { salesEndpoint } from '../src/dashboard/sales.ts'

const key='a'.repeat(20), revision='1'.repeat(20), orgKey='9'.repeat(20)
const origin='https://dashboard.example.org', url=origin+'/dashboard/sales'
const value={key,revision,stage:'contact',reason:null}
const signal={key,revision,orgKey,scenario:'intent',score:{points:70},reasons:[],ambiguous:false}
function snapshot(root:string,patch:object={}){
  const payload=JSON.stringify({created:new Date().toISOString(),rows:[{...signal,...patch}]})
  writeFileSync(join(root,'dashboard.html'),'<script type="application/json" id="waterflow-data">'+payload+'</script>')
}
function request(url:string,body:unknown,source=origin){
  return new Request(url,{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)})
}
const post=(root:string,body:unknown,source=origin)=>salesEndpoint(request(url,body,source),root)
async function review(root:string,decision='accepted',identity={key,revision}){
  const req=request(origin+'/dashboard/reviews',{...identity,decision,actor:'Ada',reason:'Sales fixture'})
  assert.equal((await reviewEndpoint(req,root)).status,200)
}
async function history(root:string){
  const response=await salesEndpoint(new Request(url),root)
  assert.equal(response.status,200)
  assert.match(response.headers.get('cache-control')!,/no-store/)
  return (await response.json()).events
}

test('sales events preserve the original score and scenario across scans, new signals and review changes',async t=>{
  const root=tempDir(t)
  snapshot(root)
  await review(root)
  const {event}=await (await post(root,value)).json()
  assert.deepEqual(event,{key,orgKey,stage:'contact',reason:null,at:new Date(event.at).toISOString(),score:70,scenario:'intent'})
  assert.equal(statSync(join(root,'sales.json')).mode&0o777,0o600)
  await review(root,'pending')
  assert.equal((await post(root,value)).status,409)
  const next={key:'b'.repeat(20),revision:'2'.repeat(20)}
  snapshot(root,{...next,scenario:'signed',score:{points:85}})
  await review(root,'accepted',next)
  const result=await post(root,{...next,stage:'lost',reason:'timing'})
  const {event:loss}=await result.json()
  assert.deepEqual(loss,{key:next.key,orgKey,stage:'lost',reason:'timing',at:new Date(loss.at).toISOString(),score:85,scenario:'signed'})
  assert.deepEqual(await history(root),[event,loss])
  assert.deepEqual(await history(tempDir(t)),[])
})

test('sales updates require a matching approval and unambiguous active identity',async t=>{
  const root=tempDir(t)
  snapshot(root)
  assert.equal((await post(root,value)).status,409)
  await review(root,'rejected')
  assert.equal((await post(root,value)).status,409)
  await review(root)
  const changed='3'.repeat(20)
  snapshot(root,{revision:changed})
  assert.equal((await post(root,value)).status,409)
  assert.equal((await post(root,{...value,revision:changed})).status,409)
  for(const patch of [{ambiguous:true},{reasons:['conflicting decision or identity']},{reasons:['opt-out']}]){
    snapshot(root,patch)
    assert.equal((await post(root,value)).status,409)
  }
  assert.deepEqual(await history(root),[])
})

test('sales stage, loss reason and server-owned attribution are validated before storage',async t=>{
  const root=tempDir(t)
  snapshot(root)
  await review(root)
  assert.equal((await post(root,value,'https://other.example.org')).status,403)
  for(const patch of [{stage:'lost'},{stage:'lost',reason:'x'},{reason:'budget'},{stage:'email'},
    {score:90},{orgKey},{scenario:'alert'},{at:new Date().toISOString()},{workspace:'other'}]){
    assert.equal((await post(root,{...value,...patch})).status,400)
  }
  assert.deepEqual(await history(root),[])
  writeFileSync(join(root,'sales.json'),'{')
  assert.equal((await post(root,value)).status,503)
  assert.equal((await salesEndpoint(new Request(url),root)).status,503)
})
