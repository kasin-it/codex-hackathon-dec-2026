import { Readable } from 'node:stream'
import { load } from 'cheerio'
import type { Signal } from './types.ts'

const education = ['higher-education', 'education']
const innovation = ['rd', 'innovation']

// These are specific published rounds. Each layout describes the x coordinates of
// the row number and cell boundaries in PDF points. Refuse silent schema drift.
const sources = {
  erasmus: {
    index: 'https://erasmusplus.org.pl/dokumenty?download_category=wynikikonkursu',
    url: 'https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf',
    published: '2026-07-31', topics: education, minimumRows: [191], anchor: /^2026-1-PL01-/, anchorX: 53,
    rowEnd: 30, id: /^2026-1-PL01-KA220-HED-\d{9}$/,
    idColumn: [50, 60], org: [400, 550], title: [210, 400], status: [726, 810],
  },
  fers: {
    index: 'https://www.gov.pl/web/ncbr/informacja-o-wynikach-oceny-projektow-w-naborze-nr-fers0105-ip08-00126-uczenie-sie-przez-cale-zycie---rozwoj-oferty-uczelni',
    label: /lista projektów podlegających ocenie\b/i,
    url: 'https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5',
    published: '2026-12-10', topics: education, minimumRows: [134], anchor: /^FERS\.01\.05-/, anchorX: 84,
    rowEnd: 75, id: /^FERS\.01\.05-IP\.08-\d{4}\/26$/,
    idColumn: [80, 90], org: [180, 320], title: [320, 550], status: [675, 800],
  },
  smart: {
    index: 'https://www.gov.pl/web/ncbr/zakonczenie-oceny-wnioskow-zlozonych-w-ramach-naboru-nr-feng0101-ip01-00126--sciezka-smart-dla-duzych-przedsiebiorstw',
    label: /lista rankingowa projektów ocenionych po ii etapie\s*[-–—]\s*lista końcowa\b/i,
    url: 'https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110',
    published: '2026-10-26', topics: innovation, minimumRows: [36, 28], anchor: /^FENG\.01\.01-/, anchorX: 38,
    rowEnd: 30, id: /^FENG\.01\.01-IP\.01-[A-Z0-9]{4}\/26$/,
    idColumn: [35, 45], org: [105, 125], title: [185, 205], status: [715, 725],
  },
} as const

type Source = keyof typeof sources
type Fragment = [x: number, text: string]
type Row = { page: number, number: string, cells: Fragment[] }

function classify(status: string): Signal['kind'] | undefined {
  status = status.toLowerCase().replace(/\s*[-–—]\s*/g, ' - ').replace(/dodofinansowania$/, 'do dofinansowania')
  if (/^(zaakceptowany|pozytywny - wybrany do dofinansowania|wybrany do dofinansowania)$/.test(status)) return 'selected'
  if (/^(odrzucony(?: - niska jakość)?|negatywny - odrzucony na etapie oceny merytorycznej|niewybrany do dofinansowania)$/.test(status)) return 'rejected'
  if (status === 'umieszczony na liście rezerwowej') return 'reserve'
}

function joinName(name: string) {
  // Narrow SMART cells wrap within individual words. Repair known wraps only.
  return name.replace('NĄODPOWIE DZIALNOŚCIĄ', 'NĄ ODPOWIEDZIALNOŚCIĄ')
    .replace(/ograniczo ną|odpowiedzialn ością|odpowiedzi alnością/gi, word => word.replace(' ', ''))
    .replace(/PRODUCENT ÓW|MONITOROW ANIA|KOMANDYTO WA|PRZEDSIĘBIO RSTWO|WIELOBRANŻ OWE|Farmaceutycz ne|TECHNOLOGI (?:ES|I)|FARMACEUT YCZNE|ŁUKASIEWIC Z|NIEŻELAZNY CH/g,
      word => word.replace(' ', ''))
    .replace(/(\S-) /g, '$1')
}

function checkNumbering(source: Source, rows: Row[]) {
  const minimum = sources[source].minimumRows
  const counts = [0]
  for (const { number, page } of rows) {
    if (number === '1' && counts[0] && counts.length < minimum.length) counts.push(0)
    const section = counts.length - 1
    counts[section]++
    if (Number(number) !== counts[section]) {
      throw new Error(`${source} unexpected row ${number} on page ${page}`)
    }
  }
  if (minimum.some((value, i) => (counts[i] ?? 0) < value)) {
    throw new Error(`${source} table incomplete. Found ${counts.join('+')} rows, expected at least ${minimum.join('+')}`)
  }
}

export function parseDecisionRows(source: Source, pages: Fragment[][], complete = false, url: string = sources[source].url): Signal[] {
  const spec = sources[source]
  // A changed margin moves the row numbers and all columns together.
  const anchor = pages.flat().find(([, text]) => spec.anchor.test(text))
  // SMART's second section starts at x=43 instead of 38, with the same status column.
  const anchorX = source === 'smart' && !complete && anchor?.[0] === 43 ? 43 : spec.anchorX
  const offset = anchor ? anchor[0] - anchorX : 0
  if (Math.abs(offset) > 24) throw new Error(source + ' unexpected application column')
  const rows: Row[] = []
  let row: Row | undefined
  for (const [index, page] of pages.entries()) {
    // Only the SMART table continues a row across page breaks.
    if (source !== 'smart') row = undefined
    for (const [left, str] of page) {
      const x = left - offset
      if (x < spec.rowEnd && /^\d+\.?$/.test(str)) {
        row = { page: index + 1, number: str.replace(/\.$/, ''), cells: [] }
        rows.push(row)
      } else if (str === 'Razem:' || str.startsWith('Lista projektów ocenionych')) {
        row = undefined
      } else {
        if (complete && spec.anchor.test(str)) {
          if (!row) throw new Error(`${source} application without row number on page ${index + 1}`)
          if (x < spec.idColumn[0] || x >= spec.idColumn[1]) {
            throw new Error(`${source} unexpected application column on page ${index + 1}`)
          }
        }
        row?.cells.push([x, str])
      }
    }
  }

  if (complete) checkNumbering(source, rows)
  const seen = new Set<string>()
  const decisions: Signal[] = []
  for (const { page, number, cells } of rows) {
    const cell = ([start, end]: readonly number[]) =>
      cells.filter(([x]) => x >= start && x < end).map(([, str]) => str).join(' ').replace(/\s+/g, ' ').trim()
    const applicationId = cell(spec.idColumn).replace(/\s/g, '')
    const org = joinName(cell(spec.org))
    const title = cell(spec.title).replace(/(\S-) /g, '$1')
    const status = cell(spec.status)
    const kind = classify(status)
    // An amount of zero, withdrawal or unrecognized wording never implies rejection.
    const withdrawn = source === 'fers' && /^Wniosek wycofany przez Wnioskodawcę z naboru$/i.test(status)
    if ((!kind && !withdrawn) || !spec.id.test(applicationId) || !org || !title) {
      if (complete) throw new Error(`${source} unrecognized decision on page ${page}, row ${number}`)
      continue
    }
    const id = 'decision:' + applicationId
    if (seen.has(id)) throw new Error('Duplicate application in ' + source + ': ' + applicationId)
    seen.add(id)
    if (!kind) continue
    decisions.push({
      id, org, title, kind, applicationId, at: spec.published, topics: [...spec.topics],
      url: url + '#page=' + page,
      evidence: 'p. ' + page + ', row ' + number + ' · ' + applicationId + ' · ' + status,
    })
  }
  if (complete && source === 'fers' && decisions.length < 131) throw new Error('fers missing decisions')
  return decisions
}

function officialLink(value: string | undefined, portal: URL) {
  const link = value && URL.parse(value, portal)
  if (!link || link.origin !== portal.origin || link.username || link.password) return
  link.search = ''
  link.hash = ''
  return link
}

// Only resolve replacements for the same published round. A different round
// needs its own publication date, layout and completeness checks.
export function decisionUrl(source: Source, html: string): string {
  const spec = sources[source]
  const portal = new URL(spec.index)
  const $ = load(html)
  const matches = new Set<string>()
  for (const element of $('a[href]')) {
    const link = officialLink($(element).attr('href'), portal)
    if (!link) continue
    if ('label' in spec) {
      const label = $(element).text().replace(/\u200b/g, '').replace(/[\s_]+/g, ' ')
      if (!/^\/attachment\/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(link.pathname) || !spec.label.test(label)) continue
    } else {
      const folder = '/brepo/panel_repo_files/' + spec.published.replaceAll('-', '/') + '/'
      const file = link.pathname.split('/').at(-1)!
      if (!link.pathname.startsWith(folder) || !/ka220-hed/i.test(file) || !/wyniki/i.test(file) || !/\.pdf$/i.test(file)) continue
    }
    matches.add(link.href)
  }
  if (matches.size > 1) throw new Error(source + ' ambiguous decision links')
  return matches.values().next().value ?? spec.url
}

async function download(url: string, timeout = 60000) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) })
  if (!response.ok || !response.body) throw new Error('Download failed ' + response.status + ' ' + url)
  return response
}

export async function scrapeDecisionSource(source: Source): Promise<Signal[]> {
  const spec = sources[source]
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  // An unavailable index can use the verified attachment. Never retry a
  // malformed or incomplete replacement against the older PDF.
  const html = await download(spec.index, 8000).then(response => response.text()).catch(() => '')
  const url = decisionUrl(source, html)
  const response = await download(url)
  const task = getDocument({ data: new Uint8Array(await response.arrayBuffer()), verbosity: 0 })
  try {
    const doc = await task.promise
    const pages: Fragment[][] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const { items } = await page.getTextContent()
      const cells: Fragment[] = []
      for (const item of items) {
        if ('str' in item && item.str.trim()) cells.push([Math.round(item.transform[4]), item.str.trim()])
      }
      pages.push(cells)
      page.cleanup()
    }
    return parseDecisionRows(source, pages, true, url)
  } finally {
    await task.destroy()
  }
}

export async function scrapeDecisions(): Promise<Signal[]> {
  return (await Promise.all((Object.keys(sources) as Source[]).map(scrapeDecisionSource))).flat()
}

const register = 'https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/'
const baseline = '/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx'

export function agreementUrl(html: string): string {
  const $ = load(html)
  const portal = new URL(register)
  const release = /^\/wp-content\/uploads\/\d{4}\/\d\d\/525_Umowy_pelna_lista_(\d{4}_\d\d_\d\d)(?:-(\d+))?\.xlsx$/i
  let latest = new URL(baseline, portal)
  let [, date, revision = '0'] = release.exec(baseline)!
  for (const element of $('[data-url], a[href]')) {
    for (const attribute of ['data-url', 'href']) {
      const link = officialLink($(element).attr(attribute), portal)
      if (!link) continue
      const match = release.exec(link.pathname)
      if (!match) continue
      const [, day, version = '0'] = match
      if (day > date || (day === date && Number(version) > Number(revision))) {
        latest = link
        date = day
        revision = version
      }
    }
  }
  return latest.href
}

export async function readAgreements(input: Readable, url: string): Promise<Signal[]> {
  const { default: excel } = await import('exceljs')
  const book = new excel.stream.xlsx.WorkbookReader(input, { styles: 'cache', sharedStrings: 'cache' })
  const results = new Map<string, Signal>()
  for await (const sheet of book) {
    let checked = false
    for await (const row of sheet) {
      const value = (ix: number) => row.getCell(ix).text.trim()
      if (row.number === 2) {
        checked = value(1) === 'Numer projektu' && value(2) === 'Tytuł projektu'
          && value(14) === 'Nazwa beneficjenta' && value(15) === 'Beneficjent NIP'
          && value(32) === 'Data podpisania umowy'
        if (!checked) throw new Error('Signed agreement workbook columns changed')
      }
      const applicationId = value(1)
      if (!checked || !/^(?:FENG\.01\.01|FERS\.01\.05)-/.test(applicationId)) continue
      const org = value(14), nip = value(15), title = value(2)
      const date = row.getCell(32).value
      if (!org || !title || !(date instanceof Date) || !Number.isFinite(date.valueOf())) continue
      const at = date.toISOString().slice(0, 10)
      const id = 'signed:' + applicationId
      // The register repeats projects once per location.
      if (results.has(id)) continue
      results.set(id, {
        id, kind: 'signed', org, title, applicationId, url, at,
        nip: /^\d{10}$/.test(nip) ? nip : undefined,
        topics: applicationId.startsWith('FENG') ? innovation : education,
        evidence: 'XLSX row ' + row.number + ' · ' + applicationId + ' · Data podpisania umowy ' + at,
      })
    }
  }
  if (!results.size) throw new Error('No matching signed projects in workbook')
  return [...results.values()]
}

export async function scrapeSigned(): Promise<Signal[]> {
  const url = agreementUrl(await (await download(register)).text())
  const response = await download(url)
  return readAgreements(Readable.from(response.body!, { objectMode: false }), url)
}
