import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { radioEpisode, radioLinks, pcssEpisodes, scrapePodcasts } from '../src/podcasts.ts'

const article='https://radionaukowe.pl/podcast/przyklad/'
const audio='https://posluchaj.radionaukowe.pl/odcinki/przyklad.mp3'
const talk='https://www.pcss.pl/files/2026/04/pcss-podcast-30.mp3'
const page=`<h1>Badania</h1>
  <h3 class="podcast-guest__name">prof. Anna Testowa</h3>
  <div class="podcast-guest__description">Uniwersytet Warszawski</div>
  <time class="podcast-player__date" datetime="2026-03-19"></time>
  <source src="${audio}">
  <div class="podcast-body"><p>TRANSKRYPCJA</p>
  <p>Jan Test: Otrzymaliśmy grant NCN.<br>Anna Testowa: Dzień dobry.<br>
  J.T.: Mamy grant NCN.<br>A.T.: Nasz grant Sonata Bis wspiera badania.</p></div>`
const pcss=(url:string)=>`<div class="et_pb_row"><p>Rozmowa o projekcie</p><p>PCSS Talks, 01.04.2026</p>
  <p>Projekt FENG. Jan Test (PCSS) opisuje wyniki.</p>
  <audio><source src="${url}?_=1"></audio></div>`

test('podcast transcript requires guest, biography and grant statement by that guest',()=>{
  const parsed=radioEpisode(page,article)!
  assert.equal(parsed.signal.org,'Uniwersytet Warszawski')
  assert.equal(parsed.signal.kind,'context')
  assert.equal(parsed.signal.at,'2026-03-19')
  assert.match(parsed.signal.evidence,/Anna Testowa · transkrypcja, fragment 4/)
  assert.match(parsed.signal.evidence,/Nasz grant Sonata Bis/)
  assert.doesNotMatch(parsed.signal.evidence,/Mamy grant/)
  assert.ok(parsed.transcript?.includes('Jan Test'))
  for(const changed of [
    page.replace('A.T.:','J.T.:'),page.replace('Anna Testowa:','A.T.:'),
    page.replace('Uniwersytet Warszawski','Uniwersytet Warszawski i Uniwersytet Jagielloński'),
    page.replace('2026-03-19','2026-02-31'),page.replace(audio,'https://other.invalid/file.mp3'),
    page.replace('Nasz grant Sonata Bis','Ogólne granty')
  ]) assert.equal(radioEpisode(changed,article),undefined)
})

test('links and PCSS media are restricted to official hosts and deduplicated',()=>{
  const urls=[article,article,article+'?key=private','http://127.0.0.1/',article+'../other/']
  assert.deepEqual(radioLinks(urls.map(url=>'<a href="'+url+'"></a>').join('')), [article])
  const entries=pcssEpisodes(pcss(talk)+pcss(talk)+pcss('https://localhost/a.mp3'))
  assert.equal(entries.length,1)
  assert.equal(entries[0].audio,talk)
  assert.equal(entries[0].signal.kind,'context')
  assert.match(entries[0].signal.evidence,/opis odcinka/)
  assert.equal(entries[0].transcript,undefined)
})

test('local archives cache recordings and transcripts, limit downloads and retain signals on failure',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'podcast-test-'))
  const env=process.env
  process.env={...env,WATERFLOW_DIR:dir}
  delete process.env.VERCEL
  t.after(()=>{process.env=env;rmSync(dir,{recursive:true,force:true})})
  const next=talk.replace('30.mp3','31.mp3')
  const downloads:string[]=[]
  t.mock.method(globalThis,'fetch',async(url:string,init:RequestInit)=>{
    assert.equal(init.redirect,'error')
    if(url==='https://radionaukowe.pl/?s=grant')return new Response('<a href="'+article+'"></a>')
    if(url===article)return new Response(page)
    if(url==='https://www.pcss.pl/podcast/')return new Response(pcss(talk)+pcss(next))
    if(![talk,audio,next].includes(url))throw Error('Unexpected request')
    const range=new Headers(init.headers).get('range')
    if(!range){
      downloads.push(url)
      if(url===talk)return new Response('denied',{status:403})
    }
    return new Response('ID3mock',{status:range?206:200,headers:{'content-type':'audio/mpeg'}})
  })
  const errors:string[]=[]
  const rows=await scrapePodcasts(name=>errors.push(name),true)
  assert.deepEqual(errors,['archive'])
  assert.deepEqual(downloads,[audio,talk])
  assert.equal(rows.length,3)
  assert.doesNotMatch(JSON.stringify(rows),/Mamy grant NCN/)
  const files=readdirSync(join(dir,'podcasts'))
  assert.equal(files.filter(f=>f.endsWith('.mp3')).length,1)
  assert.equal(files.filter(f=>f.endsWith('.txt')).length,1)
  await scrapePodcasts(name=>errors.push(name),true)
  assert.deepEqual(downloads,[audio,talk,talk])
  await scrapePodcasts()
  assert.equal(downloads.length,3)
})
