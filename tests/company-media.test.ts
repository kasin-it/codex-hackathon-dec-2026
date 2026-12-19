import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { searchCompanyMedia } from '../src/company-media.ts'

const episode='https://radionaukowe.pl/podcast/rozmowa/'
const channel='UC'+'a'.repeat(22)
const input={organization:'Uniwersytet SWPS',person:'Łucja Żółć',domain:'swps.edu.pl'}
const article='<h1>Badania</h1><p class="podcast-guest__name">prof. Łucja Żółć</p>'+
  '<p class="podcast-guest__description">Badaczka Uniwersytetu SWPS.</p>'+
  '<time class="podcast-player__date" datetime="2026-10-12"></time>'+
  '<div class="podcast-body"><p>Transkrypcja</p><p>Pytanie.</p><p>Otrzymaliśmy grant NCN na projekt.</p></div>'
const apple={kind:'podcast-episode',trackName:'Dyskusja',collectionName:'Podcast Uniwersytetu SWPS',trackId:1,collectionId:22,
  description:'Webinarium, kontakt: sekret@example.org',releaseDate:'2026-10-10T00:00:00Z',trackViewUrl:'https://example.org/not-apple'}
const claim=(value:string)=>({mainsnak:{datavalue:{value}}})

function mock(t:TestContext,resolve:(url:URL)=>Response){
  const calls:URL[]=[]
  t.mock.method(globalThis,'fetch',async(raw:string,options:RequestInit)=>{
    assert.equal(options.redirect,'error')
    assert.ok(options.signal)
    const url=new URL(raw)
    calls.push(url)
    return resolve(url)
  })
  return calls
}
test('real queries use public organization only, match person locally and separate bios, descriptions and YouTube channels',async t=>{
  const calls=mock(t,url=>{
    if(url.hostname==='itunes.apple.com')return Response.json({results:[apple,apple,{...apple,trackId:2,collectionName:'SWPSy'}]})
    if(url.href===episode)return new Response(article)
    if(url.hostname==='radionaukowe.pl')return new Response('<a href="'+episode+'">Podcast</a><a href="https://elsewhere.test/podcast/page/">Bad</a>')
    if(url.searchParams.get('action')==='wbsearchentities')return Response.json({search:[{id:'Q42'}]})
    if(url.searchParams.get('action')==='wbgetentities')return Response.json({entities:{
      Q42:{claims:{P856:[claim('https://www.swps.pl/')],P2397:[claim(channel)]}}}})
    if(url.hostname==='www.youtube.com')return new Response('<feed><title>Uniwersytet SWPS</title><entry>'+
      '<yt:videoId>abcdefghijk</yt:videoId><yt:channelId>'+channel+'</yt:channelId>'+
      '<title>Webinar o finansowaniu</title><media:description>Łucja Żółć</media:description>'+
      '<published>2026-01-03T10:00:00Z</published></entry></feed>')
    throw Error('Unexpected request')
  })
  const {items,warnings}=await searchCompanyMedia(input)
  assert.deepEqual(warnings,[])
  assert.equal(items.length,3)
  assert.equal(items[0].relation,'guest_bio')
  assert.equal(items[0].date,'2026-10-12')
  assert.ok(items[0].personMentioned&&items[0].fundingMention)
  assert.match(items[0].evidence,/Transkrypcja wydawcy · fragment 2 · Otrzymaliśmy grant NCN/)
  assert.equal(items[1].kind,'webinar')
  assert.equal(items[1].url,'https://www.youtube.com/watch?v=abcdefghijk')
  assert.equal(items[2].relation,'publisher_name')
  assert.match(items[2].url,/^https:\/\/podcasts\.apple\.com\//)
  assert.doesNotMatch(items[2].evidence,/sekret|transkrypcja/iu)
  assert.equal(calls.length,6)
  assert.equal(calls.find(c=>c.hostname==='itunes.apple.com')?.searchParams.get('entity'),'podcastEpisode')
  for(const url of calls)assert.doesNotMatch(decodeURIComponent(url.href),/swps\.edu\.pl|łucja|żółć|elsewhere|example/iu)
})

test('no private query, arbitrary enclosure or channel on a mismatched domain',async t=>{
  const calls=mock(t,url=>{
    if(url.hostname==='itunes.apple.com')return Response.json({results:[{...apple,collectionName:'Inny',description:'Dyskusja o SWPS'}]})
    if(url.hostname==='radionaukowe.pl')return new Response('<a href="http://localhost/private/">Link</a>')
    if(url.searchParams.get('action')==='wbsearchentities')return Response.json({search:[{id:'Q1'}]})
    if(url.searchParams.get('action')==='wbgetentities')return Response.json({entities:{
      Q1:{claims:{P856:[claim('https://swps.pl.otherdomain.com/')],P2397:[claim(channel)]}}}})
    throw Error('Unexpected request')
  })
  for(const organization of ['','secret@swps.edu.pl','Hello\nsecret','https://swps.pl','123456789'])
    assert.equal((await searchCompanyMedia({organization})).items.length,0)
  assert.equal(calls.length,0)
  const {items,warnings}=await searchCompanyMedia(input)
  assert.equal(calls.length,4)
  assert.deepEqual(warnings,[])
  assert.equal(items.length,1)
  assert.equal(items[0].relation,'mention')
  assert.equal(items[0].personMentioned,false)
})

test('source failures leave partial results, restrict size and do not expose diagnostics',async t=>{
  const calls=mock(t,url=>{
    if(url.hostname==='itunes.apple.com')return Response.json({results:Array.from({length:10},(_,i)=>({...apple,trackId:i+1}))})
    if(url.hostname==='www.wikidata.org')return new Response('private failure',{status:503})
    if(url.pathname==='/')return new Response(Array.from({length:20},(_,i)=>'<a href="'+episode.slice(0,-1)+i+'/">Recording</a>').join(''))
    return new Response('x'.repeat(1_000_001))
  })
  const result=await searchCompanyMedia(input)
  assert.equal(calls.length,5)
  assert.equal(result.items.length,3)
  assert.equal(result.warnings.length,2)
  assert.doesNotMatch(JSON.stringify(result),/private failure/)
})
