import { createHash } from 'node:crypto'
import { load } from 'cheerio'
import { z } from 'zod'
import type { Signal } from './types.ts'

type Source = Pick<Signal, 'org'|'url'|'title'|'at'|'topics'|'expires'>
type Transcript = Source & { speaker: string, cues: { timestamp: string, text: string }[] }

const tidy = (text: string) => text.replace(/\s+/gu, ' ').trim()
const key = (source: Source, locator: string) =>
  'intent:' + createHash('sha256').update(JSON.stringify([source.url, source.org, locator])).digest('hex').slice(0, 24)

function signal(source: Source, locator: string, kind: 'intent'|'context', evidence: string): Signal {
  const { org, title, url, topics, at, expires } = source
  return { id: key(source, locator), org, title, url, kind, evidence, topics, at, expires }
}

// An attributed excerpt is evidence of what the speaker said. Require an affirmative
// first-person claim about their own team before treating it as application intent.
export function parseTranscript(source: Transcript): Signal[] {
  const speaker = tidy(source.speaker)
  if (!speaker || !tidy(source.org)) return []
  const signals = new Map<string, Signal>()
  for (const { timestamp, text } of source.cues) {
    if (!/^(?:\d{1,2}:)?[0-5]\d:[0-5]\d$/.test(timestamp)) continue
    const excerpt = tidy(text)
    if (!/grant|dotacj|dofinansowan|projekt\S* (?:unijn|europejsk)|wnios\S* o płatność|projekt\S* (?:FENG|FERS|NCBR)/iu.test(excerpt)) continue
    const direct = /^(?:w tym roku |teraz |obecnie |aktualnie |my )*(?:przygotowujemy|planujemy złożyć|chcemy złożyć|zamierzamy złożyć|piszemy) (?:nowy )?wniosek o (?:grant|dotację|dofinansowanie)|^(?:planujemy|zamierzamy|chcemy) (?:ubiegać się|aplikować) o (?:grant|dotację|dofinansowanie)/iu
    const ambiguous = /\?|(?:^|\s)(?:nie|gdyby|jeśli|jeżeli)\s|klient|na rzecz|w imieniu|dla (?:firmy|spółki|uczelni)|rezygnuj/iu
    const kind = direct.test(excerpt) && !ambiguous.test(excerpt) ? 'intent' : 'context'
    const result = signal(source, speaker + '@' + timestamp, kind, speaker + ' [' + timestamp + '] ' + excerpt.slice(0, 260))
    signals.set(result.id, result)
  }
  return [...signals.values()]
}

// Only extract duties or requirements. Never collect application forms or recruiter details.
export function parseJob(source: Source & { text: string }): Signal[] {
  const evidence = source.text.split(/[;\n]+/).map(tidy).find(line =>
    /wniosk\S* o (?:płatność|dofinansowanie|grant|dotacj)|rozlicz\S* projekt\S* (?:unijn|europejsk)|dokumentacj\S* aplikacyjn\S*|rozlicz\S* dotacj/iu.test(line)
    && !/@|\+48|(?:\d[ -]?){9}/u.test(line))
  if (!evidence || !tidy(source.org)) return []
  return [signal(source, 'job', 'context', evidence.slice(0, 230))]
}

const months = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ')

// Only the partner offer cut-off, never the funding deadline or bid opening.
function addTerms(row: Signal, body: string, documentUrl?: string) {
  const orgText = body.split(/ogłaszający:?\s*/iu).slice(1).find(part => part.startsWith(row.org + ' ') || part.startsWith(row.org + ','))
  const nip = orgText?.slice(0, 170).match(/NIP:\s*(\d{10})\b/u)?.[1]
  if (nip) row.nip = nip
  const match = body.match(/należy złożyć[^.]{0,80}(?:tj\. nie później niż )?do dnia (\d{1,2}) (\p{L}+) (\d{4}) r\. do godz\. (\d{1,2}:\d{2})/iu)
  if (!match) return
  const month = months.indexOf(match[2]) + 1
  const iso = [match[3],String(month).padStart(2,'0'),match[1].padStart(2,'0')].join('-')
  if (!month || !Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString().slice(0,10) !== iso) return
  row.expires = iso
  row.evidence += ' · termin ofert partnerów ' + iso + ' ' + match[4] + (documentUrl ? ' · ' + documentUrl : '')
}

// The call number is not an application ID. The same call may have many applicants.
export function parsePartnerNotice(source: Source & { text: string }): Signal[] {
  const body = tidy(source.text)
  if (!/naborze partnera|nabór (?:na )?partnera/iu.test(source.title)
    || /wynik|unieważni|odwołani|anulowan|zakończeni/iu.test(source.title)
    || !/ogłasza otwarty nabór (?:na )?partnera/iu.test(body)) return []
  const match = body.match(/(?:Powiat|Gmina|Miasto) \p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)? zamierza złożyć w odpowiedzi na konkurs nr ([A-Z]{3,8}[\w./-]+\/\d{2,4})/u)
  if (!match || !match[0].startsWith(source.org + ' zamierza')) return []
  const row = signal(source, 'partner', 'intent', match[0])
  row.title = 'Wspólny wniosek w konkursie ' + match[1]
  if (/szkoł|szkół|edukac|oświat/iu.test(source.title + ' ' + body)) row.topics = ['education']
  addTerms(row, body)
  return [row]
}

async function get(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000), redirect: 'error' })
  if (!response.ok) throw new Error(url + ' returned HTTP ' + response.status)
  return response
}

async function tarnow() {
  const feed = 'https://powiattarnowski.pl/wp-json/wp/v2/posts?search=nab%C3%B3r%20partnera&per_page=10&_fields=id,title,date,link,content'
  const rendered = z.object({rendered:z.string()})
  const post = z.object({title:rendered, date:z.string(), content:rendered})
  const posts = z.array(z.looseObject({link:z.string()})).parse(await (await get(feed)).json())
  return posts.flatMap(entry => {
    if (!entry.link.startsWith('https://powiattarnowski.pl/starostwo/')) return []
    const {title, date, content} = post.parse(entry)
    const $ = load(content.rendered)
    $('script,style,noscript').remove()
    $('br').replaceWith(' ')
    return parsePartnerNotice({
      org: 'Powiat Tarnowski', url: entry.link, title: tidy(load(title.rendered).text()),
      at: date.slice(0,10), text: $.text(),
    })
  })
}

async function readTerms(url: string) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const response = await get(url)
  const data = new Uint8Array(await response.arrayBuffer())
  if (data.length > 5_000_000) throw new Error('Oversized partner PDF')
  const task = getDocument({ data, verbosity: 0 })
  try {
    const pdf = await task.promise
    const text: string[] = []
    for (let i=1; i<=Math.min(12,pdf.numPages); i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      for (const item of content.items) if ('str' in item) text.push(item.str)
    }
    return tidy(text.join(' '))
  } finally {
    await task.destroy()
  }
}

type Failure = (name: string, error: unknown) => void

async function dabrowa(onFailure?: Failure) {
  const base = 'https://samorzad.gov.pl/web/powiat-dabrowski/'
  const $ = load(await (await get(base + 'informacje-biezace')).text())
  if (!$('article').length) throw new Error('Partner notice index missing')
  const paths = $('article a[href]').map((_, a) => $(a).attr('href')).get()
    .filter(h => /^\/web\/powiat-dabrowski\/[a-z\d-]*nabor[a-z-]*partner[a-z\d-]*$/u.test(h))
  const rows: Signal[] = []
  for (const path of [...new Set(paths)].slice(0, 3)) {
    const url = new URL(path, base).href
    try {
      const doc = load(await (await get(url)).text())
      const article = doc('article#main-content')
      if (!article.length) throw new Error('Partner notice body missing')
      const date = article.find('.event-date').text().trim().match(/^(\d\d)\.(\d\d)\.(\d{4})$/)
      const [row] = parsePartnerNotice({
        org: 'Powiat Dąbrowski', url, title: tidy(article.find('h2').first().text()),
        at: date ? [date[3],date[2],date[1]].join('-') : undefined,
        text: article.find('.intro').text(),
      })
      if (!row) continue
      rows.push(row)
      const attachment = article.find('a[href^="/attachment/"]').filter((_, el) =>
        /^Ogłoszenie\b/iu.test(tidy(doc(el).text())) && /\.pdf/iu.test(doc(el).text())
      ).first().attr('href')
      if (!attachment || !/^\/attachment\/[a-f0-9-]{36}$/i.test(attachment)) continue
      const pdfUrl = new URL(attachment, base).href
      addTerms(row, await readTerms(pdfUrl), pdfUrl)
    } catch (error) {
      if (!onFailure) throw error
      onFailure('dabrowa', error)
    }
  }
  return rows
}

async function careers(onFailure?: Failure) {
  const root = 'https://bldg.pl/kariera/'
  const $ = load(await (await get(root)).text())
  const rows: Signal[] = []
  for (const a of $('h3 a[href]').toArray().slice(0, 5)) {
    const href = $(a).attr('href') ?? ''
    if (!/^https?:\/\/bldg\.pl\/kariera\/[a-z\d-]+\/?$/.test(href)) continue
    const url = href.replace(/^http:/, 'https:').replace(/\/?$/, '/')
    try {
      const doc = load(await (await get(url)).text())
      rows.push(...parseJob({
        org: 'BLDG', url, title: tidy($(a).text()),
        text: doc('.elementor-icon-list-text').map((_, el) => doc(el).text()).get().join('\n'),
      }))
    } catch (error) {
      if (!onFailure) throw error
      onFailure('careers', error)
    }
  }
  return rows
}

export async function scrapeIntent(onFailure?: Failure): Promise<Signal[]> {
  const sources = Object.entries({ tarnow, dabrowa, careers })
  const results = await Promise.allSettled(sources.map(([,source]) => source(onFailure)))
  if (!onFailure && results.every(r => r.status === 'rejected')) {
    throw new AggregateError(results.map(r => r.reason), 'All intent sources failed')
  }
  return results.flatMap((result, index) => {
    if (result.status === 'fulfilled') return result.value
    const [name] = sources[index]
    if (onFailure) onFailure(name, result.reason)
    else console.warn('Intent source failed:', name, result.reason)
    return []
  })
}
