import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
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
  const {port}=probe.address() as {port:number}
  await new Promise<void>(resolve=>probe.close(()=>resolve()))
  const base='http://127.0.0.1:'+port+'/eve/v1'
  const secret=randomBytes(32).toString('hex')
  const server=spawn('./node_modules/.bin/eve',['start','--host','127.0.0.1','--port',String(port),'--no-schedules'],{
    env:{ PATH:process.env.PATH, HOME:process.env.HOME, WATERFLOW_WORKSPACE:'demo', WATERFLOW_DEMO:'1', WATERFLOW_JWT_SECRET:secret },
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
