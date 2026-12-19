import { z } from 'zod'
import { previewMail } from './dashboard/mail-copy.ts'
import { matchesOrg } from './normalize.ts'
import type { Lead } from './pipeline.ts'
import { guides, scenarioOf } from './sdr-brief.ts'

const model='openai/gpt-6-luna'
export type LunaResult={model:typeof model,brief:string,draft:{subject:string,text:string}}
type Input={row:Lead,today:string,related?:Lead[],research?:{title:string,kind?:string}[]}
type Options={apiKey?:string,fetcher?:typeof fetch,signal?:AbortSignal}

// The model composes from these choices. Neither scraper text nor arbitrary
// model prose is copied to the draft, and the delivery draft stays untouched.
const offers={
  report:['Pierwszy raport z projektu','rozpisać wymagane dowody do pierwszego raportu i terminy ich zebrania','Których dowodów zwykle brakuje przed rozliczeniem?'],
  team:['Podział zadań w projekcie','przypisać każdy dokument do osoby odpowiedzialnej i terminu','Kto zbiera dokumenty od pozostałych osób w zespole?'],
  partner:['Załączniki od partnerów','pokazać na jednej liście, co dostarcza każdy partner i czego jeszcze brakuje','Czy dokumenty zbiera koordynator, czy każdy partner przekazuje je osobno?'],
  files:['Komplet dokumentów','ułożyć listę wymaganych załączników i oznaczyć te, które czekają na zatwierdzenie','Które załączniki wymagają akceptacji kilku osób?'],
  reuse:['Dokumenty do kolejnego wniosku','porównać wymagania z poprzednim wnioskiem i wskazać materiały do ponownego użycia','Które dokumenty trzeba przygotować od początku?'],
  rules:['Warunki udziału w naborze','zestawić kryteria naboru z dokumentami, które potwierdzają ich spełnienie','Kto sprawdza warunki udziału przed rozpoczęciem pracy nad wnioskiem?'],
  handover:['Przekazanie zadań grantowych','przygotować dla nowej osoby listę otwartych spraw z terminami i dokumentami','Jak zespół przekazuje nowej osobie historię projektu?']
}
const ctas={
  example:'Czy przesłać krótki przykład?',
  owner:'Czy taki przykład przydałby się osobie koordynującej projekty?',
  process:'Jak dziś organizują Państwo tę pracę?'
}
const ctasKeys=Object.keys(ctas) as (keyof typeof ctas)[]
const available={
  signed:['report','team','files'],selected:['files','team'],retry:['reuse','rules','files'],
  alert:['rules','files','team'],intent:['partner','team','files'],jobs:['handover','team'],
  podcast:['partner','files','team'],zynt:['files','team']
} as const

// Derive a small fixed vocabulary locally. Never send titles, names, excerpts,
// addresses, dates, source URLs, identifiers or CRM notes to the Gateway.
const themes={
  partner:/partner|konsorcj|consortium/iu, rekrutacja:/rekrutac|nabór na stanowisko|zatrudn/iu,
  raport:/raport|sprawozd|rozlicz|wniosk\S* o płatność/iu, badania:/badawcz|b\+r|\brd\b/iu,
  edukacja:/education|edukac|kształcen/iu, wniosek:/wniosk|wniosek|załącznik/iu
}
const iso=z.iso.date()
function facts({row,today,related=[],research=[]}:Input){
  const scenario=scenarioOf(row),s=row.signal,c=row.call
  if(!iso.safeParse(today).success||scenario==='context'||scenario==='reserve'||
    !previewMail(row)||row.client?.pilot||row.reasons.includes('pilot profile')||
    (s&&(!s.at||!iso.safeParse(s.at).success||s.at>today||
      s.expires&&(!iso.safeParse(s.expires).success||s.expires<=today)))||
    (c&&(!iso.safeParse(c.deadline).success||c.deadline<=today||
      c.opens&&(!iso.safeParse(c.opens).success||c.opens>today)))||(!s&&!c))return null
  const group=related.filter(r=>r.key!==row.key&&matchesOrg(r.signal??r.client??r,s??row.client??row))
  if(group.some(r=>r.client?.pilot||r.client?.permission==='opted-out'||r.reasons.includes('opt-out')||
    r.reasons.includes('conflicting decision or identity')))return null
  const context=group.filter(r=>r.signal?.at&&r.signal.at<=today&&Date.parse(today)-Date.parse(r.signal.at)<=90*86400000&&
    (!r.signal.expires||r.signal.expires>today)).slice(0,12)
  const media=research.slice(0,6).flatMap(({kind})=>
    kind&&['news','podcast','video','webinar','job','zynt'].includes(kind)?[kind]:[])
  const text=[s?.title,s?.evidence,c?.title,...(s?.topics??[]),...(row.matchedTopics??[]),
    ...research.slice(0,6).map(r=>r.title),...context.map(r=>r.signal?.title)].map(x=>x?.slice(0,500)).join(' ')
  const deadline=c?.deadline??s?.expires
  return {
    scenario,openCall:!!c,nearDeadline:!!deadline&&Date.parse(deadline)-Date.parse(today)<=30*86400000,
    context:[...new Set([...context.map(scenarioOf),...media])],
    themes:Object.entries(themes).filter(([,pattern])=>pattern.test(text)).map(([key])=>key)
  } as const
}

// Only public call pages and forms. Reject redirects, userinfo, encoded paths,
// tracking queries, fragments and bare homepages, including lookalike domains.
const grantPaths=[
  /^https:\/\/funduszeeuropejskie\.gov\.pl\/(?:aktualne-nabory|nabory)\/[a-z0-9_-]+\/?$/i,
  /^https:\/\/www\.funduszeunijne\.gov\.pl\/nabory\/[a-z0-9_-]+\/?$/i,
  /^https:\/\/erasmus-plus\.ec\.europa\.eu\/sites\/default\/files\/\d{4}-\d{2}\/[a-z0-9_-]+\.pdf$/i,
  /^https:\/\/erasmusplus\.org\.pl\/(?:nabory\/[a-z0-9_-]+|konkurs-wnioskow-\d{4})\/?$/i
]
type Scenario=NonNullable<ReturnType<typeof facts>>['scenario']
function compose(row:Lead,scenario:Scenario,offer:keyof typeof offers,cta:keyof typeof ctas):LunaResult{
  const {signal:s,call:c}=row
  const [subject,proposal,question]=offers[offer]
  // Only print references matching a supported public grant format.
  const grant=s?.applicationId?.match(/^(?:(?:FENG\.01\.01|FERS\.01\.05)-IP\.\d{2}-[A-Z0-9]{4}\/\d{2}|\d{4}-\d-PL01-KA220-HED-\d{9})$/u)?.[0]
  const partner=s?.title.match(/^Wspólny wniosek w konkursie (F[A-Z]{3}\.\d{2}\.\d{2}-IP\.\d{2}-\d{3}\/\d{2})$/u)?.[1]
  const program=c?.title.includes('KA220-HED')?'Erasmus+ KA220-HED':
    c?.title.toLowerCase()==='granty na eurogranty'?'Granty na Eurogranty':
    c?.title.match(/\b(?:FENG|FERS|KPO)\b/u)?.[0]
  const opening={
    signed:'piszemy w sprawie dokumentacji do umowy'+(grant?' '+grant:'')+' z '+s?.at+'.',
    selected:'gratulujemy wyboru projektu'+(grant?' '+grant:'')+' do dofinansowania. Jeśli przygotowują się Państwo do podpisania umowy, warto ustalić, kto zbierze dokumenty na start.',
    retry:'jeśli wracają Państwo do pracy nad wnioskiem'+(grant?' '+grant:'')+', część materiałów może nadal być aktualna.',
    alert:'znaleźliśmy możliwość finansowania, która może pasować do Państwa planów.',
    intent:'w nawiązaniu do zapowiedzi z '+s?.at+' piszemy w sprawie dokumentów do planowanego wniosku'+(partner?' w konkursie '+partner:'')+'.',
    jobs:'w nawiązaniu do ogłoszenia z '+s?.at+' chcemy zapytać o przekazywanie zadań przy projektach grantowych.',
    podcast:'odcinek podcastu z '+s?.at+' skłonił nas do pytania o współpracę przy dokumentach grantowych.',
    zynt:'jeśli planują Państwo wniosek grantowy, warto wcześniej uzgodnić terminy zebrania załączników.'
  }[scenario]
  const link=c&&c.url.length<=300&&grantPaths.some(pattern=>pattern.test(c.url))?'\n'+c.url:''
  const call=c?'Termin składania wniosków'+(program?' w naborze „'+program+'”':'')+' to '+c.deadline+'. Warto sprawdzić szczegółowe warunki udziału.'+link:''
  const text=['Dzień dobry,',[opening,call].filter(Boolean).join(' '),'W Waterflow możemy '+proposal+'.',
    ctas[cta],'Pozdrawiamy\nZespół Waterflow Labs',
    'Jeśli nie chcą Państwo otrzymywać kolejnych wiadomości, proszę dać nam znać w odpowiedzi.'].join('\n\n')
  const brief=[guides[scenario].label,grant??partner,s?.at,program,c?.deadline&&'termin naboru '+c.deadline].filter(Boolean).join(' · ')
  const nextStep=scenario==='retry'&&!c?'Sprawdź korekty i odwołania. W skanie brakuje dopasowanego naboru.':guides[scenario].nextStep
  return {model,brief:brief+'\n'+nextStep+' '+question,
    draft:{subject:[subject,program??grant??partner].filter(Boolean).join(' · '),text}}
}

// Return null for the caller's deterministic fallback. No retries, tool calls
// or remote actions other than one tightly scoped model request.
export async function generateLunaSdr(input:Input,options:Options={}):Promise<LunaResult|null>{
  try{
    const evidence=facts(input)
    if(!evidence||options.signal?.aborted)return null
    const signal=AbortSignal.timeout(12_000)
    const key=options.apiKey??process.env.AI_GATEWAY_API_KEY??(process.env.VERCEL?
      await (await import('@vercel/oidc')).getVercelOidcToken():undefined)
    if(!key?.trim())return null
    const choices=available[evidence.scenario].filter(x=>x!=='rules'||evidence.openCall)
    const plan=z.strictObject({offer:z.enum(choices),cta:z.enum(ctasKeys)})
    const {$schema,...schema}=z.toJSONSchema(plan,{target:'draft-7'})
    const response=await (options.fetcher??fetch)('https://ai-gateway.vercel.sh/v1/chat/completions',{
      method:'POST',redirect:'error',signal:options.signal?AbortSignal.any([signal,options.signal]):signal,
      headers:{authorization:'Bearer '+key,'content-type':'application/json'},
      body:JSON.stringify({model,providerOptions:{gateway:{only:['openai']}},store:false,
        reasoning_effort:'low',max_completion_tokens:384,
        messages:[
          {role:'system',content:'Wybierz ofertę i pytanie do polskiego szkicu SDR. Dopasuj je do scenariusza i terminu. Sygnały pomocnicze sugerują temat pytania, ale nie dowodzą potrzeby zakupu. Przy niepewnej roli wybierz owner, przy bliskim terminie example. Preferuj związki z konkretnym zadaniem.'},
          {role:'user',content:JSON.stringify({evidence,offers:Object.fromEntries(choices.map(k=>[k,offers[k]])),ctas})}
        ],
        response_format:{type:'json_schema',json_schema:{name:'waterflow_sdr',strict:true,schema}}
      })
    })
    if(!response.ok||Number(response.headers.get('content-length'))>64_000)return null
    const data=await response.json()
    const result=data.choices?.[0]
    if(data.choices?.length!==1||result?.finish_reason!=='stop'||result.message?.refusal||result.message?.tool_calls?.length||
      typeof result.message?.content!=='string'||result.message.content.length>512)return null
    const decision=plan.parse(JSON.parse(result.message.content))
    return compose(input.row,evidence.scenario,decision.offer,decision.cta)
  }catch{return null}
}
