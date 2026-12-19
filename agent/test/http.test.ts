import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, scryptSync } from 'node:crypto'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SignJWT } from 'jose'
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { audience, issuer } from '../lib/auth.ts'

test('built HTTP channel authenticates session routes and isolates reviewers without a model turn', { timeout: 30000 },async t=>{
  const probe=createServer()
  probe.listen(0,'127.0.0.1')
  await once(probe,'listening')
  const address=probe.address()
  assert.ok(address&&typeof address!=='string')
  const {port}=address
  await new Promise<void>(resolve=>probe.close(()=>resolve()))
  const base='http://127.0.0.1:'+port+'/eve/v1'
  const secret=randomBytes(32).toString('hex')
  const dir=mkdtempSync(join(tmpdir(),'waterflow-app-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const salt=randomBytes(16).toString('hex'),password=randomBytes(24).toString('hex')
  const hash=salt+'.'+scryptSync(password,salt,32).toString('hex')
  const created=new Date().toISOString()
  mkdirSync(join(dir,'snapshots'))
  writeFileSync(join(dir,'snapshots/demo.json'),JSON.stringify({
    version:1,day:created.slice(0,10),created,counts:{intent:1},calls:[],
    signals:[{id:'one',org:'Dashboard fixture',title:'Grant project',kind:'intent',url:'https://example.org/',evidence:'sample'}]
  }))
  const server=spawn('./node_modules/.bin/eve',['start','--host','127.0.0.1','--port',String(port),'--no-schedules'],{
    env:{ PATH:process.env.PATH, HOME:process.env.HOME, WATERFLOW_WORKSPACE:'demo', WATERFLOW_JWT_SECRET:secret,
      WATERFLOW_DASHBOARD_HASH:hash,WATERFLOW_STORAGE:'local',WATERFLOW_DIR:dir },
    detached:true,
  })
  let log=''
  t.after(()=>{if(server.exitCode===null)process.kill(-server.pid!,'SIGTERM')})
  server.stdout.on('data',d=>log+=d)
  server.stderr.on('data',d=>log+=d)
  for(let i=0;i<100;i++){
    if(server.exitCode!==null)assert.fail(log)
    if((await fetch(base+'/health').catch(()=>undefined))?.ok)break
    await sleep(100)
  }
  assert.ok((await fetch(base+'/health')).ok,log)
  const headers=async (sub:string,workspace='demo')=>{
    const token=await new SignJWT({workspace,role:'reviewer'}).setProtectedHeader({alg:'HS256'})
      .setIssuer(issuer).setAudience(audience).setSubject(sub).setExpirationTime('1m').sign(new TextEncoder().encode(secret))
    return {authorization:'Bearer '+token,'content-type':'application/json'}
  }
  const create=(headers:Record<string,string>)=>fetch(base+'/session',{method:'POST',headers,body:'{}'})
  assert.equal((await create({})).status,401)
  const panel=new URL('/dashboard',base).href
  const page=await fetch(panel)
  assert.match(await page.text(),/Hasło do panelu/)
  assert.equal((await fetch(panel+'/version')).status,401)
  assert.equal((await fetch(panel+'/followups')).status,401)
  assert.equal((await fetch(panel+'/followups',{method:'POST'})).status,401)
  assert.equal((await fetch(panel+'/sales')).status,401)
  assert.equal((await fetch(panel+'/sales',{method:'POST'})).status,401)
  assert.equal((await fetch(panel+'/icp')).status,401)
  assert.equal((await fetch(panel+'/icp',{method:'POST'})).status,401)
  assert.equal((await fetch(panel+'/reviews')).status,401)
  assert.equal((await fetch(panel+'/reviews',{method:'POST'})).status,401)
  const login=(password:string,returnTo?:string)=>fetch(panel+'/login',{method:'POST',
    body:new URLSearchParams(returnTo?{password,returnTo}:{password}),redirect:'manual'})
  const deepLink='/dashboard/sygnaly?filtr=niedostal'
  const anonymous=await fetch(new URL(deepLink+'&klucz=invalid&other=private',panel))
  const form=await anonymous.text()
  assert.match(form,/name="returnTo" value="\/dashboard\/sygnaly\?filtr=niedostal"/)
  assert.doesNotMatch(form,/Dashboard fixture|invalid|private/)
  const failed=await login('wrong',deepLink)
  assert.equal(failed.status,401)
  assert.match(await failed.text(),/name="returnTo" value="\/dashboard\/sygnaly\?filtr=niedostal"/)
  assert.equal((await login(password,deepLink)).headers.get('location'),deepLink)
  assert.equal((await login(password,'//example.org/dashboard')).headers.get('location'),'/dashboard')
  assert.equal((await login(password,'/dashboard/version')).headers.get('location'),'/dashboard')
  const signedIn=await login(password)
  assert.equal(signedIn.status,303)
  assert.equal(signedIn.headers.get('location'),'/dashboard')
  const cookie=signedIn.headers.get('set-cookie')!.split(';')[0]
  const dashboard=await fetch(panel,{headers:{cookie}})
  assert.match(dashboard.headers.get('cache-control')!,/no-store/)
  const report=await dashboard.text()
  assert.match(report,/Dashboard fixture/)
  const [{key,revision}]=JSON.parse(report.match(/id="waterflow-data">([\s\S]*?)<\/script>/)![1]).rows
  for(const path of ['/sygnaly?filtr=pm','/leady?klucz='+key,'/crm?klucz='+key,'/szkice?klucz='+key,'/narzedzia','/przypomnienia','/analityka','/instrukcja']){
    const anon=await (await fetch(panel+path)).text()
    assert.ok(anon.includes('name="returnTo" value="/dashboard'+path+'"'),path)
    assert.doesNotMatch(anon,/Dashboard fixture/)
    const opened=await fetch(panel+path,{headers:{cookie}})
    assert.equal(opened.status,200)
    assert.match(opened.headers.get('cache-control')!,/no-store/)
    assert.match(await opened.text(),/Dashboard fixture/)
  }
  const contact='/dashboard/leady?klucz='+key
  assert.equal((await login(password,contact+'&filtr=BAD&next=evil')).headers.get('location'),contact)
  const postReview=(origin:string)=>fetch(panel+'/reviews',{method:'POST',
    headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify({key,revision,decision:'accepted',actor:'Ada',reason:'Confirmed project'})})
  assert.equal((await postReview('https://example.org')).status,403)
  const saved=await postReview(new URL(panel).origin)
  assert.equal(saved.status,200)
  const {review,event:audit}=await saved.json()
  assert.equal(review.decision,'accepted')
  assert.equal(audit.actor,'Ada')
  assert.equal(audit.reason,'Confirmed project')
  assert.match(audit.draftVersion,/^[a-f0-9]{20}$/)
  const history=await fetch(panel+'/reviews',{headers:{cookie,'X-Review-History':key}})
  assert.deepEqual(await history.json(),{events:[audit]})
  const list=await fetch(panel+'/reviews',{headers:{cookie}})
  assert.match(list.headers.get('cache-control')!,/no-store/)
  assert.deepEqual(await list.json(),{reviews:[review]})
  const sale=await fetch(panel+'/sales',{method:'POST',
    headers:{cookie,origin:new URL(panel).origin,'content-type':'application/json'},
    body:JSON.stringify({key,revision,stage:'contact',reason:null})})
  assert.equal(sale.status,200)
  const {event}=await sale.json()
  assert.equal(event.stage,'contact')
  assert.deepEqual(await (await fetch(panel+'/sales',{headers:{cookie}})).json(),{events:[event]})
  const settings={description:'Firmy prowadzące projekty B+R z partnerami',segments:['sme'],minGrants:2,
    weights:{event:30,fit:30,scale:10,timing:15,contact:15}}
  const saveIcp=(value:unknown)=>fetch(panel+'/icp',{method:'POST',
    headers:{cookie,origin:new URL(panel).origin,'content-type':'application/json'},body:JSON.stringify(value)})
  assert.deepEqual(await (await saveIcp(settings)).json(),{settings})
  assert.deepEqual(await (await fetch(panel+'/icp',{headers:{cookie}})).json(),{settings})
  const updated=await (await fetch(panel,{headers:{cookie}})).text()
  assert.deepEqual(JSON.parse(updated.match(/id="waterflow-data">([\s\S]*?)<\/script>/)![1]).icp,settings)
  assert.ok(!(await (await fetch(panel)).text()).includes(settings.description))
  assert.deepEqual(await (await saveIcp(null)).json(),{settings:null})
  assert.equal((await (await fetch(panel+'/version',{headers:{cookie}})).json()).created,created)
  assert.equal((await create({authorization:'Bearer '+cookie.split('=')[1]})).status,401)
  assert.equal((await create(await headers('alice','other'))).status,401)
  const alice=await headers('alice')
  const session=await create(alice)
  const response=await session.text()
  assert.ok(session.ok,response+' '+log)
  const sessionId=JSON.parse(response).sessionId
  assert.ok(sessionId)
  const stream=base+'/session/'+encodeURIComponent(sessionId)+'/stream?follow=false'
  assert.equal((await fetch(stream,{headers:alice})).status,200)
  assert.equal((await fetch(stream,{headers:await headers('bob')})).status,404)
})
