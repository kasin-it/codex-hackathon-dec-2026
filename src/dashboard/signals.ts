export const signalHTML = `
<section id="signal-panel" aria-labelledby="sygnaly">
  <div class="sig-heading">
    <h2 id="sygnaly"><span id="queue-title">Sygnały do akceptacji</span> <span id="pending-count"></span></h2>
    <span>Akceptacja dodaje lead bez wysyłki maila. Zarchiwizowany sygnał możesz przywrócić w zakładce „Archiwum”.</span>
  </div>
  <div id="lanes" role="group" aria-label="Rodzaj sygnału"></div>
  <div class="sig-filters">
    <input id="search" type="search" placeholder="Szukaj organizacji, NIP-u lub projektu" aria-label="Szukaj sygnałów" autocomplete="off">
    <select id="signal-source" aria-label="Filtr źródeł i kontaktów"></select>
    <label><input id="changed" type="checkbox"> Nowe i zmienione</label>
    <select id="sort" aria-label="Sortowanie sygnałów">
      <option value="recent">Od najnowszych</option>
      <option value="score">Najwięcej punktów</option>
      <option value="org">Organizacja A–Z</option>
      <option value="deadline">Najbliższy termin</option>
    </select>
    <button id="reset" type="button">Wyczyść filtry</button>
  </div>
  <div class="sig-box">
    <table class="t" aria-labelledby="sygnaly">
      <thead>
        <tr><th scope="col">Sygnał i organizacja</th><th scope="col">Typ sygnału</th><th scope="col">Źródło</th><th scope="col">Punktacja</th><th scope="col">Decyzja</th></tr>
      </thead>
      <tbody id="results"></tbody>
    </table>
    <div id="sig-empty" hidden></div>
    <div class="sig-footer">
      <span role="status"><span id="sig-range"></span><b id="total"></b></span>
      <div>
        <button id="sig-prev" type="button">Poprzednia</button>
        <button id="sig-next" type="button">Następna</button>
      </div>
    </div>
  </div>
</section>`

export const signalCSS = `
#signal-panel{min-width:0;font-size:13px;color:#374151}
#sygnaly{margin:0;font-size:18px;font-weight:700;color:#111827;scroll-margin-top:84px}
#pending-count{color:#4b5563;font-weight:500}
.sig-heading,.sig-filters,#lanes,.sig-actions,.sig-footer,.sig-footer>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sig-heading{justify-content:space-between;align-items:baseline;color:#4b5563;font-size:12px;gap:8px}
.sig-heading,.sig-filters,#lanes{margin-bottom:12px}
#signal-panel button:not(.lk),.sig-filters select,#search{min-height:36px;padding:6px 12px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#374151;font:inherit;font-weight:500;line-height:1.35;cursor:pointer}
#signal-panel button:not(.lk):hover:not(:disabled){border-color:#0b5fd6;color:#0848a6;background:#eff6ff}
#signal-panel button:disabled{opacity:.52;cursor:default}
#signal-panel #lanes button{border-color:#e5e7eb;border-radius:999px;font-weight:600}
#signal-panel #lanes button[aria-pressed=true]{background:var(--sig-bg,#111827);border-color:var(--sig-fg,#111827);color:var(--sig-fg,#fff)}
#signal-panel [data-lane=mysli],#signal-panel [data-lane=alert]{--sig-bg:#e8f0fd;--sig-fg:#0848a6}
#signal-panel [data-lane=pm]{--sig-bg:#f1eafe;--sig-fg:#5b21b6}
#signal-panel [data-lane=dostal]{--sig-bg:#e7f5ec;--sig-fg:#166534}
#signal-panel [data-lane=niedostal]{--sig-bg:#fef3e2;--sig-fg:#92400e}
.sig-filters{gap:10px}
#search{flex:1 1 270px;min-width:0;cursor:text}
.sig-filters label{display:flex;align-items:center;gap:6px;padding:0 6px;cursor:pointer}
#signal-source{max-width:230px}
#changed{margin:0;width:16px;height:16px;accent-color:#0b5fd6}
.sig-box{border:1px solid #e5e7eb;background:white;border-radius:12px;overflow:hidden}
.sig-box table{table-layout:fixed}
.sig-box .t th{padding:10px 12px;color:#4b5563;font-size:12px;font-weight:600;background:#f9fafb}
.sig-box .t th:first-child{width:34%}
.sig-box .t th:nth-child(2){width:14%}
.sig-box .t th:nth-child(3),.sig-box .t th:nth-child(4){width:16%}
.score-points{display:inline-block;font-variant-numeric:tabular-nums;font-size:12px;font-weight:700;color:#0848a6;background:#e8f0fd;border-radius:6px;padding:3px 8px;white-space:nowrap}
.score-points[data-zero]{background:#f3f4f6;color:#4b5563}
.sig-score summary{color:#0848a6;width:max-content;max-width:100%}
.sig-score summary:focus-visible{outline:2px solid #0b5fd6;outline-offset:3px}
.sig-score p{margin:6px 0 0;color:#374151}
.sig-box .t td{padding:12px;overflow-wrap:anywhere;line-height:1.4;font-size:12px}
.sig-box .t :is(th,td):first-child{padding-left:20px}
.sig-box .t :is(th,td):last-child{padding-right:20px}
.sig-box tbody tr:hover{background:#fafbfc}
.sig-box .lk{display:block;color:#111827;font-size:13px;overflow-wrap:anywhere;max-width:100%;text-align:left}
.sig-box .lk:hover{color:#0b5fd6}
.sig-org,.sig-date{margin-top:4px;color:#4b5563}
.sig-tag{display:inline-block;padding:3px 8px;border-radius:999px;font-weight:600;background:var(--sig-bg,#f3f4f6);color:var(--sig-fg,#4b5563)}
#signal-panel .sig-actions button[data-decision=accepted]{color:white;background:#0b5fd6;border-color:#0b5fd6;font-weight:600}
#signal-panel .sig-actions [data-decision=accepted]:hover:not(:disabled){color:white;background:#0848a6}
#sig-empty{padding:24px 20px}
.sig-footer{justify-content:space-between;padding:10px 20px;color:#4b5563;border-top:1px solid #e5e7eb;font-variant-numeric:tabular-nums}
@media(max-width:900px){
  .sig-box .t,.sig-box tbody{display:block}
  .sig-box thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .sig-box tbody tr{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start;padding:14px;gap:10px;border-bottom:1px solid #e5e7eb}
  .sig-box tbody tr:last-child{border-bottom:0}
  .sig-box .t #results tr td{padding:0;border:0}
  .sig-box td:first-child,.sig-box td:last-child,.sig-box td:nth-child(4){grid-column:1/-1}
  .sig-box td:nth-child(3){text-align:right}
  .sig-box .lk{font-size:14px}
  .sig-footer{padding:10px 14px}
}
@media(max-width:560px){
  #search,#signal-source{flex:1 1 100%;width:100%;max-width:100%}
  .sig-filters label{width:100%;min-height:30px}
  #sort{flex:1;min-width:0}
  #signal-panel :is(.sig-filters,#lanes) button{font-size:12px;padding:6px 9px}
  .sig-actions button,.sig-footer button{flex:1}
  .sig-footer>div{width:100%}
}
`

export const signalJS = String.raw`
function priorityBadge(row){
  const points=row.score?.points
  if(!Number.isFinite(points))return el('span','wf-note','Brak oceny')
  const badge=el('span','score-points',points+'/100')
  badge.setAttribute('aria-label','Punktacja '+points+' na 100')
  if(points===0)badge.dataset.zero=''
  return badge
}
function comparePriority(a,b){
  return (b.score?.points??-1)-(a.score?.points??-1)
}
;(()=>{
  const byId=id=>document.getElementById(id)
  const search=byId('search'), sort=byId('sort'), changed=byId('changed'), source=byId('signal-source')
  const tabs={all:'Wszystkie',mysli:'Myśli o dotacji',pm:'Rekrutacje',dostal:'Dofinansowanie',
    niedostal:'Bez dotacji',alert:'Nowe nabory',monitor:'Obserwacja',rejected:'Archiwum'}
  const sources={all:'Wszystkie źródła',podcasts:'Podcasty',zynt:'Zynt',loopster:'Loopster',
    bettercontact:'BetterContact',contacts:'Z kontaktem',pilot:'Pilotaż'}
  const pageSize=8
  let pending=[], rejected=[], pilots=new Set(), tab='all', page=0, day=''
  const normalize=value=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').trim()
  const index=new WeakMap()
  function keywords(row){
    if(!index.has(row)){
      index.set(row,normalize([row.org,row.nip,row.signal?.applicationId,row.signal?.title,row.signal?.evidence,
        row.call?.title,row.call?.evidence,sourceLabel(row),signalLabel(row),
        ...(row.contacts||[]).flatMap(c=>[c.contact,c.email,c.phone,c.provider,c.candidate])].join(' ')))
    }
    return index.get(row)
  }
  const publishers=el('optgroup','')
  publishers.label='Źródła sygnałów'
  const publisher=new WeakMap()
  function setPublishers(rows){
    const value=source.value, names=new Set()
    for(const row of rows){
      const label=sourceLabel(row)
      publisher.set(row,'publisher:'+label)
      if(!Object.values(sources).includes(label))names.add(label)
    }
    publishers.replaceChildren(...[...names].sort(byOrg.compare).map(name=>new Option(name,'publisher:'+name)))
    source.value=value
    if(!source.value)source.value='all'
  }
  function inSource(row,id){
    if(id.startsWith('publisher:'))return publisher.get(row)===id
    return id==='pilot'?pilots.has(row.clientId):belongs(row,id)
  }
  const timestamp=row=>row.signal?.at||row.call?.opens||''
  const deadline=row=>row.signal?.expires||row.call?.deadline
  const upcoming=row=>deadline(row)>=day?deadline(row):'9999-12-31'
  const byOrg=new Intl.Collator('pl',{sensitivity:'base',numeric:true})
  const compare={
    recent:(a,b)=>timestamp(b).localeCompare(timestamp(a)),
    score:(a,b)=>comparePriority(a,b)||compare.recent(a,b),
    org:(a,b)=>byOrg.compare(a.org,b.org),
    deadline:(a,b)=>upcoming(a).localeCompare(upcoming(b))
  }
  function decision(row,value,label){
    const button=el('button','',label)
    button.type='button'
    button.dataset.decision=value
    button.onclick=async()=>{
      const buttons=button.parentElement.querySelectorAll('button')
      buttons.forEach(b=>b.disabled=true)
      try{await reviewSignal(row,value)}
      finally{buttons.forEach(b=>b.disabled=false)}
    }
    return button
  }
  function evidence(row){
    const record=row.signal||row.call
    const name=sourceLabel(row)
    const cell=el('td','')
    try{
      const url=new URL(record.url)
      if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error()
      cell.append(Object.assign(el('a','',name),{href:url.href,target:'_blank',rel:'noopener noreferrer'}))
    }catch{cell.append(name)}
    const day=row.signal?.at||(!row.signal&&row.call?.deadline)
    if(day)cell.append(el('div','sig-date',(belongs(row,'zynt')?'Data wykrycia · ':row.signal?'':'Do ')+date(day)))
    if(row.signal&&deadline(row))cell.append(el('div','sig-date','Termin · '+date(deadline(row))))
    return cell
  }
  function renderRow(row){
    const title=el('button','lk',row.signal?.title||row.call?.title||row.org)
    title.type='button'
    title.onclick=()=>selectLead(row.key)
    const metadata=[row.org,pilots.has(row.clientId)&&'Pilotaż',row.nip&&'NIP '+row.nip,
      row.contacts?.length>0&&'Kontakt do weryfikacji',row.changed&&'Nowy lub zmieniony']
    const first=el('td','',title,el('div','sig-org',metadata.filter(Boolean).join(' · ')))
    const badge=el('span','sig-tag',signalLabel(row))
    badge.dataset.lane=signalType(row)
    const actions=el('div','sig-actions')
    if(tab==='rejected')actions.append(decision(row,'pending','Przywróć'))
    else{
      if(row.reasons?.includes('opt-out'))actions.append(el('span','','Rezygnacja z kontaktu'))
      else actions.append(decision(row,'accepted','Akceptuj'))
      actions.append(decision(row,'rejected','Archiwizuj'))
    }
    const points=priorityBadge(row)
    const score=el('td','sig-score')
    if(row.score?.reasons?.length){
      const summary=el('summary','',points)
      summary.setAttribute('aria-label','Uzasadnienie punktacji '+points.textContent+' · '+row.org)
      score.append(el('details','',summary,...row.score.reasons.map(reason=>el('p','',reason))))
    }else score.append(points)
    const tr=el('tr','',first,el('td','',badge),evidence(row),score,el('td','',actions))
    tr.dataset.key=row.key
    return tr
  }
  function draw(){
    byId('queue-title').textContent=tab==='rejected'?'Archiwum sygnałów':'Sygnały do akceptacji'
    byId('pending-count').textContent='('+fmt(tab==='rejected'?rejected.length:pending.length)+')'
    const terms=normalize(search.value).split(/\s+/).filter(Boolean)
    const match=row=>(!changed.checked||row.changed)&&terms.every(term=>keywords(row).includes(term))
    const pool=pending.filter(match), archived=rejected.filter(match)
    const inTab=tab==='rejected'?archived:tab==='all'?pool:pool.filter(row=>signalType(row)===tab)
    const totals=new Map()
    for(const row of inTab){
      const id=publisher.get(row)
      totals.set(id,(totals.get(id)||0)+1)
    }
    for(const option of source.options){
      const id=option.value, named=id.startsWith('publisher:')
      const count=named?(totals.get(id)||0):inTab.filter(row=>inSource(row,id)).length
      option.textContent=(named?id.slice('publisher:'.length):sources[id])+' · '+fmt(count)
    }
    const scoped=pool.filter(row=>inSource(row,source.value))
    const counts={all:scoped.length,rejected:archived.filter(row=>inSource(row,source.value)).length}
    for(const row of scoped){
      const type=signalType(row)
      counts[type]=(counts[type]||0)+1
    }
    for(const button of byId('lanes').children){
      const id=button.dataset.lane
      button.textContent=tabs[id]+' · '+fmt(counts[id]||0)
      button.setAttribute('aria-pressed',String(tab===id))
    }
    const results=inTab.filter(row=>inSource(row,source.value)).sort(compare[sort.value])
    page=Math.max(0,Math.min(page,Math.ceil(results.length/pageSize)-1))
    const start=page*pageSize, visible=results.slice(start,start+pageSize)
    byId('results').replaceChildren(...visible.map(renderRow))
    byId('sig-empty').hidden=!!results.length
    byId('sig-empty').textContent=tab==='rejected'?'Brak zarchiwizowanych sygnałów w tym filtrze.':'Brak sygnałów do akceptacji w tym filtrze.'
    byId('sig-prev').disabled=page===0
    byId('sig-next').disabled=start+pageSize>=results.length
    byId('sig-range').textContent=results.length?fmt(start+1)+'–'+fmt(start+visible.length)+' z ':'Wyniki · '
    byId('total').textContent=fmt(results.length)
  }
  function resetPage(){page=0;draw()}
  function scroll(){byId('sygnaly').scrollIntoView({block:'start'})}
  function reset(id){
    tab=Object.hasOwn(tabs,id)?id:'all'
    source.value=Object.hasOwn(sources,id)?id:'all'
    search.value=''
    changed.checked=id==='changed'
    sort.value=data.icp?'score':'recent'
    resetPage()
  }
  for(const id of Object.keys(tabs)){
    const button=el('button','')
    button.type='button'
    button.dataset.lane=id
    button.onclick=()=>{tab=id;resetPage()}
    byId('lanes').append(button)
  }
  for(const [id,label] of Object.entries(sources))source.add(new Option(label,id))
  source.append(publishers)
  search.oninput=resetPage
  source.onchange=sort.onchange=changed.onchange=resetPage
  byId('reset').onclick=()=>reset('all')
  byId('sig-prev').onclick=()=>{page--;draw();scroll()}
  byId('sig-next').onclick=()=>{page++;draw();scroll()}
  window.setSignalFilter=id=>{
    const alias={intent:'mysli',jobs:'pm',award:'dostal',retry:'niedostal'}
    reset(alias[id]||id)
  }
  window.queueState=()=>({page,tab,search:search.value,sort:sort.value,source:source.value,changed:changed.checked})
  window.restoreQueue=state=>{
    page=state.page
    tab=state.tab
    search.value=state.search
    sort.value=state.sort
    source.value=state.source
    changed.checked=state.changed
  }
  window.renderSignals=(pendingRows,data)=>{
    pending=pendingRows
    day=data.day
    setPublishers(data.rows)
    const denied=new Map((data.reviews||[]).filter(r=>r.decision==='rejected').map(r=>[r.key,r.revision]))
    rejected=data.rows.filter(row=>denied.has(row.key)&&denied.get(row.key)===row.revision)
    pilots=new Set(data.clients.filter(client=>client.pilot).map(client=>client.id))
    draw()
  }
})()
`
