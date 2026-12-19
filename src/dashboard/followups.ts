import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { z } from 'zod'
import { cloudConnection } from '../activity.ts'
import { writeAtomic } from '../atomic-file.ts'
import { currentSnapshot, dashboardEndpoint, dashboardFile, key, readRecords } from './reviews.ts'

const due=z.iso.date().refine(day=>!day.startsWith('0000-'))
const note=z.string().max(240).regex(/^[^\0]*$/).trim()
const input=z.strictObject({key,revision:key.nullable(),due:due.nullable(),note})
const stored=z.strictObject({key,due,note,updatedAt:z.coerce.date().transform(date=>date.toISOString())})

async function readFollowups(root?:string){
  const file=dashboardFile('followups',root)
  if(file)return readRecords(file,stored)
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const rows=await neon(url)`SELECT signal_key AS key, to_char(due,'YYYY-MM-DD') AS due, note, updated_at AS "updatedAt"
    FROM public.waterflow_followup WHERE workspace=${workspace}`
  return stored.array().parse(rows)
}

// Validate the current revision when editing, but keep the reminder across subsequent scans.
async function saveFollowup(value:z.infer<typeof input>,root?:string){
  const {key,revision,due,note}=value
  const snapshot=await currentSnapshot(root)
  if(!snapshot)return
  const entry=snapshot.rows.find(record=>record.key===key)
  // Expired signals can leave reminders behind. Only completion is allowed
  // without a revision, and only while the signal is absent from the scan.
  if(!entry){
    if(revision!==null||due!==null||note!==''||!(await readFollowups(root)).some(t=>t.key===key))return
  }else if(entry.revision!==revision||due!==null&&entry.reasons?.includes('opt-out'))return
  const file=dashboardFile('followups',root)
  if(file){
    const others=readRecords(file,stored).filter(row=>row.key!==key)
    const followup=due===null?null:{key,due,note,updatedAt:new Date().toISOString()}
    if(followup)others.push(followup)
    mkdirSync(dirname(file),{recursive:true,mode:0o700})
    writeAtomic(file,JSON.stringify(others))
    return {followup}
  }
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const sql=neon(url)
  const current=sql`SELECT workspace FROM public.waterflow_latest_snapshot
    WHERE workspace=${workspace} AND scan_started_at=${snapshot.created} FOR SHARE`
  if(due===null){
    const [row]=await sql`WITH current_snapshot AS (${current}), removed AS (
      DELETE FROM public.waterflow_followup WHERE signal_key=${key}
        AND workspace IN (SELECT workspace FROM current_snapshot)
    ) SELECT workspace FROM current_snapshot`
    return row&&{followup:null}
  }
  const [row]=await sql`WITH current_snapshot AS (${current})
    INSERT INTO public.waterflow_followup (workspace,signal_key,due,note)
    SELECT workspace,${key},${due}::date,${note} FROM current_snapshot WHERE true
    ON CONFLICT (workspace,signal_key) DO UPDATE SET due=EXCLUDED.due,note=EXCLUDED.note,updated_at=now()
    RETURNING signal_key AS key, to_char(due,'YYYY-MM-DD') AS due, note, updated_at AS "updatedAt"`
  return row&&{followup:stored.parse(row)}
}

export function followupEndpoint(request:Request,root?:string){
  return dashboardEndpoint(request,input,async()=>({followups:await readFollowups(root)}),
    value=>saveFollowup(value,root),2048)
}
