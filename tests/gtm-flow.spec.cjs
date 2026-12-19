// From the project root (no server needed)
// npm install --no-save --package-lock=false playwright@1.62.1
// npx playwright install chromium
// npx playwright test tests/gtm-flow.spec.cjs
const { test, expect } = require('playwright/test')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')

const diagram = pathToFileURL(resolve(__dirname, '../docs/Waterflow-GTM.html')).href
const route = (page, name) => page.locator(`button[data-route="${name}"]`)
const node = (page, key) => page.locator(`#map [data-key="${key}"]`)

test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true)
  await page.goto(diagram)
  await expect(route(page, 'all')).toHaveAttribute('aria-pressed', 'true')
})

test('select a grant decision, inspect sources and return by keyboard', async ({ page }) => {
  const results = node(page, 'results')
  await results.click()
  await expect(results).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#info h2')).toHaveText(await results.getAttribute('aria-label'))
  await expect(page.locator('#info a[href*="parp.gov.pl"]').first()).toBeVisible()

  const audio = node(page, 'audio')
  await audio.press('Enter')
  await expect(results).toHaveAttribute('aria-pressed', 'false')
  await expect(audio).toHaveAttribute('aria-pressed', 'true')
  await audio.press('Space')
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  await route(page, 'pod').click()
  await expect(audio).toHaveClass(/\bactive\b/)
  await expect(page.locator('#info')).toContainText('05:50')
  await page.keyboard.press('Escape')
  await expect(route(page, 'all')).toHaveAttribute('aria-pressed', 'true')
  await expect(audio).not.toHaveClass(/\bactive\b/)
})

test('trace an unsuccessful application to a new call and inspect the draft', async ({ page }) => {
  await route(page, 'retry').click()
  await expect(node(page, 'matchGrant')).toHaveClass(/\bactive\b/)
  await expect(page.locator('#info')).toContainText('SWPS')
  await page.locator('#info summary').click()
  await expect(page.locator('#info [lang="pl"]')).toContainText('KA220-HED')
  await route(page, 'win').click()
  await expect(page.locator('#info')).toContainText('INTERMAG')
  await expect(page.locator('#info')).not.toContainText('SWPS')
})

test('the stack replaces the diagram labels and overview restores them', async ({ page }) => {
  const map = page.locator('#map')
  const overview = await map.textContent()
  await route(page, 'tech').click()
  await expect(route(page, 'tech')).toHaveAttribute('aria-pressed', 'true')
  await expect(map).toContainText(/vercel|gateway|playwright/i)
  await expect(map).not.toHaveText(overview)
  await route(page, 'all').click()
  await expect(map).toHaveText(overview)
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })

  test('tap the hiring example and inspect its source without horizontal scrolling', async ({ page }) => {
    await route(page, 'hiring').tap()
    await expect(route(page, 'hiring')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#info')).toContainText(/hiring|job|vacancy|recruit|project manager/i)
    await expect(page.locator('#info a[href^="https://"]').first()).toBeVisible()
    await expect(page.locator('#map .node.active').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await node(page, 'hub').tap()
    await expect(node(page, 'hub')).toHaveAttribute('aria-pressed', 'true')
  })
})

test('workflow view omits source names and technologies, including in the detail panel', async ({ page }) => {
  await route(page, 'clean').click()
  await expect(page.locator('#info')).toContainText('Run it in chat')
  const tiles = page.locator('#map .node')
  await expect(tiles).toHaveCount(15)
  for (const tile of await tiles.all()) {
    await tile.click()
    await expect(page.locator('#info h2')).toHaveText(await tile.getAttribute('aria-label'))
    await expect(page.locator('#info a')).toHaveCount(0)
    expect(await page.locator('#map, #info').evaluateAll(nodes => nodes.map(n => n.textContent).join(' '))).not.toMatch(/PARP|NCBR|REGON|PCSS|Vercel|Playwright|BYOK|undefined/)
  }
})

test('inspect the agent runtime, Gateway policy and test layer without leaving the tech view', async ({ page }) => {
  await route(page, 'tech').click()
  for (const [id, text] of [['hub', 'Vercel Eve'], ['find', 'No Fallback to Vercel Keys'], ['review', 'Playwright']]) {
    await node(page, id).click()
    await expect(route(page, 'tech')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#info')).toContainText(text)
  }
  await route(page, 'hiring').click()
  await expect(node(page, 'jobs')).toHaveClass(/\bactive\b/)
  await expect(page.locator('#info')).toContainText('Bart')
})

test('each lead links a named source to one offer, evidence and a Polish draft', async ({ page }) => {
  const cases = [
    ['results', 'PARP grant results', 'INTERMAG', 'Plan the first report', 'parp.gov.pl'],
    ['matchGrant', 'Erasmus+ results', 'SWPS', 'Compare the next call', 'erasmusplus.org.pl'],
    ['jobs', 'Pracuj.pl', 'Bart', 'Offer an audit checklist', 'pracuj.pl'],
    ['audio', 'PCSS Talks', 'PCSS', 'Ask who collects files', 'pcss.pl'],
    ['directory', 'Innology services', 'Innology', 'Pilot one client report', 'innology.pro']
  ]
  for (const [id, source, who, offer, domain] of cases) {
    const row = node(page, id)
    for (const fact of [source, who, offer]) await expect(row).toContainText(fact)
    await row.click()
    await expect(page.locator('#info h2')).toContainText(who)
    await expect(page.locator('#info a[href*="' + domain + '"]').first()).toBeVisible()
    await page.locator('#info summary').click()
    await expect(page.locator('#info [lang="pl"]')).toContainText('Dzień dobry')
  }
})

test('the first view separates contact verification from sending permission', async ({ page }) => {
  await expect(node(page, 'registry')).toContainText('KRS and REGON')
  await expect(node(page, 'find')).toContainText('Verify work email or phone')
  await expect(node(page, 'hub')).toContainText('Confirm permission')
  await expect(node(page, 'mail')).toContainText('20-minute call')
  await expect(node(page, 'review')).toContainText('Do not email or call')
  await node(page, 'review').click()
  await expect(page.locator('#info')).toContainText('Respect opt-outs')
})
