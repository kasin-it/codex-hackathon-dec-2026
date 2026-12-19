import test from 'node:test'
import assert from 'node:assert/strict'
import { checkProviders } from '../src/providers.ts'

test('provider checks use isolated credentials and disclose only status and credits',async()=>{
  const results=await checkProviders({ZYNT_API_KEY:'one',BETTERCONTACT_API_KEY:'two',LOOPSTER_API_KEY:'three'},async(url,init)=>{
    assert.equal(init?.method,'GET')
    assert.equal(init?.redirect,'error')
    const headers=new Headers(init?.headers)
    const host=new URL(String(url)).hostname
    assert.equal(headers.get('X-API-Key'),host==='app.bettercontact.rocks'?'two':null)
    assert.equal(headers.get('authorization'),host==='app.getzynt.com'?'Bearer one':host==='app.loopster.ai'?'Bearer three':null)
    return Response.json({email:'private',credits_left:'500'},{status:host==='app.getzynt.com'?401:200})
  })
  assert.deepEqual(results,[{provider:'Zynt',status:401},{provider:'BetterContact',status:200,credits:500},{provider:'Loopster',status:200}])
  assert.ok((await checkProviders({},async()=>{throw Error('unexpected network call')})).every(r=>r.status==='unconfigured'))
})
