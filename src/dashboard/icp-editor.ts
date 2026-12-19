import { defaultIcp, segmentLabels } from './icp.ts'

const weightNames={event:'Zdarzenie',fit:'Dopasowanie',scale:'Skala',timing:'Termin',contact:'Kontakt'}

export const icpHTML=`
<dialog id="icpDialog" aria-labelledby="icpTitle">
  <form id="icpForm">
    <h2 id="icpTitle">Profil idealnego klienta</h2>
    <label>Opis profilu
      <textarea id="icpText" rows="3" maxlength="500" required></textarea>
    </label>
    <p>Opis pomaga ocenić lead. Na punkty wpływają poniższe ustawienia.</p>
    <fieldset><legend>Segmenty docelowe</legend>
      <div class="icp-segments">
        ${Object.entries(segmentLabels).map(([key,name])=>`<label><input type="checkbox" name="segment" value="${key}">${name}</label>`).join('')}
      </div>
      <p>Przy jednoczesnym wyborze MŚP i B+R dopasowanie dzielimy w proporcji 40% i 60%. Wystarczy jeden z pozostałych wybranych segmentów, by dostać pełną pulę.</p>
    </fieldset>
    <label class="icp-threshold">Minimalna liczba podpisanych umów
      <input type="number" id="icpGrants" min="1" max="50" required>
    </label>
    <p>Punkty za skalę przyznajemy po osiągnięciu progu lub za konsorcjum w profilu.</p>
    <fieldset>
      <legend>Wagi punktacji <output id="icpTotal" aria-live="polite"></output></legend>
      <div class="icp-weights">
        ${Object.entries(weightNames).map(([key,name])=>`<label>${name}<input type="number" name="${key}" min="0" max="100" required></label>`).join('')}
      </div>
    </fieldset>
    <p id="icpStatus" role="status"></p>
    <div class="icp-actions">
      <button type="button" id="icpReset">Przywróć domyślne</button>
      <button type="button" class="wf-button" id="icpCancel">Anuluj</button>
      <button class="wf-button wf-primary" id="icpSave">Zapisz i przelicz</button>
    </div>
  </form>
</dialog>`

export const icpCSS=`
.icp-head,.icp-actions,.icp-threshold{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
#icpEdit,#icpReset{font-size:13px;font-weight:600;color:var(--blue);border:none;background:none;padding:4px 0}
#icpEdit:hover,#icpReset:hover{text-decoration:underline}
#icpDialog{width:min(640px,calc(100% - 24px));max-height:92dvh;border:0;border-radius:16px;padding:22px;color:var(--ink)}
#icpDialog::backdrop{background:#101a3080}
#icpForm{font-size:13px;line-height:1.45}
#icpForm h2{margin:0 0 16px;font-size:19px}
#icpForm :is(legend,label){font-weight:600;padding:0}
#icpForm fieldset{margin:16px 0 0;min-width:0;border:none;padding:8px 0 0}
#icpForm p{font-size:12px;color:var(--sub);margin:5px 0 0}
#icpForm textarea,#icpForm input[type=number]{background:white;border:1px solid #cbd1db;color:var(--ink);border-radius:8px;font:400 14px/1.45 Inter,sans-serif;padding:8px;display:block;width:100%;margin-top:4px}
#icpForm textarea{resize:vertical;min-height:84px}
.icp-segments,.icp-weights{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#icpForm .icp-segments label{display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:500;overflow-wrap:anywhere}
.icp-segments input{margin:0;accent-color:var(--blue);width:16px;height:16px;flex:none}
.icp-threshold{margin-top:14px;justify-content:space-between}
#icpForm #icpGrants{width:72px;margin:0}
.icp-weights{grid-template-columns:repeat(5,minmax(0,1fr));font-size:12px}
#icpTotal{color:var(--blue);margin-left:6px}
#icpForm #icpStatus,#flow #icpWarning,#icpTotal[data-invalid=true]{color:#963211}
.icp-actions{margin-top:16px;gap:8px}
#icpReset{margin-right:auto}
@media(max-width:600px){
  #icpDialog{padding:16px}
  .icp-segments,.icp-weights{grid-template-columns:repeat(2,minmax(0,1fr))}
  #icpReset{width:100%;text-align:left}
  .icp-actions .wf-button{padding:0 10px}
}
`

export const icpJS=String.raw`
const defaultIcp=${JSON.stringify(defaultIcp)}
const segmentNames=${JSON.stringify(segmentLabels)}
const weightNames=${JSON.stringify(weightNames)}
function renderIcp(){
  const profile=data.icp||defaultIcp
  $('icpEdit').hidden=!data.hosted
  $('icpEdit').disabled=!!data.icpUnavailable
  $('icpWarning').hidden=!data.icpUnavailable
  $('icpDescription').textContent=profile.description
  const weights=Object.entries(weightNames).map(([id,name])=>name+' '+profile.weights[id]+' pkt')
  $('icpCriteria').textContent=profile.segments.map(id=>segmentNames[id]).join(', ')+'. Próg umów · '+profile.minGrants+
    '. '+weights.join(' · ')+'. Punkty wyznaczają kolejność weryfikacji. Zgoda na kontakt wymaga osobnego potwierdzenia.'
}
function setupIcpEditor(loadResults){
  const form=$('icpForm'),dialog=$('icpDialog'),status=$('icpStatus')
  const segments=[...form.querySelectorAll('[name=segment]')]
  const keys=Object.keys(weightNames)
  let saving=false
  function read(){
    return {description:$('icpText').value.trim(),segments:segments.filter(c=>c.checked).map(c=>c.value),
      minGrants:$('icpGrants').valueAsNumber,
      weights:Object.fromEntries(keys.map(id=>[id,form.elements[id].valueAsNumber]))}
  }
  function validate(){
    const profile=read()
    const total=Object.values(profile.weights).reduce((n,w)=>n+w,0)
    $('icpTotal').textContent=(Number.isFinite(total)?total:'—')+' / 100 pkt'
    $('icpTotal').dataset.invalid=String(total!==100)
    status.textContent=!profile.description?'Wpisz opis profilu.':!profile.segments.length?'Wybierz przynajmniej jeden segment.':
      total!==100?'Suma wag musi wynosić 100 punktów.':''
    $('icpSave').disabled=saving||!!status.textContent
  }
  function fill(settings){
    $('icpText').value=settings.description
    $('icpGrants').value=settings.minGrants
    for(const box of segments)box.checked=settings.segments.includes(box.value)
    for(const id of keys)form.elements[id].value=settings.weights[id]
    validate()
  }
  $('icpEdit').onclick=()=>{fill(data.icp||defaultIcp);dialog.showModal()}
  $('icpCancel').onclick=()=>dialog.close()
  $('icpReset').onclick=()=>fill(defaultIcp)
  dialog.oncancel=e=>{if(saving)e.preventDefault()}
  form.oninput=validate
  form.onsubmit=async e=>{
    e.preventDefault()
    if(saving||$('icpSave').disabled)return
    const settings=read()
    const reset=JSON.stringify(settings)===JSON.stringify(defaultIcp)
    const previous=new Map(rows.map(r=>[r.key,r.score?.points]))
    let saved=false
    saving=true
    for(const item of form.elements)item.disabled=true
    status.textContent='Przeliczanie punktacji…'
    try{
      const response=await fetch('/dashboard/icp',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(reset?null:settings),redirect:'error',signal:AbortSignal.timeout(15000)})
      if(!response.ok)throw Error()
      saved=true
      await loadResults()
      if(data.icpUnavailable)throw Error()
      dialog.close()
      const count=rows.filter(r=>previous.get(r.key)!==r.score?.points).length
      notify('Zapisano ICP. Zmienione wyniki · '+fmt(count))
    }catch{
      status.textContent=saved?'Zapisano profil. Odśwież panel, aby pobrać punktację.':'Nie udało się potwierdzić zapisu. Sprawdź połączenie i spróbuj ponownie.'
    }finally{
      saving=false
      for(const item of form.elements)item.disabled=false
    }
  }
}
`
