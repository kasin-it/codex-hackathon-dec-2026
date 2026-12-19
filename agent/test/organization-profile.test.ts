import test from 'node:test'
import assert from 'node:assert/strict'
import profile from '../agent/tools/organization_profile.ts'

test('organization profiles require team access and read the demo without network calls',async t=>{
  process.env.WATERFLOW_WORKSPACE='demo'
  process.env.WATERFLOW_DEMO='1'
  const request=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected request')})
  const execute=async(workspace:string)=>profile.execute({query:'SWPS'},
    {session:{auth:{current:{authenticator:'waterflow',attributes:{role:'analyst',workspace}}}}} as never)
  await assert.rejects(execute('other'),/authorized/)
  const result=await execute('demo') as {mode:string,organization:{org:string},records:{signal:{kind:string}}[]}
  assert.equal(result.mode,'demo')
  assert.equal(result.organization.org,'UNIWERSYTET SWPS')
  assert.equal(result.records[0].signal.kind,'rejected')
  assert.equal(request.mock.callCount(),0)
})
