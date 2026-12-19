export const reminderHTML=`
<section aria-labelledby="przypomnienia" class="wf-lead">
  <div class="wf-heading">
    <h2 id="przypomnienia">Przypomnienia</h2>
    <a data-page="sygnaly">Wybierz sygnał →</a>
  </div>
  <p id="reminderStatus" role="status"></p>
  <div id="agenda"><div id="overdue"></div><div id="todayTasks"></div><div id="planned"></div></div>
</section>`

export const editorHTML=`
<dialog id="followDialog" aria-labelledby="followTitle">
  <form id="followForm">
    <h2 id="followTitle">Zaplanuj follow-up</h2>
    <strong id="followOrg"></strong>
    <label>Termin<input id="followDate" type="date" required min="0001-01-01" max="9999-12-31"></label>
    <label>Notatka <span>do 240 znaków</span>
      <textarea id="followNote" rows="3" maxlength="240" placeholder="Co chcesz sprawdzić?" autocomplete="off"></textarea>
    </label>
    <p id="followStatus" role="status"></p>
    <div class="wf-row">
      <button type="button" class="wf-button" id="followCancel">Anuluj</button>
      <button type="submit" class="wf-button wf-primary" id="followSave">Zapisz przypomnienie</button>
    </div>
  </form>
</dialog>`

export const reminderCSS=`
#agenda{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:18px;margin-top:18px}
#agenda h3{margin:0 0 12px;display:flex;align-items:center;gap:8px;font-size:15px}
#agenda h3 span{color:#4b5563;font-size:12px;background:#E5E7EB;border-radius:20px;padding:3px 8px}
#agenda article{margin-bottom:10px;padding:16px;display:grid;gap:8px;line-height:1.45}
#agenda article p{white-space:pre-wrap;font-size:13px}
#agenda .wf-button{font-size:12px;padding:6px 12px;min-height:34px}
#agenda time{font-weight:600;font-size:12px;color:#4b5563}
#overdue time{color:#A5411F}
#todayTasks time{color:#0B5FD6}
#agenda .task-empty,#reminderStatus{font-size:13px;color:var(--sub);line-height:1.5}
#agenda .task-empty{border:1px dashed #CBD1DB;border-radius:10px;padding:18px}
#followDialog{width:min(440px,calc(100% - 28px));border:0;border-radius:16px;padding:22px;color:var(--ink);box-shadow:0 18px 72px #0e23472e}
#followDialog::backdrop{background:#101a3080}
#followForm{display:grid;gap:14px;overflow-wrap:anywhere}
#followForm h2{margin:0;font-size:19px}
#followForm strong,#followForm p,#followForm label span{font-size:13px;font-weight:400;color:var(--sub);line-height:1.45;margin:0}
#followForm label{font-size:13px;font-weight:600;min-width:0}
#followForm input,#followForm textarea{display:block;color:var(--ink);width:100%;margin-top:5px;border:1px solid #cbd1db;padding:10px;border-radius:8px;background:#fff;font:400 15px Inter,sans-serif;resize:vertical}
#followForm .wf-button{font-size:13px}
#followForm #followStatus[data-error=true]{color:#963211}
#pages [data-page=przypomnienia] span{font-size:11px;color:#0848A6;background:#E8F0FD;margin-left:5px;padding:2px 6px;border-radius:12px}
@media(max-width:850px){#agenda{grid-template-columns:1fr}}
`

export const reminderJS=String.raw`
const tasks=(()=>{
  let items=[],loaded=false,failed=false,writing=false,epoch=0,editing
  const dialog=$('followDialog')
  const groups=[['overdue','Zaległe'],['todayTasks','Na dziś'],['planned','Zaplanowane']]
  const endpoint='/dashboard/followups'
  function render(){
    const dates=[[],[],[]]
    for(const item of items)dates[item.due<today?0:item.due===today?1:2].push(item)
    const active=dates[0].length+dates[1].length
    $('taskCount').textContent=String(active)
    $('taskCount').hidden=!active
    $('taskSummary').textContent=loaded?groups.map(([,label],i)=>label+' · '+dates[i].length).join('   /   '):'Otwórz przypomnienia'
    const plan=$('planFollowup')
    if(plan){
      const row=rows.find(r=>r.key===$('record').dataset.key)
      const current=items.find(r=>r.key===row?.key)
      plan.disabled=!loaded||failed||writing||!row||row.reasons.includes('opt-out')
      plan.textContent=current?'Edytuj follow-up':'Zaplanuj follow-up'
      $('briefDue').textContent=!data.hosted?'Dostępne w panelu online':failed?'Nie udało się odczytać przypomnień.':current?'Termin · '+date(current.due):''
    }
    if(main.dataset.view!=='przypomnienia')return
    $('reminderStatus').textContent=!data.hosted?'Przypomnienia są dostępne w panelu online.':
      failed?'Nie można pobrać przypomnień. Odśwież panel.':!loaded?'Pobieranie przypomnień…':
      'W briefie wybierz „Zaplanuj follow-up”. Terminy według czasu w Warszawie. Oznaczenie wykonania usuwa przypomnienie z listy.'
    $('agenda').hidden=!loaded
    const index=new Map(rows.map(row=>[row.key,row]))
    groups.forEach(([id,label],i)=>{
      const group=$(id),entries=dates[i]
      group.replaceChildren(el('h3','',label,el('span','',fmt(entries.length))))
      if(!entries.length)group.append(el('p','task-empty','Brak przypomnień'))
      for(const task of entries.sort((a,b)=>a.due.localeCompare(b.due))){
        const row=index.get(task.key)
        const box=el('article','wf-box',el('time','',date(task.due)))
        box.dataset.taskKey=task.key
        if(row){
          const a=el('a','',row.org)
          a.dataset.page='leady'
          a.dataset.key=row.key
          a.href=pageURL('leady',null,row.key)
          box.append(a,el('span','wf-note',(row.signal||row.call).title))
          if(row.status==='hold'||row.reasons.length)box.append(el('span','wf-note','Kontakt wstrzymany · sprawdź brief'))
        }else box.append(el('strong','','Sygnał poza bieżącym skanem'))
        if(task.note)box.append(el('p','',task.note))
        const actions=el('div','wf-row')
        if(row&&!row.reasons.includes('opt-out')){
          const edit=el('button','wf-button','Edytuj')
          edit.dataset.edit=''
          edit.onclick=()=>open(row)
          actions.append(edit)
        }
        const done=el('button','wf-button wf-primary','Wykonane')
        done.dataset.done=''
        done.onclick=()=>save(row||{key:task.key,revision:null},null,'')
        actions.append(done)
        for(const button of actions.children)button.disabled=writing||failed
        box.append(actions)
        group.append(box)
      }
    })
  }
  async function sync(){
    if(!data.hosted||writing)return
    const request=++epoch
    try{
      const res=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
      if(!res.ok)throw Error()
      const next=(await res.json()).followups
      if(request!==epoch)return
      if(!Array.isArray(next))throw Error()
      const changed=!loaded||failed||JSON.stringify(next)!==JSON.stringify(items)
      items=next
      loaded=true
      failed=false
      if(changed)render()
    }catch{if(request===epoch){failed=true;render()}}
  }
  function open(row){
    if(!loaded||failed||writing||row.reasons.includes('opt-out'))return
    editing=row
    const prior=items.find(t=>t.key===row.key)
    $('followOrg').textContent=row.org
    $('followTitle').textContent=prior?'Edytuj follow-up':'Zaplanuj follow-up'
    $('followDate').value=prior?.due||today
    $('followNote').value=prior?.note||''
    $('followStatus').dataset.error='false'
    $('followStatus').textContent='Przypomnienie zobaczysz tylko w panelu. Nie wyślemy maila.'
    dialog.showModal()
  }
  async function save(row,due,note){
    if(writing||!data.hosted)return
    writing=true
    epoch++
    $('followSave').disabled=true
    $('followCancel').disabled=true
    const {key,revision}=row
    try{
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({key,revision,due,note}),redirect:'error',signal:AbortSignal.timeout(20000)})
      if(!res.ok)throw Error(String(res.status))
      const {followup}=await res.json()
      if(due===null?followup!==null:followup?.key!==key||followup.due!==due)throw Error()
      items=items.filter(t=>t.key!==key)
      if(followup)items.push(followup)
      if(dialog.open)dialog.close()
      notify(due?'Zapisano przypomnienie.':'Oznaczono jako wykonane.')
    }catch(error){
      const msg=error.message==='409'?'Sygnał się zmienił. Odśwież panel i sprawdź brief.':'Nie udało się potwierdzić zapisu. Sprawdź połączenie.'
      if(dialog.open){
        $('followStatus').dataset.error='true'
        $('followStatus').textContent=msg
      }else notify(msg)
    }finally{
      writing=false
      $('followSave').disabled=false
      $('followCancel').disabled=false
      render()
    }
  }
  $('followForm').onsubmit=e=>{e.preventDefault();save(editing,$('followDate').value,$('followNote').value.trim())}
  $('followCancel').onclick=()=>dialog.close()
  dialog.oncancel=e=>{if(writing)e.preventDefault()}
  dialog.onclose=()=>{$('followNote').value='';editing=null}
  window.openFollowup=open
  return {sync,render}
})()
`
