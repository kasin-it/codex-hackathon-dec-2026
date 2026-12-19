import {load,type CheerioAPI,type Cheerio} from 'cheerio'
import type {AnyNode} from 'domhandler'
import {z} from 'zod'
import type {Contact} from '../pipeline.ts'
import {isNamedStaff} from './rank.ts'

// Only fixed university and adviser pages. Neither scan input nor a model supplies URLs.
export const offices=[
  {org:'Politechnika Warszawska',nip:'5250005834',url:'https://cop.pw.edu.pl/COP/Kontakt'},
  {org:'Politechnika Gdańska',nip:'5840203593',url:'https://pg.edu.pl/czp/kontakt'},
  {org:'Uniwersytet Warszawski',nip:'5250011266',url:'https://bob.uw.edu.pl/kontakt/'},
  {org:'mdotacje.pl',nip:'7831927387',url:'https://mdotacje.pl/o-nas/'},
  {org:'Innology',nip:'6751639786',url:'https://www.innology.pro/zespol'},
  {org:'Grantera',nip:'5851469751',url:'https://grantera.pl/kontakt/'},
] as const
type Office=(typeof offices)[number]
type Block=Cheerio<AnyNode>
const clean=(s:string)=>s.normalize('NFC').replace(/\s+/gu,' ').trim()

// Require the same published address in the anchor and text, from the official domain.
function listedEmail(block:Block,domain:string) {
  const links=block.find('a[href^="mailto:"]')
  if(links.length!==1)return ''
  const address=clean(links.text()).toLowerCase()
  if(links.attr('href')?.slice(7).trim().toLowerCase()!==address||!z.email().safeParse(address).success)return ''
  return address.endsWith('@'+domain)?address:''
}

function university(source:Office,$:CheerioAPI) {
  const rows:Contact[]=[]
  function add(role:string,person:string,block:Block,domain:string) {
    const contact=clean(person).replace(/^(?:mgr |dr )(?:inż\. )?/u,'')
    const email=listedEmail(block,domain)
    if(!isNamedStaff(contact)||!email||/^(kontakt|biuro|office|info|sekretariat|cop|czp|bob)@/.test(email))return
    const tel=block.find('a[href^="tel:"]')
    const digits=(s:string)=>s.replace(/\D/g,'')
    const number=digits(tel.text())
    const phone=tel.length===1&&/^48[1-9]\d{8}$/.test(number)&&digits(tel.attr('href')??'')===number?number:''
    rows.push({...source,contact,role,email,phone})
  }
  if(source.org==='Politechnika Warszawska'){
    const table=$('table.comparison')
    if(table.length!==1||!clean(table.find('tr').first().text()).startsWith('Centrum Obsługi Projektów'))return []
    const heading=table.find('tr').eq(1)
    if(clean(heading.find('td').first().text())!=='Dyrektor')return []
    const person=heading.next('tr')
    if(person.children('td').length===4)
      add('Dyrektor Centrum Obsługi Projektów',person.children('td').first().text(),person,'pw.edu.pl')
  }else if(source.org==='Politechnika Gdańska'){
    $('.tex2jax_process > h5').each((_,el)=>{
      const role=clean($(el).text())
      if(!/^(?:Dyrektor|Zastępca dyrektora) Centrum Zarządzania Projektami$/u.test(role))return
      const person=$(el).next('p')
      const names=person.find('strong').toArray().map(n=>clean($(n).text())).filter(Boolean)
      if(names.length===1)add(role,names[0],person,'pg.edu.pl')
    })
  }else if(source.org==='Uniwersytet Warszawski'){
    $('main .content-wrapper > p').each((_,el)=>{
      const role=clean($(el).text())
      if(role!=='Kierownik Biura Obsługi Badań')return
      const person=$(el).next('p')
      const name=clean(person.text()).match(/^(.+?) \(pok\. \d+\)/u)
      if(name)add(role,name[1],person,'adm.uw.edu.pl')
    })
  }
  return rows
}

export function officeContacts(source:Office,html:string):Contact[] {
  const $=load(html)
  $('script,style,noscript,form,nav,footer,[hidden]').remove()
  const rows:Contact[]=[]
  const mailbox=(email:string)=>rows.push({...source,contact:'Biuro firmy',role:'Kontakt ogólny firmy',email,phone:''})
  if(source.org==='Grantera'){
    const email=listedEmail($('#et-info'),'grantera.pl')
    if(email==='info@grantera.pl'&&/GRANTERA/iu.test($('title').text()))mailbox(email)
  }else if(source.org==='mdotacje.pl'||source.org==='Innology'){
    // A named partner without a direct channel remains separate from the company mailbox.
    const innology=source.org==='Innology'
    const selector=innology?'main .ptop h3':'main .team .person h3'
    $(selector).each((_,el)=>{
      const contact=clean($(el).text())
      const role=clean($(el).next(innology?'p':'div').text())
      const relevant=innology?/^Partner w Grupie Innology, ekspert (?:programów krajowych|instrumentów europejskich) \([^()]{1,60}\)$/u:
        /^(?:Wspólniczka, członek zarządu|Prezes zarządu)$/u
      if(isNamedStaff(contact)&&relevant.test(role))rows.push({...source,contact,role,email:'',phone:''})
    })
    if(!innology&&$('main .pricing span').toArray().some(n=>/^(?:e-mail )?kontakt@mdotacje\.pl$/iu.test(clean($(n).text()))))
      mailbox('kontakt@mdotacje.pl')
  }else rows.push(...university(source,$))
  // Multiple entries with the same identity, decision role or mailbox are ambiguous.
  return rows.filter(r=>!rows.some(other=>other!==r&&
    (r.contact===other.contact||r.role===other.role||r.email&&r.email===other.email)))
}
