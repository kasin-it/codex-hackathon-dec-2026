import { previewMail } from './mail-copy.ts'
import { blockerSummary } from '../blockers.ts'
import { briefPreparation, currentPreparations, type Preparation } from '../preparation.ts'
import { rankContacts } from '../directory/rank.ts'
import { scenarioOf } from '../sdr-brief.ts'
import { organizationRows } from './organizations.ts'
import { scoreFromInputs, scoringInputs } from './scoring.ts'
import { defaultIcp, type Icp } from './icp.ts'
import { readIcp } from './icp-store.ts'
import { vendorConfig, vendorCounts } from './vendors.ts'
import { template } from './template.ts'
import { digest, warsawDay, type Input, type Lead } from '../pipeline.ts'

export type DashboardActivity = {
  state:'running'|'complete'|'failed', started:string, updated:string,
  stages:Array<{
    id:string, label:string, state:'waiting'|'running'|'complete'|'warning'|'failed'|'disabled',
    count?:number, total?:number, detail?:string, updated:string
  }>
}

export type Queue = {
  mode: 'demo'|'live'|'offline', day:string, created:string, failed:string[],
  counts:Record<string,number>, rows:Lead[], data:Input, changedKeys?:string[], warnings?:string[],
  activity?:DashboardActivity
  preparations?:Preparation[]
  attempts?:ReadonlyMap<string,'reserved'|'accepted'>
}

export function dashboardActivity(activity?:DashboardActivity) {
  if(!activity)return
  const {state,started,updated,stages}=activity
  return {state,started,updated,stages:stages.map(({id,label,state,count,total,detail,updated})=>
    ({id,label,state,count,total,detail,updated}))}
}

// Deliberately project only fields needed by the viewer. Client IDs can be
// emails. Replace them with document-local handles before embedding the data.
export function dashboardData(batch:Queue, outdated:boolean, attempted?:(row:Lead)=>boolean, includePreviews=false) {
  const handles=new Map(batch.data.clients.map((p,i)=>[p.id,'profile-'+i]))
  const changed=new Set(batch.changedKeys)
  const entries=organizationRows(batch.rows,batch.data.clients)
  const stale=outdated||batch.day!==warsawDay()
  const generated=currentPreparations(entries,includePreviews&&!stale?batch.preparations:undefined,batch.day)
  const inputs=scoringInputs(entries,batch.day)
  return {
    config:vendorConfig(batch.mode), feeds:vendorCounts(batch),
    mode:batch.mode, day:batch.day, created:batch.created, activity:dashboardActivity(batch.activity),
    stale, failed:[...batch.failed,...(batch.warnings??[])], counts:batch.counts,
    clients:batch.data.clients.filter(p=>p.permission!=='opted-out').map(p=>({
      id:handles.get(p.id), org:p.org, nip:p.nip, pilot:!!p.pilot, alerts:p.alerts,
      topics:p.topics, audience:p.audience, region:p.region,
    })),
    rows:entries.map(({row,orgKey,nip,ambiguous,contacts,client})=>{
      const {key,lane,org,signal,call,matchedTopics,action,status,reasons}=row
      const prepared=generated.get(key)
      const mail=includePreviews&&!ambiguous?prepared?.draft??previewMail(row)??undefined:undefined
      const draft=mail??row.draft
      const scoringInput=inputs.get(key)!
      return {key,revision:row.revision,scenario:scenarioOf(row),lane,org,orgKey,nip,ambiguous,signal,call,matchedTopics,action,status,reasons,
        scoringInput,score:scoreFromInputs(scoringInput,defaultIcp),
        preparation:briefPreparation(prepared),
        mail,draftVersion:draft?digest([draft.subject,draft.text]):null,
        clientId:client && handles.get(client.id), changed:changed.has(key),
        attempted:batch.attempts?.has(key)??attempted?.(row)??false,
        delivery:batch.attempts?.get(key),contacts:rankContacts(contacts)}
    })
  }
}

type View=ReturnType<typeof dashboardData> & {localVersion?:number|string,icp?:Icp|null,icpUnavailable?:boolean}

// Apply private workspace preferences only to the served view. Standalone files keep the defaults.
export async function hostedDashboard(view:View,root?:string){
  const settings=await readIcp(root).catch(()=>undefined)
  const outdated=view.rows.some(r=>!r.scoringInput)
  if(settings===undefined||outdated)return renderDashboard({...view,icp:null,icpUnavailable:true},true)
  const rows=settings?view.rows.map(r=>({...r,score:scoreFromInputs(r.scoringInput,settings)})):view.rows
  return renderDashboard({...view,icp:settings,icpUnavailable:false,rows},true)
}

export function renderDashboard(data:View, hosted=false) {
  // A scraped title may contain a script closing tag or a replacement string.
  const json=JSON.stringify({...data,hosted,blockers:blockerSummary(data.rows)}).replaceAll('<','\\u003c')
  return template.replace('__WATERFLOW_DATA__',()=>json)
}
