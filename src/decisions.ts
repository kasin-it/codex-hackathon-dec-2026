import { Readable } from 'node:stream'
import type { Signal } from './types.ts'

const education = ['higher-education', 'education']
const innovation = ['rd', 'innovation']

// These are specific published rounds. Each layout describes the x coordinates of
// the row number and cell boundaries in PDF points. Refuse silent schema drift.
const sources = {
  erasmus: {
    url: 'https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf',
    published: '2026-07-31', topics: education, count: 191,
    rowEnd: 30, id: /^2026-1-PL01-KA220-HED-\d{9}$/,
    idColumn: [50, 60], org: [400, 550], title: [210, 400], status: [726, 810],
  },
  fers: {
    url: 'https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5',
    published: '2026-12-10', topics: education, count: 131, // 134 less 3 withdrawn
    rowEnd: 75, id: /^FERS\.01\.05-IP\.08-\d{4}\/26$/,
    idColumn: [80, 90], org: [180, 320], title: [320, 550], status: [675, 800],
  },
  smart: {
    url: 'https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110',
    published: '2026-10-26', topics: innovation, count: 64,
    rowEnd: 30, id: /^FENG\.01\.01-IP\.01-[A-Z0-9]{4}\/26$/,
    idColumn: [35, 45], org: [105, 125], title: [185, 205], status: [715, 725],
  },
} as const

type Source = keyof typeof sources
type Fragment = [x: number, text: string]
type Row = { page: number, number: string, cells: Fragment[] }

function classify(status: string): Signal['kind'] | undefined {
  if (/^(zaakceptowany|Pozytywny – wybrany dodofinansowania|Wybrany do dofinansowania)$/.test(status)) return 'selected'
  if (/^(odrzucony(?: - niska jakość)?|Negatywny – odrzucony na etapie oceny merytorycznej|Niewybrany do dofinansowania)$/.test(status)) return 'rejected'
  if (status === 'umieszczony na liście rezerwowej') return 'reserve'
  return undefined
}

function joinName(name: string) {
  // Narrow SMART cells wrap within individual words. Repair known wraps only.
  return name.replace('NĄODPOWIE DZIALNOŚCIĄ', 'NĄ ODPOWIEDZIALNOŚCIĄ')
    .replace(/ograniczo ną|odpowiedzialn ością|odpowiedzi alnością/gi, word => word.replace(' ', ''))
    .replace(/PRODUCENT ÓW|MONITOROW ANIA|KOMANDYTO WA|PRZEDSIĘBIO RSTWO|WIELOBRANŻ OWE|Farmaceutycz ne|TECHNOLOGI (?:ES|I)|FARMACEUT YCZNE|ŁUKASIEWIC Z|NIEŻELAZNY CH/g,
      word => word.replace(' ', ''))
    .replace(/(\S-) /g, '$1')
}

export function parseDecisionRows(source: Source, pages: Fragment[][]): Signal[] {
  const spec = sources[source]
  const rows: Row[] = []
  let row: Row | undefined
  for (const [index, page] of pages.entries()) {
    // Only the SMART table continues a row across page breaks.
    if (source !== 'smart') row = undefined
    for (const [x, str] of page) {
      if (x < spec.rowEnd && /^\d+$/.test(str)) {
        row = { page: index + 1, number: str, cells: [] }
        rows.push(row)
      } else if (str === 'Razem:' || str.startsWith('Lista projektów ocenionych')) {
        row = undefined
      } else if (row) row.cells.push([x, str])
    }
  }

  const decisions = new Map<string, Signal>()
  for (const { page, number, cells } of rows) {
    const cell = ([start, end]: readonly number[]) =>
      cells.filter(([x]) => x >= start && x < end).map(([, str]) => str).join(' ').replace(/\s+/g, ' ').trim()
    const applicationId = cell(spec.idColumn).replace(/\s/g, '')
    const org = joinName(cell(spec.org))
    const title = cell(spec.title).replace(/(\S-) /g, '$1')
    const status = cell(spec.status)
    const kind = classify(status)
    // An amount of zero, withdrawal or unrecognized wording never implies rejection.
    if (!kind || !spec.id.test(applicationId) || !org || !title) continue
    const id = 'decision:' + applicationId
    if (decisions.has(id)) throw new Error('Duplicate application in ' + source + ': ' + applicationId)
    decisions.set(id, {
      id, org, title, kind, applicationId, at: spec.published, topics: [...spec.topics],
      url: spec.url + '#page=' + page,
      evidence: 'p. ' + page + ', row ' + number + ' · ' + applicationId + ' · ' + status,
    })
  }
  return [...decisions.values()]
}

async function download(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok || !response.body) throw new Error('Download failed ' + response.status + ' ' + url)
  return response
}

export async function scrapeDecisionSource(source: Source): Promise<Signal[]> {
  const spec = sources[source]
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const response = await download(spec.url)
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
    const rows = parseDecisionRows(source, pages)
    if (rows.length !== spec.count) throw new Error(source + ' table changed. Parsed ' + rows.length + ' of ' + spec.count + ' expected decisions')
    return rows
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
  const files = [...html.matchAll(/data-url="(\/wp-content\/uploads\/\d{4}\/\d\d\/525_Umowy_pelna_lista_\d{4}_\d\d_\d\d(?:-\d+)?\.xlsx)"/g)]
  // The index sometimes lags behind the most recently verified workbook.
  const path = [baseline, ...files.map(match => match[1])].sort().at(-1)!
  return new URL(path, register).href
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
