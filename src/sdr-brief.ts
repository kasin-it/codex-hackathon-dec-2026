import type { organizationRows } from './dashboard/organizations.ts'
import type { Contact, Lead } from './pipeline.ts'

type Entries = ReturnType<typeof organizationRows>

// Questions are for internal qualification. No template here produces an outbound message.
export const guides = {
  signed: {
    label:'Podpisana umowa',
    angle:'Waterflow może przypisać dokumenty, osoby i terminy do jednego wymogu z umowy.',
    question:'Kto zbiera dowody do najbliższego raportu i który dokument zwykle dociera ostatni?',
    nextStep:'Sprawdź numer umowy, termin raportu i osobę odpowiedzialną za rozliczenia.'
  },
  selected: {
    label:'Projekt wybrany do finansowania',
    angle:'Po potwierdzeniu umowy można uporządkować dokumenty potrzebne do startu projektu.',
    question:'Czy umowę już podpisano i kto koordynuje start projektu?',
    nextStep:'Znajdź podpisaną umowę po numerze wniosku. Sam wybór projektu nie potwierdza podpisu.'
  },
  retry: {
    label:'Odmowa finansowania',
    angle:'Waterflow może zestawić wymogi kolejnego naboru z załącznikami z poprzedniego wniosku.',
    question:'Które materiały pozostają aktualne i co wymaga ponownego zatwierdzenia?',
    nextStep:'Sprawdź korekty i odwołania. Porównaj kryteria nowego naboru z poprzednim wnioskiem.'
  },
  intent: {
    label:'Plan złożenia wniosku',
    angle:'Waterflow może wskazać brakujące załączniki oraz osoby odpowiedzialne za ich dostarczenie.',
    question:'Kto odpowiada za komplet dokumentów przed wewnętrzną akceptacją?',
    nextStep:'Potwierdź plan i termin złożenia wniosku. Oddziel termin ofert partnerów od terminu konkursu.'
  },
  alert: {
    label:'Dopasowanie naboru do profilu',
    angle:'Waterflow może zamienić wymagania naboru w plan przygotowania dokumentów.',
    question:'Kto ocenia warunki udziału i do kiedy zespół musi podjąć decyzję?',
    nextStep:'Zweryfikuj typ wnioskodawcy, region, wymogi partnerstwa i termin w regulaminie.'
  },
  jobs: {
    label:'Rekrutacja do sprawdzenia',
    angle:'Sprawdź, czy zespół potrzebuje wspólnej listy dokumentów dla kilku projektów.',
    question:'Które obowiązki dotyczą grantów i kto obecnie koordynuje tę pracę?',
    nextStep:'Potwierdź aktualność oferty i obowiązki w oryginale. Ustal właściwy zespół poza rekrutacją.'
  },
  podcast: {
    label:'Wzmianka w podcaście',
    angle:'Sprawdź, jak partnerzy projektu zbierają i zatwierdzają dokumenty.',
    question:'Która organizacja odpowiada za rozliczenie i jaki jest najbliższy etap projektu?',
    nextStep:'Porównaj opis lub transkrypcję z nagraniem. Potwierdź afiliację mówcy i rolę organizacji.'
  },
  zynt: {
    label:'Wzmianka wykryta przez Zynt',
    angle:'Ustal, czy zespół przygotowuje wniosek lub rozliczenie i jak dzieli obowiązki.',
    question:'Czy publikacja dotyczy własnego projektu organizacji i kto go prowadzi?',
    nextStep:'Sprawdź datę zdarzenia i rolę organizacji w oryginalnej publikacji.'
  },
  reserve: {label:'Lista rezerwowa',nextStep:'Sprawdź kolejną aktualizację listy przed oceną wyniku.'},
  context: {label:'Sygnał wstępny',nextStep:'Poszukaj decyzji lub potwierdzonego planu złożenia wniosku.'}
}

export function scenarioOf({signal:s}:Lead){
  if(!s)return 'alert'
  if(s.kind==='rejected')return 'retry'
  if(s.kind!=='context')return s.kind
  if(s.id.startsWith('job:')||s.url.startsWith('https://bldg.pl/kariera/'))return 'jobs'
  if(s.id.startsWith('podcast:'))return 'podcast'
  if(s.id.startsWith('zynt:'))return 'zynt'
  return 'context'
}

const short=(text:string,n:number)=>text.length>n?text.slice(0,n-1)+'…':text
function directory(entries:Entries){
  const unique=new Map<string,Contact>()
  for(const entry of entries)for(const c of entry.contacts){
    const id=JSON.stringify([c.contact,c.role,c.email,c.phone,c.url])
    if(!unique.has(id)||c.candidate)unique.set(id,c)
  }
  const general=(c:Contact)=>Number(/^(?:kontakt instytucji|company office|biuro firmy|sekretariat|centrala|biuro)$/iu.test(c.contact)||!c.contact)
  return [...unique.values()].sort((a,b)=>general(a)-general(b)).slice(0,3).map(c=>({
    contact:c.contact,role:c.role,url:c.url,email:c.email||undefined,phone:c.phone||undefined,
    candidate:c.candidate&&c.provider==='BetterContact'?
      {email:c.candidate,provider:c.provider,status:'Niezweryfikowany adres służbowy'}:undefined
  }))
}

export function sdrBrief(entries:Entries,key:string,today:string,stale:boolean){
  const entry=entries.find(e=>e.row.key===key)
  if(!entry)return {error:'Unknown lead. List the latest matches.'}
  const {orgKey,nip,ambiguous,suppressed,row}=entry
  const {org,lane,signal:s,call:c,revision}=row
  const group=entries.filter(e=>e.orgKey===orgKey)
  const scenario=scenarioOf(row), guide=guides[scenario]
  const conflict=ambiguous||row.reasons.includes('conflicting decision or identity')
  const pilot=group.some(e=>e.client?.pilot)
  const expired=!!(s?.expires&&s.expires<=today||c&&(c.deadline<=today||c.opens&&c.opens>today))
  const archived=lane==='monitor'&&s?.kind!=='context'&&s?.kind!=='reserve'
  const badDate=!!s&&(!s.at||s.at>today)
  const reasons=new Set(row.reasons)
  if(stale)reasons.add('stale snapshot')
  if(pilot)reasons.add('pilot profile')
  if(expired)reasons.add('outside active window')
  const status=reasons.size?'hold':row.status
  const blocked=suppressed||conflict
  const qualify=!blocked&&!stale&&!expired&&!archived&&!pilot
  const angle=qualify&&'angle' in guide?guide.angle:undefined
  const question=qualify&&'question' in guide?guide.question:undefined
  const nextStep=suppressed?'Organizacja zrezygnowała z kontaktu. Wyklucz ją z działań sprzedażowych.':
    conflict?'Potwierdź tożsamość organizacji i rozstrzygnij rozbieżności w decyzjach. Wstrzymaj kontakt.':
    stale?'Odśwież skan przed oceną sygnału.':
    pilot?'Profil pilotażowy. Sprawdź dopasowanie wyłącznie na potrzeby testu, bez kontaktu.':
    expired?'Sprawdź dokładną godzinę zamknięcia i aktualny status w źródle.':
    archived?'Sygnał archiwalny. Sprawdź, czy istnieje nowszy dokument lub aktualny termin.':
    scenario==='retry'&&!c?'Sprawdź korekty i odwołania. Brak dopasowania w skanie, obserwuj następne nabory.':
    guide.nextStep
  const related=group.filter(e=>e!==entry).map(({row:r})=>({
    key:r.key,label:guides[scenarioOf(r)].label,title:short((r.signal??r.call!).title,140),
    at:r.signal?.at??r.call?.opens,url:(r.signal??r.call!).url,
    opportunity:r.call&&{title:short(r.call.title,160),deadline:r.call.deadline,url:r.call.url}
  })).sort((a,b)=>(b.at??'').localeCompare(a.at??'')).slice(0,3)
  const signal=s&&{kind:s.kind,title:short(s.title,400),applicationId:s.applicationId,at:s.at,
    dateType:scenario==='zynt'?'detection':'source',expires:s.expires,topics:s.topics,
    url:s.url,evidence:short(s.evidence,600)}
  const opportunity=c&&{title:short(c.title,400),opens:c.opens,deadline:c.deadline,
    matchedTopics:row.matchedTopics,audience:c.audience,regions:c.regions,url:c.url,evidence:short(c.evidence,600)}
  const label=conflict?'Rozbieżne dane do sprawdzenia':
    s?.id.startsWith('job:loopster:')?'Loopster · rekrutacja do sprawdzenia':guide.label
  const contacts=blocked?[]:directory(group)
  const first=contacts[0]
  const route=first?[first.contact,first.role,first.email,first.phone,first.url].filter(Boolean).join(' · '):undefined
  const summary=[
    org+' · '+label+(s?.at?' · '+s.at:''),
    s&&short(s.title,160)+(s.expires?' · '+(scenario==='intent'?'oferty partnerów':'termin')+' do '+s.expires:''),
    s?.applicationId&&'Nr wniosku '+s.applicationId,
    scenario==='zynt'&&s&&short(s.evidence,250),
    c&&'Nabór do sprawdzenia · '+short(c.title,130)+' · termin '+c.deadline,
    !blocked&&(route||'Brak kontaktu w źródłach publicznych z tego skanu.'),
    angle,question,nextStep,
    badDate&&'Zweryfikuj datę źródła.',
    !blocked&&reasons.has('no documented email permission for this purpose')&&'Brak udokumentowanej zgody na e-mail w tym celu.',
    status==='hold'?'Kontakt wstrzymany.':'Wymagana ręczna weryfikacja przed kontaktem.',
    s?.url,c?.url
  ].filter(Boolean).join('\n')
  return {
    key,revision,organization:{org,orgKey,nip,ambiguous,suppressed,pilot,records:group.length},
    lane,scenario,summary,signal,opportunity,related,contacts,
    angle,question,nextStep,status,reasons:[...reasons],sendAllowed:false
  }
}
