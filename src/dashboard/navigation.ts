const pages=[
  ['flow','Graf'],['sygnaly','Sygnały'],['leady','Leady i brief'],['przypomnienia','Przypomnienia'],['szkice','Szkice maili'],['crm','CRM'],['analityka','Analityka'],
  ['narzedzia','Narzędzia'],['instrukcja','Jak zacząć?']
]
export const navHTML=`<nav id="pages" aria-label="Nawigacja po dashboardzie">
  ${pages.map(([slug,name])=>`<a data-page="${slug}">${name}${slug==='przypomnienia'?'<span id="taskCount" hidden></span>':''}</a>`).join('')}
</nav>`

export const navCSS=`
#pages{display:flex;flex-wrap:wrap;max-width:1360px;padding:0 32px;margin:auto;gap:26px;align-items:center}
#pages a{position:relative;display:block;padding:11px 0 13px;color:var(--sub);font-weight:600;text-decoration:none;font-size:13px}
#pages a:last-child{margin-left:auto;color:var(--blue)}
#pages a:hover,#pages [aria-current=page]{color:var(--blue)}
#pages [aria-current=page]:after{content:'';position:absolute;inset:auto 0 0;height:3px;background:var(--blue);border-radius:3px 3px 0 0}
#pages a:focus-visible,main a[data-page]:focus-visible{outline:2px solid var(--blue);outline-offset:3px}
main:not([data-view]){visibility:hidden;height:0;overflow:hidden;padding:0}
main h2[tabindex="-1"]:focus{outline:none}
@media(max-width:820px){
  #pages{padding:0 16px;gap:0 18px;flex-wrap:wrap}
  #pages a{padding:9px 0;font-size:12px}
}
@media(max-width:540px){
  #pages{justify-content:space-between;gap:0 12px;text-align:center}
  #pages a:last-child{margin:0}
}
`

// The standalone report uses fragment routes because file URLs cannot be rewritten.
export const navigationJS=String.raw`
const main=document.querySelector('main')
const views=new Map(Array.from(main.children,section=>[section.id==='flow'?'flow':section.getAttribute('aria-labelledby'),section]))
const navLinks=Array.from($('pages').querySelectorAll('a'))
function pageURL(page,filter,key){
  const suffix=page==='flow'?'':'/'+page
  const path=data.hosted?'/dashboard'+suffix:'#'+(suffix||'/')
  if(page==='sygnaly'&&filter)return path+'?filtr='+encodeURIComponent(filter)
  if((page==='leady'||page==='crm'||page==='szkice')&&key)return path+'?klucz='+encodeURIComponent(key)
  return path
}
function pageAddress(){
  const url=data.hosted?new URL(location.href):new URL(location.hash.slice(1)||'/','https://offline.invalid')
  const slug=url.pathname.split('/').pop()
  return {page:views.has(slug)?slug:'flow',filter:url.searchParams.get('filtr'),key:url.searchParams.get('klucz')}
}
function updateLinks(){
  const current=selectedKey&&rows.find(r=>r.key===selectedKey)
  for(const a of document.querySelectorAll('a[data-page]')){
    const {page,filter,key}=a.dataset
    const carry=page==='szkice'&&!current?.mail?null:current?.key
    a.href=pageURL(page,filter,key||carry)
    if(page===main.dataset.view&&a.closest('nav'))a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
}
function route({restore=false,initial=false}={}){
  if($('icpDialog').open)$('icpDialog').close()
  if($('followDialog').open)$('followDialog').close()
  const {page,filter,key}=pageAddress()
  main.dataset.view=page
  for(const [name,section] of views)section.hidden=name!==page
  const active=navLinks.find(a=>a.dataset.page===page)
  document.title=active.firstChild.textContent+' · Waterflow GTM engine'
  if(page==='leady'||page==='crm'||page==='szkice')selectedKey=key
  if(page==='sygnaly'){
    if(restore&&history.state?.queue)restoreQueue(history.state.queue)
    else setSignalFilter(filter||'all')
  }
  rebuild()
  if(page==='narzedzia')renderVendors(data,activity)
  if(!initial){
    const heading=views.get(page).querySelector('h2')
    heading.tabIndex=-1
    heading.focus({preventScroll:true})
  }
  window.scrollTo(0,restore?history.state?.top||0:0)
}
function navigate(href){
  const state={top:window.scrollY}
  if(main.dataset.view==='sygnaly')state.queue=queueState()
  history.replaceState(state,'')
  if(new URL(href,location.href).href!==location.href)history.pushState(null,'',href)
  route()
}
function selectLead(key){
  navigate(pageURL('leady',null,key))
}
document.addEventListener('click',event=>{
  const a=event.target.closest('a[data-page]')
  if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  navigate(a.href)
})
history.scrollRestoration='manual'
window.addEventListener('popstate',()=>route({restore:true}))
`
