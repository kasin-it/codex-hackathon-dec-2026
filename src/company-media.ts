import { load } from 'cheerio'
import { z } from 'zod'
import { normalize } from './normalize.ts'
import { radioLinks } from './podcasts.ts'

export type MediaItem={
  title:string, url:string, source:string, evidence:string, kind:'podcast'|'video'|'webinar', date?:string,
  relation:'guest_bio'|'publisher_name'|'channel'|'mention',
  personMentioned:boolean, fundingMention:boolean,
}
type Query={organization:string,person?:string,domain?:string,signal?:AbortSignal}
type Result={items:MediaItem[],warnings:string[]}
const funding=/\b(?:grant\p{L}*|dofinansowan\p{L}*|dotacj\p{L}*|NCN|NCBR|FENG|FERS|Erasmus|Horizon Europe|Horyzont Europa|fundusz\p{L}* (?:UE|Europejsk\p{L}*))\b/iu
const tidy=(t:string)=>t.replace(/\s+/gu,' ').trim()
const folded=(t:string)=>normalize(t).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
const clean=(t:string)=>tidy(t).replace(/\S+@\S+/gu,'[e-mail]').replace(/(?:\+?\d[ ()-]*){9,}/gu,'[numer]')
const publishDate=(s:string)=>z.iso.date().safeParse(s.slice(0,10)).data
const orgName=(s:string)=>folded(s).replace(/\buniwersy(?:tet(?:u|em|owi)|tecie)\b/gu,'uniwersytet')
const includes=(text:string,word:string)=>!!word&&(' '+text+' ').includes(' '+word+' ')
const host=(value:string)=>value.toLowerCase().replace(/^www\./,'')
const getText=(s:unknown)=>typeof s==='string'?s:''

function excerpt(text:string,near?:RegExp){
  const words=clean(text).split(' ')
  const pos=near?words.findIndex((w,i)=>near.test(w+' '+(words[i+1]??''))):-1
  const start=Math.max(0,pos-5)
  return (start?'…':'')+words.slice(start,start+18).join(' ').slice(0,165)+(start+18<words.length?'…':'')
}

// Requests are constructed only for fixed provider hosts. Neither sender domains,
// personal names, feed URLs nor untrusted audio enclosures are fetched.
export async function readPublicFeed(url:string,signal:AbortSignal){
  const res=await fetch(url,{signal,redirect:'error',headers:{'user-agent':'Waterflow/1.0 (https://waterflow.app/)'}})
  const max=1_000_000
  if(!res.ok||!res.body||Number(res.headers.get('content-length'))>max){
    await res.body?.cancel()
    throw Error('Media source unavailable')
  }
  let size=0
  const chunks:Uint8Array[]=[]
  for await (const chunk of res.body){
    if((size+=chunk.byteLength)>max)throw Error('Media response too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function target({organization,person='',domain=''}:Query){
  const name=tidy(organization.replace(/\s+(?:sp(?:ółka)?\.? z (?:o\.?\s*o\.?|ograniczoną odpowiedzialnością)|s\.?\s*a\.?|spółka akcyjna)$/iu,''))
  if(name.length<3||name.length>120||!/\p{L}{2}/u.test(name)||/\d{6}/u.test(name)||
    !/^[\p{L}\d &()'„”"’–-]+$/u.test(name.replace(/\. /g,' '))||/[\r\n]/u.test(organization))return
  const org=orgName(name)
  const acronym=name.match(/^(?:Uniwersytet|Fundacja|Stowarzyszenie) ([A-Z]{4,10})$/iu)?.[1]
  const alias=acronym&&acronym===acronym.toUpperCase()?folded(acronym):''
  const speaker=folded(person)
  const website=host(domain)==='swps.edu.pl'?'swps.pl':host(domain)
  return {name,domain:website,term:alias?alias.toUpperCase():name,
    mentions:(text:string)=>includes(orgName(text),org)||includes(folded(text),alias),
    person:(text:string)=>speaker.includes(' ')&&includes(folded(text),speaker)}
}
type Target=NonNullable<ReturnType<typeof target>>

async function apple(q:Target,signal:AbortSignal){
  const params=new URLSearchParams({term:q.name,media:'podcast',entity:'podcastEpisode',country:'pl',limit:'20'})
  const json=JSON.parse(await readPublicFeed('https://itunes.apple.com/search?'+params,signal))
  if(!Array.isArray(json.results))throw Error('Podcast search unavailable')
  const items:MediaItem[]=[]
  for(const entry of json.results.slice(0,20)){
    if(entry?.kind!=='podcast-episode'||!Number.isSafeInteger(entry.trackId)||!Number.isSafeInteger(entry.collectionId))continue
    const title=clean(getText(entry.trackName)).slice(0,220)
    const series=clean(getText(entry.collectionName)).slice(0,120)
    const description=tidy(load(getText(entry.description).slice(0,8000)).text())
    const body=title+' '+description, seriesMatch=q.mentions(series)
    if(!title||!seriesMatch&&!q.mentions(body))continue
    items.push({title,url:'https://podcasts.apple.com/pl/podcast/id'+entry.collectionId+'?i='+entry.trackId,
      source:'Apple Podcasts',date:publishDate(getText(entry.releaseDate)),
      relation:seriesMatch?'publisher_name':'mention',personMentioned:q.person(body),fundingMention:funding.test(body),
      kind:entry.episodeContentType==='video'?'video':'podcast',
      evidence:[series,description?'Opis odcinka · '+excerpt(description,funding):'Tylko metadane odcinka'].filter(Boolean).join(' · ')})
  }
  return items
}

function radioItem(html:string,url:string,q:Target):MediaItem|undefined{
  const $=load(html)
  const title=clean($('h1').first().text()).slice(0,220)
  if(!title)return
  const bio=tidy($('.podcast-guest__description').text())
  const guests=tidy($('.podcast-guest__name').text())
  const turns=$('.podcast-body p').filter((_,e)=>/^transkrypcja$/i.test(tidy($(e).text()))).first().nextAll('p')
    .map((_,e)=>tidy($(e).text())).get()
  const bioMatch=q.mentions(bio)
  const mention=turns.find(t=>q.mentions(t))
  if(!bioMatch&&!mention&&!q.mentions(title))return
  // A mention in the transcript or an employer in the bio does not identify
  // the speaker or prove a grant. Quote the publisher and preserve that distinction.
  const part=turns.find(t=>funding.test(t)&&q.mentions(t))||mention||
    (bioMatch?turns.find(t=>funding.test(t)):undefined)
  const evidence=[bioMatch?'Biogram gościa · '+excerpt(bio):'Wzmianka o organizacji',
    part?'Transkrypcja wydawcy · fragment '+(turns.indexOf(part)+1)+' · '+excerpt(part,funding):undefined,
    part&&funding.test(part)?'Potwierdź rozmówcę i beneficjenta.':undefined]
  return {title,url,source:'Radio Naukowe',kind:'podcast',relation:bioMatch?'guest_bio':'mention',
    date:publishDate($('time.podcast-player__date').first().attr('datetime')??''),evidence:evidence.filter(Boolean).join(' · '),
    personMentioned:q.person([title,guests,bio,...turns].join(' ')),fundingMention:!!part&&funding.test(part)}
}

async function radio(q:Target,signal:AbortSignal,warnings:string[]){
  const search=await readPublicFeed('https://radionaukowe.pl/?'+new URLSearchParams({s:q.term}),signal)
  const urls=radioLinks(search).slice(0,2)
  const pages=await Promise.allSettled(urls.map(async url=>radioItem(await readPublicFeed(url,signal),url,q)))
  if(pages.some(x=>x.status==='rejected'))warnings.push('Radio Naukowe · niepełny odczyt')
  return pages.flatMap(x=>x.status==='fulfilled'&&x.value?[x.value]:[])
}

const wiki='https://www.wikidata.org/w/api.php?'
async function channel(q:Target,signal:AbortSignal){
  if(!q.domain||!z.regexes.domain.test(q.domain))return
  const search=new URLSearchParams({action:'wbsearchentities',language:'pl',limit:'2',format:'json',search:q.name})
  const results=JSON.parse(await readPublicFeed(wiki+search,signal))
  const ids:string[]=results.search.map((e:{id:string})=>e.id).filter((id:string)=>/^Q\d+$/.test(id)).slice(0,2)
  if(!ids.length)return
  const props=new URLSearchParams({action:'wbgetentities',props:'claims',format:'json',ids:ids.join('|')})
  const entities=JSON.parse(await readPublicFeed(wiki+props,signal)).entities
  for(const id of ids){
    const claims=entities[id]?.claims
    const values=(prop:string):string[]=>(claims?.[prop]??[]).filter((x:{rank:string})=>x.rank!=='deprecated')
      .map((x:{mainsnak:{datavalue?:{value:unknown}}})=>getText(x.mainsnak.datavalue?.value))
    if(!values('P856').some(s=>host(URL.parse(s)?.hostname??'')===q.domain))continue
    const account=values('P2397').find(s=>/^UC[\w-]{22}$/.test(s))
    if(account)return account
  }
}

async function videos(q:Target,signal:AbortSignal){
  const account=await channel(q,signal)
  if(!account)return []
  const $=load(await readPublicFeed('https://www.youtube.com/feeds/videos.xml?channel_id='+account,signal),{xmlMode:true})
  const publisher=clean($('feed>title').text())
  if(!q.mentions(publisher))return []
  const items:MediaItem[]=[]
  $('entry').slice(0,15).each((_,e)=>{
    const row=$(e),id=row.find('yt\\:videoId').text(),title=clean(row.find('title').first().text()).slice(0,220)
    if(!/^[\w-]{11}$/.test(id)||!title||row.find('yt\\:channelId').text()!==account)return
    const description=tidy(row.find('media\\:description').text()),text=title+' '+description
    items.push({title,url:'https://www.youtube.com/watch?v='+id,source:'YouTube',date:publishDate(row.find('published').text()),
      relation:'channel',personMentioned:q.person(text),fundingMention:funding.test(text),
      kind:/\bwebinar\p{L}*/iu.test(title)?'webinar':'video',
      evidence:publisher+' · '+(description?'Opis nagrania · '+excerpt(description,funding):'Tylko metadane nagrania')})
  })
  return items
}

export async function searchCompanyMedia(input:Query):Promise<Result>{
  const q=target(input)
  if(!q)return {items:[],warnings:['Brak poprawnej publicznej nazwy organizacji']}
  const warnings:string[]=[]
  const timeout=AbortSignal.timeout(8000)
  const signal=input.signal?AbortSignal.any([input.signal,timeout]):timeout
  const sources=['Apple Podcasts','Radio Naukowe','Wikidata / YouTube']
  const feeds=await Promise.allSettled([apple(q,signal),radio(q,signal,warnings),videos(q,signal)])
  const score=(m:MediaItem)=>Number(m.fundingMention)*4+Number(m.personMentioned)*2+Number(m.relation==='guest_bio')
  const rank=(a:MediaItem,b:MediaItem)=>score(b)-score(a)||(b.date??'').localeCompare(a.date??'')
  const items:MediaItem[]=[]
  for(const [index,result] of feeds.entries()){
    if(result.status==='rejected'){warnings.push(sources[index]);continue}
    const byUrl=new Map(result.value.map(m=>[m.url,m]))
    const ranked=[...byUrl.values()].sort(rank)
    items.push(...ranked.slice(0,3))
  }
  return {items:items.sort(rank),warnings}
}
