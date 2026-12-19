import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQueue, inputSchema, type Contact, type Signal } from '../src/pipeline.ts'
import { organizationRows } from '../src/dashboard/organizations.ts'
import { scoreLeads } from '../src/dashboard/scoring.ts'

const day='2026-12-19',org='Test',url='https://example.org'
const signal:Signal={org,id:'grant:1',kind:'signed',title:'Projekt',url,at:day,evidence:'Zestawienie'}
const client={org,id:'test',audience:['sme'],roleVerified:true,role:'Koordynator',
  roleSource:url,email:'private@example.org',contact:'Anna Testowa'}
const contact:Contact={org,url,contact:'Biuro',role:'Biuro',email:'',phone:'',candidate:'candidate@example.org'}

function score(raw:unknown,contacts:Contact[]=[]){
  const input=inputSchema.parse(raw)
  const entries=organizationRows(buildQueue(input,contacts,day),input.clients)
  return scoreLeads(entries,day).get(entries[0].row.key)!
}

test('score explains all points without exposing the private contact or changing outreach permission',()=>{
  const signals=['a','b','c'].map(id=>({...signal,id,topics:['rd']}))
  const input=inputSchema.parse({clients:[client],signals})
  const entries=organizationRows(buildQueue(input,[],day),input.clients)
  const scores=scoreLeads(entries,day)
  assert.equal(scores.size,3)
  for(const {row} of entries){
    const {points,reasons}=scores.get(row.key)!
    assert.equal(points,100)
    assert.equal(reasons.reduce((sum,s)=>sum+parseInt(s),0),points)
    assert.match(reasons.join(' '),/sprawdź, czy projekty trwają równolegle/)
    assert.doesNotMatch(reasons.join(' '),/private|Anna/)
    assert.equal(row.status,'hold')
  }
})

test('priorities distinguish selection, signing, recency and upcoming deadlines',()=>{
  const signals=[signal]
  assert.equal(score({signals}).points,50)
  assert.equal(score({signals:[{...signal,kind:'selected'}]}).points,30)
  assert.equal(score({signals:[{...signal,at:'2026-11-18'}]}).points,43)
  assert.equal(score({signals:[{...signal,kind:'intent',at:'2026-10-01',expires:'2026-12-20'}]}).points,45)
  assert.equal(score({signals,clients:[{...client,audience:['grant-adviser']}]}).points,90)
})

test('a candidate address and a call targeting SMEs do not establish contact or company size',()=>{
  const signals=[{...signal,kind:'rejected',topics:['rd']}]
  const calls=[{id:'call',title:'Nabór',url,evidence:'Nabór',deadline:'2026-12-25',topics:['rd'],audience:['sme']}]
  assert.equal(score({signals}).points,0)
  assert.equal(score({signals,calls},[contact]).points,50)
  assert.equal(score({signals,calls},[{...contact,phone:'123'}]).points,55)
})

test('monitoring, pilot, conflicting, undated and suppressed entries have no priority',()=>{
  const signals=[signal]
  for(const input of [
    {signals:[{...signal,kind:'context'}]},
    {signals:[{...signal,at:undefined}]},
    {signals:[{...signal,at:'2026-12-20'}]},
    {signals:[signal,{...signal,kind:'rejected'}]},
    {signals,clients:[{...client,pilot:true}]},
    {signals,clients:[{...client,permission:'opted-out'}]}
  ]){
    const result=score(input)
    assert.equal(result.points,0)
    assert.equal(result.reasons.length,1)
  }
})
