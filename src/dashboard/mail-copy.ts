import type { Lead } from '../pipeline.ts'
import { scenarioOf } from '../sdr-brief.ts'

// Quote a short public title only. Never include contact fields, transcript
// excerpts, social posts or the recruiter's address in a suggested message.
function reference(title:string){
  const clean=title.replace(/\s+/gu,' ').trim()
  return clean.length<=140&&!/[<>@\p{Cc}\p{Cf}]|https?:|www\.|(?:\d[ -]?){9}/iu.test(clean)
    ?' „'+clean+'”':''
}

// The dashboard can suggest wording for research signals even when the
// delivery pipeline has no draft. Suggestions never change row.draft.
export function previewMail(row:Lead):{subject:string,text:string}|null{
  if(row.reasons.includes('opt-out')||row.reasons.includes('conflicting decision or identity')||
    row.client?.permission==='opted-out')return null
  const s=row.signal
  if(row.lane==='monitor'&&s?.kind!=='context')return null
  if(row.draft)return {subject:row.draft.subject,text:row.draft.text}
  if(!s)return null

  const title=reference(s.title)
  function suggestion(subject:string,opening:string,offer:string,question:string){
    return {subject,text:['Dzień dobry,',opening,offer,question,'Pozdrawiamy\nZespół Waterflow Labs'].join('\n\n')}
  }
  switch(scenarioOf(row)){
    case 'selected':
      return suggestion('Dokumenty na start projektu',
        'gratulujemy wyboru projektu'+title+' do dofinansowania.',
        'Jeśli przygotowują się Państwo do podpisania umowy, możemy w Waterflow rozpisać, jakie dokumenty zebrać na start i kto powinien je zatwierdzić.',
        'Czy przesłać przykładową listę do sprawdzenia z zespołem?')
    case 'retry':
      return suggestion('Co można wykorzystać w kolejnym wniosku?',
        'jeśli rozważają Państwo powrót do projektu'+title+', możemy pomóc w przeglądzie załączników.',
        'W Waterflow zaznaczymy, które dokumenty warto zaktualizować przed kolejnym naborem. Na początek wystarczy sam spis dokumentów bez poufnych danych.',
        'Czy przesłać przykład takiego zestawienia?')
    case 'jobs':
      return suggestion('Przekazanie zadań przy projektach grantowych',
        'piszemy w nawiązaniu do ogłoszenia o pracę'+title+'.',
        'Gdy nowa osoba przejmuje projekt grantowy, przydaje się lista terminów i brakujących załączników. Możemy pokazać w Waterflow, jak przygotować taką listę dla jednego raportu.',
        'Czy taki przykład przydałby się osobie koordynującej projekty?')
    case 'podcast':
      return suggestion('Jak zebrać dokumenty od partnerów projektu?',
        'odcinek podcastu'+title+' skłonił nas do pytania o współpracę przy grantach.',
        'W Waterflow możemy wspólnie przetestować na jednym raporcie, jak sprawdzać, od których partnerów brakuje jeszcze dokumentów.',
        'Jak dziś zbierają Państwo takie załączniki?')
    case 'zynt':
      return suggestion('Lista załączników do wniosku grantowego',
        'jeśli planują Państwo złożenie wniosku o dofinansowanie, możemy pomóc w przygotowaniu załączników.',
        'Proponujemy krótki pilotaż w Waterflow. Na podstawie jednego regulaminu rozpiszemy, jakie dokumenty trzeba zebrać, od kogo i do kiedy.',
        'Czy warto przesłać przykład takiej listy?')
    default:return null
  }
}
