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
  <div class="flow-top">
    <h2 id="pipeline">Pipeline GTM · od publicznego sygnału do klienta, który poleca</h2>
    <button id="fold" aria-expanded="true" aria-controls="funnel">Zwiń schemat ▴</button>
  </div>
  <p>Wybierz typ sygnału, żeby otworzyć kolejkę SDR. Liczniki pokazują sygnały, które czekają na ocenę.</p>
  <div id="funnel">
    <a class="tile public" href="#narzedzia">
      <b>Źródła publiczne</b>
      <span>Decyzje grantowe i umowy · nabory partnerów · oferty pracy · podcasty · publikacje organizacji · nowe konkursy</span>
      <span class="go">→ Narzędzia i źródła</span>
    </a>
    <div class="triggers">
      ${triggers.map(([id,label,note,border,bg,fg])=>`
      <div>${down}<a href="#sygnaly" class="tile" data-filter="${id}" style="border-color:${border};background:${bg};color:${fg}">
        <b>${label}</b><span>${note} · <strong id="n-${id}"></strong></span>
        <span class="go">→ Sygnały</span></a></div>`).join('')}
    </div>
    <div class="join" aria-hidden="true"></div>
    ${down}
    <div class="step">
      <a class="tile center" href="#leady"><b>Kwalifikacja do ICP</b>
        <span id="qualified"></span><span class="go">→ Leady i brief SDR</span></a>
      <a href="#sygnaly" data-filter="alert" class="tile side right"><b>Nowe nabory</b>
        <span>Dopasowania do profili · <strong id="n-alert"></strong></span><span class="go">→ Dopasowania</span></a>
    </div>
    ${down}
    <div class="step">
      <a class="tile side left" href="#sygnaly" data-filter="monitor"><b>Monitoring</b>
        <span>Wymagają potwierdzenia · <strong id="n-monitor"></strong></span><span class="go">→ Obserwacja</span></a>
      <a class="tile center" href="#brief"><b>Pierwszy kontakt</b>
        <span>Sprawdź osobę, rolę i zgodę. Przygotuj zaproszenie do pilotażu.</span><span class="go">→ Brief i zaproszenie</span></a>
      <a class="tile side right" href="#sygnaly" data-filter="contacts"><b>Kontakty</b>
        <span id="with-contact"></span><span class="go">→ Sygnały z kontaktem</span></a>
    </div>
    ${down}
    <div class="step">
      <a class="tile center" href="#crm"><b>Rozmowa discovery</b>
        <span>Ustal problem, właściciela projektu i osobę decyzyjną.</span><span class="go">→ Historia kontaktu</span></a>
      <span class="phase">Etap 1–2 · problem</span>
    </div>
    ${down}
    <div class="step">
      <a class="tile center partner" href="#crm"><b>Design partner</b>
        <span>Wczesny dostęp i wspólny test na projekcie grantowym</span><span class="go">→ CRM</span></a>
      <span class="phase">Etap 3–4 · wybór i umowa</span>
    </div>
    ${down}
    <div class="step">
      <a class="tile center" href="#crm"><b>Klient, który poleca</b>
        <span>Polecenia i opis efektów wdrożenia</span><span class="go">→ CRM</span></a>
      <span class="phase">Etap 5 · polecenia</span>
    </div>
    <p>Akceptacja zapisuje lead do pracy SDR. Kolejne etapy pokazują plan rozmów z klientem.</p>
  </div>
</section>`
export const mapCSS=`
#flow{background:white;border:1px solid #E5E7EB;border-radius:12px;padding:24px}
.flow-top{display:flex;align-items:baseline;gap:12px;justify-content:space-between}
#fold{font:600 12px Inter,sans-serif;cursor:pointer;color:#0B5FD6;background:transparent;border:0;padding:4px;flex-shrink:0}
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
@media(max-width:820px){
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
