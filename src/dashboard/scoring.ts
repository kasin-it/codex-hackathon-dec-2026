import { defaultIcp, type Icp } from './icp.ts'
import type { organizationRows } from './organizations.ts'

type Entries=ReturnType<typeof organizationRows>
export type Score={points:number,reasons:string[]}
const events={
  signed:[35,'Podpisana umowa'],
  intent:[30,'Plan złożenia wniosku'],
  alert:[25,'Nabór pasuje do profilu'],
  retry:[20,'Po odmowie znaleziono tematycznie zbliżony nabór'],
  selected:[15,'Projekt wybrany, podpisanie umowy do potwierdzenia']
} as const
const profiles={
  'grant-adviser':'Doradca grantowy w profilu',
  university:'Uczelnia w profilu',
  research:'Organizacja badawcza w profilu',
  consortium:'Konsorcjum w profilu',
  business:'Przedsiębiorstwo w profilu'
}
const profileKeys=Object.keys(profiles) as (keyof typeof profiles)[]
type Segment=Icp['segments'][number]
export type ScoringInput={skip:string}|{
  event:keyof typeof events
  segments:Segment[]
  signed:number
  timing:'deadline'|'recent'|'older'|null
  contact:'verified'|'public'|null
}

function evidence({row,client,contacts,ambiguous,suppressed}:Entries[number],day:string,signed:number,pilot:boolean):ScoringInput{
  const {signal,call,lane}=row
  if(suppressed)return {skip:'Rezygnacja z kontaktu'}
  if(ambiguous||row.reasons.includes('conflicting decision or identity'))return {skip:'Rozbieżne dane do wyjaśnienia'}
  if(pilot)return {skip:'Profil pilotażowy'}
  if(lane==='monitor')return {skip:'Sygnał w monitoringu'}
  if(signal&&(!signal.at||signal.at>day))return {skip:'Data zdarzenia do sprawdzenia'}
  if(lane==='retry'&&!call)return {skip:'Brak dopasowanego naboru'}

  // Only project known facts. A call's target audience doesn't identify the applicant.
  const audience=client?.audience??[]
  const segments:Segment[]=[]
  for(const key of profileKeys){
    if(audience.includes(key)||(key==='business'&&audience.includes('sme')))segments.push(key)
  }
  if(audience.includes('sme'))segments.push('sme')
  if(signal?.topics?.includes('rd')||client?.topics.includes('rd'))segments.push('rd')

  const daysFromScan=(date:string)=>(Date.parse(date)-Date.parse(day))/86400000
  const deadline=signal?.expires??call?.deadline
  const date=signal?.at??call?.opens
  const timing=deadline&&deadline>day&&daysFromScan(deadline)<=30?'deadline':
    date&&date<=day&&daysFromScan(date)>=-30?'recent':
    date&&date<=day&&daysFromScan(date)>=-60?'older':null
  const contact=client?.roleVerified&&client.role&&client.roleSource&&client.contact&&client.email?'verified':
    contacts.some(c=>c.phone||c.email)?'public':null
  const event=lane==='award'?(signal?.kind==='signed'?'signed':'selected'):lane
  return {event,segments,signed,timing,contact}
}

export function scoringInputs(entries:Entries,day:string){
  const inputs=new Map<string,ScoringInput>()
  for(const group of Map.groupBy(entries,e=>e.orgKey).values()){
    const pilot=group.some(e=>e.client?.pilot)
    const signed=group.filter(e=>e.row.lane==='award'&&e.row.signal?.kind==='signed'&&
      e.row.signal.at&&e.row.signal.at<=day).length
    for(const entry of group)inputs.set(entry.row.key,evidence(entry,day,signed,pilot))
  }
  return inputs
}

export function scoreFromInputs(input:ScoringInput,settings:Icp=defaultIcp):Score{
  if('skip' in input)return {points:0,reasons:['0 pkt · '+input.skip]}
  const {segments,weights,minGrants}=settings
  const result:Score={points:0,reasons:[]}
  function add(points:number,reason:string){
    if(!points)return
    result.points+=points
    result.reasons.push('+'+points+' pkt · '+reason)
  }
  const [strength,reason]=events[input.event]
  add(Math.round(weights.event*strength/35),reason)

  // Other segments are alternatives. When selected together, SME and R&D
  // form one combined target. Split the budget exactly even for odd weights.
  const matches=(segment:Segment)=>segments.includes(segment)&&input.segments.includes(segment)
  const profile=profileKeys.find(matches)
  if(profile)add(weights.fit,profiles[profile])
  else{
    const both=segments.includes('sme')&&segments.includes('rd')
    const rd=Math.round(weights.fit*0.6)
    if(matches('rd'))add(both?rd:weights.fit,'Tematyka B+R')
    if(matches('sme'))add(both?weights.fit-rd:weights.fit,'MŚP w profilu')
  }
  if(input.segments.includes('consortium'))add(weights.scale,'Konsorcjum w profilu, sprawdź zakres współpracy')
  else if(input.signed>=minGrants)add(weights.scale,minGrants===3?
    'Co najmniej trzy podpisane umowy w skanie, sprawdź, czy projekty trwają równolegle':
    'Podpisane umowy w skanie · '+input.signed+' (próg '+minGrants+')')

  if(input.timing==='deadline')add(weights.timing,'Termin w ciągu 30 dni od skanu')
  if(input.timing==='recent')add(weights.timing,'Zdarzenie w ostatnich 30 dniach')
  if(input.timing==='older')add(Math.round(weights.timing*8/15),'Zdarzenie od 31 do 60 dni temu')
  if(input.contact==='verified')add(weights.contact,'Potwierdzona rola i zapisany adres służbowy')
  if(input.contact==='public')add(Math.round(weights.contact/3),'Publiczny telefon lub e-mail do weryfikacji')
  if(!result.points)result.reasons.push('0 pkt · Brak dopasowania do wybranych kryteriów')
  return result
}

export function scoreLeads(entries:Entries,day:string,settings:Icp=defaultIcp){
  const scores=new Map<string,Score>()
  for(const [key,input] of scoringInputs(entries,day))scores.set(key,scoreFromInputs(input,settings))
  return scores
}
