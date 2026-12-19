import { blockerActions } from '../blockers.ts'

export const blockerHTML=`
<details id="blockers">
  <summary>Blokady kontaktu · cały skan
    <span id="blockerTotals"></span>
    <span id="blockerGroups"></span>
  </summary>
  <p>Każdy sygnał liczymy raz w danej grupie. Jeden sygnał może mieć kilka blokad. Rezygnację z kontaktu liczymy wyłącznie w grupie „Inne warunki”.</p>
  <div id="blockerSteps"></div>
  <p>Publiczny adres nie oznacza zgody na kontakt. Przed wysyłką każdy sygnał wymaga ręcznej oceny.</p>
</details>`

export const blockerCSS=`
#blockers{font-size:13px;font-variant-numeric:tabular-nums;margin-bottom:16px;border-bottom:1px solid var(--line);padding-bottom:12px}
#blockers summary{font-weight:600;line-height:2;color:var(--blue)}
#blockerTotals{color:var(--ink);margin-inline:10px;font-weight:500}
#blockerGroups{display:inline-flex;flex-wrap:wrap;gap:6px;vertical-align:middle}
#blockers p{margin:8px 0}
#blockerSteps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}
#blockerSteps h3{margin:0;font-size:13px}
#blockerSteps section{border-left:2px solid #D1D5DB;padding-left:12px}
#blockerSteps strong{display:block;color:var(--ink)}
@media(max-width:700px){#blockerTotals{display:block;margin:0}}
`

export const blockerJS=String.raw`
const reasons=${JSON.stringify(blockerActions)}
function holdActions(row){
  if(row.reasons.includes('opt-out'))return [reasons['opt-out']]
  const steps=new Set(row.reasons.map(key=>Object.hasOwn(reasons,key)?reasons[key]:reasons.unknown))
  if(row.status==='hold'&&!steps.size)steps.add(reasons.unknown)
  return [...steps]
}
function renderBlockers({total,held,review,groups}){
  $('blockerTotals').textContent='Wstrzymane sygnały · '+fmt(held)+' z '+fmt(total)+'  /  Do ręcznej oceny · '+fmt(review)
  const title=group=>group.label+' · '+fmt(group.count)
  $('blockerGroups').replaceChildren(...groups.map(group=>el('span','wf-tag',title(group))))
  $('blockerSteps').replaceChildren(...groups.filter(group=>group.count).map(group=>
    el('section','',el('h3','',title(group)),...group.items.map(item=>
      el('p','',el('strong','',title(item)),item.action)))))
  if(!held)$('blockerSteps').append(total?'Brak blokad w tym skanie.':'Brak sygnałów w tym skanie.')
}
`
