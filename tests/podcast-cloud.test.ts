import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { annotatePodcasts, localEvidence, cacheKey } from '../src/podcast-cloud.ts'
import { mp3Part, readPart } from '../src/podcast-audio.ts'
import { pcssEpisodes } from '../src/podcasts.ts'

const url='https://www.pcss.pl/files/2026/04/pcss-podcast-30.mp3'
const frame=Buffer.alloc(576)
frame.writeUInt32BE(0xfffbb464) // 24 ms at 192 kb/s and 48 kHz
const audio=Buffer.concat(Array(3000).fill(frame))
function talk(){
  const item=pcssEpisodes('<div class="et_pb_row"><p>Tytuł</p><p>PCSS Talks, 01.04.2026</p>'+
    '<p>Projekt FENG. Jan Test (PCSS) opisuje wyniki.</p><audio><source src="'+url+'"></audio></div>')[0]
  return {...item,recording:{id:item.signal.id,audio:url,size:audio.length,etag:'"v1"',prefix:audio.subarray(0,4096)}}
}
const stats=()=>({podcastTranscribed:0,podcastChunks:0,podcastPending:1,podcastBudget:0})
function setup(t:TestContext,fail=false){
  const before=process.env
  process.env={...before,AI_GATEWAY_API_KEY:'fake',WATERFLOW_STORAGE:'cloud',WATERFLOW_PODCAST_MINUTES_PER_DAY:'1'}
  t.after(()=>{process.env=before})
  const calls:string[]=[]
  t.mock.method(globalThis,'fetch',async(address:string,init:RequestInit)=>{
    calls.push(address)
    assert.equal(init.redirect,'error')
    const headers=new Headers(init.headers)
    if(address===url){
      assert.equal(headers.get('if-range'),'"v1"')
      const start=Number(headers.get('range')!.match(/^bytes=(\d+)-/s)![1])
      return new Response(audio.subarray(start),{status:206,headers:{'content-type':'audio/mpeg',etag:'"v1"',
        'content-range':'bytes '+start+'-'+(audio.length-1)+'/'+audio.length}})
    }
    assert.equal(address,'https://ai-gateway.vercel.sh/v4/ai/transcription-model')
    assert.equal(headers.get('ai-model-id'),'openai/whisper-1')
    assert.equal(headers.get('authorization'),'Bearer fake')
    const body=JSON.parse(String(init.body))
    assert.deepEqual(body.providerOptions.gateway.only,['openai'])
    assert.ok(Buffer.from(body.audio,'base64').length<=60*24_000)
    if(fail)throw Error('Connection interrupted after submission')
    return Response.json({text:'unrelated full transcript',segments:[{text:'Mamy grant',startSecond:2.5}]})
  })
  type Cache=NonNullable<Parameters<typeof annotatePodcasts>[3]>
  const entries=new Map<string,NonNullable<Awaited<ReturnType<Cache['read']>>>>()
  const cache:Cache={
    async read(key){return entries.get(key)??null},
    async write(key,state,etag){
      assert.equal(entries.get(key)?.etag,etag)
      const next='version-'+state.offset
      entries.set(key,{state,etag:next})
      return next
    }
  }
  return {calls,cache,entries}
}

test('MP3 boundaries skip ID3 tags and malformed frames stop processing',async()=>{
  const header=Buffer.from('49443303000000000000','hex')
  const trailer=Buffer.alloc(128)
  trailer.write('TAG')
  const bytes=Buffer.concat([header,frame,frame,trailer])
  const part=mp3Part(bytes,true,true,60)
  assert.equal(part.duration,0.048)
  assert.equal(part.consumed,bytes.length)
  assert.equal(part.audio.length,2*frame.length)
  assert.throws(()=>mp3Part(Buffer.alloc(100),true,true,60))
  await assert.rejects(readPart({...talk().recording,audio:'https://other.invalid/file.mp3'},0,60,AbortSignal.timeout(100)),/host/)
})

test('paid transcription needs live schedule, positive budget and a successful reservation',async t=>{
  const {cache,calls}=setup(t)
  const reserveMinutes=async()=>false
  const warnings:string[]=[]
  for(const [scheduled,budget,reserve] of [[false,'1',reserveMinutes],[true,'0',reserveMinutes],
    [true,'31',reserveMinutes],[true,'1',undefined]] as const){
    process.env.WATERFLOW_PODCAST_MINUTES_PER_DAY=budget
    await annotatePodcasts([talk()],{scheduled,counts:stats(),reserveMinutes:reserve},name=>warnings.push(name),cache)
  }
  assert.deepEqual(calls,[])
  const item=talk()
  await annotatePodcasts([item],{scheduled:true,counts:stats(),reserveMinutes},name=>warnings.push(name),cache)
  assert.deepEqual(calls,[url])
  assert.deepEqual(warnings,['configuration','reservation'])
  assert.doesNotMatch(item.signal.evidence,/Transkrypcja/)
})

test('chunking resumes at a frame, preserves notes and only caches one unattributed excerpt',async t=>{
  const {cache,entries,calls}=setup(t)
  const reservations=new Set<string>()
  const reserveMinutes=async(id:string,minutes:number)=>{
    assert.equal(minutes,1)
    assert.equal(reservations.has(id),false)
    reservations.add(id)
    return true
  }
  const warnings:string[]=[]
  for(const step of [1,2,3]){
    const item=talk(),counts=stats()
    await annotatePodcasts([item],{scheduled:true,counts,reserveMinutes},name=>warnings.push(name),cache)
    assert.deepEqual(warnings,[])
    assert.equal(counts.podcastChunks,Number(step<3))
    assert.equal(counts.podcastTranscribed,Number(step>1))
    assert.equal(counts.podcastPending,Number(step===1))
    assert.equal(item.signal.kind,'context')
    assert.match(item.signal.evidence,/opis odcinka.*Transkrypcja automatyczna.*00:00:02.*Mamy grant/)
    assert.equal(item.signal.evidence.includes('częściowa'),step===1)
  }
  assert.equal(calls.length,4)
  assert.equal(reservations.size,2)
  assert.equal(entries.size,1)
  assert.doesNotMatch(JSON.stringify([...entries]),/unrelated full transcript/)
  const r=talk().recording
  assert.notEqual(cacheKey(r),cacheKey({...r,etag:'"v2"'}))
})

test('local VTT seeding checks recording identity and never stores the full captions',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'podcast-seed-'))
  const prev=process.env
  process.env={...prev,WATERFLOW_DIR:dir}
  t.after(()=>{process.env=prev;rmSync(dir,{recursive:true,force:true})})
  mkdirSync(join(dir,'podcasts'))
  const recording=talk().recording
  const path=join(dir,'podcasts',recording.id.slice(8))
  writeFileSync(path+'.mp3',audio)
  writeFileSync(path+'.vtt','WEBVTT\n\n00:00:00.000 --> 00:00:03.000\nSkip this\n\n00:00:06.000 --> 00:01:12.000\nProjekt FENG\n')
  const state=await localEvidence(recording)
  assert.deepEqual(state,{offset:audio.length,seconds:72,cue:{second:6,text:'Projekt FENG'}})
  await assert.rejects(localEvidence({...recording,prefix:Buffer.alloc(4096)}),/changed/)
})

test('interrupted gateway calls are not retried and a held chunk does not block a different episode',async t=>{
  const {cache,entries,calls}=setup(t,true)
  const reserved=new Set<string>()
  const reserveMinutes=async(id:string)=>{
    if(reserved.has(id))return false
    reserved.add(id)
    return true
  }
  const first=talk(),second=talk()
  second.recording.id='podcast:222222222222222222222222'
  const warnings:string[]=[]
  const warn=(name:string)=>warnings.push(name)
  await annotatePodcasts([first],{scheduled:true,counts:stats(),reserveMinutes},warn,cache)
  assert.deepEqual(warnings,['transcription'])
  assert.equal(entries.size,0)
  assert.equal(calls.length,2)
  await annotatePodcasts([first,second],{scheduled:true,counts:stats(),reserveMinutes},warn,cache)
  assert.deepEqual(warnings,['transcription','reservation','transcription'])
  assert.equal(reserved.size,2)
  assert.equal(calls.length,5)
  assert.equal(entries.size,0)
  assert.doesNotMatch(first.signal.evidence,/Transkrypcja/)
})
