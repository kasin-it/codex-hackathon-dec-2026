export const reviewHTML=`
<dialog id="reviewDialog" aria-labelledby="reviewTitle">
  <form id="reviewForm">
    <h2 id="reviewTitle"></h2>
    <strong id="reviewOrg"></strong>
    <small id="reviewVersion"></small>
    <label>Osoba oceniająca
      <input id="reviewActor" maxlength="80" required autocomplete="off" placeholder="Imię lub identyfikator">
    </label>
    <label>Powód decyzji
      <input id="reviewReason" maxlength="320" required autocomplete="off" placeholder="Co przesądziło o decyzji?">
    </label>
    <small>Podane imię nie jest weryfikowane. Decyzja zostanie w historii i nie uruchomi wysyłki.</small>
    <div class="wf-row">
      <button id="reviewCancel" type="button" class="wf-button">Anuluj</button>
      <button id="reviewSave" class="wf-button wf-primary" disabled>Zapisz decyzję</button>
    </div>
    <details id="reviewLog"><summary>Historia decyzji</summary><div id="reviewEvents"></div></details>
  </form>
</dialog>`

export const reviewCSS=`
#reviewDialog{width:min(440px,calc(100% - 24px));max-height:92dvh;border:0;border-radius:16px;padding:22px;color:var(--ink);overflow-wrap:anywhere}
#reviewDialog::backdrop{background:#101a3080}
#reviewForm{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;line-height:1.45}
#reviewForm h2{margin:0;font-size:19px}
#reviewForm label{font-weight:600}
#reviewForm input{display:block;width:100%;margin-top:4px;padding:9px;border:1px solid #cbd1db;border-radius:8px;font-weight:400}
#reviewForm small{display:block;color:var(--sub);font-size:12px}
#reviewForm .wf-row{justify-content:flex-end;gap:8px}
#reviewLog{border-top:1px solid var(--line);padding-top:12px;font-size:13px}
#reviewLog summary{font-weight:600}
#reviewEvents p{margin:10px 0 0}
`

export const reviewJS=String.raw`
const reviewNames={accepted:'Akceptacja sygnału',rejected:'Archiwizacja sygnału',pending:'Przywrócenie do oceny'}
const offlineReviews=()=>JSON.parse(localStorage.getItem(storage)||'[]')
function reviewDetails(row,decision){
  const dialog=$('reviewDialog'),form=$('reviewForm'),actor=$('reviewActor'),reason=$('reviewReason')
  const log=$('reviewLog'),events=el('div','')
  $('reviewTitle').textContent=reviewNames[decision]
  $('reviewOrg').textContent=row.org+' · '+(row.signal||row.call).title
  $('reviewVersion').textContent='Wersja '+row.revision+(row.draftVersion?' · Szkic '+row.draftVersion:'')
  $('reviewEvents').replaceChildren(events)
  log.open=false
  log.ontoggle=async()=>{
    if(!log.open)return
    events.textContent='Wczytywanie…'
    try{
      let history
      if(data.hosted){
        const res=await fetch('/dashboard/reviews',{headers:{'X-Review-History':row.key},cache:'no-store',
          redirect:'error',signal:AbortSignal.timeout(10000)})
        if(!res.ok)throw Error()
        history=(await res.json()).events
      }else history=offlineReviews().filter(r=>r.key===row.key)
      events.textContent=history.length?'':'Brak wcześniejszych decyzji.'
      for(const r of history.reverse()){
        events.append(el('p','',el('strong','',reviewNames[r.decision]),' · '+new Date(r.updatedAt).toLocaleString('pl-PL'),
          el('small','',r.actor?r.actor+' · '+r.reason:'Starsza decyzja bez danych o autorze i powodzie'),
          el('small','','Wersja '+r.revision+(r.draftVersion?' · Szkic '+r.draftVersion:''))))
      }
    }catch{events.textContent='Nie można odczytać historii.'}
  }
  reason.value=''
  const valid=field=>field.value.trim()&&!/[\p{Cc}\p{Cf}]/u.test(field.value)
  form.oninput=()=>$('reviewSave').disabled=!valid(actor)||!valid(reason)
  $('reviewSave').disabled=true
  $('reviewCancel').onclick=()=>dialog.close()
  return new Promise(resolve=>{
    let result
    dialog.onclose=()=>resolve(result)
    form.onsubmit=e=>{
      e.preventDefault()
      if(!valid(actor)||!valid(reason))return
      result={actor:actor.value.trim(),reason:reason.value.trim()}
      dialog.close()
    }
    dialog.showModal()
    if(actor.value)reason.focus()
    else actor.focus()
  })
}
`
