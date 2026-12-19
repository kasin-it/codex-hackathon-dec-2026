import { z } from 'zod'
import { digest,profile,type Contact,type Profile } from './pipeline.ts'
import { findEmail } from './enrich.ts'
import type { Pilot } from './pilot.ts'
import { remaining } from './pilot.ts'

const receipt=z.object({requestId:z.string().min(1),status:z.string(),candidate:z.email().nullable()})
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

// Only individually verified public project-office entries qualify. Never send
// imported client records, registry mailboxes, recruiters or podcast speakers.
export function eligibleContacts(rows:Contact[],clients:Profile[]){
  const seen=new Set<string>()
  return rows.flatMap(row=>{
    if(row.email||!row.phone||!/^https:\/\//.test(row.url)||!/^\p{Lu}[\p{L}-]+ \p{Lu}[\p{L}-]+$/u.test(row.contact)||
      !/projekt/iu.test(row.role)||/rekrut|recruit|biuro|office/i.test(row.role))return []
    const domain=new URL(row.url).hostname.replace(/^www\./,'')
    if(!['civitas.edu.pl','pcss.pl','uwb.edu.pl'].includes(domain))return []
    const same=clients.filter(p=>normalize(p.org)===normalize(row.org)||(p.nip&&p.nip===row.nip))
    if(same.some(p=>p.permission==='opted-out'||(p.email&&p.contact&&normalize(p.contact)===normalize(row.contact))))return []
    const id=digest([domain,normalize(row.contact)])
    if(seen.has(id))return []
    seen.add(id)
    const client=profile.parse({id,contact:row.contact,org:row.org,role:row.role,roleVerified:true,roleSource:row.url})
    return [{client,row,domain}]
  })
}

export async function automateContacts(rows:Contact[],clients:Profile[],pilot:Pilot,scheduled:boolean,
  notify:(done:number,total:number)=>void,key=process.env.BETTERCONTACT_API_KEY,request=fetch){
  const targets=eligibleContacts(rows,clients)
  const stats={eligible:targets.length,pending:0,found:0,failed:0,skipped:0}
  const history=await pilot.history('bettercontact')
  let credits=0
  if(scheduled&&key&&remaining('bettercontact',history)&&targets.some(t=>!history.some(h=>h.operation===digest(t.client.id)))){
    const account=await request('https://app.bettercontact.rocks/api/v2/account',{
      headers:{'X-API-Key':key},redirect:'error',signal:AbortSignal.timeout(8000)})
    const data=account.ok?await account.json():null
    if(!data?.success||!/^\d+(\.0+)?$/.test(String(data.credits_left)))stats.failed++
    else credits=Math.min(remaining('bettercontact',history),Number(data.credits_left))
  }
  let done=0
  notify(done,targets.length)
  for(const {client,row,domain} of targets){
    try{
      const cached=history.find(h=>h.operation===digest(client.id))
      let result=cached?receipt.parse(cached.result):undefined
      if(!result){
        if(!key||!credits||!await pilot.reserve('bettercontact',client.id,1)){stats.skipped++;continue}
        credits--
        result=await findEmail(client,key,request,undefined,domain)
        await pilot.save('bettercontact',client.id,result)
      }
      if(result.status==='pending'&&key){
        const check=await findEmail(client,key,request,result.requestId)
        if(check.status!=='pending'){
          await pilot.save('bettercontact',client.id,check)
          result=check
        }
      }
      if(result.status==='pending')stats.pending++
      else if(result.candidate){
        const host=result.candidate.split('@')[1].toLowerCase()
        if(host===domain||host.endsWith('.'+domain)){
          row.candidate=result.candidate
          row.provider='BetterContact'
          stats.found++
        }else stats.failed++
      }
    }catch{stats.failed++}
    finally{notify(++done,targets.length)}
  }
  return stats
}
