import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePartnerNotice, parseTranscript, parseJob, scrapeIntent } from '../src/intent.ts'

const notice = {
  org: 'Powiat Testowy', title: 'Ogłoszenie o otwartym naborze partnera',
  at: '2026-12-17', url: 'https://example.org/partner',
  text: 'Powiat Testowy ogłasza otwarty nabór Partnera do projektu dla szkół, który Powiat Testowy zamierza złożyć w odpowiedzi na konkurs nr FEMP.15.02-IP.01-086/26. OGŁASZAJĄCY: Powiat Testowy, NIP: 1234567890. Ofertę należy złożyć do dnia 8 stycznia 2027 r. do godz. 9:00. Otwarcie ofert 12 stycznia 2027.',
}
test('partner search records a plan and its own cut-off, never a submission', () => {
  const [row] = parsePartnerNotice(notice)
  assert.equal(row.kind, 'intent')
  assert.equal(row.nip, '1234567890')
  assert.equal(row.expires, '2027-01-08')
  assert.equal(row.applicationId, undefined)
  assert.match(row.evidence, /FEMP\.15\.02-IP\.01-086\/26/)
  assert.match(row.evidence, /9:00/)
  const [revision] = parsePartnerNotice({ ...notice, text: notice.text.replace('8 stycznia', '9 stycznia') })
  assert.equal(row.id, revision.id)
  assert.equal(revision.expires, '2027-01-09')
  assert.equal(parsePartnerNotice({ ...notice, text: notice.text.replace('8 stycznia','30 lutego') })[0].expires, undefined)
})
test('results, other organizations and generic partnership notices do not imply intent', () => {
  assert.deepEqual(parsePartnerNotice({ ...notice, title: 'Wyniki — nabór partnera' }), [])
  assert.deepEqual(parsePartnerNotice({ ...notice, org: 'Gmina Inna' }), [])
  assert.deepEqual(parsePartnerNotice({ ...notice, text: 'Powiat Testowy ogłasza otwarty nabór Partnera' }), [])
})
test('timestamped Polish excerpts distinguish plans from questions and adviser commentary', () => {
  const input = {
    ...notice, speaker:'Osoba testowa', cues:[
      { timestamp:'05:50', text:'Zamierzamy złożyć wniosek o grant w marcu.' },
      { timestamp:'05:51', text:'Przygotowujemy wniosek o grant dla klienta.' },
      { timestamp:'05:52', text:'Chcemy złożyć wniosek o dotację?' },
      { timestamp:'05:53', text:'Nie planujemy złożyć wniosku o grant.' },
      { timestamp:'05:90', text:'Przygotowujemy wniosek o grant.' },
      { timestamp:'05:54', text:'Zespół ma trzech pracowników.' },
    ],
  }
  const rows = parseTranscript(input)
  assert.deepEqual(rows.map(row=>row.kind), ['intent','context','context','context'])
  assert.match(rows[0].evidence, /Osoba testowa \[05:50\] Zamierzamy/)
  assert.deepEqual(parseTranscript({ ...input, speaker:'' }), [])
})
test('a job can add context only, with no recruiter address', () => {
  const [job] = parseJob({ ...notice, text:'Kontakt: hr@example.org\nRozliczanie projektów unijnych.' })
  assert.equal(job.kind, 'context')
  assert.equal(job.evidence, 'Rozliczanie projektów unijnych.')
  assert.deepEqual(parseJob({ ...notice, text:'Project manager. Dofinansowanie do karty sportowej.' }), [])
})
test('live adapter interfaces use official indexes and ignore off-site listing links', async t => {
  const urls: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    urls.push(url)
    if (url.includes('wp-json')) return Response.json([{
      date: '2026-12-17T14:00:00', link:'https://powiattarnowski.pl/starostwo/test/',
      title:{rendered:notice.title}, content:{rendered:notice.text.replaceAll('Testowy','Tarnowski')},
    }])
    if (url.endsWith('informacje-biezace')) return new Response('<article><a href="/web/powiat-dabrowski/nabor-partnera"></a></article>')
    if (url.endsWith('nabor-partnera')) return new Response('<article id="main-content"><h2>' + notice.title + '</h2><p class="event-date">17.12.2026</p><p class="intro">' + notice.text.replaceAll('Testowy','Dąbrowski') + '</p></article>')
    if (url.endsWith('/kariera/')) return new Response('<h3><a href="https://bldg.pl/kariera/pm">PM</a><a href="https://other.invalid">Other</a></h3>')
    if (url.endsWith('/pm/')) return new Response('<span class="elementor-icon-list-text">Rozliczanie projektów unijnych.</span>')
    throw new Error('Unrecognized URL')
  })
  const results = await scrapeIntent()
  assert.deepEqual(results.map(r => [r.org,r.kind,r.at]), [
    ['Powiat Tarnowski','intent','2026-12-17'], ['Powiat Dąbrowski','intent','2026-12-17'], ['BLDG','context',undefined],
  ])
  assert.equal(urls.length, 5)
})
