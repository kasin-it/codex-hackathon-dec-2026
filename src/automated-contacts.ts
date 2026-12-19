import { z } from 'zod'
import { digest,profile,type Contact,type Profile } from './pipeline.ts'
import { findEmail } from './enrich.ts'
import { normalize } from './normalize.ts'
import { remaining, type Pilot } from './pilot.ts'
import { civitas,pcss,uwb } from './directory/project-staff.ts'
import { isNamedStaff,rankContacts } from './directory/rank.ts'

const receipt=z.object({requestId:z.string().min(1),status:z.string(),candidate:z.email().nullable()})

// Only individually verified public project-office entries qualify. Never send
// imported client records, registry mailboxes, recruiters or podcast speakers.
export function eligibleContacts(rows:Contact[],clients:Profile[]){
  const seen=new Set<string>()
  return rankContacts(rows).flatMap(row=>{
    if(row.email||!/^48[1-9]\d{8}$/.test(row.phone)||!isNamedStaff(row.contact)||row.contact.split(' ').length!==2||
      !/^(?:kierownik|koordynator(?:ka)?|specjalist(?:a|ka)) .*projekt/iu.test(row.role)||/rekrut|recruit|biuro|office/i.test(row.role))return []
    const source=[civitas,pcss,uwb].find(s=>s.url===row.url)
    if(!source||normalize(source.org)!==normalize(row.org)||row.nip&&(!('nip' in source)||row.nip!==source.nip))return []
    const domain=new URL(source.url).hostname.replace(/^www\./,'')
    const org=normalize(row.org), name=normalize(row.contact)
    const nip='nip' in source?source.nip:undefined
    const same=clients.filter(p=>normalize(p.org)===org||(p.nip&&p.nip===nip))
    if(same.some(p=>p.permission==='opted-out'||(p.nip&&nip&&p.nip!==nip)||(p.email&&p.contact&&normalize(p.contact)===name)))return []
    if(rows.some(c=>c.email&&normalize(c.contact)===name&&normalize(c.org)===org))return []
    const id=digest([domain,name])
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
  const allowance=remaining('bettercontact',history)
  const receipts=new Map(history.map(entry=>[entry.operation,entry]))
  let credits=0
  if(scheduled&&key&&allowance&&targets.some(t=>!receipts.has(digest(t.client.id)))){
    const account=await request('https://app.bettercontact.rocks/api/v2/account',{
      headers:{'X-API-Key':key},redirect:'error',signal:AbortSignal.timeout(8000)})
    const data=account.ok?await account.json():null
    if(!data?.success||!/^\d+(\.0+)?$/.test(String(data.credits_left)))stats.failed++
    else credits=Math.min(allowance,Number(data.credits_left))
  }
  let done=0
  notify(done,targets.length)
  for(const {client,row,domain} of targets){
    try{
      const cached=receipts.get(digest(client.id))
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
      if(result.status==='pending'){stats.pending++;continue}
      if(!result.candidate)continue
      const host=result.candidate.split('@')[1].toLowerCase()
      if(host!==domain&&!host.endsWith('.'+domain)){stats.failed++;continue}
      row.candidate=result.candidate
      row.provider='BetterContact'
      stats.found++
    }catch{stats.failed++}
    finally{notify(++done,targets.length)}
  }
  return stats
}
