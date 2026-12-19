import test,{type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {organizationNews,researchOrganization,supportsResearch} from '../src/org-research.ts'

const day='2026-12-19'
const input={organization:'Uniwersytet Civitas',day}
const tile=(path:string,title='Grant NCN',date='17.12.2026')=>
  '<article class="post-tile"><p class="post-date">'+date+'</p><h3 class="post-title"><a href="'+path+'">'+title+'</a></h3></article>'
const item=(path:string,title='Projekt badawczy',date='Tue, 15 Dec 2026 23:39:10 +0000')=>
  '<item><title>'+title+'</title><link>'+path+'</link><pubDate>'+date+'</pubDate></item>'
const rss=(items:string)=>'<rss><channel>'+items+'</channel></rss>'
function mock(t:TestContext,resolve:(url:URL)=>Response|undefined){
  const calls:URL[]=[]
  t.mock.method(globalThis,'fetch',async(raw:string,options:RequestInit)=>{
    const url=new URL(raw)
    calls.push(url)
    assert.equal(options.redirect,'error')
    assert.ok(options.signal)
    return resolve(url)??(url.hostname==='itunes.apple.com'?Response.json({results:[]}):new Response(''))
  })
  return calls
}

test('agent news lookup distinguishes unsupported sites and failed feeds without repeating media searches',async t=>{
  const calls=mock(t,u=>u.hostname==='civitas.edu.pl'?new Response(tile('/grant')):new Response(null,{status:503}))
  assert.equal((await organizationNews('Nieznana organizacja',day)).available,false)
  assert.equal(calls.length,0)
  const result=await organizationNews(input.organization,day)
  assert.equal(result.items[0]?.url,'https://civitas.edu.pl/grant')
  assert.equal((await organizationNews('Politechnika Gdańska',day)).warnings.length,1)
  assert.deepEqual(calls.map(c=>c.hostname),['civitas.edu.pl','pg.edu.pl'])
})

test('research requires an exact public organization and rejects domain conflicts before any network request',async t=>{
  const calls=mock(t,()=>undefined)
  for(const name of ['Civitas','Uniwersytet Civitas Fundacja','Uniwersytet SWPS alice@example.com','Sieć Badawcza Łukasiewicz – Instytut','']){
    assert.equal(supportsResearch(name),false)
    assert.deepEqual((await researchOrganization({organization:name})).items,[])
  }
  for(const domain of ['civitas.edu.pl.other.pl','127.0.0.1','https://civitas.edu.pl/','localhost','swps.pl'])
    assert.deepEqual((await researchOrganization({...input,domain})).items,[])
  assert.deepEqual((await researchOrganization({...input,signal:AbortSignal.abort()})).items,[])
  assert.equal(calls.length,0)
})

test('outside the news list, podcast search requires a matching public RAD-on institution',async t=>{
  const calls=mock(t,()=>undefined)
  const organization='Akademia Testowa'
  const registry={org:organization,url:'https://radon.nauka.gov.pl/opendata/polon/institutions?institutionUuid=bb012345-12ab-4cde-8501-123456789012'}
  await researchOrganization({organization:'Inna szkoła',registry})
  await researchOrganization({organization,registry:{...registry,url:registry.url.replace('gov.pl','gov.pl.example.com')}})
  assert.equal(calls.length,0)
  await researchOrganization({organization:organization.toUpperCase(),registry})
  assert.deepEqual(calls.map(c=>c.hostname).sort(),['itunes.apple.com','radionaukowe.pl'])
  assert.equal(calls.find(c=>c.hostname==='itunes.apple.com')?.searchParams.get('term'),organization)
})

test('official news excludes off-site links, stale or invalid dates, contact details and duplicate URLs',async t=>{
  const page=[tile('/grant?token=private#tracking','Grant <script>private</script>NCN'),tile('/grant'),
    tile('https://civitas.edu.pl.other.site/grant'),tile('https://user:pass@civitas.edu.pl/login'),
    tile('//127.0.0.1/grant'),tile('javascript:alert(1)'),tile('/secret/token'),tile('/bad%40address'),
    tile('/a','Grant NCN','19.12.2025'),tile('/b','Grant','20.12.2026'),tile('/c','Grant','31.11.2026'),
    tile('/d','Grant',''),tile('/e','Grant dla biura, kontakt a@b.pl'),tile('/f','Grant 600 555 555'),
    tile('/g','Projekt ustawy'),tile('/h','Wesołych Świąt'),tile('/i','Nowe partnerstwo')].join('')
  const calls=mock(t,u=>u.hostname==='civitas.edu.pl'?new Response(page):undefined)
  const {items,warnings}=await researchOrganization({...input,domain:'www.civitas.edu.pl'})
  assert.deepEqual(warnings,[])
  assert.deepEqual(items.map(i=>[i.kind,i.url,i.title,i.fundingMention,i.date]),[
    ['news','https://civitas.edu.pl/grant','Grant NCN',true,'2026-12-17'],
    ['news','https://civitas.edu.pl/i','Nowe partnerstwo',false,'2026-12-17']
  ])
  assert.equal(calls.length,3)
  assert.equal(calls.filter(c=>c.hostname==='civitas.edu.pl').length,1)
  assert.doesNotMatch(JSON.stringify(items),/private|tracking|script/)
})

test('automatic research is bounded, searches fixed public names and drops weak mentions and raw excerpts',async t=>{
  const episode={kind:'podcast-episode',collectionName:'Podcast Uniwersytetu SWPS',trackName:'Programy UE',trackId:1,collectionId:22,
    description:'Potencjalny grant, w rozmowie Anna Nowak. Ukryty tekst',releaseDate:'2026-10-10T00:00:00Z'}
  const calls=mock(t,u=>{
    if(u.hostname==='swps.pl')return new Response('<main><div class="big-card"><a href="/news"><h3>Projekt UE</h3></a>'+
      '<p class="last-modified"><span>3 grudnia 2026</span></p></div></main>')
    if(u.hostname==='itunes.apple.com')return Response.json({results:[episode,{...episode,trackId:2,collectionName:'Inne',trackName:'SWPS'},
      {...episode,trackId:3,releaseDate:'2021-01-02'}, {...episode,trackId:4,releaseDate:''}]})
    if(u.pathname==='/')return new Response(Array.from({length:20},(_,i)=>'<a href="https://radionaukowe.pl/podcast/ep-'+i+'/">Radio</a>').join(''))
    return new Response('<h1>Badania</h1><p class="podcast-guest__description">Badaczka Uniwersytetu SWPS.</p>'+
      '<time class="podcast-player__date" datetime="2026-10-12"></time>')
  })
  const {items,warnings}=await researchOrganization({organization:'SWPS Uniwersytet Humanistycznospołeczny',domain:'swps.edu.pl',day,person:'Anna Nowak'})
  assert.deepEqual(warnings,[])
  assert.equal(calls.length,5)
  assert.equal(calls.find(c=>c.hostname==='itunes.apple.com')?.searchParams.get('term'),'Uniwersytet SWPS')
  assert.deepEqual(items.map(i=>i.relation),['publisher_name','official_site','guest_bio','guest_bio'])
  assert.equal(items[1].date,'2026-12-03')
  assert.doesNotMatch(JSON.stringify([calls,items]),/Anna|Nowak|Ukryty|Humanistyczno|guest__description/)
})

test('RSS news uses Warsaw dates, upgrades PW links, ranks grants first and caps evidence',async t=>{
  mock(t,u=>u.hostname==='www.pw.edu.pl'?new Response(rss(
    Array.from({length:12},(_,i)=>item('/article-'+i)).join('')+
    item('http://www.pw.edu.pl/aktualnosci/grant','Granty NCN')+item('https://other.example.org/','Granty NCN')
  )):undefined)
  const {items}=await researchOrganization({organization:'Politechnika Warszawska',day})
  assert.equal(items.length,5)
  assert.equal(items[0].url,'https://www.pw.edu.pl/aktualnosci/grant')
  assert.equal(items[0].date,'2026-12-16')
})

test('partial failures stay local and malformed pages cannot generate fabricated news',async t=>{
  const calls=mock(t,u=>{
    if(u.hostname==='www.uw.edu.pl')return new Response(rss(item('/post')))
    if(u.hostname==='pg.edu.pl')return new Response('private failure')
    return new Response('x'.repeat(1_000_001))
  })
  for(const organization of ['Uniwersytet Warszawski','Politechnika Gdańska','PCSS']){
    const result=await researchOrganization({organization,day})
    assert.equal(result.items.length,organization==='Uniwersytet Warszawski'?1:0)
    assert.ok(result.warnings.length>=2)
    assert.doesNotMatch(JSON.stringify(result),/private|xxxx/)
  }
  assert.equal(calls.length,9)
})

test('caller cancellation reaches news and both media providers',async t=>{
  const controller=new AbortController()
  let cancelled=0
  t.mock.method(globalThis,'fetch',async(_:string,init:RequestInit)=>new Promise((_,reject)=>{
    init.signal!.addEventListener('abort',()=>{cancelled++;reject(Error('private'))})
  }))
  const work=researchOrganization({...input,signal:controller.signal})
  controller.abort()
  const result=await work
  assert.equal(cancelled,3)
  assert.equal(result.items.length,0)
  assert.doesNotMatch(JSON.stringify(result),/private/)
})
