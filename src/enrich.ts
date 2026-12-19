import { z } from 'zod'
import { digest, type Profile } from './pipeline.ts'

const endpoint='https://app.bettercontact.rocks/api/v2/async'
const requestIdSchema=z.string().regex(/^[A-Za-z0-9_-]{1,160}$/)
const resultSchema=z.object({
  status:z.literal('terminated'),
  data:z.tuple([z.object({
    enriched:z.boolean(),
    custom_fields:z.array(z.object({name:z.string(),value:z.string()})),
    contact_email_address:z.email().nullish(),
    contact_email_address_status:z.string().nullish(),
  })]),
})

// Callers must acquire a pilot reservation or receive explicit manual confirmation. A status check never repeats the paid POST.
export async function findEmail(client:Profile, apiKey:string, request=fetch, requestId?:string,companyDomain?:string){
  const name=client.contact?.trim().split(/\s+/)
  if(!apiKey||!client.roleVerified||!client.roleSource||!client.role||client.email||
     client.permission==='opted-out'||!name||name.length!==2||/office|biuro|recruit/i.test(client.contact+' '+client.role))
    throw Error('Need API key, verified named role, two-part name and missing email')
  const ref=digest([client.id,client.org,name])
  const headers={'X-API-Key':apiKey,'Content-Type':'application/json'}
  const options={headers,redirect:'error' as const,signal:AbortSignal.timeout(30000)}
  const base={provider:'BetterContact',client:client.id,at:new Date().toISOString()}
  if(requestId===undefined){
    const res=await request(endpoint,{...options,method:'POST',
      body:JSON.stringify({data:[{first_name:name[0],last_name:name[1],company:client.org,...(companyDomain?{company_domain:companyDomain}:{}),custom_fields:{ref}}],
        enrich_email_address:true,enrich_phone_number:false})
    }).catch(()=>{throw Error('Unknown submission state — check BetterContact history before retrying')})
    if(res.status!==201)throw Error('BetterContact HTTP '+res.status+' — check request history before retrying')
    const accepted=z.object({success:z.literal(true),id:requestIdSchema}).safeParse(await res.json().catch(()=>null))
    if(!accepted.success)throw Error('Missing receipt — check BetterContact history before retrying')
    return {...base,status:'pending',requestId:accepted.data.id,candidate:null}
  }
  if(!requestIdSchema.safeParse(requestId).success)throw Error('Invalid request ID')
  const res=await request(endpoint+'/'+requestId,{...options,method:'GET'})
  if(res.status===202)return {...base,status:'pending',requestId,candidate:null}
  if(res.status!==200)throw Error('BetterContact HTTP '+res.status+' — recheck this request ID')
  const body=await res.json()
  // Live API also sends HTTP 200 while a batch is queued.
  if(['processing','not_started','in progress'].includes(body?.status))return {...base,status:'pending',requestId,candidate:null}
  const result=resultSchema.safeParse(body)
  if(!result.success)throw Error('Unexpected BetterContact result — check this request ID')
  const [row]=result.data.data
  if(!row.custom_fields.some(f=>f.name==='ref'&&f.value===ref))throw Error('Client and lookup do not match')
  const candidate=row.enriched&&row.contact_email_address_status==='deliverable'?row.contact_email_address??null:null
  return {...base,requestId,candidate,status:candidate?'verify employer domain and role':'no verified email'}
}
