import {z} from 'zod'
import type {organizationRows} from './dashboard/organizations.ts'
import {digest, warsawDay} from './pipeline.ts'

const key=z.string().regex(/^[0-9a-f]{20}$/)
const source=z.object({
  title:z.string().min(1).max(400),source:z.string().min(1).max(180),
  kind:z.enum(['news','podcast','video','webinar','job','zynt']),
  date:z.iso.date(),url:z.url({protocol:/^https$/}).max(2048).refine(value=>{
    const url=new URL(value)
    return !url.username&&!url.password
  })
})
export const preparationSchema=z.object({
  key,revision:key,basis:key,preparedAt:z.iso.datetime(),
  model:z.literal('openai/gpt-6-luna'),brief:z.string().min(1).max(1400),
  draft:z.object({subject:z.string().min(1).max(250),text:z.string().min(1).max(4000)}),
  sources:z.array(source).max(6)
})
export type Preparation=z.infer<typeof preparationSchema>
export type Entries=ReturnType<typeof organizationRows>

// A changed sibling (e.g. another grant or new job) invalidates the angle too.
export function evidenceKey(group:Entries){
  return digest([group[0].orgKey,group.map(e=>e.row.revision).sort()])
}
export function eligibleGroup(group:Entries){
  return !group.some(e=>e.ambiguous||e.suppressed||e.client?.pilot||
    e.row.reasons.some(r=>['opt-out','pilot profile','conflicting decision or identity'].includes(r)))
}
export function currentPreparations(entries:Entries,stored:Preparation[]|undefined,today:string){
  const valid=new Map<string,Preparation>()
  if(!stored?.length)return valid
  const byKey=new Map(stored.map(p=>[p.key,p]))
  for(const group of Map.groupBy(entries,e=>e.orgKey).values()){
    if(!eligibleGroup(group))continue
    for(const {row} of group){
      const p=byKey.get(row.key)
      if(!p||p.revision!==row.revision||p.basis!==evidenceKey(group))continue
      if(row.signal?.expires&&row.signal.expires<=today||row.call&&
        (row.call.deadline<=today||row.call.opens&&row.call.opens>today))continue
      const age=Date.parse(today)-Date.parse(warsawDay(new Date(p.preparedAt)))
      if(age>=0&&age<7*86400000)valid.set(row.key,p)
    }
  }
  return valid
}

// Only the explicit preview path receives the message body.
export function briefPreparation(p?:Preparation){
  if(!p)return
  const {model,brief,sources,preparedAt}=p
  return {model,brief,sources,preparedAt}
}
