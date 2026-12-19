import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import { cloudConnection } from '../activity.ts'
import { writeAtomic } from '../atomic-file.ts'
import { digest } from '../pipeline.ts'
import { validWorkspace } from '../workspace.ts'
import type { dashboardData } from './render.ts'

export const key=z.string().regex(/^[0-9a-f]{20}$/)
const identity=z.strictObject({key,revision:key,decision:z.enum(['accepted','rejected','pending'])})
const stored=identity.extend({updatedAt:z.coerce.date().transform(date=>date.toISOString())})
const label=(max:number)=>z.string().trim().min(1).max(max).regex(/^[^\p{Cc}\p{Cf}]*$/u)
const attribution={actor:label(80),reason:label(320)}
const input=identity.extend({...attribution,draftVersion:key.nullable().optional()})
const audited=stored.extend({...attribution,draftVersion:key.nullable()})
const legacy=stored.extend({actor:z.null(),reason:z.null(),draftVersion:z.null()})
const eventSchema=z.union([audited,legacy])
type ReviewEvent=z.infer<typeof eventSchema>
type Decision=z.infer<typeof input>
export type Review=z.infer<typeof stored>

// A CLI dashboard is scoped by its report directory. Eve uses an explicit workspace.
export function dashboardFile(name:'reviews'|'followups'|'sales'|'icp',reportRoot?:string){
  if(process.env.VERCEL||process.env.VERCEL_ENV)return
  if(reportRoot)return resolve(reportRoot,name+'.json')
  const {WATERFLOW_STORAGE:mode,WATERFLOW_DIR:dir,WATERFLOW_WORKSPACE:workspace}=process.env
  if(mode==='local'&&dir&&validWorkspace(workspace))return resolve(dir,'snapshots',workspace+'.'+name+'.json')
}

export function readRecords<T>(file:string,schema:z.ZodType<T>):T[]{
  try{return schema.array().parse(JSON.parse(readFileSync(file,'utf8')))}
  catch(error){
    if(error instanceof Error&&'code' in error&&error.code==='ENOENT')return []
    throw error
  }
}

// Only the first successful write imports the old latest-only file. After that
// the journal is the source of truth, so no second write can drift out of sync.
function localHistory(file:string){
  const journal=file.replace(/\.json$/,'.audit.jsonl')
  let text:string
  try{text=readFileSync(journal,'utf8')}
  catch(error){
    if(!(error instanceof Error&&'code' in error&&error.code==='ENOENT'))throw error
    const events=readRecords(file,stored).map(r=>({...r,actor:null,reason:null,draftVersion:null}))
    return {journal,events,migrate:true}
  }
  if(!text.endsWith('\n'))throw Error('Incomplete review journal')
  const events=text.slice(0,-1).split('\n').map(line=>eventSchema.parse(JSON.parse(line)))
  return {journal,events,migrate:false}
}

export async function readReviewHistory(signalKey:string,reportRoot?:string):Promise<ReviewEvent[]>{
  const file=dashboardFile('reviews',reportRoot)
  if(file)return localHistory(file).events.filter(r=>r.key===signalKey)
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const rows=await neon(url)`SELECT signal_key AS key,revision,decision,recorded_at AS "updatedAt",
      actor,reason,draft_version AS "draftVersion"
    FROM public.waterflow_review_event WHERE workspace=${workspace} AND signal_key=${signalKey} ORDER BY id`
  return eventSchema.array().parse(rows)
}

function summary({key,revision,decision,updatedAt}:ReviewEvent):Review{
  return {key,revision,decision,updatedAt}
}

// Match both key and revision. A new version always needs a fresh review.
export async function readReviews(reportRoot?:string):Promise<Review[]>{
  const file=dashboardFile('reviews',reportRoot)
  if(file){
    const latest=new Map(localHistory(file).events.map(event=>[event.key,summary(event)]))
    return [...latest.values()]
  }
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const rows=await neon(url)`SELECT signal_key AS key, revision, decision, updated_at AS "updatedAt"
    FROM public.waterflow_signal_review WHERE workspace=${workspace}`
  return stored.array().parse(rows)
}

export async function currentSnapshot(reportRoot?:string,includePreviews=false){
  if(reportRoot){
    const html=readFileSync(resolve(reportRoot,'dashboard.html'),'utf8')
    const payload=html.match(/<script type="application\/json" id="waterflow-data">([\s\S]*?)<\/script>/)?.[1]
    if(!payload)throw Error('Missing dashboard data')
    return JSON.parse(payload) as ReturnType<typeof dashboardData>
  }
  const {dashboardQueue}=await import('../service.ts')
  const {dashboardData}=await import('./render.ts')
  const batch=await dashboardQueue()
  return batch&&dashboardData(batch,false,undefined,includePreviews)
}

async function recordReview(value:Decision,reportRoot?:string):Promise<ReviewEvent|undefined>{
  const snapshot=await currentSnapshot(reportRoot,true)
  const row=snapshot?.rows.find(r=>r.key===value.key&&r.revision===value.revision)
  if(!snapshot||!row||value.decision==='accepted'&&row.reasons?.includes('opt-out'))return
  const draftVersion=row.mail?digest([row.mail.subject,row.mail.text]):row.draftVersion??null
  if(value.draftVersion!==undefined&&value.draftVersion!==draftVersion)return
  const file=dashboardFile('reviews',reportRoot)
  if(file){
    const {events,journal,migrate}=localHistory(file)
    const event={...value,draftVersion,updatedAt:new Date().toISOString()}
    mkdirSync(resolve(file,'..'),{recursive:true,mode:0o700})
    if(migrate)writeAtomic(journal,[...events,event].map(r=>JSON.stringify(r)+'\n').join(''))
    else appendFileSync(journal,JSON.stringify(event)+'\n',{mode:0o600,flush:true})
    return event
  }
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  // Lock the snapshot and serialize on the current review before appending.
  // Both writes succeed or roll back together, including on an absent migration.
  const [event]=await neon(url)`WITH current_snapshot AS (
      SELECT workspace FROM public.waterflow_latest_snapshot
      WHERE workspace=${workspace} AND scan_started_at=${snapshot.created} FOR SHARE
    ), saved AS (
      INSERT INTO public.waterflow_signal_review (workspace,signal_key,revision,decision)
      SELECT workspace,${value.key},${value.revision},${value.decision} FROM current_snapshot WHERE true
      ON CONFLICT (workspace,signal_key) DO UPDATE SET revision=EXCLUDED.revision,
        decision=EXCLUDED.decision,updated_at=clock_timestamp()
      RETURNING workspace,signal_key,revision,decision,updated_at
    )
    INSERT INTO public.waterflow_review_event (workspace,signal_key,revision,decision,recorded_at,actor,reason,draft_version)
    SELECT workspace,signal_key,revision,decision,updated_at,${value.actor},${value.reason},${draftVersion} FROM saved
    RETURNING signal_key AS key,revision,decision,recorded_at AS "updatedAt",actor,reason,draft_version AS "draftVersion"`
  return event&&audited.parse(event)
}

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}
const error=(status:number)=>new Response(null,{status,headers})
// Called only after dashboard authentication or loopback host validation.
export async function dashboardEndpoint<T>(request:Request,schema:z.ZodType<T>,
  read:()=>Promise<object>,write:(value:T)=>Promise<object|undefined>,limit=1024){
  const origin=request.headers.get('origin')
  const site=request.headers.get('sec-fetch-site')
  if((request.method==='POST'||origin!==null)&&origin!==new URL(request.url).origin)return error(403)
  if(site&&site!=='same-origin'&&site!=='none')return error(403)
  try{
    if(request.method==='GET')return Response.json(await read(),{headers})
    if(request.method!=='POST')return error(405)
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return error(415)
    if(Number(request.headers.get('content-length'))>limit)return error(413)
    if(!request.body)return error(400)
    const reader=request.body.getReader()
    const chunks:Uint8Array[]=[]
    let size=0
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      size+=value.length
      if(size>limit){await reader.cancel();return error(413)}
      chunks.push(value)
    }
    let body:unknown
    try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return error(400)}
    const parsed=schema.safeParse(body)
    if(!parsed.success)return error(400)
    const result=await write(parsed.data)
    return result?Response.json(result,{headers}):error(409)
  }catch{return error(503)}
}

export function reviewEndpoint(request:Request,reportRoot?:string){
  const history=request.headers.get('x-review-history')
  if(history!==null&&!key.safeParse(history).success)return error(400)
  return dashboardEndpoint(request,input,async()=>history
    ?{events:await readReviewHistory(history,reportRoot)}
    :{reviews:await readReviews(reportRoot)},async value=>{
    const event=await recordReview(value,reportRoot)
    return event&&{review:summary(event),event}
  },4096)
}
