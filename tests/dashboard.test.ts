import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildQueue, inputSchema } from '../src/pipeline.ts'
import { writeDashboard } from '../src/dashboard/index.ts'
import { loadInput } from '../src/sources.ts'

const pilot=loadInput('fixtures/civitas.json').clients[0]
const {calls}=loadInput('fixtures/demo.json')
const day='2026-12-19'
test('Civitas matches Erasmus only and the pilot cannot send even with complete contact fields',()=>{
  const clients=[{...pilot,contact:'Test Person',role:'Office',roleSource:'https://example.org',
    roleVerified:true,email:'test@example.org',permission:'granted' as const,purposes:['alert' as const],consentRef:'test'}]
  const regional={...calls[0],id:'regional',regions:['łódzkie']}
  const rows=buildQueue({clients,signals:[],calls:[...calls,regional]},[],day)
  assert.equal(rows.length,1)
  assert.equal(rows[0].lane,'alert')
  assert.equal(rows[0].call?.id,'erasmus-ka220-hed-2027-1')
  assert.equal(rows[0].status,'hold')
  assert.deepEqual(rows[0].reasons,['pilot profile'])
  assert.match(rows[0].draft!.text,/Czy przesłać/)
})

test('dashboard keeps evidence inert and excludes contact, consent, client IDs and drafts',t=>{
  const root=mkdtempSync(join(tmpdir(),'wf-html-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const title='</script><script>window.injected=true</script>$&'
  const data=inputSchema.parse({clients:[{...pilot,id:'private-id',contact:'Secret Person',
    email:'secret@example.org',consentRef:'secret-ref'}],calls:[{...calls[0],title}]})
  const rows=buildQueue(data,[],day)
  const file=writeDashboard(root,{mode:'live',created:new Date().toISOString(),day,failed:[],counts:{},data,rows},true)
  const html=readFileSync(file,'utf8')
  assert.equal(statSync(file).mode&0o777,0o600)
  assert.doesNotMatch(html,/Secret Person|secret@example|secret-ref|private-id|Dzień dobry|<script>window.injected/)
  const payload=JSON.parse(html.match(/id="waterflow-data">([\s\S]*?)<\/script>/)![1])
  assert.equal(payload.rows[0].call.title,title)
  assert.equal(payload.rows[0].clientId,payload.clients[0].id)
  assert.equal(payload.stale,true)
})

test('dashboard publishes only the visible fields of each scan stage',async()=>{
  const {dashboardActivity}=await import('../src/dashboard/render.ts')
  const now=new Date().toISOString()
  const stage={id:'loopster',label:'Loopster',state:'running' as const,count:0,updated:now,credential:'never-public'}
  const activity=dashboardActivity({state:'running',started:now,updated:now,stages:[stage]})
  assert.equal(activity?.stages[0].count,0)
  assert.doesNotMatch(JSON.stringify(activity),/never-public/)
  assert.equal(dashboardActivity(undefined),undefined)
})
