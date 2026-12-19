export const analyticsHTML=`
<section id="salesReport" aria-labelledby="analityka">
  <div class="wf-heading">
    <h2 id="analityka">Analityka sprzedaży</h2>
    <span id="salesScope"></span>
  </div>
  <p id="salesNotice" role="status"></p>
  <div class="sales-grid">
    <article class="wf-box">
      <h3>Lejek sprzedaży</h3>
      <p>Wybierz etap, żeby zobaczyć organizacje, które do niego dotarły.</p>
      <div id="salesFunnel"></div>
      <p>Konwersja pokazuje, jaki odsetek organizacji z poprzedniego etapu przeszedł do kolejnego. Pominiętych etapów nie dopisujemy.</p>
    </article>
    <aside class="wf-box">
      <h3>Potencjał w ostatnim skanie</h3>
      <p>Wybierz przedział, żeby otworzyć najlepszy sygnał każdej organizacji.</p>
      <div id="scanChart"></div>
      <div id="salesNext"></div>
    </aside>
    <article class="wf-box">
      <h3>Skuteczność źródeł</h3>
      <p>Wyniki według typu sygnału przypisanego do organizacji.</p>
      <div id="sourceStats"></div>
    </article>
    <article class="wf-box">
      <h3>Skuteczność punktacji</h3>
      <p>Odsetek klientów wśród leadów w każdym przedziale punktowym.</p>
      <div id="scoreStats"></div>
      <h3 class="loss-title">Powody utraty</h3>
      <div id="lossChart"></div>
    </article>
  </div>
  <details id="salesMethod">
    <summary>Jak liczymy wyniki?</summary>
    <p>Wykres potencjału pokazuje najwyższą aktualną punktację organizacji. W tabelach „W skanie” obejmuje organizacje z ostatniego skanu według przypisanego źródła i punktacji. Do leadów zaliczamy organizacje z aktualną akceptacją lub zapisaną historią sprzedaży, także spoza skanu. Każdą liczymy raz. Pierwsza zmiana etapu utrwala źródło i punkty. Do tego czasu używamy najwcześniej zaakceptowanego sygnału, a przed akceptacją najwyżej ocenionego.</p>
    <p>W lejku liczymy zapisane etapy, nawet jeśli później utracisz szansę. Ostatni status decyduje o wygranej lub utracie. Procent wygranych to liczba obecnych klientów podzielona przez liczbę leadów. Kreska oznacza brak podstaw do obliczenia wskaźnika.</p>
  </details>
</section>`

export const analyticsCSS=`
#salesReport{font-variant-numeric:tabular-nums;line-height:1.45}
#salesReport :is(h2,h3,p){margin:0}
#analityka{font-size:19px;color:var(--ink)}
#salesReport h3{font-size:16px}
#salesReport p,#salesMethod{color:var(--sub);font-size:12px;line-height:1.55}
#salesReport p{margin-top:5px}
#salesReport #salesNotice:not(:empty){padding:10px 14px;background:#FEF3E2;color:#854209;border-radius:8px;margin-bottom:12px}
.sales-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:16px;align-items:stretch}
.sales-grid>.wf-box{padding:20px;overflow-wrap:anywhere}
#salesReport .loss-title{margin-top:22px}
#salesFunnel,#scanChart,#lossChart,#sourceStats,#scoreStats{margin:16px 0 6px}
.sales-line{width:100%;display:grid;align-items:center;grid-template-columns:134px 1fr 52px 83px;gap:10px;text-align:right;font-size:13px;border:0;background:none;color:var(--ink);padding:8px 0}
.sales-line>:first-child{text-align:left}
.sales-line:first-child{font-size:11px;color:var(--sub);padding:0 0 6px;border-bottom:1px solid var(--line)}
button.sales-line:not(:disabled):hover,button.sales-line[aria-expanded=true]{color:var(--blue);background:#f5f9ff}
.sales-line:disabled{color:var(--sub)}
.sales-line i{border-radius:3px;display:block;background:#edf1f7;height:12px}
.sales-line i b{display:block;height:100%;border-radius:inherit;background:var(--blue)}
#scanChart .sales-line i b,.sales-line[data-step=won] i b{background:#08775f}
#lossChart .sales-line{grid-template-columns:130px 1fr 32px 55px}
#lossChart i b{background:#c66a22}
#salesNext{border-top:1px solid var(--line);margin-top:18px;padding-top:16px;font-size:13px}
#salesNext a{display:inline-block;font-weight:600;margin-top:8px}
.sales-orgs{max-height:176px;overflow:auto;line-height:1.5;padding:6px 12px;border-left:2px solid var(--blue);font-size:13px}
.sales-orgs>*{display:block;padding:4px 0}
.sales-grid table{width:100%;border-collapse:collapse;font-size:12px;text-align:right}
.sales-grid :is(th,td){padding:10px 4px;border-bottom:1px solid var(--line)}
.sales-grid thead th{color:var(--sub);font-size:11px;font-weight:600}
.sales-grid tbody th{font-weight:500}
.sales-grid tr>:first-child{text-align:left;padding-left:0}
.sales-grid tr>:last-child{padding-right:0;font-weight:600}
.sales-grid tbody tr:last-child>*{border-bottom:0}
#salesMethod{margin-top:14px;max-width:840px}
#salesMethod summary{font-weight:600;color:var(--blue)}
.sales-edit{display:flex;align-items:end;flex-wrap:wrap;gap:10px;padding:14px var(--pad);font-size:13px;background:#f8fafc;border-bottom:1px solid var(--line)}
.sales-edit label{display:grid;gap:5px;color:var(--sub);font-size:12px;font-weight:600}
.sales-edit select{height:36px;border:1px solid #d1d5db;border-radius:8px;background:white;padding:0 10px;color:var(--ink);font-size:13px}
.sales-edit .wf-button{min-height:36px}
.sales-edit a{margin-left:auto;line-height:36px}
.sales-edit p{width:100%;color:var(--sub);font-size:12px}
@media(max-width:1110px){.sales-grid{grid-template-columns:1fr}}
@media(max-width:600px){
  .sales-grid>.wf-box{padding:14px}
  .sales-line,#lossChart .sales-line{grid-template-columns:108px 1fr 30px 60px;gap:5px;font-size:12px}
  .sales-line:first-child{font-size:10px}
  .sales-grid table{font-size:11px}
  .sales-grid :is(th,td){padding:8px 2px}
  .sales-grid thead th{font-size:10px}
  .sales-edit label{width:100%}
}
`

export const analyticsJS=String.raw`
const sales=(()=>{
  const stages={accepted:'Akceptacja',contact:'Kontakt',reply:'Odpowiedź',demo:'Umówione demo',pilot:'Pilotaż',won:'Klient',lost:'Utracona szansa'}
  const steps=['accepted','contact','reply','demo','pilot','won']
  const losses={budget:'Brak budżetu',need:'Brak potrzeby',timing:'Zły moment',competitor:'Konkurencja',silence:'Brak odpowiedzi',other:'Inny powód'}
  const sources={signed:'Podpisana umowa',selected:'Wybór projektu',retry:'Odmowa dotacji',intent:'Plan wniosku',alert:'Nabór',jobs:'Rekrutacja',podcast:'Podcast',zynt:'Zynt',reserve:'Lista rezerwowa',context:'Pozostałe'}
  const percent=(n,d)=>d?(n/d).toLocaleString('pl-PL',{style:'percent',maximumFractionDigits:1}):'—'
  let events=[],loaded=!data.hosted,failed=false,writing=false,epoch=0
  const endpoint='/dashboard/sales'
  const orgId=row=>row.orgKey||row.key

  // Keep the first recorded attribution even if the lead leaves the current scan.
  function accounts(){
    const orgs=new Map()
    const decisions=new Map(data.reviews.map(r=>[r.key,r]))
    const ranked=rows.toSorted((a,b)=>(b.score?.points??0)-(a.score?.points??0)||a.key.localeCompare(b.key))
    for(const row of ranked){
      const id=orgId(row)
      if(!orgs.has(id))orgs.set(id,{row,best:row,seen:new Set(),converted:new Set()})
      const org=orgs.get(id),review=decisions.get(row.key)
      if(review?.decision==='accepted'&&(!org.acceptedAt||review.updatedAt<org.acceptedAt)){
        org.row=row
        org.acceptedAt=review.updatedAt
        org.seen.add('accepted')
      }
    }
    for(const event of events){
      if(!orgs.has(event.orgKey))orgs.set(event.orgKey,{seen:new Set(),converted:new Set()})
      const org=orgs.get(event.orgKey)
      org.first??=event
      org.current=event
      org.seen.add('accepted')
      const previous=steps[steps.indexOf(event.stage)-1]
      if(org.seen.has(previous))org.converted.add(event.stage)
      org.seen.add(event.stage)
    }
    return [...orgs.values()].map(org=>({
      ...org,source:org.first?.scenario??org.row?.scenario??'context',
      score:org.first?.score??org.row?.score?.points,
      stage:org.current?.stage??(org.acceptedAt?'accepted':null)
    }))
  }
  function bar(n,total){
    const fill=el('b','')
    fill.style.width=(total?100*n/total:0)+'%'
    return el('i','',fill)
  }
  function chart(id,labels,sets,total){
    const funnel=id==='salesFunnel',scan=id==='scanChart'
    const node=$(id)
    const expanded=node.querySelector('[aria-expanded=true]')?.dataset.step
    node.replaceChildren(el('div','sales-line',el('span','',funnel?'Etap':scan?'Punkty':'Powód'),
      el('span',''),el('span','','Org.'),el('span','',funnel?'Konwersja':'Udział')))
    let previous
    for(const [stage,group] of sets){
      const count=group.length
      const rate=!funnel?percent(count,total):previous?percent(group.filter(o=>o.converted.has(stage)).length,sets.get(previous).length):'—'
      const button=el('button','sales-line',el('span','',labels?.[stage]??stage),bar(count,total),el('strong','',fmt(count)),el('span','',rate))
      button.dataset.step=stage
      button.disabled=!count
      const list=el('div','sales-orgs')
      list.hidden=true
      button.setAttribute('aria-expanded','false')
      button.onclick=()=>{
        list.hidden=!list.hidden
        button.setAttribute('aria-expanded',String(!list.hidden))
        if(list.hidden||list.childElementCount)return
        for(const {row,stage} of group){
          if(!row){list.append(el('span','','Poza skanem · '+stages[stage]));continue}
          const link=el('a','',row.org+' · '+(scan?row.score.points+' pkt':stages[stage]))
          link.dataset.page='leady'
          link.dataset.key=row.key
          link.href=pageURL('leady',null,row.key)
          list.append(link)
        }
      }
      node.append(button,list)
      if(expanded===stage&&count)button.click()
      previous=stage
    }
  }
  function breakdown(id,label,groups){
    const table=el('table',''),head=el('tr',''),body=el('tbody','')
    for(const name of [label,'W skanie','Leady','Odp.','Demo','Klienci','Wygrane'])
      head.append(Object.assign(el('th','',name),{scope:'col'}))
    for(const [name,group] of groups){
      const leads=group.filter(o=>o.stage)
      const won=leads.filter(o=>o.stage==='won').length
      const values=[group.filter(o=>o.row).length,leads.length,leads.filter(o=>o.seen.has('reply')).length,
        leads.filter(o=>o.seen.has('demo')).length,won]
      body.append(el('tr','',Object.assign(el('th','',name),{scope:'row'}),
        ...values.map(n=>el('td','',fmt(n))),el('td','',percent(won,leads.length))))
    }
    table.append(el('thead','',head),body)
    $(id).replaceChildren(table)
  }
  function report(){
    const unavailable=failed||!$('reviewError').hidden
    $('salesNotice').textContent=unavailable?'Nie udało się odczytać danych sprzedaży. Odśwież panel.':
      !loaded||!reviewsReady?'Pobieranie danych sprzedaży…':
      !data.hosted?'Raport offline pokazuje tylko skan i lokalne akceptacje. Etapy sprzedaży są dostępne w panelu online.':''
    const ready=loaded&&reviewsReady&&!unavailable
    $('salesReport').querySelector('.sales-grid').hidden=!ready
    $('salesMethod').hidden=!ready
    $('salesScope').textContent=''
    if(!ready)return
    const all=accounts(),leads=all.filter(o=>o.stage)
    const won=leads.filter(o=>o.stage==='won'),lost=leads.filter(o=>o.stage==='lost')
    $('salesScope').textContent='Skan z '+date(data.day)+' · '+fmt(all.filter(o=>o.row).length)+' org. · '+fmt(rows.length)+' sygnałów'
    const funnel=new Map(steps.map(stage=>
      [stage,stage==='won'?won:leads.filter(o=>o.seen.has(stage))]))
    chart('salesFunnel',stages,funnel,leads.length)
    if(lost.length){
      const byReason=Map.groupBy(lost,o=>o.current.reason)
      chart('lossChart',losses,new Map([...byReason].sort((a,b)=>b[1].length-a[1].length)),lost.length)
    }else $('lossChart').replaceChildren(el('p','','Brak utraconych szans. Po wybraniu etapu „Utracona szansa” w briefie podaj powód.'))
    const next=$('salesNext')
    const link=el('a','',accepted.length?'Otwórz leady':'Przejrzyj sygnały')
    link.dataset.page=accepted.length?'leady':'sygnaly'
    next.replaceChildren(el('strong','',leads.length?'Klienci wśród leadów · '+percent(won.length,leads.length):'Zacznij od akceptacji sygnału'),
      el('p','',leads.length?'Otwarte szanse · '+fmt(leads.length-won.length-lost.length)+'   /   Utracone · '+fmt(lost.length):
      'Wybierz sygnał i zaakceptuj go. Potem aktualizuj etap sprzedaży w briefie organizacji.'),link)
    const grouped=Map.groupBy(all,o=>o.source)
    breakdown('sourceStats','Sygnał',[...grouped].sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>[sources[k]||'Inne',v]))
    const ranges=[[80,100],[60,79],[40,59],[20,39],[0,19]]
    const bands=ranges.map(([lo,hi])=>[lo+'–'+hi,all.filter(o=>o.score>=lo&&o.score<=hi)])
    const scan=all.filter(o=>o.best?.score).map(o=>({row:o.best}))
    const distribution=ranges.map(([lo,hi])=>[lo+'–'+hi,scan.filter(o=>o.row.score.points>=lo&&o.row.score.points<=hi)])
    chart('scanChart',null,new Map(distribution),scan.length)
    const unknown=all.filter(o=>o.score==null)
    if(unknown.length)bands.push(['Brak',unknown])
    breakdown('scoreStats','Punkty',bands)
    updateLinks()
  }
  function history(orgKey){
    return events.filter(e=>e.orgKey===orgKey).map(e=>({
      at:e.at,name:'Etap sprzedaży',detail:stages[e.stage]+(e.reason?' · '+losses[e.reason]:'')
    }))
  }
  function editor(row){
    const box=el('div','sales-edit')
    const link=el('a','','Analityka sprzedaży')
    link.dataset.page='analityka'
    if(!data.hosted||failed||!loaded){
      box.append(el('span','',!data.hosted?'Etapy sprzedaży są dostępne w panelu online.':
        failed?'Nie można odczytać etapów. Odśwież panel.':'Pobieranie etapu…'),link)
      return box
    }
    const current=events.findLast(e=>e.orgKey===orgId(row))
    const stage=el('select',''),reason=el('select','')
    stage.id='salesStage'
    reason.id='lossReason'
    for(const [key,name] of Object.entries(stages))stage.add(new Option(name,key))
    reason.add(new Option('Wybierz powód',''))
    for(const [key,name] of Object.entries(losses))reason.add(new Option(name,key))
    stage.value=current?.stage||'accepted'
    reason.value=current?.reason||''
    const save=el('button','wf-button wf-primary','Zapisz etap')
    const reasonLabel=el('label','','Powód utraty',reason)
    const update=()=>{
      const lost=stage.value==='lost'
      reasonLabel.hidden=!lost
      save.disabled=writing||lost&&!reason.value||
        (stage.value===(current?.stage||'accepted')&&(!lost||reason.value===current.reason))
    }
    reason.onchange=stage.onchange=update
    update()
    save.onclick=async()=>{
      if(writing||save.disabled)return
      writing=true
      epoch++
      save.disabled=stage.disabled=reason.disabled=true
      const {key,revision}=row
      const change={key,revision,stage:stage.value,reason:stage.value==='lost'?reason.value:null}
      try{
        const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify(change),redirect:'error',signal:AbortSignal.timeout(15000)})
        if(!res.ok)throw Error(String(res.status))
        const {event}=await res.json()
        if(event?.orgKey!==row.orgKey||event.stage!==change.stage||event.reason!==change.reason)throw Error()
        events.push(event)
        notify('Zapisano etap sprzedaży.')
      }catch(error){
        notify(error.message==='409'?'Zmienił się sygnał lub jego akceptacja. Odśwież panel.':'Nie udało się potwierdzić zapisu. Sprawdź historię w CRM.')
      }finally{
        writing=false
        rebuild()
      }
    }
    box.append(el('label','','Etap sprzedaży',stage),reasonLabel,save,link,
      el('p','','Wspólny etap dla całej organizacji. Zapis nie wysyła wiadomości.'))
    return box
  }
  async function sync(){
    if(!data.hosted||writing)return
    const serial=++epoch
    try{
      const res=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
      if(!res.ok)throw Error()
      const next=(await res.json()).events
      if(serial!==epoch)return
      if(!Array.isArray(next))throw Error()
      const changed=!loaded||failed||JSON.stringify(events)!==JSON.stringify(next)
      events=next
      loaded=true
      failed=false
      if(changed)rebuild()
    }catch{
      if(serial===epoch&&!failed){failed=true;rebuild()}
    }
  }
  return {editor,history,report,sync}
})()
`
