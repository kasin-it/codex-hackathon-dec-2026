import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tempDir } from './temp-dir.ts'
import { join } from 'node:path'

// Run real CLI processes in a private workspace with no credentials. Isolate only
// the remote adapters, and make any accidental network fetch fail immediately.
const preload='data:text/javascript,'+encodeURIComponent(`
  import {registerHooks} from 'node:module'
  globalThis.fetch=async()=>{throw Error('Network disabled for CLI tests')}
  registerHooks({
    resolve(name, context, next){
      if(!['./decisions.ts','./calls.ts','./intent.ts','./job-boards.ts','./lead-contacts.ts','./podcasts.ts'].includes(name))return next(name,context)
      const impl="export async function scrapeDecisions(){return []} "+
        "export const scrapePodcasts=scrapeDecisions, scrapeJobBoards=scrapeDecisions, enrichContacts=scrapeDecisions, scrapeSigned=scrapeDecisions, scrapeIntent=scrapeDecisions, parseJob=()=>[], parseTranscript=()=>[]; "+
        "export async function scrapeCalls(){if(process.env.FAIL_CALLS)throw Error('simulated outage');return []}"
      return {url:'data:text/javascript,'+encodeURIComponent(impl),shortCircuit:true}
    }
  })
`)

const call={id:'round',title:'Grant',url:'https://example.org/calls',evidence:'sheet 2026',deadline:'2099-12-01',topics:['rd']}
const client={id:'test',org:'Test client',alerts:true,topics:['rd'],email:'test@example.org',
  contact:'Test Contact',roleVerified:true,role:'Grants',roleSource:'https://example.org/staff',
  permission:'granted',purposes:['alert'],consentRef:'fixture'}

function workspace(t:TestContext){
  const dir=tempDir(t)
  const input=(calls=[call])=>writeFileSync(join(dir,'input.json'),JSON.stringify({calls,clients:[client]}))
  const run=(args:string[],fail=false,offline=false)=>{
    const result=spawnSync(process.execPath,['--import',preload,'src/cli.ts',...args],{
      encoding:'utf8',timeout:15000,
      env:{WATERFLOW_DIR:dir,...(offline?{FAIL_CALLS:'yes'}:{})}
    })
    assert.equal(result.status,fail?1:0,result.stderr||String(result.error))
    return fail?result.stderr:JSON.parse(result.stdout)
  }
  input()
  return {dir,run,input}
}

test('live snapshots remember client and call matches across gaps and changed source rows',t=>{
  const {run,input}=workspace(t)
  assert.equal(run(['scan']).changes,1)
  const [first]=run(['list','--changes','alert'])
  assert.equal(first.org,client.org)
  assert.equal(first.status,'review')
  const revision=run(['show',first.key]).revision
  assert.equal(run(['scan']).changes,0)
  assert.deepEqual(run(['list','--changes']),[])
  assert.equal(run(['list']).length,1)
  input([])
  assert.equal(run(['scan']).changes,0)
  input([{...call,evidence:'new sheet, same opportunity'}])
  assert.equal(run(['scan']).changes,0)
  assert.notEqual(run(['show',first.key]).revision,revision)
  input([{...call,deadline:'2099-12-15'}])
  assert.equal(run(['scan']).changes,1)
  assert.equal(run(['list','test','--changes'])[0].key,first.key)
  assert.deepEqual(run(['list','--changes','retry']),[])
  assert.match(run(['send',first.key,'--approve',revision],true),/Review the exact draft/)
})

test('partial and interrupted scans keep the last complete queue but invalidate its approval',t=>{
  const {run,dir,input}=workspace(t)
  const {snapshot}=run(['scan'])
  const original=readFileSync(snapshot,'utf8')
  const [row]=JSON.parse(original).rows
  const send=['send',row.key,'--approve',row.revision]
  assert.match(run(['scan'],true,true),/simulated outage/)
  assert.equal(readFileSync(snapshot,'utf8'),original)
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'partial.json'),'utf8')).failed,['calls'])
  assert.match(run(send,true),/complete live scan/)
  assert.equal(run(['scan']).changes,0)
  assert.equal(existsSync(join(dir,'partial.json')),false)
  writeFileSync(join(dir,'input.json'),'{')
  run(['scan'],true)
  input()
  assert.match(run(send,true),/complete live scan/)
  assert.equal(existsSync(join(dir,'delivery')),false)
})

test('CLI hands off a reviewed live revision once, then shows the accepted receipt on restart',t=>{
  const {run,dir}=workspace(t)
  run(['scan'])
  const [entry]=run(['list'])
  const {key,revision}=run(['show',entry.key])
  const transport='data:text/javascript,'+encodeURIComponent(`
    globalThis.fetch=async (url,options)=>{
      const {to}=JSON.parse(options.body)
      if(url!=='https://api.resend.com/emails'||to.length!==1||to[0]!=='test@example.org')
        throw Error('Unexpected request')
      return Response.json({id:'simulated'})
    }`)
  const send=()=>spawnSync(process.execPath,['--import',transport,'src/cli.ts','send',key,'--approve',revision],{
    encoding:'utf8',timeout:15000,env:{WATERFLOW_DIR:dir,RESEND_API_KEY:'fake',RESEND_FROM:'sender@example.org'}
  })
  const first=send()
  assert.equal(first.status,0,first.stderr)
  assert.equal(JSON.parse(first.stdout).accepted,'simulated')
  assert.equal(run(['show',key]).delivery,'accepted')
  assert.match(send().stderr,/Already attempted/)
})

test('offline imports and demo replays cannot authorize sending',t=>{
  const {run,dir}=workspace(t)
  const batch=run(['import'])
  const [row]=JSON.parse(readFileSync(batch.snapshot,'utf8')).rows
  assert.equal(run(['demo']).mode,'demo')
  const summary=run(['blockers','--demo'])
  assert.equal(summary.held,4)
  assert.equal(summary.groups.find((g:{id:string})=>g.id==='contact').count,4)
  assert.equal(run(['blockers']).review,1)
  assert.equal(run(['list'])[0].key,row.key)
  assert.match(run(['send',row.key,'--approve',row.revision],true),/complete live scan/)
  assert.equal(existsSync(join(dir,'delivery')),false)
})
