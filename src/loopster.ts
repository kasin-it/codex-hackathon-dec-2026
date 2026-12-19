import { z } from 'zod'
import { digest, warsawDay } from './pipeline.ts'
import type { Signal } from './types.ts'

const endpoint='https://app.loopster.ai/api/v1/search'
const day=86_400_000
const roles=['project manager','kierownik projektu','koordynator projektu','koordynator projektów']
const terms=['rozliczanie projektów unijnych','wniosków o dofinansowanie','grant management']
const count=z.int().nonnegative()
const resultSchema=z.object({
  success:z.literal(true),entity:z.literal('jobs'),records:z.array(z.unknown()).max(50),
  approximateTotal:count,totalIsLowerBound:z.boolean(),windowDays:z.int().min(1).max(90),
  nextCursor:z.string().nullish(),
  usage:z.object({charged:count.nullish(),left:count.nullish()}).nullish(),
})
const postingSchema=z.object({
  id:z.string().regex(/^job_[\w-]{1,160}$/),fields:z.record(z.string(),z.unknown()),
})
export type LoopsterResult={
  signals:Signal[],mode:'disabled'|'count'|'records',approximateTotal:number,lowerBound:boolean,
  retrieved:number,windowDays:number,truncated:boolean,charged?:number,left?:number,
}
type Options={
  apiKey?:string,limit?:number,since?:string,existing?:Signal[],request?:typeof fetch,now?:Date,
}

function windowInDays(now:Date,since?:string){
  if(since===undefined)return 90
  if(!z.union([z.iso.datetime({offset:true}),z.iso.date()]).safeParse(since).success||Date.parse(since)>now.getTime())
    throw Error('Invalid Loopster scan timestamp')
  return Math.min(90,Math.max(1,Math.ceil((now.getTime()-Date.parse(since))/day)))
}

function jobURL(value:string){
  const u=URL.parse(value)
  if(!u||u.protocol!=='https:'||u.port||u.username||u.password||!u.hostname.includes('.')||
    /(?:\.local|\.localhost|\.internal|\.\d+)$/i.test(u.hostname)||value.length>2048)return
  // Preserve common posting identifiers, drop referral and tracking data.
  for(const key of [...u.searchParams.keys()]){
    if(!/^(?:jk|jobId|id|gh_jid|currentJobId)$/i.test(key)||!/^[\w-]{1,128}$/.test(u.searchParams.get(key)!))
      u.searchParams.delete(key)
  }
  u.hash=''
  if(u.pathname==='/'&&!u.search)return
  return u.href
}

const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const personal=/@|https?:|\+48|(?:\d[ -]?){9}|<|>/iu

function parsePosting(record:unknown,today:string,earliest:string):Signal|undefined{
  const parsed=postingSchema.safeParse(record)
  if(!parsed.success)return
  const {id,fields}=parsed.data
  // Loopster's OpenAPI describes fields as an open-ended dictionary.
  const text=new Map(Object.entries(fields).filter((entry):entry is [string,string]=>typeof entry[1]==='string')
    .map(([k,v])=>[k.toLowerCase().replace(/[^a-z]/g,''),v.replace(/\s+/gu,' ').trim()]))
  const field=(...keys:string[])=>keys.map(k=>text.get(k)).find(Boolean)??''
  const title=field('jobtitle','title')
  const org=field('companyname','company','employername')
  const country=field('jobcountry','country','countrycode')
  const url=jobURL(field('joburl','jobpostingurl','postingurl','url'))
  const posted=field('postedat','posteddate','dateposted','jobpostedat','jobposteddate','postedon','posted')
  const at=posted.split(/[T ]/)[0]
  if(!org||org.length>180||title.length>300||personal.test(org+' '+title)||!url||
    !roles.some(role=>normalize(title).includes(role))||country&&!/^(PL|Poland|Polska)$/i.test(country)||
    !z.iso.date().safeParse(at).success||at>today||at<earliest)return
  const expires=field('expiresat','expires','validuntil','validthrough').split(/[T ]/)[0]
  if(expires&&(!z.iso.date().safeParse(expires).success||expires<=today))return
  // The text filter can match words in any order. Never attribute an AI summary to an employer.
  const evidence='Loopster dopasował opis oferty do filtrów grantowych. Sprawdź w ogłoszeniu, czy obowiązki dotyczą grantów.'
  return {id:'job:loopster:'+digest(id),org,title,url,at,...(expires?{expires}:{}),kind:'context',evidence}
}

function distinct(records:unknown[],existing:Signal[],now:Date,days:number){
  const today=warsawDay(now), earliest=warsawDay(new Date(now.getTime()-days*day))
  const seen=new Set<string>()
  function remember(s:Signal){
    const keys=[s.id,normalize(s.org)+'|'+normalize(s.title)]
    const url=jobURL(s.url)
    if(url)keys.push(url)
    const duplicate=keys.some(k=>seen.has(k))
    keys.forEach(k=>seen.add(k))
    return !duplicate
  }
  for(const s of existing)if(s.kind==='context')remember(s)
  const signals:Signal[]=[]
  for(const row of records){
    const signal=parsePosting(row,today,earliest)
    if(signal&&remember(signal))signals.push(signal)
  }
  return signals
}

// Exactly one request per scan, never retry a potentially metered result page.
export async function scrapeLoopster(options:Options={}):Promise<LoopsterResult>{
  const key=(options.apiKey??process.env.LOOPSTER_API_KEY)?.trim()
  if(!key)return {signals:[],mode:'disabled',approximateTotal:0,lowerBound:false,retrieved:0,windowDays:0,truncated:false}
  const raw=options.limit??process.env.WATERFLOW_LOOPSTER_MAX_RECORDS??0
  if(!/^(0|[1-9]\d?)$/.test(String(raw))||Number(raw)>50)throw Error('Loopster record limit must be 0 to 50')
  const limit=Number(raw), now=options.now??new Date()
  const filters={
    jobCountry:{kind:'multiSelect',include:['PL']},jobTitle:{kind:'textList',include:roles},
    jobDescription:{kind:'textList',include:terms},hideStaffingAgencies:true,
    postedWithinDays:{max:windowInDays(now,options.since)},
  }
  const query={entity:'jobs',filters,...(limit?{limit}:{countOnly:true})}
  const response=await (options.request??fetch)(endpoint,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(15_000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(query),
  }).catch(()=>{throw Error('Loopster request failed')})
  if(!response.ok)throw Error('Loopster HTTP '+response.status)
  const parsed=resultSchema.safeParse(await response.json().catch(()=>null))
  if(!parsed.success||parsed.data.records.length>limit)throw Error('Unexpected Loopster response')
  const {records,approximateTotal,totalIsLowerBound,windowDays,nextCursor,usage}=parsed.data
  return {
    signals:distinct(records,options.existing??[],now,windowDays),mode:limit?'records':'count',
    approximateTotal,lowerBound:totalIsLowerBound,retrieved:records.length,windowDays,
    truncated:!!limit&&!!nextCursor,charged:usage?.charged??undefined,left:usage?.left??undefined,
  }
}
