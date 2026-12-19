import assert from 'node:assert/strict'
import { PassThrough } from 'node:stream'
import test from 'node:test'
import Excel from 'exceljs'
import { agreementUrl, decisionUrl, parseDecisionRows, readAgreements } from '../src/decisions.ts'

test('Erasmus keeps zero awards on reserve separate from explicit rejections', () => {
  const events = parseDecisionRows('erasmus', [[], [
    [21, '136'], [53, '2026-1-PL01-KA220-HED-000451736'], [214, 'Another project'], [402, 'Same university'],
    [650, '0,00'], [728, 'umieszczony na'], [728, 'liście'], [728, 'rezerwowej'],
    [21, '137'], [53, '2026-1-PL01-KA220-HED-000454557'], [214, 'Legal (Communication)'], [214, 'Design Mindset'],
    [402, 'Same university'], [650, '0,00'], [728, 'odrzucony -'], [728, 'niska jakość'],
    [21, '138'], [53, '2026-1-PL01-KA220-HED-000451738'], [214, 'Pending'], [402, 'Third university'], [650, '0,00'],
  ]])
  assert.deepEqual(events.map(x => x.kind), ['reserve', 'rejected'])
  assert.notEqual(events[0].id, events[1].id)
  assert.equal(events[1].title, 'Legal (Communication) Design Mindset')
  assert.match(events[1].evidence, /p\. 2, row 137.*odrzucony/)
  assert.match(events[1].url, /#page=2$/)
})

test('FERS does not turn a withdrawal into a rejection or selection into a signed contract', () => {
  const events = parseDecisionRows('fers', [[
    [64, '1'], [84, 'FERS.01.05-IP.08-0214/26'], [218, 'Uniwersytet Łódzki'],
    [338, 'Project title'], [693, 'Pozytywny – wybrany'], [699, 'dodofinansowania'],
    [59, '133'], [84, 'FERS.01.05-IP.08-0145/26'], [218, 'Test'], [338, 'Project B'],
    [688, 'Wniosek wycofany przez'], [688, 'Wnioskodawcę z naboru'],
  ]])
  assert.deepEqual(events.map(x => x.kind), ['selected'])
  assert.equal(events[0].org, 'Uniwersytet Łódzki')
})

test('SMART reassembles project numbers, company names and titles across page breaks', () => {
  const events = parseDecisionRows('smart', [[
    [10, '1'], [38, 'FENG.01.01-'], [38, 'IP.01-'], [38, 'A1KS/26'], [109, 'BALTON'],
    [109, 'SPÓŁKA Z'], [109, 'OGRANICZO'], [109, 'NĄ'], [109, 'ODPOWIEDZI'], [109, 'ALNOŚCIĄ'],
    [189, 'Test'], [719, 'Wybrany do'], [719, 'dofinansowania'],
  ], [
    [189, 'continuation'], [250, 'Razem:'], [189, 'Header'],
    [10, '1'], [43, 'FENG.01.01-IP.01-A1KQ/26'], [120, 'ZAMEL'], [200, 'Another project'],
    [719, 'Niewybrany do'], [719, 'dofinansowania'],
  ]])
  assert.equal(events[0].applicationId, 'FENG.01.01-IP.01-A1KS/26')
  assert.equal(events[0].org, 'BALTON SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ')
  assert.equal(events[0].title, 'Test continuation')
  assert.deepEqual(events.map(x => x.kind), ['selected', 'rejected'])
  const [rejected] = parseDecisionRows('smart', [[
    [10, '1'], [43, 'FENG.01.01-IP.01-A1KQ/26'], [120, 'ZAMEL'], [200, 'Another project'],
    [719, 'Niewybrany do dofinansowania'],
  ]])
  assert.equal(rejected.kind, 'rejected')
})

test('complete PDF permits extra decisions, shifted margins, numbered lists and new dash typography', () => {
  const rows = Array.from({ length: 192 }, (_, i): [number, string][] => [
    [35, (i + 1) + '.'], [67, '2026-1-PL01-KA220-HED-' + String(i).padStart(9, '0')],
    [228, 'Project'], [416, 'University'], [742, 'ODRZUCONY—niska jakość'],
  ])
  const parsed = parseDecisionRows('erasmus', [rows.flat()], true)
  assert.equal(parsed.length, 192)
  assert.equal(parsed[191].kind, 'rejected')
  assert.equal(parsed[191].org, 'University')
  assert.throws(() => parseDecisionRows('erasmus', [rows.slice(0, 190).flat()], true), /incomplete/)
  assert.throws(() => parseDecisionRows('erasmus', [rows.filter((_, i) => i !== 5).flat()], true), /unexpected row 7/)
  assert.throws(() => parseDecisionRows('erasmus', [rows.flat(), rows[0].slice(1)], true), /without row number/)
  const duplicate = [...rows[191]]
  duplicate[1] = rows[0][1]
  assert.throws(() => parseDecisionRows('erasmus', [rows.slice(0, 191).flat(), duplicate], true), /Duplicate application/)
  assert.throws(() => parseDecisionRows('erasmus', [[...rows.flat(), [100, rows[0][1][1]]]], true), /unexpected application column/)
  rows[5][4][1] = 'Nieznany status'
  assert.throws(() => parseDecisionRows('erasmus', [rows.flat()], true), /unrecognized decision on page 1, row 6/)
})

test('SMART requires both numbered sections even if the overall count looks right', () => {
  const section = (size: number, selected: boolean) => Array.from({ length: size }, (_, i): [number, string][] => [
    [10, String(i + 1)], [38, 'FENG.01.01-IP.01-' + String(1000 + i + (selected ? 100 : 0)) + '/26'],
    [109, 'Company'], [189, 'Project'], [719, selected ? 'Wybrany do dofinansowania' : 'Niewybrany do dofinansowania'],
  ]).flat()
  assert.equal(parseDecisionRows('smart', [section(37, true), section(28, false)], true).length, 65)
  assert.throws(() => parseDecisionRows('smart', [section(37, true), section(27, false)], true), /incomplete/)
  assert.throws(() => parseDecisionRows('smart', [section(64, true)], true), /incomplete/)
})

test('FERS validates withdrawals while counting only explicit decisions', () => {
  const rows = Array.from({ length: 135 }, (_, i): [number, string][] => [
    [64, String(i + 1)], [84, 'FERS.01.05-IP.08-' + String(1000 + i) + '/26'],
    [218, 'University'], [338, 'Project'],
    [693, i < 131 ? 'Pozytywny - wybrany do dofinansowania' : 'Wniosek wycofany przez Wnioskodawcę z naboru'],
  ])
  assert.equal(parseDecisionRows('fers', [rows.flat()], true).length, 131)
  assert.throws(() => parseDecisionRows('fers', [rows.slice(0, 133).flat()], true), /incomplete/)
  rows[130][4][1] = rows[131][4][1]
  assert.throws(() => parseDecisionRows('fers', [rows.flat()], true), /missing decisions/)
})

test('NCBR discovery only uses an unambiguous combined or final list on the official origin', () => {
  const path = '/attachment/11111111-2222-3333-4444-555555555555'
  const other = path.replace('1111', 'aaaa')
  const html = `<a href="${other}">Lista projektów ocenionych pozytywnie</a>
    <a href="https://example.org${other}">Lista projektów podlegających ocenie</a>
    <a href="${path}?download=1">Lista&#8203;_projektów_podlegających_ocenie.pdf</a>
    <a href="${other}">Lista rankingowa projektów ocenionych po II ETAPIE – lista końcowa</a>`
  assert.equal(decisionUrl('fers', html), 'https://www.gov.pl' + path)
  assert.equal(decisionUrl('smart', html), 'https://www.gov.pl' + other)
  assert.throws(() => decisionUrl('fers', html + `<a href="${other}">Lista projektów podlegających ocenie</a>`), /ambiguous/)
  assert.match(decisionUrl('fers', ''), /attachment\/0f8ecb04-/)
})

test('Erasmus citations follow a relocated PDF for the same publication date', () => {
  const path = '/brepo/panel_repo_files/2026/07/31/moved/wyniki-ka220-hed-2026.pdf'
  const url = decisionUrl('erasmus', `<a href="${path}"></a><a href="${path.replace('07/31', '08/01')}"></a>
    <a href="${path.replace('hed', 'vet')}"></a><a href="https://example.org${path}"></a>`)
  assert.equal(url, 'https://erasmusplus.org.pl' + path)
  const [event] = parseDecisionRows('erasmus', [[
    [21, '1'], [53, '2026-1-PL01-KA220-HED-000451736'], [214, 'Project'], [402, 'University'], [728, 'zaakceptowany'],
  ]], false, url)
  assert.equal(event.url, url + '#page=1')
})

test('register picks the newest official release, including a newer workbook than the index', () => {
  const old = '<a data-url="/wp-content/uploads/2026/11/525_Umowy_pelna_lista_2026_10_31.xlsx">'
  const next = '<a data-url="/wp-content/uploads/2027/01/525_Umowy_pelna_lista_2026_12_31-1.xlsx">'
  assert.match(agreementUrl(old), /2026_11_30\.xlsx$/)
  assert.match(agreementUrl(next + old), /2026_12_31-1\.xlsx$/)
})

test('register accepts official links and selects by release date and numeric revision', () => {
  const portal = 'https://funduszeeuropejskie.gov.pl'
  const path = '/wp-content/uploads/2027/01/525_Umowy_pelna_lista_2026_12_31'
  const html = `<a href='${portal}${path}-10.xlsx?cache=1'></a>
    <a data-url="${path}-2.xlsx"></a>
    <a href="${path.replace('/2027/01/', '/2027/02/').replace('_12_31', '_12_30')}.xlsx"></a>
    <a href="https://example.org${path}-11.xlsx"></a>
    <a href="${portal}${path}-12.xlsx.bak"></a>`
  assert.equal(agreementUrl(html), portal + path + '-10.xlsx')
})

test('signed register deduplicates location rows and requires the signing date', async () => {
  const input = new PassThrough()
  const book = new Excel.stream.xlsx.WorkbookWriter({ stream: input, useSharedStrings: true, useStyles: true })
  const sheet = book.addWorksheet('Umowy')
  sheet.getCell('A2').value = 'Numer projektu'
  sheet.getCell('B2').value = 'Tytuł projektu'
  sheet.getCell('N2').value = 'Nazwa beneficjenta'
  sheet.getCell('O2').value = 'Beneficjent NIP'
  sheet.getCell('AF2').value = 'Data podpisania umowy'
  for (const row of [3, 4, 5]) {
    sheet.getCell('A' + row).value = row === 5 ? 'FERS.01.05-IP.08-0214/26' : 'FENG.01.01-IP.02-0261/26'
    sheet.getCell('B' + row).value = 'Project title'
    sheet.getCell('N' + row).value = 'Test organization'
    sheet.getCell('O' + row).value = '0123456789'
    if (row !== 5) sheet.getCell('AF' + row).value = new Date('2026-10-16')
  }
  await book.commit()
  const events = await readAgreements(input, 'https://example.org/register.xlsx')
  assert.equal(events.length, 1)
  assert.equal(events[0].kind, 'signed')
  assert.equal(events[0].nip, '0123456789')
  assert.equal(events[0].at, '2026-10-16')
  assert.match(events[0].evidence, /row 3/)
})
