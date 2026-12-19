import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { saveBatch, loadBatch } from '../src/storage.ts'
import { cloudSnapshots } from '../src/storage/cloud.ts'

const created='2026-12-19T13:00:00.000Z'
const batch={created,signals:[{org:'Łódź'}],calls:[]}

test('explicit local mode handles large batches atomically and scopes reads to a workspace',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'waterflow-snapshot-'))
  const original=process.env
  process.env={WATERFLOW_DIR:dir,WATERFLOW_STORAGE:'local',WATERFLOW_WORKSPACE:'one'}
  t.after(()=>{process.env=original;rmSync(dir,{recursive:true,force:true})})
  const file=join(dir,'snapshots','one.json')
  assert.equal(await loadBatch(),null)
  const large={...batch,body:'a'.repeat(3_200_000)}
  await saveBatch(large)
  assert.deepEqual(await loadBatch(),large)
  assert.equal(statSync(file).mode&0o777,0o600)
  await saveBatch(large)
  await assert.rejects(saveBatch({...batch,created:'2026-12-18T00:00:00.000Z'}),/newer/)
  await assert.rejects(saveBatch(batch),/conflicting/)
  process.env.WATERFLOW_WORKSPACE='two'
  assert.equal(await loadBatch(),null)
  await saveBatch(batch)
  process.env.WATERFLOW_WORKSPACE='one'
  assert.deepEqual(await loadBatch(),large)
  writeFileSync(file,'{')
  await assert.rejects(loadBatch(),SyntaxError)
})

test('incomplete config, bad workspace, invalid timestamp and local writes on Vercel fail closed',async t=>{
  const original=process.env
  process.env={}
  t.after(()=>{process.env=original})
  await assert.rejects(saveBatch({}),/ISO UTC/)
  await assert.rejects(loadBatch(),/WATERFLOW_WORKSPACE/)
  process.env.WATERFLOW_WORKSPACE='../other'
  await assert.rejects(loadBatch(),/Invalid WATERFLOW_WORKSPACE/)
  process.env.WATERFLOW_WORKSPACE='team_1'
  await assert.rejects(loadBatch(),/WATERFLOW_STORAGE/)
  process.env.WATERFLOW_STORAGE='local'
  await assert.rejects(loadBatch(),/WATERFLOW_DIR/)
  process.env.VERCEL='1'
  await assert.rejects(saveBatch(batch),/disabled on Vercel/)
  await assert.rejects(loadBatch(),/disabled on Vercel/)
  process.env.WATERFLOW_STORAGE='cloud'
  await assert.rejects(loadBatch(),/DATABASE_URL/)
  process.env.DATABASE_URL='postgresql://unused.test'
  await assert.rejects(saveBatch(batch),/BLOB_READ_WRITE_TOKEN/)
})

test('the cloud pointer publishes after successful private upload and checks the downloaded bytes',async()=>{
  let pointer:Record<string,string>|undefined, published=false
  const files=new Map<string,string>()
  const storage=cloudSnapshots('team',async (query,workspace,at,id,sha)=>{
    assert.equal(workspace,'team')
    if(query.join('?').includes('INSERT')){
      assert.equal(at,created)
      assert.ok(files.has('waterflow/team/'+id+'.json'))
      pointer={blob_id:id,sha256:sha}
      return [{workspace}]
    }
    return pointer?[pointer]:[]
  },{
    async put(key,text,options){
      assert.deepEqual(options,{access:'private',allowOverwrite:false,addRandomSuffix:false,contentType:'application/json'})
      if(!published)throw Error('offline')
      files.set(key,text)
      return {pathname:key}
    },
    async get(key,options){
      assert.deepEqual(options,{access:'private',useCache:false})
      if(!files.has(key))return null
      return {statusCode:200,blob:{pathname:key},stream:new Response(files.get(key)).body}
    }
  })
  assert.equal(await storage.load(),null)
  await assert.rejects(storage.save(JSON.stringify(batch),created),/offline/)
  assert.equal(await storage.load(),null)
  published=true
  await storage.save(JSON.stringify(batch),created)
  assert.deepEqual(await storage.load(),batch)
  const [key]=files.keys()
  files.set(key,'{"x":1}')
  await assert.rejects(storage.load(),/integrity/)
  files.clear()
  await assert.rejects(storage.load(),/Missing private/)
  pointer={blob_id:'../other.json'}
  await assert.rejects(storage.load(),/Invalid snapshot pointer/)
})
