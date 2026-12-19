import { createHash } from 'node:crypto'
import { z } from 'zod'
import type { Call, Signal } from './types.ts'

const value = z.string().trim().min(1)
const url = z.url({ protocol: /^https?$/ })
const list = z.array(value)
export const profile = z.strictObject({
  id: value, org: value, nip: z.string().regex(/^\d{10}$/).optional(),
  topics: list.default([]), audience: list.default([]), region: value.optional(),
  alerts: z.boolean().default(false), pilot: z.boolean().optional(),
  contact: value.optional(), email: z.email().optional(),
  role: value.optional(), roleSource: url.optional(), roleVerified: z.boolean().default(false),
  permission: z.enum(['unknown','opted-out','granted']).default('unknown'),
  purposes: z.array(z.enum(['award','retry','intent','alert'])).default([]),
  consentRef: value.optional()
})
export type Profile = z.infer<typeof profile>
export const signalSchema = z.strictObject({
  id:value, org:value, kind:z.enum(['selected','signed','rejected','intent','context','reserve']),
  title:value, url, evidence:value, at:z.iso.date().optional(), expires:z.iso.date().optional(), nip:value.optional(),
  topics:list.optional(), applicationId:value.optional()
})
export const callSchema = z.strictObject({
  id:value,title:value,url,evidence:value,deadline:z.iso.date(),opens:z.iso.date().optional(),
  topics:list,audience:list.optional(),regions:list.optional()
})
export const inputSchema = z.strictObject({
  signals:z.array(signalSchema).default([]), calls:z.array(callSchema).default([]),
  clients:z.array(profile).default([])
})
export type Input = z.infer<typeof inputSchema>
export type Contact = {nip?:string, org:string, contact:string, role:string, email:string, phone:string, url:string, provider?:'BetterContact', candidate?:string}
type Lane = 'award'|'retry'|'intent'|'alert'|'monitor'
export function digest(data:unknown) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0,20)
}
const norm = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const matchesOrg = (s:Signal,c:Profile) => s.nip && c.nip ? s.nip===c.nip : norm(s.org)===norm(c.org)
export function warsawDay(now = new Date()){
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(now)
}
function matches(c:Call,topics:string[],p?:Profile) {
  if(!c.topics.some(t=>topics.includes(t)))return false
  if(c.regions?.length && (!p?.region || !c.regions.includes(p.region)))return false
  if(c.audience?.length && p?.audience.length && !c.audience.some(t=>p.audience.includes(t)))return false
  return true
}
function laneOf(s:Signal):Lane {
  if(s.kind==='signed'||s.kind==='selected')return 'award'
  if(s.kind==='rejected')return 'retry'
  return s.kind==='intent'?'intent':'monitor'
}
function draft(lane:Lane, s?:Signal, c?:Call){
  if(lane==='monitor'||s?.kind==='selected'||(lane==='retry'&&!c))return null
  let subject:string, body:string
  const project=s?.title.replace(/\s+/g,' ')
  const opportunity=c ? 'Nabór „'+c.title.replace(/\s+/g,' ')+'” może pasować do Państwa planów. Termin składania wniosków to '+c.deadline+'.\n'+c.url : ''
  if(lane==='award'){
    subject='Dokumenty do pierwszego raportu'
    const reference=s?.applicationId||project
    body='Przy pierwszym raporcie dla projektu '+reference+' możemy rozpisać wymagane dokumenty, terminy i osoby odpowiedzialne. Czy przesłać przykładową listę do sprawdzenia?'
  }else if(lane==='intent'){
    subject='Przygotowanie wniosku i załączników'
    body='W nawiązaniu do informacji „'+project+'” chciałbym zapytać, jak zbierają Państwo załączniki do wniosku. Możemy przygotować krótką listę dokumentów, osób odpowiedzialnych i terminów. Czy byłaby pomocna?'
  }else if(lane==='retry'){
    subject='Kolejna możliwość finansowania'
    body=opportunity+'\n\nJeśli wracają Państwo do tematu „'+project+'”, możemy porównać wymagania i wskazać materiały, które da się wykorzystać ponownie. Czy przesłać takie zestawienie?'
  }else{
    subject='Nabór, który może Państwa zainteresować'
    body=opportunity+'\n\nMożemy wspólnie sprawdzić warunki udziału i przygotować plan złożenia wniosku. Czy przesłać krótkie zestawienie wymagań?'
  }
  return {subject,text:'Dzień dobry,\n\n'+body+'\n\nPozdrawiam\nZespół Waterflow Labs\n\nJeśli nie chcą Państwo otrzymywać kolejnych wiadomości, proszę dać nam znać w odpowiedzi.'}
}

export function buildQueue(input:Input, contacts:Contact[], today:string){
  const {clients,signals,calls}=input
  const unique=new Map<string,Call>()
  for(const c of calls){
    const previous=unique.get(c.id)
    if(previous&&digest(previous)!==digest(c))throw Error('Conflicting versions of call '+c.id)
    unique.set(c.id,c)
  }
  const usable=[...unique.values()].filter(c=>c.deadline>today&&(!c.opens||c.opens<=today))
    .sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.id.localeCompare(b.id))
  const blocked=clients.filter(p=>p.permission==='opted-out')
  function item(lane:Lane,p?:Profile,s?:Signal,c?:Call,conflict=false){
    const org=s?.org??p!.org
    const reasons:string[]=[]
    const suppressed=blocked.some(b=>norm(b.org)===norm(org)||(b.nip&&b.nip===(p?.nip??s?.nip))||
      (b.email&&b.email.toLowerCase()===p?.email?.toLowerCase()))
    if(suppressed)reasons.push('opt-out')
    if(p?.pilot)reasons.push('pilot profile')
    if(conflict)reasons.push('conflicting decision or identity')
    if(lane==='monitor')reasons.push('no current actionable event')
    if(s?.kind==='selected')reasons.push('confirm signed agreement')
    if(s&&(!s.at||s.at>today))reasons.push('verify event date')
    if(lane==='retry'&&!c)reasons.push('no matching open call')
    if(!p?.email||!p.contact||!p.roleVerified||!p.role||!p.roleSource)reasons.push('verify named contact, role and work email')
    if(lane!=='monitor'&&(p?.permission!=='granted'||!p.consentRef||!p.purposes.includes(lane)))reasons.push('no documented email permission for this purpose')
    if(c?.audience?.length&&!p?.audience.length)reasons.push('verify applicant type')
    const message=suppressed||conflict?null:draft(lane,s,c)
    const matchedTopics=c?.topics.filter(t=>(s?.topics?.length?s.topics:p?.topics||[]).includes(t))
    const key=digest(s?['event',s.applicationId||s.id,norm(org)]:['alert',p!.id,c!.id])
    const action=lane==='award'?(s?.kind==='selected'?'Confirm signing before planning the first report':'Offer a first-report checklist by email'):
      lane==='retry'?(c?'Recheck appeals, compare call criteria and reusable sections':'Monitor new rounds and appeals'):
      lane==='intent'?'Verify the plan and deadline. Offer a partner document checklist':
      lane==='alert'?'Check live eligibility and deadline. Offer an application plan':'Monitor for an explicit decision or plan'
    const record={key,lane,org,signal:s,call:c,client:p,
      matchedTopics,directory:contacts.filter(d=>s?.nip&&d.nip?s.nip===d.nip:norm(d.org)===norm(org)),action,
      status:reasons.length?'hold':'review',reasons,draft:message}
    return {...record,revision:digest(record)}
  }
  // An old rejection must not trigger a retry when a later revision supersedes it.
  const groups=new Map<string,Signal[]>()
  for(const s of signals){
    const k=s.applicationId||s.id
    if(!groups.has(k))groups.set(k,[])
    groups.get(k)!.push(s)
  }
  const queue=[]
  for(const group of groups.values()){
    const sorted=group.sort((a,b)=>(b.at||'').localeCompare(a.at||''))
    const s=sorted[0]
    const profiles=clients.filter(c=>matchesOrg(s,c)&&c.permission!=='opted-out')
    const p=profiles.length===1?profiles[0]:undefined
    const conflict=profiles.length>1||sorted.some(other=>norm(s.org)!==norm(other.org)||
      (s.kind!==other.kind&&(!other.at||other.at===s.at)))
    const stale=(s.kind==='signed'||s.kind==='selected'||s.kind==='intent')&&s.at&&!s.expires&&
      Date.parse(today)-Date.parse(s.at)>90*86400000
    const lane=conflict||stale||(s.expires&&s.expires<=today)?'monitor':laneOf(s)
    const topics=s.topics?.length?s.topics:p?.topics||[]
    const score=(c:Call)=>c.topics.filter(t=>topics.includes(t)).length
    const c=lane==='retry'?usable.filter(x=>matches(x,topics,p))
      .sort((a,b)=>score(b)-score(a))[0]:undefined
    queue.push(item(lane,p,s,c,conflict))
  }
  for(const p of clients.filter(c=>c.alerts&&c.permission!=='opted-out')){
    for(const c of usable){
      if(!matches(c,p.topics,p))continue
      if(queue.some(r=>r.client?.id===p.id&&r.call?.id===c.id))continue
      queue.push(item('alert',p,undefined,c))
    }
  }
  return queue
}
export type Lead = ReturnType<typeof buildQueue>[number]
