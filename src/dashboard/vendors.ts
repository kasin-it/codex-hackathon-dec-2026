import type {Queue} from './render.ts'
import {caps} from '../pilot.ts'
import {resendMode} from '../resend-setup.ts'
import {vendorIcons} from './vendor-icons.ts'

// Only publish configuration flags. No credentials, sender, recipients or approval contents.
export function vendorConfig(mode:Queue['mode'],env:NodeJS.ProcessEnv=process.env) {
  if(mode!=='live')return
  const has=(...keys:string[])=>keys.every(k=>!!env[k]?.trim())
  const cloud=env.WATERFLOW_STORAGE==='cloud'
  return {
    cloud,mirror:env.WATERFLOW_MIRROR==='1',blob:cloud&&has('BLOB_READ_WRITE_TOKEN'),neon:cloud&&has('DATABASE_URL'),
    gateway:has('AI_GATEWAY_API_KEY')||has('VERCEL_OIDC_TOKEN'),
    schedule:env.WATERFLOW_SCHEDULE_ENABLED==='1',
    inbound:has('RESEND_WEBHOOK_SECRET','RESEND_INBOUND_API_KEY','WATERFLOW_INBOUND_TO'),
    resend:resendMode(env),scheduledSend:has('WATERFLOW_APPROVED_SEND'),
    zynt:has('ZYNT_API_KEY'),loopster:has('LOOPSTER_API_KEY'),bettercontact:has('BETTERCONTACT_API_KEY'),
    caps
  }
}

// collect() appends automatic batches in order after manual imports. Count them
// before project deduplication, without attributing imported or Zynt URLs to a feed.
export function vendorCounts({mode,counts:c,data,day}:Pick<Queue,'mode'|'counts'|'data'|'day'>){
  if(mode!=='live')return
  const feeds:Record<string,number>={}
  const order=['decisions','signed','intent','jobs','podcasts','loopster','zynt']
  let cursor=data.signals.length-order.reduce((sum,key)=>sum+(c[key]??0),0)
  if(cursor>=0){
    feeds.manual=cursor
    for(const key of order){
      if(c[key]===undefined)continue
      const rows=data.signals.slice(cursor,cursor+c[key])
      cursor+=c[key]
      const domains=rows.map(s=>URL.parse(s.url)?.hostname??'')
      const byDomain=(host:string)=>domains.filter(d=>d===host||d.endsWith('.'+host)).length
      if(key==='jobs')Object.assign(feeds,{
        lukasiewicz:byDomain('lukasiewicz.gov.pl'),mdotacje:byDomain('mdotacje.pl'),
        grantera:byDomain('grantera.pl'),system4:byDomain('4system.com')
      })
      if(key==='intent')Object.assign(feeds,{
        tarnow:byDomain('powiattarnowski.pl'),dabrowa:byDomain('samorzad.gov.pl'),careers:byDomain('bldg.pl')
      })
      if(key==='decisions'||key==='signed'){
        for(const [name,prefix] of [['fers','FERS.01.05-'],['smart','FENG.01.01-']])
          feeds[key+'.'+name]=rows.filter(r=>r.applicationId?.startsWith(prefix)).length
        if(key==='decisions')feeds.erasmus=byDomain('erasmusplus.org.pl')
      }
    }
  }
  if(c.calls!==undefined&&c.calls<=data.calls.length){
    feeds.manualCalls=data.calls.length-c.calls
    const calls=data.calls.slice(feeds.manualCalls)
    const files=calls.map(call=>call.evidence.split(' | ')[0])
    feeds.national=files.filter(name=>/krajow|og[oó]lnopolsk/i.test(name)).length
    feeds.regional=files.filter(name=>/regionaln/i.test(name)).length
    feeds.erasmusCall=calls.filter(call=>call.id==='erasmus-ka220-hed-2027-1').length
    feeds.open=calls.filter(call=>(!call.opens||call.opens<=day)&&call.deadline>day).length
  }
  return feeds
}

export const vendorHTML=String.raw`
<section class="wf-tools" aria-labelledby="narzedzia">
  <div class="wf-tools-head">
    <h2 id="narzedzia">Narzędzia i konfiguracja</h2>
    <span id="wf-tools-time"></span>
  </div>
  <div class="wf-tools-grid" id="wf-tools-list"></div>
  <details class="wf-unconnected">
    <summary>Źródła i narzędzia bez integracji</summary>
    <p>PARP i NCN nie mają oddzielnych skanerów decyzji. Ogłoszenia z ngo.pl oraz dane z KRS i REGON nie są pobierane automatycznie.</p>
    <p>HubSpot, Pipedrive i Attio nie są połączone. Brief można skopiować ręcznie do CRM.</p>
    <p>HeyReach i Viktor nie są podłączone.</p>
  </details>
</section>`

export const vendorCSS=String.raw`
.wf-tools{font-size:12px;color:#4B5563}
.wf-tools-head,.wf-tool .wf-tool-head,.wf-tool li{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wf-tools-head{flex-wrap:wrap;align-items:baseline;margin-bottom:12px}
.wf-tools-head h2{color:#111827;font-size:18px;font-weight:700;margin:0}
.wf-tools-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:14px}
.wf-tool{background:white;border:1px solid #E5E7EB;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:3px;line-height:1.4;overflow-wrap:anywhere;min-width:0}
.wf-tool .wf-tool-head{background:none;border:0;padding:0;position:static;margin-bottom:8px}
.wf-logos{display:flex;align-items:center}
.wf-logos img{width:36px;height:36px;object-fit:contain;background:white;border-radius:9px;box-shadow:0 0 0 1px #1118270a}
.wf-logos img+img{margin-left:-5px;box-shadow:0 0 0 3px white,0 0 0 4px #1118270a}
.wf-logos :is([data-mark=zynt],[data-mark=neon],[data-mark=playwright]){padding:5px}
.wf-tool h3{margin:0;font-size:15px;font-weight:700;color:#111827}
.wf-tool .wf-metric{font-size:18px;font-weight:700;margin-top:10px;color:#111827;line-height:1.25}
.wf-tool .wf-status{font-size:11px;font-weight:700;padding:2px 6px;border-radius:4px;background:#F3F4F6;color:#4B5563;flex:none}
.wf-tool[data-state=done] .wf-status{background:#E7F5EC;color:#166534}
.wf-tool[data-state=limit] .wf-status{background:#FEF7DC;color:#854D0E}
.wf-tool[data-state=error] .wf-status{background:#FEF3E2;color:#92400E}
.wf-tool:is([data-state=config],[data-state=running]) .wf-status{background:#EAF2FF;color:#1055AD}
.wf-tool details{margin-top:auto;padding-top:6px}
.wf-tools summary{cursor:pointer;width:fit-content;font-weight:500;line-height:30px;color:#111827}
.wf-tool summary{display:flex;align-items:center;gap:8px;color:#475569}
.wf-tool summary::-webkit-details-marker{display:none}
.wf-tool summary::after{content:'';width:5px;height:5px;border-right:1.5px solid;border-bottom:1.5px solid;transform:rotate(45deg) translateY(-2px)}
.wf-tool details[open] summary::after{transform:rotate(225deg) translate(-2px,-1px)}
.wf-tool summary:hover{color:#0B5FD6}
.wf-tools summary:focus-visible{outline:2px solid #0B5FD6;outline-offset:2px}
.wf-tool ul{list-style:none;padding:0;margin:6px 0 0}
.wf-tool li{border-top:1px solid #E5E7EB;padding:6px 0}
.wf-tool a{color:#0B5FD6;text-underline-offset:2px}
.wf-unconnected{margin-top:12px}
.wf-unconnected p{margin:4px 0}
`

export const vendorJS=String.raw`
;(()=>{
  const icons=${JSON.stringify(vendorIcons)}
  const marks={inbound:['resend'],gateway:['vercel'],schedule:['vercel'],agent:['eve','mcp'],storage:['neon','vercel'],testing:['e2e','playwright']}
  const text=(tag,cls,value)=>{
    const node=document.createElement(tag)
    node.className=cls
    node.textContent=value
    return node
  }
  const labels={done:'Pobrano',empty:'Bez wyników',running:'W toku',waiting:'Czeka',warn:'Niepełne dane',error:'Błąd',
    limit:'Limit',disabled:'Wyłączone',unknown:'Brak danych',config:'Ustawiono',manual:'Na żądanie',test:'Test'}
  const fmt=n=>Number.isFinite(n)?n.toLocaleString('pl-PL'):'—'
  const metric=(n,one,many,few=many)=>Number.isFinite(n)
    ?fmt(n)+' '+({one,few}[new Intl.PluralRules('pl').select(n)]||many):'Brak pomiaru'
  const configured=value=>value===undefined?'unknown':value?'config':'disabled'
  const settings=value=>value===undefined?'Brak informacji':value?'Włączone':'Wyłączone'
  let last
  window.renderVendors=(data,activity=data.activity)=>{
    const grid=document.getElementById('wf-tools-list')
    const {counts:c={},feeds:f={},failed:issues=[],config:cfg={}}=data
    const signature=JSON.stringify([data.created,data.stale,data.rows.length,c,f,issues,cfg,activity])
    if(last===signature)return
    const stamp=new Date(data.created)
    const time=Number.isFinite(+stamp)?stamp.toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'—'
    document.getElementById('wf-tools-time').textContent=(data.mode==='demo'?'Dane demo':data.stale?'Starszy zapis':'Zapisany skan')+
      ' · '+time+' · '+metric(data.rows.length,'wynik','wyników','wyniki')+' w kolejce'
    const opened=new Set([...grid.querySelectorAll('details[open]')].map(d=>d.parentElement.dataset.vendor))
    const focused=document.activeElement?.closest('[data-vendor]')?.dataset.vendor
    const cards=document.createDocumentFragment()
    const stages=new Map(activity?.stages?.map(s=>[s.id,s]))
    const stage=id=>stages.get(id)||{}
    const has=id=>issues.some(x=>x===id||x.startsWith(id+'.'))
    const keyStatus=id=>cfg.mirror||cfg[id]===undefined?'—':cfg[id]?'Ustawiono':'Brak'
    const status=(id,count=c[id],limit=false)=>{
      const s=stage(id)
      if(s.state==='running'||s.state==='waiting')return s.state
      if(s.state==='failed')return 'error'
      if(has(id)||s.state==='warning')return 'warn'
      if(s.state==='disabled'||(!cfg.mirror&&cfg[id]===false&&!s.state&&count===undefined))return 'disabled'
      if(limit)return 'limit'
      if(count!==undefined)return count?'done':'empty'
      return 'unknown'
    }
    const card=(id,name,role,value,note,state,details=[])=>{
      const tile=document.createElement('article')
      tile.className='wf-tool'
      tile.dataset.vendor=id
      tile.dataset.state=state
      const head=document.createElement('div')
      head.className='wf-tool-head'
      const logos=document.createElement('span')
      logos.className='wf-logos'
      for(const mark of marks[id]||[id]){
        const img=document.createElement('img')
        img.alt=''
        img.dataset.mark=mark
        img.src=icons[mark]
        logos.append(img)
      }
      head.append(logos,text('span','wf-status',labels[state]))
      tile.append(head,text('h3','',name),text('div','',role),text('div','wf-metric',value),text('div','',note))
      if(details.length){
        const body=document.createElement('details')
        body.open=opened.has(id)
        const list=document.createElement('ul')
        for(const [label,n,url] of details){
          const item=document.createElement('li')
          const caption=text(url?'a':'span','',label)
          if(url){caption.href=url;caption.target='_blank';caption.rel='noopener noreferrer'}
          item.append(caption)
          if(n!==undefined)item.append(text('b','',typeof n==='number'?fmt(n):n))
          list.append(item)
        }
        body.append(text('summary','','Szczegóły'),list)
        tile.append(body)
      }
      cards.append(tile)
    }
    const quota=(key,left,unit='')=>left===undefined?'Brak odczytu limitu':
      'Pozostało '+fmt(left)+(cfg.caps?' z '+fmt(cfg.caps[key]):'')+unit+' w pilotażu'
    const warnings=(key,skip='')=>issues.filter(x=>x.startsWith(key+'.')).map(x=>x.slice(key.length+1)).filter(x=>x!==skip)
    const feed=(name,id,count,url)=>[name,has(id)?'Błąd':fmt(count),url]
    const fe='https://funduszeeuropejskie.gov.pl/'
    const calls=fe+'aktualne-nabory/'
    card('decisions','Listy wyników','NCBR i Erasmus+',metric(c.decisions,'decyzja','decyzji','decyzje'),
      'Wnioski wybrane, odrzucone i na liście rezerwowej.',status('decisions'),[
      ['NCBR · FERS 01.05',f['decisions.fers'],'https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5'],
      ['NCBR · Ścieżka SMART',f['decisions.smart'],'https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110'],
      ['Erasmus+ KA220-HED',f.erasmus,'https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf']
    ])
    card('signed','Rejestr umów','Fundusze Europejskie · MFiPR',metric(c.signed,'umowa','umów','umowy'),
      'Podpisane umowy z numerem projektu i datą.',status('signed'),[
      ['FENG 01.01',f['signed.smart']],['FERS 01.05',f['signed.fers']],
      ['Rejestr MFiPR',undefined,fe+'raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/']
    ])
    card('calls','Nabory','Fundusze Europejskie i Erasmus+',metric(c.calls,'nabór','naborów','nabory'),
      'Otwarte w dniu skanu · '+fmt(f.open),status('calls'),[
      feed('Krajowe','calls.national',f.national,calls),feed('Regionalne','calls.regional',f.regional,calls),
      feed('Erasmus+ KA220-HED','calls.erasmus',f.erasmusCall,'https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf')
    ])
    card('intent','Plany i partnerstwa','Samorządy i rekrutacje',metric(c.intent,'sygnał','sygnałów','sygnały'),
      'Nabory partnerów i ogłoszenia BLDG.',status('intent'),[
      feed('Powiat Tarnowski','intent.tarnow',f.tarnow,'https://powiattarnowski.pl/starostwo/'),
      feed('Powiat Dąbrowski','intent.dabrowa',f.dabrowa,'https://samorzad.gov.pl/web/powiat-dabrowski/'),
      feed('BLDG','intent.careers',f.careers,'https://bldg.pl/kariera/')
    ])
    card('jobs','Portale pracy','Strony karier pracodawców',metric(c.jobs,'oferta','ofert','oferty'),
      'Oferty z obowiązkami przy projektach grantowych.',status('jobs'),[
      feed('Sieć Łukasiewicz','jobs.lukasiewicz',f.lukasiewicz,'https://lukasiewicz.gov.pl/kariera/'),
      feed('Grantera','jobs.grantera',f.grantera,'https://grantera.pl/kariera/'),
      feed('4system','jobs.system4',f.system4,'https://polska.4system.com/kariera.html'),
      feed('mdotacje','jobs.mdotacje',f.mdotacje,'https://mdotacje.pl/kariera/')
    ])
    card('podcasts','Podcasty','Radio Naukowe i PCSS Talks',metric(c.podcasts,'odcinek','odcinków','odcinki'),
      'Teksty wydawcy · '+fmt(c.podcastPublished)+' / transkrypcje · '+fmt(c.podcastTranscribed),status('podcasts'),[
      feed('Radio Naukowe','podcasts.radio',c.podcastPublished,'https://radionaukowe.pl/?s=grant'),
      feed('PCSS Talks','podcasts.pcss',c.podcastPending+c.podcastTranscribed,'https://www.pcss.pl/podcast/'),
      ['W kolejce do transkrypcji',fmt(c.podcastPending)],
      ...warnings('podcasts').map(w=>['Problem z odczytem',w])
    ])
    const truncated=/limit stron/i.test(stage('zynt').detail||'')
    card('zynt','Zynt','Sygnały zakupowe i aktywność',metric(c.zynt,'dopasowanie','dopasowań','dopasowania'),
      'Wpisy organizacji · '+fmt(c.zyntTimeline)+(truncated?' · osiągnięto limit stron':''),
      status('zynt',c.zynt,truncated),[
      ['Klucz API',keyStatus('zynt')],['Sprawdzone sygnały',fmt(c.zyntReceived)],['Wpisy w historii firm',fmt(c.zyntTimeline)],
      ['Tylko do obserwacji.'],['Otwórz Zynt',undefined,'https://app.getzynt.com/']
    ])
    card('loopster','Loopster','Rekrutacje związane z grantami',metric(c.loopster,'oferta','ofert','oferty'),
      quota('loopster',c.loopsterLeft),status('loopster',c.loopster,c.loopsterLeft===0),[
      ['Klucz API',keyStatus('loopster')],['Szacunek przed filtrami',fmt(c.loopsterAvailable)],
      ['Wynik obejmuje też zapisane oferty z wcześniejszych skanów.'],['Otwórz Loopster',undefined,'https://app.loopster.ai/']
    ])
    const offices=warnings('contacts','radon')
    card('radon','RAD-on','Rejestr instytucji naukowych',metric(c.registryContacts,'kontakt','kontaktów','kontakty'),
      'Ogólne adresy i telefony instytucji.',issues.includes('contacts')?'warn':status('contacts.radon',c.registryContacts),[
      ['Wszystkie kontakty publiczne',fmt(c.contacts)],['RAD-on',undefined,'https://radon.nauka.gov.pl/opendata/polon/institutions']
    ])
    card('contacts','Strony instytucji','Biura projektów i firmy',metric(c.officeContacts,'kontakt','kontaktów','kontakty'),
      'Sprawdzane dla organizacji obecnych w danych.',
      offices.length||issues.includes('contacts')?'warn':status('offices',c.officeContacts),[
      ['Civitas','https://civitas.edu.pl/pl/nauka-i-rozwoj/dzial-koordynacji-projektow'],
      ['PCSS','https://www.pcss.pl/kierownictwo/'],['Uniwersytet w Białymstoku','https://uwb.edu.pl/uniwersytet/projekty/kontakt'],
      ['INTERMAG','https://intermag.pl/kontakt/'],['Innology','https://www.innology.pro/kontakt'],
      ['Politechnika Warszawska','https://cop.pw.edu.pl/COP/Kontakt'],
      ['Politechnika Gdańska','https://pg.edu.pl/czp/kontakt'],
      ['Uniwersytet Warszawski','https://bob.uw.edu.pl/kontakt/'],
      ['mdotacje.pl','https://mdotacje.pl/o-nas/'],['Innology · zespół','https://www.innology.pro/zespol'],
      ['Grantera','https://grantera.pl/kontakt/']
    ].map(([label,url])=>[label,offices.includes(new URL(url).hostname)?'Brak odczytu':undefined,url]))
    card('bettercontact','BetterContact','Adresy służbowe do weryfikacji',
      c.bettercontact===undefined?'Brak pomiaru':fmt(c.bettercontact)+' / '+fmt(c.bettercontactEligible),
      quota('bettercontact',c.bettercontactLeft),status('bettercontact',c.bettercontact,c.bettercontactLeft===0),[
      ['Klucz API',keyStatus('bettercontact')],['Znalezione adresy',fmt(c.bettercontact)],['Osoby spełniające kryteria',fmt(c.bettercontactEligible)],
      ['W toku',fmt(c.bettercontactPending)],['Otwórz BetterContact',undefined,'https://app.bettercontact.rocks/']
    ])
    const mail=stage('resend')
    const mailMode=cfg.mirror?undefined:cfg.resend
    const outbound=mailMode==='manual'||(!mailMode&&mail.state==='complete')
    const simulator=mailMode==='test'||(!mailMode&&/symulator/i.test(mail.detail||''))
    const mailStatus=mailMode==='invalid'||mail.state==='warning'?'warn':simulator?'test':outbound?'config':
      mail.state==='disabled'||mailMode==='unconfigured'?'disabled':'unknown'
    card('resend','Resend','Wysyłka e-mail',simulator?'Tylko symulator':outbound?'Po zatwierdzeniu':mailStatus==='disabled'?'Wyłączona':'Bez potwierdzenia',
      'Akceptacja leada nie wysyła wiadomości.',mailStatus,[
      [mail.detail||'Brak odczytu ze skanu.'],
      ['Zlecenie automatyczne',cfg.mirror||cfg.scheduledSend===undefined?'—':cfg.scheduledSend?'Ustawiono':'Brak'],
      ['Panel Resend',undefined,'https://resend.com/']
    ])
    const inbound=cfg.mirror?undefined:cfg.inbound
    card('inbound','Resend · odbiór','Zapytania przychodzące',inbound?'Konfiguracja zapisana':settings(inbound),
      'Sam status konfiguracji nie potwierdza odbioru.',configured(inbound),[
      ['Wymagany jest podpis webhooka, klucz do odczytu i lista adresów odbiorczych.'],
      ['Panel Resend',undefined,'https://resend.com/']
    ])
    const transcriptionIssue=['credits','configuration','reservation','transcription'].some(id=>has('podcasts.'+id))
    card('gateway','Vercel AI Gateway','OpenAI · Whisper',metric(c.podcastChunks,'fragment','fragmentów','fragmenty'),
      'Limit dzienny · '+fmt(c.podcastBudget)+' min. '+quota('podcasts',c.podcastLeft,' min'),
      transcriptionIssue?'warn':c.podcastLeft===0?'limit':c.podcastChunks?'done':c.podcastBudget===0?'disabled':
        cfg.gateway?'config':'unknown',[
      ['Liczba fragmentów dotyczy bieżącego skanu. Gotowe transkrypcje mogą pochodzić z archiwum.'],
      ['Transkrypcja lokalna na żądanie · whisper.cpp']
    ])
    card('media','Media organizacji','Aktualności, podcasty i wideo',
      c.sdrResearch===undefined?'Wyszukiwanie':metric(c.sdrResearch,'organizacja','organizacji','organizacje'),
      'Aktualności i podcasty dla wybranych leadów. Wideo na żądanie.',c.sdrResearch?'done':'manual',[
      ['Dodatkowe źródła w zapisanych briefach',fmt(c.sdrSources)],
      ['Niepełne wyszukiwania w tym skanie',fmt(c.sdrResearchPartial)],
      ['Apple Podcasts',undefined,'https://podcasts.apple.com/pl/'],['Radio Naukowe',undefined,'https://radionaukowe.pl/'],
      ['YouTube',undefined,'https://www.youtube.com/'],['Wikidata',undefined,'https://www.wikidata.org/']
    ])
    const schedule=cfg.mirror?undefined:cfg.schedule
    card('schedule','Vercel Schedules','Harmonogram skanów',settings(schedule),
      'Pon.–pt. · 08:00 czasu warszawskiego',configured(schedule),[
      ['Harmonogram uruchamia skan w środowisku produkcyjnym.'],
      ['Czas ostatniego zapisu nie potwierdza sposobu uruchomienia skanu.']
    ])
    card('agent','Eve i MCP','Agent Waterflow','OpenAI GPT-6 Luna',
      c.sdrPrepared===undefined?'Przegląd leadów, analiza i briefy SDR.':'Briefy ze szkicem · '+fmt(c.sdrPrepared),
      c.sdrPrepared?'done':'manual',[
      ['Nowe szkice Luny w skanie',fmt(c.sdrGenerated)],['Nieudane próby w skanie',fmt(c.sdrFailed)],
      ['Eve korzysta z modelu OpenAI przez Vercel AI Gateway.'],
      ['Lokalny serwer MCP udostępnia narzędzia agentom bez otwierania dashboardu.']
    ])
    card('storage','Neon i Vercel Blob','Przechowywanie danych',cfg.cloud?'W chmurze':cfg.cloud===false?'Lokalnie':'Brak informacji',
      'Historia skanów, wyniki i decyzje.',cfg.cloud&&(!cfg.blob||!cfg.neon)?'warn':cfg.cloud===false?'manual':configured(cfg.cloud),[
      ['Neon · baza PostgreSQL',settings(cfg.neon)],['Vercel Blob · archiwum',settings(cfg.blob)],
      ['Plik lokalny jest dostępny poza środowiskiem Vercel.']
    ])
    card('testing','E2E.com i Playwright','Testy interfejsu','Lokalnie i w CI',
      'Scenariusze SDR na komputerze i telefonie.','manual',[
      ['Testy korzystają z fikcyjnych danych i nie wysyłają wiadomości.'],
      ['E2E.com',undefined,'https://e2e.com/'],['Playwright',undefined,'https://playwright.dev/']
    ])
    card('imports','Import własny','Pliki i dane zespołu',metric(f.manual,'sygnał','sygnałów','sygnały'),
      'Nabory dodane ręcznie · '+fmt(f.manualCalls),'manual',[
      ['Import obejmuje własne sygnały, oferty pracy, transkrypcje i nabory.']
    ])
    grid.replaceChildren(cards)
    if(focused)grid.querySelector('[data-vendor="'+focused+'"] summary')?.focus({preventScroll:true})
    last=signature
  }
})()
`
