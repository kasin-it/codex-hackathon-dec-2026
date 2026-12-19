import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { callSchema, signalSchema, warsawDay } from './pipeline.ts'

const scan = z.object({
  mode:z.literal('live'), day:z.iso.date(), created:z.iso.datetime(),
  counts:z.record(z.string(),z.int().nonnegative()), failed:z.array(z.string()),warnings:z.array(z.string()).default([]),
  data:z.object({ signals:z.array(signalSchema), calls:z.array(callSchema) }),
})

const decisions = [
  ['Erasmus+ KA220-HED 2026','https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf'],
  ['NCBR FERS 01.05','https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5'],
  ['NCBR Ścieżka SMART','https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110'],
]
const register='https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/'
const callsIndex='https://funduszeeuropejskie.gov.pl/aktualne-nabory/'
const erasmus='https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf'
const intent = [
  ['tarnow','Powiat Tarnowski','https://powiattarnowski.pl/starostwo/','Do 10 wpisów z wyszukiwarki WordPress o naborze partnera'],
  ['dabrowa','Powiat Dąbrowski','https://samorzad.gov.pl/web/powiat-dabrowski/','Do 3 ogłoszeń z aktualności i załączone warunki naboru partnera'],
  ['careers','BLDG','https://bldg.pl/kariera/','Do 5 ogłoszeń o pracę. Obowiązki grantowe uzasadniają dalsze sprawdzenie organizacji'],
]

// Only publish official XLSX paths and notice slugs produced by the adapters.
const workbook = /^https:\/\/funduszeeuropejskie\.gov\.pl\/wp-content\/uploads\/\d{4}\/\d{2}\/[\w-]+\.xlsx$/
const link = (label:string,url:string) => '['+label+']('+url+')'

export function sourceReport(raw:unknown, today=warsawDay(), interrupted=false) {
  const {day,created,counts,failed,warnings,data}=scan.parse(raw)
  // collect() appends automatic batches after manual records in this exact order.
  const {decisions:d=0,signed:s=0,intent:i=0,calls:c=0,jobs:j=0,podcasts:p=0}=counts
  const offset=data.signals.length-d-s-i-j-p-(counts.loopster??0)-(counts.zynt??0)
  if(offset<0||c>data.calls.length) throw Error('Niespójne liczniki skanu')
  const results=data.signals.slice(offset,offset+d)
  const agreements=data.signals.slice(offset+d,offset+d+s)
  const notices=data.signals.slice(offset+d+s,offset+d+s+i)
  const extra=data.signals.slice(offset+d+s+i)
  const calls=data.calls.slice(data.calls.length-c)
  const eligible=calls.filter(r=>r.deadline>day&&(!r.opens||r.opens<=day))
  const old=[...results,...agreements,...notices].filter(r=>
    ['selected','signed','intent'].includes(r.kind)&&r.at&&!r.expires&&Date.parse(day)-Date.parse(r.at)>90*86_400_000)
  const time=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',timeStyle:'medium'}).format(new Date(created))
  const status=(key:string,n:number)=>{
    const adapter=key.split('.')[0]
    if([...failed,...warnings].some(k=>k===adapter||k===key))return n?'Częściowy wynik':'Błąd pobrania'
    if(counts[adapter]===undefined)return 'Brak pomiaru'
    return n?'Pobrano':'Brak wyników'
  }
  const lines=[
    '# Waterflow · źródła sygnałów','',
    'Skan z **'+day+'** o '+time+' czasu warszawskiego. Liczba zgłoszonych błędów źródeł — **'+failed.length+'**.',
  ]
  if(day!==today)lines.push('**Skan z innego dnia. Uruchom pobieranie ponownie.**')
  if(interrupted)lines.push('**Nowszy skan nie zapisał wyniku. Poniżej poprzedni odczyt.**')
  lines.push('','Wyniki obejmują tylko wskazane dokumenty i strony. Liczymy rekordy przed łączeniem wniosków z umowami. Jedna organizacja może wystąpić wielokrotnie.',
    '','## Wyniki konkursów','','| Lista | Wnioski | Wybrane | Odrzucone | Rezerwa | Odczyt |','|---|---:|---:|---:|---:|---|')
  for(const [name,url] of [...decisions,['Razem','']]){
    const rows=results.filter(r=>!url||r.url.split('#')[0]===url)
    const n=(kind:string)=>rows.filter(r=>r.kind===kind).length
    lines.push('| '+[url?link(name,url):name,rows.length,n('selected'),n('rejected'),n('reserve'),status('decisions',rows.length)].join(' | ')+' |')
  }
  const file=agreements[0]?.url
  const edition=file?.match(/525_Umowy_pelna_lista_(\d{4}_\d{2}_\d{2})/)?.[1].replaceAll('_','-')
  const fileLink=file&&edition&&workbook.test(file)?link('Umowy na '+edition,file):link('Rejestr umów',register)
  const signedBy=(program:string)=>agreements.filter(r=>r.applicationId?.startsWith(program+'-')).length
  lines.push('','Wybór projektu wymaga osobnego sprawdzenia podpisu. Trzy listy PDF dotyczą konkretnych rund. Po zmianie dokumentu trzeba sprawdzić układ tabeli i liczbę wierszy.',
    '','## Umowy, nabory i sygnały z rynku','','| Źródło | Rekordy | Zakres | Odczyt |','|---|---:|---|---|',
    '| '+fileLink+' | '+s+' | FENG 01.01 — '+signedBy('FENG.01.01')+', FERS 01.05 — '+signedBy('FERS.01.05')+'. Jeden wpis na numer projektu | '+status('signed',s)+' |')
  for(const [key,name,pattern] of [['national','Nabory krajowe',/krajow|og[oó]lnopolsk/i],['regional','Nabory regionalne',/regionaln/i]] as const){
    const files=calls.map(r=>r.evidence.split(' | ')[0]).filter(v=>workbook.test(v)&&pattern.test(v))
    lines.push('| '+link(name,files[0]??callsIndex)+' | '+files.length+' | Arkusz Funduszy Europejskich po filtrach | '+status('calls.'+key,files.length)+' |')
  }
  const forms=calls.filter(r=>r.url===erasmus).length
  lines.push('| '+link('Erasmus+ KA220-HED 2027',erasmus)+' | '+forms+' | I runda, termin z pierwszej strony formularza | '+(day>'2027-12-31'?'Poza okresem':status('calls.erasmus',forms))+' |')
  for(const [key,name,base,scope] of intent){
    const urls=notices.map(r=>r.url).filter(u=>u.startsWith(base)&&/^[a-z0-9-]+\/?$/.test(u.slice(base.length)))
    const links=[...new Set(urls)].map((url,index)=>link(name+(urls.length>1?' '+(index+1):''),url))
    lines.push('| '+(links.join(', ')||link(name,base))+' | '+urls.length+' | '+scope+' | '+status('intent.'+key,urls.length)+' |')
  }
  for(const [feed,name,url,match] of [
    ['jobs.lukasiewicz','Sieć Łukasiewicz','https://lukasiewicz.gov.pl/kariera/','lukasiewicz.gov.pl'],
    ['jobs.grantera','Grantera','https://grantera.pl/kariera/','grantera.pl'],
    ['jobs.system4','4system','https://polska.4system.com/kariera.html','polska.4system.com'],
    ['jobs.mdotacje','mdotacje','https://mdotacje.pl/kariera/','mdotacje.pl'],
    ['podcasts.radio','Radio Naukowe','https://radionaukowe.pl/?s=grant','radionaukowe.pl'],
    ['podcasts.pcss','PCSS Talks','https://www.pcss.pl/podcast/','www.pcss.pl'],
  ]){
    const n=extra.filter(r=>{const host=new URL(r.url).hostname;return host===match||host.endsWith('.'+match)}).length
    const scope=feed==='podcasts.radio'?'Wypowiedzi gości w transkrypcjach':feed==='podcasts.pcss'?'Opisy wydawcy i transkrypcje automatyczne ('+(counts.podcastTranscribed??0)+')':'Oferty pracy dotyczące grantów'
    lines.push('| '+[link(name,url),n,scope,status(feed,n)].join(' | ')+' |')
  }
  if(counts.zynt!==undefined)lines.push('| [Zynt](zynt.md) | '+counts.zynt+' | Sygnały sprawdzone: '+counts.zyntReceived+', wpisy organizacji: '+counts.zyntTimeline+'. Tylko do obserwacji | '+(warnings.some(w=>w.startsWith('zynt.'))?'Niepełne dane':'Pobrano')+' |')
  lines.push('','Kontakty z katalogów publicznych i [RAD-on](https://radon.nauka.gov.pl/opendata/polon/institutions) — '+(counts.contacts??0)+'. Wymagają sprawdzenia roli. Liczba ostrzeżeń dotyczących dodatkowych źródeł — '+warnings.length+'.')
  lines.push('','W dniu skanu **'+eligible.length+' z '+c+'** naborów spełniało warunek dat. Pomijamy nabory przed startem i od dnia zamknięcia. Trzeba jeszcze sprawdzić typ wnioskodawcy, temat oraz region.',
    '','**Starsze sygnały — '+old.length+'.** Liczymy informacje o wyborze, podpisaniu umowy lub planie złożenia wniosku sprzed ponad 90 dni bez terminu ważności. Po sprawdzeniu nowszych wersji wniosku [reguły kolejki](../src/pipeline.ts) kierują takie zdarzenia do obserwacji.',
    '','[Wykaz naborów]('+callsIndex+') i [rejestr podpisanych umów]('+register+') mogą publikować nowe arkusze. Sprawdź datę pliku. Brak wyników może oznaczać brak pasujących wpisów lub zmianę układu strony.',
    '','## Poza automatycznym pobieraniem','',
    '- Tabele pomijają dane wprowadzone ręcznie. Liczba dodatkowych sygnałów — '+offset+', liczba dodatkowych naborów — '+(data.calls.length-c)+'.',
    '- Pozostałe podcasty, webinary i dodatkowe oferty pracy można dodać przez [import treści](../src/imports/README.md).',
    '- Skan lokalny nie wykorzystuje limitów pilotażu. Harmonogram na Vercelu pobiera oferty z [Loopster](loopster.md) i sprawdza brakujące adresy służbowe przez BetterContact.',
    '','## Aktualizacja','','Uruchom w katalogu projektu. Po niepełnym skanie raport pokazuje wyniki częściowe.','',
    '```sh','npm run gtm -- scan','node src/source-report.ts > docs/Waterflow-zrodla.md','```','')
  return lines.join('\n')
}

if(import.meta.main){
  const dir=process.env.WATERFLOW_DIR||'.waterflow'
  const read=(name:string)=>readFileSync(join(dir,name),'utf8')
  const id=read('latest-live-run').trim()
  const partial=existsSync(join(dir,'partial.json'))?JSON.parse(read('partial.json')):undefined
  const batch=partial?.scanId===id?partial:JSON.parse(read('current.json'))
  process.stdout.write(sourceReport(batch,warsawDay(),batch.scanId!==id))
}
