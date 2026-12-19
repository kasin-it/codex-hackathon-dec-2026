import { parse } from 'csv-parse/sync'
import { z } from 'zod'
import { parseJob, parseTranscript } from '../intent.ts'
import { inputSchema, warsawDay } from '../pipeline.ts'
import type { Signal } from '../types.ts'

const value = z.string().trim().min(1)
const url = z.url({ protocol: /^https?$/, hostname: z.regexes.domain }).refine(href => {
  const link = new URL(href)
  return !link.username && !link.password
})
const signal = z.object({
  type:z.enum(['job','transcript']), org:value, title:value, url,
  date:z.iso.date(), quote:value, expires:z.iso.date().optional(), topics:value.optional(),
  speaker:value.optional(), timestamp:value.optional()
})
const contact = z.object({
  org:value, name:value, email:z.email().optional(), status:value, date:z.iso.date()
})
const sources = {
  signals: z.enum(['zynt','loopster']),
  contacts: z.enum(['bettercontact','loopster'])
}

function rows(csv:string, mapping:unknown, schema:typeof signal):z.infer<typeof signal>[]
function rows(csv:string, mapping:unknown, schema:typeof contact):z.infer<typeof contact>[]
function rows(csv:string, mapping:unknown, schema:typeof signal|typeof contact) {
  const fields = Object.keys(schema.shape)
  const map = z.record(z.string(),value).parse(mapping)
  for(const key of Object.keys(map)) if(!fields.includes(key)) throw Error('Unknown mapping field '+key)
  const columns = fields.map(field=>map[field]??field)
  if(new Set(columns).size!==columns.length)throw Error('Each field needs its own CSV column')
  // Positional parsing avoids inferring fields from arbitrary third-party header names.
  const [header,...records]:string[][] = parse(csv,{bom:true,skip_empty_lines:true,trim:true,max_record_size:100_000})
  if(!header||!records.length)throw Error('Expected a header and at least one record')
  if(new Set(header).size!==header.length)throw Error('Duplicate CSV header')
  const indexes = columns.map(column=>header.indexOf(column))
  for(const [key,column] of Object.entries(map))if(!header.includes(column))throw Error('Missing mapped column: '+key)
  if(schema===contact&&!header.includes(map.email??'email'))throw Error('Missing column: email')
  return records.map((record,i)=>{
    const row = Object.fromEntries(fields.map((field,j)=>[field,record[indexes[j]]?.trim()||undefined]))
    const parsed = schema.safeParse(row)
    if(!parsed.success)throw Error('Record '+(i+1)+': invalid or missing '+parsed.error.issues.map(issue=>issue.path.join('.')).join(', '))
    if(parsed.data.date>warsawDay())throw Error('Record '+(i+1)+': future date')
    return parsed.data
  })
}

export function importSignals(csv:string, provider:string, mapping:unknown={}) {
  const origin=sources.signals.parse(provider)
  const signals=new Map<string,Signal>()
  for(const [i,row] of rows(csv,mapping,signal).entries()){
    const {org,title,url,date:at,expires,quote}=row
    if(expires && expires<at)throw Error('Record '+(i+1)+': expires before publication')
    const source={org,title,url,at,expires,topics:row.topics?.split('|').map(t=>t.trim().toLowerCase()).filter(Boolean)}
    if(row.type==='transcript'&&(!row.speaker||!row.timestamp||!/^(?:\d{1,2}:)?[0-5]\d:[0-5]\d$/.test(row.timestamp)))
      throw Error('Record '+(i+1)+': expected speaker and timestamp')
    const matches=row.type==='job'?parseJob({...source,text:quote}):
      parseTranscript({...source,speaker:row.speaker!,cues:[{timestamp:row.timestamp!,text:quote}]})
    for(const result of matches){
      if(result.kind!=='context' && result.kind!=='intent')throw Error('Unsupported grant status')
      result.evidence=origin+' · '+result.evidence
      const previous=signals.get(result.id)
      if(previous&&JSON.stringify(previous)!==JSON.stringify(result))
        throw Error('Record '+(i+1)+': conflicting evidence for one source location')
      signals.set(result.id,result)
    }
  }
  return {signals:inputSchema.parse({signals:[...signals.values()]}).signals}
}

type Candidate={provider:string,org:string,name:string,email:string,checkedOn:string}
export function importContacts(csv:string,provider:string,mapping:unknown={}){
  const origin=sources.contacts.parse(provider)
  const people=new Map<string,Candidate>()
  const addresses=new Map<string,string>()
  for(const [i,row] of rows(csv,mapping,contact).entries()){
    if(!['verified','deliverable','true'].includes(row.status.toLowerCase()))continue
    if(!row.email)throw Error('Record '+(i+1)+': verified contact missing an email')
    const email=row.email.toLowerCase()
    if(/^(?:biuro|kontakt|info|office|recruit\w*|hr|rekrutacja|jobs|careers|contact)@/i.test(email))continue
    const key=JSON.stringify([row.org.toLowerCase(),row.name.toLowerCase()])
    const previous=people.get(key)
    if((previous&&previous.email!==email)||(addresses.has(email)&&addresses.get(email)!==key))
      throw Error('Record '+(i+1)+': conflicting contact identity, review before importing')
    addresses.set(email,key)
    if(!previous||row.date>previous.checkedOn)
      people.set(key,{provider:origin,org:row.org,name:row.name,email,checkedOn:row.date})
  }
  return {candidates:[...people.values()]}
}
