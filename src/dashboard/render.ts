import { template } from './template.ts'
import { warsawDay, type Input, type Lead } from '../pipeline.ts'

export type Queue = {
  mode: 'demo'|'live'|'offline', day:string, created:string, failed:string[],
  counts:Record<string,number>, rows:Lead[], data:Input, changedKeys?:string[], warnings?:string[]
}

// Deliberately project only fields needed by the viewer. Client IDs can be
// emails. Replace them with document-local handles before embedding the data.
export function dashboardData(batch:Queue, outdated:boolean, attempted?:(row:Lead)=>boolean) {
  const handles=new Map(batch.data.clients.map((p,i)=>[p.id,'profile-'+i]))
  const changed=new Set(batch.changedKeys)
  return {
    mode:batch.mode, day:batch.day, created:batch.created,
    stale:outdated || batch.day!==warsawDay(), failed:[...batch.failed,...(batch.warnings??[])], counts:batch.counts,
    clients:batch.data.clients.map(p=>({
      id:handles.get(p.id), org:p.org, pilot:!!p.pilot, alerts:p.alerts,
      topics:p.topics, audience:p.audience, region:p.region,
    })),
    rows:batch.rows.map(row=>{
      const {key,lane,org,signal,call,matchedTopics,action,status,reasons}=row
      return {key,lane,org,signal,call,matchedTopics,action,status,reasons,
        clientId:row.client && handles.get(row.client.id), changed:changed.has(key),
        attempted:attempted?.(row)??false, contacts:reasons.includes('opt-out')?[]:row.directory}
    })
  }
}

export function renderDashboard(data:ReturnType<typeof dashboardData>, hosted=false) {
  // A scraped title may contain a script closing tag or a replacement string.
  const json=JSON.stringify({...data,hosted}).replaceAll('<','\\u003c')
  return template.replace('__WATERFLOW_DATA__',()=>json)
}
