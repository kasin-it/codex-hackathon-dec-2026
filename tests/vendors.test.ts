import {test} from 'node:test'
import assert from 'node:assert/strict'
import {vendorConfig,vendorCounts} from '../src/dashboard/vendors.ts'

test('dashboard exposes provider configuration flags, never credentials, recipients or approval contents',()=>{
  const flags=vendorConfig('live',{
    WATERFLOW_STORAGE:'cloud',DATABASE_URL:'secret',ZYNT_API_KEY:'secret',BLOB_READ_WRITE_TOKEN:'secret',
    WATERFLOW_APPROVED_SEND:'secret',RESEND_WEBHOOK_SECRET:'secret',RESEND_INBOUND_API_KEY:'secret',
    WATERFLOW_INBOUND_TO:'secret',RESEND_FROM:'secret@example.test',RESEND_API_KEY:'secret'
  })
  assert.equal(flags?.neon,true)
  assert.equal(flags?.zynt,true)
  assert.equal(flags?.loopster,false)
  assert.equal(flags?.inbound,true)
  assert.equal(flags?.scheduledSend,true)
  assert.doesNotMatch(JSON.stringify(flags),/secret/)
  assert.equal(vendorConfig('demo'),undefined)
  assert.equal(vendorConfig('offline'),undefined)
})

test('source breakdown separates manual and vendor imports from the same public host and distinguishes zero from absent',()=>{
  const signal={kind:'context' as const,id:'x',org:'demo',title:'x',evidence:'x',url:'https://grantera.pl/kariera/'}
  const call={id:'x',title:'x',url:'https://example.org/',topics:[],evidence:'Krajowe.xlsx | 1',deadline:'2026-12-19'}
  const result=vendorCounts({mode:'live',day:'2026-12-19',counts:{jobs:1,zynt:1,calls:1},
    data:{signals:[signal,signal,signal],calls:[call,call],clients:[]}})
  assert.equal(result?.manual,1)
  assert.equal(result?.grantera,1)
  assert.equal(result?.system4,0)
  assert.equal(result?.['signed.fers'],undefined)
  assert.equal(result?.manualCalls,1)
  assert.equal(result?.national,1)
  assert.equal(result?.open,0)
})
