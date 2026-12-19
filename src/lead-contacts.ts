import {load} from 'cheerio'
import {setTimeout as delay} from 'node:timers/promises'
import {z} from 'zod'
import type {Signal} from './types.ts'
import type {Contact} from './pipeline.ts'
import {inspectDirectory} from './directory/check.ts'

type Org = Pick<Signal,'org'|'nip'>
type Failure = (name:string, error:unknown)=>void
const norm = (v:string)=>v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const matches = (a:Org,b:Org)=>a.nip&&b.nip?a.nip===b.nip:norm(a.org)===norm(b.org)
const api='https://radon.nauka.gov.pl/opendata/polon/institutions'
const page=z.object({
  pagination:z.object({maxCount:z.int().nonnegative(),token:z.string().nullish()}),
  results:z.array(z.object({
    name:z.string(), institutionUuid:z.uuid(), status:z.string().nullish(), country:z.string().nullish(),
    nip:z.string().nullish(), eMail:z.string().nullish(),phone:z.string().nullish(),
  })).max(100)
})
type Institution=z.infer<typeof page>['results'][number]

function polishPhone(value?:string|null){
  if(!value||!/^[+\d\s().\/-]+$/.test(value))return ''
  const digits=value.replace(/\D/g,'')
  if(/^48[1-9]\d{8}$/.test(digits))return digits
  return /^[1-9]\d{8}$/.test(digits)&&!value.includes('+')?'48'+digits:''
}

class DirectoryError extends Error {}

// Keep diagnostics useful without exposing names, page text or provider payloads.
function diagnostic(error:unknown):DirectoryError{
  if(error instanceof DirectoryError)return error
  if(error instanceof Error){
    if(error.name==='TimeoutError')return new DirectoryError('timeout')
    if(error.name==='AbortError')return new DirectoryError('aborted')
    const cause=error.cause as NodeJS.ErrnoException|undefined
    const code=cause?.code
    if(code&&['ETIMEDOUT','ECONNRESET','ECONNREFUSED','ENOTFOUND','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT',
      'UND_ERR_SOCKET','UNABLE_TO_VERIFY_LEAF_SIGNATURE','CERT_HAS_EXPIRED','ERR_TLS_CERT_ALTNAME_INVALID'].includes(code))
      return new DirectoryError(code)
    if(cause?.message==='unexpected redirect')return new DirectoryError('redirect')
  }
  return new DirectoryError('unavailable')
}

async function download(url:string,deadline:AbortSignal){
  const res=await fetch(url,{signal:AbortSignal.any([deadline,AbortSignal.timeout(8000)]),redirect:'error'})
  if(!res.ok){
    await res.body?.cancel()
    throw new DirectoryError('HTTP '+res.status)
  }
  return res
}

// Retry a single read-only page once within the existing overall time limit.
// Access restrictions, certificate errors and changed staff entries stay final.
async function directoryPage(url:string,deadline:AbortSignal){
  const read=async()=>await (await download(url,deadline)).text()
  try{return await read()}catch(error){
    const failure=diagnostic(error)
    if(deadline.aborted||!['timeout','ETIMEDOUT','ECONNRESET','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT',
      'UND_ERR_SOCKET','HTTP 502','HTTP 503','HTTP 504'].includes(failure.message))throw failure
    await delay(350,undefined,{signal:deadline})
    return read()
  }
}

async function institutions(orgs:Org[],deadline:AbortSignal):Promise<Contact[]>{
  // Resolve only against a complete, stable directory. A second page can contain
  // a homonym, so never publish the first match from a partial response.
  const entries=new Map<string,Institution>()
  let total:number|undefined
  const url=new URL(api)
  url.searchParams.set('resultNumbers','100')
  for(let n=0;n<15;n++){
    const {results,pagination}=page.parse(await (await download(url.href,deadline)).json())
    total??=pagination.maxCount
    if(total!==pagination.maxCount||!total||!results.length)throw Error('RAD-on directory changed')
    for(const entry of results){
      if(entries.has(entry.institutionUuid))throw Error('Repeated RAD-on entry')
      entries.set(entry.institutionUuid,entry)
    }
    if(entries.size>=total||!pagination.token)break
    url.searchParams.set('token',pagination.token)
  }
  if(entries.size!==total)throw Error('Incomplete RAD-on directory')
  const active=[...entries.values()].filter(i=>i.country==='Polska'&&i.status==='Działająca')
    .map(i=>({org:i.name, nip:i.nip&&/^\d{10}$/.test(i.nip)?i.nip:undefined,entry:i}))
  const byName=Object.groupBy(active,i=>norm(i.org))
  const byNip=Object.groupBy(active.filter(i=>i.nip),i=>i.nip!)
  const contacts=new Map<string,Contact>()
  for(const signal of orgs){
    const hits=signal.nip?byNip[signal.nip]:byName[norm(signal.org)]
    if(hits?.length!==1)continue
    const {entry,org,nip}=hits[0]
    const email=z.email().safeParse(entry.eMail?.trim()).data??''
    const phone=polishPhone(entry.phone)
    if(!email&&!phone)continue
    contacts.set(entry.institutionUuid,{
      org,nip,contact:'Kontakt instytucji',role:'Kontakt ogólny w rejestrze RAD-on',email,phone,
      url:api+'?institutionUuid='+entry.institutionUuid,
    })
  }
  return [...contacts.values()]
}

// Portable subset of docs/waterflow-contacts.csv. Exclude stale names, speakers
// and researchers with no confirmed project-office remit. The CSV itself is
// not available in the serverless bundle. Recheck every channel on every run.
const curated=[
  {org:'INTERMAG sp. z o.o.',nip:'6370112065',contact:'Company office',role:'Siedziba firmy',
    email:'intermag@intermag.pl',phone:'48326455900',url:'https://intermag.pl/kontakt/'},
  {org:'Innology',contact:'Company office',role:'Biuro firmy',email:'contact@innology.pro',
    phone:'48501014779',url:'https://www.innology.pro/kontakt'},
  {org:'Poznańskie Centrum Superkomputerowo-Sieciowe',contact:'Agnieszka Stokłosa',role:'Kierownik Działu Obsługi Projektów',
    email:'',phone:'48618582140',url:'https://www.pcss.pl/kierownictwo/'},
  {org:'Uniwersytet w Białymstoku',nip:'5422383747',contact:'Monika Kondratiuk-Nierodzińska',
    role:'Kierownik działu projektów',email:'mkn@uwb.edu.pl',phone:'48857457121',
    url:'https://uwb.edu.pl/uniwersytet/projekty/kontakt'},
] satisfies Contact[]
const civitas={org:'Uniwersytet Civitas',nip:'5252083784',
  url:'https://civitas.edu.pl/pl/nauka-i-rozwoj/dzial-koordynacji-projektow'}

function curatedContact(row:Contact,html:string):Contact[]{
  const check=inspectDirectory(row,html)
  if(check.status!=='verified')return []
  if(row.contact==='Company office')return [{...row,contact:'Biuro firmy'}]
  const $=load(html)
  const selector=row.url==='https://www.pcss.pl/kierownictwo/'?'.et_pb_column':'.card h2'
  const role=row.url==='https://www.pcss.pl/kierownictwo/'?row.role:'kierownik'
  const found=$(selector).filter((_,el)=>{
    const text=norm($(el).text())
    return text.includes(norm(row.contact))&&text.includes(norm(role))
  })
  return found.length===1?[{...row}]:[]
}

function projectOffice(html:string):Contact[]{
  const $=load(html)
  const rows:Contact[]=[]
  $('.entry-content p').each((_,el)=>{
    const p=$(el)
    if(p.find('strong').length!==1)return
    const contact=p.find('strong').text().trim()
    if(!/^\p{Lu}[\p{L}-]+ \p{Lu}[\p{L}-]+$/u.test(contact))return
    p.find('br').replaceWith(' ')
    const text=p.text().replace(/\s+/gu,' ').trim()
    if(!text.startsWith(contact))return
    const match=text.slice(contact.length).match(/^ [–-] ((?:Koordynator(?:ka)?|Specjalist(?:a|ka)) ds\. projektów) tel\. (\+48 [\d ]+) e-mail:/iu)
    const phone=polishPhone(match?.[2])
    // The CMS protects addresses. Use plain, published work numbers only.
    if(match&&phone)rows.push({...civitas,contact,role:match[1],email:'',phone})
  })
  return rows
}

export async function enrichContacts(signals:Org[],onFailure?:Failure):Promise<Contact[]>{
  if(!signals.length)return []
  const deadline=AbortSignal.timeout(18000)
  const sources=[civitas,...curated].filter(source=>signals.some(s=>matches(source,s)))
  const jobs=[institutions(signals,deadline),...sources.map(async source=>{
    const html=await directoryPage(source.url,deadline)
    const rows='contact' in source?curatedContact(source,html):projectOffice(html)
    if(!rows.length)throw new DirectoryError('no verified entry')
    return rows
  })]
  const results=await Promise.allSettled(jobs)
  return results.flatMap((result,i)=>{
    if(result.status==='fulfilled')return result.value
    const name=i?new URL(sources[i-1].url).hostname:'radon'
    const error=diagnostic(result.reason)
    if(process.env.VERCEL||!onFailure)console.warn('Directory check failed',name,error.message)
    onFailure?.(name,error)
    return []
  })
}
