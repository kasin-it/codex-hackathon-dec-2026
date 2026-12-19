import { organizationRows, organizationProfile } from './dashboard/organizations.ts'
import { attemptsByLead } from './delivery.ts'
import { scoreLeads } from './dashboard/scoring.ts'
import { readIcp } from './dashboard/icp-store.ts'
import { sdrBrief } from './sdr-brief.ts'
import { briefPreparation, currentPreparations, preparationSchema, type Entries } from './preparation.ts'
import { briefFilters, lastChanges, listBriefs, recordChanges } from './sdr-queue.ts'
import { readActivity, startActivity } from './activity.ts'
import { z } from 'zod'
import fixture from '../fixtures/demo.json' with { type: 'json' }
import { buildQueue, inputSchema, warsawDay, type Input, type Lead } from './pipeline.ts'
import { loadBatch, saveBatch } from './storage.ts'
import type { Queue } from './dashboard/render.ts'

const key = z.string().regex(/^[0-9a-f]{20}$/)
const requests = {
  scan: z.strictObject({}),
  brief: z.strictObject({key}),
  briefs: briefFilters,
  organization: z.strictObject({query:z.string().trim().min(1).max(240),page:z.int().min(1).max(100000).optional()}),
  list: z.strictObject({ query: z.string().trim().max(160).optional() }),
  show: z.strictObject({ key }),
  draft: z.strictObject({ key, revision: key }),
}
const snapshot = inputSchema.pick({ signals:true, calls:true }).required().extend({
  version:z.literal(1), day:z.iso.date(), created:z.iso.datetime(),
  counts:z.record(z.string(),z.number().int().nonnegative()),
  contacts:z.array(z.object({org:z.string(),nip:z.string().optional(),contact:z.string(),role:z.string(),
    email:z.string(),phone:z.string(),candidate:z.email().optional(),provider:z.literal('BetterContact').optional(),url:z.url({protocol:/^https?$/})})).default([]),
  warnings:z.array(z.string()).default([]),
  preparations:z.array(preparationSchema).max(100).optional(),
  changedKeys:z.array(key).default([]),
  lastChanges:lastChanges.optional(),
})

type Action = keyof typeof requests
type Args = { key?:string, query?:string, revision?:string } & z.infer<typeof briefFilters>
type Snapshot = z.infer<typeof snapshot>
const limit = 8

async function prepareBatch(entries:Entries,batch:Snapshot,last:Snapshot|undefined,scheduled:boolean,
  update:ReturnType<typeof startActivity>['update']){
  const enabled=process.env.WATERFLOW_STORAGE==='cloud'&&process.env.WATERFLOW_PILOT_ENABLED==='1'&&
    process.env.WATERFLOW_SDR_ENABLED!=='0'&&(scheduled||process.env.WATERFLOW_SDR_ENABLED==='1')
  if(!enabled&&!last?.preparations?.length&&!last?.counts.sdrAttempts)return
  update('sdr','running')
  try{
    const {readReviews}=await import('./dashboard/reviews.ts')
    const {prepareSdr}=await import('./prepare-sdr.ts')
    const [reviews,settings]=await Promise.all([readReviews(),readIcp().catch(()=>undefined)])
    const scores=scoreLeads(entries,batch.day,settings??undefined)
    const {preparations,counts}=await prepareSdr({entries,day:batch.day,previous:last,enabled,reviews,scores})
    if(settings===undefined)batch.warnings.push('sdr.icp')
    batch.preparations=preparations
    Object.assign(batch.counts,counts)
    if(counts.sdrFailed)batch.warnings.push('sdr.gateway')
    if(counts.sdrResearchPartial)batch.warnings.push('sdr.research')
    update('sdr',counts.sdrFailed||counts.sdrResearchPartial?'warning':'complete',preparations.length,
      'Nowe szkice Luny · '+counts.sdrGenerated+' · źródła kontekstowe · '+counts.sdrSources)
  }catch{
    // Missing enrichment must never replace a good grant scan with an error.
    batch.warnings.push('sdr')
    update('sdr','warning')
  }
}

function serverClients() {
  const clients = inputSchema.parse({clients:JSON.parse(process.env.WATERFLOW_CLIENTS_JSON ?? '[]')}).clients
  if (new Set(clients.map(p=>p.id)).size!==clients.length) throw Error('Duplicate client ID')
  return clients
}

function queue(batch:Snapshot,clients:Input['clients'],today:string) {
  const data={signals:batch.signals,calls:batch.calls,clients}
  return {data,rows:buildQueue(data,batch.contacts,today)}
}

export async function dashboardQueue():Promise<Queue|null>{
  const stored=await loadBatch()
  if(stored===null)return null
  const batch=snapshot.parse(stored)
  const live=queue(batch,serverClients(),warsawDay())
  return {mode:'live',day:batch.day,created:batch.created,counts:batch.counts,activity:await readActivity(),
    failed:batch.warnings,changedKeys:batch.changedKeys,preparations:batch.preparations,...live,
    attempts:await attemptsByLead(live.rows)}
}

export async function readQueue(demo:boolean):Promise<Queue|null>{
  if(!demo)return dashboardQueue()
  const day='2026-12-19',data=inputSchema.parse(fixture)
  return {mode:'demo',day,created:day+'T00:00:00.000Z',data,rows:buildQueue(data,[],day),
    counts:{signals:data.signals.length,calls:data.calls.length},failed:[]}
}

const visibleContacts = (row:Lead) => row.reasons.includes('opt-out')?[]:row.directory
function brief(row:Lead) {
  return {
    key:row.key, revision:row.revision, org:row.org.slice(0,160),
    lane:row.lane, kind:row.signal?.kind, status:row.status, action:row.action,
    pilot:row.client?.pilot,
    contactCandidates:visibleContacts(row).length,
    eventDate:row.signal?.at, deadline:row.call?.deadline, partnerCutoff:row.signal?.kind==='intent'?row.signal.expires:undefined,
    jobDeadline:row.signal?.kind==='context'?row.signal.expires:undefined,
  }
}
function inspect(row:Lead) {
  const {signal,call}=row
  return {
    ...brief(row), reasons:row.reasons, matchedTopics:row.matchedTopics,
    publicContactCandidates:visibleContacts(row).slice(0,5),
    signal:signal && {
      title:signal.title.slice(0,400), applicationId:signal.applicationId,
      url:signal.url, evidence:signal.evidence.slice(0,600),
    },
    call:call && {
      title:call.title.slice(0,400), url:call.url, evidence:call.evidence.slice(0,600),
      opens:call.opens, audience:call.audience, regions:call.regions,
    },
  }
}
function list(rows:Lead[], query='') {
  const page = query.match(/(?:^|\s)page:([1-9]\d{0,5})$/i)
  const offset = (Number(page?.[1]??1)-1)*limit
  const term = query.slice(0,page?.index).trim().toLowerCase()
  const isLane = ['award','retry','intent','alert','monitor'].includes(term)
  const matches = rows.filter(row=>{
    if(isLane)return row.lane===term
    const {signal}=row
    if(term==='zynt')return signal?.id.startsWith('zynt:')
    if(term==='loopster')return signal?.id.startsWith('job:loopster:')
    if(term==='bettercontact')return visibleContacts(row).some(c=>c.candidate)
    if(term==='jobs')return signal?.id.startsWith('job:')||signal?.url.startsWith('https://bldg.pl/kariera/')
    if(term==='podcasts')return signal?.id.startsWith('podcast:')
    if(term==='contacts')return visibleContacts(row).length>0
    return [row.org,signal?.applicationId,signal?.title,row.call?.title,row.key]
      .some(value=>value?.toLowerCase().includes(term))
  })
  // Show authorized reviews ahead of research-only prospects, then order by urgency.
  const rank = (r:Lead)=>r.status==='review'?0:r.draft?1:r.lane==='monitor'?3:2
  const deadline = (r:Lead)=>r.signal?.expires??r.call?.deadline??'9999-12-31'
  matches.sort((a,b)=>rank(a)-rank(b)||deadline(a).localeCompare(deadline(b))||
    (b.signal?.at??'').localeCompare(a.signal?.at??'')||a.key.localeCompare(b.key))
  return {
    total:matches.length, leads:matches.slice(offset,offset+limit).map(brief),
    nextQuery:offset+limit<matches.length ? (term+' page:'+(offset/limit+2)).trim() : null,
  }
}

export async function agentAction(action:Action,args:Args,scheduled=false):Promise<unknown>{
  if (!Object.hasOwn(requests,action)||!requests[action].safeParse(args).success)
    throw Error('Invalid Waterflow tool request')
  const demo = process.env.WATERFLOW_DEMO==='1'
  const mode = demo?'demo':'live'
  let stage = 'server configuration'
  let activity:ReturnType<typeof startActivity>|undefined
  try {
    let batch:Snapshot
    const demoData=demo?inputSchema.parse(fixture):undefined
    const clients=demoData?.clients??serverClients()
    if(demoData){
      const {signals,calls}=demoData
      batch=snapshot.parse({version:1,day:'2026-12-19',created:'2026-12-19T00:00:00.000Z',
        counts:{signals:signals.length,calls:calls.length},signals,calls})
    }else if(action==='scan'){
      stage='source collection'
      const start=new Date()
      activity=startActivity(start.toISOString())
      const {collect}=await import('./sources.ts')
      const pilot=process.env.WATERFLOW_STORAGE==='cloud'&&process.env.WATERFLOW_PILOT_ENABLED==='1'
        ?(await import('./pilot.ts')).cloudPilot():undefined
      const {data,failed,counts,contacts,warnings}=await collect({signals:[],calls:[],clients},false,
        {update:activity.update,pilot,scheduled})
      if(failed.length){
        await activity.finish(false)
        return {mode,failed,counts,saved:false,partial:true,leads:[]}
      }
      batch=snapshot.parse({version:1,day:warsawDay(start),created:start.toISOString(),
        signals:data.signals,calls:data.calls,counts,contacts,warnings})
    }else{
      stage='snapshot loading'
      const stored=await loadBatch()
      if(stored===null)return {mode,error:'Run a scan first.'}
      batch=snapshot.parse(stored)
    }
    const today=demo?batch.day:warsawDay()
    const info={mode,day:batch.day,created:batch.created,stale:batch.day!==today,warnings:batch.warnings}
    stage='lead matching'
    // Recheck permissions on every read. Candidate addresses stay separate from client profiles.
    const raw=queue(batch,clients,today).rows
    const entries=organizationRows(raw,clients)
    if(action==='organization')return {...info,...organizationProfile(entries,args.query!.trim(),args.page)}
    stage='delivery history'
    const attempts=demo||action==='scan'?undefined:await attemptsByLead(args.key?raw.filter(r=>r.key===args.key):raw)
    const delivery=(key?:string)=>key&&attempts?.has(key)?{delivery:attempts.get(key),attempted:true}:{}
    stage='lead matching'
    const prepared=currentPreparations(entries,info.stale?undefined:batch.preparations,today)
    if(action==='brief'||action==='briefs'){
      const settings=demo?null:await readIcp().catch(()=>undefined)
      const scores=scoreLeads(entries,batch.day,settings??undefined)
      const details={...info,icpUnavailable:settings===undefined}
      if(action==='brief')return {...details,...sdrBrief(entries,args.key!,today,info.stale),...delivery(args.key),
        score:scores.get(args.key!),preparation:briefPreparation(prepared.get(args.key!))}
      if(demo)batch.changedKeys=entries.map(e=>e.row.key)
      const page=listBriefs(entries,batch,today,args,prepared,scores)
      return {...details,...page,briefs:page.briefs.map(item=>({...item,...delivery(item.key)}))}
    }
    const rows=entries.map(e=>e.row)
    if(action==='scan'){
      stage='snapshot saving'
      if(activity){
        const previous=await loadBatch()
        const last=previous===null?undefined:snapshot.parse(previous)
        const prior=last&&{...last,rows:queue(last,clients,last.day).rows}
        Object.assign(batch,recordChanges(rows,batch.day,prior))
        if(!info.stale)await prepareBatch(entries,batch,last,scheduled,activity.update)
        activity.update('save','running')
        await saveBatch(batch)
        await activity.finish(true,rows.length)
      }
      const lanes:Record<string,number>={}
      for(const row of rows)lanes[row.lane]=(lanes[row.lane]??0)+1
      return {...info,saved:!demo,partial:false,failed:[],counts:batch.counts,lanes,...list(rows)}
    }
    if(action==='list'){
      const page=list(rows,args.query?.trim())
      return {...info,...page,leads:page.leads.map(item=>({...item,...delivery(item.key)}))}
    }
    const row=rows.find(item=>item.key===args.key)
    if(!row)return {...info,error:'Unknown lead. List the latest matches.'}
    if(action==='show')return {...info,...inspect(row),...delivery(row.key)}
    if(info.stale||args.revision!==row.revision)
      return {...info,error:'Stale or changed evidence. Refresh the scan and review the current revision.'}
    const generated=prepared.get(row.key)
    const draft=generated?.draft??row.draft
    if(!draft)return {...info,...brief(row),reasons:row.reasons,error:'Draft unavailable for this lead.'}
    return {...info,...brief(row),...delivery(row.key),reasons:row.reasons,previewOnly:true,sendAllowed:false,model:generated?.model,draft}
  } catch {
    await activity?.finish(false)
    // Database URLs, private blob paths, client records and raw validation errors
    // must not enter the model or the conversation transcript.
    throw Error('Waterflow failed during '+stage+'. Check the server configuration and source status.')
  }
}
