import { z } from 'zod'
import type { Queue } from '../dashboard/render.ts'
import { organizationRows } from '../dashboard/organizations.ts'
import { digest, warsawDay } from '../pipeline.ts'
import { matchesOrg, normalize } from '../normalize.ts'
import { sdrBrief } from '../sdr-brief.ts'

export type InboundInput={id:string,from:string,to:string,subject:string,text:string,receivedAt:string}
export type InboundAnalysis=ReturnType<typeof analyze>
type Entries=ReturnType<typeof organizationRows>

// These domains identify institutions in our source adapters. Mail headers
// alone never prove a person's identity, project assignment or consent.
const institutions=new Map([
  ['swps.pl','Uniwersytet SWPS'],['swps.edu.pl','Uniwersytet SWPS'],
  ['pcss.pl','Poznańskie Centrum Superkomputerowo-Sieciowe'],
  ['civitas.edu.pl','Uniwersytet Civitas'],['uwb.edu.pl','Uniwersytet w Białymstoku'],
  ['lukasiewicz.gov.pl','Sieć Badawcza Łukasiewicz']
])
const shared=/^(?:(?:gmail|googlemail|outlook|hotmail|live|yahoo|icloud|protonmail|proton|gmx|aol|mail|fastmail|tuta|tutanota|me|msn|zoho|yandex|wp|onet|interia|o2|gazeta|op|poczta|autograf|buziaczek|go2|tlen|int|vp|spoko)\.|(?:edu|gov|com)\.pl$|(?:resend\.dev|waterflow\.app)$)/i
const address=z.email()
const emailDomain=(email?:string)=>email&&address.safeParse(email).success?email.split('@')[1].toLowerCase():''
function host(url?:string){
  const u=url&&URL.parse(url)
  return u&&u.protocol==='https:'&&!u.username&&!u.password?u.hostname.replace(/^www\./,''):''
}

const responses={
  reporting:['Rozliczenie lub raport','Możemy pokazać, jak dla jednego wymogu z umowy przypisać dokumenty, terminy i osoby odpowiedzialne.','Kiedy przypada najbliższy raport i które dokumenty najtrudniej zebrać?'],
  application:['Przygotowanie wniosku','Możemy pomóc uporządkować załączniki do wniosku i podzielić zadania między partnerów.','Którego naboru dotyczy wniosek i do kiedy trzeba skompletować dokumenty?'],
  grants:['Poszukiwanie finansowania','Możemy wspólnie sprawdzić wymagania najbliższych naborów dla Państwa projektu.','Jaki jest cel projektu i kto będzie składał wniosek?'],
  pricing:['Pytanie o cenę','Żeby przygotować adekwatną wycenę, potrzebujemy informacji o skali pracy zespołu.','Ile projektów prowadzą Państwo równolegle i ile osób koordynuje dokumenty?'],
  demo:['Prezentacja Waterflow','Możemy pokazać Waterflow na przykładzie jednego projektu, od listy dokumentów po gotowość do raportu.','Czy bardziej interesuje Państwa przygotowanie wniosku, czy rozliczenie projektu?'],
  general:['Pytanie o Waterflow','W Waterflow można sprawdzić, których dokumentów brakuje, kto je przygotowuje i do kiedy.','Na jakim etapie projektu potrzebują Państwo wsparcia?']
} as const

function classify(input:InboundInput){
  // Ignore ordinary quoted replies, including our own opt-out footer.
  const body=input.text.split(/^[ \t]*(?:>|-{2,}[ \t]*(?:original message|wiadomość oryginalna)|on .+ wrote:|w dniu .+ (?:pisze|napisała?):)/im,1)[0].trim()
  const text=normalize(input.subject+' '+body).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
  if(/\b(?:unsubscribe|opt out|remove me|do not (?:email|contact)|stop|wypisz\w*|wypisa\w*|rezygnuje\w*|zaprzestanie kontaktu|usun\w* (?:mnie|moje|nas|moj|nasz)|wycofuje zgode|nie (?:pisz\w*|wysyl\w*|kontakt\w*|chc\w* otrzymywac|wyrazam zgody|jest\w* zainteresowan\w*))\b/.test(text))return 'opt-out'
  if(/^(?:mailer-daemon|postmaster|no-?reply|do-?not-?reply)(?:@|[+._-])/i.test(input.from)||input.from.toLowerCase()===input.to.toLowerCase()||
    /\b(?:auto(?:matic)? (?:reply|response)|autoreply|out of (?:the )?office|poza biurem|na urlopie|autoresponder|automatyczna odpowiedz|odpowiedz automatyczna|delivery status notification|mail delivery failed|undeliverable|niedostarczon\w*)\b/.test(text))return 'automated'
  if(!body)return 'empty'
  if(/\b(?:wycen\w*|cennik\w*|cen[aye]|ile kosztuje|pricing|price|quote)\b/.test(text))return 'pricing'
  if(/\b(?:demo|prezentacj\w*|pokaz\w*|demonstration)\b/.test(text))return 'demo'
  if(/\b(?:rozlicz\w*|raport\w*|sprawozdan\w*|report\w*|settlement)\b/.test(text))return 'reporting'
  if(/\b(?:wnios\w*|zalacznik\w*|aplikacj\w*|application|proposal)\b/.test(text))return 'application'
  if(/\b(?:grant\w*|nabor\w*|dofinansowan\w*|fundusz\w*|funding|erasmus)\b/.test(text))return 'grants'
  return 'general'
}

function resolve(domain:string,batch:Queue){
  const entries=organizationRows(batch.rows,batch.data.clients)
  const known=institutions.get(domain)
  const matches=new Map<string,{organization:string,source?:string}>()
  let ambiguous=false,suppressed=false,pilot=false
  const domainMatches=(email?:string)=>emailDomain(email)===domain
  const belongs=(name:string)=>known&&normalize(name)===normalize(known)
  const remember=(key:string,name:string,url?:string)=>{
    if(!matches.has(key)||url)matches.set(key,{organization:name,source:url})
  }
  for(const [index,entry] of entries.entries()){
    const {row,orgKey}=entry
    // Detect collisions even when organizationRows suppressed the directory.
    // Only the sanitized entries are ever exposed to the caller.
    const contact=batch.rows[index].directory.find(c=>domainMatches(c.email))
    if(!contact&&!belongs(row.org))continue
    ambiguous ||= entry.ambiguous||!!contact&&!entry.contacts.includes(contact)&&!entry.suppressed
    suppressed ||= entry.suppressed
    remember(orgKey,known&&belongs(row.org)?known:row.org,contact?.url)
  }
  // Verified work profiles may exist even without a current grant signal.
  // Never project the configured address, role or consent into the brief.
  for(const p of batch.data.clients){
    const emailMatch=domainMatches(p.email)
    if(!emailMatch&&!belongs(p.org))continue
    if(p.permission==='opted-out')suppressed=true
    if(!belongs(p.org)&&!(p.roleVerified&&emailMatch&&host(p.roleSource)===domain))continue
    const linked=entries.filter(e=>e.client===p||matchesOrg({nip:e.nip,org:e.row.org},p))
    if(!linked.length)remember(digest(p.nip?['nip',p.nip]:['name',normalize(p.org)]),p.org)
    for(const entry of linked)remember(entry.orgKey,entry.row.org)
    pilot ||= !!p.pilot
  }
  const [orgKey,match]=matches.entries().next().value??[]
  const group=entries.filter(e=>e.orgKey===orgKey)
  suppressed ||= group.some(e=>e.suppressed)
  pilot ||= group.some(e=>e.client?.pilot)
  ambiguous ||= matches.size>1||group.some(e=>e.ambiguous||e.row.reasons.includes('conflicting decision or identity'))
  return {orgKey,match,group,ambiguous,suppressed,pilot}
}

function context(group:Entries,day:string,stale:boolean){
  const date=({row}:Entries[number])=>row.signal?.at??row.call?.opens??''
  group.sort((a,b)=>date(b).localeCompare(date(a))||a.row.key.localeCompare(b.row.key))
  const account=group.length?sdrBrief(group,group[0].row.key,day,stale):undefined
  const signals=group.slice(0,6).map(({row})=>{
    const {signal,call}=row,source=signal??call!
    return {key:row.key,kind:signal?.kind??'alert',lane:row.lane,title:source.title.slice(0,240),
      date:signal?.at??call?.opens,detected:signal?.id.startsWith('zynt:')??false,
      url:source.url,evidence:source.evidence.slice(0,360),
      opportunity:call&&{title:call.title.slice(0,240),deadline:call.deadline,url:call.url}}
  })
  return {signals,contacts:account?.contacts??[]}
}

export function analyze(input:InboundInput,batch:Queue|null){
  const domain=emailDomain(input.from)
  const intent=classify(input)
  const received=new Date(input.receivedAt)
  const day=Number.isFinite(received.getTime())?warsawDay(received):''
  return reviewInquiry(domain,intent,batch,day)
}

export type Intent=ReturnType<typeof classify>
export function reviewInquiry(domain:string,intent:Intent,batch:Queue|null,day=warsawDay()){
  const reasons:string[]=[]
  const stale=!day||!!batch&&batch.day<day
  let nextStep='Potwierdź nadawcę, jego rolę i zakres pytania przed odpowiedzią.'
  if(intent==='opt-out'){
    reasons.push('opt-out')
    nextStep='Przekaż rezygnację do rejestru wykluczeń. Nie kontaktuj się z nadawcą.'
  }else if(intent==='automated'){
    reasons.push('automated message')
    nextStep='Sprawdź, czy to zwrotka lub automatyczna odpowiedź. Nie odpowiadaj.'
  }else if(intent==='empty'){
    reasons.push('empty body')
    nextStep='Brak tekstu wiadomości. Sprawdź oryginał ręcznie.'
  }else if(!domain||shared.test(domain)){
    reasons.push('unverified domain')
    nextStep='Ustal organizację i rolę nadawcy niezależnie od treści maila.'
  }else if(!batch){
    reasons.push('no snapshot')
    nextStep='Sprawdź dostępność wyników skanu.'
  }
  const account=!reasons.length&&batch?resolve(domain,batch):undefined
  if(account?.suppressed){
    reasons.push('opt-out')
    nextStep='Organizacja wycofała zgodę na kontakt. Przekaż sprawę do ręcznej weryfikacji.'
  }else if(account?.ambiguous||account&&!account.match){
    reasons.push(account.ambiguous?'ambiguous domain':'unknown domain')
    nextStep='Potwierdź powiązanie domeny z konkretną organizacją w niezależnym źródle.'
  }else if(account?.pilot){
    reasons.push('pilot profile')
    nextStep='Profil pilotażowy. Przejrzyj dane wewnętrznie, bez kontaktu.'
  }else if(account&&stale){
    reasons.push('stale snapshot')
    nextStep='Odśwież skan przed oceną sprawy.'
  }
  const identified=account&&!account.suppressed&&!account.ambiguous?account:undefined
  const group=identified?.group??[]
  const {signals,contacts}=context(group,day,stale)
  const organization=identified?.match?.organization
  const guide=Object.hasOwn(responses,intent)?responses[intent as keyof typeof responses]:undefined
  const researchAllowed=!!organization&&reasons.length===0
  const question=researchAllowed?guide?.[2]:undefined
  // Replies use the sender's topic, never interpolate their words, a directory
  // contact, a third-party project name or an inferred grant outcome.
  const draft=researchAllowed&&guide?{
    subject:'Re: '+guide[0],
    text:['Dzień dobry,','Dziękujemy za wiadomość. '+guide[1],guide[2],'Pozdrawiamy\nZespół Waterflow Labs'].join('\n\n')
  }:undefined
  const sources=[...new Set([identified?.match?.source,...signals.flatMap(s=>[s.url,s.opportunity?.url]),...contacts.map(c=>c.url)].filter((url):url is string=>!!url))]
  const summary=[
    organization?'Domena powiązana z organizacją · '+organization:'Brak potwierdzonego dopasowania organizacji.',
    guide&&'Prawdopodobny temat · '+guide[0],
    signals[0]&&'Ostatni sygnał w skanie · '+signals[0].title+' · '+signals[0].url,
    nextStep,question,
    'Wysyłka wyłączona. Wiadomość nie potwierdza zgody marketingowej.'
  ].filter(Boolean).join('\n')
  return {domain,organization,orgKey:identified?.orgKey,intent,summary,nextStep,question,draft,
    researchAllowed,reasons,sendAllowed:false as const,status:researchAllowed?'review' as const:'hold' as const,
    contacts,signals,signalCount:group.length,sources,stale} as const
}
