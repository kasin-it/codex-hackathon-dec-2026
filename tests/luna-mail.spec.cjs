const {test,expect}=require('playwright/test')
const {execFileSync}=require('node:child_process')

test('draft filters separate Luna from templates and keep research out of copied email',async({page})=>{
  const html=execFileSync(process.execPath,['--input-type=module','-e',`
    import {readQueue} from './src/service.ts'
    import {dashboardData,renderDashboard} from './src/dashboard/render.ts'
    const data=dashboardData(await readQueue(true),false)
    const [first,second]=data.rows
    data.rows=[first,second]
    first.mail={subject:'Temat Luna',text:'Treść dla klienta'}
    first.reasons=['no documented email permission for this purpose']
    first.preparation={
      model:'openai/gpt-6-luna',brief:'<b>Wewnętrzne pytanie</b>',preparedAt:'2026-12-01T10:12:00Z',
      sources:[
        {kind:'news',title:'Aktualność',source:'Biuro',url:'https://example.org/news',date:'2026-11-30'},
        {kind:'video',title:'Nieprawidłowy link',source:'Film',url:'javascript:alert(1)'},
        {kind:'video',title:'Błędny adres',source:'Film',url:'https://someone@example.org/private'}
      ]
    }
    second.mail={subject:'Temat szablonu',text:'Druga treść'}
    process.stdout.write(renderDashboard(data))
  `],{env:{},encoding:'utf8',maxBuffer:4*1024*1024})
  await page.context().setOffline(true)
  await page.route('https://dashboard.test/',route=>route.fulfill({contentType:'text/html',body:html}))
  await page.setViewportSize({width:360,height:720})
  await page.goto('https://dashboard.test/#/szkice')
  const filter=page.locator('#mailOrigin'),preview=page.locator('#mailPreview')
  await expect(page.locator('#mailList a')).toHaveCount(2)
  await filter.selectOption('luna')
  await expect(page.locator('#mailList a')).toHaveCount(1)
  await expect(preview).toContainText('GPT-6 Luna')
  await expect(preview).toContainText('Brakuje udokumentowanej zgody')
  await expect(preview.locator('aside')).toContainText('<b>Wewnętrzne pytanie</b>')
  await expect(preview.locator('aside b')).toHaveCount(0)
  await expect(preview.locator('time')).toContainText('11:12')
  await expect(preview.locator('aside a')).toHaveCount(1)
  await expect(preview.locator('aside a')).toHaveAttribute('href','https://example.org/news')
  await expect(preview.locator('aside a')).toHaveAttribute('rel','noopener noreferrer')
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>window.copied=s}}))
  await preview.getByRole('button',{name:'Kopiuj szkic'}).click()
  expect(await page.evaluate(()=>window.copied)).toBe('Temat Luna\n\nTreść dla klienta')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await page.locator('#mailScope').selectOption('accepted')
  await expect(page.locator('#mailList a')).toHaveCount(0)
  await page.locator('#mailScope').selectOption('pending')
  await filter.selectOption('template')
  await expect(preview).toContainText('Szablon')
  await expect(preview.locator('aside')).toHaveCount(0)
  await page.locator('#mailSearch').fill('Temat Luna')
  await expect(page.locator('#mailList a')).toHaveCount(0)
  await filter.selectOption('all')
  await expect(preview).toContainText('GPT-6 Luna')
})
