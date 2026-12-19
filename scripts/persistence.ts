import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { loadBatch, saveBatch } from '../src/storage.ts'
import { currentSnapshot, reviewEndpoint } from '../src/dashboard/reviews.ts'
import { followupEndpoint } from '../src/dashboard/followups.ts'
import { salesEndpoint } from '../src/dashboard/sales.ts'
import { icpEndpoint } from '../src/dashboard/icp-store.ts'
import { defaultIcp } from '../src/dashboard/icp.ts'

const dayMs = 86_400_000
const endpoints = { reviews: reviewEndpoint, followups: followupEndpoint, sales: salesEndpoint, icp: icpEndpoint }
const baseline = z.strictObject({
  startedAt: z.iso.datetime(), writerPid: z.int().positive(), restartVerified: z.literal(true),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
})

// Exercise the application's request handlers in memory. No server or network is involved.
async function request(name: keyof typeof endpoints, body?: object) {
  const origin = 'https://probe.invalid'
  const response = await endpoints[name](new Request(origin + '/dashboard/' + name, body && {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  }))
  if (!response.ok) throw Error(name + ' returned ' + response.status)
  return response.json()
}

async function writeProbe() {
  const created = new Date().toISOString()
  const day = created.slice(0, 10)
  const signal = { id: randomUUID(), org: 'Próba Łódź', kind: 'signed', title: 'Test',
    url: 'https://probe.invalid', evidence: 'Synthetic record', at: day, topics: ['rd'] }
  const batch = { version: 1, created, day, signals: [signal], calls: [], counts: { signals: 1 } }
  await saveBatch(batch)
  const row = (await currentSnapshot())?.rows[0]
  if (!row) throw Error('Missing probe signal')
  const identity = { key: row.key, revision: row.revision }
  const { review } = await request('reviews', { ...identity, decision: 'accepted', actor: 'probe', reason: 'Synthetic restart check' })
  const { followup } = await request('followups', { ...identity, due: day, note: 'Próba' })
  const { event } = await request('sales', { ...identity, stage: 'contact', reason: null })
  const { settings } = await request('icp', { ...defaultIcp, description: 'Próba' })
  return { batch, reviews: [review], followups: [followup], events: [event], settings }
}

async function readProbe() {
  return {
    batch: await loadBatch(),
    reviews: (await request('reviews')).reviews,
    followups: (await request('followups')).followups,
    events: (await request('sales')).events,
    settings: (await request('icp')).settings,
  }
}

function digest(startedAt: string, writerPid: number, records: unknown) {
  return createHash('sha256').update(JSON.stringify([startedAt, writerPid, records])).digest('hex')
}

async function run() {
  const [command, directory = '.waterflow/persistence-probe', ...extra] = process.argv.slice(2)
  if (extra.length || !directory.trim() || !['start', 'check', '_write'].includes(command))
    throw Error('Usage: node scripts/persistence.ts start|check [directory]')
  const root = resolve(directory)
  if (root !== root.trim()) throw Error('Probe path must not end in whitespace')
  const file = join(root, 'start.json')
  process.env.WATERFLOW_STORAGE = 'local'
  process.env.WATERFLOW_WORKSPACE = 'probe'
  process.env.WATERFLOW_DIR = root
  if (command === '_write') {
    // Exclusive creation prevents concurrent starts from sharing any records.
    mkdirSync(join(root, 'snapshots'), { mode: 0o700 })
    return writeProbe()
  }
  if (command === 'start') {
    mkdirSync(root, { recursive: true, mode: 0o700 })
    if (readdirSync(root).length) throw Error('Use an empty probe directory to preserve existing evidence')
    const writer = spawnSync(process.execPath, [import.meta.filename, '_write', root], { encoding: 'utf8' })
    if (writer.error) throw writer.error
    if (!writer.stdout) throw Error('Probe writer failed to return records')
    const expected = JSON.parse(writer.stdout)
    if (writer.status !== 0) throw Error(expected.error ?? 'Probe writer failed')
    const records = await readProbe()
    if (!isDeepStrictEqual(records, expected)) throw Error('Records changed after writer exit')
    const startedAt = new Date().toISOString()
    const result = { startedAt, writerPid: writer.pid, restartVerified: true, sha256: digest(startedAt, writer.pid, records) }
    writeFileSync(file, JSON.stringify(result) + '\n', { flag: 'wx', mode: 0o600 })
    return { ...result, status: 'started', eligibleAt: new Date(Date.parse(startedAt) + dayMs).toISOString() }
  }
  const result = baseline.parse(JSON.parse(readFileSync(file, 'utf8')))
  const { startedAt, writerPid, sha256 } = result
  const now = Date.now()
  const elapsedMs = now - Date.parse(startedAt)
  if (elapsedMs < 0) throw Error('Probe start is in the future')
  if (digest(startedAt, writerPid, await readProbe()) !== sha256) throw Error('Probe integrity check failed')
  const pending = elapsedMs < dayMs
  process.exitCode = pending ? 2 : 0
  return { ...result, status: pending ? 'pending' : 'passed', elapsedMs,
    checkedAt: new Date(now).toISOString(), eligibleAt: new Date(Date.parse(startedAt) + dayMs).toISOString() }
}

try {
  console.log(JSON.stringify(await run()))
} catch (error) {
  console.log(JSON.stringify({ status: 'failed', error: error instanceof Error ? error.message : String(error) }))
  process.exitCode = 1
}
