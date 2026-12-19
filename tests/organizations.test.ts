import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildQueue, inputSchema, warsawDay, type Contact } from '../src/pipeline.ts'
import { organizationProfile, organizationRows } from '../src/dashboard/organizations.ts'
import { dashboardData } from '../src/dashboard/render.ts'
import { agentAction } from '../src/service.ts'
import { saveBatch } from '../src/storage.ts'

const day=warsawDay()
const nip='1234567890'
const org='Łódź Test'
const url='https://example.org'
const signal=(id:string,name=org,tax?:string)=>({
  id,org:name,nip:tax,kind:'intent',title:'Project '+id,url,evidence:'Source '+id,at:day
})
const contact:Contact={org,nip,contact:'Public',role:'Office',phone:'123',email:'office@example.org',url}
const client={org,nip,id:'private-id',contact:'Secret',email:'private@example.org',
  consentRef:'private-consent',topics:['education'],alerts:true}
const call={id:'internal-call',title:'Funding',url,evidence:'Call rules',deadline:'2099-01-02',topics:['education']}

test('the dashboard and agent share NIP groups, unambiguous aliases, and a safe evidence projection',()=>{
  const data=inputSchema.parse({clients:[client],calls:[call],signals:[
    signal('s1',org,nip),signal('s2','Former name',nip),signal('s3','ŁÓDŹ-TEST')
  ]})
  const rows=buildQueue(data,[contact],day)
  const dashboard=dashboardData({mode:'live',counts:{},created:new Date().toISOString(),day,failed:[],data,rows},false)
  const entries=organizationRows(rows,data.clients)
  const profile=organizationProfile(entries,'lodz test')
  assert.ok(profile.organization)
  assert.equal(profile.totalRecords,4)
  assert.equal(profile.totalProfiles,1)
  assert.deepEqual(profile.publicContactCandidates,[contact])
  assert.equal(profile.records.find(r=>r.call)?.call?.deadline,call.deadline)
  assert.ok(profile.records.some(r=>r.signal?.evidence==='Source s1'))
  assert.ok(dashboard.rows.every(r=>r.orgKey===profile.organization.orgKey&&r.nip===nip))
  for(const query of [profile.organization.orgKey,rows[0].key,'123-456-78-90','Former name']){
    assert.deepEqual(organizationProfile(entries,query),profile)
  }
  assert.doesNotMatch(JSON.stringify([profile,dashboard]),/private-|private@|Secret|Dzień dobry/)
  assert.doesNotMatch(JSON.stringify(profile),/internal-call|"permission"|"draft"/)
})

test('homonyms with different NIPs keep contacts separate and hold name-only evidence',()=>{
  const other='9876543210'
  const data=inputSchema.parse({signals:[signal('first',org,nip),signal('second',org,other),signal('unknown')]})
  const entries=organizationRows(buildQueue(data,[contact,{...contact,nip:other,contact:'Other'},{...contact,nip:undefined}],day),[])
  const options=organizationProfile(entries,org)
  assert.equal(options.totalOrganizations,3)
  assert.deepEqual(organizationProfile(entries,nip).publicContactCandidates,[contact])
  const unresolved=organizationProfile(entries,entries[2].orgKey)
  assert.equal(unresolved.organization?.ambiguous,true)
  assert.equal(unresolved.totalContacts,0)
  assert.equal(unresolved.records?.[0].status,'hold')
  assert.match(unresolved.records![0].action,/Verify the organization/)
  assert.equal(entries[2].row.draft,null)
})

test('records, deduplicated contacts and search choices support independent pages',()=>{
  const signals=Array.from({length:10},(_,i)=>signal(String(i),org,nip))
  const data=inputSchema.parse({signals:[...signals,...signals.map(s=>signal('other'+s.id,'Org '+s.id))]})
  const contacts=signals.map(s=>({...contact,contact:s.title}))
  const entries=organizationRows(buildQueue(data,contacts,day),[])
  const first=organizationProfile(entries,nip)
  const second=organizationProfile(entries,nip,2)
  assert.equal(first.nextPage,2)
  assert.equal(second.nextPage,null)
  assert.equal(first.records?.length,8)
  assert.equal(second.records?.length,2)
  assert.equal(new Set([...first.records!,...second.records!].map(r=>r.key)).size,10)
  assert.deepEqual(second.publicContactCandidates,contacts.slice(8))
  assert.equal(organizationProfile(entries,'org',2).organizations?.length,2)
  assert.equal(organizationProfile(entries,'unknown').totalOrganizations,0)
})

test('an opt-out applies across aliases even when only a directory entry identified the second company name',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'wf-org-'))
  const env=process.env
  process.env={...env,WATERFLOW_DIR:dir,WATERFLOW_STORAGE:'local',WATERFLOW_WORKSPACE:'demo',
    WATERFLOW_DEMO:'0',WATERFLOW_CLIENTS_JSON:JSON.stringify([{...client,permission:'opted-out'}])}
  delete process.env.VERCEL
  delete process.env.VERCEL_ENV
  t.after(()=>{process.env=env;rmSync(dir,{recursive:true,force:true})})
  const alias='Former name'
  const signals=[signal('first',org,nip),signal('second',alias)]
  await saveBatch({version:1,day,created:new Date().toISOString(),counts:{},signals,calls:[],
    contacts:[{...contact,org:alias}]})
  const result=await agentAction('organization',{query:alias}) as {organization:{suppressed:boolean},totalContacts:number}
  assert.equal(result.organization.suppressed,true)
  assert.equal(result.totalContacts,0)
  const {leads}=await agentAction('list',{query:alias}) as {leads:{key:string,revision:string,contactCandidates:number}[]}
  const {key,revision,contactCandidates}=leads[0]
  assert.equal(contactCandidates,0)
  const show=await agentAction('show',{key})
  const preview=await agentAction('draft',{key,revision})
  assert.match(JSON.stringify(preview),/Draft unavailable/)
  assert.doesNotMatch(JSON.stringify([show,result,preview]),/office@|private@|Dzień dobry/)
  await assert.rejects(agentAction('organization',{query:org,page:0}),/Invalid/)
  await assert.rejects(agentAction('organization',{query:' '}),/Invalid/)
})
