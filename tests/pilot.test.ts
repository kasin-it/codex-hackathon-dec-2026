import test from 'node:test'
import assert from 'node:assert/strict'
import { tempDir } from './temp-dir.ts'
import { readActivity,startActivity } from '../src/activity.ts'
import { automateContacts,eligibleContacts } from '../src/automated-contacts.ts'
import { automateJobs } from '../src/automated-jobs.ts'
import { digest,profile, type Contact } from '../src/pipeline.ts'
import { remaining, type Pilot, type Entry } from '../src/pilot.ts'
import type { Signal } from '../src/types.ts'

function ledger():Pilot{
  const log:Entry[]=[]
  return {
    async history(){return log.slice()},
    async reserve(provider,id,units){
      if(remaining(provider,log)<units||log.some(row=>row.operation===digest(id)))return false
      log.push({operation:digest(id),units,result:null,reserved:new Date().toISOString()})
      return true
    },
    async save(_,id,result){log.find(row=>row.operation===digest(id))!.result=result}
  }
}
const person:Contact={org:'Uniwersytet Civitas',contact:'Anna Testowa',email:'',role:'Koordynatorka projektów',
  phone:'48123456789',url:'https://civitas.edu.pl/pl/nauka-i-rozwoj/dzial-koordynacji-projektow'}

test('only named project staff qualify, with organization opt-outs and existing email respected',()=>{
  const excluded=profile.parse({id:'person',org:'UNIWERSYTET CIVITAS',permission:'opted-out'})
  assert.equal(eligibleContacts([person],[excluded]).length,0)
  assert.equal(eligibleContacts([person],[{...excluded,permission:'unknown',email:'anna@example.org',contact:person.contact}]).length,0)
  assert.equal(eligibleContacts([person,{...person,email:'public@example.org'}],[]).length,0)
  assert.equal(eligibleContacts([{...person,org:'Different company'},{...person,nip:'1111111111'},
    {...person,url:'https://civitas.edu.pl/office'},{...person,url:'https://:invalid'},{...person,contact:'Biuro Projektów'}],[]).length,0)
  assert.equal(eligibleContacts([person,person,{...person,role:'Rekruter'},
    {...person,url:'https://civitas.edu.pl.bad.org/staff'},{...person,contact:'Biuro'}],[]).length,1)
})

test('receipts survive queued HTTP 200, repeat scans, and do not replace a profile or public email',async()=>{
  const store=ledger()
  let calls=0,submitted=0,ref=''
  const request:typeof fetch=async(url,init)=>{
    if(String(url).endsWith('/account'))return Response.json({success:true,credits_left:'5.0'})
    if(init?.method==='POST'){
      const input=JSON.parse(String(init.body))
      assert.equal(input.data[0].company_domain,'civitas.edu.pl')
      assert.equal(input.enrich_phone_number,false)
      ref=input.data[0].custom_fields.ref
      submitted++
      return Response.json({success:true,id:'lookup'},{status:201})
    }
    assert.equal(init?.method,'GET')
    if(++calls===1)return Response.json({status:'not_started'})
    return Response.json({status:'terminated',data:[{enriched:true,custom_fields:[{name:'ref',value:ref}],
      contact_email_address:'anna@civitas.edu.pl',contact_email_address_status:'deliverable'}]})
  }
  const check=(row:Contact,scheduled:boolean)=>automateContacts([row],[],store,scheduled,()=>{},'key',request)
  assert.equal((await check({...person},false)).skipped,1)
  assert.equal((await check({...person},true)).pending,1)
  const contact={...person}
  assert.equal((await check(contact,false)).found,1)
  assert.equal(contact.candidate,'anna@civitas.edu.pl')
  assert.equal(contact.email,'')
  assert.equal((await check({...person},true)).found,1)
  assert.deepEqual([submitted,calls],[1,2])
})

test('unknown outcome consumes one reservation and never repeats a paid lookup',async()=>{
  let posts=0
  const store=ledger()
  const check=()=>automateContacts([{...person}],[],store,true,()=>{},'key',async(_,init)=>{
    if(init?.method==='POST'){posts++;throw Error('timeout')}
    return Response.json({success:true,credits_left:2})
  })
  assert.equal((await check()).failed,1)
  assert.equal((await check()).failed,1)
  assert.equal(posts,1)
})

test('Loopster caches normalized jobs, limits retrieval and skips duplicate days and expired posts',async()=>{
  const store=ledger()
  const today=new Date()
  const signal:Signal={id:'job:loopster:one',kind:'context',org:'Company',title:'Kierownik projektu',
    url:'https://example.org/job',evidence:'Loopster',at:today.toISOString().slice(0,10)}
  const sizes:number[]=[]
  const run=(scheduled:boolean,now=today)=>automateJobs([],store,scheduled,async (o={})=>{
    if(o.limit)sizes.push(o.limit)
    return {windowDays:90,truncated:false,mode:o.limit?'records':'count',retrieved:o.limit??0,left:50,
      signals:o.limit?[signal]:[],lowerBound:false,approximateTotal:30}
  },now)
  assert.equal((await run(false)).signals.length,0)
  assert.equal((await run(true)).signals.length,1)
  assert.equal((await run(true)).signals.length,1)
  assert.equal((await run(false,new Date(+today+95*86400000))).signals.length,0)
  for(let day=1;day<=5;day++)await run(true,new Date(+today+day*86400000))
  assert.deepEqual(sizes,[10,5,5,5])
})

test('only the newest scan owns activity even when the previous scan fails late',async t=>{
  const dir=tempDir(t)
  const earlier=startActivity(new Date(Date.now()-1000).toISOString(),dir)
  const current=startActivity(new Date().toISOString(),dir)
  current.update('jobs','complete',4)
  current.update('bettercontact','warning',1,'W kolejce',2)
  await current.finish(true,7)
  await earlier.finish(false)
  const data=await readActivity(dir)
  assert.equal(data?.state,'complete')
  assert.equal(data?.stages.find(s=>s.id==='jobs')?.count,4)
  assert.equal(data?.stages.find(s=>s.id==='save')?.count,7)
})
