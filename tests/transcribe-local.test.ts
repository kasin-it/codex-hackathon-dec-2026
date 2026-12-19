import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { transcribeLocal } from '../src/transcribe-local.ts'

const vtt='WEBVTT\n\n00:00:00.000 --> 00:00:12.000\n Test\n'
function setup(t:TestContext){
  const root=mkdtempSync(join(tmpdir(),'waterflow-speech-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const dir=join(root,'podcasts')
  mkdirSync(dir)
  const model=join(root,'model')
  writeFileSync(model,'fake')
  function add(key:string,url='https://www.pcss.pl/podcast/'){
    const id=key.repeat(24),path=join(dir,id)
    writeFileSync(path+'.mp3','ID3mock')
    writeFileSync(path+'.json',JSON.stringify({signal:{url,id:'podcast:'+id}}))
    return path
  }
  return {root,dir,model,add}
}

test('speech queue skips published transcripts and unrecognized records and converts one file per run',async t=>{
  const {root,model,add}=setup(t)
  writeFileSync(add('a')+'.txt','published')
  add('b','https://other.invalid/')
  const one=add('c'),two=add('d')
  const runner=async(audio:string,weights:string,out:string)=>{
    assert.equal(weights,model)
    assert.ok(audio===one+'.mp3'||audio===two+'.mp3')
    writeFileSync(out+'.vtt',vtt)
  }
  assert.equal(await transcribeLocal(root,model,runner),one+'.vtt')
  assert.equal(readFileSync(one+'.vtt','utf8'),vtt)
  assert.equal(statSync(one+'.vtt').mode&0o777,0o600)
  assert.equal(existsSync(two+'.vtt'),false)
  assert.equal(await transcribeLocal(root,model,runner),two+'.vtt')
  assert.equal(await transcribeLocal(root,model,runner),null)
})
test('failed or empty subtitles never become the cached result',async t=>{
  const {root,dir,model,add}=setup(t)
  const one=add('f')
  await assert.rejects(transcribeLocal(root,model,async(_a,_m,out)=>writeFileSync(out+'.vtt','WEBVTT\n')),/timestamped/)
  assert.equal(existsSync(one+'.vtt'),false)
  assert.equal(readdirSync(dir).length,2)
  await assert.rejects(transcribeLocal(root,model+'.missing'),/Missing local Whisper/)
})
