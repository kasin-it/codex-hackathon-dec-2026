import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recordChanges } from '../src/sdr-queue.ts'
import { buildQueue, inputSchema, warsawDay } from '../src/pipeline.ts'
import { tempDir } from './temp-dir.ts'
import { saveBatch } from '../src/storage.ts'
import { agentAction } from '../src/service.ts'
import { z } from 'zod'

test('each active key keeps its latest change across repeated and older-format scans',()=>{
  const rows=[{key:'a',revision:'one'},{key:'b',revision:'two'}]
  const first=recordChanges(rows,'2026-12-17')
  assert.deepEqual(first.changedKeys,['a','b'])
  const next=recordChanges([rows[0],{...rows[1],revision:'three'}],'2026-12-18',
    {...first,rows,day:'2026-12-17'})
  assert.deepEqual(next.changedKeys,['b'])
  assert.deepEqual(next.lastChanges,{a:{day:'2026-12-17',kind:'new'},b:{day:'2026-12-18',kind:'updated'}})
  const legacy=recordChanges([rows[1]],'2026-12-19',{day:'2026-12-18',rows,changedKeys:['a','b']})
  assert.deepEqual(legacy.changedKeys,[])
  assert.deepEqual(legacy.lastChanges,{b:{day:'2026-12-18',kind:'changed'}})
})

test('briefs support multi-day catch-up, paging, refresh of permissions and stale snapshots',async t=>{
  const dir=tempDir(t),env=process.env
  process.env={WATERFLOW_WORKSPACE:'testing',WATERFLOW_STORAGE:'local',WATERFLOW_DIR:dir}
  t.after(()=>{process.env=env})
  const day=warsawDay()
  const signals=Array.from({length:6},(_,i)=>({id:'job:'+i,kind:'context',org:'School '+i,title:'Grants job',
    evidence:'Recruitment',url:'https://example.org/',at:day}))
  const rows=buildQueue(inputSchema.parse({signals}),[],day)
  const changes=recordChanges(rows,'2026-01-01')
  const history=recordChanges(rows,day,{rows,day:'2026-01-01',...changes})
  const saved={version:1,day,created:new Date().toISOString(),signals,calls:[],counts:{},...history}
  await saveBatch(saved)
  const get=async(args:Parameters<typeof agentAction>[1])=>z.object({
    total:z.number(),nextPage:z.number().nullable(),briefs:z.array(z.object({key:z.string(),angle:z.string().optional(),sendAllowed:z.literal(false)}))
  }).parse(await agentAction('briefs',args))
  assert.equal((await get({})).total,0)
  assert.equal((await get({since:'2026-01-02'})).total,0)
  assert.equal((await get({scope:'all',lane:'retry'})).total,0)
  const first=await get({since:'2026-01-01'})
  assert.equal(first.nextPage,2)
  const last=await get({since:'2026-01-01',page:2})
  assert.equal(last.nextPage,null)
  assert.equal(new Set([...first.briefs,...last.briefs].map(b=>b.key)).size,6)
  assert.ok(first.briefs[0].angle)
  process.env.WATERFLOW_CLIENTS_JSON=JSON.stringify(signals.map(s=>({id:s.id,org:s.org,permission:'opted-out'})))
  assert.ok((await get({scope:'all'})).briefs.every(b=>!b.angle))
  delete process.env.WATERFLOW_CLIENTS_JSON
  await saveBatch({...saved,day:'2000-01-01',created:new Date(Date.parse(saved.created)+1000).toISOString()})
  assert.ok((await get({scope:'all'})).briefs.every(b=>!b.angle))
})
