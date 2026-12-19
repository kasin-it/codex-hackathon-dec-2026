import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sourceReport } from '../src/source-report.ts'

const day = '2026-12-19'
const decision = {
  id:'app', kind:'selected', at:'2026-04-15', org:'SecretOrg', title:'SecretTitle', evidence:'SecretEvidence',
  url:'https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110#page=1',
}
const call = {
  id:'test', title:'SecretTitle', deadline:'2027-01-01', topics:['rd'], url:'https://secret.test/',
  evidence:'https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/krajowe.xlsx | sheet',
}
const batch = {
  mode:'live', day, created:day+'T13:16:57.500Z', scanId:'first', failed:[],
  counts:{decisions:1, signed:0, calls:1, intent:0},
  data:{signals:[decision], calls:[call]},
}

test('only automatic records count, even if an import repeats a valid source URL',()=>{
  const text=sourceReport({...batch,data:{
    signals:[decision,decision],calls:[call,call],clients:[{email:'secret@example.org'}],
  }},day)
  assert.match(text,/Ścieżka SMART.*\| 1 \| 1 \| 0 \| 0 \| Pobrano/)
  assert.match(text,/Nabory krajowe.*\| 1 \|/)
  assert.match(text,/1 z 1/)
  assert.match(text,/Starsze sygnały — 1\./)
  assert.doesNotMatch(text,/secret/i)
  assert.throws(()=>sourceReport({...batch,mode:'offline'}))
  assert.throws(()=>sourceReport({...batch,counts:{intent:2}}),/Niespójne/)
})

test('old, empty, missing and failed sources are distinct, with links restricted to official URLs',()=>{
  const text=sourceReport({...batch,failed:['calls.regional','intent.careers'],
    counts:{calls:1,intent:1,signed:0},data:{
      signals:[{...decision,kind:'context',url:'https://bldg.pl/kariera/test/?secret=1'}],
      calls:[{...call,opens:'2026-12-30',evidence:'https://secret.test/krajowe.xlsx'}],
    }},'2026-12-20')
  assert.match(text,/Skan z innego dnia/)
  assert.match(text,/SMART.*Brak pomiaru/)
  assert.match(text,/Powiat Tarnowski.*Brak wyników/)
  assert.match(text,/regionalne.*Błąd pobrania/)
  assert.match(text,/0 z 1/)
  assert.doesNotMatch(text,/secret/i)
})

test('CLI reports the newest partial scan and flags a later interrupted run',t=>{
  const dir=mkdtempSync(join(tmpdir(),'waterflow-sources-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const run=()=>execFileSync(process.execPath,['src/source-report.ts'],{
    encoding:'utf8', env:{WATERFLOW_DIR:dir},
  })
  writeFileSync(join(dir,'current.json'),JSON.stringify(batch))
  writeFileSync(join(dir,'partial.json'),JSON.stringify({...batch,scanId:'second',failed:['intent.tarnow']}))
  writeFileSync(join(dir,'latest-live-run'),'second')
  assert.match(run(),/Powiat Tarnowski.*Błąd pobrania/)
  writeFileSync(join(dir,'latest-live-run'),'third')
  const text=run()
  assert.match(text,/Nowszy skan nie zapisał wyniku/)
  assert.doesNotMatch(text,/Powiat Tarnowski.*Błąd pobrania/)
})
