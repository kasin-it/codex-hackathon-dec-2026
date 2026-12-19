import test from 'node:test'
import assert from 'node:assert/strict'
import {officeContacts,offices} from '../src/directory/offices.ts'
import {rankContacts} from '../src/directory/rank.ts'
import {enrichContacts} from '../src/lead-contacts.ts'
import {eligibleContacts} from '../src/automated-contacts.ts'
import {buildQueue,inputSchema,type Contact} from '../src/pipeline.ts'
import {organizationRows} from '../src/dashboard/organizations.ts'

const [pw,pg,uw,mdotacje,innology,grantera]=offices
const mail=(address:string)=>'<a href="mailto:'+address+'">'+address+'</a>'
const pgPage=(content:string)=>'<div class="tex2jax_process">'+content+'</div>'
const director='<h5>Dyrektor Centrum Zarządzania Projektami</h5><p><strong>mgr Osoba Testowa</strong><br>'+
  '<a href="tel:+48 50 000 00 01">+48 50 000 00 01</a>'+mail('test@pg.edu.pl')+'</p>'

test('a project office publishes only its own adjacent staff records and matching work channels',()=>{
  const [staff]=officeContacts(pg,pgPage(director))
  assert.equal(staff.contact,'Osoba Testowa')
  assert.equal(staff.email,'test@pg.edu.pl')
  assert.equal(staff.phone,'48500000001')
  assert.equal(staff.url,pg.url)
  assert.equal(officeContacts(pg,pgPage(director.replace('tel:+48','tel:+47')))[0].phone,'')
  for(const changed of [
    director+director,
    director.replace('mgr Osoba Testowa','mgr Osoba Testowa</strong><strong>Inna Osoba'),
    director.replace('Dyrektor','Sekretariat'),
    director.replace('mailto:test','mailto:other'),
    director.replaceAll('pg.edu.pl','pg.edu.pl.example.org'),
    director.replaceAll('test@','kontakt@'),
    director.replace('<br>','</p><p>'),
    director.replace('</p>',mail('else@pg.edu.pl')+'</p>'),
    '<footer>'+director+'</footer>'
  ])assert.deepEqual(officeContacts(pg,pgPage(changed)),[])
})

test('Warsaw office directors are scoped to the role, table row and official email domain',()=>{
  const table='<table class="comparison"><tr><td>Centrum Obsługi Projektów</td></tr>'+
    '<tr><td>Dyrektor</td><td>'+mail('cop@pw.edu.pl')+'</td></tr>'+
    '<tr><td>mgr Osoba Testowa</td><td>'+mail('test@pw.edu.pl')+'</td><td>wew. 123</td><td>2</td></tr></table>'
  assert.equal(officeContacts(pw,table)[0].email,'test@pw.edu.pl')
  assert.deepEqual(officeContacts(pw,table.replace('Dyrektor','Sekretariat')),[])
  assert.deepEqual(officeContacts(pw,table.replace('Centrum Obsługi Projektów','Inne Centrum')),[])
  const office='<main><div class="content-wrapper"><p>Kierownik Biura Obsługi Badań</p>'+
    '<p>mgr Osoba <strong>Testowa</strong> (pok. 10)<br>'+mail('test@adm.uw.edu.pl')+'</p></div></main>'
  assert.equal(officeContacts(uw,office)[0].contact,'Osoba Testowa')
  assert.deepEqual(officeContacts(uw,office.replace('Badań','Rekrutacji')),[])
  assert.deepEqual(officeContacts(uw,office.replaceAll('adm.uw.edu.pl','example.org')),[])
})

test('an adviser has a public role, never assigned the company inbox or sent to BetterContact',()=>{
  const roles='<main><div class="team"><div class="person"><h3>Osoba Testowa</h3><div>Prezes zarządu</div></div>'+
    '<div class="person"><h3>Druga Osoba</h3><div>Specjalista ds. rekrutacji</div></div></div>'+
    '<div class="pricing"><span>e-mail kontakt@mdotacje.pl</span></div></main>'
  const rows=officeContacts(mdotacje,roles)
  assert.deepEqual(rows.map(row=>[row.contact,row.email]),[['Osoba Testowa',''],['Biuro firmy','kontakt@mdotacje.pl']])
  const partner=officeContacts(innology,'<main><div class="ptop"><h3>Osoba Testowa</h3>'+
    '<p>Partner w Grupie Innology, ekspert programów krajowych (FENG)</p></div></main>')
  assert.equal(partner.length,1)
  assert.equal(partner[0].email,'')
  const office='<title>Kontakt - GRANTERA</title><div id="et-info">'+mail('info@grantera.pl')+'</div>'
  assert.equal(officeContacts(grantera,office)[0].contact,'Biuro firmy')
  assert.deepEqual(officeContacts(grantera,office.replaceAll('info@','rekrutacja@')),[])
  assert.deepEqual(eligibleContacts([...partner,...rows],[]),[])
})

test('rank decision roles before project specialists and generic inboxes without mutating input',()=>{
  const general:Contact={...pg,contact:'Kontakt instytucji',role:'Kontakt ogólny',email:'info@example.org',phone:''}
  const [head]=officeContacts(pg,pgPage(director))
  const coordinator={...head,role:'Koordynator projektów'}
  const specialist={...head,role:'Specjalista ds. projektów'}
  const recruiter={...head,role:'Kierownik rekrutacji projektowej'}
  const rows=[general,recruiter,specialist,coordinator,head]
  assert.deepEqual(rankContacts(rows),[head,coordinator,specialist,general,recruiter])
  assert.equal(rows[0],general)
})

test('office lookup checks NIP, returns named staff before the registry and keeps opt-outs blocked',async t=>{
  const requests:string[]=[]
  t.mock.method(globalThis,'fetch',async (url:string,options:RequestInit)=>{
    requests.push(url)
    assert.equal(options.redirect,'error')
    if(url===pg.url)return new Response(pgPage(director))
    return Response.json({pagination:{maxCount:1},results:[{name:pg.org,nip:pg.nip,
      institutionUuid:'cc84d442-d07e-45bd-a961-bf3d9ba4baba',country:'Polska',status:'Działająca',eMail:'info@example.org'}]})
  })
  assert.deepEqual(await enrichContacts([{org:pg.org,nip:'1111111111'}]),[])
  assert.equal(requests.includes(pg.url),false)
  const rows=await enrichContacts([pg,pg])
  assert.equal(requests.filter(url=>url===pg.url).length,1)
  assert.deepEqual(rows.map(r=>r.contact),['Osoba Testowa','Kontakt instytucji'])
  const data=inputSchema.parse({clients:[{id:'blocked',org:pg.org,nip:pg.nip,permission:'opted-out'}],
    signals:[{id:'p',org:pg.org,nip:pg.nip,kind:'signed',title:'Pilot',at:'2026-12-01',
      evidence:'test',url:'https://example.org/award'}]})
  const [entry]=organizationRows(buildQueue(data,rows,'2026-12-19'),data.clients)
  assert.deepEqual(entry.contacts,[])
  assert.equal(entry.row.status,'hold')
  assert.equal(entry.row.draft,null)
})
