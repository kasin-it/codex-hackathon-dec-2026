import { createHash } from 'node:crypto'
import { load } from 'cheerio'
import { warsawDay } from './pipeline.ts'
import type { Signal } from './types.ts'

const boards = {
  system4: 'https://polska.4system.com/kariera.html',
  grantera: 'https://grantera.pl/kariera/',
  lukasiewicz: 'https://lukasiewicz.gov.pl/kariera/',
  mdotacje: 'https://mdotacje.pl/kariera/',
} as const
type Board = keyof typeof boards
type Opening = {
  title:string, org:string, url:string, lines:string[], at?:string, expires?:string
}
const tidy = (s:string) => s.replace(/\s+/gu,' ').trim()
const role = /koordyn|kierownik|kierownicz|project manager|specjalist|konsultant|doradc|men[ea]dżer/iu
const funding = /wniosk\S* o (?:płatność|dofinansowanie|grant|dotacj)|projekt\S* (?:unijn|grantow|UE\b|(?:współ)?finansowan\S* (?:z grant|ze środków (?:Unii|publicznych|UE)))|rozlicz\S* dotacj|raportowan\S* grant/iu
const contact = /@|https?:|\+48|(?:\d[ -]?){9}|wyślij cv|aplikuj|kontakt do/iu

function date(s:string) {
  const d=s.replace(/^(\d\d)\.(\d\d)\.(\d{4})(?: \d\d:\d\d)?$/, '$3-$2-$1').split('T')[0]
  if(/^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d))
    && new Date(d).toISOString().slice(0,10)===d)return d
}

function opening(job:Opening,today:string):Signal[] {
  const {title,org,url,at,expires}=job
  if(!org||!role.test(title)||contact.test(title+' '+org)||title.length>300||org.length>180)return []
  if((at&&at>today)||(expires&&expires<=today))return []
  const evidence=job.lines.map(tidy).find(s=>s.length<=280&&funding.test(s)&&!contact.test(s))
  if(!evidence)return []
  const id='job:'+createHash('sha256').update(JSON.stringify([url,org,title])).digest('hex').slice(0,24)
  return [{id,org,title,url,kind:'context',evidence,at,expires}]
}

// Only follow detail URLs under an expected employer path. No application forms.
function detail(href:string|undefined,board:'lukasiewicz'|'mdotacje'){
  if(!href)return
  const url=URL.parse(href,boards[board])
  if(!url||url.protocol!=='https:'||url.port||url.username||url.password||url.search||url.hash)return
  const allowed=board==='mdotacje'
    ? url.hostname==='mdotacje.pl'&&/^\/kariera\/[a-z0-9-]+\/?$/.test(url.pathname)
    : /^(?:[a-z0-9-]+\.)*lukasiewicz\.gov\.pl$/.test(url.hostname)&&/^\/oferty-pracy\/[a-z0-9-]+\/?$/.test(url.pathname)
  if(allowed)return url.href
}

async function html(url:string){
  const res=await fetch(url,{signal:AbortSignal.timeout(10_000),redirect:'error'})
  if(!res.ok||!res.body)throw Error('Job board HTTP '+res.status)
  const reader=res.body.getReader(), decoder=new TextDecoder()
  let text='',size=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    size+=value.length
    if(size>2_000_000){await reader.cancel();throw Error('Job board page too large')}
    text+=decoder.decode(value,{stream:true})
  }
  return load(text+decoder.decode())
}

async function scan(board:Board,today:string){
  const index=boards[board], $=await html(index)
  $('form,style,noscript').remove()
  const selector={
    system4:'section .mbr-header__text', grantera:'.et_pb_column:has(.oferta_details)',
    lukasiewicz:'.fjo-job-card', mdotacje:'.mda-career article.card',
  }[board]
  const cards=$(selector).slice(0,40)
  if(!cards.length)throw Error('Job board layout missing for '+board)
  const jobs:Opening[]=[]
  for(const node of cards.get()){
    const card=$(node)
    if(board==='system4'){
      const section=card.closest('section')
      const id=section.attr('id')
      if(!id||!/^msg-box[\w-]+$/.test(id))continue
      // An umbrella post may carry separate duty lists for several roles.
      const nested=section.find('.mbr-article h2,.mbr-article h3').filter((_,h)=>role.test($(h).text()))
      const headings=nested.length?nested:card
      for(const h of headings.get()){
        const block=nested.length?$(h).next('ul'):section
        jobs.push({url:index+'#'+id,org:'4system',title:tidy($(h).text()),
          lines:block.find('li').map((_,x)=>$(x).text()).get()})
      }
    }else if(board==='grantera'){
      card.find('br').replaceWith('\n')
      jobs.push({url:index,org:'Grantera',title:tidy(card.find('h4').first().text()),
        lines:card.find('.oferta_details p,.oferta_details li').map((_,x)=>$(x).text()).get()
          .flatMap(line=>line.split(/[;\n]/)).map(line=>line.replace(/^\s*➡️?\s*/u,''))})
    }else if(board==='lukasiewicz'){
      const a=card.find('.fjo-job-title a').first()
      const url=detail(a.attr('href'),board)
      const expiry=tidy(card.find('.fjo-job-expiry-section .fjo-job-section-content').text())
      if(!url||(expiry&&!date(expiry)))continue
      const duties=card.find('.fjo-job-responsibilities li,.fjo-job-requirements li')
      const preferred=card.find('.fjo-job-additionals li')
      jobs.push({url,org:tidy(card.find('.fjo-job-institutes .fjo-job-section-content').text()),
        title:tidy(a.text()),expires:date(expiry),lines:[
          ...duties.map((_,x)=>$(x).text()).get(),
          ...preferred.map((_,x)=>'Mile widziane — '+$(x).text()).get(),
        ]})
    }else{
      const title=tidy(card.find('h3').first().text())
      const url=detail(card.find('a').first().attr('href'),board)
      if(!url||!role.test(title)||!/unijn|dotacj|grant|fundusz/iu.test(title)||jobs.length>=2)continue
      const doc=await html(url)
      const post=doc('.mda-career')
      if(tidy(post.find('h1').first().text())!==title)throw Error('Job detail title mismatch')
      const job:Opening={url,title,org:'mdotacje.pl',lines:post.find('li').map((_,x)=>doc(x).text()).get()}
      for(const script of doc('script[type="application/ld+json"]').get()){
        const root=JSON.parse(doc(script).text())
        const items=root?.['@graph']??[root]
        if(!Array.isArray(items))continue
        const data=items.find(r=>r?.['@type']==='JobPosting'&&r.title===title)
        if(!data)continue
        job.at=date(String(data.datePosted))
        job.expires=date(String(data.validThrough))
        if(data.validThrough&&!job.expires)throw Error('Invalid job deadline')
      }
      jobs.push(job)
    }
  }
  return jobs.flatMap(job=>opening(job,today))
}

export async function scrapeJobBoards(onFailure?:(name:string,error:unknown)=>void):Promise<Signal[]>{
  const today=warsawDay()
  const names=Object.keys(boards) as Board[]
  const results=await Promise.allSettled(names.map(name=>scan(name,today)))
  const rows=new Map<string,Signal>()
  for(const [i,result] of results.entries()){
    if(result.status==='rejected'){
      if(!onFailure)throw result.reason
      onFailure(names[i],result.reason)
    }else for(const row of result.value)rows.set(row.id,row)
  }
  return [...rows.values()]
}
