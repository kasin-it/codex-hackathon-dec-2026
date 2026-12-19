import test from 'node:test'
import assert from 'node:assert/strict'
import Excel from 'exceljs'
import { callFiles, parseCallWorkbook, erasmusCall } from '../src/calls.ts'

const portal = 'https://funduszeeuropejskie.gov.pl'
const national = portal+'/wp-content/uploads/krajowe.xlsx'
const regional = portal+'/wp-content/uploads/regionalne.xlsx'
const date = '2026-12-19'
const url = portal+'/nabory/smart/'
const columns = ['Nazwa działania/poddziałania', 'Tryb naboru', 'Data rozpoczęcia konkursu',
  'Data zakończenia konkursu', 'Obszar wsparcia', 'Grupa docelowa', 'Link do naboru']
const row = ['Ścieżka SMART', 'konkuencyjny', new Date('2026-10-29'), new Date('2026-12-29'),
  'Wsparcie projektów B+R', 'Pojedyncze MŚP', {text:'Informacje',hyperlink:url}]

test('discovers rotating national and regional workbooks without following unrelated downloads', () => {
  const links = '<a href="/wp-content/uploads/krajowe.xlsx">Ogólnopolskie</a>' +
    '<a href="'+regional+'">Regionalne</a>' +
    '<a href="https://invalid.example/wp-content/uploads/krajowe.xlsx">Krajowe</a>' +
    '<a href="/wp-content/uploads/Interreg.xlsx">Interreg</a>'
  assert.deepEqual(callFiles(links), [national, regional])
  assert.throws(() => callFiles('<html>access blocked</html>'), /workbook missing/)
})

test('deduplicates national competition tabs and keeps separate rounds, citation and audience', async () => {
  const book = new Excel.Workbook()
  book.addWorksheet('Aktualne').addRows([columns, row])
  book.addWorksheet('Nowe').addRows([columns, row, [
    'Granty na eurogranty', 'konkurencyjny', '01.01.2027','31.03.2027',
    'Wsparcie', 'MŚP i organizacje badawcze',url+'eurogranty/'
  ]])
  const calls = await parseCallWorkbook(await book.xlsx.writeBuffer(), national, date)
  assert.equal(calls.length, 2)
  assert.equal(calls[0].url,url)
  assert.equal(calls[0].deadline, '2026-12-29')
  assert.deepEqual(calls[0].topics, ['rd'])
  assert.deepEqual(calls[0].audience, ['sme'])
  assert.match(calls[0].evidence, /krajowe.xlsx .*Aktualne!2/)
  assert.equal(calls[1].opens,'2027-01-01')
  assert.deepEqual(calls[1].audience, ['sme','research'])
  assert.deepEqual(calls[1].topics,['eurogrants'])
  const next = new Excel.Workbook()
  next.addWorksheet('Nowe').addRows([columns, [...row.slice(0,3),'2027-01-12',...row.slice(4)]])
  const updated = await parseCallWorkbook(await next.xlsx.writeBuffer(),national,date)
  assert.equal(updated[0].id,calls[0].id)
  assert.equal(updated[0].deadline,'2027-01-12')
})

test('refuses uncertain dates, expired calls, loans, noncompetitive calls and unknown layouts', async () => {
  const book = new Excel.Workbook()
  const sheet = book.addWorksheet('Krajowe')
  await assert.rejects(parseCallWorkbook(await book.xlsx.writeBuffer(),national,date), /unexpected workbook/)
  sheet.addRow(columns)
  const changes = ['Kredyt ekologiczny','niekonkurencyjny','2027-01-01','2026-12-18','do ustalenia','2027-02-30','javascript:alert(1)']
  changes.forEach((value,i) => {
    const copy = [...row]
    copy[[0,1,2,3,3,3,6][i]]=value
    sheet.addRow(copy)
  })
  assert.deepEqual(await parseCallWorkbook(await book.xlsx.writeBuffer(),national,date), [])
})

test('regional calls retain their province and distinguish university audiences from companies', async () => {
  const book = new Excel.Workbook()
  book.addWorksheet('Łódzkie').addRows([
    ['Nazwa działania', 'Data rozpoczęcia naboru', 'Data zakończenia naboru', 'Link do naboru',
      'Czy nabór jest dla przedsiębiorców?', 'Uwagi'],
    ['Kształcenie zawodowe', date,'2027-02-01',url,'NIE','Uczelnie wyższe'],
    ['Innowacje', date,'2027-02-01',url+'no-sme/','NIE','Wyłączone MŚP'],
    ['Energia','2026-12-11','2027-01-04',url+'company/','TAK','Jedynym wnioskodawcą jest gmina']
  ])
  const calls = await parseCallWorkbook(await book.xlsx.writeBuffer(),regional,date)
  assert.equal(calls.length,1)
  assert.deepEqual(calls[0].audience,['university'])
  assert.deepEqual(calls[0].topics,['education'])
  assert.deepEqual(calls[0].regions,['łódzkie'])
})

test('Erasmus+ only accepts the named national agency round and preserves Brussels time', () => {
  const form='Call 2027 - Round 1 Cooperation partnerships in higher education (KA220-HED) Form ID: KA220-HED-3E6859BC Deadline (Brussels Time): 09 Mar 2027 12:00:00'
  const call=erasmusCall(form)
  assert.equal(call.deadline,'2027-03-09')
  assert.match(call.evidence, /12:00:00 \(Brussels time\)/)
  assert.throws(()=>erasmusCall(form.replace('09 Mar','31 Feb')), /invalid date/)
  assert.throws(()=>erasmusCall(form.replace('Round 1','Round 2')), /unrecognized form/)
})
