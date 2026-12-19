import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { z } from 'zod'
import { readIcp } from './icp-store.ts'
import { scoreFromInputs } from './scoring.ts'
import { cloudConnection } from '../activity.ts'
import { writeAtomic } from '../atomic-file.ts'
import { currentSnapshot, dashboardEndpoint, dashboardFile, key, readRecords, readReviews } from './reviews.ts'

const fields={
  key,stage:z.enum(['accepted','contact','reply','demo','pilot','won','lost']),
  reason:z.enum(['budget','need','timing','competitor','silence','other']).nullable()
}
const validReason=(event:{stage:string,reason:string|null})=>(event.stage==='lost')===(event.reason!==null)
const input=z.strictObject({...fields,revision:key}).refine(validReason)
const attribution=z.object({
  orgKey:key, score:z.int().min(0).max(100),
  scenario:z.enum(['signed','selected','retry','intent','alert','jobs','podcast','zynt','reserve','context'])
})
const stored=z.strictObject({...fields,...attribution.shape,
  at:z.coerce.date().transform(date=>date.toISOString())}).refine(validReason)

async function history(root?:string){
  const file=dashboardFile('sales',root)
  if(file)return readRecords(file,stored)
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const rows=await neon(url)`SELECT org_key AS "orgKey",signal_key AS key,stage,reason,recorded_at AS at,score,scenario
    FROM public.waterflow_sales_event WHERE workspace=${workspace} ORDER BY recorded_at,id`
  return stored.array().parse(rows)
}

// Capture the server's score and signal type at the time of each change.
// Subsequent scans and review changes never rewrite an organization's history.
async function append({key,revision,stage,reason}:z.infer<typeof input>,root?:string){
  const snapshot=await currentSnapshot(root)
  const row=snapshot?.rows.find(r=>r.key===key&&r.revision===revision)
  if(!snapshot||!row||row.ambiguous||row.reasons.some(r=>r==='opt-out'||r==='conflicting decision or identity'))return
  const settings=await readIcp(root)
  if(settings&&!row.scoringInput)return
  const points=settings?scoreFromInputs(row.scoringInput,settings).points:row.score?.points
  const {orgKey,score,scenario}=attribution.parse({orgKey:row.orgKey,score:points,scenario:row.scenario})
  const file=dashboardFile('sales',root)
  if(file){
    const reviews=await readReviews(root)
    if(!reviews.some(r=>r.key===key&&r.revision===revision&&r.decision==='accepted'))return
    const events=readRecords(file,stored)
    const event={orgKey,key,stage,reason,at:new Date().toISOString(),score,scenario}
    events.push(event)
    mkdirSync(dirname(file),{recursive:true,mode:0o700})
    writeAtomic(file,JSON.stringify(events))
    return {event}
  }
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  // Lock both records for the duration of this write so a rescan or a
  // concurrent undo cannot invalidate the approval between check and insert.
  const [event]=await neon(url)`WITH approved AS (
      SELECT s.workspace FROM public.waterflow_latest_snapshot s
      JOIN public.waterflow_signal_review r USING (workspace)
      WHERE s.workspace=${workspace} AND s.scan_started_at=${snapshot.created}
        AND r.signal_key=${key} AND r.revision=${revision} AND r.decision='accepted'
      FOR SHARE
    )
    INSERT INTO public.waterflow_sales_event (workspace,org_key,signal_key,stage,reason,score,scenario)
    SELECT workspace,${orgKey},${key},${stage},${reason},${score},${scenario} FROM approved
    RETURNING org_key AS "orgKey",signal_key AS key,stage,reason,recorded_at AS at,score,scenario`
  return event&&{event:stored.parse(event)}
}

export function salesEndpoint(request:Request,root?:string){
  return dashboardEndpoint(request,input,async()=>({events:await history(root)}),value=>append(value,root))
}
