import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { tempDir } from './temp-dir.ts'

const script = join(import.meta.dirname, '..', 'scripts', 'persistence.ts')

function probe(cwd: string, command: string, exit: number, directory?: string, now?: number) {
  // Mock only the check process's clock to exercise the exact boundary without aging evidence.
  const args = now === undefined ? [] : ['--import', 'data:text/javascript,Date.now=()=>'+now]
  const child = spawnSync(process.execPath, [...args, script, command, ...(directory ? [directory] : [])], {
    cwd, encoding: 'utf8',
    env: { WATERFLOW_STORAGE: 'cloud', WATERFLOW_WORKSPACE: 'other', WATERFLOW_DIR: join(cwd, 'other') },
  })
  assert.equal(child.status, exit, child.stdout + child.stderr)
  const result = JSON.parse(child.stdout)
  if (exit === 1) assert.equal(result.status, 'failed')
  return result
}

test('restart verifies isolated records and the default probe waits a full 24 hours', t => {
  const cwd = tempDir(t)
  const root = join(cwd, '.waterflow', 'persistence-probe')
  const start = probe(cwd, 'start', 0)
  assert.equal(start.restartVerified, true)
  assert.deepEqual(readdirSync(cwd), ['.waterflow'])
  assert.deepEqual(readdirSync(join(root, 'snapshots')).sort(), [
    'probe.followups.json', 'probe.icp.json', 'probe.json', 'probe.reviews.audit.jsonl', 'probe.sales.json',
  ])
  const baseline = readFileSync(join(root, 'start.json'), 'utf8')
  assert.equal(JSON.parse(baseline).sha256, start.sha256)
  assert.equal(probe(cwd, 'check', 2).status, 'pending')
  probe(cwd, 'start', 1)
  const deadline = Date.parse(start.startedAt) + 86_400_000
  assert.equal(Date.parse(start.eligibleAt), deadline)
  assert.equal(probe(cwd, 'check', 2, undefined, deadline - 1).elapsedMs, 86_399_999)
  const passed = probe(cwd, 'check', 0, undefined, deadline)
  assert.equal(passed.status, 'passed')
  assert.equal(passed.sha256, start.sha256)
  assert.equal(readFileSync(join(root, 'start.json'), 'utf8'), baseline)
})

test('missing or altered records fail even while the 24-hour check is pending', t => {
  const cwd = tempDir(t)
  const root = join(cwd, 'custom probe')
  probe(cwd, 'check', 1, root)
  assert.deepEqual(readdirSync(cwd), [])
  const start = probe(cwd, 'start', 0, root)
  const snapshots = join(root, 'snapshots')
  const file = join(snapshots, 'probe.followups.json')
  const original = readFileSync(file, 'utf8')
  writeFileSync(file, original.replace('Próba', 'Changed'))
  assert.match(probe(cwd, 'check', 1, root).error, /integrity/)
  writeFileSync(file, original)
  rmSync(join(snapshots, 'probe.json'))
  probe(cwd, 'check', 1, root, Date.parse(start.eligibleAt))
})

test('an altered timestamp cannot turn pending evidence into a pass', t => {
  const cwd = tempDir(t)
  probe(cwd, 'start', 0, cwd)
  const file = join(cwd, 'start.json')
  const start = JSON.parse(readFileSync(file, 'utf8'))
  start.startedAt = new Date(Date.parse(start.startedAt) - 86_400_000).toISOString()
  writeFileSync(file, JSON.stringify(start))
  probe(cwd, 'check', 1, cwd)
  writeFileSync(file, '{')
  probe(cwd, 'check', 1, cwd)
})
