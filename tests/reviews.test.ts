import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { tempDir } from './temp-dir.ts'
import { digest } from '../src/pipeline.ts'
import { readReviewHistory, readReviews, reviewEndpoint } from '../src/dashboard/reviews.ts'

const key='0'.repeat(20), revision='1'.repeat(20)
const origin='https://dashboard.example.org'
const url=origin+'/dashboard/reviews'
const details={actor:'Ada',reason:'Potwierdzony termin'}
const value={key,revision,decision:'accepted',...details}
const post=(root:string,body:unknown,headers:Record<string,string>={})=>reviewEndpoint(
  new Request(url,{method:'POST',headers:{origin,'content-type':'application/json',...headers},
    body:typeof body==='string'?body:JSON.stringify(body)}),root)
function report(root:string,revision:string,extra:object={}){
  const payload=JSON.stringify({created:new Date().toISOString(),rows:[{key,revision,org:'Private company',...extra}]})
  writeFileSync(resolve(root,'dashboard.html'),'<script type="application/json" id="waterflow-data">'+payload+'</script>')
}

test('review storage is scoped, private, reversible and bound to the displayed revision',async t=>{
  const root=tempDir(t)
  report(root,revision)
  const response=await post(root,value)
  assert.equal(response.status,200)
  const {review,event}=await response.json()
  assert.deepEqual(review,{key,revision,decision:value.decision,updatedAt:new Date(review.updatedAt).toISOString()})
  assert.deepEqual(event,{...review,...details,draftVersion:null})
  assert.equal(statSync(resolve(root,'reviews.audit.jsonl')).mode&0o777,0o600)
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
    const saved=await post(root,{...value,revision:next,decision})
    assert.equal(saved.status,200)
    const reviews=await readReviews(root)
    assert.equal(reviews.length,1)
    assert.equal(reviews[0].revision,next)
    assert.equal(reviews[0].decision,decision)
  }
  const audit=await reviewEndpoint(new Request(url,{headers:{'X-Review-History':key}}),root)
  assert.match(audit.headers.get('cache-control')!,/no-store/)
  const {events}=await audit.json()
  assert.deepEqual(events.map((r:typeof value)=>r.decision),['accepted','rejected','pending'])
  assert.deepEqual(events[0],event)
  assert.deepEqual(await readReviewHistory(next,root),[])
  assert.deepEqual(await readReviewHistory(key,tempDir(t)),[])
})

test('cross-origin, invalid or oversized reviews are rejected before accessing a snapshot',async t=>{
  const root=tempDir(t)
  for(const other of ['','null','https://other.example.org'])
    assert.equal((await post(root,value,{origin:other})).status,403)
  assert.equal((await post(root,value,{'sec-fetch-site':'cross-site'})).status,403)
  assert.equal((await post(root,value,{'content-type':'text/plain'})).status,415)
  assert.equal((await post(root,'x'.repeat(4097))).status,413)
  for(const invalid of ['{',{},{...value,actor:undefined},{...value,actor:'  '},{...value,reason:undefined},
    {...value,actor:'a'.repeat(81)},{...value,reason:'x'.repeat(321)},{...value,reason:'\0'},
    {...value,reason:'  '},{...value,updatedAt:new Date().toISOString()},{...value,draftVersion:'bad'}, {...value,delivery:true},{...value,workspace:'other'},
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

test('legacy migration is one-time, append-only and fails closed on a torn write',async t=>{
  const root=tempDir(t)
  const old={key,revision,decision:'pending',updatedAt:'2026-01-01T10:00:00.000Z'}
  writeFileSync(resolve(root,'reviews.json'),JSON.stringify([old]))
  report(root,revision)
  assert.deepEqual(await readReviews(root),[old])
  assert.equal((await post(root,value)).status,200)
  const path=resolve(root,'reviews.audit.jsonl')
  const prefix=readFileSync(path,'utf8')
  assert.equal((await post(root,{...value,decision:'pending'})).status,200)
  assert.ok(readFileSync(path,'utf8').startsWith(prefix))
  const events=await readReviewHistory(key,root)
  assert.equal(events.length,3)
  assert.deepEqual(events[0],{...old,actor:null,reason:null,draftVersion:null})
  writeFileSync(path,prefix+'{')
  assert.equal((await post(root,value)).status,503)
  assert.equal(readFileSync(path,'utf8'),prefix+'{')
})

test('draft fingerprints come from the snapshot and changed drafts or opt-outs cannot be approved',async t=>{
  const root=tempDir(t)
  const mail={subject:'Subject',text:'Sensitive draft body'}
  const draftVersion=digest([mail.subject,mail.text])
  report(root,revision,{mail})
  const response=await post(root,{...value,actor:'  Ada ',draftVersion})
  assert.equal(response.status,200)
  const {event}=await response.json()
  assert.equal(event.draftVersion,draftVersion)
  assert.equal(event.actor,'Ada')
  assert.doesNotMatch(readFileSync(resolve(root,'reviews.audit.jsonl'),'utf8'),/Sensitive draft body|Private company/)
  report(root,revision,{mail:{...mail,text:'New version'}})
  assert.equal((await post(root,{...value,draftVersion})).status,409)
  report(root,revision,{reasons:['opt-out']})
  assert.equal((await post(root,value)).status,409)
  assert.deepEqual(await readReviewHistory(key,root),[event])
})
