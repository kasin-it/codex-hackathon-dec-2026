import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { z } from 'zod'
import { inputSchema, type Contact, type Input } from './pipeline.ts'
import { scrapeDecisions, scrapeSigned } from './decisions.ts'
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
export async function collect(input:Input){
  const adapters={decisions:scrapeDecisions,signed:scrapeSigned,calls:scrapeCalls,intent:scrapeIntent}
  const failed:string[]=[],counts:Record<string,number>={}
  function failure(source:string,error:unknown){
    if (!failed.includes(source)) failed.push(source)
    console.error(source+': '+String(error).slice(0,600))
  }
  const data:Input={clients:input.clients,signals:[...input.signals],calls:[...input.calls]}
  for(const [name,fetchRows] of Object.entries(adapters)){
    try{
      const rows=await fetchRows((subfeed,error)=>failure(name+'.'+subfeed,error))
      const batch=inputSchema.parse(name==='calls'?{calls:rows}:{signals:rows})
      data.calls.push(...batch.calls)
      data.signals.push(...batch.signals)
      counts[name]=rows.length
    }catch(error){
      failure(name,error)
    }
  }
  return {data,failed,counts}
}
