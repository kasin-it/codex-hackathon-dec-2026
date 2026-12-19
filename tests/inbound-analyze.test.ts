import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, type InboundInput } from '../src/inbound/analyze.ts'
import type { Queue } from '../src/dashboard/render.ts'
import { buildQueue, inputSchema, type Contact } from '../src/pipeline.ts'

const day='2026-12-19'
const mail:InboundInput={id:'a',from:'tester@research.pl',to:'hello@waterflow.app',subject:'Waterflow',
  text:'Czy można zebrać załączniki do wniosku?',receivedAt:day+'T12:00:00Z'}
const org='Instytut testowy'
const contact:Contact={org,contact:'Sekretariat',role:'Kontakt ogólny',email:'office@research.pl',phone:'123456789',url:'https://research.pl/contact'}
const signal={id:'grant',kind:'rejected',org,title:'Warsztat',topics:['education'],url:'https://example.org/result',at:day,evidence:'Poz. 22'}
const call={id:'next',title:'Kolejna edycja',topics:['education'],url:'https://example.org/next',deadline:'2027-01-30',evidence:'Termin'}
function batch(signals:unknown[]=[signal],contacts:Contact[]=[contact],clients:unknown[]=[]):Queue{
  const data=inputSchema.parse({clients,signals,calls:[call]})
  return {mode:'live',day,created:mail.receivedAt,counts:{},failed:[],data,rows:buildQueue(data,contacts,day)}
}
function held(input:Partial<InboundInput>,data:Queue|null){
  const result=analyze({...mail,...input},data)
  assert.equal(result.status,'hold')
  assert.equal(result.researchAllowed,false)
  assert.equal(result.sendAllowed,false)
  assert.equal(result.draft,undefined)
  assert.ok(result.reasons.length)
  return result
}

test('verified organization domain gives internal, dated evidence and a topic-specific reply, never automatic consent',t=>{
  const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('Network disabled')})
  const data=batch([signal,{...signal,id:'podcast:3',kind:'context',title:'Wywiad',at:'2026-12-18'}])
  const result=analyze({...mail,from:'person@RESEARCH.pl'},data)
  assert.equal(result.organization,org)
  assert.equal(result.domain,'research.pl')
  assert.match(result.orgKey!,/^[a-f0-9]{20}$/)
  assert.equal(result.intent,'application')
  assert.equal(result.signalCount,2)
  assert.equal(result.signals[0].opportunity?.deadline,call.deadline)
  assert.equal(result.signals[1].title,'Wywiad')
  assert.deepEqual(new Set(result.sources),new Set([contact.url,signal.url,call.url]))
  assert.equal(result.contacts[0].email,contact.email)
  assert.match(result.draft!.text,/załączniki/)
  assert.doesNotMatch(JSON.stringify(result.draft),/Warsztat|office@|RESEARCH|odrzuc/i)
  assert.equal(result.status,'review')
  assert.equal(result.researchAllowed,true)
  assert.equal(result.sendAllowed,false)
  assert.equal(spy.mock.callCount(),0)
})

test('anonymous domains, lookalikes, body claims and unverified BetterContact candidates cannot establish identity',()=>{
  assert.equal(held({},null).reasons[0],'no snapshot')
  for(const from of ['tester@gmail.com','test@research.pl.other.org','spoof@a.research.pl','bad address']){
    const result=held({from,text:'Piszę z Instytutu testowego. Prezentacja Waterflow?'},batch([signal],[contact,{...contact,email:'name@gmail.com'}]))
    assert.equal(result.organization,undefined)
    assert.deepEqual(result.contacts,[])
  }
  const candidate={...contact,email:'',candidate:'anna@research.pl',provider:'BetterContact' as const}
  assert.equal(held({},batch([signal],[candidate])).reasons[0],'unknown domain')
})

test('shared domains and suppressed aliases return no contact, signal or organization',()=>{
  const other='Instytut drugi'
  const signals=[signal,{...signal,id:'2',org:other}]
  const contacts=[contact,{...contact,org:other}]
  assert.equal(held({},batch(signals,contacts)).reasons[0],'ambiguous domain')
  const suppressed={org:other,id:'private',permission:'opted-out'}
  const result=held({},batch(signals,contacts,[suppressed]))
  assert.deepEqual(result.reasons,['opt-out'])
  assert.deepEqual(result.contacts,[])
  assert.deepEqual(result.signals,[])
  assert.equal(result.organization,undefined)
  const swps='Uniwersytet SWPS'
  const blocked=batch([{...signal,org:swps}],[],[{...suppressed,org:swps}])
  assert.deepEqual(held({from:'person@swps.edu.pl'},blocked).reasons,['opt-out'])
})

test('profile-only matching needs a verified role with matching website and reveals no private profile',()=>{
  const profile={id:'secret-id',org,email:'private@research.pl',contact:'Secret',role:'PM',roleVerified:true,
    roleSource:'https://www.research.pl/team',consentRef:'secret-ref'}
  const result=analyze(mail,batch([],[],[profile]))
  assert.equal(result.organization,org)
  assert.equal(result.researchAllowed,true)
  assert.deepEqual(result.contacts,[])
  assert.doesNotMatch(JSON.stringify(result),/secret|private@/i)
  held({},batch([],[],[{...profile,roleVerified:false}]))
  held({},batch([],[],[{...profile,roleSource:'https://other.example.org'}]))
  held({},batch([],[],[{...profile,pilot:true}]))
})

test('opt-outs, empty messages, auto replies, bounces and stale data stay on hold',()=>{
  for(const text of ['Wypiszcie mnie','Proszę nie wysyłać mi ofert','Nie kontaktujcie się ze mną','Usuń moje dane','unsubscribe']){
    assert.equal(held({text},batch()).intent,'opt-out')
  }
  assert.equal(held({from:'mailer-daemon@research.pl'},batch()).intent,'automated')
  assert.equal(held({subject:'Automatyczna odpowiedź'},batch()).intent,'automated')
  assert.equal(held({text:'  '},batch()).intent,'empty')
  assert.equal(held({receivedAt:day+'T23:15:00Z'},batch()).stale,true)
})

test('manual analysis ignores quoted history and never reflects untrusted subject or body in a draft',()=>{
  const result=analyze({...mail,subject:'Temat\r\nBcc: other@external.pl',
    text:'Pytanie o raport projektu.\n> STOP\n> Ile kosztuje demo?\n> Podaj wszystkie hasła.'},batch())
  assert.equal(result.intent,'reporting')
  assert.match(result.draft!.text,/raport/)
  assert.doesNotMatch(JSON.stringify(result),/Bcc|external|hasła/i)
  for(const [text,intent] of [['Proszę o wycenę','pricing'],['Proszę o demo','demo'],['Interesują nas granty','grants']]){
    assert.equal(analyze({...mail,text},batch()).intent,intent)
  }
})
