import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { tempDir } from './temp-dir.ts'
import { readReviews, reviewEndpoint } from '../src/dashboard/reviews.ts'

const key='0'.repeat(20), revision='1'.repeat(20)
const origin='https://dashboard.example.org'
const url=origin+'/dashboard/reviews'
const value={key,revision,decision:'accepted'}
const post=(root:string,body:unknown,headers:Record<string,string>={})=>reviewEndpoint(
  new Request(url,{method:'POST',headers:{origin,'content-type':'application/json',...headers},
    body:typeof body==='string'?body:JSON.stringify(body)}),root)
function report(root:string,revision:string){
  const payload=JSON.stringify({created:new Date().toISOString(),rows:[{key,revision,org:'Private company'}]})
  writeFileSync(resolve(root,'dashboard.html'),'<script type="application/json" id="waterflow-data">'+payload+'</script>')
}

test('review storage is scoped, private, reversible and bound to the displayed revision',async t=>{
  const root=tempDir(t)
  report(root,revision)
  const response=await post(root,value)
  assert.equal(response.status,200)
  const {review}=await response.json()
  assert.deepEqual(review,{...value,updatedAt:new Date(review.updatedAt).toISOString()})
  assert.equal(statSync(resolve(root,'reviews.json')).mode&0o777,0o600)
  const list=await reviewEndpoint(new Request(url),root)
  assert.match(list.headers.get('cache-control')!,/no-store/)
  assert.deepEqual(await list.json(),{reviews:[review]})
  assert.deepEqual(await readReviews(tempDir(t)),[])
  const next='3'.repeat(20)
  report(root,next)
  assert.equal((await post(root,value)).status,409)
  assert.equal((await post(root,{...value,key:next,revision:next})).status,409)
  assert.deepEqual(await readReviews(root),[review])
  for(const decision of ['rejected','pending']){
    const saved=await post(root,{key,revision:next,decision})
    assert.equal(saved.status,200)
    const reviews=await readReviews(root)
    assert.equal(reviews.length,1)
    assert.equal(reviews[0].revision,next)
    assert.equal(reviews[0].decision,decision)
  }
})

test('cross-origin, invalid or oversized reviews are rejected before accessing a snapshot',async t=>{
  const root=tempDir(t)
  for(const other of ['','null','https://other.example.org'])
    assert.equal((await post(root,value,{origin:other})).status,403)
  assert.equal((await post(root,value,{'sec-fetch-site':'cross-site'})).status,403)
  assert.equal((await post(root,value,{'content-type':'text/plain'})).status,415)
  assert.equal((await post(root,'x'.repeat(1025))).status,413)
  for(const invalid of ['{',{}, {...value,delivery:true},{...value,workspace:'other'},
    {...value,decision:'send'},{...value,key:'../foo'},{...value,revision:'old'}])
    assert.equal((await post(root,invalid)).status,400)
  assert.equal((await post(root,value)).status,503)
  assert.deepEqual(await readReviews(root),[])
})

test('corrupt local decisions do not silently reset',async t=>{
  const root=tempDir(t)
  report(root,revision)
  writeFileSync(resolve(root,'reviews.json'),'{')
  assert.equal((await reviewEndpoint(new Request(url),root)).status,503)
  assert.equal((await post(root,value)).status,503)
})
