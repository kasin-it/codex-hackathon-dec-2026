import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import { cloudConnection } from '../activity.ts'
import { writeAtomic } from '../atomic-file.ts'
import { validWorkspace } from '../workspace.ts'
import type { dashboardData } from './render.ts'

export const key=z.string().regex(/^[0-9a-f]{20}$/)
const input=z.strictObject({key,revision:key,decision:z.enum(['accepted','rejected','pending'])})
const stored=input.extend({updatedAt:z.coerce.date().transform(date=>date.toISOString())})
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

// Match both key and revision. A new version always needs a fresh review.
export async function readReviews(reportRoot?:string):Promise<Review[]>{
  const file=dashboardFile('reviews',reportRoot)
  if(file)return readRecords(file,stored)
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const rows=await neon(url)`SELECT signal_key AS key, revision, decision, updated_at AS "updatedAt"
    FROM public.waterflow_signal_review WHERE workspace=${workspace}`
  return stored.array().parse(rows)
}

export async function currentSnapshot(reportRoot?:string){
  if(reportRoot){
    const html=readFileSync(resolve(reportRoot,'dashboard.html'),'utf8')
    const payload=html.match(/<script type="application\/json" id="waterflow-data">([\s\S]*?)<\/script>/)?.[1]
    if(!payload)throw Error('Missing dashboard data')
    return JSON.parse(payload) as ReturnType<typeof dashboardData>
  }
  const {dashboardQueue}=await import('../service.ts')
  const {dashboardData}=await import('./render.ts')
  const batch=await dashboardQueue()
  return batch&&dashboardData(batch,false)
}

async function recordReview(value:Decision,reportRoot?:string):Promise<Review|undefined>{
  const snapshot=await currentSnapshot(reportRoot)
  if(!snapshot?.rows.some(row=>row.key===value.key&&row.revision===value.revision&&
    !(value.decision==='accepted'&&row.reasons?.includes('opt-out'))))return
  const file=dashboardFile('reviews',reportRoot)
  if(file){
    const review={...value,updatedAt:new Date().toISOString()}
    const others=readRecords(file,stored).filter(row=>row.key!==value.key)
    mkdirSync(resolve(file,'..'),{recursive:true,mode:0o700})
    writeAtomic(file,JSON.stringify([...others,review]))
    return review
  }
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  // Refuse the write if another scan was published during snapshot validation.
  const [row]=await neon(url)`WITH current_snapshot AS (
      SELECT workspace FROM public.waterflow_latest_snapshot
      WHERE workspace=${workspace} AND scan_started_at=${snapshot.created} FOR SHARE
    )
    INSERT INTO public.waterflow_signal_review (workspace,signal_key,revision,decision)
    SELECT workspace,${value.key},${value.revision},${value.decision} FROM current_snapshot WHERE true
    ON CONFLICT (workspace,signal_key) DO UPDATE SET revision=EXCLUDED.revision,
      decision=EXCLUDED.decision,updated_at=now()
    RETURNING signal_key AS key, revision, decision, updated_at AS "updatedAt"`
  return row&&stored.parse(row)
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
  return dashboardEndpoint(request,input,async()=>({reviews:await readReviews(reportRoot)}),async value=>{
    const review=await recordReview(value,reportRoot)
    return review&&{review}
  })
}
