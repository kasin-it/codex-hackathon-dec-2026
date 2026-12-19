import { z } from 'zod'
import type { organizationRows } from './dashboard/organizations.ts'
import type { Lead } from './pipeline.ts'
import { sdrBrief } from './sdr-brief.ts'
import { briefPreparation, type Preparation } from './preparation.ts'
import type { Score } from './dashboard/scoring.ts'

const key=z.string().regex(/^[0-9a-f]{20}$/)
export const lastChanges=z.record(key,z.object({
  day:z.iso.date(), kind:z.enum(['new','updated','changed'])
}))
export const briefFilters=z.strictObject({
  preparedOnly:z.boolean().optional().describe('Tylko aktualne briefy z zapisaną analizą Luny.'),
  since:z.iso.date().optional().describe('Od tego dnia włącznie, według czasu polskiego.'),
  scope:z.enum(['latest','all']).optional().describe('Domyślnie ostatni skan, a z since wszystkie aktywne leady zmienione od tej daty.'),
  lane:z.enum(['award','retry','alert','intent','monitor']).optional(),
  page:z.int().min(1).max(100000).optional()
})
type History={day:string,changedKeys:string[],lastChanges?:z.infer<typeof lastChanges>}
type Identity=Pick<Lead,'key'|'revision'>

// Keep only the last change per active key. Never persist an SDR copy of a
// contact or eligibility decision. Those are recalculated at read time.
function changesFor(batch:History):z.infer<typeof lastChanges>{
  return batch.lastChanges??Object.fromEntries(batch.changedKeys.map(key=>[key,{day:batch.day,kind:'changed'}]))
}

export function recordChanges(rows:Identity[],day:string,prior?:History&{rows:Identity[]}){
  const before=new Map(prior?.rows.map(row=>[row.key,row.revision]))
  const history=prior?changesFor(prior):{}
  const changedKeys:string[]=[]
  const changes:z.infer<typeof lastChanges>={}
  for(const row of rows){
    if(before.get(row.key)!==row.revision){
      changedKeys.push(row.key)
      changes[row.key]={day,kind:before.has(row.key)?'updated':'new'}
    }else if(history[row.key])changes[row.key]=history[row.key]
  }
  return {changedKeys,lastChanges:changes}
}

export function listBriefs(entries:ReturnType<typeof organizationRows>,batch:History,today:string,
  filters:z.infer<typeof briefFilters>, prepared:Map<string,Preparation>, scores:Map<string,Score>){
  const {since,scope=since?'all':'latest',lane,page=1}=filters
  const history=changesFor(batch)
  const latest=new Set(batch.changedKeys)
  const size=5,offset=(page-1)*size
  const rows=entries.map(e=>e.row).filter(row=>{
    if(filters.preparedOnly&&!prepared.has(row.key))return false
    if(lane&&lane!==row.lane)return false
    if(scope==='latest'&&!latest.has(row.key))return false
    if(since&&(history[row.key]?.day??'')<since)return false
    return true
  })
  const rank=(row:Lead)=>row.status==='review'?0:row.lane==='monitor'?3:row.call?1:2
  rows.sort((a,b)=>(history[b.key]?.day??'').localeCompare(history[a.key]?.day??'')||
    (scores.get(b.key)?.points??0)-(scores.get(a.key)?.points??0)||rank(a)-rank(b)||
    (a.call?.deadline??a.signal?.expires??'9999').localeCompare(b.call?.deadline??b.signal?.expires??'9999')||
    a.key.localeCompare(b.key))
  const briefs=rows.slice(offset,offset+size).map(row=>({
    lastChange:history[row.key]??null,...sdrBrief(entries,row.key,today,batch.day!==today),
    preparation:briefPreparation(prepared.get(row.key)),score:scores.get(row.key)
  }))
  return {total:rows.length,scope,page,nextPage:offset+size<rows.length?page+1:null,briefs}
}
