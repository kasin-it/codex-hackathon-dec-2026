import { guides } from '../sdr-brief.ts'

export const leadHTML=String.raw`
<section class="wf-lead" aria-labelledby="leady">
  <div class="wf-heading">
    <h2 id="leady">Leady <span id="leadCount"></span></h2>
    <select id="leadSort" aria-label="Sortowanie leadów">
      <option value="score">Najwięcej punktów</option>
      <option value="recent">Ostatnio zaakceptowane</option>
      <option value="org">Organizacja A–Z</option>
    </select>
  </div>
  <div class="wf-layout">
    <div id="leadList" aria-label="Zaakceptowane sygnały"></div>
    <article id="record" aria-labelledby="brief" class="wf-box"></article>
  </div>
</section>
<section class="wf-lead" aria-labelledby="crm">
  <div class="wf-heading">
    <h2 id="crm">CRM i historia sygnałów</h2>
    <span>Akceptacja sygnału nie wysyła wiadomości</span>
  </div>
  <div class="wf-layout">
    <div class="wf-box wf-manual">
      <div class="wf-row"><strong>Przekazanie do CRM</strong><span class="wf-tag">Ręcznie</span></div>
      <p><a data-page="leady">Wróć do briefu</a> · <a data-page="sygnaly">Wybierz sygnał</a></p>
      <p>Skopiuj brief do rekordu organizacji w swoim CRM. Zawiera źródła, status kontaktu i kolejny krok dla SDR.</p>
      <button id="leadCopy" class="wf-button" type="button" disabled>Kopiuj brief</button>
      <span id="leadCopyResult" role="status"></span>
      <textarea id="leadText" readonly hidden aria-label="Brief do skopiowania"></textarea>
    </div>
    <article class="wf-box" aria-labelledby="crmrec">
      <header class="wf-row">
        <div><div class="wf-caption">Historia organizacji</div><h3 id="crmrec"></h3></div>
        <span id="leadStage" class="wf-badge"></span>
      </header>
      <div class="wf-scroll">
        <table class="t">
          <thead><tr><th scope="col">Zdarzenie</th><th scope="col">Data</th><th scope="col">Szczegóły i źródło</th></tr></thead>
          <tbody id="leadHistory"></tbody>
        </table>
      </div>
    </article>
  </div>
</section>`

export const leadCSS=String.raw`
.wf-lead{font-size:14px;min-width:0;overflow-wrap:anywhere;--pad:24px}
.wf-lead h2,.wf-lead h3,.wf-lead h4,.wf-lead p,.wf-lead dl,.wf-lead dd{margin:0}
.wf-lead h2,.wf-lead h3{font-size:18px;font-weight:700;color:#111827}
.wf-lead h2 span,.wf-lead .wf-note,.wf-lead dt{font-weight:500;color:#4b5563}
.wf-lead h3{margin-top:4px;line-height:1.3}
.wf-lead h4{font-size:13px;font-weight:700;margin-bottom:6px;color:#111827}
.wf-lead a{font-weight:600;text-underline-offset:2px}
.wf-heading,.wf-row,.wf-chips,.wf-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.wf-heading,.wf-row{justify-content:space-between}
.wf-heading{align-items:baseline;color:#4b5563;font-size:12px;margin-bottom:12px}
.wf-layout{display:grid;grid-template-columns:minmax(265px,29.3%) minmax(0,1fr);gap:20px;align-items:start}
.wf-box,.wf-choice{background:white;border:1px solid #e5e7eb;border-radius:12px;min-width:0}
.wf-box{overflow:hidden}
.wf-lead header,.wf-foot{padding:16px var(--pad)}
.wf-lead header{border-bottom:1px solid #e5e7eb;align-items:flex-start}
.wf-foot{border-top:1px solid #e5e7eb;gap:12px}
.wf-chips{gap:6px}
.wf-tag,.wf-badge{display:inline-block;font-size:12px;line-height:1.45;padding:4px 10px;font-weight:600;border-radius:6px;background:#f3f4f6;color:#374151}
.wf-badge{border-radius:999px;background:#e8f0fd;color:#0848a6}
.wf-badge.wf-job{background:#f1eafe;color:#5b21b6}
.wf-lead .wf-good{background:#e7f5ec;color:#166534}
.wf-lead .wf-warn{background:#fef3e2;color:#92400e}
#leadList{display:grid;grid-template-columns:100%;gap:8px;max-height:700px;overflow:auto;scroll-padding:4px}
#leadSort{max-width:100%;font-size:13px;font-weight:500;min-height:36px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#374151;padding:6px 12px}
.wf-priority{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:1px solid #e5e7eb;padding:12px var(--pad);font-size:12px;color:#4b5563;line-height:1.55}
.wf-priority span:last-child{flex:1 1 270px;min-width:0}
.wf-reminder{padding:10px var(--pad);font-size:13px;color:#374151;border-top:1px solid #e5e7eb}
.wf-reminder .wf-button{min-height:36px;padding:0 12px}
.wf-choice{width:100%;border-radius:10px;font:inherit;color:#111827;text-align:left;cursor:pointer;padding:12px 14px;overflow-wrap:anywhere}
.wf-choice .wf-chips{margin-top:8px}
.wf-choice .wf-tag,.wf-choice .wf-badge,.wf-manual .wf-tag{padding:2px 8px;font-size:11px}
.wf-choice:hover,.wf-button:hover{border-color:#0b5fd6}
.wf-choice[aria-pressed=true]{border:2px solid #0b5fd6;background:#f5f9ff;padding:11px 13px}
.wf-choice:focus-visible{outline-offset:-4px}
.wf-choice .wf-note{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wf-caption{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#4b5563}
#brief{font-size:20px}
#record header{padding-block:18px}
.wf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:20px 28px;padding:20px var(--pad);font-size:13px;line-height:1.5;color:#374151}
.wf-grid dl{display:grid;grid-template-columns:minmax(80px,31%) minmax(0,1fr);gap:6px 10px}
.wf-grid div+dl,.wf-grid p+p,.wf-grid p+dl,.wf-grid .wf-sub,.wf-grid .candidate,.wf-grid .wf-note{margin-top:6px}
.wf-grid .candidate strong,.wf-note{display:block}
.wf-grid .candidate{color:#92400e}
.wf-note{font-size:12px;line-height:1.5;margin-top:3px}
.wf-sub{background:#f9fafb;border:1px solid #e5e7eb;padding:12px;border-radius:8px}
.wf-check{display:flex;align-items:baseline;gap:8px}
.wf-check span{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;font-weight:700;font-size:11px}
.wf-next{flex:1 1 260px;padding:8px 12px;border-radius:8px;font-size:12px;line-height:1.45}
.wf-button{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid #d1d5db;border-radius:8px;font:inherit;font-weight:600;color:#111827;background:white;cursor:pointer;text-decoration:none}
.wf-button.wf-primary{background:#0b5fd6;color:white;border-color:#0b5fd6}
.wf-button.wf-primary:hover{background:#0848a6}
.wf-button:disabled{opacity:.55;cursor:default}
.wf-manual{padding:16px}
.wf-manual p{font-size:13px;color:#374151;line-height:1.5;margin:8px 0 12px}
.wf-manual .wf-button{min-height:36px;font-size:13px;padding:0 12px}
#leadText{margin-top:8px;width:100%;min-height:140px;font:inherit}
#leadCopyResult{font-size:12px}
.wf-scroll{overflow:auto;max-height:480px}
.wf-scroll table{font-size:13px;line-height:1.45;table-layout:fixed}
.wf-scroll .t :is(th,td){padding:10px 12px}
.wf-scroll .t :is(th,td):first-child{width:27%;padding-left:var(--pad);font-weight:600}
.wf-scroll .t :is(th,td):nth-child(2){width:122px}
.wf-scroll .t :is(th,td):last-child{padding-right:var(--pad);color:#374151}
.wf-scroll .t th{position:sticky;top:0;background:#f9fafb;font-size:12px;color:#4b5563}
@media(max-width:900px){
  .wf-layout{grid-template-columns:minmax(0,1fr);gap:12px}
  #leadList{max-height:260px}
  .wf-lead{--pad:16px}
}
@media(max-width:560px){
  .wf-scroll .t,.wf-scroll .t :is(tbody,tr,td){display:block}
  .wf-scroll thead{display:none}
  .wf-scroll .t tr{padding:12px var(--pad);border-bottom:1px solid #e5e7eb}
  .wf-scroll .t tr td:nth-child(n){width:auto;border:none;padding:0}
  .wf-scroll .t tr td:nth-child(2){font-size:12px;color:#4b5563;margin:2px 0 4px}
}
`

export const leadJS=String.raw`
;(()=>{
  const byId=id=>document.getElementById(id)
  const guides=${JSON.stringify(guides)}
  function part(tag,cls,...children){
    const node=document.createElement(tag)
    node.className=cls
    node.append(...children.filter(Boolean))
    return node
  }
  const note=text=>part('span','wf-note',text)
  const block=(heading,...content)=>part('div','',part('h4','',heading),...content)
  const join=items=>items.filter(Boolean).join(' · ')
  const dateOf=r=>r.signal?.at||r.call?.opens||''
  const day=value=>value?new Date(value).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'short',year:'numeric'}):''
  const unique=list=>[...new Set(list.filter(Boolean))]
  function action(name,id,run,primary=false){
    return Object.assign(part('button','wf-button'+(primary?' wf-primary':''),name),{id,type:'button',onclick:run})
  }
  function link(url,label){
    try{
      const u=new URL(url)
      if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null
      return Object.assign(part('a','',label||u.hostname.replace(/^www\./,'')),{href:u.href,target:'_blank',rel:'noopener noreferrer'})
    }catch{return null}
  }
  function facts(pairs){
    const list=part('dl','')
    for(const [name,value] of pairs)if(value)list.append(part('dt','',name),part('dd','',value))
    return list
  }
  const scenario=r=>r.scenario||(r.signal?.id.startsWith('zynt:')?'zynt':r.signal?.kind||'alert')
  function chips(row,held){
    const color={jobs:'wf-job',signed:'wf-good',selected:'wf-good',retry:'wf-warn'}[scenario(row)]
    return part('span','wf-chips',part('span','wf-badge '+(color||''),signalLabel(row)),
      part('span','wf-tag'+(held?' wf-warn':''),held?'Kontakt wstrzymany':'Do weryfikacji'))
  }
  function contactInfo(c){
    const candidate=c.candidate&&c.provider==='BetterContact'
    return part('div','wf-sub',part('strong','',c.contact),c.role&&part('p','',c.role),
      part('p','',join([c.email,c.phone])),
      candidate&&part('p','candidate',part('strong','','BetterContact · do weryfikacji'),c.candidate),
      note(link(c.url,c.url?.startsWith('https://radon.nauka.gov.pl/')?'RAD-on · rejestr instytucji':'Źródło kontaktu')))
  }
  function check(text,ok){
    const mark=part('span',ok?'wf-good':'wf-warn',ok?'✓':'?')
    mark.setAttribute('aria-hidden','true')
    return part('p','wf-check',mark,text)
  }

  function orderLeads(accepted,reviews){
    const updated=row=>reviews.get(row.key)?.updatedAt||''
    const recent=(a,b)=>updated(b).localeCompare(updated(a))
    const compare=byId('leadSort').value==='score'?(a,b)=>comparePriority(a,b)||recent(a,b):
      byId('leadSort').value==='org'?(a,b)=>a.org.localeCompare(b.org,'pl'):recent
    return accepted.toSorted(compare)
  }
  function leadList(accepted,selected,stale){
    const list=byId('leadList'),scroll=list.scrollTop
    byId('leadCount').textContent='('+fmt(accepted.length)+')'
    list.replaceChildren()
    if(!accepted.length){
      list.append(part('div','wf-box wf-manual',part('strong','','Brak zaakceptowanych sygnałów'),
        part('p','','Wybierz organizację w tabeli sygnałów. Po akceptacji jej brief trafi na tę listę.')))
    }
    for(const row of accepted){
      const choice=part('button','wf-choice',part('span','wf-row',part('strong','',row.org),priorityBadge(row)),
        note((row.signal||row.call).title),chips(row,stale||row.attempted||row.status==='hold'))
      choice.type='button'
      choice.dataset.key=row.key
      choice.setAttribute('aria-pressed',String(row.key===selected?.key))
      choice.onclick=()=>selectLead(row.key)
      list.append(choice)
    }
    list.scrollTop=scroll
    const active=list.querySelector('[aria-pressed=true]')
    if(active) {
      const area=list.getBoundingClientRect(),box=active.getBoundingClientRect()
      if(box.top<area.top||box.bottom>area.bottom)list.scrollTop+=box.top-area.top
    }
  }

  function history(rows,reviews){
    const tbody=byId('leadHistory')
    tbody.replaceChildren()
    tbody.parentNode.parentNode.scrollTop=0
    const events=rows.length?sales.history(rows[0].orgKey):[],calls=new Set()
    for(const row of rows){
      const {signal:s,call:c}=row
      if(s)events.push({at:s.at||'',name:signalLabel(row),detail:s.title,source:link(s.url,sourceLabel(row)),
        note:scenario(row)==='zynt'?'Data wykrycia':s.applicationId})
      if(c&&!calls.has(c.id)){
        calls.add(c.id)
        events.push({at:c.opens||'',name:'Nabór',detail:c.title,source:link(c.url,'Regulamin i nabór'),note:'Termin '+day(c.deadline)})
      }
      const review=reviews.get(row.key)
      if(review&&review.revision===row.revision&&review.decision!=='pending')
        events.push({at:review.updatedAt,name:review.decision==='accepted'?'Akceptacja sygnału':'Archiwizacja sygnału',detail:(s||c).title})
      if(row.attempted)events.push({at:'',name:'Próba kontaktu',detail:row.delivery==='accepted'?
        'Dostawca przyjął wiadomość. Doręczenie niepotwierdzone.':'Sprawdź wynik w rejestrze wysyłek przed ponownym kontaktem.'})
    }
    for(const e of events.sort((a,b)=>b.at.localeCompare(a.at))){
      tbody.append(part('tr','',part('td','',e.name),part('td','',day(e.at)||'Brak daty'),
        part('td','',e.detail,e.note&&note(e.note),e.source&&note(e.source))))
    }
  }

  function enableCopy(text){
    const btn=byId('leadCopy'),status=byId('leadCopyResult'),area=byId('leadText')
    btn.disabled=!text
    status.textContent=''
    area.hidden=true
    area.value=''
    btn.onclick=async function copy(){
      try{
        await navigator.clipboard.writeText(text)
        if(btn.onclick===copy)status.textContent='Skopiowano'
      }catch{
        if(btn.onclick!==copy)return
        area.value=text
        area.hidden=false
        area.select()
        status.textContent='Skopiuj zaznaczony tekst'
      }
    }
  }


  window.renderLeads=(accepted,selectedKey,data)=>{
    const reviews=new Map((data.reviews||[]).map(r=>[r.key,r]))
    const ordered=orderLeads(accepted,reviews)
    const row=selectedKey?data.rows.find(r=>r.key===selectedKey):ordered[0]
    const record=byId('record')
    leadList(ordered,row,data.stale)
    byId('leadSort').onchange=()=>leadList(orderLeads(accepted,reviews),row,data.stale)
    byId('crmrec').textContent=row?.org||'Brak organizacji'
    byId('leadStage').textContent=''
    if(!row){
      const back=part('a','wf-button','Otwórz sygnały')
      back.dataset.page='sygnaly'
      record.replaceChildren(part('h3','wf-manual',selectedKey?'Sygnał niedostępny w tym skanie':'Wybierz pierwszy sygnał do oceny'),part('div','wf-foot',back))
      record.firstChild.id='brief'
      delete record.dataset.key
      history([],new Map())
      enableCopy('')
      return
    }

    const {signal:s,call:c}=row,kind=scenario(row),guide=guides[kind]||guides.context
    // A row without an organization handle must never inherit another row's contacts.
    const group=row.orgKey?data.rows.filter(r=>r.orgKey===row.orgKey):[row]
    const profiles=data.clients.filter(p=>group.some(r=>r.clientId===p.id))
    const pilot=profiles.some(p=>p.pilot)||row.reasons.includes('pilot profile')
    const blocked=row.ambiguous||row.reasons.includes('opt-out')||row.reasons.includes('conflicting decision or identity')
    const contacts=new Map()
    if(!blocked)for(const r of group)for(const contact of r.contacts||[]){
      const id=JSON.stringify([contact.contact,contact.role,contact.email,contact.phone,contact.url])
      if(!contacts.has(id)||contact.candidate)contacts.set(id,contact)
    }
    const approved=accepted.some(r=>r.key===row.key)
    const rejected=reviews.get(row.key)?.decision==='rejected'&&reviews.get(row.key).revision===row.revision
    const stage=approved?'Zaakceptowany sygnał':rejected?'Sygnał w archiwum':'Podgląd sygnału'
    const expired=s?.expires<=data.day||c?.deadline<=data.day||c?.opens>data.day
    const archived=row.lane==='monitor'&&s?.kind!=='context'&&s?.kind!=='reserve'
    const hold=rejected||row.status==='hold'||row.reasons.length||row.attempted||blocked||pilot||data.stale||expired||archived
    const discuss=!rejected&&!blocked&&!data.stale&&!expired&&!archived&&!pilot&&!row.attempted
    const next=rejected?'Sygnał jest w archiwum. Przywróć go, aby ponownie ocenić.':
      blocked||row.attempted?nextAction(row):
      data.stale?'Odśwież skan przed oceną sygnału.':
      pilot?'Pilotaż bez wysyłki. Sprawdź dopasowanie tylko na potrzeby testu.':
      expired?'Zweryfikuj termin i aktualny status w źródle.':
      archived?'Sygnał archiwalny. Sprawdź, czy istnieje nowszy dokument.':
      kind==='retry'&&!c?nextAction(row):guide.nextStep

    const title=part('h3','',row.org)
    title.id='brief'
    const summary=join([pilot&&'Pilotaż',row.nip&&'NIP '+row.nip,...unique(profiles.map(p=>p.region))])
    const top=part('header','wf-row',part('div','',part('div','wf-caption','Brief dla SDR · '+stage),title,summary&&note(summary)),chips(row,hold))
    const change=rejected?action('Przywróć sygnał','leadReturn',()=>reviewSignal(row,'pending'),true):
      action('Archiwizuj sygnał','leadArchive',()=>reviewSignal(row,'rejected'))
    top.append(change)
    const priority=part('div','wf-priority',part('strong','','Punktacja'),priorityBadge(row),
      part('span','',(row.score?.reasons||[]).join(' • ')))
    const scope=unique([...profiles.flatMap(p=>p.topics||[]),...group.flatMap(r=>r.signal?.topics||[])])
    const aliases=unique([...group.map(r=>r.org),...profiles.map(p=>p.org)]).filter(name=>name.toLowerCase()!==row.org.toLowerCase())
    const about=block('Profil organizacji',facts([
      ['Inne nazwy',aliases.join(', ')],
      ['Typ',labels(unique(profiles.flatMap(p=>p.audience||[])))],
      ['Tematy',labels(scope)],
      ['Sygnały',fmt(group.length)],
      ['Źródła',unique(group.map(sourceLabel)).join(', ')],
      ['Alerty',profiles.length&&(profiles.some(p=>p.alerts)?'Włączone':'Wyłączone')]
    ]))
    const primary=s||c
    const why=block('Dlaczego teraz',part('strong','',primary.title),part('p','',primary.evidence),
      note(link(primary.url,sourceLabel(row))))
    const details=block(s?.applicationId?'Dane z wniosku':'Szczegóły sygnału',facts([
      ['Status',guide.label],
      [kind==='zynt'?'Data wykrycia':s?'Data sygnału':'Otwarcie',day(dateOf(row))],
      ['Nr wniosku',s?.applicationId],
      [kind==='intent'?'Oferty partnerów do':'Termin',day(s?.expires)],
      ['Nabór',c&&link(c.url,c.title)],['Wnioski do',day(c?.deadline)],
      ['Wnioskodawcy',labels(c?.audience||[])],['Region',c?.regions?.join(', ')],
      ['Dopasowanie',labels(row.matchedTopics||[])]
    ]))
    if(s&&c)details.append(note(c.evidence))
    const contact=block('Kontakty publiczne',...(contacts.size?
      [...contacts.values()].map(contactInfo):[part('p','',blocked?'Dane kontaktowe ukryte.':'Brak publicznych danych kontaktowych w tym skanie.')]))
    const checks=blocked?part('div',''):block('Dopasowanie do ICP')
    if(!blocked){
      const signed=group.filter(r=>r.signal?.kind==='signed').length
      if(signed)checks.append(check('Podpisane umowy w skanie — '+fmt(signed),true))
      if(row.matchedTopics?.length)checks.append(check('Wspólne tematy z naborem — '+labels(row.matchedTopics),true))
      checks.append(check('Sprawdź liczbę równolegle prowadzonych grantów (próg ICP · '+(data.icp?.minGrants??3)+') i złożoność konsorcjum.',false))
      checks.append(check('Kto zbiera dokumenty i z jakich narzędzi korzysta?',false))
    }
    const conditions=holdActions(row)
    if(data.stale)conditions.push('Dane z poprzedniego skanu.')
    if(row.attempted)conditions.push('Odnotowano próbę kontaktu.')
    if(conditions.length)checks.append(part('div','wf-sub',part('h4','','Warunki kontaktu'),...conditions.map(c=>part('p','',c))))
    const grid=part('div','wf-grid',about,why,details,contact,checks)
    if(discuss&&row.preparation){
      const {brief,sources}=row.preparation
      const context=block('Propozycja rozmowy · GPT-6 Luna',part('p','',brief))
      for(const item of sources)context.append(part('p','wf-note',link(item.url,item.title),' · '+item.source+' · '+day(item.date)))
      grid.append(context)
    }else if(discuss&&guide.question)grid.append(block('Propozycja rozmowy',part('div','wf-sub',part('p','',guide.angle),
      part('p','',part('strong','',guide.question)),
      part('p','','Propozycja pilotażu · 20 minut rozmowy o obecnym procesie i wspólny test Waterflow na jednym projekcie.'))))

    const footer=part('div','wf-foot',part('div','wf-next '+(hold?'wf-warn':'wf-good'),part('strong','','Następny krok'),part('div','',next)))
    function related(page,label,primary=false){
      const a=part('a','wf-button'+(primary?' wf-primary':''),label)
      a.dataset.page=page
      a.dataset.key=row.key
      return a
    }
    const crm=related('crm','Historia i CRM')
    const reminder=action('Ustaw przypomnienie','planFollowup',()=>window.openFollowup(row))
    reminder.disabled=!data.hosted||row.reasons.includes('opt-out')
    const due=Object.assign(part('span','',!data.hosted?'Przypomnienia są dostępne w panelu online.':''),{id:'briefDue'})
    const followup=part('div','wf-row wf-reminder',due,reminder)
    if(row.mail&&!rejected)footer.append(related('szkice','Zobacz szkic maila',approved))
    const undo=()=>reviewSignal(row,'pending')
    if(approved)footer.append(crm,action('Cofnij akceptację','leadReturn',undo))
    else if(rejected||row.reasons.includes('opt-out'))footer.append(crm)
    else footer.append(action('Akceptuj sygnał','leadAccept',()=>reviewSignal(row,'accepted'),true),crm)
    record.dataset.key=row.key
    record.replaceChildren(top,priority,...(approved&&!blocked?[sales.editor(row)]:[]),grid,...(rejected?[]:[followup]),footer)
    byId('leadStage').textContent=stage
    history(group,reviews)
    enableCopy([row.org,summary,stage,hold?'Kontakt wstrzymany':'Wymagana ręczna weryfikacja',
      ...[...grid.children].map(section=>[...section.querySelectorAll('h4,dt,dd,p,strong,a')].filter(n=>!n.parentElement.closest('p,dd')).map(n=>n.textContent).join('\n')),next,...[...grid.querySelectorAll('a')].map(a=>a.href)].filter(Boolean).join('\n\n'))
  }
})()
`
