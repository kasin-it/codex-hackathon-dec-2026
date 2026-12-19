import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tempDir } from './temp-dir.ts'
import { defaultIcp } from '../src/dashboard/icp.ts'
import { icpEndpoint, readIcp } from '../src/dashboard/icp-store.ts'

const origin='https://dashboard.example.org', url=origin+'/dashboard/icp'
const profile={description:'Firmy prowadzące projekty B+R z partnerami',segments:['sme'],minGrants:2,
  weights:{event:30,fit:30,scale:10,timing:15,contact:15}}
const post=(root:string,body:unknown,source=origin)=>icpEndpoint(new Request(url,{method:'POST',
  headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)}),root)

test('each report root has one private ICP independent of the scan, reset restores defaults',async t=>{
  const root=tempDir(t)
  assert.equal(await readIcp(root),null)
  assert.deepEqual(await (await post(root,defaultIcp)).json(),{settings:defaultIcp})
  assert.deepEqual(await (await post(root,profile)).json(),{settings:profile})
  assert.equal(statSync(join(root,'icp.json')).mode&0o777,0o600)
  assert.equal(await readIcp(tempDir(t)),null)
  writeFileSync(join(root,'dashboard.html'),'New scan')
  const response=await icpEndpoint(new Request(url),root)
  assert.match(response.headers.get('cache-control')!,/no-store/)
  assert.deepEqual(await response.json(),{settings:profile})
  assert.deepEqual(await (await post(root,null)).json(),{settings:null})
  assert.equal(await readIcp(root),null)
})

test('cross-origin updates, oversized payloads and invalid ICP fields leave existing settings intact',async t=>{
  const root=tempDir(t)
  assert.equal((await post(root,profile)).status,200)
  assert.equal((await post(root,null,'https://other.example.org')).status,403)
  assert.equal((await post(root,{...profile,description:'x'.repeat(8192)})).status,413)
  for(const patch of [{workspace:'other'},{segments:[]},{segments:['sme','sme']},{segments:['x']},
    {minGrants:0},{minGrants:1.5},{description:' '},{description:'x\0y'},
    {weights:{...profile.weights,fit:1}},{weights:{...profile.weights,extra:0}}]){
    assert.equal((await post(root,{...profile,...patch})).status,400)
  }
  assert.deepEqual(await readIcp(root),profile)
})

test('invalid saved ICP is reported as unavailable instead of silently switching to defaults',async t=>{
  const root=tempDir(t)
  writeFileSync(join(root,'icp.json'),'{}')
  assert.equal((await icpEndpoint(new Request(url),root)).status,503)
  assert.equal((await post(root,null)).status,200)
  assert.equal(await readIcp(root),null)
})
