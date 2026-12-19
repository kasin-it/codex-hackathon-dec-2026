import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQueue, inputSchema, type Contact, type Signal } from '../src/pipeline.ts'
import { organizationRows } from '../src/dashboard/organizations.ts'
import { scoreLeads, scoreFromInputs, scoringInputs } from '../src/dashboard/scoring.ts'
import { defaultIcp, icpSchema, type Icp } from '../src/dashboard/icp.ts'

const day='2026-12-19',org='Test',url='https://example.org'
const signal:Signal={org,id:'grant:1',kind:'signed',title:'Projekt',url,at:day,evidence:'Zestawienie'}
const client={org,id:'test',audience:['sme'],roleVerified:true,role:'Koordynator',
  roleSource:url,email:'private@example.org',contact:'Anna Testowa'}
const contact:Contact={org,url,contact:'Biuro',role:'Biuro',email:'',phone:'',candidate:'candidate@example.org'}

function score(raw:unknown,contacts:Contact[]=[],settings:Icp=defaultIcp){
  const input=inputSchema.parse(raw)
  const entries=organizationRows(buildQueue(input,contacts,day),input.clients)
  return scoreLeads(entries,day,settings).get(entries[0].row.key)!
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

test('ICP validation requires known unique segments, a usable description, bounded threshold and exactly 100 points',()=>{
  assert.deepEqual(icpSchema.parse(defaultIcp),defaultIcp)
  for(const patch of [
    {description:'  '},{description:'a'.repeat(501)},{description:'bad\0value'},{description:'\ud800'},
    {segments:[]},{segments:['sme','sme']},{segments:['unexpected']},
    {minGrants:0},{minGrants:1.5},{minGrants:51},{extra:true},
    {weights:{...defaultIcp.weights,event:34}},{weights:{...defaultIcp.weights,extra:0}},
    {weights:{...defaultIcp.weights,event:34.5,fit:25.5}},{weights:{...defaultIcp.weights,event:61,fit:-1}}
  ])assert.equal(icpSchema.safeParse({...defaultIcp,...patch}).success,false)
})

test('custom ICP targets only selected segments and scales the threshold independently',()=>{
  const signals=[signal,{...signal,id:'b'}]
  const university={signals,clients:[{id:'u',org,audience:['university']}]}
  const settings:Icp={...defaultIcp,minGrants:2,segments:['university']}
  assert.equal(score(university).points,50)
  assert.equal(score(university,[],settings).points,85)
  assert.equal(score({signals:[signal],clients:[client]},[],settings).points,65)
  assert.equal(score({signals:[signal],clients:[client]},[],{...settings,segments:['sme']}).points,90)
  assert.equal(score({signals:[{...signal,topics:['rd']}]},[],{...settings,segments:['rd']}).points,75)
})

test('safe inputs survive a report round trip and recompute the same weighted score as the original data',()=>{
  const data=inputSchema.parse({clients:[client],signals:[{...signal,topics:['rd','private-topic'],at:'2026-11-18'}]})
  const entries=organizationRows(buildQueue(data,[],day),data.clients)
  const key=entries[0].row.key
  const projected=JSON.stringify(scoringInputs(entries,day).get(key))
  assert.doesNotMatch(projected,/private|Anna|Koordynator|example.org/)
  const settings={...defaultIcp,minGrants:1,weights:{event:20,fit:37,scale:20,timing:20,contact:3}}
  const result=scoreFromInputs(JSON.parse(projected),settings)
  assert.deepEqual(result,scoreLeads(entries,day,settings).get(key))
  assert.equal(result.points,20+37+20+11+3)
  assert.equal(result.reasons.reduce((sum,s)=>sum+parseInt(s),0),result.points)
})

test('concentrating all weight on event preserves exclusions and rescales partial strength',()=>{
  const settings={...defaultIcp,weights:{event:100,fit:0,scale:0,timing:0,contact:0}}
  const signals=[{...signal,kind:'intent'}]
  const result=score({signals,clients:[client]},[],settings)
  assert.equal(result.points,86)
  assert.equal(result.reasons.length,1)
  assert.equal(score({signals,clients:[{...client,permission:'opted-out'}]},[],settings).points,0)
})
