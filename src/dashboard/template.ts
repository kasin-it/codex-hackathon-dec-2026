export const template=String.raw`<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>Sygnały grantowe · Waterflow</title>
<style>
:root{--ink:#172d48;--sub:#50647c;--line:#dce4ef;--mist:#f4f7fb;--blue:#1355be;--sky:#eaf3ff;--green:#107465;--amber:#945100}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:white;font:14px/1.48 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;height:100dvh;display:flex;flex-direction:column}
button,input,select{font:inherit;color:inherit;min-width:0}
button,select{cursor:pointer}
button{border:0;background:none;text-align:left;padding:0}
button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #337ee0;outline-offset:-3px}
h1,h2,h3,p,blockquote,ul{margin:0}
h1,h2{font-size:clamp(21px,1.8vw,28px);line-height:1.15;letter-spacing:-.035em;font-weight:680}
h3{font-size:14px;letter-spacing:-.01em}
a{color:var(--blue);text-decoration:none;font-weight:600;display:inline-flex;gap:6px;align-items:center}
a:hover{text-decoration:underline}
[hidden]{display:none!important}
svg{display:block;flex-shrink:0}
.i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
header,.brand,.inline,.flag,.filter,.profile,.line,.controls,.page,.mode,.issue{display:flex;align-items:center;gap:10px}
header{padding:0 25px;height:68px;flex-shrink:0;justify-content:space-between;border-bottom:1px solid var(--line)}
.brand{font-size:22px;letter-spacing:-.055em;font-weight:730;gap:8px}
.brand svg{color:var(--blue);width:35px;height:30px}
#stamp,.mode{font-size:13px;font-weight:500;color:var(--sub)}
.mode{gap:7px}
.mode .i{color:var(--green)}
.mode.warn .i{color:var(--amber)}
#stamp{border-left:1px solid var(--line);margin-left:7px;padding-left:17px}
#banner{padding:8px 20px;background:#fff2d6;color:#774000;overflow-wrap:anywhere;max-height:20vh;overflow:auto}
main{flex:1;min-height:0;display:grid;grid-template-columns:clamp(220px,18vw,276px) minmax(350px,1fr) minmax(390px,39%);overflow:hidden}
main>*{min-width:0;min-height:0}
nav{display:flex;flex-direction:column;gap:24px;padding:27px 14px 18px;background:var(--mist);border-right:1px solid var(--line);overflow:auto}
nav h2,.sources summary{color:var(--sub);font-size:13px;letter-spacing:0;font-weight:600;margin:0 10px 12px}
.filter,.profile{width:100%;padding:11px 10px;gap:9px;border-radius:8px;font-size:14px;line-height:1.4;margin-bottom:3px;font-weight:520}
.filter:hover,.profile:hover{background:#e8eef6}
.filter[aria-pressed=true],.profile[aria-pressed=true]{color:#fff;background:var(--blue)}
.filter[aria-pressed=true] .i,.filter[aria-pressed=true] .num,.profile[aria-pressed=true] .num,.profile[aria-pressed=true] small{color:#fff}
.filter .i{color:var(--tone,var(--sub))}
.num{font-size:13px;margin-left:auto;color:var(--sub);white-space:nowrap}
.profile{overflow-wrap:anywhere;align-items:flex-start}
.profile span{min-width:0}
.profile .i{margin-top:1px}
.profile small{display:block;color:var(--blue);font-size:12px;margin-top:3px}
#profileInfo{font-size:13px;color:var(--sub);margin-top:8px;overflow-wrap:anywhere}
#watch{border-top:1px solid var(--line);padding-top:23px}
.sources{margin-top:auto;border-top:1px solid var(--line);padding:16px 0 0}
.sources summary{cursor:pointer}
.sources p{font-size:13px;color:var(--sub);margin:7px 10px;display:flex;justify-content:space-between}
#inbox{display:flex;flex-direction:column;border-right:1px solid var(--line)}
.tools{padding:23px 24px 12px}
.line{justify-content:space-between;gap:8px}
#total{font-weight:500;color:var(--sub);font-size:14px;white-space:nowrap}
#title{overflow-wrap:anywhere}
.search{display:flex;align-items:center;gap:9px;padding:0 13px;border:1px solid #c9d4e2;border-radius:9px;margin:17px 0 10px;color:var(--sub)}
#search{width:100%;height:40px;padding:0;background:none;border:0;color:var(--ink)}
#search::placeholder{color:#63768d}
.search:focus-within{box-shadow:0 0 0 2px var(--blue);border-color:transparent}
#search:focus{outline:none}
.controls{justify-content:space-between;gap:6px;font-size:13px;color:var(--sub)}
.controls label,.controls select{display:flex;align-items:center;gap:6px;font-weight:500;cursor:pointer;min-height:27px}
.controls input{accent-color:var(--blue);margin:0;width:15px;height:15px}
.controls select{background:white;border:0;max-width:52%;border-radius:4px}
#list{overflow:auto;flex:1;border-top:1px solid var(--line);overscroll-behavior:contain}
.result{display:block;width:100%;padding:15px 24px;border-bottom:1px solid var(--line)}
.result:hover{background:#f5f9ff}
.result[aria-pressed=true]{background:var(--sky);box-shadow:inset 4px 0 var(--blue)}
.result strong,.excerpt{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.result strong{font-size:16px;font-weight:630;letter-spacing:-.015em;margin:6px 0 1px}
.excerpt{font-size:13px;color:var(--sub)}
.flag{font-size:12px;font-weight:630;gap:6px;color:var(--tone,var(--sub))}
.flag .i{width:16px;height:16px;stroke-width:2}
.date{font-size:12px;color:var(--sub);text-align:right}
[data-lane=alert]{--tone:#1355be}
[data-lane=award]{--tone:var(--green)}
[data-lane=retry]{--tone:#a43b49}
[data-lane=intent]{--tone:#7343ae}
[data-lane=monitor]{--tone:#50647c}
#more,#reset,#back{color:var(--blue);font-weight:600;padding:11px 14px;border:1px solid var(--line);border-radius:8px;margin:16px auto;display:flex;align-items:center;gap:7px}
#more:hover,#reset:hover,#back:hover{background:var(--sky)}
#detail{overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere}
#back{display:none}
#detail:focus{outline:none}
#detail:focus-visible{box-shadow:inset 0 0 0 2px var(--blue)}
.hero{padding:24px 28px 20px;background:#f5f9ff;border-bottom:1px solid var(--line);position:relative;isolation:isolate}
.hero h2{margin-top:15px}
.hero .flag{font-size:13px}
.pilot{border:1px solid #abc8f5;display:inline-block;color:var(--blue);border-radius:6px;padding:2px 7px;font-size:12px;font-weight:600;background:white}
.campus{position:absolute;bottom:0;right:0;width:145px;color:#6493d3;z-index:-1}
.university{padding-right:146px;min-height:122px}
.hero p,.notes{font-size:13px;color:var(--sub);margin-top:8px}
.block{margin:0 28px;padding:20px 0;border-bottom:1px solid var(--line)}
.block:last-child{border-bottom:0}
.block h3{display:flex;align-items:center;gap:8px;margin-bottom:7px}
.block h3 .i{color:var(--blue)}
.subject{font-size:16px;font-weight:600;line-height:1.38;letter-spacing:-.01em}
.facts{display:flex;gap:8px 18px;align-items:baseline;flex-wrap:wrap;font-size:13px;margin-top:10px;color:var(--sub)}
.facts b{display:block;color:var(--ink);font-size:14px;font-weight:600;margin-top:2px}
blockquote{border-left:3px solid #c3d6ef;padding-left:11px;font-size:13px;color:var(--sub);margin:13px 0 10px;white-space:pre-wrap}
.block a{font-size:13px;overflow-wrap:anywhere;flex-shrink:0}
.block .line{flex-wrap:wrap}
.block .line .notes{margin-top:0}
.block a .i{width:16px;height:16px}
.next{padding:14px 16px;margin:19px 28px 0;border-radius:10px;background:var(--sky)}
.next h3{color:var(--blue);margin-bottom:5px}
.issue{color:var(--amber);gap:7px}
.block ul{padding-left:19px;color:var(--sub);font-size:13px}
.block li+li{margin-top:4px}
.block li::marker{color:#b98036}
.empty{text-align:center;max-width:380px;color:var(--sub);padding:56px 18px;margin:auto}
.empty .i{color:var(--blue);width:34px;height:34px;margin:0 auto 15px}
.empty h2{font-size:19px;color:var(--ink);margin-bottom:9px}
@media(min-width:1500px){.hero,.tools,.result{padding-inline:34px}.university{padding-right:165px}.block,.next{margin-inline:34px}.result{padding-block:19px}.block{padding-block:24px}.result strong{font-size:17px}.excerpt,.flag,.date{font-size:14px}}
@media(max-width:1120px){
  main{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  nav{grid-column:1/-1;flex-direction:column;gap:5px;padding:9px 16px;border:0;border-bottom:1px solid var(--line);overflow:visible}
  nav h2,.sources{display:none}
  #lanes,#profiles{display:flex;gap:6px;overflow-x:auto;overscroll-behavior:contain;padding:1px 0}
  #watch{border:0;padding:0}
  .filter,.profile{width:auto;flex-shrink:0;font-size:13px;padding:8px 10px;margin:0;align-items:center;gap:6px}
  .filter .num{margin-left:3px}
  .profile{background:#e5edf8;max-width:100%}
  .profile small{display:inline;margin-left:8px}
  .profile .num{margin-left:5px}
  .tools,.hero{padding-top:18px}
  .university{padding-right:113px}
  .campus{width:111px}
}
@media(max-width:760px){
  header{height:58px;padding:0 15px;gap:5px}
  .brand{font-size:19px;gap:5px}
  .brand svg{width:29px}
  header .inline{flex-direction:column;align-items:flex-end;gap:1px}
  .mode,#stamp{font-size:11px;gap:4px}
  .mode .i{width:14px;height:14px}
  #stamp{padding:0;margin:0;border:0}
  #banner{font-size:12px;padding:6px 13px}
  main{grid-template-columns:minmax(0,1fr)}
  nav{padding:6px 11px;gap:3px}
  .tools,.result,.hero{padding-left:17px;padding-right:17px}
  .tools{padding-block:15px 9px}
  .search{margin:12px 0 6px}
  #search{font-size:16px}
  .controls{font-size:12px}
  #inbox{border:0}
  #detail{display:none}
  main.reading #detail{display:block;grid-row:1/-1}
  main.reading nav,main.reading #inbox{display:none}
  #back{display:flex;margin:6px 10px;border:0;padding:9px 7px}
  .university{padding-right:105px}
  .campus{width:104px}
  .block,.next{margin-inline:17px}
  .hero .inline{flex-wrap:wrap;gap:6px}
  .result{padding-block:14px}
}
@media(max-width:360px){.campus{display:none}.university{padding-right:16px}.controls{font-size:11px}}
@media(max-height:520px){
  header{height:46px}
  nav{padding-block:3px;max-height:24vh;overflow:auto}
  #inbox{overflow:auto}
  #list{flex:none;overflow:visible}
  .tools{padding-block:10px 6px}
  .search{margin:6px 0}
}
</style>
</head>
<body>
<header>
  <div class="brand">
    <svg viewBox="0 0 40 34" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true">
      <path d="M3 13Q10 1 19 9T37 5M3 21Q10 9 19 17T37 13M3 29Q10 17 19 25T37 21"/>
    </svg>
    Waterflow
  </div>
  <div class="inline"><div class="mode" id="mode"></div><time id="stamp"></time></div>
</header>
<p id="banner" role="status" hidden></p>
<main>
  <nav aria-label="Filtry sygnałów">
    <section><h2>Rodzaj sygnału</h2><div id="lanes"></div></section>
    <section id="watch"><h2>Obserwowane profile</h2><div id="profiles"></div></section>
    <details class="sources"><summary>Dane ze skanu</summary><div id="sources"></div></details>
  </nav>
  <section id="inbox" aria-labelledby="title">
    <div class="tools">
      <div class="line"><h1 id="title">Sygnały grantowe</h1><span id="total" role="status"></span></div>
      <p id="profileInfo" hidden></p>
      <label class="search"><svg viewBox="0 0 24 24" class="i" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" id="search" aria-label="Szukaj sygnałów" placeholder="Organizacja, projekt lub numer wniosku" autocomplete="off">
      </label>
      <div class="controls">
        <label><input id="changed" type="checkbox"> Tylko zmiany</label>
        <select id="sort" aria-label="Sortowanie">
          <option value="priority">Priorytet</option>
          <option value="recent">Najnowsze</option>
          <option value="deadline">Najbliższy termin</option>
        </select>
      </div>
    </div>
    <div id="list"><div id="results"></div><button id="more" hidden>Pokaż więcej</button></div>
  </section>
  <aside id="detail" aria-label="Szczegóły sygnału" tabindex="-1">
    <button id="back">Wróć do listy</button>
    <div id="record"></div>
  </aside>
</main>
<template id="university">
  <svg class="campus" viewBox="0 0 152 119" fill="none" aria-hidden="true">
    <circle cx="98" cy="73" r="61" fill="#e2eeff"/>
    <g stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
      <path d="M3 114h149M0 118h152M30 108h122M24 111h128M26 104h119M46 55h86M46 51h86M51 47h76"/>
      <path d="M61 46V34c2-29 54-29 56 0v12M59 34h60M63 29h52M74 29C77 6 101 6 104 29M89 1v12M84 8h10M69 45v-8m8 8v-8m8 8v-8m8 8v-8m8 8v-8m8 8v-8"/>
      <path d="M41 102V64H7v38h34m87-38h26m-26 38h26M10 73h30M7 68h34M128 68h24m-24 5h24M14 80h6v10h-6zM28 80h6v10h-6zM14 94h6v8h-6zM28 94h6v8h-6zM135 80h6v10h-6zM135 94h6v8h-6z"/>
      <path fill="#f5f9ff" d="M40 70 89 47l49 23v4H40zM55 67l34-15 34 15z"/>
      <circle cx="89" cy="61" r="3"/>
      <path d="M45 75h88v29H45zM50 76v26m6-26v26m8-26v26m6-26v26m8-26v26m6-26v26m10-26v26m6-26v26m8-26v26m6-26v26m8-26v26m6-26v26M46 79h85M46 99h85"/>
    </g>
  </svg>
</template>
<script type="application/json" id="waterflow-data">__WATERFLOW_DATA__</script>
<script>
'use strict'
const $ = id => document.getElementById(id)
const data = JSON.parse($('waterflow-data').textContent)
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
data.stale ||= data.day!==today
const {rows,clients} = data
const profiles = new Map(clients.map(p=>[p.id,p]))
const lanes = {
  all:'Wszystkie', award:'Dofinansowanie', retry:'Po odmowie',
  intent:'Plany złożenia', alert:'Nowe nabory', monitor:'Obserwacja',jobs:'Rekrutacje',podcasts:'Podcasty',contacts:'Z kontaktem'
}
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
  all:'M3 6h18v13H3z M3 14h5l2 2h4l2-2h5',
  award:'M20 12a8 8 0 1 1-8-8 8 8 0 0 1 8 8 M8 12l3 3 5-6',
  retry:'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  intent:'M4 20 9 5l4 6 7 3z M14 3l2 3m5 1-3 2',
  alert:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20q2 2 4 0M12 2v1',
  monitor:'M2 12Q12-2 22 12 12 26 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  jobs:'M3 7h18v13H3z M9 7V4h6v3 M3 12q9 4 18 0 M12 12v3',
  podcasts:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
  contacts:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a7 5 0 0 1 14 0v2M17 7h5M17 11h5',
  profile:'M2 9 12 3l10 6zM3 21h18M5 18V12M10 18V12M15 18V12M20 18V12',
  link:'M8 16 20 4M11 4h9v9M6 5H4v15h15v-3',
  hold:'M8 8v8m8-8v8M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12',
  back:'M20 12H4m7-7-7 7 7 7'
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
const labels = keys=>keys.map(k=>Object.hasOwn(topics,k)?topics[k]:k).join(', ')
const urgent = row=>row.signal?.expires || row.call?.deadline
function belongs(row,id){
  if(id==='contacts')return !!row.contacts?.length
  if(id==='jobs')return row.signal?.id.startsWith('job:')||row.signal?.url.startsWith('https://bldg.pl/kariera/')
  if(id==='podcasts')return row.signal?.id.startsWith('podcast:')
  return id==='all'||row.lane===id
}
const flag = row=>el('span','flag',icon(row.lane),belongs(row,'jobs')?'Rekrutacja':belongs(row,'podcasts')?'Podcast':row.lane==='monitor'?'Obserwacja':row.lane==='alert'?'Nowy nabór':kinds[row.signal.kind])
const normalize = str=>str.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
const searchIndex = new Map(rows.map(r=>[r,normalize([r.org,r.signal?.title,r.signal?.applicationId,r.call?.title].join(' '))]))
let lane='all',client=null,active=null,filtered=[],visible=0
$('mode').append(icon(data.failed.length||data.stale?'hold':'award'),{live:'Skan źródeł',demo:'Dane demonstracyjne',offline:'Import lokalny'}[data.mode])
$('mode').classList.toggle('warn',Boolean(data.failed.length||data.stale))
$('stamp').textContent=date(data.day)
$('stamp').dateTime=data.day
$('back').prepend(icon('back'))
const warnings=[]
if(data.stale)warnings.push('Dane archiwalne. Sprawdź najnowszy skan przed podjęciem decyzji.')
if(data.failed.length)warnings.push('Niepełny skan. Brak danych z następujących źródeł — '+data.failed.join(', ')+'.')
$('banner').hidden=!warnings.length
$('banner').textContent=warnings.join(' ')
const names={podcasts:'Podcasty',jobs:'Oferty pracy',contacts:'Kontakty',decisions:'Decyzje',signed:'Podpisane umowy',calls:'Nabory',intent:'Ogłoszenia'}
for(const [k,n] of Object.entries(data.counts))$('sources').append(el('p','',names[k]||k,el('b','',fmt(n))))
$('sources').parentNode.hidden=!$('sources').childElementCount
function select(l,p){
  lane=l
  client=p
  $('search').value=''
  $('changed').checked=false
  render()
}
for(const [id,title] of Object.entries(lanes)){
  const count=rows.filter(r=>belongs(r,id)).length
  const b=el('button','filter',icon(id),title,el('span','num',fmt(count)))
  b.dataset.lane=id
  b.onclick=()=>select(id,null)
  $('lanes').append(b)
}
$('watch').hidden=!clients.length
for(const p of clients){
  const count=rows.filter(r=>r.clientId===p.id).length
  const name=el('span','',p.org)
  if(p.pilot)name.append(el('small','','Pilotaż'))
  const b=el('button','profile',icon('profile'),name,el('span','num',fmt(count)))
  b.dataset.client=p.id
  b.onclick=()=>select('all',p)
  $('profiles').append(b)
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
function source(record,call){
  const block=el('section','block',el('h3','',call?'Dopasowany nabór':kinds[record.kind]),el('p','subject',record.title))
  const facts=el('div','facts')
  function fact(name,value){if(value)facts.append(el('div','',name,el('b','',value)))}
  if(call){
    fact('Termin wniosków',date(record.deadline))
    fact('Wnioskodawcy',labels(record.audience||[]))
    fact('Region',record.regions?.join(', '))
  }else{
    fact('Data sygnału',record.at&&date(record.at))
    fact(record.kind==='context'?'Termin rekrutacji':'Termin dla partnerów',record.expires&&date(record.expires))
    fact('Nr wniosku',record.applicationId)
  }
  block.append(facts,el('blockquote','',record.evidence))
  try{
    const url=new URL(record.url)
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return block
    const a=el('a','',call?'Sprawdź nabór':'Otwórz źródło',icon('link'))
    a.href=url.href
    a.target='_blank'
    a.rel='noopener noreferrer'
    block.append(el('div','line',a,el('span','notes',url.hostname.replace(/^www\./,''))))
  }catch{}
  return block
}
function show(row){
  active=row
  for(const button of $('results').querySelectorAll('button[data-key]'))button.setAttribute('aria-pressed',String(button.dataset.key===row.key))
  const p=profiles.get(row.clientId)
  const top=el('div','inline',flag(row))
  if(p?.pilot)top.append(el('span','pilot','Pilotaż'))
  const hero=el('div','hero',top,el('h2','',row.org))
  hero.dataset.lane=row.lane
  if(p?.audience.includes('university')){
    hero.classList.add('university')
    hero.append($('university').content.cloneNode(true))
  }
  if(p?.pilot)hero.append(el('p','','Profil testowy do dopasowania grantów.'))
  const body=$('record')
  body.replaceChildren(hero)
  if(row.signal)body.append(source(row.signal,false))
  if(row.call){
    const block=source(row.call,true)
    if(row.matchedTopics?.length)block.append(el('p','notes','Wspólne tematy — '+labels(row.matchedTopics)))
    body.append(block)
  }
  for(const candidate of row.contacts||[]){
    const info=el('section','block',el('h3','','Kontakt do weryfikacji'))
    if(candidate.contact)info.append(el('p','subject',candidate.contact))
    info.append(el('p','notes',[candidate.role,candidate.email,candidate.phone].filter(Boolean).join(' · ')))
    if(/^https?:\/\//i.test(candidate.url)){
      const a=el('a','','Źródło kontaktu',icon('link'))
      a.href=candidate.url
      a.target='_blank'
      a.rel='noopener noreferrer'
      info.append(a)
    }
    body.append(info)
  }
  body.append(el('section','next',el('h3','','Następny krok'),el('p','',nextAction(row))))
  const holds=el('section','block')
  if(row.reasons.length){
    const ul=el('ul','')
    for(const key of row.reasons)ul.append(el('li','',reasons[key]||'Sprawdź warunki kontaktu w systemie.'))
    holds.append(el('h3','issue',icon('hold'),'Kontakt wstrzymany'),ul)
  }else{
    holds.append(el('h3','',row.attempted?'Odnotowano próbę kontaktu':'Do ręcznej weryfikacji'))
  }
  body.append(holds)
  $('detail').scrollTop=0
}
function empty(){
  const filteredOut=$('search').value.trim()||$('changed').checked
  const title=filteredOut?'Brak wyników':client?'Brak dopasowań dla tego profilu':'Brak sygnałów'
  const hint=filteredOut?'Zmień zapytanie lub wyczyść filtry.':client?'Sprawdź kolejne nabory po następnym skanie.':'Wybierz inny rodzaj sygnału lub uruchom nowy skan.'
  const box=el('div','empty',icon('monitor'),el('h2','',title),el('p','',hint))
  const reset=el('button','','Wyczyść filtry')
  reset.id='reset'
  reset.onclick=()=>{select('all',null);$('search').focus()}
  if(filteredOut||client||lane!=='all')box.append(reset)
  $('results').append(box)
  $('record').replaceChildren()
  if(client){
    const hero=el('div','hero',el('h2','',client.org))
    if(client.pilot)hero.prepend(el('span','pilot','Pilotaż'))
    hero.append(el('p','notes',labels(client.topics)))
    $('record').append(hero)
  }
}
function more(){
  for(const row of filtered.slice(visible,visible+40)){
    const end=urgent(row)
    const stamp=end?'Termin '+date(end):row.signal?.at?date(row.signal.at):''
    const heading=el('span','line',flag(row),el('span','date',stamp))
    const b=el('button','result',heading,el('strong','',row.org),el('span','excerpt',row.signal?.title||row.call?.title||''))
    b.dataset.lane=row.lane
    b.dataset.key=row.key
    b.setAttribute('aria-controls','detail')
    b.setAttribute('aria-pressed',String(row===active))
    b.onclick=()=>{
      show(row)
      if(matchMedia('(max-width:760px)').matches){
        document.querySelector('main').classList.add('reading')
        $('back').focus()
      }
    }
    $('results').append(b)
  }
  visible=$('results').childElementCount
  $('more').hidden=visible>=filtered.length
}
const recent=(a,b)=>(b.signal?.at||b.call?.opens||'').localeCompare(a.signal?.at||a.call?.opens||'')
const deadline=(a,b)=>(urgent(a)||'9999').localeCompare(urgent(b)||'9999')
const rank=r=>r.lane==='monitor'?5:r.clientId&&r.call?0:r.status==='review'?1:r.lane==='intent'?2:r.call?3:4
function render(){
  document.querySelector('main').classList.remove('reading')
  for(const b of $('lanes').children)b.setAttribute('aria-pressed',String(!client&&b.dataset.lane===lane))
  for(const b of $('profiles').children)b.setAttribute('aria-pressed',String(client?.id===b.dataset.client))
  $('title').textContent=client?.org||(lane==='all'?'Sygnały grantowe':lanes[lane])
  $('profileInfo').hidden=!client
  if(client)$('profileInfo').textContent=[labels(client.audience),client.region,labels(client.topics)].filter(Boolean).join(' · ')
  const q=normalize($('search').value.trim())
  filtered=rows.filter(r=>(!client||r.clientId===client.id)&&belongs(r,lane)&&
    (!$('changed').checked||r.changed)&&searchIndex.get(r).includes(q))
  switch($('sort').value){
    case 'recent':filtered.sort(recent);break
    case 'deadline':filtered.sort((a,b)=>deadline(a,b)||recent(a,b));break
    default:filtered.sort((a,b)=>rank(a)-rank(b)||deadline(a,b)||recent(a,b))
  }
  $('total').textContent=fmt(filtered.length)
  visible=0
  $('inbox').scrollTop=0
  $('list').scrollTop=0
  $('results').replaceChildren()
  more()
  if(filtered.length)show(filtered[0])
  else empty()
}
function back(){
  document.querySelector('main').classList.remove('reading')
  $('results').querySelector('[aria-pressed=true]')?.focus()
}
$('back').onclick=back
$('more').onclick=()=>{
  const start=visible
  more()
  $('results').children[start]?.focus()
}
$('results').onkeydown=e=>{
  if(!e.target.matches('[data-key]')||!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  const forward=e.key==='ArrowDown'
  if(forward&&!e.target.nextElementSibling&&!$('more').hidden)more()
  const button=forward?e.target.nextElementSibling:e.target.previousElementSibling
  if(!button)return
  button.focus()
  if(!matchMedia('(max-width:760px)').matches)button.click()
}
$('search').oninput=render
$('sort').onchange=render
$('changed').onchange=render
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.querySelector('main').classList.contains('reading'))back()
})
render()
if(data.hosted){
  const time=new Date(data.created).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'})
  $('stamp').append(' · '+time)
  const logout=el('button','','Wyloguj')
  logout.onclick=async()=>{await fetch('/dashboard/logout',{method:'POST'});location.reload()}
  if(!data.localVersion)$('stamp').parentNode.after(logout)
  async function check(){
    if(document.hidden)return
    try{
      const response=await fetch('/dashboard/version',{cache:'no-store',redirect:'error'})
      if(response.status===401){location.reload();return}
      if(!response.ok)throw Error()
      const current=await response.json()
      if((data.localVersion?current.version!==data.localVersion:current.created!==data.created)||current.day!==today)location.reload()
      else if($('banner').dataset.offline){
        delete $('banner').dataset.offline
        $('banner').hidden=!warnings.length
        $('banner').textContent=warnings.join(' ')
      }
    }catch{
      $('banner').hidden=false
      $('banner').dataset.offline='1'
      $('banner').textContent='Nie można sprawdzić aktualizacji. Wyświetlam ostatni odczyt.'
    }
  }
  setInterval(check,data.localVersion?10000:120000)
  document.addEventListener('visibilitychange',check)
}
</script>
</body>
</html>
`
