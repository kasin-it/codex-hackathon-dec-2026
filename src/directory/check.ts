import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { load } from 'cheerio'
import type { Contact } from '../pipeline.ts'

// Each selector bounds ONE published entry, not the whole directory or its footer.
const sources = new Map([
  ['https://www.innology.pro/kontakt', 'main .qc'],
  ['https://intermag.pl/kontakt/', '.zak-content'],
  ['https://civitas.edu.pl/pl/nauka-i-rozwoj/dzial-koordynacji-projektow', '.entry-content p'],
  ['https://www.pcss.pl/kierownictwo/', '.et_pb_column'],
  ['https://cwo.uwm.edu.pl/zespol', '.single-team-member'],
  ['https://uwb.edu.pl/uniwersytet/projekty/kontakt', '.card'],
  ['https://prawo.uwb.edu.pl/pracownik/samodzielni-pracownicy-naukowi/filipkowski-wojciech', '.page-description .row .col-md-9'],
  ['https://raporty.szd.pwr.edu.pl/baza-promotorow/681', '.container.col-xs-12 .container.col-xs-12 > div'],
])

type Status = 'verified'|'mismatch'|'unavailable'
type Result = {
  org: string, contact: string, source: string, status: Status,
  email?: Status, phone?: Status, reason?: string
}

const normalize = (s: string) => s.normalize('NFC').replace(/\s+/gu, ' ').trim().toLowerCase()
const contains = (text: string, expected: string) => (' '+text+' ').includes(' '+normalize(expected)+' ')

function compare(entry: string, row: Contact) {
  // Compare only requested fields. Never return other contact values or raw page text.
  const checks: Pick<Result,'email'|'phone'> = {}
  if (row.email) {
    const address = normalize(row.email)
    const emails: string[] = entry.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/g) ?? []
    checks.email = emails.includes(address) ? 'verified' : emails.length ? 'mismatch' : 'unavailable'
  }
  if (row.phone) {
    const phones = entry.match(/(?<!\d)(?:(?:\+|00)\s*48[\s)-]*)?(?:\d[\s().-]*){8}\d(?!\d)/g) ?? []
    const exact = phones.some(n => '48'+n.replace(/\D/g,'').slice(-9) === row.phone)
    checks.phone = exact ? 'verified' : phones.length ? 'mismatch' : 'unavailable'
  }
  return checks
}

export function inspectDirectory(row: Contact, html: string): Result {
  const result: Result = { org: row.org, contact: row.contact, source: row.url, status: 'unavailable' }
  const selector = sources.get(row.url)
  if (!selector) return { ...result, reason:'unregistered source' }
  const $ = load(html)
  $('script,style,noscript,form,nav,footer').remove()
  const entries = $(selector)
  if (!entries.length) return { ...result, reason:'entry layout unavailable' }
  const office = row.contact === 'Company office'
  const candidates = entries.toArray().map(el => {
    const copy = $(el).clone()
    copy.find('*').addBack().contents().each((_, node) => {
      if (node.type==='text') node.data = ' ' + node.data + ' '
    })
    return normalize(copy.text())
  }).filter(entry => {
    if (office) {
      if (row.url === 'https://www.innology.pro/kontakt') return row.org === 'Innology' && /Innology/i.test($('title').text())
      return row.url === 'https://intermag.pl/kontakt/' && entry.includes('siedziba firmy ' + normalize(row.org))
    }
    return row.contact.trim() && contains(entry.replace(/[,:;]/g,' '), row.contact)
  })
  if (!candidates.length) return { ...result, status:'mismatch', reason:'listed identity absent from the expected directory entries' }
  if (candidates.length !== 1) return { ...result, reason:'ambiguous directory entries' }
  const checks = compare(candidates[0], row)
  const fields = Object.values(checks)
  if (!fields.length) return { ...result, reason:'no saved work contact to compare' }
  const status = fields.includes('mismatch') ? 'mismatch' : fields.includes('unavailable') ? 'unavailable' : 'verified'
  return { ...result, ...checks, status }
}

async function download(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect:'error' })
    if (!response.ok) throw new Error('HTTP '+response.status)
    return await response.text()
  } catch (error) {
    // Some university servers omit intermediate certificates. On macOS retry with
    // system trust via SecureTransport. Never bypass verification or follow redirects.
    const cause = error instanceof Error && error.cause
    if (process.platform !== 'darwin' || !cause || typeof cause !== 'object' ||
        !('code' in cause) || cause.code !== 'UNABLE_TO_VERIFY_LEAF_SIGNATURE') throw error
    const { stdout } = await promisify(execFile)('/usr/bin/curl', [
      '-q','--proto','=https','--max-time','10','--fail','--silent','--write-out','%{http_code}',url
    ], { maxBuffer: 3_000_000 })
    if (!stdout.endsWith('200')) throw new Error('unavailable via system trust')
    return stdout.slice(0,-3)
  }
}

export async function checkDirectory(row: Contact, request = download): Promise<Result> {
  const result: Result = { org: row.org, contact: row.contact, source: row.url, status:'unavailable' }
  if (!sources.has(row.url)) return { ...result, reason:'unregistered source' }
  try {
    return inspectDirectory(row, await request(row.url))
  } catch {
    return { ...result, reason:'page could not be retrieved or parsed' }
  }
}
