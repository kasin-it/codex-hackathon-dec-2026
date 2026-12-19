import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tempDir } from './temp-dir.ts'
import { followupEndpoint } from '../src/dashboard/followups.ts'

const key='a'.repeat(20), revision='1'.repeat(20)
const origin='https://dashboard.example.org', url=origin+'/dashboard/followups'
const value={key,revision,due:'2026-12-19',note:'Sprawdź wymagania'}
function snapshot(root:string,revision:string,reasons:string[]=[]){
  const payload=JSON.stringify({created:new Date().toISOString(),rows:[{key,revision,reasons}]})
  writeFileSync(join(root,'dashboard.html'),'<script type="application/json" id="waterflow-data">'+payload+'</script>')
}
function post(root:string,body:unknown,source=origin){
  return followupEndpoint(new Request(url,{method:'POST',headers:{origin:source,'content-type':'application/json'},
    body:JSON.stringify(body)}),root)
}
async function list(root:string){
  const response=await followupEndpoint(new Request(url),root)
  assert.equal(response.status,200)
  assert.match(response.headers.get('cache-control')!,/no-store/)
  return (await response.json()).followups
}

test('reminders survive new revisions and can be rescheduled or cleared after opt-out',async t=>{
  const root=tempDir(t)
  snapshot(root,revision)
  const {followup}=await (await post(root,value)).json()
  assert.deepEqual(followup,{key,due:value.due,note:value.note,updatedAt:new Date(followup.updatedAt).toISOString()})
  assert.equal(statSync(join(root,'followups.json')).mode&0o777,0o600)
  const next='2'.repeat(20)
  snapshot(root,next)
  assert.equal((await post(root,value)).status,409)
  assert.deepEqual(await list(root),[followup])
  assert.deepEqual(await list(tempDir(t)),[])
  const updated={...value,revision:next,due:'2026-12-20',note:'Porównaj dokumenty'}
  const result=await (await post(root,updated)).json()
  assert.equal(result.followup.due,updated.due)
  assert.equal(result.followup.note,updated.note)
  assert.deepEqual(await list(root),[result.followup])
  snapshot(root,next,['opt-out'])
  assert.equal((await post(root,updated)).status,409)
  assert.deepEqual(await (await post(root,{...updated,due:null,note:''})).json(),{followup:null})
  assert.deepEqual(await list(root),[])
})

test('reminder edits enforce origin, date, size and signal identity',async t=>{
  const root=tempDir(t)
  snapshot(root,revision)
  assert.equal((await post(root,value,'https://other.example.org')).status,403)
  assert.equal((await post(root,{...value,note:'x'.repeat(2048)})).status,413)
  assert.equal((await post(root,{...value,key:'b'.repeat(20)})).status,409)
  for(const patch of [{due:'2026-02-29'},{due:''},{note:'x'.repeat(241)},{note:'\0'},{workspace:'x'},{send:true}]){
    assert.equal((await post(root,{...value,...patch})).status,400)
  }
  assert.deepEqual(await list(root),[])
  writeFileSync(join(root,'followups.json'),'{')
  assert.equal((await post(root,value)).status,503)
})

test('only an existing orphan reminder can be completed without a revision',async t=>{
  const root=tempDir(t)
  snapshot(root,revision)
  const done={key,revision:null,due:null,note:''}
  assert.equal((await post(root,value)).status,200)
  assert.equal((await post(root,done)).status,409)
  writeFileSync(join(root,'dashboard.html'),'<script type="application/json" id="waterflow-data">{"rows":[]}</script>')
  assert.equal((await post(root,{...value,revision:null})).status,409)
  assert.equal((await post(root,done)).status,200)
  assert.deepEqual(await list(root),[])
  assert.equal((await post(root,done)).status,409)
})
