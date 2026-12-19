import test from 'node:test'
import assert from 'node:assert/strict'
import { scrapeJobBoards } from '../src/job-boards.ts'
import { buildQueue, signalSchema } from '../src/pipeline.ts'

const md='https://mdotacje.pl/kariera/'
const title='Koordynator projektów unijnych'
const card=(url:string)=>'<article class="card"><h3>'+title+'</h3><a href="'+url+'">Oferta</a></article>'
const institute=(expiry:string,url='https://instytut.lukasiewicz.gov.pl/oferty-pracy/test/')=>`
  <div class="fjo-job-card">
    <h3 class="fjo-job-title"><a href="${url}">Kierownik projektów</a></h3>
    <div class="fjo-job-institutes"><span class="fjo-job-section-content">Instytut Testowy</span></div>
    <div class="fjo-job-expiry-section"><span class="fjo-job-section-content">${expiry}</span></div>
    <div class="fjo-job-benefits"><li>Sport i realizacja projektów UE</li></div>
    <div class="fjo-job-requirements"><li>Wnioski o płatność pod hr@example.org</li></div>
    <div class="fjo-job-additionals"><li>Doświadczenie w prowadzeniu projektów grantowych</li></div>
  </div>`

function feeds(){
  return new Map([
    ['https://polska.4system.com/kariera.html',`
      <section id="msg-box4-3"><h3 class="mbr-header__text">Kierownik projektów UE</h3>
      <li>Doświadczenie w zarządzaniu projektami unijnymi</li></section>
      <section id="msg-box4-12"><h3 class="mbr-header__text">Dział projektów</h3>
        <div class="mbr-article"><h2>Specjalista ds. rozliczeń</h2><ul><li>Przygotowanie wniosków o płatność</li></ul>
        <h3>Specjalista IT</h3><ul><li>Dofinansowanie do karty sportowej</li></ul></div></section>`],
    ['https://grantera.pl/kariera/',`
      <div class="et_pb_column"><h4>Doradca ds. grantów</h4>
        <div class="oferta_details"><p>➡️Praca hybrydowa;<br>➡️Sporządzanie wniosku o dofinansowanie;<br>Osoba prywatna</p></div></div>`],
    ['https://lukasiewicz.gov.pl/kariera/',[
      institute('20.01.2099 00:00'),institute('20.01.2099 00:00'),institute('20.01.2000'),institute('31.02.2099'),
      institute('22.02.2099','https://instytut.lukasiewicz.gov.pl.example.org/oferty-pracy/fake/'),
    ].join('')],
    [md,'<div class="mda-career">'+card('https://mdotacje.pl@example.org/kariera/fake/')+card(md+'role/')+'</div>'],
    [md+'role/',`
      <script type="application/ld+json">{"@graph":[{"@type":"JobPosting","title":"${title}","datePosted":"2026-03-04"}]}</script>
      <div class="mda-career"><h1>${title}</h1>
      <li>Składanie wniosków o płatność</li></div>`],
  ])
}
test('four employer boards yield separate contextual quotes, not purchase intent',async t=>{
  const pages=feeds()
  const requests=t.mock.method(globalThis,'fetch',async(url:string,opts:RequestInit)=>{
    assert.equal(opts.redirect,'error')
    assert.ok(pages.has(url),'unexpected outbound request')
    return new Response(pages.get(url))
  })
  const jobs=await scrapeJobBoards()
  assert.equal(requests.mock.callCount(),5)
  assert.equal(jobs.length,5)
  assert.ok(jobs.every(r=>signalSchema.parse(r).kind==='context'))
  assert.equal(jobs[1].title,'Specjalista ds. rozliczeń')
  assert.equal(jobs[2].evidence,'Sporządzanie wniosku o dofinansowanie')
  assert.equal(jobs[3].expires,'2099-01-20')
  assert.equal(jobs[3].org,'Instytut Testowy')
  assert.equal(jobs[3].evidence,'Mile widziane — Doświadczenie w prowadzeniu projektów grantowych')
  assert.equal(jobs[4].at,'2026-03-04')
  assert.equal(jobs[0].at,undefined)
  assert.doesNotMatch(JSON.stringify(jobs),/hr@|sportowej|Osoba prywatna|fake/)
  assert.ok(buildQueue({signals:jobs,clients:[],calls:[]},[],'2026-12-19')
    .every(row=>row.lane==='monitor'&&row.status==='hold'&&!row.draft))
})

test('layout changes and oversized responses fail independently with bounded requests',async t=>{
  const pages=feeds()
  pages.set('https://grantera.pl/kariera/','<html>New layout</html>')
  pages.set('https://lukasiewicz.gov.pl/kariera/','x'.repeat(2_000_001))
  pages.set(md,'<div class="mda-career">'+[1,2,3,4].map(i=>card(md+'role-'+i+'/')).join('')+'</div>')
  const requests=t.mock.method(globalThis,'fetch',async(url:string)=>
    new Response(pages.get(url)??pages.get(md+'role/')))
  const failed:string[]=[]
  const jobs=await scrapeJobBoards(name=>failed.push(name))
  assert.equal(requests.mock.callCount(),6)
  assert.deepEqual(failed,['grantera','lukasiewicz'])
  assert.deepEqual(jobs.map(x=>x.org),['4system','4system','mdotacje.pl','mdotacje.pl'])
})
