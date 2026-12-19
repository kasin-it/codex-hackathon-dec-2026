import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { userInfo } from 'node:os'
import { isDeepStrictEqual } from 'node:util'
import { approvedMessage, deliver, receipt, resend } from './delivery.ts'
import { z } from 'zod'
import { buildQueue, inputSchema, warsawDay, type Signal } from './pipeline.ts'
import fixture from '../fixtures/demo.json' with {type:'json'}

const recipient='delivered@resend.dev'
const reference=inputSchema.parse(fixture).signals.find(s=>s.id==='signed:FENG.01.01-IP.02-0261/26')!

// Only the pinned public record may enter the simulator. No production profiles
// or source-provided email addresses are copied into the test workspace.
export function qualifyDemo(root:string,today:string){
  const read=(name:string)=>readFileSync(join(root,name),'utf8')
  const batch=JSON.parse(read('current.json'))
  if(batch.mode!=='live'||batch.day!==today||batch.failed.length||!batch.scanId||
    batch.scanId!==read('latest-live-run')||existsSync(join(root,'partial.json')))
    throw Error('Run a complete live scan today before the delivery demo')
  const matches=batch.data.signals.filter((s:Signal)=>s.applicationId===reference.applicationId)
  if(matches.length!==1||!isDeepStrictEqual(matches[0],reference))
    throw Error('The public agreement is missing, ambiguous or changed')
  return simulatorProfile(matches,today)
}

function simulatorProfile(signals:Signal[],today:string){
  const [unqualified]=buildQueue(inputSchema.parse({signals}),[],today)
  const [row]=buildQueue(inputSchema.parse({signals,clients:[{
    id:'simulator-only-intermag',org:reference.org,nip:reference.nip,contact:'Symulator Resend',
    role:'Test integracji',roleSource:'https://resend.com/docs/dashboard/emails/send-test-emails',
    roleVerified:true,email:recipient,permission:'granted',purposes:['award'],consentRef:'simulator-only',
  }]}),[],today)
  const message=approvedMessage(row,row.revision,today)
  if(message.recipient!==recipient||row.lane!=='award')throw Error('Invalid simulator match')
  const preview={mode:'simulator-only',day:today,signal:reference,initialHolds:unqualified.reasons,
    qualification:row.status,lane:row.lane,key:row.key,revision:row.revision,...message}
  return {row,preview}
}

// Replay the saved approval and handoff even after the live snapshot rotates.
function showReceipt(dir:string){
  const saved=JSON.parse(readFileSync(join(dir,'approval.json'),'utf8'))
  const {actor,approvedAt,reason,...approved}=saved
  const {row,preview}=simulatorProfile([reference],z.iso.date().parse(approved.day))
  const attempt=JSON.parse(readFileSync(receipt(dir,row),'utf8'))
  if(!isDeepStrictEqual(approved,preview)||!actor||!reason||!approvedAt||
    attempt.key!==row.key||attempt.revision!==row.revision||
    !(attempt.status==='reserved'||attempt.status==='accepted'&&attempt.messageId))
    throw Error('Inconsistent demo approval or delivery receipt')
  return {...preview,actor,approvedAt,reason,status:attempt.status,messageId:attempt.messageId}
}

export async function demoDelivery(root:string,args:string[],env:NodeJS.ProcessEnv,request=fetch,today=warsawDay()){
  const dir=join(root,'delivery-demo')
  if(args.length===1&&args[0]==='--receipt')return showReceipt(dir)
  const {row,preview}=qualifyDemo(root,today)
  if(!args.length)return preview
  if(args.length!==2||args[0]!=='--approve-test'||args[1]!==row.revision)
    throw Error('Preview first, then pass --approve-test REVISION for the exact simulator draft')
  const send=resend(row.revision,{RESEND_FROM:env.RESEND_FROM||'onboarding@resend.dev',
    RESEND_API_KEY:env.RESEND_API_KEY},request)
  const messageId=await deliver(dir,row,args[1],async(to,draft)=>{
    if(to!==recipient)throw Error('Only the simulator can receive this message')
    const approval={...preview,actor:userInfo().username,approvedAt:new Date().toISOString(),
      reason:'Explicit --approve-test for a controlled simulator delivery'}
    writeFileSync(join(dir,'approval.json'),JSON.stringify(approval,null,2),{flag:'wx',mode:0o600})
    return send(recipient,draft)
  },today)
  return {...preview,status:'accepted',messageId}
}

if(import.meta.main){
  try{
    const root=resolve(process.env.WATERFLOW_DIR||'.waterflow')
    console.log(JSON.stringify(await demoDelivery(root,process.argv.slice(2),process.env),null,2))
  }catch(error){console.error(error instanceof Error?error.message:'Simulator failed');process.exitCode=1}
}
