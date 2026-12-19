import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockerSummary } from '../src/blockers.ts'

const contact='verify named contact, role and work email'
const consent='no documented email permission for this purpose'
const hold=(...reasons:string[])=>({status:'hold',reasons})

test('held signals count once per group and reason, with overlap between groups',()=>{
  const rows=[
    hold(contact,contact,consent,'verify event date','verify applicant type'),
    hold(contact,'verify event date','pilot profile','no matching open call'),
    {status:'review',reasons:[]}
  ]
  const original=structuredClone(rows)
  const {total,held,review,groups}=blockerSummary(rows)
  assert.deepEqual({total,held,review},{total:3,held:2,review:1})
  assert.deepEqual(groups.map(g=>[g.id,g.count]),[['contact',2],['consent',1],['verification',2],['other',1]])
  assert.deepEqual(groups[2].items.map(i=>[i.reason,i.count]),[['verify event date',2],['verify applicant type',1]])
  assert.equal(groups[0].items[0].count,2)
  assert.match(groups[0].items[0].action,/źródło potwierdzające rolę/)
  assert.match(groups[1].items[0].action,/odnośnik do potwierdzenia/)
  assert.deepEqual(rows,original)
})

test('an opt-out only prescribes exclusion, even if the record is incomplete',()=>{
  const {groups}=blockerSummary([hold(contact,consent,'opt-out','verify event date')])
  assert.deepEqual(groups.map(g=>g.count),[0,0,0,1])
  assert.deepEqual(groups[3].items.map(i=>i.reason),['opt-out'])
  assert.match(groups[3].items[0].action,/liście wykluczeń/)
})

test('empty scans keep all counters, unrecognized holds have a safe fallback',()=>{
  const empty=blockerSummary([])
  assert.equal(empty.total,0)
  assert.deepEqual(empty.groups.map(g=>[g.count,g.items]),[[0,[]],[0,[]],[0,[]],[0,[]]])
  const {groups}=blockerSummary([hold(),hold('constructor','private reason')])
  assert.equal(groups[3].count,2)
  assert.deepEqual(groups[3].items.map(i=>[i.reason,i.count]),[['unknown',2]])
  assert.doesNotMatch(JSON.stringify(groups),/private reason/)
})
