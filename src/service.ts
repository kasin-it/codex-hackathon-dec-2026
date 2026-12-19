import { z } from 'zod'
import fixture from '../fixtures/demo.json' with { type: 'json' }
import { buildQueue, inputSchema, warsawDay, type Input, type Lead } from './pipeline.ts'
import { loadBatch, saveBatch } from './storage.ts'

const key = z.string().regex(/^[0-9a-f]{20}$/)
const requests = {
  scan: z.strictObject({}),
  list: z.strictObject({ query: z.string().trim().max(160).optional() }),
  show: z.strictObject({ key }),
  draft: z.strictObject({ key, revision: key }),
}
const snapshot = inputSchema.pick({ signals:true, calls:true }).required().extend({
  version:z.literal(1), day:z.iso.date(), created:z.iso.datetime(),
  counts:z.record(z.string(),z.number().int().nonnegative()),
})

type Action = keyof typeof requests
type Args = { key?:string, query?:string, revision?:string }
type Snapshot = z.infer<typeof snapshot>
const limit = 8

function serverClients() {
  const clients = inputSchema.parse({clients:JSON.parse(process.env.WATERFLOW_CLIENTS_JSON ?? '[]')}).clients
  if (new Set(clients.map(p=>p.id)).size!==clients.length) throw Error('Duplicate client ID')
  return clients
}

function brief(row:Lead) {
  return {
    key:row.key, revision:row.revision, org:row.org.slice(0,160),
    lane:row.lane, kind:row.signal?.kind, status:row.status, action:row.action,
    eventDate:row.signal?.at, deadline:row.call?.deadline, partnerCutoff:row.signal?.expires,
  }
}
function inspect(row:Lead) {
  const {signal,call}=row
  return {
    ...brief(row), reasons:row.reasons, matchedTopics:row.matchedTopics,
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
  const lanes = ['award','retry','intent','alert','monitor']
  const matches = lanes.includes(term)
    ? rows.filter(row=>row.lane===term)
    : rows.filter(row=>[row.org,row.signal?.applicationId,row.signal?.title,row.call?.title,row.key]
      .some(value=>value?.toLowerCase().includes(term)))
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

export async function agentAction(action:Action,args:Args):Promise<unknown>{
  if (!Object.hasOwn(requests,action)||!requests[action].safeParse(args).success)
    throw Error('Invalid Waterflow tool request')
  const demo = process.env.WATERFLOW_DEMO==='1'
  const mode = demo?'demo':'live'
  let stage = 'server configuration'
  try {
    let batch:Snapshot
    let clients:Input['clients']
    if(demo){
      const data = inputSchema.parse(fixture)
      clients=data.clients
      batch={version:1,day:'2026-12-19',created:'2026-12-19T00:00:00.000Z',
        counts:{signals:data.signals.length,calls:data.calls.length},signals:data.signals,calls:data.calls}
    }else{
      clients=serverClients()
      if(action==='scan'){
        stage='source collection'
        const start=new Date()
        const {collect}=await import('./sources.ts')
        const {data,failed,counts}=await collect({signals:[],calls:[],clients:[]})
        if(failed.length)return {mode,failed,counts,saved:false,partial:true,leads:[]}
        batch=snapshot.parse({version:1,day:warsawDay(start),created:start.toISOString(),
          signals:data.signals,calls:data.calls,counts})
      }else{
        stage='snapshot loading'
        const stored=await loadBatch()
        if(stored===null)return {mode,error:'Run a scan first.'}
        batch=snapshot.parse(stored)
      }
    }
    const today=demo?batch.day:warsawDay()
    const info={mode,day:batch.day,created:batch.created,stale:batch.day!==today}
    stage='lead matching'
    // Recheck the latest client permissions on every read. Only public evidence
    // and source counts are persisted in the snapshot.
    const rows=buildQueue({signals:batch.signals,calls:batch.calls,clients},[],today)
    if(action==='scan'){
      stage='snapshot saving'
      if(!demo)await saveBatch(batch)
      const lanes:Record<string,number>={}
      for(const row of rows)lanes[row.lane]=(lanes[row.lane]??0)+1
      return {...info,saved:!demo,partial:false,failed:[],counts:batch.counts,lanes,...list(rows)}
    }
    if(action==='list')return {...info,...list(rows,args.query?.trim())}
    const row=rows.find(item=>item.key===args.key)
    if(!row)return {...info,error:'Unknown lead. List the latest matches.'}
    if(action==='show')return {...info,...inspect(row)}
    if(info.stale||args.revision!==row.revision)
      return {...info,error:'Stale or changed evidence. Refresh the scan and review the current revision.'}
    if(!row.draft)return {...info,...brief(row),reasons:row.reasons,error:'Draft unavailable for this lead.'}
    return {...info,...brief(row),reasons:row.reasons,previewOnly:true,draft:row.draft}
  } catch {
    // Database URLs, private blob paths, client records and raw validation errors
    // must not enter the model or the conversation transcript.
    throw Error('Waterflow failed during '+stage+'. Check the server configuration and source status.')
  }
}
