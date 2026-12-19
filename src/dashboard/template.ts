import { guideHTML, guideCSS, guideJS } from './guide.ts'
import { navHTML, navCSS, navigationJS } from './navigation.ts'
import { mailHTML, mailCSS, mailJS } from './mail.ts'
import { inter } from './inter.ts'
import { mapHTML, mapCSS } from './pipeline-map.ts'
import { signalHTML, signalCSS, signalJS } from './signals.ts'
import { leadHTML, leadCSS, leadJS } from './leads.ts'
import { vendorHTML, vendorCSS, vendorJS } from './vendors.ts'

export const template=String.raw`<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
<title>Sygnały grantowe · Waterflow</title>
<style>
${inter}
body{margin:0;background:#F4F5F7}
*{box-sizing:border-box}
a{color:#0B5FD6}a:hover{color:#0848A6}
.t{width:100%;border-collapse:separate;border-spacing:0;overflow:clip}
.t th,.t td{border-bottom:1px solid #E5E7EB;text-align:left;vertical-align:top}
.t tbody tr:last-child td{border-bottom:none}
.lk{all:unset;cursor:pointer;font-weight:600;color:#111827;line-height:1.35}
.lk:hover{color:#0B5FD6;text-decoration:underline}
a.tile{display:block;color:inherit;text-decoration:none;transition:box-shadow .15s}
a.tile:hover{box-shadow:0 0 0 2px #0B5FD6;color:inherit}
a.tile:focus-visible{outline:2px solid #0B5FD6;outline-offset:2px}
.go{display:inline-block;margin-top:4px;font-size:11px;font-weight:600;color:#0B5FD6}
button:focus-visible,.lk:focus-visible{outline:2px solid #0B5FD6;outline-offset:2px}
[hidden]{display:none!important}
.i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.sources summary{display:flex;gap:8px;align-items:center;list-style:none}
.sources summary::-webkit-details-marker{display:none}
.sources[open] summary .i{transform:rotate(180deg)}
#scanHint:empty{display:none}
.sourceSheet{position:absolute;z-index:5;right:var(--gap);top:63px;color:var(--ink);width:min(485px,calc(100vw - 24px));background:white;border:1px solid var(--line);border-radius:20px;padding:21px;box-shadow:0 12px 44px #13202d30;max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain}
.sourceSheet h2{font-size:20px}
.sourceSheet p,.sourceSheet small{font-size:12px;font-weight:500;color:var(--sub);margin-top:5px}
#scan{padding-bottom:18px;border-bottom:1px solid var(--line);margin-bottom:18px}
#scan h3{margin-top:15px;font-size:16px;letter-spacing:-.02em;color:var(--status)}
[data-tone=running]{--status:#176391}
[data-tone=complete]{--status:#0b7560}
[data-tone=warning]{--status:#915100}
[data-tone=failed]{--status:#ab3e4c}
[data-tone=disabled],[data-tone=waiting]{--status:#54687d}
#stages{list-style:none;padding:0;display:grid;gap:14px;margin-top:16px}
#stages li{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:2px 8px;align-items:baseline;font-size:13px;overflow-wrap:anywhere}
#stages .i{width:17px;height:17px;align-self:start;margin-top:1px;color:var(--status)}
#stages small{grid-column:2/-1;margin:0}
#stages .stageState{text-align:right;font-size:12px;color:var(--status);font-weight:680}
#stages progress{grid-column:2/-1;height:6px;margin-top:4px;width:100%;accent-color:var(--blue);border:0;border-radius:4px;overflow:hidden;background:#e0eaf3}
#stages progress::-webkit-progress-bar{background:#e0eaf3}
#stages progress::-webkit-progress-value{background:var(--blue)}
#stages progress::-moz-progress-bar{background:var(--blue)}
#checkStatus{margin-top:9px}
#checkStatus[data-error=true]{color:#ab3e4c}
#saved h3{font-size:16px;margin-top:12px}
#sources{margin:12px 0}
#sources p{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)}
#sources p b{margin-left:10px;color:var(--ink);white-space:nowrap}
#sources h4{margin:15px 0 0;font-size:13px}
#banner{padding:8px 20px;background:#fff2d6;color:#774000;overflow-wrap:anywhere;max-height:20vh;overflow:auto}

:root{--ink:#111827;--sub:#4B5563;--line:#E5E7EB;--blue:#0B5FD6;--gap:12px}
body{font:14px Inter,system-ui,sans-serif;color:var(--ink)}
button,select,input{font:inherit}
button,summary,select{cursor:pointer}
button:disabled{cursor:default}
section,h2,h3{scroll-margin:20px}
body>header{background:#fff;border-bottom:1px solid var(--line);position:relative;z-index:5}
.topbar,main{max-width:1360px;margin:auto;padding:16px 32px;display:flex}
.topbar{align-items:center;flex-wrap:wrap;gap:14px;position:relative}
main{padding-block:24px 48px;flex-direction:column;gap:32px}
main>section{min-width:0}
.scan-meta{flex:1 1 270px;color:var(--sub);font-size:13px;line-height:1.55}
#mode{display:inline-flex;align-items:center;gap:5px}
#mode .i{color:#16803c;width:14px;height:14px}
#mode.warn .i{color:#B45309}
#stamp{white-space:nowrap}
#scanHint{color:var(--status);font-weight:600}
#scanHint:empty{display:none}
.sources summary,.logout,#refresh{display:flex;align-items:center;gap:6px;border-radius:8px;font:600 13px Inter,sans-serif;height:40px;padding:0 12px;color:var(--ink);border:1px solid #D1D5DB;background:#fff}
.sources summary:hover,.logout:hover,.sources[open] summary{background:#F4F5F7}
#lastCheck{font-size:11px;color:#4B5563}
#lastCheck:before{content:'';display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:#16803c}
#lastCheck[data-error=true]:before{background:#B45309}
#refresh{color:white;background:var(--blue);border-color:var(--blue)}
#refresh:hover{background:#0848A6}
#refresh[aria-busy=true]{opacity:.72}
.sourceSheet{top:calc(100% - 6px);max-height:68dvh;overflow-wrap:anywhere;border-radius:12px}
.sourceSheet h2,.sourceSheet p,.sourceSheet h3,#banner{margin:0}
.sourceSheet p{line-height:1.45}
.sourceSheet .line{display:flex;gap:10px;justify-content:space-between}
#banner{text-align:center;font-size:12px}
#reviewMessage{position:fixed;z-index:10;bottom:18px;left:50%;transform:translateX(-50%);border-radius:8px;background:#111827;color:white;font-size:13px;max-width:90vw;width:max-content;padding:12px 16px;box-shadow:0 6px 24px #11182721}
#reviewError{margin:0;padding:8px;background:#fff2d6;color:#774000;text-align:center}
@media(max-width:820px){
  .topbar,main{padding:16px;gap:14px}
  .topbar{gap:8px}
  .scan-meta{flex-basis:100%}
  .sources summary,#refresh,.logout{padding:0 9px;font-size:12px;height:36px}
  .sourceSheet{position:fixed;top:10vh;max-height:80dvh;padding:14px}
  .sourceSheet h2{font-size:17px}
}
${navCSS}
${guideCSS}
${mailCSS}
${mapCSS}
${signalCSS}
${leadCSS}
${vendorCSS}
</style>
</head>
<body>
<header><div class="topbar">
      <div style="display: flex; align-items: center; gap: 10px">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7" fill="#0B5FD6"></rect><path d="M6 11c2.5 2 5.5 2 8 0s5.5-2 8 0M6 17c2.5 2 5.5 2 8 0s5.5-2 8 0" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round"></path></svg>
        <div>
          <div style="font-size: 12px; color: #4B5563; font-weight: 500">Waterflow · GTM</div>
          <h1 style="margin: 0; font-size: 20px; font-weight: 700">Sygnały grantowe</h1>
        </div>
      </div>

  <div class="scan-meta"><span id="mode"></span> <time id="stamp"></time><br><span id="summary"></span></div>
      <span style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 999px; background: #FEF3E2; color: #92400E; font-size: 12px; font-weight: 600">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>
        Akceptacja bez wysyłki
      </span>
    <details class="sources">
      <summary><span>Skan</span><span id="scanHint" role="status"></span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      <div class="sourceSheet" role="region" aria-label="Źródła i przebieg skanu" tabindex="0">
        <div class="line"><h2>Aktywność źródeł</h2></div>
        <p id="checkStatus" hidden></p>
        <section id="scan" hidden>
          <h3 id="runTitle"></h3>
          <p id="runTime"></p>
          <p id="runNote"></p>
          <ul id="stages" aria-label="Etapy skanu"></ul>
        </section>
        <section id="saved">
          <h3>Wyniki widoczne na liście</h3><p id="fresh"></p>
          <div id="sources"></div>
          <p>Jedna organizacja może wystąpić w kilku źródłach. Lista uwzględnia najnowszą decyzję w sprawie wniosku.</p>
        </section>
      </div>
    </details>

  <span id="lastCheck" hidden></span>
  <button id="refresh" title="Pobierz ostatnie zapisane wyniki" hidden>Odśwież</button>
</div>${navHTML}</header>
<p id="banner" role="status" hidden></p>
<p id="reviewError" role="alert" hidden></p>
<div id="reviewMessage" role="status" hidden></div>
<main>
${mapHTML}
${signalHTML}
${leadHTML}
${mailHTML}
${vendorHTML}
${guideHTML}
</main>
<script type="application/json" id="waterflow-data">__WATERFLOW_DATA__</script>
<script>
'use strict'
const $ = id => document.getElementById(id)
const data = JSON.parse($('waterflow-data').textContent)
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
data.stale ||= data.day!==today
let {rows,activity} = data
const kinds = {
  signed:'Podpisana umowa',selected:'Projekt wybrany',rejected:'Odmowa',
  intent:'Plan złożenia wniosku',context:'Sygnał wstępny',reserve:'Lista rezerwowa'
}
const topics = {
  'higher-education':'Szkolnictwo wyższe',education:'Edukacja',rd:'Badania i rozwój',innovation:'Innowacje',
  digitization:'Cyfryzacja',eurogrants:'Eurogranty',export:'Eksport',energy:'Energia',startup:'Startupy',
  social:'Integracja społeczna',manufacturing:'Produkcja',environment:'Środowisko',resilience:'Odporność',
  sme:'MŚP',research:'Organizacja badawcza',business:'Przedsiębiorstwo',university:'Uczelnia',consortium:'Konsorcjum'
}
const icons = {
  award:'M20 12a8 8 0 1 1-8-8 8 8 0 0 1 8 8 M8 12l3 3 5-6',
  hold:'M8 8v8m8-8v8M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12',
  refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  warning:'M12 3 2 21h20L12 3 M12 9v5 M12 17v.2',
  waiting:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  disabled:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 12h8',
  failed:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 8l8 8 M8 16l8-8'
}
function el(tag,css,...children){
  const node=document.createElement(tag)
  if(css)node.className=css
  node.append(...children)
  return node
}
function icon(name){
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path')
  svg.setAttribute('class','i')
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('viewBox','0 0 24 24')
  path.setAttribute('d',icons[name])
  svg.append(path)
  return svg
}
const fmt = n=>n.toLocaleString('pl-PL')
const date = day=>new Date(day+'T00:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const labels = (keys,names=topics)=>keys.map(k=>Object.hasOwn(names,k)?names[k]:k).join(', ')
function belongs(row,id){
  if(id==='zynt')return row.signal?.id.startsWith('zynt:')
  if(id==='loopster')return row.signal?.id.startsWith('job:loopster:')
  if(id==='bettercontact')return row.contacts?.some(c=>c.provider==='BetterContact'&&c.candidate)
  if(id==='contacts')return !!row.contacts?.length
  if(id==='jobs')return row.signal?.id.startsWith('job:')||row.signal?.url.startsWith('https://bldg.pl/kariera/')
  if(id==='podcasts')return row.signal?.id.startsWith('podcast:')
  return id==='all'||row.lane===id
}
const sourceMenu=document.querySelector('.sources')
document.addEventListener('click',e=>{if(!sourceMenu.contains(e.target)&&!$('refresh').contains(e.target))sourceMenu.open=false})
const clock=(stamp,seconds=false)=>new Date(stamp).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',second:seconds?'2-digit':undefined})
const sourceNames={
  decisions:'Decyzje',signed:'Podpisane umowy',calls:'Nabory',intent:'Nabory partnerów i oferty BLDG',jobs:'Oferty z pozostałych stron karier',
  'contacts.uwb.edu.pl':'Katalog kontaktów Uniwersytetu w Białymstoku (uwb.edu.pl)',
  'zynt.timeline':'Zynt · publikacje organizacji','zynt.signals':'Zynt · sygnały',resend:'Resend',
  zynt:'Zynt · dopasowania grantowe',loopster:'Oferty z Loopster po filtrach',podcasts:'Odcinki podcastów',contacts:'Kontakty publiczne',
  bettercontact:'Adresy z BetterContact do weryfikacji',save:'Zapis wyników'
}
const processingNames={
  zyntReceived:'Zynt · sprawdzone sygnały',zyntTimeline:'Zynt · sprawdzone wpisy organizacji',
  registryContacts:'RAD-on · ogólne kontakty uczelni',officeContacts:'Oficjalne strony instytucji i firm',
  loopsterLeft:'Loopster · pozostałe pobrania',bettercontactLeft:'BetterContact · pozostałe wyszukiwania',
  podcastLeft:'Pozostały czas w pilotażu (min)',podcastPublished:'Transkrypcje wydawcy',podcastTranscribed:'Transkrypcje automatyczne',podcastPending:'Odcinki w kolejce',
  podcastChunks:'Przetworzone fragmenty',podcastBudget:'Dzienny limit transkrypcji (min)',
  loopsterAvailable:'Loopster · szacowana liczba ofert przed weryfikacją',
  bettercontactEligible:'BetterContact · osoby spełniające kryteria',bettercontactPending:'BetterContact · oczekujące wyniki'
}
function showWarnings(offline=false){
  const banner=$('banner'),warnings=[]
  if(data.stale)warnings.push('Dane archiwalne. Sprawdź najnowszy skan przed podjęciem decyzji.')
  if(data.failed.length)warnings.push('Ostrzeżenia ze skanu — '+labels(data.failed,sourceNames)+'.')
  if(offline){
    warnings.push('Nie można sprawdzić aktualizacji. Wyświetlam ostatni odczyt.')
    banner.dataset.offline='1'
  }else delete banner.dataset.offline
  banner.hidden=!warnings.length
  banner.textContent=warnings.join(' ')
}
function savedResults(){
  const warn=data.failed.length||data.stale
  $('mode').replaceChildren(icon(warn?'hold':'award'),{live:'Zapisany skan',demo:'Dane demonstracyjne',offline:'Import lokalny'}[data.mode])
  $('mode').classList.toggle('warn',Boolean(warn))
  $('stamp').textContent=date(data.day)
  $('stamp').dateTime=data.day
  if(data.mode!=='demo')$('stamp').append(', '+clock(data.created))
  $('fresh').textContent=$('mode').textContent+' '+$('stamp').textContent+(data.mode==='demo'?'':' czasu polskiego')+'.'
  showWarnings()
  $('sources').replaceChildren()
  function counts(names,heading){
    const values=Object.entries(names).filter(([id])=>Number.isFinite(data.counts[id]))
    if(values.length&&heading)$('sources').append(el('h4','',heading))
    for(const [id,label] of values)$('sources').append(el('p','',label,el('b','',fmt(data.counts[id]))))
  }
  counts(sourceNames)
  counts(processingNames,'Przetwarzanie i limity')
  $('saved').hidden=!$('sources').childElementCount
}
const stageNames={complete:'Gotowe',running:'W toku',waiting:'Czeka',failed:'Błąd',warning:'Uwaga',disabled:'Wyłączone'}
function showActivity(run){
  activity=run
  const hint=$('scanHint')
  $('scan').hidden=!run
  sourceMenu.hidden=!run&&!data.hosted&&$('saved').hidden
  if(!run){
    hint.textContent=''
    return
  }
  const failed=run.state==='failed'
  const running=run.state==='running'
  const issues=run.stages.filter(s=>s.state==='warning'||s.state==='failed').length
  const done=run.stages.filter(s=>s.state==='complete').length+issues
  const total=run.stages.filter(s=>s.state!=='disabled').length
  const tone=failed?'failed':issues?'warning':run.state
  hint.dataset.tone=$('scan').dataset.tone=tone
  const progress=total?' '+done+'/'+total:''
  const status=running?'Skan'+progress:failed?'Błąd':issues?'Uwagi ('+issues+')':'Gotowe'
  if(hint.textContent!==status)hint.textContent=status
  $('runTitle').textContent=running?'Skan w toku'+progress:failed?'Skan przerwany':issues?'Skan zakończony z uwagami':'Skan zakończony'
  const start=new Date(run.started).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'short'})
  $('runTime').textContent=start+', start '+clock(run.started,true)+' · '+(running?'aktualizacja ':'koniec ')+clock(run.updated,true)
  $('runNote').textContent=running?(data.hosted?'Do czasu zapisu nowych danych lista pokazuje poprzednie wyniki.':'To zapis stanu z chwili wygenerowania pliku.'):failed?'Poprzednie wyniki pozostały na liście. Sprawdź przerwany etap.':''
  $('stages').replaceChildren(...run.stages.map(stage=>{
    const label=el('strong','',stage.label)
    const numbers=Number.isFinite(stage.count)?fmt(stage.count)+(Number.isFinite(stage.total)?' / '+fmt(stage.total):''):''
    const state=el('span','stageState',[stageNames[stage.state],numbers].filter(Boolean).join(' · '))
    const item=el('li','',icon(stage.state==='complete'?'award':stage.state==='running'?'refresh':stage.state),label,state)
    item.dataset.tone=stage.state
    if(stage.detail)item.append(el('small','',stage.detail))
    if(stage.total>0&&stage.count>=0&&stage.count<=stage.total){
      const bar=el('progress','')
      bar.max=stage.total
      bar.value=stage.count
      bar.setAttribute('aria-label',stage.label)
      item.append(bar)
    }
    return item
  }))
}
const reasons={
  'pilot profile':'Pilotaż bez wysyłki.',
  'opt-out':'Organizacja zrezygnowała z kontaktu.',
  'conflicting decision or identity':'Zweryfikuj rozbieżne decyzje lub dane organizacji.',
  'no current actionable event':'Brakuje aktualnego sygnału do działania.',
  'confirm signed agreement':'Sprawdź, czy umowa została podpisana.',
  'verify event date':'Potwierdź datę zdarzenia.',
  'no matching open call':'Brak pasującego otwartego naboru.',
  'verify named contact, role and work email':'Potwierdź osobę, jej rolę i służbowy adres e-mail.',
  'no documented email permission for this purpose':'Brakuje udokumentowanej zgody na taki e-mail.',
  'verify applicant type':'Potwierdź typ wnioskodawcy.'
}
function nextAction(row){
  if(row.attempted)return 'Sprawdź wynik poprzedniej próby kontaktu w rejestrze wysyłek.'
  if(row.reasons.includes('opt-out'))return 'Uszanuj rezygnację i wyklucz organizację z kontaktu.'
  if(row.reasons.includes('conflicting decision or identity'))return 'Porównaj decyzje źródłowe i potwierdź tożsamość wnioskodawcy.'
  if(belongs(row,'zynt'))return 'Otwórz publikację i sprawdź rolę organizacji. Data wykrycia przez Zynt może różnić się od daty zdarzenia.'
  if(belongs(row,'jobs'))return 'Sprawdź, czy oferta jest aktualna i jaki zespół zajmuje się grantami. Rekrutacja nie potwierdza wniosku.'
  if(belongs(row,'podcasts'))return 'Sprawdź wypowiedź i afiliację w źródle. Potwierdź, kto odpowiada za projekt i na jakim jest etapie.'
  switch(row.lane){
    case 'alert':return 'Sprawdź warunki udziału i termin w regulaminie. Przygotuj krótką listę wymagań dla organizacji.'
    case 'award':return row.signal.kind==='selected'?'Potwierdź podpisanie umowy przed planowaniem rozliczenia.':'Ustal termin pierwszego raportu i przygotuj listę potrzebnych dokumentów.'
    case 'retry':return row.call?'Sprawdź odwołania i aktualność decyzji. Porównaj kryteria nowego naboru z poprzednim wnioskiem.':'Sprawdź odwołania i monitoruj kolejne nabory na ten temat.'
    case 'intent':return 'Potwierdź plan i termin złożenia wniosku. Zbierz wymagania dla partnerów projektu.'
    default:return 'Poczekaj na aktualną decyzję lub potwierdzenie planu złożenia wniosku.'
  }
}
function sourceLabel(row){
  if(belongs(row,'loopster'))return 'Loopster'
  if(belongs(row,'zynt'))return 'Zynt'
  let host
  try{host=new URL((row.signal||row.call).url).hostname.replace(/^www\./,'')}catch{return 'Inne'}
  if(host==='gov.pl'&&row.signal?.id.startsWith('decision:'))return 'NCBR'
  return ({'erasmusplus.org.pl':'Erasmus+','erasmus-plus.ec.europa.eu':'Erasmus+','gov.pl':'Gov.pl',
    'funduszeeuropejskie.gov.pl':'Fundusze UE','pcss.pl':'PCSS Talks','radionaukowe.pl':'Radio Naukowe',
    'pimot.lukasiewicz.gov.pl':'Łukasiewicz','polska.4system.com':'4system'})[host]||host
}

function signalType(row){
  if(belongs(row,'jobs'))return 'pm'
  return ({intent:'mysli',award:'dostal',retry:'niedostal',alert:'alert'})[row.lane]||'monitor'
}
function signalLabel(row){
  if(belongs(row,'jobs'))return 'Rekrutacja'
  if(belongs(row,'podcasts'))return 'Podcast'
  if(belongs(row,'zynt'))return 'Publikacja'
  return row.lane==='alert'?'Nowy nabór':kinds[row.signal?.kind]||'Obserwacja'
}
${signalJS}
${leadJS}
${vendorJS}
${guideJS}
${mailJS}
${navigationJS}

let accepted=[],selectedKey=null,reviews=[],messageTimer,epoch=0
const saving=new Set()
const storage='waterflow-reviews:'+location.pathname
function notify(text){
  clearTimeout(messageTimer)
  $('reviewMessage').textContent=text
  $('reviewMessage').hidden=false
  messageTimer=setTimeout(()=>$('reviewMessage').hidden=true,3500)
}
function rebuild(){
  const revisions=new Map(rows.map(row=>[row.key,row.revision]))
  data.reviews=reviews.filter(r=>revisions.has(r.key)&&revisions.get(r.key)===r.revision)
  const decisions=new Map(data.reviews.map(r=>[r.key,r.decision]))
  const pending=rows.filter(row=>!['accepted','rejected'].includes(decisions.get(row.key)))
  accepted=rows.filter(row=>decisions.get(row.key)==='accepted')
  $('summary').textContent=fmt(rows.length)+' sygnałów · organizacje: '+fmt(new Set(rows.map(r=>r.orgKey||r.org)).size)+' · źródła: '+fmt(new Set(rows.map(sourceLabel)).size)
  for(const id of ['mysli','pm','dostal','niedostal','monitor','alert']){
    $('n-'+id).textContent=fmt(pending.filter(r=>signalType(r)===id).length)
  }
  $('qualified').textContent='Do oceny · '+fmt(pending.length)+'   /   Zaakceptowane sygnały · '+fmt(accepted.length)
  $('with-contact').textContent='Z kontaktem · '+fmt(pending.filter(r=>belongs(r,'contacts')).length)
  if(main.dataset.view==='sygnaly')renderSignals(pending,data)
  if(['leady','crm'].includes(main.dataset.view))renderLeads(accepted,selectedKey,data)
  if(main.dataset.view==='instrukcja')renderGuide(pending,data)
  if(main.dataset.view==='szkice')renderMail(accepted,pending,selectedKey,data)
  updateLinks()
}
async function syncReviews(){
  if(saving.size)return
  const serial=++epoch
  try{
    let next
    if(data.hosted){
      const res=await fetch('/dashboard/reviews',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
      if(!res.ok)throw Error()
      next=(await res.json()).reviews
    }else next=JSON.parse(localStorage.getItem(storage)||'[]')
    if(serial!==epoch)return
    if(!Array.isArray(next))throw Error()
    $('reviewError').hidden=true
    if(JSON.stringify(next)!==JSON.stringify(reviews)){
      reviews=next
      rebuild()
    }
  }catch{
    if(serial!==epoch)return
    $('reviewError').textContent='Nie można odczytać decyzji SDR. Lista może być niepełna. Odśwież widok przed oceną.'
    $('reviewError').hidden=false
  }
}
async function reviewSignal(row,decision){
  if(saving.has(row.key)||decision==='accepted'&&row.reasons.includes('opt-out'))return
  saving.add(row.key)
  epoch++
  try{
    const body={key:row.key,revision:row.revision,decision}
    let review
    if(data.hosted){
      const res=await fetch('/dashboard/reviews',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(20000)})
      if(res.status===409){notify('Sygnał się zmienił. Odśwież wyniki przed oceną.');return}
      if(!res.ok)throw Error()
      review=(await res.json()).review
      if(review.key!==row.key||review.revision!==row.revision||review.decision!==decision)throw Error()
    }else review={...body,updatedAt:new Date().toISOString()}
    const next=[...reviews.filter(r=>r.key!==row.key),review]
    if(!data.hosted)localStorage.setItem(storage,JSON.stringify(next))
    reviews=next
    if(decision==='accepted')selectLead(row.key)
    else if(main.dataset.view==='leady')navigate(pageURL('sygnaly'))
    else rebuild()
    notify(({accepted:'Zapisano lead. Wiadomość nie została wysłana.',rejected:'Przeniesiono do odrzuconych.',pending:'Przywrócono sygnał do oceny.'})[decision])
  }catch{notify('Nie udało się potwierdzić zapisu. Odśwież widok i sprawdź decyzję.')}
  finally{saving.delete(row.key)}
}
function completeScan(run){
  showActivity(run)
  if(main.dataset.view==='narzedzia')renderVendors(data,run)
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&sourceMenu.open){
    sourceMenu.open=false
    sourceMenu.querySelector('summary').focus()
  }
})
savedResults()
route({initial:true})
completeScan(activity)
syncReviews()


if(data.hosted){
  const logout=el('button','logout','Wyloguj')
  logout.onclick=async()=>{await fetch('/dashboard/logout',{method:'POST'});location.reload()}
  if(!data.localVersion)$('refresh').after(logout)
  // Keep the search, filters, selected record and reader position in this tab.
  // Never run scripts or inject HTML fetched from an updated dashboard.
  async function loadResults(){
    const response=await fetch('/dashboard',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)})
    if(!response.ok)throw Error()
    const html=await response.text()
    const text=html.match(/<script type="application\/json" id="waterflow-data">([\s\S]*?)<\/script>/)?.[1]
    if(!text)throw Error()
    const next=JSON.parse(text)
    if(!next.hosted||!Array.isArray(next.rows)||!Array.isArray(next.clients))throw Error()

    Object.assign(data,next)
    rows=data.rows
    savedResults()
    rebuild()
  }
  let busy=false,timer
  function schedule(){
    clearTimeout(timer)
    const interval=sourceMenu.open||activity?.state==='running'?5000:data.localVersion?10000:30000
    if(!document.hidden)timer=setTimeout(check,interval)
  }
  async function check(){
    if(document.hidden||busy)return
    clearTimeout(timer)
    busy=true
    $('refresh').setAttribute('aria-busy','true')
    $('checkStatus').hidden=false
    try{
      const response=await fetch('/dashboard/version',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
      if(response.status===401){location.reload();return}
      if(!response.ok)throw Error()
      const current=await response.json()
      if(current.day!==today){location.reload();return}
      const changed=data.localVersion?current.version!==data.localVersion:current.created!==data.created
      if(changed&&current.activity?.state!=='running')await loadResults()
      completeScan(current.activity)
      await syncReviews()
      $('lastCheck').dataset.error='false'
      $('lastCheck').textContent='Sprawdzono '+clock(Date.now(),true)
      $('checkStatus').dataset.error='false'
      $('checkStatus').textContent='Sprawdzono o '+clock(Date.now(),true)+' czasu polskiego'
      if($('banner').dataset.offline)showWarnings()
    }catch{
      $('lastCheck').dataset.error='true'
      $('lastCheck').textContent='Brak połączenia'
      $('checkStatus').dataset.error='true'
      $('checkStatus').textContent='Brak połączenia. Widoczny jest ostatni znany stan.'
      showWarnings(true)
    }finally{
      busy=false
      $('refresh').setAttribute('aria-busy','false')
      schedule()
    }
  }
  $('lastCheck').hidden=false
  $('lastCheck').textContent='Auto · '+(activity?.state==='running'?5:data.localVersion?10:30)+' s'
  $('lastCheck').title='Widoczna karta sprawdza aktualizacje co '+(data.localVersion?10:30)+' s, a w trakcie skanu co 5 s.'
  $('refresh').hidden=false
  $('refresh').prepend(icon('refresh'))
  $('refresh').onclick=async()=>{
    if(busy)return
    await check()
    if(!sourceMenu.open&&$('checkStatus').dataset.error==='false')notify($('checkStatus').textContent)
  }
  sourceMenu.ontoggle=()=>sourceMenu.open?check():schedule()
  document.addEventListener('visibilitychange',check)
  schedule()
}
</script>
</body>
</html>
`
