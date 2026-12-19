import { parseEnv } from 'node:util'
import { writeAtomic } from './atomic-file.ts'
import { blockerSummary } from './blockers.ts'
import { organizationRows } from './dashboard/organizations.ts'
import { startActivity,readActivity } from './activity.ts'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { buildQueue, digest, inputSchema, warsawDay, type Lead, type Contact } from './pipeline.ts'
import { collect, directory, loadInput } from './sources.ts'
import { attemptsByLead, deliverConfigured, deliveryHistory, deliveryKey, mailTransport } from './delivery.ts'
import { findEmail } from './enrich.ts'
import { writeDashboard } from './dashboard/index.ts'
import type { Queue } from './dashboard/render.ts'

const [command,arg,flag,approval]=process.argv.slice(2)
const root=resolve(process.env.WATERFLOW_DIR||'.waterflow')
const file=join(root,'current.json')
const demoFile=join(root,'demo.json')
const latestScan=join(root,'latest-live-run')
const partial=join(root,'partial.json')
const config=resolve(process.env.WATERFLOW_INPUT||join(root,'input.json'))
const json=(data:unknown)=>console.log(JSON.stringify(data,null,2))
type Batch=Queue & {
  configHash:string,contacts?:Contact[],scanId?:string,seenAlerts?:Record<string,string>
}
function readBatch(path:string):Batch{return JSON.parse(readFileSync(path,'utf8'))}
function current(){
  if(!existsSync(file))throw Error('Run scan or import first')
  return readBatch(file)
}
function settings(){return existsSync(config)?loadInput(config):inputSchema.parse({})}
function totals(rows:Lead[],field:'status'|'lane'){
  const counts:Record<string,number>={}
  for(const row of rows)counts[row[field]]=(counts[row[field]]??0)+1
  return counts
}
async function dashboard(batch:Batch,outdated:boolean){
  const attempts=batch.mode==='demo'?new Map():await attemptsByLead(batch.rows,root)
  return writeDashboard(root,{...batch,attempts},outdated)
}
async function refreshDashboard(batch:Batch,outdated=false){
  if(batch.mode==='demo'||!existsSync(join(root,'dashboard.html')))return
  try{await dashboard(batch,outdated)}
  catch{console.error('Dashboard refresh failed. Run dashboard again to see the latest state.')}
}
function isLatest(scanId?:string){
  return !!scanId&&existsSync(latestScan)&&readFileSync(latestScan,'utf8')===scanId
}
function changes(mode:Batch['mode'],rows:Lead[],previous?:Batch){
  const before=new Set(previous?.mode===mode?previous.rows.map(r=>r.revision):[])
  const seenAlerts={...previous?.seenAlerts}
  const changedKeys:string[]=[]
  for(const row of rows){
    if(row.lane!=='alert'||!row.call){
      if(!before.has(row.revision))changedKeys.push(row.key)
      continue
    }
    // The same call may move rows, move workbooks or disappear for a scan.
    // Only ignore that evidence for notifications. Approval still binds the entire record.
    const key=mode+':'+row.key
    const fingerprint=digest({...row,revision:undefined,call:{...row.call,evidence:undefined}})
    if(!before.has(row.revision)&&seenAlerts[key]!==fingerprint)changedKeys.push(row.key)
    seenAlerts[key]=fingerprint
  }
  return {changedKeys,seenAlerts}
}
async function scan(mode:Batch['mode']){
  const activity=mode==='live'?startActivity(new Date().toISOString(),root):undefined
  try{return await runScan(mode,activity)}
  catch(e){await activity?.finish(false);throw e}
}
async function runScan(mode:Batch['mode'],activity?:ReturnType<typeof startActivity>){
  mkdirSync(root,{recursive:true,mode:0o700})
  // Invalidate delivery before reading settings or contacting remote sources.
  // Failed and interrupted runs leave the previous queue readable but unsendable.
  const scanId=mode==='live'?randomUUID():undefined
  if(scanId)writeAtomic(latestScan,scanId)
  const input=mode==='demo'?loadInput('fixtures/demo.json'):settings()
  const day=mode==='demo'?'2026-12-19':warsawDay()
  const archive=mode==='live'&&process.env.WATERFLOW_ARCHIVE_AUDIO!=='0'
  const {data,failed,counts,contacts,warnings}=mode==='live'
    ?await collect(input,archive,{update:activity?.update})
    :{data:input,failed:[],counts:{},contacts:directory(),warnings:[]}
  if(archive && !process.env.VERCEL &&
    (process.env.WATERFLOW_WHISPER_MODEL||existsSync(join(root,'models','ggml-base.bin')))){
    try{
      const {transcribeLocal}=await import('./transcribe-local.ts')
      await transcribeLocal(root)
    }catch{warnings.push('podcasts.transcription')}
  }
  activity?.update('save','running')
  const rows=buildQueue(data,contacts,day)
  const target=mode==='demo'?demoFile:file
  const delta=changes(mode,rows,existsSync(target)?readBatch(target):undefined)
  const batch:Batch={mode,day,created:new Date().toISOString(),configHash:digest(input),data,rows,contacts,warnings,failed,counts,scanId,...delta}
  const dest=failed.length?partial:target
  if(scanId&&!isLatest(scanId))throw Error('Superseded by another live scan')
  writeAtomic(dest,JSON.stringify(batch,null,2))
  if(scanId&&!failed.length)rmSync(partial,{force:true})
  await activity?.finish(!failed.length,rows.length)
  if(!failed.length)await refreshDashboard(batch)
  else if(existsSync(file))await refreshDashboard({...current(),failed},true)
  json({mode,day,counts,failed,warnings,lanes:totals(rows,'lane'),statuses:totals(rows,'status'),changes:delta.changedKeys.length,snapshot:dest,
    ...(mode==='demo'?{examples:rows.map(r=>({org:r.org,lane:r.lane,action:r.action,subject:r.draft?.subject}))}:{})})
  if(failed.length&&command!=='watch')process.exitCode=1
}
async function main(){
  switch(command){
    case 'demo':return scan('demo')
    case 'scan':return scan('live')
    case 'import':return scan('offline')
    case 'dashboard':{
      if(arg && arg!=='--demo')throw Error('Use dashboard or dashboard --demo')
      const demo=arg==='--demo'
      const batch=demo?readBatch(demoFile):current()
      const interrupted=batch.mode==='live' && !isLatest(batch.scanId)
      const failed=interrupted && existsSync(partial)
        ? readBatch(partial).failed : batch.failed
      const outdated=interrupted || (!demo && batch.configHash!==digest(settings()))
      return json({dashboard:resolve(await dashboard({...batch,failed,activity:batch.mode==='live'?await readActivity(root):undefined},outdated)),rows:batch.rows.length})
    }
    case 'watch':
      for(;;){
        try{await scan('live')}catch(e){console.error(String(e))}
        await sleep(24*60*60*1000)
      }
    case 'blockers':{
      if(arg && arg!=='--demo')throw Error('Use blockers or blockers --demo')
      const batch=arg==='--demo'?readBatch(demoFile):current()
      const entries=organizationRows(batch.rows,batch.data.clients)
      return json({mode:batch.mode,day:batch.day,...blockerSummary(entries.map(e=>e.row))})
    }
    case 'list':{
      const batch=current()
      const options=process.argv.slice(3)
      const query=options.find(option=>option!=='--changes')
      const changed=options.includes('--changes')?new Set(batch.changedKeys):null
      const filtered=batch.rows.filter(r=>(!changed||changed.has(r.key))&&
        (!query||r.lane===query||(query==='zynt'&&r.signal?.id.startsWith('zynt:'))||r.org.toLowerCase().includes(query.toLowerCase())))
      const history=await deliveryHistory(filtered,root)
      return json(filtered.map(r=>({key:r.key,lane:r.lane,org:r.org,kind:r.signal?.kind,call:r.call?.title,status:history.has(deliveryKey(r))?'attempted':r.status,action:r.action})))
    }
    case 'show':{
      const row=current().rows.find(r=>r.key===arg)
      if(!row)throw Error('Unknown lead key')
      const delivery=(await deliveryHistory([row],root)).get(deliveryKey(row))
      return json({...row,attempted:!!delivery,delivery})
    }
    case 'enrich':{
      const input=settings()
      const client=input.clients.find(p=>p.id===arg)
      const check=flag==='--status'&&!!approval
      if(!client||(!check&&flag!=='--confirm-lookup')||input.clients.some(p=>p.org===client.org&&p.permission==='opted-out'))
        throw Error('Specify an unsuppressed client ID and --confirm-lookup or --status REQUEST_ID')
      return json(await findEmail(client,process.env.BETTERCONTACT_API_KEY||'',fetch,check?approval:undefined))
    }
    case 'send':{
      const batch=current()
      const input=settings()
      if(batch.mode!=='live'||batch.day!==warsawDay()||batch.failed.length||!isLatest(batch.scanId)||
        existsSync(partial)||digest(input)!==batch.configHash)
        throw Error('Run a complete live scan with the current client settings today')
      const rebuilt=buildQueue({...batch.data,clients:input.clients},batch.contacts??directory(),batch.day)
      const matches=organizationRows(rebuilt,input.clients).filter(e=>e.row.key===arg)
      const row=matches.length===1?matches[0].row:undefined
      const saved=batch.rows.find(r=>r.key===arg)
      if(!row||!saved||flag!=='--approve'||row.revision!==approval||row.status!=='review'||digest(saved)!==digest(row))
        throw Error('Review the exact draft, source, permission, deadline and eligibility first')
      const envFile=join(root,'resend.env')
      if(existsSync(envFile)&&!process.env.WATERFLOW_MAIL_PROVIDER&&!process.env.RESEND_API_KEY&&!process.env.SMTP_HOST){
        const env=parseEnv(readFileSync(envFile,'utf8'))
        for(const name of ['RESEND_API_KEY','RESEND_FROM','RESEND_REPLY_TO'])
          if(env[name]&&process.env[name]===undefined)process.env[name]=env[name]
      }
      try{return json({accepted:await deliverConfigured(root,row,approval,mailTransport(approval))})}
      finally{await refreshDashboard(batch)}
    }
    default:
      console.log('npm run gtm -- demo | scan | import | watch | dashboard [--demo] | blockers [--demo] | list [--changes] [lane or name] | show KEY | enrich CLIENT_ID (--confirm-lookup or --status REQUEST_ID) | send KEY --approve REVISION')
      if(command)process.exitCode=1
  }
}
main().catch(e=>{console.error(e instanceof Error?e.message:String(e));process.exitCode=1})
