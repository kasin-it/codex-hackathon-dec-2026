import assert from 'node:assert/strict'
import { PassThrough } from 'node:stream'
import test from 'node:test'
import Excel from 'exceljs'
import { agreementUrl, parseDecisionRows, readAgreements } from '../src/decisions.ts'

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
})

test('register picks the newest official release, including a newer workbook than the index', () => {
  const old = '<a data-url="/wp-content/uploads/2026/11/525_Umowy_pelna_lista_2026_10_31.xlsx">'
  const next = '<a data-url="/wp-content/uploads/2027/01/525_Umowy_pelna_lista_2026_12_31-1.xlsx">'
  assert.match(agreementUrl(old), /2026_11_30\.xlsx$/)
  assert.match(agreementUrl(next + old), /2026_12_31-1\.xlsx$/)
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
