import { blockerHTML, blockerCSS } from './blockers.ts'

// Route cards and table tabs share the same signalType classification.
const triggers=[
  ['mysli','Myśli o dotacji','planuje wniosek','#0B5FD6','#E8F0FD','#0848A6'],
  ['pm','Rekrutuje do projektu','oferty pracy','#6D28D9','#F1EAFE','#5B21B6'],
  ['dostal','Projekt wybrany lub podpisany','do sprawdzenia','#16A34A','#E7F5EC','#166534'],
  ['niedostal','Nie dostał dotacji','kolejna szansa','#D97706','#FEF3E2','#92400E']
]
const down='<div class="down" aria-hidden="true">↓</div>'
export const mapHTML=`
<section id="flow" aria-labelledby="pipeline">
  <div class="profile-bar">
    <div>
      <div class="icp-head"><h3>Profil idealnego klienta · ICP</h3><button id="icpEdit" hidden>Edytuj ICP</button></div>
      <p id="icpDescription"></p>
      <details><summary>Jak liczymy punkty?</summary><p id="icpCriteria"></p></details>
      <p id="icpWarning" role="alert" hidden>Nie udało się wczytać ustawień ICP. Widoczna jest domyślna punktacja.</p>
    </div>
    <a class="agenda-link" data-page="przypomnienia"><strong>Przypomnienia →</strong><span id="taskSummary"></span></a>
  </div>
  ${blockerHTML}
  <div class="flow-top">
    <h2 id="pipeline">Pipeline GTM · od publicznego sygnału do klienta, który poleca</h2>
    <a data-page="instrukcja" class="flow-help">Jak zacząć? →</a>
  </div>
  <p>Wybierz typ sygnału, żeby otworzyć kolejkę SDR. Liczniki pokazują sygnały, które czekają na ocenę.</p>
  <div id="funnel">
    <a class="tile public" data-page="narzedzia">
      <b>Źródła publiczne</b>
      <span>Decyzje grantowe i umowy · nabory partnerów · oferty pracy · podcasty · publikacje organizacji · nowe konkursy</span>
      <span class="go">→ Narzędzia i źródła</span>
    </a>
    <div class="triggers">
      ${triggers.map(([id,label,note,border,bg,fg])=>`
      <div>${down}<a data-page="sygnaly" class="tile" data-filter="${id}" style="border-color:${border};background:${bg};color:${fg}">
        <b>${label}</b><span>${note} · <strong id="n-${id}"></strong></span>
        <span class="go">→ Sygnały</span></a></div>`).join('')}
    </div>
    <div class="join" aria-hidden="true"></div>
    ${down}
    <div class="step">
      <a class="tile center" data-page="leady"><b>Kwalifikacja do ICP</b>
        <span id="qualified"></span><span class="go">→ Leady i brief SDR</span></a>
      <a data-page="sygnaly" data-filter="alert" class="tile side right"><b>Nowe nabory</b>
        <span>Dopasowania do profili · <strong id="n-alert"></strong></span><span class="go">→ Dopasowania</span></a>
    </div>
    ${down}
    <div class="step">
      <a class="tile side left" data-page="sygnaly" data-filter="monitor"><b>Monitoring</b>
        <span>Wymagają potwierdzenia · <strong id="n-monitor"></strong></span><span class="go">→ Obserwacja</span></a>
      <a class="tile center" data-page="szkice"><b>Pierwszy kontakt</b>
        <span>Sprawdź propozycję wiadomości przed kontaktem.</span><span class="go">→ Szkice maili</span></a>
      <a class="tile side right" data-page="sygnaly" data-filter="contacts"><b>Kontakty</b>
        <span id="with-contact"></span><span class="go">→ Sygnały z kontaktem</span></a>
    </div>
    ${down}
    <div class="milestones">
      <a class="tile" data-page="crm"><b>Rozmowa discovery</b><span>Ustal problem i osoby decyzyjne.</span><span class="go">→ Historia kontaktu</span></a>
      <span aria-hidden="true">→</span>
      <a class="tile partner" data-page="crm"><b>Design partner</b><span>Zaplanuj test na jednym projekcie.</span><span class="go">→ CRM</span></a>
      <span aria-hidden="true">→</span>
      <a class="tile" data-page="crm"><b>Klient, który poleca</b><span>Spisz efekty i poproś o polecenie.</span><span class="go">→ CRM</span></a>
    </div>
    <p>Akceptacja zapisuje lead do pracy SDR. Kolejne etapy pokazują plan rozmów z klientem.</p>
  </div>
</section>`
export const mapCSS=`
${blockerCSS}
#flow{background:white;border:1px solid #E5E7EB;border-radius:12px;padding:24px}
.profile-bar{display:flex;align-items:center;justify-content:space-between;gap:24px;padding-bottom:14px;border-bottom:1px solid #E5E7EB;margin-bottom:16px}
.profile-bar h3{margin:0;font-size:15px}
#flow .profile-bar p{margin:4px 0 6px;max-width:880px}
.profile-bar summary{font-weight:600;font-size:12px;color:#0B5FD6;width:fit-content}
.agenda-link{flex:none;padding:14px 16px;display:grid;gap:6px;border-radius:10px;background:#F3F7FE;color:#0848A6;text-decoration:none}
.agenda-link:hover{box-shadow:0 0 0 1px #0B5FD6}
#taskSummary{font-size:12px;color:#374151}
@media(max-width:820px){.profile-bar{flex-direction:column;align-items:stretch;gap:12px}}
.flow-top{display:flex;align-items:baseline;gap:12px;justify-content:space-between}
.flow-help{font:600 12px Inter,sans-serif;cursor:pointer;color:#0B5FD6;background:transparent;border:0;padding:4px;flex-shrink:0}
#pipeline{margin:0;font-size:18px;font-weight:700}
#flow p{margin:4px 0 20px;font-size:13px;color:#4B5563;line-height:1.5}
#flow:has([hidden])>p{margin-bottom:0}
#funnel{max-width:1000px;margin:auto;font-size:12px;text-align:center;color:#4B5563}
#funnel p{margin:16px 0 0;font-size:12px}
#funnel .tile{border:1px solid #D1D5DB;border-radius:10px;padding:10px 12px;line-height:1.32}
#funnel .tile:hover{box-shadow:0 0 0 2px #0B5FD6}
#funnel .tile b{display:block;font-size:13px;color:#111827}
#funnel .public{padding:12px 16px;text-align:left;background:#F9FAFB}
#funnel .go{display:block}
.triggers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.triggers>div{display:flex;flex-direction:column}
#funnel .triggers a{flex:1}
#funnel .triggers b{color:inherit}
#funnel .down{color:#9CA3AF;line-height:22px;font-size:16px}
#funnel .join{height:14px;margin:0 12%;border:1px solid #9CA3AF;border-top:0}
#funnel .join:before{content:"";display:block;width:33.33%;height:100%;margin:auto;border-inline:1px solid #9CA3AF}
#funnel .step{display:grid;grid-template-columns:21% minmax(0,1fr) 21%;gap:16px;align-items:center}
#funnel .center{grid-area:1/2}
#funnel .center b{font-size:14px}
#funnel .partner{background:#E8F0FD;border:2px solid #0B5FD6}
#funnel .partner b{color:#0848A6}
#funnel .side,#funnel .phase{text-align:left;position:relative;grid-area:1/3}
#funnel .side{padding:8px 12px;margin-left:10px}
#funnel .left{grid-area:1/1;border-style:dashed;background:#F9FAFB;margin:0 10px 0 0}
#funnel .side:before{position:absolute;content:"←";color:#9CA3AF;font-size:16px;right:calc(100% + 4px);top:calc(50% - 10px)}
#funnel .left:before{left:calc(100% + 4px);right:auto;content:"→"}
#funnel .milestones{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:10px}
#funnel .milestones>a{height:100%}
#funnel .milestones>span{font-size:18px;color:#9CA3AF}
@media(min-width:821px) and (max-height:940px){
  main[data-view=flow]{padding-block:12px}
  #flow{padding:14px 20px}
  #flow p{margin:4px 0 10px}
  #funnel .tile,#funnel .side{padding:6px 10px}
  #funnel .go{margin-top:2px}
  #funnel .down{line-height:16px}
  #funnel .join{height:8px}
  #funnel p{margin:8px 0 0}
}
@media(max-width:820px){
  #funnel .milestones{grid-template-columns:1fr;gap:3px}
  #funnel .milestones>span{transform:rotate(90deg)}

  #flow{padding:16px}.flow-top{flex-wrap:wrap;gap:5px}
  .triggers,#funnel .step{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .triggers{row-gap:0}
  #funnel .join,#funnel .side:before,.triggers>div:nth-child(n+3) .down{display:none}
  .triggers>div:nth-child(n+3){margin-top:8px}
  #funnel .center{grid-area:1/1/2/-1}
  #funnel .step .side,#funnel .phase{grid-area:auto;margin:0;text-align:center}
  #funnel .step .side:only-of-type,#funnel .step a:first-child+.right,#funnel .phase{grid-column:1/-1}
  #funnel .tile{padding:10px 6px}
}
`
