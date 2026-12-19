import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildQueue, inputSchema, profile, warsawDay, type Input } from '../src/pipeline.ts'

const today = '2026-12-19'
const demo = inputSchema.parse(JSON.parse(readFileSync(new URL('../fixtures/demo.json', import.meta.url), 'utf8')))
const signed = demo.signals.find(s => s.kind === 'signed')!
const rejection = demo.signals.find(s => s.kind === 'rejected')!
const plan = demo.signals.find(s => s.kind === 'intent')!
const erasmus = demo.calls.find(c => c.topics.includes('higher-education'))!
const eurogrants = demo.calls.find(c => c.topics.includes('eurogrants'))!
const client = demo.clients[0]

function queue(input: Partial<Input>, day = today) {
  return buildQueue({ clients: [], signals: [], calls: [], ...input }, [], day)
}

test('replay connects each of the four cases to evidence and a Polish draft without enabling delivery', () => {
  const rows = queue(demo)
  assert.deepEqual(rows.map(r => r.lane).sort(), ['alert', 'award', 'intent', 'retry'])
  for (const row of rows) {
    assert.equal(row.status, 'hold')
    assert.ok(row.reasons.length)
    assert.match(row.draft!.text, /^Dzień dobry,/)
    assert.ok((row.signal ?? row.call)!.evidence)
    assert.match((row.signal ?? row.call)!.url, /^https:\/\//)
    if (row.call) {
      assert.ok(row.draft!.text.includes(row.call.url))
      assert.ok(row.draft!.text.includes(row.call.deadline))
    }
  }
  assert.ok(rows.find(r => r.lane === 'award')!.draft!.text.includes(signed.applicationId!))
  assert.ok(rows.find(r => r.lane === 'intent')!.draft!.text.includes(plan.title))
  assert.equal(rows.find(r => r.lane === 'alert')!.call?.id, eurogrants.id)
})

test('a topic-specific reapplication wins over an earlier generic call and a duplicate client alert', () => {
  const broad = { ...erasmus, id: 'broad', topics: ['education'], deadline: '2027-01-05' }
  const school = profile.parse({ id: 'school', org: rejection.org, topics: ['higher-education'], audience: ['university'], alerts: true })
  const rows = queue({ clients: [school], signals: [rejection], calls: [broad, erasmus] })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].lane, 'retry')
  assert.equal(rows[0].call?.id, erasmus.id)
  assert.deepEqual(rows[0].matchedTopics, erasmus.topics)
  assert.ok(rows[0].draft!.text.includes(rejection.title))
  const [unmatched] = queue({ signals: [rejection], calls: [eurogrants] })
  assert.equal(unmatched.status, 'hold')
  assert.equal(unmatched.draft, null)
})

test('a revised decision replaces the rejection in either order, while a second application survives', () => {
  const appeal = { ...rejection, id: 'appeal', at: '2026-12-01', kind: 'selected' as const }
  const second = { ...rejection, id: 'second', applicationId: 'other' }
  for (const signals of [[appeal, rejection, second], [rejection, second, appeal]]) {
    const rows = queue({ signals, calls: [erasmus] })
    assert.equal(rows.length, 2)
    const selection = rows.find(row => row.signal?.applicationId === rejection.applicationId)!
    assert.equal(selection.signal?.id, 'appeal')
    assert.equal(selection.status, 'hold')
    assert.equal(selection.draft, null)
    assert.equal(rows.find(r => r.lane === 'retry')?.signal?.id, 'second')
  }
  const [ambiguous] = queue({ signals: [rejection, { ...appeal, at: rejection.at }], calls: [erasmus] })
  assert.equal(ambiguous.lane, 'monitor')
  assert.equal(ambiguous.draft, null)
})

test('a matching signature supersedes selection, stale awards and contextual evidence stay on hold', () => {
  const selected = { ...signed, id: 'selection', kind: 'selected' as const, at: '2026-10-10' }
  const rows = queue({ signals: [selected, signed, signed] })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].signal?.kind, 'signed')
  for (const s of [{ ...signed, at: '2024-01-02' }, { ...plan, expires: today },
    { ...plan, kind: 'context' as const }, { ...rejection, kind: 'reserve' as const }]) {
    const [row] = queue({ signals: [s], calls: [erasmus] })
    assert.equal(row.lane, 'monitor')
    assert.equal(row.draft, null)
  }
})

test('alerts require a topic, matching region and applicant, open window and an interested client', () => {
  const local = { ...eurogrants, regions: ['śląskie'], opens: today }
  const localClient = { ...client, region: 'śląskie' }
  for (const p of [client, { ...client, region: 'łódzkie' }, { ...localClient, audience: ['university'] },
    { ...localClient, topics: ['energy'] }, { ...localClient, alerts: false }, { ...localClient, permission: 'opted-out' as const }]) {
    assert.equal(queue({ clients: [p], calls: [local] }).length, 0)
  }
  for (const day of ['2026-12-18', eurogrants.deadline, '2027-04-01']) {
    assert.equal(queue({ clients: [localClient], calls: [local] }, day).length, 0)
  }
  const rows = queue({ clients: [localClient], calls: [local, local] })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].key, queue({ clients: [localClient], calls: [local] })[0].key)
  assert.throws(() => queue({ calls: [local, { ...local, deadline: '2027-05-01' }] }), /Conflicting/)
})

test('Warsaw date governs both winter and summer deadline cutoffs', () => {
  assert.equal(warsawDay(new Date('2027-03-08T23:00:00Z')), '2027-03-09')
  assert.equal(warsawDay(new Date('2027-06-01T22:00:00Z')), '2027-06-02')
})
