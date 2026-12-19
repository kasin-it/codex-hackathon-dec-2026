import test from 'node:test'
import assert from 'node:assert/strict'
import { checkDirectory, inspectDirectory } from '../src/directory/check.ts'
import { directory } from '../src/sources.ts'

const row = { org:'Uniwersytet w Białymstoku', contact:'Ala Przykładowa', role:'Administrator',
  url:'https://uwb.edu.pl/uniwersytet/projekty/kontakt', email:'ala@example.org', phone:'48850000000' }
const page = '<div class="card"><h2>Ala Przykładowa</h2>Tel: (85) 000-00-00<br><a>ALA@example.org</a></div>'

test('both known work channels must appear in the named entry', () => {
  const report = inspectDirectory(row,page)
  assert.equal(report.status,'verified')
  assert.equal(report.email,'verified')
  assert.equal(report.phone,'verified')
  assert.equal(report.source,row.url)
  assert.equal(inspectDirectory(row,page + page).status,'unavailable')
  assert.equal(inspectDirectory(row,page.replace('000-00-00','')).status,'unavailable')
})

test('never borrow a number from the next employee or return new values', () => {
  const html = page.replace('000-00-00','999-99-99') + page.replace('Ala Przykładowa','Other Staff')
  const result = inspectDirectory(row,html)
  assert.equal(result.status,'mismatch')
  assert.equal(result.phone,'mismatch')
  assert.equal(result.email,'verified')
  assert.doesNotMatch(JSON.stringify(result),/999|Other Staff|example.org/)
  assert.equal(inspectDirectory(row,page.replace('Ala Przykładowa','Other Staff')).status,'mismatch')
})

test('company details must belong to the office block', () => {
  const office = { ...row,org:'INTERMAG sp. z o.o.',contact:'Company office',url:'https://intermag.pl/kontakt/' }
  const block = '<div class="zak-content">Siedziba firmy<b>INTERMAG sp. z o.o.</b> + 48 85 000 00 00<br>ala@example.org</div>'
  assert.equal(inspectDirectory(office,block).status,'verified')
  assert.equal(inspectDirectory(office,'<footer>'+block+'</footer>').status,'unavailable')
  assert.equal(inspectDirectory(office,block.replace('INTERMAG','Someone')).status,'mismatch')
})

test('reject unregistered URLs before networking and treat retrieval failures as unavailable',async () => {
  let requests=0
  const get=async () => {requests++; throw Error('offline')}
  assert.equal((await checkDirectory({...row,url:row.url+'?redirect'},get)).status,'unavailable')
  assert.equal(requests,0)
  assert.equal((await checkDirectory(row,get)).status,'unavailable')
  assert.equal(requests,1)
})

test('the stale Civitas listing retains no address or phone', () => {
  const saved=directory().find(c=>c.org==='Uniwersytet Civitas')
  assert.ok(saved)
  assert.equal(saved.email,'')
  assert.equal(saved.phone,'')
})
