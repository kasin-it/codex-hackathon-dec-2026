import { remaining } from './pilot.ts'
import type { Update } from './activity.ts'
import type { Pilot } from './pilot.ts'
import { automateJobs } from './automated-jobs.ts'
import { automateContacts } from './automated-contacts.ts'
import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { z } from 'zod'
import { inputSchema, type Contact, type Input } from './pipeline.ts'
import { scrapeDecisions, scrapeSigned } from './decisions.ts'
import { scrapePodcasts } from './podcasts.ts'
import { scrapeJobBoards } from './job-boards.ts'
import { enrichContacts } from './lead-contacts.ts'
import { scrapeCalls } from './calls.ts'
import { parseJob, parseTranscript, scrapeIntent } from './intent.ts'

const article=z.object({ expires:z.iso.date().optional(), org:z.string(), title:z.string(), url:z.url(), at:z.iso.date().optional(), topics:z.array(z.string()).optional() })
const settings=inputSchema.extend({
  transcripts:z.array(article.extend({ speaker:z.string(), cues:z.array(z.object({timestamp:z.string(),text:z.string()})) })).default([]),
  jobs:z.array(article.extend({text:z.string()})).default([])
})
export function loadInput(path:string):Input {
  const {transcripts,jobs,signals,calls,clients}=settings.parse(JSON.parse(readFileSync(path,'utf8')))
  if(new Set(clients.map(p=>p.id)).size!==clients.length)throw Error('Duplicate client ID')
  return inputSchema.parse({clients,calls,signals:[...signals,...transcripts.flatMap(parseTranscript),...jobs.flatMap(parseJob)]})
}

export function directory():Contact[]{
  const rows:Record<string,string>[]=parse(readFileSync(new URL('../docs/waterflow-contacts.csv',import.meta.url)),{bom:true,columns:true})
  return rows.map(r=>({org:r.organization,nip:r.role.match(/NIP (\d{10})/)?.[1],contact:r.contact,role:r.role,email:r.work_email,
    phone:r.phone_digits_with_country_code,url:r.directory_url}))
}
export async function collect(input:Input,archiveAudio=false,options:{update?:Update,pilot?:Pilot,scheduled?:boolean}={}){
  const {update,pilot}=options
  const scheduled=!!pilot&&!!options.scheduled
  const adapters={decisions:scrapeDecisions,signed:scrapeSigned,calls:scrapeCalls,intent:scrapeIntent}
  const failed:string[]=[],counts:Record<string,number>={}
  function failure(source:string,error:unknown){
    if (!failed.includes(source)) failed.push(source)
    console.error(source+': '+String(error).slice(0,600))
  }
  const data:Input={clients:input.clients,signals:[...input.signals],calls:[...input.calls]}
  // Market context and contact directories should not block an official decision scan.
  const warnings:string[]=[]
  const warn=(key:string)=>{if(!warnings.includes(key))warnings.push(key)}
  async function optional(name:'jobs'|'podcasts',read:typeof scrapeJobBoards){
    update?.(name,'running')
    try{
      const signals=inputSchema.parse({signals:await read(feed=>warn(name+'.'+feed))}).signals
      counts[name]=signals.length
      return signals
    }catch{warn(name);return []}
    finally{
      const detail=name==='podcasts'?'Teksty wydawców: '+(counts.podcastPublished??0)+' · transkrypcje audio: '+(counts.podcastTranscribed??0)+' · w kolejce: '+(counts.podcastPending??0):undefined
      update?.(name,warnings.some(w=>w===name||w.startsWith(name+'.'))?'warning':'complete',counts[name],detail)
    }
  }
  const jobs=optional('jobs',scrapeJobBoards)
  const podcasts=optional('podcasts',fail=>scrapePodcasts(fail,archiveAudio,{scheduled,counts,
    reserveMinutes:pilot?(id,minutes)=>pilot.reserve('podcasts',id,minutes):undefined}))
  for(const name of Object.keys(adapters) as (keyof typeof adapters)[]){
    const fetchRows=adapters[name]
    update?.(name,'running')
    try{
      const rows=await fetchRows((subfeed,error)=>failure(name+'.'+subfeed,error))
      const batch=inputSchema.parse(name==='calls'?{calls:rows}:{signals:rows})
      data.calls.push(...batch.calls)
      data.signals.push(...batch.signals)
      counts[name]=rows.length
    }catch(error){
      failure(name,error)
    }
    update?.(name,failed.some(f=>f===name||f.startsWith(name+'.'))?'failed':'complete',counts[name])
  }
  data.signals.push(...await jobs,...await podcasts)
  if(pilot){
    update?.('loopster','running')
    try{
      const result=await automateJobs(data.signals,pilot,scheduled&&!failed.length)
      data.signals.push(...result.signals)
      counts.loopster=result.signals.length
      counts.loopsterAvailable=result.available
      counts.loopsterLeft=result.left
      if(result.warning)warn('loopster')
      update?.('loopster',result.warning?'warning':'complete',counts.loopster,'Limit pilotażu · pozostało '+result.left+' z 25 pobrań')
    }catch{warn('loopster');update?.('loopster','warning')}
  }else update?.('loopster','disabled',undefined,'Uruchamiany w chmurze')
  update?.('contacts','running')
  const contacts=await enrichContacts([...data.signals,...data.clients],feed=>warn('contacts.'+feed))
    .catch(()=>{warn('contacts');return []})
  counts.contacts=contacts.length
  const contactFailures=warnings.filter(w=>w.startsWith('contacts.'))
  update?.('contacts',warnings.some(w=>w.startsWith('contacts'))?'warning':'complete',contacts.length,contactFailures.map(s=>s.slice(9)).join(', ')||undefined)
  if(pilot){
    try{
      update?.('bettercontact','running')
      const result=await automateContacts(contacts,data.clients,pilot,scheduled&&!failed.length,
        (done,total)=>update?.('bettercontact','running',done,'Sprawdzanie adresów służbowych',total))
      counts.bettercontact=result.found
      counts.bettercontactEligible=result.eligible
      counts.bettercontactPending=result.pending
      if(result.failed)warn('bettercontact')
      update?.('bettercontact',result.failed?'warning':'complete',result.found,
        'Adresy do weryfikacji · oczekujące: '+result.pending+' · pominięte: '+result.skipped+' · błędy: '+result.failed,result.eligible)
    }catch{warn('bettercontact');update?.('bettercontact','warning')}
  }else update?.('bettercontact','disabled',undefined,'Uruchamiany w chmurze')
  if(pilot){
    try{
      const [email,audio]=await Promise.all([pilot.history('bettercontact'),pilot.history('podcasts')])
      counts.bettercontactLeft=remaining('bettercontact',email)
      counts.podcastLeft=remaining('podcasts',audio)
    }catch{warn('pilot')}
  }
  return {data,failed,counts,contacts,warnings}
}
