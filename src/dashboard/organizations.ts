import { digest, type Contact, type Lead, type Profile } from '../pipeline.ts'
import { normalize } from '../normalize.ts'

// Matching retains Polish diacritics. Only the search box tolerates their omission.
const searchText=(value:string)=>normalize(value).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
const taxId=(value?:string)=>{
  const digits=value?.replace(/[\s-]/g,'')
  return digits&&/^\d{10}$/.test(digits)?digits:undefined
}

export function organizationRows(rows:Lead[], clients:Profile[]){
  const byName=new Map<string,Set<string>>()
  function remember({org,nip}: {org:string,nip?:string}){
    const name=normalize(org), id=taxId(nip)
    if(!name||!id)return
    if(!byName.has(name))byName.set(name,new Set())
    byName.get(name)!.add(id)
  }
  for(const client of clients)if(client.permission!=='opted-out')remember(client)
  for(const row of rows){
    if(row.signal)remember(row.signal)
    for(const entry of row.directory)remember(entry)
  }

  // A homonym without a primary NIP stays separate from every known company,
  // even when a name-only profile or directory match was attached upstream.
  const entries=rows.map(row=>{
    const name=normalize(row.org), ids=byName.get(name)
    const explicit=taxId(row.signal?row.signal.nip:row.client?.nip)
    const ambiguous=!explicit&&(!name||(ids?.size??0)>1)
    const nip=explicit??(ids?.size===1?[...ids][0]:undefined)
    const orgKey=digest(nip?['nip',nip]:ambiguous?['unresolved',row.key]:['name',name])
    return {row,orgKey,nip,ambiguous}
  })
  const blocked=new Set(entries.filter(e=>e.row.reasons.includes('opt-out')).map(e=>e.orgKey))
  const optedOut=new Set(clients.filter(c=>c.permission==='opted-out'&&c.nip).map(c=>c.nip))
  return entries.map(({row,orgKey,nip,ambiguous})=>{
    const suppressed=blocked.has(orgKey)||!!nip&&optedOut.has(nip)
    const matches=(source:Contact|Profile)=>{
      if(ambiguous||suppressed)return false
      if(source.nip)return taxId(source.nip)===nip&&!!nip
      const name=normalize(source.org)
      return name===normalize(row.org)&&(byName.get(name)?.size??0)<=1
    }
    const contacts=row.directory.filter(matches)
    const client=row.client&&matches(row.client)?row.client:undefined
    // All read paths, including single-lead inspection and draft previews,
    // must apply the same organization-level exclusions.
    const conflict=ambiguous||!!row.client&&!client
    const reason=suppressed?'opt-out':conflict?'conflicting decision or identity':undefined
    const safe:Lead={...row,client,directory:contacts}
    if(reason){
      safe.status='hold'
      safe.draft=null
      safe.action=suppressed?'Do not contact':'Verify the organization identity'
      if(!safe.reasons.includes(reason))safe.reasons=[...row.reasons,reason]
    }
    return {row:safe,orgKey,nip,ambiguous,contacts,client,suppressed}
  })
}

type OrganizationRow=ReturnType<typeof organizationRows>[number]
const perPage=8
const namesOf=({row,client}:OrganizationRow)=>client?[client.org,row.org]:[row.org]

export function organizationProfile(entries:OrganizationRow[],query:string,page=1){
  const needle=searchText(query), digits=taxId(query)
  const groups=Map.groupBy(entries,entry=>entry.orgKey)
  const exact=entries.find(e=>e.orgKey===query||e.row.key===query)
  const matches=new Set<string>()
  if(exact)matches.add(exact.orgKey)
  else if(digits){
    for(const e of entries)if(e.nip===digits)matches.add(e.orgKey)
  }else if(needle){
    for(const e of entries)if(namesOf(e).some(n=>searchText(n)===needle))matches.add(e.orgKey)
    if(!matches.size)for(const e of entries)if(namesOf(e).some(n=>searchText(n).includes(needle)))matches.add(e.orgKey)
  }
  const offset=(page-1)*perPage
  const next=(count:number)=>offset+perPage<count?page+1:null
  if(matches.size!==1){
    const options=[...matches].map(key=>{
      const group=groups.get(key)!
      const {row,orgKey,nip,ambiguous}=group[0]
      return {orgKey,org:row.org,nip,ambiguous,records:group.length}
    }).sort((a,b)=>a.org.localeCompare(b.org,'pl')||a.orgKey.localeCompare(b.orgKey))
    return {totalOrganizations:options.length,organizations:options.slice(offset,offset+perPage),page,nextPage:next(options.length)}
  }

  const group=groups.get([...matches][0])!
  const date=({row}:OrganizationRow)=>row.signal?.at??row.call?.opens??''
  group.sort((a,b)=>date(b).localeCompare(date(a))||a.row.key.localeCompare(b.row.key))
  const {orgKey,nip,ambiguous,suppressed}=group[0]
  const names=[...new Set(group.flatMap(namesOf))]
  const contacts=new Map<string,Contact>()
  const profiles=new Map<string,Profile>()
  for(const entry of group){
    for(const c of entry.contacts){
      const key=JSON.stringify([c.contact,c.role,c.email,c.phone,c.url])
      if(!contacts.has(key)||c.candidate)contacts.set(key,c)
    }
    if(entry.client)profiles.set(entry.client.id,entry.client)
  }
  const slice=<T>(values:T[])=>values.slice(offset,offset+perPage)
  const records=slice(group).map(({row})=>{
    const {key,org,lane,signal,call,matchedTopics,status,reasons,action}=row
    return {key,org,lane,status,reasons,action,matchedTopics,
      signal:signal&&{kind:signal.kind,title:signal.title,at:signal.at,expires:signal.expires,
        applicationId:signal.applicationId,topics:signal.topics,url:signal.url,evidence:signal.evidence},
      call:call&&{title:call.title,opens:call.opens,deadline:call.deadline,audience:call.audience,
        regions:call.regions,topics:call.topics,url:call.url,evidence:call.evidence}}
  })
  return {
    organization:{orgKey,org:names[0],aliases:names.slice(1),nip,ambiguous,suppressed},
    totalRecords:group.length,totalContacts:contacts.size,totalProfiles:profiles.size,
    records,publicContactCandidates:slice([...contacts.values()]),
    profiles:slice([...profiles.values()]).map(({org,region,topics,audience,pilot,alerts})=>
      ({org,region,topics,audience,pilot,alerts})),
    page,nextPage:next(Math.max(group.length,contacts.size,profiles.size))
  }
}
