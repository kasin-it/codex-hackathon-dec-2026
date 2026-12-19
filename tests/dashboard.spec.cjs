const {test,expect}=require('playwright/test')
const {mkdtempSync,readFileSync,writeFileSync,rmSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const {tmpdir}=require('node:os')
const {join,resolve}=require('node:path')
const {pathToFileURL}=require('node:url')

let dir
test.beforeAll(()=>{
  dir=mkdtempSync(join(tmpdir(),'waterflow-dashboard-'))
  const fixture=f=>JSON.parse(readFileSync(resolve(__dirname,'../fixtures',f+'.json'),'utf8'))
  const data={...fixture('demo'),...fixture('civitas')}
  // Keep the offline example in the matching window on any test date.
  Object.assign(data.calls[0],{opens:'2001-01-01',deadline:'2099-01-10'})
  writeFileSync(join(dir,'input.json'),JSON.stringify(data))
  for(const cmd of ['import','dashboard'])
    execFileSync(process.execPath,['src/cli.ts',cmd],{env:{WATERFLOW_DIR:dir}})
})
test.afterAll(()=>{if(dir)rmSync(dir,{recursive:true,force:true})})
test.beforeEach(async({page})=>{
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(join(dir,'dashboard.html')).href)
})
test('filter by pilot, source, lane and search, then recover from no hits',async({page})=>{
  await page.locator('#profiles button').filter({hasText:'Civitas'}).click()
  await expect(page.locator('#total')).toHaveText('1')
  await expect(page.locator('#detail')).toContainText('Pilotaż')
  await expect(page.locator('#detail a[href*="erasmus-plus.ec.europa.eu"]')).toBeVisible()
  await page.locator('#lanes [data-lane=retry]').press('Enter')
  await expect(page.locator('#results')).toContainText('SWPS')
  await page.locator('#search').fill('does not exist')
  await page.locator('#reset').click()
  await page.locator('#search').fill('civitas')
  await expect(page.locator('#results button')).toHaveCount(1)
})
test('mobile reader opens and returns to list offline',async({page})=>{
  await page.setViewportSize({width:375,height:760})
  await page.locator('#results button').filter({hasText:'Civitas'}).click()
  await expect(page.locator('#detail')).toContainText('KA220-HED')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.locator('#back').click()
  await expect(page.locator('#search')).toBeVisible()
})

async function hosted(page){
  const html=readFileSync(join(dir,'dashboard.html'),'utf8')
  const payload=/id="waterflow-data">([\s\S]*?)<\/script>/
  const day=await page.evaluate(()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date()))
  const created=day+'T05:30:00Z', started=day+'T06:00:00Z'
  const activity={state:'running',started,updated:started,stages:[
    {id:'loopster',label:'Loopster',state:'complete',count:3,updated:started},
    {id:'podcasts',label:'Podcasty i transkrypcje',state:'running',count:2,total:4,updated:started},
    {id:'bettercontact',label:'BetterContact',state:'waiting',detail:'<b>Oczekiwanie</b>',updated:started},
    {id:'save',label:'Zapis wyników',state:'waiting',updated:started}
  ]}
  const data={...JSON.parse(html.match(payload)[1]),mode:'live',hosted:true,day,created,stale:false,
    counts:{loopster:2,loopsterAvailable:25,podcastPending:3,bettercontact:0,bettercontactPending:2},activity}
  const signal={kind:'context',id:'job:loopster:demo',title:'Kierownik projektu grantowego',url:'https://example.org/oferta',evidence:'Wymagane doświadczenie grantowe.'}
  data.rows.push({key:'new-job',org:'Fundacja Testowa',signal,lane:'monitor',changed:true,reasons:[],contacts:[
    {contact:'Anna Testowa',role:'Kierownik',phone:'48123456789',provider:'BetterContact',candidate:'anna@example.org',url:'https://example.org/contact'}
  ]})
  const state={data,activity,offline:false,loads:0}
  await page.route('https://dashboard.test/**',route=>{
    if(route.request().url().endsWith('/version')){
      if(state.offline)return route.fulfill({status:503})
      return route.fulfill({json:{day,created:data.created,activity}})
    }
    state.loads++
    return route.fulfill({contentType:'text/html',body:html.replace(payload,()=>'id="waterflow-data">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>')})
  })
  await page.goto('https://dashboard.test/dashboard')
  return state
}

test('active scan progress updates automatically without opening sources',async({page})=>{
  await page.clock.install()
  const state=await hosted(page)
  await expect(page.locator('#scanHint')).toHaveText('Skan 1/4')
  state.activity.stages[1].state='complete'
  await page.clock.fastForward(5100)
  await expect(page.locator('#scanHint')).toHaveText('Skan 2/4')
  expect(state.loads).toBe(1)
})
test('live and saved scan are distinct, including while updating a filtered lead',async({page})=>{
  const state=await hosted(page)
  await page.locator('#lanes [data-lane=jobs]').click()
  await page.locator('#search').fill('Testowa')
  await page.locator('#changed').check()
  await page.locator('#sort').selectOption('recent')
  await expect(page.locator('#results')).toContainText('Loopster')
  await expect(page.locator('.candidate')).toContainText('BetterContact · do weryfikacji')
  await expect(page.locator('.candidate')).toContainText('anna@example.org')
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
  await page.locator('.sources summary').click()
  await expect(page.locator('#runTitle')).toContainText('Skan w toku')
  await expect(page.locator('#stages b')).toHaveCount(0)
  await expect(page.locator('#stages')).toContainText('<b>Oczekiwanie</b>')
  await expect(page.getByRole('progressbar')).toHaveAttribute('value','2')
  await expect(page.locator('#sources')).toContainText('Oferty z Loopster po filtrach2')
  await expect(page.locator('#sources')).toContainText('szacowana liczba ofert przed weryfikacją25')
  await expect(page.locator('#checkStatus')).toContainText('Sprawdzono o')
  state.data.created=state.activity.started
  state.data.counts.loopster=3
  state.activity.stages[1].count=3
  await page.locator('#refresh').click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('value','3')
  expect(state.loads).toBe(1)
  state.activity.state='complete'
  state.activity.stages.forEach(s=>s.state='complete')
  state.activity.stages[2].state='warning'
  await page.locator('#refresh').click()
  await expect(page.locator('#runTitle')).toContainText('z uwagami')
  await expect(page.locator('#sources')).toContainText('Oferty z Loopster po filtrach3')
  expect(state.loads).toBe(2)
  await expect(page.locator('#search')).toHaveValue('Testowa')
  await expect(page.locator('#changed')).toBeChecked()
  await expect(page.locator('#sort')).toHaveValue('recent')
  await expect(page.locator('#title')).toHaveText('Rekrutacje')
  await expect(page.locator('#record')).toContainText('Fundacja Testowa')
})
test('mobile shows failed scan, preserves last status offline and closes with Escape',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  const state=await hosted(page)
  state.activity.state='failed'
  state.activity.stages[1].state='failed'
  await page.locator('.sources summary').press('Enter')
  await expect(page.locator('#runTitle')).toContainText('Skan przerwany')
  await expect(page.locator('#runNote')).toContainText('Poprzednie wyniki')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(await page.locator('.sourceSheet').evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  state.offline=true
  await page.locator('#refresh').click()
  await expect(page.locator('#checkStatus')).toContainText('Brak połączenia')
  await expect(page.locator('#stages')).toContainText('Błąd')
  await page.keyboard.press('Escape')
  await expect(page.locator('.sourceSheet')).toBeHidden()
  await expect(page.locator('.sources summary')).toBeFocused()
})
test('Zynt activities show the detection date and stay in monitoring',async({page})=>{
  const state=await hosted(page)
  state.data.rows.push({key:'new-zynt',org:'Instytut',signal:{kind:'context',id:'zynt:example',title:'Zynt · FENG',
    at:'2026-12-17',url:'https://example.org/article',evidence:'Wymaga potwierdzenia.'},
    lane:'monitor',changed:true,reasons:['no current actionable event'],contacts:[]})
  state.data.counts.zynt=1
  state.data.counts.zyntTimeline=100
  await page.reload()
  await page.locator('#lanes [data-lane=zynt]').click()
  await expect(page.locator('#total')).toHaveText('1')
  await expect(page.locator('#record')).toContainText('Data wykrycia')
  await expect(page.locator('#record')).toContainText('Zynt · FENG')
  await expect(page.locator('#record')).toContainText('Kontakt wstrzymany')
  await page.locator('.sources summary').click()
  await expect(page.locator('#sources')).toContainText('Zynt · sprawdzone wpisy organizacji100')
})
