export const mailHTML=`
<section aria-labelledby="szkice" class="wf-lead">
  <div class="wf-heading"><h2 id="szkice">Szkice maili <span id="mailCount"></span></h2>
    <span class="wf-tag wf-warn">Tylko podgląd · wysyłka wyłączona</span>
  </div>
  <div class="wf-layout">
    <div class="wf-box">
      <div class="mailFilters">
        <input id="mailSearch" type="search" aria-label="Szukaj szkiców" placeholder="Organizacja, temat lub projekt">
        <select id="mailScope" aria-label="Etap kwalifikacji"><option value="all">Wszystkie szkice</option><option value="accepted">Zaakceptowane leady</option><option value="pending">Przed kwalifikacją</option></select>
      </div>
      <div id="mailList"></div>
    </div>
    <article id="mailPreview" class="wf-box"></article>
  </div>
</section>`
export const mailCSS=`
.mailFilters{padding:14px;display:grid;gap:8px}
.mailFilters>*{padding:9px 10px;background:white;border:1px solid #D1D5DB;border-radius:7px;min-width:0;width:100%;font-size:13px;color:var(--ink)}
#mailList{max-height:58vh;overflow:auto}
#mailList a{display:grid;gap:4px;padding:13px 15px;border-top:1px solid var(--line);font-size:13px;text-decoration:none;color:var(--ink)}
#mailList a:hover{background:#F9FAFB}
#mailList a[aria-current]{background:#EFF5FF;box-shadow:inset 3px 0 var(--blue);color:#0848A6}
#mailList a span,#mailList a small{font-weight:400;font-size:12px;color:var(--sub)}
#mailPreview{padding:var(--pad)}
#mailPreview h3{margin:12px 0 6px;font-size:20px}
#mailPreview .message{margin:20px 0;padding:20px 0;border-block:1px solid var(--line);white-space:pre-wrap;line-height:1.55}
#mailPreview .mail-note{margin-top:14px;color:#78440C;background:#FFF6E6;padding:12px 14px;border-radius:8px;font-size:13px;line-height:1.55}
#mailPreview .wf-row{gap:12px}
#mailPreview .wf-row a{margin-right:auto}
@media(max-width:900px){#mailList{max-height:155px}.mailFilters{grid-template-columns:repeat(2,minmax(0,1fr))}}
`
export const mailJS=String.raw`
;(()=>{
  const search=$('mailSearch'),scope=$('mailScope'),list=$('mailList'),preview=$('mailPreview')
  let entries=[],approved=new Set(),key,stale
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
  const stage=r=>approved.has(r.key)?'Zaakceptowany lead':'Przed kwalifikacją'
  function show(row){
    if(!row){
      preview.replaceChildren(el('p','',key?'Ten szkic nie jest dostępny. Wybierz inny z listy.':'Brak szkiców w tym widoku.'))
      return
    }
    const {subject,text}=row.mail
    const copy=el('button','wf-button wf-primary','Kopiuj szkic')
    copy.type='button'
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(subject+'\n\n'+text);notify('Skopiowano temat i treść.')}
      catch{notify('Zaznacz temat i treść, a następnie skopiuj je ręcznie.')}
    }
    const back=el('a','','Otwórz brief →')
    back.dataset.page='leady'
    back.dataset.key=row.key
    back.href=pageURL('leady',null,row.key)
    const details=el('div','wf-row',el('strong','',row.org),el('span','wf-badge',stage(row)))
    const context=el('span','wf-note',signalLabel(row)+' · '+(row.signal||row.call).title)
    const holds=row.reasons.map(reason=>reasons[reason]).filter(Boolean)
    if(stale)holds.unshift('Dane z poprzedniego skanu.')
    preview.replaceChildren(details,el('h3','',subject),context,el('p','message',text),el('div','wf-row',back,copy),
      el('p','mail-note',holds.join(' ')||'Sprawdź adresata, zgodę na kontakt oraz aktualność danych.'))
  }
  function draw(){
    const needle=fold(search.value.trim())
    const matches=entries.filter(row=>(scope.value==='all'||(scope.value==='accepted')===approved.has(row.key))&&
      fold([row.org,row.mail.subject,row.signal?.title,row.call?.title].join(' ')).includes(needle))
    $('mailCount').textContent='('+fmt(matches.length)+')'
    const row=key?matches.find(r=>r.key===key):matches[0]
    const scroll=list.scrollTop
    list.replaceChildren(...matches.map(r=>{
      const a=el('a','',el('strong','',r.org),el('span','',r.mail.subject),el('small','',stage(r)+' · '+signalLabel(r)))
      a.dataset.page='szkice'
      a.dataset.key=r.key
      a.href=pageURL('szkice',null,r.key)
      if(r===row)a.setAttribute('aria-current','true')
      return a
    }))
    list.scrollTop=scroll
    const item=list.querySelector('[aria-current]')
    if(item){
      const area=list.getBoundingClientRect(),box=item.getBoundingClientRect()
      if(box.top<area.top||box.bottom>area.bottom)list.scrollTop+=box.top-area.top
    }
    show(row)
  }
  search.oninput=scope.onchange=()=>{
    key=selectedKey=null
    history.replaceState(null,'',pageURL('szkice'))
    draw()
    updateLinks()
  }
  window.renderMail=(accepted,pending,selected,data)=>{
    approved=new Set(accepted.map(r=>r.key))
    const recent=(a,b)=>(b.signal?.at||b.call?.opens||'').localeCompare(a.signal?.at||a.call?.opens||'')
    entries=[...accepted.filter(r=>r.mail).sort(recent),...pending.filter(r=>r.mail).sort(recent)]
    if(key!==selected&&selected&&!list.querySelector('a[data-key="'+CSS.escape(selected)+'"]')){
      search.value=''
      scope.value='all'
    }
    key=selected
    stale=data.stale
    draw()
  }
})()
`
