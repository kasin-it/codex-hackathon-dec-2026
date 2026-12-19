const {test,expect}=require('playwright/test')
const {execFileSync}=require('node:child_process')

test('scan blockers and brief show the same steps and respect exclusions on mobile',async({page})=>{
  const html=execFileSync(process.execPath,['--input-type=module','-e',`
    import {buildQueue,inputSchema,warsawDay} from './src/pipeline.ts'
    import {dashboardData,renderDashboard} from './src/dashboard/render.ts'
    const day=warsawDay()
    const data=inputSchema.parse({
      signals:['Alfa','Beta'].map(org=>({id:org,org,kind:'selected',title:'Projekt',url:'https://example.org',evidence:'Wybór'})),
      clients:[{org:'Beta',id:'beta',permission:'opted-out'}]
    })
    const rows=buildQueue(data,[],day)
    const view=dashboardData({mode:'demo',day,created:new Date().toISOString(),failed:[],counts:{},data,rows},false)
    process.stdout.write(renderDashboard(view))
  `],{env:{},encoding:'utf8',maxBuffer:4*1024*1024})
  await page.context().setOffline(true)
  await page.route('https://dashboard.test/',route=>route.fulfill({contentType:'text/html',body:html}))
  await page.setViewportSize({width:360,height:720})
  await page.goto('https://dashboard.test/')
  await expect(page.locator('#blockerTotals')).toContainText('Wstrzymane sygnały · 2 z 2')
  await expect(page.locator('#blockerGroups span')).toHaveText(['Kontakt · 1','Zgoda · 1','Weryfikacja · 1','Inne warunki · 1'])
  await page.locator('#blockers summary').click()
  const steps=page.locator('#blockerSteps')
  await expect(steps).toBeVisible()
  await expect(steps).toContainText('Sprawdź w rejestrze')
  await expect(steps).toContainText('Niepewna data · 1')
  await expect(steps).toContainText('Pozostaw ją na liście wykluczeń')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  for(const name of ['Alfa','Beta']){
    await page.locator('#pages [data-page=sygnaly]').click()
    await page.locator('#results tr').filter({hasText:name}).locator('.lk').click()
    const brief=page.locator('#record')
    if(name==='Alfa'){
      await expect(brief).toContainText('Sprawdź w rejestrze')
      await expect(brief).toContainText('Brakuje udokumentowanej zgody')
    }else{
      await expect(brief).toContainText('Pozostaw ją na liście wykluczeń')
      await expect(brief).not.toContainText('Brakuje udokumentowanej zgody')
    }
  }
})
