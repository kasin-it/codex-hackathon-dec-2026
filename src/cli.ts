import { parseEnv } from 'node:util'
import { startActivity,readActivity } from './activity.ts'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, existsSync, renameSync, writeFileSync, rmSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { buildQueue, digest, inputSchema, warsawDay, type Input, type Lead, type Contact } from './pipeline.ts'
import { collect, directory, loadInput } from './sources.ts'
import { deliver, receipt, mailTransport } from './delivery.ts'
import { findEmail } from './enrich.ts'
import { writeDashboard } from './dashboard/index.ts'

const [command,arg,flag,approval]=process.argv.slice(2)
const root=resolve(process.env.WATERFLOW_DIR||'.waterflow')
const file=join(root,'current.json')
const latestScan=join(root,'latest-live-run')
const partial=join(root,'partial.json')
const config=resolve(process.env.WATERFLOW_INPUT||join(root,'input.json'))
const json=(data:unknown)=>console.log(JSON.stringify(data,null,2))
type Batch={
  mode:'demo'|'live'|'offline',day:string,created:string,configHash:string,data:Input,rows:Lead[],
  warnings?:string[],contacts?:Contact[],failed:string[],counts:Record<string,number>,scanId?:string,changedKeys?:string[],seenAlerts?:Record<string,string>
}
function current():Batch{
  if(!existsSync(file))throw Error('Run scan or import first')
  return JSON.parse(readFileSync(file,'utf8'))
}
function settings(){return existsSync(config)?loadInput(config):inputSchema.parse({})}
function totals(rows:Lead[],field:'status'|'lane'){
  return Object.fromEntries(Object.entries(Object.groupBy(rows,row=>row[field])).map(([k,v])=>[k,v!.length]))
}
function replaceFile(path:string,content:string){
  const temp=path+'.'+process.pid
  writeFileSync(temp,content,{mode:0o600})
  renameSync(temp,path)
}
function refreshDashboard(batch:Batch,outdated=false){
  if(batch.mode==='demo'||!existsSync(join(root,'dashboard.html')))return
  try{writeDashboard(root,batch,outdated)}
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
  if(scanId)replaceFile(latestScan,scanId)
  const input=mode==='demo'?loadInput('fixtures/demo.json'):settings()
  const day=mode==='demo'?'2026-12-19':warsawDay()
  const {data,failed,counts,contacts,warnings}=mode==='live'?await collect(input,process.env.WATERFLOW_ARCHIVE_AUDIO!=='0',{update:activity?.update}):{data:input,failed:[],counts:{},contacts:directory(),warnings:[]}
  if(mode==='live' && process.env.WATERFLOW_ARCHIVE_AUDIO!=='0' && !process.env.VERCEL &&
    (process.env.WATERFLOW_WHISPER_MODEL||existsSync(join(root,'models','ggml-base.bin')))){
    try{
      const {transcribeLocal}=await import('./transcribe-local.ts')
      await transcribeLocal(root)
    }catch{warnings.push('podcasts.transcription')}
  }
  activity?.update('save','running')
  const rows=buildQueue(data,contacts,day)
  const target=mode==='demo'?join(root,'demo.json'):file
  const previous=existsSync(target)?JSON.parse(readFileSync(target,'utf8')) as Batch:undefined
  const delta=changes(mode,rows,previous)
  const batch:Batch={mode,day,created:new Date().toISOString(),configHash:digest(input),data,rows,contacts,warnings,failed,counts,scanId,...delta}
  const dest=failed.length?partial:target
  if(scanId&&!isLatest(scanId))throw Error('Superseded by another live scan')
  replaceFile(dest,JSON.stringify(batch,null,2))
  if(scanId&&!failed.length)rmSync(partial,{force:true})
  await activity?.finish(!failed.length,rows.length)
  if(!failed.length)refreshDashboard(batch)
  else if(existsSync(file))refreshDashboard({...current(),failed},true)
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
      const batch=demo?JSON.parse(readFileSync(join(root,'demo.json'),'utf8')) as Batch:current()
      const interrupted=batch.mode==='live' && !isLatest(batch.scanId)
      const failed=interrupted && existsSync(partial)
        ? (JSON.parse(readFileSync(partial,'utf8')) as Batch).failed : batch.failed
      const outdated=interrupted || (!demo && batch.configHash!==digest(settings()))
      return json({dashboard:resolve(writeDashboard(root,{...batch,failed,activity:batch.mode==='live'?await readActivity(root):undefined},outdated)),rows:batch.rows.length})
    }
    case 'watch':
      for(;;){
        try{await scan('live')}catch(e){console.error(String(e))}
        await sleep(24*60*60*1000)
      }
    case 'list':{
      const batch=current()
      const options=process.argv.slice(3)
      const query=options.find(option=>option!=='--changes')
      const changed=options.includes('--changes')?new Set(batch.changedKeys):null
      const filtered=batch.rows.filter(r=>(!changed||changed.has(r.key))&&
        (!query||r.lane===query||(query==='zynt'&&r.signal?.id.startsWith('zynt:'))||r.org.toLowerCase().includes(query.toLowerCase())))
      return json(filtered.map(r=>({key:r.key,lane:r.lane,org:r.org,kind:r.signal?.kind,call:r.call?.title,status:existsSync(receipt(root,r))?'attempted':r.status,action:r.action})))
    }
    case 'show':{
      const row=current().rows.find(r=>r.key===arg)
      if(!row)throw Error('Unknown lead key')
      return json({...row,attempted:existsSync(receipt(root,row))})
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
      const row=buildQueue({...batch.data,clients:input.clients},batch.contacts??directory(),batch.day).find(r=>r.key===arg)
      const saved=batch.rows.find(r=>r.key===arg)
      if(!row||!saved||flag!=='--approve'||row.revision!==approval||row.status!=='review'||digest(saved)!==digest(row))
        throw Error('Review the exact draft, source, permission, deadline and eligibility first')
      const envFile=join(root,'resend.env')
      if(existsSync(envFile)&&!process.env.WATERFLOW_MAIL_PROVIDER&&!process.env.RESEND_API_KEY&&!process.env.SMTP_HOST){
        const env=parseEnv(readFileSync(envFile,'utf8'))
        for(const name of ['RESEND_API_KEY','RESEND_FROM','RESEND_REPLY_TO'])
          if(env[name]&&process.env[name]===undefined)process.env[name]=env[name]
      }
      try{return json({accepted:await deliver(root,row,approval,mailTransport(approval))})}
      finally{refreshDashboard(batch)}
    }
    default:
      console.log('npm run gtm -- demo | scan | import | watch | dashboard [--demo] | list [--changes] [lane or name] | show KEY | enrich CLIENT_ID (--confirm-lookup or --status REQUEST_ID) | send KEY --approve REVISION')
      if(command)process.exitCode=1
  }
}
main().catch(e=>{console.error(e instanceof Error?e.message:String(e));process.exitCode=1})
