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
