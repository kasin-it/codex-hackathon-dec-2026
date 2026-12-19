const { test, expect } = require('playwright/test')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

const url = pathToFileURL(resolve(__dirname, '../docs/Waterflow-pipelines.html')).href
const lane = (page, id) => page.locator('button[data-flow="' + id + '"]')

test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true)
})

test('all four grant paths have evidence, a hold condition and a Polish email', async ({ page }) => {
  await page.goto(url)
  const flows = [
    ['signed', 'INTERMAG', '6370112065', 'parp.gov.pl', 'SMART'],
    ['declined', 'SWPS', '137', 'erasmusplus.org.pl', 'KA220-HED'],
    ['planning', 'Powiat Tarnowski', 'FEMP.15.02-IP.01-086/26', 'powiattarnowski.pl', 'partnerów'],
    ['calls', 'existing client', '31 March 2027', 'funduszeeuropejskie.gov.pl', 'Eurogranty']
  ]
  await expect(page.locator('.note')).toContainText('approve the exact draft')
  await expect(page.locator('.lane')).toHaveCount(flows.length)
  for (const [id, name, evidence, domain, topic] of flows) {
    if (id !== 'signed') await lane(page, id).click()
    await expect(lane(page, id)).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('article:visible')).toHaveCount(1)
    const panel = page.locator('#' + id)
    await expect(panel.locator('h2')).toContainText(name)
    await expect(panel.locator('ol')).toContainText(evidence)
    await expect(panel.locator('a[href*="' + domain + '"]').first()).toBeVisible()
    await expect(panel.locator('.hold')).toBeVisible()
    await expect(panel.locator('[lang=pl]')).toContainText(topic)
  }
  await expect(page.locator('form, a[href^="mailto:"]')).toHaveCount(0)
})

test('keyboard and direct links work without a network connection', async ({ page }) => {
  await page.goto(url + '#planning')
  await expect(page.locator('#planning')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(lane(page, 'planning')).toBeFocused()
  await expect(page.locator('article:visible')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.locator('#planning')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.locator('#planning')).toBeHidden()
})

test('the mobile overview and each example fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 780 })
  await page.goto(url)
  for (const id of ['calls', 'declined', 'planning', 'signed']) {
    await lane(page, id).click()
    await expect(page.locator('#' + id + ' aside')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(340)
  }
})

test('the run guide separates the demo, live lane filters and isolated combined import', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 780 })
  await page.goto(url)
  const guide = page.locator('#run')
  await guide.locator('summary').click()
  await expect(guide.locator('pre').first()).toContainText('npm run gtm -- demo')
  await expect(guide).toContainText('.waterflow/demo.json')
  await expect(guide).toContainText('.waterflow/current.json')
  await expect(guide.locator('dd code')).toHaveText(
    ['award', 'retry', 'intent', 'alert'].map(lane => 'npm run gtm -- list ' + lane)
  )
  await expect(guide).toContainText('fixtures/client.example.json')
  await expect(guide).toContainText('npm run gtm -- import')
  await expect(guide).toContainText('manual cross-check')
  await expect(guide).toContainText('WATERFLOW_DEMO=1 node src/service/demo.ts')
  await expect(guide).not.toContainText('npm run gtm -- send')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(340)
})
