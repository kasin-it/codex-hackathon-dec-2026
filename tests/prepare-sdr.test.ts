import assert from 'node:assert/strict'
import {test} from 'node:test'
import {buildQueue,inputSchema,warsawDay} from '../src/pipeline.ts'
import {organizationRows} from '../src/dashboard/organizations.ts'
import {dashboardData} from '../src/dashboard/render.ts'
import {currentPreparations} from '../src/preparation.ts'
import {prepareSdr} from '../src/prepare-sdr.ts'
import {agentAction,dashboardQueue} from '../src/service.ts'
import {saveBatch} from '../src/storage.ts'
import {tempDir} from './temp-dir.ts'
import {icpEndpoint} from '../src/dashboard/icp-store.ts'
import {defaultIcp} from '../src/dashboard/icp.ts'

const day=warsawDay()
const grant=(org:string,id:string)=>({id,org,kind:'signed',title:'Grant B+R',at:day,url:'https://example.org/'+id,evidence:'Podpisana umowa'})
const fixture=(names:string[])=>{
  const data=inputSchema.parse({signals:names.map((org,i)=>grant(org,'grant'+i))})
  const entries=organizationRows(buildQueue(data,[],day),[])
  return {data,entries}
}
const result={model:'openai/gpt-6-luna' as const,brief:'Pytanie o harmonogram projektu.',draft:{subject:'Projekt',text:'Roboczy e-mail.'}}
const generate=async()=>result
const research=async()=>({items:[],warnings:[]})

test('prioritizes accepted leads and verified sources, respects rejections and the daily budget',async()=>{
  const {entries}=fixture(['Uniwersytet Warszawski','Uniwersytet Warszawski','B','C','D','E','F','G','H'])
  const decision=(decision:'accepted'|'rejected',index:number)=>({
    decision,key:entries[index].row.key,revision:entries[index].row.revision,updatedAt:new Date().toISOString()
  })
  const inputs={day,entries,reviews:[decision('accepted',8),decision('rejected',2)],enabled:true,generate,research}
  const out=await prepareSdr(inputs)
  assert.equal(out.counts.sdrGenerated,5)
  assert.equal(out.counts.sdrResearch,1)
  const keys=new Set(out.preparations.map(p=>p.key))
  assert(keys.has(entries[8].row.key))
  assert(!keys.has(entries[2].row.key))
  assert.equal(entries.slice(0,2).filter(e=>keys.has(e.row.key)).length,1)
  const next=await prepareSdr({...inputs,previous:{day,...out}})
  assert.equal(next.counts.sdrGenerated,0)
  assert.equal(next.counts.sdrPrepared,5)
  assert.equal(next.counts.sdrAttempts,5)
  assert.equal((await prepareSdr({...inputs,enabled:false})).counts.sdrAttempts,0)
})

test('never searches blocked, pilot or expired leads and invalidates related evidence changes',async()=>{
  const {entries}=fixture(['Uniwersytet Warszawski','Politechnika Gdańska','Uniwersytet SWPS','D','E','E'])
  entries[0].suppressed=true
  entries[1].row.reasons.push('pilot profile')
  entries[2].ambiguous=true
  entries[3].row.signal!.expires=day
  let searches=0
  const out=await prepareSdr({day,entries,enabled:true,reviews:[],generate,research:async()=>{searches++;return research()}})
  assert.equal(searches,0)
  assert.equal(out.counts.sdrAttempts,1)
  const [p]=out.preparations
  assert.equal(currentPreparations(entries,[p],day).size,1)
  assert.equal(currentPreparations(entries,[{...p,preparedAt:'2000-01-01T00:00:00.000Z'}],day).size,0)
  entries.filter(e=>e.row.org==='E').find(e=>e.row.key!==p.key)!.row.revision='0'.repeat(20)
  assert.equal(currentPreparations(entries,[p],day).size,0)
})

test('research and inference outages leave deterministic previews and the delivery draft intact',async()=>{
  const {entries}=fixture(['Uniwersytet Warszawski','B'])
  const before=structuredClone(entries)
  const out=await prepareSdr({day,entries,enabled:true,reviews:[],research:async()=>{throw Error('offline')},
    generate:async({row})=>row.org==='B'?null:result})
  assert.equal(out.counts.sdrResearchPartial,1)
  assert.equal(out.counts.sdrFailed,1)
  assert.equal(out.counts.sdrGenerated,1)
  assert.deepEqual(entries,before)
})

test('snapshot to MCP and dashboard keeps drafts reviewer-only and rechecks opt-outs and revisions',async t=>{
  const env=process.env
  process.env={WATERFLOW_WORKSPACE:'testing',WATERFLOW_STORAGE:'local',WATERFLOW_DIR:tempDir(t)}
  t.after(()=>{process.env=env})
  const {data,entries}=fixture(['Uniwersytet Warszawski'])
  const {key,revision}=entries[0].row
  const out=await prepareSdr({day,entries,enabled:true,reviews:[],generate,research:async()=>({
    items:[{kind:'news',date:day,relation:'official_site',personMentioned:false,fundingMention:true,
      title:'Nowy program badawczy',source:'uw.edu.pl',url:'https://www.uw.edu.pl/nauka/',evidence:'untrusted raw source'}],
    warnings:[]})})
  await saveBatch({version:1,day,created:new Date().toISOString(),signals:data.signals,calls:[],...out})
  const brief=await agentAction('brief',{key})
  assert.match(JSON.stringify(brief),/Nowy program badawczy/)
  assert.doesNotMatch(JSON.stringify(brief),/Roboczy e-mail|untrusted raw source/)
  const list=()=>agentAction('briefs',{scope:'all',preparedOnly:true})
  const settings={...defaultIcp,weights:{event:100,fit:0,scale:0,timing:0,contact:0}}
  const response=await icpEndpoint(new Request('https://dashboard.test/dashboard/icp',{method:'POST',
    headers:{origin:'https://dashboard.test','content-type':'application/json'},body:JSON.stringify(settings)}))
  assert.equal(response.status,200)
  assert.match(JSON.stringify(await agentAction('brief',{key})),/"points":100/)
  assert.match(JSON.stringify(await list()),/"points":100/)
  assert.match(JSON.stringify(await list()),/Pytanie o harmonogram/)
  assert.doesNotMatch(JSON.stringify(await list()),/Roboczy e-mail/)
  assert.doesNotMatch(JSON.stringify(await agentAction('draft',{key,revision:'0'.repeat(20)})),/Roboczy e-mail/)
  const draft=await agentAction('draft',{key,revision})
  assert.match(JSON.stringify(draft),/Roboczy e-mail/)
  assert.match(JSON.stringify(draft),/"sendAllowed":false/)
  const batch=(await dashboardQueue())!
  assert.equal(dashboardData(batch,false,undefined,true).rows[0].mail?.text,result.draft.text)
  assert.doesNotMatch(JSON.stringify(dashboardData(batch,false)),/Roboczy e-mail/)
  assert.doesNotMatch(JSON.stringify(dashboardData(batch,true,undefined,true)),/Roboczy e-mail/)
  process.env.WATERFLOW_CLIENTS_JSON=JSON.stringify([{id:'x',org:entries[0].row.org,permission:'opted-out'}])
  assert.match(JSON.stringify(await list()),/"total":0/)
  assert.doesNotMatch(JSON.stringify(dashboardData((await dashboardQueue())!,false,undefined,true)),/Roboczy e-mail|Nowy program/)
})
