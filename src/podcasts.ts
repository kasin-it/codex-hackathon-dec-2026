import { createHash, randomUUID } from 'node:crypto'
import { load } from 'cheerio'
import type { Signal } from './types.ts'
import type { PodcastOptions, Recording } from './podcast-cloud.ts'

const radio='https://radionaukowe.pl/?s=grant'
const pcss='https://www.pcss.pl/podcast/'
const tidy=(t:string)=>t.replace(/\s+/gu,' ').trim()
const day=(t:string)=>/^\d{4}-\d{2}-\d{2}$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().startsWith(t)
const episode=/^https:\/\/radionaukowe\.pl\/podcast\/[a-z0-9-]+\/$/
const radioAudio=/^https:\/\/posluchaj\.radionaukowe\.pl\/odcinki\/[\w-]+\.mp3$/
const pcssAudio=/^https:\/\/www\.pcss\.pl\/files\/\d{4}\/\d{2}\/(?:pcss|psnc)-podcast-[\d-]+\.mp3$/
const id=(audio:string)=>'podcast:'+createHash('sha256').update(audio).digest('hex').slice(0,24)
function excerpt(text:string,hit:number){
  return (text.slice(0,hit).split(' ').slice(-6).join(' ')+text.slice(hit).split(' ').slice(0,9).join(' ')).slice(0,180)
}
type Episode={signal:Signal, audio:string, transcript?:string, recording?:Recording}
type Failure=(name:string,error:unknown)=>void

// Match published guest biographies rather than inferring an employer from the
// host's questions. Require a single supported affiliation and one guest.
const affiliations:[RegExp,string][]=[
  [/Uniwersytet(?:em|u)? Śląski(?:m|ego)? w Katowicach/i,'Uniwersytet Śląski w Katowicach'],
  [/Uniwersytet(?:em|u)? (?:im\. )?Adama Mickiewicza w Poznaniu/i,'Uniwersytet im. Adama Mickiewicza w Poznaniu'],
  [/Instytut(?:em|u)? Psychologii Polskiej Akademii Nauk/i,'Instytut Psychologii Polskiej Akademii Nauk'],
  [/Uniwersytet(?:em|u)? Warszawski(?:m|ego)?\b/i,'Uniwersytet Warszawski'],
  [/Uniwersytet(?:em|u)? Jagielloński(?:m|ego)?\b/i,'Uniwersytet Jagielloński'],
  [/Politechnik(?:a|ą|i) Warszawsk(?:a|ą|iej)\b/i,'Politechnika Warszawska'],
]

export function radioLinks(html:string){
  const $=load(html)
  const links=$('a[href]').map((_,a)=>$(a).attr('href')).get().filter(url=>episode.test(url))
  return [...new Set(links)].slice(0,6)
}

export function radioEpisode(html:string,url:string):Episode|undefined{
  if(!episode.test(url))return
  const $=load(html)
  const guests=new Set($('.podcast-guest__name').map((_,e)=>tidy($(e).text())).get())
  if(guests.size!==1)return
  const guest=[...guests][0].replace(/^(?:(?:prof\.|dr|hab\.|mgr|inż\.) )+/i,'')
  if(!/^\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)+$/u.test(guest))return
  const matches=affiliations.filter(([pattern])=>pattern.test(tidy($('.podcast-guest__description').first().text())))
  if(matches.length!==1)return
  const title=tidy($('h1').first().text())
  const at=$('time.podcast-player__date').first().attr('datetime')??''
  const audio=$('source[src]').map((_,e)=>$(e).attr('src')).get().find(a=>radioAudio.test(a))
  if(!audio||!title||!day(at))return
  const paragraphs=$('.podcast-body p').filter((_,e)=>/^transkrypcja$/i.test(tidy($(e).text()))).first().nextAll('p')
  paragraphs.find('br').replaceWith('\n')
  const turns=paragraphs.map((_,e)=>$(e).text()).get().join('\n').split('\n').map(tidy).filter(Boolean)
  const initials=guest.split(/[ -]/).map(s=>s[0]+'.').join('')
  let identified=false
  for(const [i,turn] of turns.entries()){
    if(turn.startsWith(guest+':'))identified=true
    if(!identified||(!turn.startsWith(guest+':')&&!turn.startsWith(initials+':')))continue
    const text=turn.slice(turn.indexOf(':')+1).trim()
    if(!/\b(?:Sonata|Opus|Preludium|ERC|NCN|NCBR|FENG|FERS)\b|Narodow\S+ Centrum Nauki/iu.test(text))continue
    const hit=text.search(/\bgrant(?:u|y|ami|ach|em|owi|ów)?\b|\bdofinansowan|\bNCN\b|\bFENG\b/iu)
    if(hit<0)continue
    const evidence='Radio Naukowe · '+guest+' · transkrypcja, fragment '+(i+1)+' · „…'+excerpt(text,hit)+'…” · Afiliacja z biogramu. Potwierdź beneficjenta.'
    return {audio,transcript:turns.join('\n'),signal:{
      id:id(audio),title:'Radio Naukowe · '+title,at,url,kind:'context',org:matches[0][1],evidence,topics:['rd']
    }}
  }
}

// The PCSS index supplies programme notes. They are never labelled as speech.
export function pcssEpisodes(html:string):Episode[]{
  const $=load(html)
  const items=new Map<string,Episode>()
  $('audio').each((_,e)=>{
    const row=$(e).closest('.et_pb_row')
    const audio=($(e).find('source').attr('src')??'').split('?')[0]
    const [title,stamp,...description]=row.find('p').map((_,p)=>tidy($(p).text())).get().filter(Boolean)
    const at=stamp?.match(/^PCSS Talks, (\d\d)\.(\d\d)\.(\d{4})$/)
    if(!pcssAudio.test(audio)||!title||!at)return
    const date=at[3]+'-'+at[2]+'-'+at[1]
    const body=description.join(' ')
    const funding=body.search(/\bFENG\b|współfinansowan\S* ze środków UE|dofinansowan\S* z funduszy/iu)
    if(funding<0||!day(date)||!/(?:\(PCSS\)|Poznańsk\S+ Centrum Superkomputerowo-Sieciow)/iu.test(body))return
    const evidence='PCSS Talks · opis odcinka · …'+excerpt(body,funding)+'… · Potwierdź rolę PCSS w projekcie. Audio: '+audio
    items.set(audio,{audio,signal:{id:id(audio),title:'PCSS Talks · '+title,at:date,url:pcss,kind:'context',
      org:'Poznańskie Centrum Superkomputerowo-Sieciowe',evidence,topics:['rd']}})
  })
  return [...items.values()].slice(0,3)
}

async function download(url:string,limit:number,audio=false,preview?:Episode){
  if(audio ? !(radioAudio.test(url)||pcssAudio.test(url)) : !(url===radio||url===pcss||episode.test(url)))
    throw Error('Unsupported podcast URL')
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(limit>2_000_000?60000:10000),
    headers:preview?{Range:'bytes=0-4095'}:{}})
  if(!res.body || res.status!==(preview?206:200) || (audio&&!/^audio\/(mpeg|mp3)\b/i.test(res.headers.get('content-type')??'')) ||
    Number(res.headers.get('content-length'))>limit){
    await res.body?.cancel()
    throw Error('Unexpected podcast response '+res.status)
  }
  let size=0
  const chunks:Uint8Array[]=[]
  for await (const chunk of res.body){
    size+=chunk.length
    if(size>limit)throw Error('Podcast exceeds download limit')
    chunks.push(chunk)
  }
  const bytes=Buffer.concat(chunks)
  if(!size||audio&&!(bytes.toString('ascii',0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224))
    throw Error('Invalid podcast body')
  if(preview&&pcssAudio.test(url)){
    const size=Number(res.headers.get('content-range')?.match(/^bytes 0-4095\/(\d+)$/)?.[1])
    const etag=res.headers.get('etag')
    if(etag&&/^"[\w.-]{1,120}"$/.test(etag)&&size>4096&&size<=120_000_000&&bytes.length===4096)
      preview.recording={audio:url,id:id(url),etag,size,prefix:bytes}
  }
  return bytes
}

async function discover(onFailure?:Failure){
  const page=async(url:string)=>(await download(url,1_000_000)).toString()
  const capture=async(name:string,read:()=>Promise<Episode[]>)=>{
    try{return await read()}catch(error){
      if(!onFailure)throw error
      onFailure(name,error)
      return []
    }
  }
  const [research,talks]=await Promise.all([
    capture('radio',async()=>{
      const links=radioLinks(await page(radio))
      if(!links.length)throw Error('No Radio Naukowe episodes found')
      const items:Episode[]=[]
      // Two concurrent episode reads at most.
      for(let i=0;i<links.length;i+=2){
        const pairs=await Promise.all(links.slice(i,i+2).map(url=>capture('radio',async()=>{
          const item=radioEpisode(await page(url),url)
          return item?[item]:[]
        })))
        items.push(...pairs.flat())
      }
      return items
    }),
    capture('pcss',async()=>{
      const html=await page(pcss)
      if(!html.includes('<audio'))throw Error('No PCSS audio index found')
      return pcssEpisodes(html)
    })
  ])
  return [...research,...talks]
}

export async function checkedEpisodes(onFailure?:Failure){
  const items=await discover(onFailure)
  const valid:Episode[]=[]
  for(let i=0;i<items.length;i+=3){
    const checks=await Promise.all(items.slice(i,i+3).map(async item=>{
      try{
        await download(item.audio,4096,true,item)
        return [item]
      }catch(error){
        if(!onFailure)throw error
        onFailure(radioAudio.test(item.audio)?'radio':'pcss',error)
        return []
      }
    }))
    valid.push(...checks.flat())
  }
  return valid
}

export async function scrapePodcasts(onFailure?:Failure,archive=false,options:PodcastOptions={}):Promise<Signal[]>{
  const valid=await checkedEpisodes(onFailure)
  if(archive && !process.env.VERCEL){
    try { await archiveEpisodes(valid,onFailure) }
    catch(error){ if(onFailure)onFailure('archive',error); else throw error }
  }
  const talks=valid.filter(item=>pcssAudio.test(item.audio))
  const counts=options.counts??{}
  counts.podcastPublished=valid.length-talks.length
  counts.podcastPending=talks.length
  counts.podcastChunks=counts.podcastTranscribed=counts.podcastBudget=0
  if(talks.length&&(process.env.WATERFLOW_STORAGE==='cloud'||archive)){
    try{
      const {annotatePodcasts}=await import('./podcast-cloud.ts')
      await annotatePodcasts(talks,{...options,counts},onFailure)
    }catch{onFailure?.('transcription',Error('Podcast transcription unavailable'))}
  }
  return valid.map(item=>item.signal)
}

// Full downloads and publisher transcripts are only archived locally.
async function archiveEpisodes(items:Episode[],onFailure?:Failure){
  const {join}=await import('node:path')
  const {mkdirSync,writeFileSync,renameSync,rmSync,existsSync}=await import('node:fs')
  const dir=join(process.env.WATERFLOW_DIR||'.waterflow','podcasts')
  const save=(path:string,data:string|Buffer)=>{
    const tmp=path+'.'+randomUUID()
    try{writeFileSync(tmp,data,{flag:'wx',mode:0o600});renameSync(tmp,path)}
    finally{rmSync(tmp,{force:true})}
  }
  mkdirSync(dir,{recursive:true,mode:0o700})
  const fetched=new Set<string>()
  for(const {audio,signal,transcript} of items){
    try{
      const path=join(dir,signal.id.slice('podcast:'.length))
      if(transcript)save(path+'.txt',transcript)
      save(path+'.json',JSON.stringify({signal,audio},null,2))
      const source=new URL(audio).hostname
      if(!existsSync(path+'.mp3')&&!fetched.has(source)){
        fetched.add(source)
        const bytes=await download(audio,120_000_000,true)
        save(path+'.mp3',bytes)
      }
    }catch(error){
      if(onFailure)onFailure('archive',error)
      else console.warn('Podcast archive failed:',String(error))
    }
  }
}
if(import.meta.main)scrapePodcasts((name,error)=>{
  console.error(name,String(error));process.exitCode=1
},process.argv[2]==='--download').then(rows=>console.log(JSON.stringify(rows,null,2)))
