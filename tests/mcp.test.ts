import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { z } from 'zod'
import { warsawDay } from '../src/pipeline.ts'

const path=fileURLToPath(new URL('../src/mcp/server.ts',import.meta.url))
const secret='never-output-this'
async function connect(t:TestContext,args:string[],env:Record<string,string>={}){
  const transport=new StdioClientTransport({command:process.execPath,args:[path,...args],cwd:tmpdir(),stderr:'pipe',env})
  let stderr=''
  transport.stderr?.on('data',data=>{stderr+=data})
  const client=new Client({name:'waterflow-tests',version:'1.0.0'})
  t.after(async()=>{await client.close(); assert.ok(!stderr.includes(secret))})
  await client.connect(transport)
  assert.equal(client.getServerVersion()?.name,'waterflow')
  async function call(name:string,params:Record<string,unknown>={},expectError=false){
    const result=await client.callTool({name,arguments:params})
    assert.ok(!JSON.stringify(result).includes(secret))
    assert.equal(!!result.isError,expectError,JSON.stringify(result))
    return z.record(z.string(),z.unknown()).parse(result.structuredContent??{})
  }
  return {client,call}
}

test('stdio handshake, scoped read-only tools, organization drilldown and input limits',async t=>{
  const {client,call}=await connect(t,['--demo'],{WATERFLOW_CLIENTS_JSON:secret})
  const {tools}=await client.listTools()
  assert.deepEqual(tools.map(t=>t.name).sort(),['analyze_inquiry','lead_evidence','list_grants','list_inquiries','list_leads','list_organizations','list_sdr_briefs','organization_profile','pipeline_status','research_company','sdr_brief'])
  assert.ok(tools.every(tool=>tool.annotations?.readOnlyHint&&!tool.annotations.destructiveHint))
  assert.deepEqual(tools.filter(t=>t.annotations?.openWorldHint).map(t=>t.name).sort(),['analyze_inquiry','research_company'])
  const status=await call('pipeline_status')
  assert.equal(status.mode,'demo')
  assert.equal(status.leads,4)
  assert.equal(z.object({held:z.number()}).parse(status.blockers).held,4)
  assert.equal(status.attemptedLeads,0)
  assert.equal(status.stale,false)
  assert.equal(status.reviewsAvailable,false)
  assert.equal(status.decisions,null)
  await call('list_organizations',{decision:'pending'},true)
  const first=await call('list_organizations',{pageSize:1})
  assert.equal(first.nextPage,2)
  const second=await call('list_organizations',{pageSize:1,page:2})
  assert.notDeepEqual(first.organizations,second.organizations)
  const table=await call('list_organizations',{preset:'retry',query:'swps',contact:'without'})
  const [org]=z.array(z.object({orgKey:z.string(),latest:z.object({key:z.string()})})).length(1).parse(table.organizations)
  const calls=await call('list_grants',{query:'erasmus'})
  const [grant]=z.array(z.object({grantKey:z.string(),matchedOrganizations:z.number()})).length(1).parse(calls.grants)
  const linked=await call('list_organizations',{grantKey:grant.grantKey})
  assert.equal(linked.totalOrganizations,grant.matchedOrganizations)
  assert.ok(JSON.stringify(linked.organizations).includes(org.orgKey))
  assert.equal((await call('list_organizations',{grantKey:grant.grantKey,preset:'award'})).totalOrganizations,0)
  await call('list_organizations',{grantKey:'bad'},true)
  const profile=await call('organization_profile',{query:org.orgKey})
  assert.equal(profile.totalRecords,1)
  const lead=await call('lead_evidence',{key:org.latest.key})
  assert.equal(lead.lane,'retry')
  const sdr=await call('sdr_brief',{key:org.latest.key})
  assert.equal(sdr.scenario,'retry')
  assert.equal(sdr.sendAllowed,false)
  assert.match(String(sdr.summary),/SWPS/)
  assert.equal(sdr.draft,undefined)
  const daily=await call('list_sdr_briefs',{lane:'retry'})
  assert.equal(daily.total,1)
  assert.match(JSON.stringify(daily.briefs),/SWPS/)
  await call('list_sdr_briefs',{since:'not-a-date'},true)
  await call('sdr_brief',{key:org.latest.key,send:true},true)
  await call('sdr_brief',{key:'a'.repeat(20)},true)
  assert.match(JSON.stringify(lead.signal),/odrzucony/u)
  assert.equal((await call('list_leads',{query:'retry'})).total,1)
  await call('list_organizations',{pageSize:26},true)
  await call('pipeline_status',{url:'https://example.org'},true)
  await call('lead_evidence',{key:'bad'},true)
})

const inquiry={from:secret+'@swps.pl',subject:'Wniosek',text:'Jak złożyć wniosek? '+secret}
test('company research and user-provided inquiries keep senders and message text private',async t=>{
  const {call}=await connect(t,['--demo'])
  const result=await call('research_company',{query:'swps.pl'})
  assert.equal(result.status,'research')
  assert.deepEqual(result.media,{items:[],warnings:[]})
  assert.equal(result.sendAllowed,false)
  await call('research_company',{query:'person@example.org'},true)
  const analysis=await call('analyze_inquiry',inquiry)
  assert.equal(analysis.intent,'application')
  assert.equal(analysis.status,'review')
  assert.equal(analysis.sendAllowed,false)
  assert.equal(analysis.draft,undefined)
  await call('analyze_inquiry',{...inquiry,preview:true},true)
  assert.deepEqual(await call('list_inquiries'),{available:false,items:[]})
  await call('list_inquiries',{id:'bad'},true)
  await call('list_inquiries',{page:0},true)
})

test('draft preview is opt-in and bound to the latest revision',async t=>{
  const {call}=await connect(t,['--demo','--reviewer'])
  const result=await call('list_leads',{query:'award'})
  const [args]=z.array(z.object({key:z.string(),revision:z.string()})).parse(result.leads)
  assert.equal((await call('preview_draft',args)).previewOnly,true)
  await call('preview_draft',{...args,revision:'0'.repeat(20)},true)
  const reply=await call('analyze_inquiry',inquiry)
  assert.equal(reply.previewOnly,true)
  assert.equal(reply.sendAllowed,false)
  assert.ok(reply.draft)
  const hold=await call('analyze_inquiry',{...inquiry,text:'Proszę usunąć mnie z listy.'})
  assert.equal(hold.status,'hold')
  assert.equal(hold.draft,undefined)
})

test('live local reads reflect snapshot changes, filter by source and mask private records and diagnostics',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'waterflow-mcp-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const folder=join(dir,'snapshots')
  mkdirSync(folder)
  const env={WATERFLOW_DIR:dir,WATERFLOW_STORAGE:'local',WATERFLOW_WORKSPACE:'testing',
    WATERFLOW_CLIENTS_JSON:JSON.stringify([{id:secret,email:secret+'@example.org',org:'Łódź',permission:'opted-out'}])}
  const {call}=await connect(t,['--env'],env)
  assert.equal((await call('pipeline_status')).snapshot,false)
  const now=new Date().toISOString()
  const signals=['job:loopster:1','podcast:2'].map((id,i)=>({
    id,org:i?'Warszawa':'Łódź',at:warsawDay(),title:'Nowe projekty',kind:'context',url:'https://example.org',evidence:'Rozmowa'
  }))
  const contacts=signals.map(({org},i)=>({org,contact:i?'Kontakt':secret,role:'PM',email:'',phone:'',candidate:'pm@example.org',provider:'BetterContact',url:'https://example.org'}))
  const file=join(folder,'testing.json')
  writeFileSync(file,JSON.stringify({version:1,day:warsawDay(),created:now,counts:{jobs:1},signals,contacts,calls:[],warnings:[secret]}))
  writeFileSync(join(folder,'testing.activity.json'),JSON.stringify({state:'complete',started:now,updated:now,stages:[{id:'jobs',state:'complete',count:1,updated:now,detail:secret}]}))
  const status=await call('pipeline_status')
  assert.equal(status.organizations,2)
  assert.equal(status.warningCount,1)
  assert.ok(status.activity)
  assert.equal((await call('list_organizations',{query:'lodz',preset:'loopster',contact:'without'})).totalOrganizations,1)
  assert.equal((await call('list_organizations',{preset:'podcasts',contact:'candidate'})).totalOrganizations,1)
  assert.equal((await call('list_organizations',{preset:'bettercontact'})).totalOrganizations,1)
  assert.equal((await call('organization_profile',{query:'Łódź'})).totalContacts,0)
  const jobs=await call('list_leads',{query:'jobs'})
  const [job]=z.array(z.object({key:z.string()})).parse(jobs.leads)
  assert.deepEqual((await call('lead_evidence',job)).publicContactCandidates,[])
  assert.deepEqual((await call('sdr_brief',job)).contacts,[])
  assert.equal((await call('list_sdr_briefs',{})).total,0)
  assert.equal((await call('list_sdr_briefs',{scope:'all'})).total,2)
  const grants=[{id:'a',deadline:warsawDay()},{id:'b',opens:'2099-01-01',deadline:'2099-02-01'}]
    .map(g=>({...g,title:'Program Łódź',url:'https://example.org',evidence:'Terms',topics:['education']}))
  writeFileSync(file,JSON.stringify({version:1,day:warsawDay(),created:now,counts:{},signals,calls:grants}))
  assert.equal((await call('list_grants')).totalGrants,0)
  assert.equal((await call('list_grants',{window:'upcoming',query:'lodz'})).totalGrants,1)
  const all=await call('list_grants',{window:'all',pageSize:1})
  assert.equal(all.totalGrants,2)
  assert.equal(all.nextPage,2)
  assert.match(JSON.stringify(all.grants),/due_today/)
  writeFileSync(file,secret)
  await call('pipeline_status',{},true)
  await call('list_leads',{},true)
})

test('dashboard decisions apply to the current signal revision and a missing store never implies pending',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'waterflow-reviews-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const folder=join(dir,'snapshots')
  mkdirSync(folder)
  const {call}=await connect(t,['--env'],{WATERFLOW_DIR:dir,WATERFLOW_STORAGE:'local',WATERFLOW_WORKSPACE:'testing'})
  const now=new Date().toISOString()
  const signals=['job:loopster:1','podcast:2','job:3'].map((id,i)=>({
    id,org:i===2?'Kraków':'Łódź',at:warsawDay(),title:id,kind:'context',url:'https://example.org',evidence:'Event '+i
  }))
  writeFileSync(join(folder,'testing.json'),JSON.stringify({version:1,day:warsawDay(),created:now,counts:{},signals,calls:[]}))
  assert.deepEqual((await call('pipeline_status')).decisions,{accepted:0,rejected:0,pending:3})
  const get=async(query:string)=>z.array(z.object({key:z.string(),revision:z.string()})).length(1)
    .parse((await call('list_leads',{query})).leads)[0]
  const posting=await get('loopster'),podcast=await get('podcasts'),other=await get('Kraków')
  const path=join(folder,'testing.reviews.json')
  writeFileSync(path,JSON.stringify([
    {...posting,decision:'accepted',updatedAt:now},{...podcast,decision:'rejected',updatedAt:now},
    {...other,decision:'accepted',updatedAt:now,revision:'0'.repeat(20)},
    {key:'0'.repeat(20),revision:'0'.repeat(20),decision:'accepted',updatedAt:now}
  ]))
  assert.deepEqual((await call('pipeline_status')).decisions,{accepted:1,rejected:1,pending:1})
  const accepted=await call('list_organizations',{decision:'accepted'})
  assert.equal(accepted.reviewsAvailable,true)
  assert.partialDeepStrictEqual(accepted.organizations,[{matching:1,latest:{key:posting.key,decision:'accepted'}}])
  assert.equal((await call('list_organizations',{decision:'accepted',preset:'podcasts'})).totalOrganizations,0)
  assert.equal((await call('list_organizations',{decision:'rejected',preset:'podcasts'})).totalOrganizations,1)
  assert.partialDeepStrictEqual((await call('list_organizations',{decision:'pending'})).organizations,
    [{latest:{key:other.key,decision:'pending'}}])
  const profile=await call('organization_profile',{query:'Łódź'})
  assert.equal(profile.reviewsAvailable,true)
  const records=z.array(z.object({key:z.string(),decision:z.string()})).parse(profile.records)
  assert.deepEqual(Object.fromEntries(records.map(r=>[r.key,r.decision])),{[posting.key]:'accepted',[podcast.key]:'rejected'})
  writeFileSync(path,secret)
  assert.equal((await call('pipeline_status')).reviewsAvailable,false)
  assert.equal((await call('organization_profile',{query:posting.key})).reviewsAvailable,false)
  assert.equal((await call('list_organizations')).totalOrganizations,2)
  assert.equal((await call('list_organizations',{decision:'pending'},true)).reviewsAvailable,false)
})

test('no implicit workspace or unsafe mode',()=>{
  for(const args of [[],['--env'],['--demo','--scan']]){
    const result=spawnSync(process.execPath,[path,...args],{encoding:'utf8',cwd:tmpdir(),env:{DATABASE_URL:secret}})
    assert.equal(result.status,1)
    assert.equal(result.stdout,'')
    assert.ok(!result.stderr.includes(secret))
  }
})
