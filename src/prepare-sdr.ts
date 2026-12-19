import {scoreLeads} from './dashboard/scoring.ts'
import {previewMail} from './dashboard/mail-copy.ts'
import type {Review} from './dashboard/reviews.ts'
import {isNamedStaff} from './directory/rank.ts'
import {generateLunaSdr} from './luna-sdr.ts'
import {registryMatch,researchOrganization,supportsResearch} from './org-research.ts'
import {currentPreparations,eligibleGroup,evidenceKey,preparationSchema,type Entries,type Preparation} from './preparation.ts'
import {scenarioOf} from './sdr-brief.ts'

type Stats=Record<string,number>
type Previous={day:string,counts:Stats,preparations?:Preparation[]}
type Options={
  day:string,entries:Entries,previous?:Previous,reviews:Review[],enabled:boolean,
  research?:typeof researchOrganization,generate?:typeof generateLunaSdr,
  scores?:ReturnType<typeof scoreLeads>
}
const limit=5

function relatedSources(group:Entries,day:string):Preparation['sources']{
  return group.flatMap(({row})=>{
    const s=row.signal
    if(!s?.at||s.at>day||s.expires&&s.expires<=day||Date.parse(day)-Date.parse(s.at)>90*86400000)return []
    const kind=scenarioOf(row)
    if(kind!=='jobs'&&kind!=='podcast'&&kind!=='zynt')return []
    const url=URL.parse(s.url)
    if(!url||url.protocol!=='https:'||url.username||url.password||s.url.length>2048||/[@<>]/u.test(s.title))return []
    return [{title:s.title.slice(0,240),source:url.hostname,kind:kind==='jobs'?'job' as const:kind,url:s.url,date:s.at}]
  })
}

// Enrichment runs on the scanner only. Polling, MCP reads and dashboard
// navigation cannot trigger searches, inference, provider spending or outreach.
export async function prepareSdr({day,entries,previous,reviews,enabled,research=researchOrganization,
  generate=generateLunaSdr,scores=scoreLeads(entries,day)}:Options){
  const cached=currentPreparations(entries,previous?.preparations,day)
  const decisions=new Map(reviews.map(r=>[r.key,r]))
  const used=previous?.day===day?previous.counts.sdrAttempts??0:0
  const queue:{entry:Entries[number],group:Entries,researchable:boolean,accepted:boolean,named:boolean,points:number}[]=[]
  for(const group of Map.groupBy(entries,e=>e.orgKey).values()){
    if(!eligibleGroup(group))continue
    for(const entry of group){
      const {row,contacts}=entry
      const {key,signal:s}=row
      const review=decisions.get(key)
      const decision=review?.revision===row.revision?review.decision:'pending'
      if(decision==='rejected'){cached.delete(key);continue}
      if(!enabled||cached.has(key)||used>=limit||!previewMail(row))continue
      if(s&&(!s.at||s.at>day||s.expires&&s.expires<=day))continue
      if(row.lane==='monitor'&&(!s?.at||Date.parse(day)-Date.parse(s.at)>90*86400000))continue
      if(row.call&&(row.call.deadline<=day||row.call.opens&&row.call.opens>day))continue
      const researchable=supportsResearch(row.org)
      queue.push({entry,group,researchable,accepted:decision==='accepted',
        named:contacts.some(c=>isNamedStaff(c.contact)),points:scores.get(key)?.points??0})
    }
  }
  queue.sort((a,b)=>Number(b.accepted)-Number(a.accepted)||Number(b.named)-Number(a.named)||
    b.points-a.points||a.entry.row.key.localeCompare(b.entry.row.key))
  const selected:typeof queue=[]
  const seen=new Set<string>()
  for(const e of entries)if(cached.has(e.row.key))seen.add(e.orgKey)
  // Give reviewed signals priority. Keep one organization per slot and
  // include time-bound opportunities even when signed grants dominate.
  function take(item:typeof queue[number]){
    if(used+selected.length>=limit||seen.has(item.entry.orgKey))return
    selected.push(item)
    seen.add(item.entry.orgKey)
  }
  for(const item of queue)if(item.accepted)take(item)
  for(const item of queue)if(item.researchable&&selected.length<2)take(item)
  for(const lane of ['alert','retry','intent']){
    if(selected.some(e=>e.entry.row.lane===lane))continue
    const item=queue.find(e=>e.entry.row.lane===lane&&!seen.has(e.entry.orgKey)&&
      (lane!=='retry'||e.entry.row.call))
    if(item)take(item)
  }
  for(const item of queue)take(item)

  const counts:Stats={sdrAttempts:used+selected.length,sdrGenerated:0,sdrFailed:0,sdrResearch:0,sdrResearchPartial:0}
  const signal=AbortSignal.timeout(24_000)
  await Promise.all(selected.map(async({entry:{row},group,researchable})=>{
    try{
      const sources=relatedSources(group,day)
      const institution=registryMatch(row.org,row.directory)
      if(researchable||institution){
        counts.sdrResearch++
        const registry=institution&&{org:institution.org,url:institution.url}
        const result=await research({organization:row.org,day,signal,registry}).catch(()=>null)
        if(!result||result.warnings.length)counts.sdrResearchPartial++
        for(const item of result?.items??[]){
          if(sources.some(s=>s.url===item.url))continue
          sources.push({kind:item.kind,title:item.title,source:item.source,url:item.url,date:item.date})
        }
      }
      const related=group.map(e=>e.row).filter(other=>other.key!==row.key)
      const evidence=sources.slice(0,6)
      const result=await generate({row,today:day,related,research:evidence},{signal})
      if(!result){counts.sdrFailed++;return}
      const preparation=preparationSchema.parse({...result,key:row.key,revision:row.revision,
        preparedAt:new Date().toISOString(),basis:evidenceKey(group),sources:evidence})
      cached.set(row.key,preparation)
      counts.sdrGenerated++
    }catch{counts.sdrFailed++}
  }))
  const preparations=[...cached.values()]
  counts.sdrPrepared=preparations.length
  counts.sdrSources=preparations.reduce((sum,p)=>sum+p.sources.length,0)
  return {preparations,counts}
}
