import type { organizationRows } from './organizations.ts'

export const icpDescription='Szukamy polskich doradców grantowych obsługujących wielu klientów oraz MŚP prowadzących projekty B+R. Priorytet mają zespoły, które zbierają dokumenty do co najmniej trzech równoległych grantów lub jednego złożonego konsorcjum.'
export const scoringDescription='Do 35 pkt za zdarzenie, 25 za dopasowanie do profilu, 10 za skalę, 15 za świeżość lub bliski termin i 15 za kontakt. Wynik ustala kolejność weryfikacji. Nie daje zgody na kontakt.'

type Entries=ReturnType<typeof organizationRows>
type Score={points:number,reasons:string[]}

function score({row,client,contacts,ambiguous,suppressed}:Entries[number],day:string,signed:number,pilot:boolean):Score{
  const {signal,call,lane}=row
  const skip=(reason:string)=>({points:0,reasons:['0 pkt · '+reason]})
  if(suppressed)return skip('Rezygnacja z kontaktu')
  if(ambiguous||row.reasons.includes('conflicting decision or identity'))return skip('Rozbieżne dane do wyjaśnienia')
  if(pilot)return skip('Profil pilotażowy')
  if(lane==='monitor')return skip('Sygnał w monitoringu')
  if(signal&&(!signal.at||signal.at>day))return skip('Data zdarzenia do sprawdzenia')
  if(lane==='retry'&&!call)return skip('Brak dopasowanego naboru')

  const result:Score={points:0,reasons:[]}
  function add(points:number,reason:string){
    result.points+=points
    result.reasons.push('+'+points+' pkt · '+reason)
  }
  if(signal?.kind==='signed')add(35,'Podpisana umowa')
  else if(lane==='intent')add(30,'Plan złożenia wniosku')
  else if(lane==='alert')add(25,'Nabór pasuje do profilu')
  else if(lane==='retry')add(20,'Po odmowie znaleziono tematycznie zbliżony nabór')
  else if(signal?.kind==='selected')add(15,'Projekt wybrany, podpisanie umowy do potwierdzenia')

  // A call's target audience says nothing about the applicant's actual size.
  const audience=client?.audience??[]
  if(audience.includes('grant-adviser'))add(25,'Doradca grantowy w profilu')
  else{
    if(signal?.topics?.includes('rd')||client?.topics.includes('rd'))add(15,'Tematyka B+R')
    if(audience.includes('sme'))add(10,'MŚP w profilu')
  }
  if(audience.includes('consortium'))add(10,'Konsorcjum w profilu, sprawdź zakres współpracy')
  else if(signed>=3)add(10,'Co najmniej trzy podpisane umowy w skanie, sprawdź, czy projekty trwają równolegle')

  const daysFromScan=(date:string)=>(Date.parse(date)-Date.parse(day))/86400000
  const deadline=signal?.expires??call?.deadline
  const date=signal?.at??call?.opens
  if(deadline&&deadline>day&&daysFromScan(deadline)<=30)add(15,'Termin w ciągu 30 dni od skanu')
  else if(date&&date<=day&&daysFromScan(date)>=-30)add(15,'Zdarzenie w ostatnich 30 dniach')
  else if(date&&date<=day&&daysFromScan(date)>=-60)add(8,'Zdarzenie od 31 do 60 dni temu')

  if(client?.roleVerified&&client.role&&client.roleSource&&client.contact&&client.email)add(15,'Potwierdzona rola i zapisany adres służbowy')
  else if(contacts.some(c=>c.phone||c.email))add(5,'Publiczny telefon lub e-mail do weryfikacji')
  return result
}

export function scoreLeads(entries:Entries,day:string){
  const scores=new Map<string,Score>()
  for(const group of Map.groupBy(entries,e=>e.orgKey).values()){
    const pilot=group.some(e=>e.client?.pilot)
    const signed=group.filter(e=>e.row.lane==='award'&&e.row.signal?.kind==='signed'&&
      e.row.signal.at&&e.row.signal.at<=day).length
    for(const entry of group)scores.set(entry.row.key,score(entry,day,signed,pilot))
  }
  return scores
}
