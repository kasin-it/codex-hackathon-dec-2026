import test from 'node:test'
import assert from 'node:assert/strict'
import demo from '../fixtures/demo.json' with { type:'json' }
import { buildQueue, inputSchema, type Contact, type Signal } from '../src/pipeline.ts'
import { organizationRows } from '../src/dashboard/organizations.ts'
import { sdrBrief } from '../src/sdr-brief.ts'

const today='2026-12-19'
const org='Test sp. z o.o.'
const url='https://example.org/source'
const signal:Signal={org,id:'grant:1',kind:'signed',title:'Projekt',url,at:today,evidence:'Zestawienie, s. 10'}
const contact:Contact={org,contact:'Anna Testowa',role:'Kierownik projektów',url,phone:'123',email:'',
  provider:'BetterContact',candidate:'anna@example.org'}

function entries(raw:unknown,contacts:Contact[]=[]){
  const input=inputSchema.parse(raw)
  return organizationRows(buildQueue(input,contacts,today),input.clients)
}
function brief(group:ReturnType<typeof entries>,index=0,stale=false){
  const result=sdrBrief(group,group[index].row.key,today,stale)
  assert.ok(result.organization)
  return result
}

test('SDR handoff links one lead to evidence and keeps the four paths distinct',()=>{
  const group=entries(demo)
  const retry=brief(group)
  assert.equal(retry.scenario,'retry')
  assert.match(retry.summary,/odwołania/)
  assert.equal(retry.opportunity?.deadline,'2027-03-09')
  assert.ok(retry.summary.includes(demo.calls[0].url))
  assert.equal(retry.signal?.url,demo.signals[0].url)
  assert.equal(brief(group,1).scenario,'signed')
  assert.match(brief(group,1).question!,/raportu/)
  assert.match(brief(group,2).summary,/oferty partnerów do 2026-12-23/)
  assert.equal(brief(group,3).scenario,'alert')
  assert.deepEqual(brief(group,3).opportunity?.matchedTopics,['eurogrants'])
  assert.deepEqual(sdrBrief(group,'missing',today,false),{error:'Unknown lead. List the latest matches.'})
})

test('organization context includes related signals and labels provider candidates separately from public channels',()=>{
  const signals=[signal,...['job:loopster:2','podcast:3','zynt:4'].map(id=>({...signal,id,kind:'context'}))]
  const group=entries({signals},[contact])
  const report=brief(group)
  assert.equal(report.related.length,3)
  assert.equal(report.contacts.length,1)
  assert.equal(report.contacts[0].url,url)
  assert.equal(report.contacts[0].email,undefined)
  assert.equal(report.contacts[0].candidate?.email,contact.candidate)
  assert.match(report.contacts[0].candidate!.status,/Niezweryfikowany/)
  for(const [i,name] of ['signed','jobs','podcast','zynt'].entries()){
    const item=brief(group,i)
    assert.equal(item.scenario,name)
    assert.equal(item.status,'hold')
    assert.equal(item.sendAllowed,false)
    assert.ok(item.question)
  }
  assert.equal(brief(group,3).signal?.dateType,'detection')
})

test('stale, expired, disputed, pilot and archived evidence cannot produce a pitch',()=>{
  const fixtures=[
    brief(entries({signals:[signal]}),0,true),
    brief(entries({signals:[{...signal,kind:'intent',expires:today}]})),
    brief(entries({signals:[signal,{...signal,kind:'rejected'}]},[contact])),
    brief(entries({signals:[signal],clients:[{id:'secret',org,pilot:true}]})),
    brief(entries({signals:[{...signal,at:'2023-01-01'}]}))
  ]
  for(const item of fixtures){
    assert.equal(item.status,'hold')
    assert.equal(item.angle,undefined)
    assert.equal(item.question,undefined)
    assert.equal(item.sendAllowed,false)
  }
  assert.deepEqual(fixtures[2].contacts,[])
  assert.match(fixtures[3].summary,/pilotażowy/)
})

test('reserve, selected and rejection without a call do not overstate the outcome',()=>{
  const result=(kind:Signal['kind'])=>brief(entries({signals:[{...signal,kind}]}))
  assert.match(result('reserve').summary,/Lista rezerwowa/)
  assert.doesNotMatch(result('reserve').summary,/Odmowa/)
  assert.match(result('selected').summary,/potwierdza podpisu/)
  assert.doesNotMatch(result('selected').summary,/raport/)
  assert.match(result('rejected').summary,/Brak dopasowania/)
})

test('opt-outs and ambiguous organizations hide contacts, private fields stay private even on review',()=>{
  const client={org,id:'secret-id',contact:'Secret',email:'secret@example.org',role:'PM',roleVerified:true,
    roleSource:url,permission:'granted',purposes:['award'],consentRef:'secret-reference'}
  const review=brief(entries({signals:[signal],clients:[client]},[contact]))
  assert.equal(review.status,'review')
  assert.equal(review.sendAllowed,false)
  assert.doesNotMatch(JSON.stringify(review),/secret|Dzień dobry|consentRef|draft/i)
  const stopped=brief(entries({signals:[signal],clients:[{...client,permission:'opted-out'}]},[contact]))
  const ambiguous=brief(entries({signals:[signal,{...signal,id:'b',nip:'1234567890'},{...signal,id:'c',nip:'9876543210'}]},[contact]))
  for(const item of [stopped,ambiguous]){
    assert.equal(item.status,'hold')
    assert.deepEqual(item.contacts,[])
    assert.doesNotMatch(JSON.stringify(item),/secret|anna@example|Dzień dobry/i)
    assert.equal(item.angle,undefined)
    assert.equal(item.question,undefined)
  }
})
