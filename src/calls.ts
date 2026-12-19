import { createHash } from 'node:crypto'
import { load } from 'cheerio'
import Excel from 'exceljs'
import type { Call } from './types.ts'

const portal = new URL('https://funduszeeuropejskie.gov.pl/aktualne-nabory/')

function workbooks(html: string) {
  const $ = load(html)
  const files = new Map<string, string>()
  for (const a of $('a[href$=".xlsx" i]')) {
    const link = URL.parse($(a).attr('href')!, portal)
    if (!link || link.origin !== portal.origin || link.username || link.password || !link.pathname.startsWith('/wp-content/uploads/')) continue
    const name = [$(a).text(), link.pathname].join(' ').toLowerCase()
    const type = /ogólnopolsk|krajow/.test(name) ? 'national' : /regionaln/.test(name) ? 'regional' : ''
    if (type) files.set(type, link.href)
  }
  return files
}

export function callFiles(html: string): string[] {
  const files = workbooks(html)
  if (files.size !== 2) throw new Error('EU Funds portal: national or regional workbook missing')
  return [...files.values()]
}

function dateOf(cell: Excel.Cell): string | undefined {
  if (cell.value instanceof Date) return cell.value.toISOString().slice(0, 10)
  const value = cell.text.trim().replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, '$3-$2-$1')
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value) return value
}

const topics: Record<string, RegExp> = {
  rd: /b\s*\+\s*r|badawczo-rozwoj|badania i rozwój|ścieżka smart/i,
  eurogrants: /eurogrant/i,
  export: /eksport|internacjonalizac/i,
  innovation: /innowac|technologi[ei] strategiczn/i,
  digitization: /cyfrow|cyberbezpieczeń|digitalizac/i,
  energy: /energetyczn|energii|ciepłown/i,
  education: /edukac|kształcen|szkoleń|kompetenc|staże/i,
  startup: /startup|start-up|platformy startowe/i,
  environment: /ściek|obiegu zamkniętym|ochron[aęy] przyrod|gospodark. wodn/i,
  social: /integracji społecznej|usług społecznych|rewitalizac/i,
  manufacturing: /produkcyjn|wytwarzani|przemysłu obronnego/i,
  resilience: /gotowoś[cć]|odpornoś[cć]/i,
}

function audienceFor(group: string): string[] {
  if (/konsorcj/i.test(group)) return ['consortium']
  const result = []
  if (/mśp|mikro i małe/i.test(group)) result.push('sme')
  else if (/przedsiębiorcy|przedsiębiorstwa/i.test(group)) result.push('business')
  if (/organizacj. badawcz|instytucj. nauki/i.test(group)) result.push('research')
  if (/uczelni|szkoły wyższe/i.test(group)) result.push('university')
  return result
}

// The Ministry repeats new calls on a second tab. The URL identifies a call
// across workbook editions, including when a deadline is extended.
export async function parseCallWorkbook(bytes: ArrayBuffer, source: string, today: string): Promise<Call[]> {
  const book = new Excel.Workbook()
  await book.xlsx.load(bytes)
  const calls = new Map<string, Call>()
  let recognized = false
  for (const sheet of book.worksheets) {
    const headers = new Map<string, number>()
    sheet.getRow(1).eachCell((cell, n) => headers.set(cell.text.trim().toLowerCase(), n))
    const col = (name: string) => [...headers].find(([key]) => key.startsWith(name))?.[1]
    const titleCol = col('nazwa działania'), from = col('data rozpoczęcia'), until = col('data zakończenia')
    const link = col('link do naboru'), mode = col('tryb naboru'), group = col('grupa docelowa')
    const forCompanies = col('czy nabór jest dla przedsiębiorców')
    if (!titleCol || !from || !until || !link || !(forCompanies || (mode && group))) continue
    recognized = true
    sheet.eachRow((row, n) => {
      if (n === 1) return
      const text = (column?: number) => column ? row.getCell(column).text.replace(/\s+/g, ' ').trim() : ''
      // Source includes the misspelling "konkuencyjny" in the competitive tab.
      if (mode && !/^konkur?encyjny$/i.test(text(mode))) return
      const opens = dateOf(row.getCell(from)), deadline = dateOf(row.getCell(until))
      if (!opens || !deadline || opens > deadline || deadline < today) return
      const target = URL.parse(row.getCell(link).hyperlink || text(link))
      if (!target || target.protocol !== 'https:' || target.username || target.password || target.pathname === '/') return
      target.hash = ''
      const title = text(titleCol)
      const details = text(col(forCompanies ? 'uwagi' : 'obszar wsparcia'))
      if (!title || /kredyt|pożyczk|niekonkurencyjn|jedynym wnioskodawcą/i.test(title+' '+details)) return
      const entrepreneurs = /^tak$/i.test(text(forCompanies))
      const audience = audienceFor(forCompanies ? details : text(group))
        .filter(type => !forCompanies || entrepreneurs || type === 'research' || type === 'university')
      if (forCompanies && entrepreneurs && !audience.length) audience.push('business')
      if (!audience.length) return
      const regions = forCompanies ? [sheet.name.trim().toLowerCase().replace(/^warmia i mazury$/, 'warmińsko-mazurskie')]
        : /Polski Wschodniej/i.test(text(group)) ? ['polska wschodnia'] : undefined
      const criterion = forCompanies ? 'dla przedsiębiorców '+text(forCompanies)+' '+details : text(group)
      const url = target.href
      const id = 'fe-' + createHash('sha256').update(url).digest('hex').slice(0, 20)
      if (!calls.has(id)) calls.set(id, {
        id, title, url, opens, deadline, audience, regions,
        topics: Object.keys(topics).filter(key => topics[key].test(title+' '+details)),
        evidence: [source, sheet.name+'!'+n, opens+' – '+deadline, criterion.trim().slice(0, 240)].join(' | '),
      })
    })
  }
  if (!recognized) throw new Error('EU Funds portal: unexpected workbook layout at '+source)
  return [...calls.values()]
}

async function download(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error' })
  if (!response.ok) throw new Error('EU Funds portal HTTP '+response.status+' for '+url)
  return response
}

// Fixed Erasmus+ form for one round. The PDF supplies the Brussels deadline.
// Keep it separate from the monthly lists so a new round cannot inherit this date.
const form = 'https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf'
export function erasmusCall(text: string): Call {
  const match = text.replace(/\s+/g,' ').match(/Call 2027 - Round 1 Cooperation partnerships in higher education \(KA220-HED\) Form ID: (KA220-HED-[A-Z0-9]+) Deadline \(Brussels Time\): (\d{2} [A-Z][a-z]{2} 2027 \d\d:\d\d:\d\d)/)
  if (!match) throw new Error('Erasmus+ 2027: unrecognized form or missing deadline')
  const parsed = new Date(match[2]+' UTC')
  if (!Number.isFinite(parsed.valueOf()) || !parsed.toUTCString().includes(match[2])) throw new Error('Erasmus+ 2027: invalid date')
  return {
    id:'erasmus-ka220-hed-2027-1',
    title:'Erasmus+ KA220-HED – Partnerstwa współpracy w szkolnictwie wyższym',
    url:form, deadline:parsed.toISOString().slice(0,10),
    topics:['higher-education','education'], audience:['university'],
    evidence:'PDF p. 1 | '+match[1]+' | '+match[2]+' (Brussels time)',
  }
}

async function scrapeErasmus(today: string): Promise<Call[]> {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const response = await download(form)
  const task = getDocument({ data: new Uint8Array(await response.arrayBuffer()), verbosity: 0 })
  try {
    const page = await (await task.promise).getPage(1)
    const { items } = await page.getTextContent()
    const call = erasmusCall(items.map(item => 'str' in item ? item.str : '').join(' '))
    return call.deadline >= today ? [call] : []
  } finally {
    await task.destroy()
  }
}

export async function scrapeCalls(onFailure?: (name: string, error: unknown) => void): Promise<Call[]> {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date())
  // Share the index request but keep both workbook downloads independent.
  const index = download(portal.href).then(response => response.text()).then(workbooks)
  const feeds = ['national', 'regional'].map(async name => {
    try {
      const file = (await index).get(name)
      if (!file) throw new Error('EU Funds portal: '+name+' workbook missing')
      const response = await download(file)
      return await parseCallWorkbook(await response.arrayBuffer(), file, today)
    } catch (error) {
      if (!onFailure) throw error
      onFailure(name, error)
      return []
    }
  })
  if (today <= '2027-12-31') {
    feeds.push(scrapeErasmus(today).catch(error => {
      if (onFailure) onFailure('erasmus', error)
      else console.warn('Erasmus+ round unavailable. Continuing with Polish calls.', String(error))
      return []
    }))
  }
  const batches = await Promise.all(feeds)
  return [...new Map(batches.flat().map(call => [call.id, call])).values()]
    .sort((a,b) => a.deadline.localeCompare(b.deadline))
}
