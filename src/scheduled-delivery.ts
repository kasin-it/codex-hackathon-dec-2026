import { z } from 'zod'
import { organizationRows } from './dashboard/organizations.ts'
import type { Queue } from './dashboard/render.ts'
import { cloudLedger, deliverOnce, resend, type Ledger } from './delivery.ts'
import { buildQueue, inputSchema, warsawDay, type Lead } from './pipeline.ts'

const key=z.string().regex(/^[0-9a-f]{20}$/)
const approval=z.strictObject({key,revision:key,day:z.iso.date()})
export { cloudLedger, type Ledger } from './delivery.ts'

async function once(row:Lead,revision:string,day:string,ledger:Ledger,env:NodeJS.ProcessEnv,request:typeof fetch){
  const messageId=await deliverOnce(row,revision,resend(revision,env,request),day,ledger)
  return messageId===null?{status:'blocked_or_reserved' as const}:{status:'accepted' as const}
}

// Only the operator's production configuration can approve one exact draft.
// A scheduled scan must have just published the very same snapshot.
export async function scheduledDelivery(batch:Queue|null,created:string,env:NodeJS.ProcessEnv=process.env,
  ledger?:Ledger,request:typeof fetch=fetch,today=warsawDay()){
  const raw=env.WATERFLOW_APPROVED_SEND
  if(!raw)return {status:'disabled'}
  const configured=approval.parse(JSON.parse(raw))
  if(env.VERCEL_ENV!=='production'||env.WATERFLOW_STORAGE!=='cloud'||env.WATERFLOW_DEMO==='1'||
    !batch||batch.mode!=='live'||batch.created!==created||batch.day!==today||configured.day!==today||
    batch.failed.length||batch.warnings?.length||batch.activity?.state!=='complete'||batch.activity.started!==created)
    return {status:'held'}
  const entries=organizationRows(batch.rows,batch.data.clients).filter(e=>e.row.key===configured.key)
  if(entries.length!==1)return {status:'held'}
  const {row,suppressed,ambiguous}=entries[0]
  if(suppressed||ambiguous||row.client?.pilot||row.status!=='review'||row.revision!==configured.revision||
    !row.client?.email||!row.client.roleVerified||row.client.permission!=='granted'||!row.client.consentRef||
    row.lane==='monitor'||!row.client.purposes.includes(row.lane))return {status:'held'}
  return once(row,configured.revision,today,ledger??cloudLedger(env),env,request)
}

// Entirely synthetic. There is deliberately no address, subject or body argument.
export async function simulatorDelivery(ledger:Ledger,env:NodeJS.ProcessEnv,request:typeof fetch=fetch){
  const today=warsawDay()
  const data=inputSchema.parse({
    clients:[{id:'waterflow-simulator-v1',org:'Fikcyjna Fundacja Testowa',email:'delivered@resend.dev',
      contact:'Test',role:'Test',roleVerified:true,roleSource:'https://example.org/',topics:['education'],
      alerts:true,permission:'granted',purposes:['alert'],consentRef:'simulator-only'}],
    calls:[{id:'simulation-only',title:'TEST Waterflow · fikcyjny program edukacyjny',deadline:'2099-01-01',
      url:'https://example.org/',evidence:'Test techniczny',topics:['education']}]
  })
  const [row]=buildQueue(data,[],today)
  if(row?.client?.email!=='delivered@resend.dev')throw Error('Invalid simulator fixture')
  return once(row,row.revision,today,ledger,{RESEND_FROM:env.RESEND_FROM,RESEND_API_KEY:env.RESEND_API_KEY},request)
}
