import { z } from 'zod'
import { readActivity } from '../activity.ts'
import { blockerSummary } from '../blockers.ts'
import { organizationProfile, organizationRows } from '../dashboard/organizations.ts'
import { readReviews, type Review } from '../dashboard/reviews.ts'
import type { DashboardActivity, Queue } from '../dashboard/render.ts'
import { digest, warsawDay } from '../pipeline.ts'
import { readQueue as snapshot } from '../service.ts'

export const page=z.int().min(1).max(100000).optional()
const pagination={page,pageSize:z.int().min(1).max(25).optional()}
export const grantFilters=z.strictObject({
  query:z.string().trim().max(160).optional(),
  window:z.enum(['open','upcoming','all']).optional(),
  ...pagination
})
export const filters=z.strictObject({
  query:z.string().trim().max(160).optional().describe('Nazwa, NIP, temat, numer wniosku, osoba lub fragment dowodu.'),
  preset:z.enum(['all','award','retry','intent','alert','monitor','jobs','podcasts','zynt','loopster','contacts','bettercontact','changed','profiles']).optional(),
  contact:z.enum(['any','with','without','email','phone','candidate']).optional(),
  grantKey:z.string().regex(/^[0-9a-f]{20}$/).optional().describe('Dopasowania z kolejki dla grantKey z list_grants.'),
  decision:z.enum(['accepted','rejected','pending']).optional().describe('Ocena sygnału w dashboardzie. Akceptacja nie oznacza zgody na kontakt.'),
  status:z.enum(['review','hold']).optional(), ...pagination
})
type Entry=ReturnType<typeof organizationRows>[number]

// Missing storage is different from a working dashboard with no reviews.
async function decisionsFor(batch:Queue){
  if(batch.mode==='demo')return null
  const saved=await readReviews().catch(()=>null)
  if(!saved)return null
  const byKey=new Map(saved.map(r=>[r.key,r]))
  const decisions=new Map<string,Review['decision']>()
  for(const {key,revision} of batch.rows){
    const current=byKey.get(key)
    decisions.set(key,current?.revision===revision?current.decision:'pending')
  }
  return decisions
}

function info(batch:Queue){
  return {mode:batch.mode,created:batch.created,day:batch.day,stale:batch.mode!=='demo'&&batch.day!==warsawDay(),
    warningCount:batch.failed.length}
}

// Detail text can contain third-party diagnostics. Keep only the progress fields.
function progress(activity?:DashboardActivity){
  if(!activity)return null
  const {state,started,updated,stages}=activity
  return {state,started,updated,stages:stages.map(({id,state,count,total,updated})=>({id,state,count,total,updated}))}
}

export async function pipelineStatus(demo:boolean){
  const batch=await snapshot(demo)
  if(!batch)return {mode:'live',snapshot:false,reviewsAvailable:false,activity:progress(await readActivity())}
  const entries=organizationRows(batch.rows,batch.data.clients)
  const decisions=await decisionsFor(batch)
  const counts={accepted:0,rejected:0,pending:0}
  if(decisions)for(const decision of decisions.values())counts[decision]++
  return {...info(batch),snapshot:true,activity:progress(batch.activity),counts:batch.counts,
    reviewsAvailable:!!decisions,decisions:decisions?counts:null,
    organizations:new Set(entries.map(e=>e.orgKey)).size,leads:entries.length,
    changedLeads:demo?entries.length:batch.changedKeys?.length??0,
    review:entries.filter(e=>e.row.status==='review').length,
    blockers:blockerSummary(entries.map(e=>e.row)),attemptedLeads:batch.attempts?.size??0,
    lanes:Object.fromEntries([...Map.groupBy(entries,e=>e.row.lane)].map(([lane,rows])=>[lane,rows.length]))}
}

export async function getOrganization(demo:boolean,{query,page}:{query:string,page?:number}){
  const batch=await snapshot(demo)
  if(!batch)return {error:'Run a scan first.'}
  const profile=organizationProfile(organizationRows(batch.rows,batch.data.clients),query,page)
  const decisions=await decisionsFor(batch)
  return {...info(batch),...profile,reviewsAvailable:!!decisions,
    records:profile.records?.map(record=>({...record,decision:decisions?.get(record.key),delivery:batch.attempts?.get(record.key)}))}
}

const normalize=(value:string)=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')

const grantKey=(id:string)=>digest(['call',id])

export async function listGrants(demo:boolean,opts:z.infer<typeof grantFilters>){
  const batch=await snapshot(demo)
  if(!batch)return {error:'Run a scan first.'}
  const {page=1,pageSize=10,query='',window='open'}=opts
  const terms=normalize(query).split(/\s+/).filter(Boolean)
  const today=demo?batch.day:warsawDay()
  const matched=new Map<string,Set<string>>()
  for(const {row,orgKey} of organizationRows(batch.rows,batch.data.clients)){
    if(!row.call)continue
    const id=row.call.id
    if(!matched.has(id))matched.set(id,new Set())
    matched.get(id)!.add(orgKey)
  }
  const grants=[]
  for(const c of new Map(batch.data.calls.map(c=>[c.id,c])).values()){
    // The matching queue excludes same-day deadlines when the cutoff time is unknown.
    const state=c.deadline<today?'past':c.deadline===today?'due_today':c.opens&&c.opens>today?'upcoming':'open'
    if(window!=='all'&&state!==window)continue
    const text=normalize([c.title,c.topics,c.regions,c.audience,c.evidence].join(' '))
    if(!terms.every(t=>text.includes(t)))continue
    grants.push({grantKey:grantKey(c.id),title:c.title,state,opens:c.opens,deadline:c.deadline,
      topics:c.topics,regions:c.regions,audience:c.audience,url:c.url,evidence:c.evidence.slice(0,600),
      matchedOrganizations:matched.get(c.id)?.size??0})
  }
  grants.sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.grantKey.localeCompare(b.grantKey))
  const offset=(page-1)*pageSize
  return {...info(batch),asOf:today,totalGrants:grants.length,page,pageSize,nextPage:offset+pageSize<grants.length?page+1:null,
    grants:grants.slice(offset,offset+pageSize)}
}

export async function listOrganizations(demo:boolean,opts:z.infer<typeof filters>){
  const batch=await snapshot(demo)
  if(!batch)return {error:'Run a scan first.'}
  const decisions=await decisionsFor(batch)
  if(opts.decision&&!decisions)return {...info(batch),reviewsAvailable:false,error:'Dashboard reviews unavailable.'}
  const {page=1,pageSize=10,preset='all',contact='any',query=''}=opts
  const changed=new Set(batch.changedKeys)
  const terms=normalize(query).split(/\s+/).filter(Boolean)
  const groups=Map.groupBy(organizationRows(batch.rows,batch.data.clients),e=>e.orgKey)
  const matches=[]
  for(const [orgKey,group] of groups){
    const contacts=group.flatMap(e=>e.contacts)
    if(contact==='without'&&contacts.length)continue
    if(contact==='with'&&!contacts.length)continue
    if(contact!=='with'&&contact!=='without'&&contact!=='any'&&!contacts.some(c=>c[contact]))continue
    if(preset==='contacts'&&!contacts.length)continue
    if(preset==='bettercontact'&&!contacts.some(c=>c.provider==='BetterContact'&&c.candidate))continue
    if(preset==='profiles'&&!group.some(e=>e.client))continue
    const names=group.flatMap(e=>e.client?[e.client.org,e.row.org]:[e.row.org])
    const {nip,ambiguous,suppressed}=group[0]
    const haystack=normalize([nip,...names,...contacts.flatMap(c=>[c.contact,c.role,c.email,c.phone,c.candidate])].join(' '))
    const eventTerms=terms.filter(t=>!haystack.includes(t))
    const events=group.filter(e=>{
      if(opts.status&&e.row.status!==opts.status)return false
      if(opts.decision&&decisions?.get(e.row.key)!==opts.decision)return false
      const {signal:s,call:c,key,lane}=e.row
      if(opts.grantKey&&(!c||grantKey(c.id)!==opts.grantKey))return false
      if(eventTerms.length){
        const text=normalize([s?.title,s?.applicationId,s?.evidence,s?.topics,c?.title,c?.evidence,c?.topics].join(' '))
        if(!eventTerms.every(t=>text.includes(t)))return false
      }
      switch(preset){
        case 'all':case 'contacts':case 'profiles':case 'bettercontact':return true
        case 'changed':return changed.has(key)
        case 'jobs':return s?.id.startsWith('job:')||s?.url.startsWith('https://bldg.pl/kariera/')
        case 'loopster':return s?.id.startsWith('job:loopster:')
        case 'podcasts':return s?.id.startsWith('podcast:')
        case 'zynt':return s?.id.startsWith('zynt:')
        default:return lane===preset
      }
    })
    if(!events.length)continue
    const date=(e:Entry)=>e.row.signal?.at??e.row.call?.opens??''
    events.sort((a,b)=>date(b).localeCompare(date(a))||a.row.key.localeCompare(b.row.key))
    const {key,lane,signal,call}=events[0].row
    matches.push({orgKey,org:names[0],nip,ambiguous,suppressed,records:group.length,matching:events.length,
      hasPublicContact:!!contacts.length,hasCandidate:contacts.some(c=>c.candidate),
      latest:{key,lane,decision:decisions?.get(key),status:events[0].row.status,date:date(events[0])||undefined,title:(signal??call)?.title.slice(0,200)}})
  }
  matches.sort((a,b)=>a.org.localeCompare(b.org,'pl')||a.orgKey.localeCompare(b.orgKey))
  const offset=(page-1)*pageSize
  return {...info(batch),reviewsAvailable:!!decisions,totalOrganizations:matches.length,page,pageSize,nextPage:offset+pageSize<matches.length?page+1:null,
    organizations:matches.slice(offset,offset+pageSize)}
}
