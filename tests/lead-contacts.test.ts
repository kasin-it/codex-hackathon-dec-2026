import {test, type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {enrichContacts} from '../src/lead-contacts.ts'
import {buildQueue,inputSchema} from '../src/pipeline.ts'

const uid='cc84d442-d07e-45bd-a961-bf3d9ba4baba'
const school={
  name:'Akademia Brzozowa',country:'Polska',status:'Działająca',nip:'1234567890',
  phone:'+48 12 345 67 89',eMail:'office@example.org',institutionUuid:uid,
  managerName:'Not a grant contact',managerSurname:'Do not publish',
}
const page=(results:unknown[],maxCount=results.length,token?:string)=>Response.json({results,pagination:{maxCount,token}})
function directory(t:TestContext,resolve:(url:URL)=>Response){
  const calls:URL[]=[]
  t.mock.method(globalThis,'fetch',async (url:string,options:RequestInit)=>{
    assert.equal(options.redirect,'error')
    const target=new URL(url)
    calls.push(target)
    return resolve(target)
  })
  return calls
}
const fail=(name:string)=>assert.fail('Unexpected error from '+name)

test('match active institutions by exact NIP or normalized name without exposing a manager or inventing roles',async t=>{
  const calls=directory(t,url=>url.searchParams.has('token')
    ?page([{...school,name:'Other',nip:'1234567899',status:'Zlikwidowana',institutionUuid:'61e466a6-ce93-41b6-9d81-58b0dfb66e53'}],2)
    :page([school],2,'next+/='))
  const rows=await enrichContacts([{org:'Old name',nip:school.nip},{org:'AKADEMIA BRZOZOWA'},{org:'Other'}],fail)
  assert.equal(calls.length,2)
  assert.equal(calls[1].searchParams.get('token'),'next+/=')
  assert.deepEqual(rows,[{nip:school.nip,org:school.name,email:'office@example.org',phone:'48123456789',
    url:'https://radon.nauka.gov.pl/opendata/polon/institutions?institutionUuid='+uid,
    contact:'Kontakt instytucji',role:'Kontakt ogólny w rejestrze RAD-on'}])
  assert.deepEqual(await enrichContacts([{org:school.name,nip:'5555555555'}],fail),[])
})

test('incomplete pagination, ambiguous identity and bad work channels fail closed',async t=>{
  const warnings:string[]=[]
  let response=page([school],2)
  directory(t,()=>response)
  const orgs=[{org:school.name}]
  assert.deepEqual(await enrichContacts(orgs,k=>warnings.push(k)),[])
  assert.deepEqual(warnings,['radon'])
  response=page([school,{...school,nip:'9999999999',institutionUuid:'61e466a6-ce93-41b6-9d81-58b0dfb66e53'}])
  assert.deepEqual(await enrichContacts(orgs,fail),[])
  response=page([{...school,eMail:'hidden',phone:'123456789/987654321'}])
  assert.deepEqual(await enrichContacts(orgs,fail),[])
})

test('Civitas office staff come only from the same current entry and never change send eligibility',async t=>{
  const calls=directory(t,url=>{
    if(url.hostname==='radon.nauka.gov.pl')return page([school])
    return new Response(`<div class="entry-content">
      <p><strong>Ala Brzozowa</strong> – Koordynatorka ds. projektów<br>tel. +48 500 000 111<br>e-mail: [email protected]</p>
      <p><strong>Inna Osoba</strong> – Koordynatorka ds. projektów</p><p>tel. +48 500 777 777</p>
      <p><strong>Trzecia Osoba</strong> – Specjalistka ds. księgowości<br>tel. +48 500 333 333<br>e-mail: [email protected]</p>
      </div>`)
  })
  const client={id:'pilot',org:'Uniwersytet Civitas',alerts:true,pilot:true,topics:['education']}
  const input=inputSchema.parse({clients:[client],calls:[{id:'one',title:'Education',topics:client.topics,
    url:'https://example.org/call',evidence:'notice',deadline:'2027-01-01'}]})
  const contacts=await enrichContacts([client,client],fail)
  assert.equal(calls.length,2)
  assert.equal(contacts.length,1)
  assert.equal(contacts[0].contact,'Ala Brzozowa')
  assert.equal(contacts[0].email,'')
  assert.equal(contacts[0].phone,'48500000111')
  const [lead]=buildQueue(input,contacts,'2026-12-19')
  assert.equal(lead.directory.length,1)
  assert.equal(lead.status,'hold')
  assert.equal(lead.client?.permission,'unknown')
  assert.equal(lead.client?.roleVerified,false)
})

test('an unavailable curated page cannot suppress successful matches or populate cached details',async t=>{
  const failures:string[]=[]
  const calls=directory(t,url=>url.hostname==='radon.nauka.gov.pl'?page([school]):new Response('',{status:404}))
  assert.deepEqual(await enrichContacts([],fail),[])
  assert.equal(calls.length,0)
  const contacts=await enrichContacts([{org:school.name},{org:'Intermag',nip:'6370112065'}],n=>failures.push(n))
  assert.deepEqual(failures,['intermag.pl'])
  assert.equal(contacts.length,1)
  assert.equal(contacts[0].org,school.name)
})

test('curated work details must still match a single current staff entry with the listed role',async t=>{
  const {directory:saved}=await import('../src/sources.ts')
  const office=saved().find(row=>row.org==='Uniwersytet w Białymstoku'&&row.role==='Head of project office')!
  const card=(role:string)=>`<div class="card"><h2>${office.contact} - ${role}</h2><p>${office.email}</p><p>+${office.phone}</p></div>`
  let html=card('kierownik')
  directory(t,url=>url.hostname==='radon.nauka.gov.pl'?page([school]):new Response(html))
  const [result]=await enrichContacts([office],fail)
  assert.equal(result.contact,office.contact)
  assert.equal(result.email,office.email)
  assert.equal(result.phone,office.phone)
  assert.equal(result.url,office.url)
  for(const changed of [card('pracownik'),html+html,html.replace(office.phone,'48555555555')]){
    html=changed
    const failures:string[]=[]
    assert.deepEqual(await enrichContacts([office],name=>failures.push(name)),[])
    assert.deepEqual(failures,['uwb.edu.pl'])
  }
})

test('a temporary university outage can recover on one bounded retry',async t=>{
  const {directory:saved}=await import('../src/sources.ts')
  const office=saved().find(row=>row.org==='Uniwersytet w Białymstoku'&&row.role==='Head of project office')!
  let attempts=0
  directory(t,url=>{
    if(url.hostname==='radon.nauka.gov.pl')return page([school])
    if(++attempts===1)return new Response('temporary failure',{status:503})
    return new Response(`<div class="card"><h2>${office.contact} – kierownik</h2><p>${office.email}</p><p>+${office.phone}</p></div>`)
  })
  const rows=await enrichContacts([office],fail)
  assert.equal(attempts,2)
  assert.equal(rows.length,1)
  assert.equal(rows[0].url,office.url)
})

test('access restrictions, invalid certificates and missing entries fail once with safe diagnostics',async t=>{
  const errors:string[]=[]
  const failures=[
    ()=>new Response('private response body',{status:403}),
    ()=>new Response('rate limited',{status:429}),
    ()=>{throw new TypeError('fetch failed',{cause:{code:'UNABLE_TO_VERIFY_LEAF_SIGNATURE'}})},
    ()=>new Response('layout changed'),
    ()=>{throw Error('private response body',{cause:{code:'private response code'}})},
  ]
  let index=0
  const calls=directory(t,url=>url.hostname==='radon.nauka.gov.pl'?page([school]):failures[index]())
  for(;index<failures.length;index++){
    const rows=await enrichContacts([{org:'Uniwersytet w Białymstoku'}],(name,error)=>{
      assert.equal(name,'uwb.edu.pl')
      assert.ok(error instanceof Error)
      errors.push(error.message)
    })
    assert.deepEqual(rows,[])
  }
  assert.equal(calls.filter(url=>url.hostname==='uwb.edu.pl').length,failures.length)
  assert.deepEqual(errors,['HTTP 403','HTTP 429','UNABLE_TO_VERIFY_LEAF_SIGNATURE','no verified entry','unavailable'])
})
