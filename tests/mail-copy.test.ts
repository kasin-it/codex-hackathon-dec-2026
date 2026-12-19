import test from 'node:test'
import assert from 'node:assert/strict'
import demo from '../fixtures/demo.json' with {type:'json'}
import {buildQueue,inputSchema,type Signal} from '../src/pipeline.ts'
import {previewMail} from '../src/dashboard/mail-copy.ts'

const today='2026-12-19'
const signal:Signal={org:'Uczelnia',id:'grant',kind:'selected',title:'Partnerstwo badawcze',
  url:'https://example.org/project',evidence:'PRIVATE RAW COPY',at:today}
function lead(changes:Partial<Signal>={}){
  return buildQueue({clients:[],signals:[{...signal,...changes}],calls:[]},[],today)[0]
}

test('previews retain the exact approved-path copy for signed awards, plans, opportunities and retries',()=>{
  const rows=buildQueue(inputSchema.parse(demo),[],today)
  assert.deepEqual(rows.map(r=>r.lane),['retry','award','intent','alert'])
  for(const row of rows){
    assert.ok(row.draft)
    assert.deepEqual(previewMail(row),row.draft)
  }
  assert.match(previewMail(rows[0])!.text,/Legal \(Communication\) Design Mindset/)
  assert.match(previewMail(rows[0])!.text,/KA220-HED/)
  assert.match(previewMail(rows[0])!.text,/2027-03-09/)
  assert.doesNotMatch(previewMail(rows[0])!.text,/niska jakość/)
})

test('selection, unmatched applications and context signals have internal wording without creating a sendable draft',()=>{
  const cases:[Partial<Signal>,RegExp][]=[
    [{},/wyboru projektu „Partnerstwo badawcze”/],
    [{kind:'rejected'},/przed kolejnym naborem/],
    [{kind:'context',id:'job:loopster:1'},/ogłoszenia o pracę/],
    [{kind:'context',id:'podcast:2'},/odcinek podcastu/],
    [{kind:'context',id:'zynt:3',title:'Zynt · FERS'},/pilotaż/]
  ]
  for(const [changes,pattern] of cases){
    const row=lead(changes)
    assert.equal(row.draft,null)
    const before=structuredClone(row)
    const mail=previewMail(row)!
    assert.match(mail.text,pattern)
    assert.match(mail.text,/Waterflow/)
    assert.doesNotMatch(mail.text,/PRIVATE RAW COPY|Zynt|podpisali Państwo|gwarantujemy/)
    assert.deepEqual(row,before)
  }
  assert.doesNotMatch(previewMail(lead({title:'www.example.org <private@example.org>'}))!.text,/example/)
})

test('suppression, conflicts, archival decisions and unclassified signals do not get previews',()=>{
  const row=lead({kind:'signed'})
  assert.ok(row.draft)
  for(const reason of ['opt-out','conflicting decision or identity'])
    assert.equal(previewMail({...row,reasons:[reason]}),null)
  assert.equal(previewMail(lead({kind:'signed',at:'2025-01-01'})),null)
  assert.equal(previewMail(lead({kind:'reserve'})),null)
  assert.equal(previewMail(lead({kind:'context'})),null)
})
