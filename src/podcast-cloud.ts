import { validWorkspace } from './workspace.ts'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { readPart, transcribePart, type Recording } from './podcast-audio.ts'
import type { Signal } from './types.ts'

export type { Recording }
export type PodcastOptions={
  scheduled?:boolean
  counts?:Record<string,number>
  reserveMinutes?:(id:string,minutes:number)=>Promise<boolean>
}
type Talk={signal:Signal,recording?:Recording}
const progress=z.strictObject({
  offset:z.int().min(1).max(120_000_000),
  seconds:z.number().min(0).max(32_000),
  cue:z.object({second:z.int().min(0).max(32_000),text:z.string().max(170)}).optional()
})
type Progress=z.infer<typeof progress>
type Cache={
  read:(key:string)=>Promise<{state:Progress,etag:string}|null>
  write:(key:string,state:Progress,etag?:string)=>Promise<string>
}

export async function cloudCache():Promise<Cache>{
  const workspace=process.env.WATERFLOW_WORKSPACE
  if(!validWorkspace(workspace)||!process.env.BLOB_READ_WRITE_TOKEN)
    throw Error('Missing private podcast storage')
  const {get,put}=await import('@vercel/blob')
  const path=(key:string)=>'waterflow/'+workspace+'/podcasts/'+key+'.json'
  return {
    async read(key){
      const res=await get(path(key),{access:'private',useCache:false,abortSignal:AbortSignal.timeout(6000)})
      if(!res)return null
      if(res.statusCode!==200||res.blob.pathname!==path(key)||res.blob.size>2048||!res.blob.etag)
        throw Error('Unexpected private podcast object')
      return {state:progress.parse(await new Response(res.stream).json()),etag:res.blob.etag}
    },
    async write(key,state,etag){
      const res=await put(path(key),JSON.stringify(progress.parse(state)),{
        access:'private',addRandomSuffix:false,contentType:'application/json',abortSignal:AbortSignal.timeout(7000),
        ...(etag?{ifMatch:etag}:{allowOverwrite:false})
      })
      if(res.pathname!==path(key)||!res.etag)throw Error('Missing podcast receipt')
      return res.etag
    }
  }
}

export function cacheKey(recording:Recording){
  return createHash('sha256').update([recording.id,recording.etag,recording.size].join('/')).digest('hex').slice(0,32)
}

function findCue(segments:{startSecond:number,text:string}[],offset=0){
  for(const segment of segments){
    const text=segment.text.replace(/\s+/gu,' ').trim()
    const hit=text.search(/\bgrant(?:u|y|ami|ach|em|owi|ów)?\b|\b(?:FENG|NCBR|NCN|ERC|FERS)\b|(?:do)?finansowan|fundusz\S* (?:europej|strukturaln)/iu)
    if(hit<0)continue
    const start=Math.max(0,hit-55)
    return {second:Math.floor(offset+segment.startSecond),text:(start?'…':'')+text.slice(start,start+155)+(text.length>start+155?'…':'')}
  }
}

// Only short evidence is kept. No full speech, audio, inferred speaker or award.
export async function localEvidence(recording:Recording):Promise<Progress|null>{
  const {open,readFile,stat}=await import('node:fs/promises')
  const {join}=await import('node:path')
  if(!/^podcast:[0-9a-f]{24}$/.test(recording.id))throw Error('Invalid recording ID')
  const path=join(process.env.WATERFLOW_DIR||'.waterflow','podcasts',recording.id.slice(8))
  const captions=await stat(path+'.vtt').catch((e:NodeJS.ErrnoException)=>{if(e.code!=='ENOENT')throw e})
  if(!captions)return null
  if(captions.size>1_000_000||(await stat(path+'.mp3')).size!==recording.size)
    throw Error('Mismatched local recording')
  const audio=await open(path+'.mp3','r')
  try{
    const first=await audio.read(Buffer.alloc(4096),0,4096,0)
    if(!first.buffer.equals(recording.prefix))throw Error('Recording has changed')
  }finally{await audio.close()}
  const text=await readFile(path+'.vtt','utf8')
  const time=(stamp:string)=>stamp.split(':').reduce((n,s)=>n*60+Number(s),0)
  const segments=[...text.matchAll(/^(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})\r?\n([^\r\n]+)/gm)]
    .map(m=>({startSecond:time(m[1]),end:time(m[2]),text:m[3]}))
  const last=segments.at(-1)
  if(!text.startsWith('WEBVTT')||!last)throw Error('Invalid local captions')
  return progress.parse({offset:recording.size,seconds:last.end,cue:findCue(segments)})
}

function explain(talk:Talk,state:Progress,done:boolean){
  const cue=state.cue
  const stamp=cue?new Date(cue.second*1000).toISOString().slice(11,19):''
  talk.signal.evidence+=' · Transkrypcja automatyczna'+(done?'':' częściowa')+
    (cue?' · '+stamp+' · „'+cue.text+'” · Odsłuchaj i potwierdź rozmówcę.':
      ' · Nie znaleziono frazy dotyczącej finansowania w przetworzonej części.')
}

export async function annotatePodcasts(talks:Talk[],options:PodcastOptions&{counts:Record<string,number>},
  warn?:(name:string,error:unknown)=>void,cache?:Cache){
  const {counts,reserveMinutes}=options
  const cloud=process.env.WATERFLOW_STORAGE==='cloud'
  const value=Number(process.env.WATERFLOW_PODCAST_MINUTES_PER_DAY)
  const budget=cloud&&Number.isInteger(value)&&value>0&&value<=30?value:0
  counts.podcastBudget=budget
  const enabled=cloud&&options.scheduled&&budget>0
  let secret=process.env.AI_GATEWAY_API_KEY
  if(enabled&&reserveMinutes&&!secret&&process.env.VERCEL){
    const {getVercelOidcToken}=await import('@vercel/oidc')
    secret=await getVercelOidcToken().catch(()=>undefined)
  }
  if(enabled&&(!reserveMinutes||!secret))warn?.('configuration',Error('Missing transcription setup'))
  const store=cloud?(cache??await cloudCache()):null
  const stop=AbortSignal.timeout(85_000)
  let remaining=enabled&&reserveMinutes&&secret?budget:0
  for(const talk of talks){
    let state:Progress|undefined
    const item=talk.recording
    if(!item){
      if(cloud)warn?.('transcription',Error('Podcast recording could not be processed'))
      continue
    }
    try{
      const key=cacheKey(item)
      const saved=await store?.read(key)
      state=saved?.state
      if(!store&&!process.env.VERCEL)state=await localEvidence(item)??undefined
      let etag=saved?.etag
      while(store&&reserveMinutes&&secret&&remaining>0&&state?.offset!==item.size&&!stop.aborted){
        const offset=state?.offset??0
        const elapsed=state?.seconds??0
        const part=await readPart(item,offset,60*Math.min(remaining,2),
          AbortSignal.any([stop,AbortSignal.timeout(15_000)]))
        const cost=Math.ceil(part.duration/60)
        // Require prepaid headroom even if team-level BYOK fallback settings change.
        if(process.env.VERCEL){
          const balance=await fetch('https://ai-gateway.vercel.sh/v1/credits',{
            headers:{Authorization:'Bearer '+secret},redirect:'error',signal:AbortSignal.timeout(6000)})
          if(!balance.ok||!(Number((await balance.json()).balance)>=0.10)){
            warn?.('credits',Error('Gateway credit could not be confirmed'))
            remaining=0
            break
          }
        }
        if(!await reserveMinutes(key+'-'+offset,cost)){
          warn?.('reservation',Error('Podcast limit exhausted or segment previously reserved'))
          break
        }
        remaining-=cost
        const segments=await transcribePart(part.audio,secret,AbortSignal.any([stop,AbortSignal.timeout(45_000)]))
        const next:Progress={offset:offset+part.consumed,seconds:elapsed+part.duration,cue:state?.cue??findCue(segments,elapsed)}
        etag=await store.write(key,next,etag)
        state=next
        counts.podcastChunks++
      }
    }catch{
      warn?.('transcription',Error('Podcast recording could not be processed'))
    }
    if(!state)continue
    const done=state.offset===item.size
    if(done){counts.podcastPending--;counts.podcastTranscribed++}
    explain(talk,state,done)
  }
}
