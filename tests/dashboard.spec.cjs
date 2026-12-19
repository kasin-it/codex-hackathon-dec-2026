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
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.locator('#signal-source').selectOption('pilot')
  await expect(page.locator('#total')).toHaveText('1')
  await page.locator('#results .lk').click()
  await expect(page.locator('#record')).toContainText('Pilotaż')
  await expect(page.locator('#record a[href*="erasmus-plus.ec.europa.eu"]').first()).toBeVisible()
  await page.locator('#pages [data-page=flow]').click()
  await page.locator('#flow [data-filter=niedostal]').press('Enter')
  await expect(page.locator('#results')).toContainText('SWPS')
  await page.locator('#search').fill('does not exist')
  await expect(page.locator('#sig-empty')).toBeVisible()
  await page.locator('#reset').click()
  await page.locator('#search').fill('civitas')
  await expect(page.locator('#results .lk')).toHaveCount(1)
})
async function confirmReview(page){
  await page.locator('#reviewActor').fill('Ada')
  await expect(page.locator('#reviewSave')).toBeDisabled()
  await page.locator('#reviewReason').fill('Weryfikacja <b>terminu</b>')
  await page.locator('#reviewSave').click()
}
test('mobile review and undo persist offline and keep the original evidence',async({page})=>{
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.setViewportSize({width:375,height:760})
  await page.locator('#search').fill('civitas')
  await page.locator('#results [data-decision=accepted]').click()
  await confirmReview(page)
  await expect(page.locator('#record')).toContainText('KA220-HED')
  await page.locator('#pages [data-page=crm]').click()
  await expect(page.locator('#leadHistory')).toContainText('Akceptacja sygnału')
  await page.reload()
  await page.locator('#pages [data-page=leady]').click()
  await expect(page.locator('#leadList')).toContainText('Civitas')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.locator('#leadReturn').click()
  await page.locator('#reviewLog summary').click()
  await expect(page.locator('#reviewEvents')).toContainText('Ada · Weryfikacja <b>terminu</b>')
  await expect(page.locator('#reviewEvents b')).toHaveCount(0)
  await confirmReview(page)
  await expect(page.locator('#results')).toContainText('Civitas')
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
  const state={data,activity,offline:false,loads:0,events:[],reviews:[],writes:0,followups:[],followWrites:[]}
  await page.route('https://dashboard.test/**',route=>{
    if(route.request().url().endsWith('/sales')){
      if(route.request().method()==='POST'){
        const {key,stage,reason}=route.request().postDataJSON()
        const {orgKey,scenario,score}=data.rows.find(r=>r.key===key)
        const event={orgKey,key,stage,reason,at:new Date().toISOString(),score:score.points,scenario}
        state.events.push(event)
        return route.fulfill({json:{event}})
      }
      return route.fulfill({json:{events:state.events}})
    }
    if(route.request().url().endsWith('/followups')){
      if(route.request().method()==='POST'){
        const body=route.request().postDataJSON()
        state.followWrites.push(body)
        const {key,revision,due,note}=body
        if(!data.rows.some(row=>row.key===key&&row.revision===revision))return route.fulfill({status:409})
        const followup=due===null?null:{key,due,note,updatedAt:created}
        state.followups=state.followups.filter(r=>r.key!==key)
        if(followup)state.followups.push(followup)
        return route.fulfill({json:{followup}})
      }
      return route.fulfill({json:{followups:state.followups}})
    }
    if(route.request().url().endsWith('/reviews')){
      if(route.request().method()==='POST'){
        state.writes++
        if(state.conflict)return route.fulfill({status:409})
        const review={...route.request().postDataJSON(),updatedAt:created}
        state.reviews=[...state.reviews.filter(r=>r.key!==review.key),review]
        return route.fulfill({json:{review}})
      }
      return route.fulfill({json:{reviews:state.reviews}})
    }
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
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.locator('#lanes [data-lane=pm]').click()
  await page.locator('#search').fill('Testowa')
  await page.locator('#changed').check()
  await page.locator('#sort').selectOption('recent')
  await expect(page.locator('#results')).toContainText('Loopster')
  await page.locator('#results .lk').click()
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
  await expect(page.locator('#record')).toContainText('Fundacja Testowa')
  await page.goBack()
  await expect(page.locator('#search')).toHaveValue('Testowa')
  await expect(page.locator('#changed')).toBeChecked()
  await expect(page.locator('#sort')).toHaveValue('recent')
  await expect(page.locator('#lanes [data-lane=pm]')).toHaveAttribute('aria-pressed','true')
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
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.locator('#signal-source').selectOption('zynt')
  await page.locator('#results .lk').click()
  await expect(page.locator('#total')).toHaveText('1')
  await expect(page.locator('#record')).toContainText('Data wykrycia')
  await expect(page.locator('#record')).toContainText('Zynt · FENG')
  await expect(page.locator('#record')).toContainText('Kontakt wstrzymany')
  await page.locator('.sources summary').click()
  await expect(page.locator('#sources')).toContainText('Zynt · sprawdzone wpisy organizacji100')
})

test('server review applies to one revision and a conflict never removes the new signal',async({page})=>{
  const state=await hosted(page)
  const target=state.data.rows.find(r=>r.org.includes('SWPS'))
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.locator('#search').fill('swps')
  await page.locator('#results [data-decision=rejected]').first().click()
  await confirmReview(page)
  await page.locator('#lanes [data-lane=rejected]').click()
  await expect(page.locator('#results')).toContainText(target.org)
  await page.locator('#results [data-decision=pending]').click()
  await confirmReview(page)
  await page.locator('#lanes [data-lane=all]').click()
  await page.locator('#results [data-decision=accepted]').first().click()
  await confirmReview(page)
  await expect(page.locator('#leadList')).toContainText(target.org)
  expect(state.writes).toBe(3)
  expect(state.reviews[0]).toMatchObject({actor:'Ada',reason:'Weryfikacja <b>terminu</b>',draftVersion:target.draftVersion})
  target.revision='ab'.repeat(10)
  state.conflict=true
  await page.reload()
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.locator('#search').fill('swps')
  await page.locator('#results [data-decision=accepted]').first().click()
  await confirmReview(page)
  await expect(page.locator('#reviewMessage')).toContainText('Sygnał się zmienił')
  await expect(page.locator('#qualified')).toContainText('Zaakceptowane sygnały · 0')
  await expect(page.locator('#results')).toContainText(target.org)
})
test('all provider cards stay visible without metrics and warn about unavailable integrations',async({page})=>{
  await hosted(page)
  await page.locator('#pages [data-page=narzedzia]').click()
  await expect(page.locator('[data-vendor]')).toHaveCount(20)
  await expect(page.locator('[data-vendor] .wf-logos img:first-child')).toHaveCount(20)
  await expect.poll(()=>page.locator('.wf-logos img').evaluateAll(images=>
    images.every(img=>img.src.startsWith('data:image/') && img.naturalWidth>0))).toBe(true)
  for(const name of ['loopster','bettercontact','zynt','inbound','resend','schedule','media','storage'])
    await expect(page.locator('[data-vendor='+name+']')).toBeVisible()
  await page.locator('[data-vendor=loopster] summary').click()
  await expect(page.locator('[data-vendor=loopster]')).toContainText('25')
  await page.locator('.wf-unconnected summary').click()
  await expect(page.locator('.wf-unconnected')).toContainText('HeyReach')
})

test('graph opens addressable pages and back restores the filtered queue',async({page})=>{
  await hosted(page)
  await expect(page.locator('main>section:visible')).toHaveCount(1)
  await expect(page.locator('#flow')).toBeVisible()
  await page.locator('#flow [data-filter=niedostal]').click()
  await expect(page).toHaveURL(/dashboard\/sygnaly\?filtr=niedostal$/)
  await expect(page.locator('#flow')).toBeHidden()
  await page.reload()
  await expect(page.locator('#lanes [data-lane=niedostal]')).toHaveAttribute('aria-pressed','true')
  await page.locator('#search').fill('swps')
  await page.locator('#results .lk').first().click()
  await expect(page).toHaveURL(/dashboard\/leady\?klucz=[a-f0-9]{20}$/)
  await expect(page.locator('#brief')).toContainText('SWPS')
  await page.locator('#record [data-page=crm]').click()
  await expect(page.locator('#crmrec')).toContainText('SWPS')
  await page.goBack()
  await page.goBack()
  await expect(page.locator('#search')).toHaveValue('swps')
  await page.locator('#pages [data-page=instrukcja]').click()
  await expect(page.locator('.guide-grid li')).toHaveCount(5)
  await page.locator('.guide-start').click()
  await expect(page.locator('#results')).toContainText('SWPS')
})

test('draft page is read-only and updates selected message by polling',async({page})=>{
  await page.clock.install()
  const state=await hosted(page)
  const target=state.data.rows.find(r=>r.org.includes('SWPS'))
  target.mail={subject:'Kolejny nabór',text:'<b>Przykład</b>'}
  await page.goto('https://dashboard.test/dashboard/szkice?klucz='+target.key)
  await expect(page.locator('#mailPreview')).toContainText('<b>Przykład</b>')
  await expect(page.locator('#mailPreview b, a[href^="mailto:"]')).toHaveCount(0)
  await expect(page.locator('#mailPreview button')).toHaveText(['Kopiuj szkic'])
  target.mail.text='Nowsza wersja'
  state.data.created=state.activity.started
  state.activity.state='complete'
  await page.clock.fastForward(5100)
  await expect(page.locator('#mailPreview')).toContainText('Nowsza wersja')
  await expect(page.locator('#lastCheck')).toContainText('Sprawdzono')
  await page.locator('#mailPreview [data-page=leady]').click()
  await expect(page.locator('#brief')).toContainText(target.org)
  await page.locator('#record [data-page=szkice]').click()
  await expect(page.locator('#mailPreview')).toContainText('Nowsza wersja')
  await expect(page.locator('#mailList a')).toHaveCount(1)
  expect(state.writes).toBe(0)
})

test('score ranks the queue and accepted briefs, with reasons and the existing contact hold',async({page})=>{
  const {data,reviews}=await hosted(page)
  const high=data.rows.find(r=>r.org.includes('SWPS'))
  const low=data.rows.find(r=>r.org.includes('Civitas'))
  high.score={points:88,reasons:['Kolejny nabór w tym samym obszarze']}
  low.score={points:31,reasons:['Profil pilotażowy']}
  data.rows=[low,high]
  await page.goto('https://dashboard.test/dashboard/sygnaly')
  await page.locator('#sort').selectOption('score')
  const rows=page.locator('#results tr')
  await expect(rows.first()).toHaveAttribute('data-key',high.key)
  await expect(rows.first().locator('.score-points')).toContainText(/88\s*\/\s*100/)
  await rows.first().locator('.lk').click()
  await expect(page.locator('#record')).toContainText(high.score.reasons[0])
  await expect(page.locator('#record')).toContainText('Kontakt wstrzymany')

  for(const {key,revision} of data.rows)reviews.push({key,revision,decision:'accepted',updatedAt:data.created})
  await page.reload()
  const choices=page.locator('#leadList .wf-choice')
  await expect(choices).toHaveCount(2)
  await page.locator('#leadSort').selectOption('score')
  await expect(choices.first()).toHaveAttribute('data-key',high.key)
  await expect(choices.last()).toHaveAttribute('data-key',low.key)
})

test('follow-ups use Warsaw dates, escape notes and support rescheduling and completion without email',async({page})=>{
  const posts=[]
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
  const state=await hosted(page)
  const {day,created,rows}=state.data
  const {key,revision}=rows.find(r=>r.org.includes('SWPS'))
  const previous=rows.find(r=>r.org.includes('Civitas'))
  const offset=n=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
  state.followups.push({key:previous.key,due:offset(-1),note:'Sprawdź poprzedni termin',updatedAt:created})
  await page.goto('https://dashboard.test/dashboard/sygnaly')
  await page.locator('#results tr[data-key="'+key+'"] .lk').click()
  await page.locator('#planFollowup').click()
  const note='<b>Sprawdź termin</b>'
  await page.locator('#followDate').fill(day)
  await page.locator('#followNote').fill(note)
  await page.locator('#followSave').click()
  await expect(page.locator('#followSave')).toBeHidden()
  expect(state.followWrites).toEqual([{key,revision,due:day,note}])
  await page.locator('#pages [data-page=przypomnienia]').click()
  const task='[data-task-key="'+key+'"]'
  const today=page.locator('#todayTasks '+task)
  await expect(page.locator('#overdue')).toContainText(previous.org)
  await expect(today).toContainText(note)
  await expect(today.getByText('Sprawdź termin',{exact:true})).toHaveCount(0)
  await expect(page.locator('#waterflow-data')).not.toContainText('Sprawdź termin')
  await today.locator('[data-edit]').click()
  await expect(page.locator('#followNote')).toHaveValue(note)
  await page.locator('#followDate').fill(offset(1))
  await page.locator('#followNote').fill('Sprawdź regulamin')
  await page.locator('#followSave').click()
  const planned=page.locator('#planned '+task)
  await expect(planned).toContainText('Sprawdź regulamin')
  await expect(today).toHaveCount(0)
  await page.reload()
  await planned.locator('[data-done]').click()
  await expect(planned).toHaveCount(0)
  expect(state.followWrites.at(-1)).toEqual({key,revision,due:null,note:''})
  expect(posts).toEqual(Array(3).fill('https://dashboard.test/dashboard/followups'))
})

test('the graph keeps scan diagnostics inside the scan menu',async({page})=>{
  const {data}=await hosted(page)
  data.failed=['contacts.uwb.edu.pl']
  await page.reload()
  await expect(page.locator('.profile-bar')).toContainText('Profil idealnego klienta')
  await expect(page.locator('#banner')).toBeHidden()
  await expect(page.locator('#flow')).not.toContainText('uwb.edu.pl')
  await page.locator('.sources summary').click()
  await expect(page.locator('#banner')).toBeVisible()
  await expect(page.locator('#banner')).toContainText('uwb.edu.pl')
  await page.locator('.sources summary').click()
  await page.locator('#pages [data-page=narzedzia]').click()
  const contacts=page.locator('[data-vendor=contacts]')
  await expect(contacts.locator('.wf-status')).toHaveText('Niepełne dane')
  await expect(contacts).not.toContainText('uwb.edu.pl')
  await expect(contacts.getByText('Brak odczytu')).toBeHidden()
  await contacts.locator('summary').click()
  await expect(contacts.getByText('Brak odczytu')).toBeVisible()
})

test('sales stages persist and a lost opportunity can be reopened without duplicate leads',async({page})=>{
  const state=await hosted(page)
  const target=state.data.rows.find(r=>r.org.includes('SWPS'))
  const nav=page.locator('#pages [data-page=analityka]')
  await nav.click()
  await expect(page.locator('#salesNext')).toContainText('Zacznij od akceptacji')
  await expect(page.locator('#sourceStats')).toContainText('Odmowa dotacji')
  await page.locator('#salesNext a').click()
  await page.locator('#search').fill('SWPS')
  await page.locator('#results [data-decision=accepted]').first().click()
  await confirmReview(page)
  const save=page.getByRole('button',{name:'Zapisz etap'})
  const stage=page.locator('#salesStage')
  for(const name of ['contact','reply','lost']){
    await stage.selectOption(name)
    if(name==='lost'){
      await expect(save).toBeDisabled()
      await page.locator('#lossReason').selectOption('timing')
    }
    await save.click()
    await expect.poll(()=>state.events.at(-1)?.stage).toBe(name)
    await expect(save).toBeDisabled()
  }
  await expect(page.locator('#record')).toContainText('Kontakt wstrzymany')
  await page.locator('#record [data-page=crm]').click()
  await expect(page.locator('#leadHistory')).toContainText('Utracona szansa · Zły moment')
  await nav.click()
  await page.reload()
  const step=name=>page.locator('#salesFunnel [data-step='+name+']')
  await expect(step('accepted').locator('strong')).toHaveText('1')
  await expect(step('reply')).toContainText('100%')
  await expect(step('pilot')).toContainText('—')
  await page.locator('#lossChart [data-step=timing]').click()
  await page.locator('#lossChart a').click()
  await expect(page.locator('#brief')).toHaveText(target.org)
  await stage.selectOption('won')
  await save.click()
  await expect.poll(()=>state.events.length).toBe(4)
  await nav.click()
  await expect(page.locator('#lossChart')).toContainText('Brak utraconych')
  await expect(step('won').locator('strong')).toHaveText('1')
  await expect(step('demo').locator('strong')).toHaveText('0')
  await expect(page.locator('#salesNext')).toContainText('100%')
  expect(state.writes).toBe(1)
})

test('analytics groups by organization, preserves historical attribution and handles narrow screens',async({page})=>{
  const state=await hosted(page)
  const [a,b]=state.data.rows
  const another={...a,key:'another-key',score:{points:98}}
  state.data.rows=[a,b,another]
  for(const {key,revision} of state.data.rows)
    state.reviews.push({key,revision,decision:'accepted',updatedAt:state.data.created})
  const event={orgKey:a.orgKey,key:a.key,score:82,scenario:'zynt',at:state.data.created,reason:null}
  state.events.push({...event,stage:'contact'},{...event,stage:'contact'},{...event,stage:'reply'},
    {...event,stage:'won',key:'old',orgKey:'archived',scenario:'podcast',score:40})
  await page.goto('https://dashboard.test/dashboard/analityka')
  await expect(page.locator('#salesFunnel [data-step=accepted] strong')).toHaveText('3')
  await expect(page.locator('#salesFunnel [data-step=contact] strong')).toHaveText('1')
  await expect(page.locator('#salesFunnel [data-step=contact]')).toContainText('33,3%')
  await expect(page.locator('#sourceStats tr').filter({hasText:'Zynt'}).locator('td')).toHaveText(['1','1','1','0','0','0%'])
  await expect(page.locator('#sourceStats tr').filter({hasText:'Podcast'}).locator('td')).toHaveText(['0','1','0','0','1','100%'])
  await expect(page.locator('#scoreStats tr').filter({hasText:'80–100'}).locator('td')).toHaveText(['1','1','1','0','0','0%'])
  await page.setViewportSize({width:340,height:780})
  await page.locator('#salesFunnel [data-step=accepted]').click()
  await expect(page.locator('#salesFunnel')).toContainText('Poza skanem')
  for(const selector of ['html','#sourceStats','#scoreStats','#salesFunnel'])
    expect(await page.locator(selector).evaluate(node=>node.scrollWidth-node.clientWidth)).toBeLessThanOrEqual(1)
})

test('a failed sales read never masquerades as zero conversions',async({page})=>{
  await hosted(page)
  await page.route('https://dashboard.test/dashboard/sales',route=>route.fulfill({status:503}))
  await page.goto('https://dashboard.test/dashboard/analityka')
  await expect(page.locator('#salesNotice')).toContainText('Nie udało się')
  await expect(page.locator('#salesFunnel')).toBeHidden()
})

test('archive an accepted lead from the brief and restore it from the archive on mobile',async({page})=>{
  await page.setViewportSize({width:375,height:760})
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.locator('#search').fill('civitas')
  await page.locator('#results [data-decision=accepted]').click()
  await confirmReview(page)
  await page.getByRole('button',{name:'Archiwizuj sygnał'}).click()
  await page.getByRole('button',{name:'Anuluj'}).click()
  await expect(page.locator('#leadList')).toContainText('Civitas')
  await page.getByRole('button',{name:'Archiwizuj sygnał'}).click()
  await confirmReview(page)
  await expect(page.locator('#results')).not.toContainText('Civitas')
  await page.reload()
  await page.locator('#pages [data-page=leady]').click()
  await expect(page.locator('#leadCount')).toHaveText('(0)')
  await page.locator('#pages [data-page=sygnaly]').click()
  await page.getByRole('button',{name:'Archiwum · 1'}).click()
  await page.locator('#results .lk').click()
  await expect(page.locator('#record')).toContainText('Sygnał w archiwum')
  await expect(page.locator('#leadAccept, #planFollowup, #record [data-page=szkice]')).toHaveCount(0)
  await page.getByRole('button',{name:'Przywróć sygnał'}).click()
  await page.locator('#reviewLog summary').click()
  await expect(page.locator('#reviewEvents')).toContainText('Archiwizacja sygnału')
  await confirmReview(page)
  await expect(page.locator('#results')).toContainText('Civitas')
  await expect(page.getByRole('button',{name:'Archiwum · 0'})).toBeVisible()
})
