import { z } from 'zod'
import { digest, warsawDay } from './pipeline.ts'
import type { Signal } from './types.ts'

const endpoint='https://app.getzynt.com/api/v1/signals'
const fields='id,title,summary,source_url,received_at,companies,status'
const page=z.object({
  data:z.array(z.unknown()).max(100),
  next_cursor:z.union([z.string().regex(/^\d{1,12}$/),z.int().nonnegative()]).nullable()
})
const rowSchema=z.object({
  id:z.string().min(1).max(128),title:z.string().max(1000),summary:z.string().max(20000),
  source_url:z.string().max(2048),received_at:z.iso.datetime({offset:true}),
  status:z.object({type:z.enum(['todo','in_progress','done'])}).nullish(),
  companies:z.array(z.object({
    name:z.string().trim().min(1).max(220),website_url:z.string().nullish(),is_target:z.boolean()
  })).min(1).max(100)
})
type Row=z.infer<typeof rowSchema>
type Options={apiKey?:string,existing?:Signal[],request?:typeof fetch,now?:Date}
type Result={mode:'disabled'|'live',signals:Signal[],received:number,truncated:boolean}
const normalize=(text:string)=>text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

// Never fetch an article or expose a private Zynt app link, account id or tracking parameters.
function publicLink(raw:string){
  const u=URL.parse(raw)
  if(!u||u.protocol!=='https:'||u.port||u.username||u.password||!z.regexes.domain.test(u.hostname)||
    /(?:^|\.)(?:getzynt\.com|internal|local|localhost|test|invalid)$/i.test(u.hostname))return
  let path:string
  try{path=decodeURIComponent(u.pathname)}catch{return}
  if(/@|[\u0000-\u001f]|\b(?:token|secret|password|invite|login|reset)\b|\+48[\d-]{9,}/i.test(path))return
  for(const key of [...u.searchParams.keys()]){
    if(!/^(?:id|p|articleId|jobId)$/i.test(key)||u.searchParams.getAll(key).length!==1||
      !/^\d{1,20}$/.test(u.searchParams.get(key)!))u.searchParams.delete(key)
  }
  u.hash=''
  if(u.pathname==='/'&&!u.search)return
  return u.href
}

// Use labels, never verbatim vendor copy. Generic investment and capital raises do not qualify.
const topics:[RegExp,string][]=[
  [/\bFENG\b/iu,'FENG'],
  [/\bFERS\b/iu,'FERS'],
  [/\bKPO\b/iu,'KPO'],
  [/ścieżk[aięą]\s+smart/iu,'Ścieżka SMART'],
  [/\bErasmus\+/iu,'Erasmus+'],
  [/\b(?:Horizon Europe|Horyzont Europa)/iu,'Horyzont Europa'],
  [/(?:fundusz\p{L}*|środk\p{L}*)\s+(?:unijn\p{L}*|europejsk\p{L}*|UE\b)|\bEU funding\b/iu,'fundusze europejskie'],
  [/\b(?:dofinansowan\p{L}*|dotacj\p{L}*|dotacyjn\p{L}*)/iu,'dotacje i dofinansowanie'],
  [/\bgrant(?:s|u|em|y|ami|ach|ów|owy|owa|owe|owych|owym|owego)?(?!\p{L}|\s+(?:Thornton|access|permission|rights)\b)/iu,'granty']
]
function qualify(row:Row,earliest:number,now:Date):Signal|undefined{
  const time=Date.parse(row.received_at)
  if(time<earliest||time>now.getTime()||row.status?.type==='done')return
  const url=publicLink(row.source_url)
  if(!url)return
  const targets=row.companies.filter(company=>company.is_target)
  const company=targets.length===1?targets[0]:row.companies.length===1?row.companies[0]:undefined
  if(!company||/@|https?:|\+48|(?:\d[ -]?){9}|[<>\p{Cc}]/iu.test(company.name))return
  const org=company.name.replace(/\s+/gu,' ')
  const text=(row.title+' '+row.summary).normalize('NFKC')
  const polish=[url,company.website_url??''].some(link=>URL.parse(link)?.hostname.endsWith('.pl'))||
    /\b(?:Poland|Polish|Polsk\p{L}*|NCBR|NCN|PARP|FENG|FERS|Warszaw\p{L}*|Warsaw)\b/iu.test(org+' '+text)
  if(!polish)return
  const topic=topics.find(([pattern])=>pattern.test(text))?.[1]
  if(!topic)return
  const at=warsawDay(new Date(time))
  return {id:'zynt:'+digest([normalize(org),url]),kind:'context',org,url,at,
    title:'Zynt · '+topic,
    evidence:'Zynt · odebrano '+at+' · Dopasowanie w tytule lub streszczeniu do kategorii „'+topic+
      '”. Sprawdź datę publikacji, rolę organizacji i etap projektu w źródle.'}
}

export async function scrapeZynt(options:Options={}):Promise<Result>{
  const key=(options.apiKey??process.env.ZYNT_API_KEY)?.trim()
  if(!key)return {mode:'disabled',signals:[],received:0,truncated:false}
  const now=options.now??new Date()
  const earliest=now.getTime()-90*86400000
  const params=new URLSearchParams({fields,sort:'newest',received_after:new Date(earliest).toISOString(),limit:'100'})
  const ids=new Set<string>(),seen=new Set<string>()
  const signals:Signal[]=[]
  for(const s of options.existing??[]){
    seen.add(s.id)
    const link=publicLink(s.url)
    if(link)seen.add(normalize(s.org)+'|'+link)
  }
  const deadline=AbortSignal.timeout(15000)
  for(let n=0;n<3;n++){
    const res=await (options.request??fetch)(endpoint+'?'+params,{
      method:'GET',headers:{Authorization:'Bearer '+key,Accept:'application/json'},redirect:'error',signal:deadline
    }).catch(()=>{throw Error('Zynt request failed')})
    if(!res.ok)throw Error('Zynt HTTP '+res.status)
    const result=page.safeParse(await res.json().catch(()=>null))
    if(!result.success)throw Error('Unexpected Zynt page')
    for(const record of result.data.data){
      const parsed=rowSchema.safeParse(record)
      if(!parsed.success||ids.has(parsed.data.id))continue
      ids.add(parsed.data.id)
      const signal=qualify(parsed.data,earliest,now)
      if(!signal)continue
      const pair=normalize(signal.org)+'|'+signal.url
      if(seen.has(signal.id)||seen.has(pair))continue
      seen.add(pair)
      signals.push(signal)
    }
    const next=result.data.next_cursor
    if(next===null)return {mode:'live',signals,received:ids.size,truncated:false}
    if(Number(next)<=Number(params.get('cursor')??0))throw Error('Invalid Zynt pagination')
    params.set('cursor',String(next))
  }
  return {mode:'live',signals,received:ids.size,truncated:true}
}

const institutions=[
  ['civitas.edu.pl','Uniwersytet Civitas',/\bcivitas\b/iu],
  ['swps.pl','Uniwersytet SWPS',/\bswps\b/iu],
  ['pcss.pl','Poznańskie Centrum Superkomputerowo-Sieciowe',/\b(?:pcss|psnc)\b|pozna[nń].*super(?:komputer|comput)/iu],
  ['uwb.edu.pl','Uniwersytet w Białymstoku',/\buwb\b|bia[łl](?:ystok|ymstoku)/iu],
  ['lukasiewicz.gov.pl','Sieć Badawcza Łukasiewicz',/[łl]ukasiewicz/iu],
] as const
const identity=z.object({id:z.uuid(),name:z.string(),domain:z.string(),website_url:z.string().nullable()})
const timelinePage=page.extend({next_cursor:z.string().min(1).max(1024).nullable()})
const timelineItem=z.object({
  kind:z.enum(['article','news','linkedin_post','job_post','signal']),relation:z.enum(['author','subject']),
  title:z.string().max(8000),evidence:z.string().max(20000).nullish(),occurred_at:z.iso.datetime({offset:true}),
  source:z.object({url:z.string().max(2048)})
})

// The lookup list is static. No lead, contact or campaign input is sent to Zynt.
export async function scrapeZyntTimelines(options:Options={}){
  const key=(options.apiKey??process.env.ZYNT_API_KEY)?.trim()
  const signals:Signal[]=[]
  let received=0,truncated=false,failed=0
  if(!key)return {signals,received,truncated,failed}
  const now=options.now??new Date()
  const earliest=now.getTime()-90*86400000
  const deadline=AbortSignal.timeout(15000)
  async function get(path:string){
    const res=await (options.request??fetch)('https://app.getzynt.com/api/v1/companies/'+path,{
      method:'GET',headers:{Authorization:'Bearer '+key,Accept:'application/json'},redirect:'error',signal:deadline
    })
    if(!res.ok)throw Error('Zynt HTTP '+res.status)
    return res.json()
  }
  const pages=await Promise.allSettled(institutions.map(async ([domain,org,name])=>{
    const company=identity.parse(await get('lookup?website='+domain))
    const host=company.website_url?URL.parse(company.website_url)?.hostname.replace(/^www\./,''):domain
    if(company.domain.toLowerCase().replace(/^www\./,'')!==domain||host!==domain||!name.test(company.name))
      throw Error('Unconfirmed Zynt organization')
    const base=company.id+'/timeline?period=90&limit=100'
    const result=timelinePage.parse(await get(base))
    const cursors=new Set<string>()
    while(result.next_cursor&&cursors.size<2){
      const cursor=result.next_cursor
      if(cursors.has(cursor))break
      cursors.add(cursor)
      try{
        const more=timelinePage.parse(await get(base+'&cursor='+encodeURIComponent(cursor)))
        result.data.push(...more.data)
        result.next_cursor=more.next_cursor
      }catch{failed++;break}
    }
    return {org,...result}
  }))
  const seen=new Set<string>()
  for(const s of options.existing??[]){
    seen.add(s.id)
    const link=publicLink(s.url)
    if(link)seen.add(normalize(s.org)+'|'+link)
  }
  for(const response of pages){
    if(response.status==='rejected'){failed++;continue}
    const {org,data,next_cursor}=response.value
    received+=data.length
    if(next_cursor!==null)truncated=true
    for(const entry of data){
      const parsed=timelineItem.safeParse(entry)
      if(!parsed.success)continue
      const row=parsed.data
      const time=Date.parse(row.occurred_at)
      if(time<earliest||time>now.getTime())continue
      const url=publicLink(row.source.url)
      if(!url)continue
      const text=(row.title+' '+(row.evidence??'')).normalize('NFKC')
      const topic=topics.find(([pattern])=>pattern.test(text))?.[1]
      if(!topic)continue
      const pair=normalize(org)+'|'+url
      const id='zynt:'+digest([normalize(org),url])
      if(seen.has(id)||seen.has(pair))continue
      seen.add(pair)
      const at=warsawDay(new Date(time))
      const role=row.relation==='author'?'autor publikacji':'temat publikacji'
      signals.push({id,org,kind:'context',url,at,title:'Zynt · '+topic,
        evidence:'Zynt · wykryto '+at+' · Rola organizacji według Zynt — '+role+
          '. Sprawdź datę publikacji, związek z finansowaniem i etap projektu w źródle.'})
    }
  }
  return {signals,received,truncated,failed}
}
