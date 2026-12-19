import { z } from 'zod'
import type { Profile } from './pipeline.ts'

// A provider response is a candidate only. It never writes to the CRM or sets consent.
export async function findEmail(client:Profile, apiKey:string, request=fetch){
  const name=client.contact?.trim().split(/\s+/)
  if(!apiKey||!client.roleVerified||!client.roleSource||!client.role||client.email||
     client.permission==='opted-out'||!name||name.length!==2||/office|biuro|recruit/i.test(client.contact+' '+client.role))
    throw Error('Need API key, verified named role, two-part name and missing email')
  const res=await request('https://api.bettercontact.rocks/v2/enrich',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
    headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
    body:JSON.stringify({first_name:name[0],last_name:name[1],company:client.org,enrich:['email']})
  })
  if(!res.ok||res.status===202)throw Error('BetterContact HTTP '+res.status+' — check request history before retrying')
  const result=z.object({email:z.email().nullish(),verified:z.boolean().optional()}).parse(await res.json())
  return {provider:'BetterContact',client:client.id,candidate:result.verified?result.email??null:null,at:new Date().toISOString(),status:'verify employer domain and role'}
}
