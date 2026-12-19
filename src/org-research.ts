import {load} from 'cheerio'
import {z} from 'zod'
import {readPublicFeed,searchCompanyMedia,type MediaItem} from './company-media.ts'
import {normalize} from './normalize.ts'
import {warsawDay,type Contact} from './pipeline.ts'

type Site={names:string[],url:string,html?:[row:string,title:string,date:string]}
const sites:Site[]=[
  {names:['Uniwersytet Civitas','Collegium Civitas'],url:'https://civitas.edu.pl/pl/uczelnia/aktualnosci',
    html:['article.post-tile','.post-title a','.post-date']},
  {names:['Uniwersytet SWPS','SWPS Uniwersytet Humanistycznospołeczny'],url:'https://swps.pl/my-uniwersytet/aktualnosci/aktualnosci',
    html:['main .big-card','a h3','.last-modified span']},
  {names:['Poznańskie Centrum Superkomputerowo-Sieciowe','PCSS'],url:'https://www.pcss.pl/feed/'},
  {names:['Sieć Badawcza Łukasiewicz'],url:'https://lukasiewicz.gov.pl/feed/'},
  {names:['Grantera'],url:'https://grantera.pl/feed/'},
  {names:['BLDG'],url:'https://bldg.pl/feed/'},
  {names:['mdotacje','mdotacje.pl'],url:'https://mdotacje.pl/feed/'},
  {names:['INTERMAG sp. z o.o.','INTERMAG spółka z ograniczoną odpowiedzialnością'],url:'https://intermag.pl/feed/'},
  {names:['Uniwersytet w Białymstoku'],url:'https://uwb.edu.pl/aktualnosci',html:['.news-item','h4.title','.date']},
  {names:['Uniwersytet Warszawski'],url:'https://www.uw.edu.pl/feed/'},
  {names:['Politechnika Warszawska'],url:'https://www.pw.edu.pl/rss.xml'},
  {names:['Politechnika Gdańska'],url:'https://pg.edu.pl/aktualnosci',
    html:['main a.news-list__item','.news-list__title','div:has(> .tag) + div']},
  {names:['Politechnika Wrocławska'],url:'https://pwr.edu.pl/uczelnia/aktualnosci',html:['.news-item','a.title','.date']},
  {names:['Uniwersytet Warmińsko-Mazurski w Olsztynie'],url:'https://uwm.edu.pl/aktualnosci',html:['a[href^="/aktualnosci/"]','h2','time']},
  {names:['Innology'],url:'https://www.innology.pro/',html:['.mosaic a[href^="/czytelnia/"]','h3','time']}
]
const siteFor=(organization:string)=>sites.find(site=>site.names.some(name=>normalize(name)===normalize(organization)))
type Registry=Pick<Contact,'org'|'url'>
// The scanner supplies directory rows matched by organizationRows. Only an
// exact public registry name may be used for a podcast search outside sites.
export function registryMatch(organization:string,contacts:Registry[]){
  return contacts.find(c=>normalize(c.org)===normalize(organization)&&
    /^https:\/\/radon\.nauka\.gov\.pl\/opendata\/polon\/institutions\?institutionUuid=[a-f0-9-]{36}$/i.test(c.url)&&
    z.uuid().safeParse(c.url.split('=')[1]).success)
}
export const supportsResearch=(organization:string):boolean=>!!siteFor(organization)
type Query={organization:string,person?:string,domain?:string,day?:string,signal?:AbortSignal,registry?:Registry}
export type ResearchItem=(MediaItem|Omit<MediaItem,'kind'|'relation'>&{kind:'news',relation:'official_site'})&{date:string}
type Result={items:ResearchItem[],warnings:string[]}
const clean=(s:string)=>s.replace(/\s+/gu,' ').trim()
const host=(s:string)=>s.toLowerCase().replace(/^www\./,'').replace(/^swps\.edu\.pl$/,'swps.pl')
const funding=/(?:\b(?:grant\p{L}*|NCN|NCBR|FENG|FERS|Erasmus|KPO|Horizon Europe|Horyzont Europa|dofinansowan\p{L}*|dotacj\p{L}*|fundusz\p{L}* (?:UE|Europejsk\p{L}*))\b|Narodowe Centrum Nauki|Ścieżk[ai] SMART)/iu
const relevant=/(?:projekt\p{L}*|projekcie)(?!\p{L}| ustaw)|współprac|partnerstw|konsorcj|wdrożeni|badani[aue]|innowac|B\+R/iu
const months='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ')

function parseDate(raw:string){
  const value=clean(raw)
  if(/^\d{4}-\d\d-\d\d(?:T|$)/.test(value))return z.iso.date().safeParse(value.slice(0,10)).data
  const digits=value.match(/^(?:Data: )?(\d{1,2})\.(\d{2})\.(\d{4})\b/)
  const words=value.match(/^(\d{1,2}) (\p{L}+) (\d{4})$/u)
  if(digits||words){
    const [,day,month,year]=(digits??words)!
    const mm=digits?month:String(months.indexOf(month)+1).padStart(2,'0')
    return z.iso.date().safeParse(year+'-'+mm+'-'+day.padStart(2,'0')).data
  }
  if(/^[A-Z][a-z]{2}, \d{1,2} [A-Z][a-z]{2} \d{4} \d\d:\d\d:\d\d (?:[+-]\d{4}|GMT)$/.test(value)){
    const date=new Date(value)
    if(Number.isFinite(date.getTime()))return warsawDay(date)
  }
}

function publicTitle(title:string){
  return title.length>=4&&title.length<=220&&!/[<>@\p{Cf}]|https?:|(?:\d[ ()-]*){9}|\[(?:e-mail|numer)\]/iu.test(title)
}

async function news(site:Site,day:string,signal:AbortSignal){
  const text=await readPublicFeed(site.url,signal)
  const base=new URL(site.url)
  const $=load(text,{xmlMode:!site.html})
  $('script,style,noscript,template,[hidden]').remove()
  const [selector,headline,stamp]=site.html??['rss channel item','title','pubDate']
  const rows=$(selector)
  if(!rows.length)throw Error('Missing news index')
  const items=new Map<string,ResearchItem>()
  rows.slice(0,40).each((_,e)=>{
    const row=$(e),heading=row.find(headline).first(),when=row.find(stamp).first()
    const title=clean(heading.text())
    const date=parseDate(when.attr('datetime')??when.text())
    if(!date||date>day||Date.parse(day)-Date.parse(date)>90*86400000||!publicTitle(title))return
    const fundingMention=funding.test(title)
    if(!fundingMention&&!relevant.test(title))return
    // Linked pages are cited only, never followed. Drop trackers and reject private paths.
    const href=site.html?heading.closest('a').attr('href'):row.find('link').first().text()
    const url=href&&URL.parse(href,base)
    // PW still publishes HTTP links in its RSS feed for HTTPS articles.
    if(url&&base.hostname==='www.pw.edu.pl'&&url.protocol==='http:')url.protocol='https:'
    if(!url||url.origin!==base.origin||url.username||url.password||url.pathname==='/'||url.pathname===base.pathname||
      url.pathname.length>450||!/^[a-z0-9._/-]+$/iu.test(url.pathname)||/\b(?:login|token|password|invite|reset|auth|secret)\b/i.test(url.pathname))return
    const link=url.origin+url.pathname
    items.set(link,{kind:'news',relation:'official_site',title,url:link,date,source:base.hostname,
      evidence:'Nagłówek ze strony organizacji. Potwierdź jej rolę w źródle.',fundingMention,personMentioned:false})
  })
  return [...items.values()]
}

// The public lookup tool already queries podcast and video feeds separately.
// Fetch only the configured index, without repeating those searches.
export async function organizationNews(organization:string,day=warsawDay()){
  const site=siteFor(organization)
  if(!site)return {available:false,items:[],warnings:[]}
  try{
    const items=await news(site,day,AbortSignal.timeout(8000))
    return {available:true,items:items.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5),warnings:[]}
  }catch{
    return {available:true,items:[],warnings:['Aktualności · '+new URL(site.url).hostname]}
  }
}

// Automated research uses public canonical names only. Five requests maximum:
// one official index, Apple Podcasts, Radio Naukowe search and up to two episodes.
// No arbitrary article URLs, private queries, raw transcripts or grant decisions.
export async function researchOrganization(input:Query):Promise<Result>{
  const day=input.day??warsawDay()
  const site=siteFor(input.organization)
  const registry=input.registry&&registryMatch(input.organization,[input.registry])
  const canonical=site?.names[0]??registry?.org
  if(!canonical||input.domain&&(!site||host(input.domain)!==host(new URL(site.url).hostname)))
    return {items:[],warnings:['Brak potwierdzonego źródła organizacji']}
  if(input.signal?.aborted||!z.iso.date().safeParse(day).success)
    return {items:[],warnings:['Pominięto wyszukiwanie organizacji']}
  const timeout=AbortSignal.timeout(8000)
  const signal=input.signal?AbortSignal.any([input.signal,timeout]):timeout
  const [official,media]=await Promise.allSettled([
    site?news(site,day,signal):Promise.resolve([]),
    searchCompanyMedia({organization:canonical,person:input.person,signal})
  ])
  const warnings:string[]=[]
  const items:ResearchItem[]=[]
  if(official.status==='fulfilled')items.push(...official.value)
  else if(site)warnings.push('Aktualności · '+new URL(site.url).hostname)
  if(media.status==='fulfilled'){
    warnings.push(...media.value.warnings)
    for(const entry of media.value.items){
      if(entry.relation==='mention'||!entry.date||entry.date>day||Date.parse(day)-Date.parse(entry.date)>365*86400000||!publicTitle(entry.title))continue
      items.push({...entry,date:entry.date,evidence:entry.relation==='guest_bio'?'Biogram gościa':'Nazwa wydawcy'})
    }
  }else warnings.push('Media organizacji')
  items.sort((a,b)=>Number(b.fundingMention)-Number(a.fundingMention)||b.date.localeCompare(a.date))
  return {items:items.slice(0,5),warnings}
}
