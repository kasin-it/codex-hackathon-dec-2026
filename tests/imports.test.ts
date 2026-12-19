import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { importSignals, importContacts } from '../src/imports/index.ts'
import { loadInput } from '../src/sources.ts'
import { inputSchema } from '../src/pipeline.ts'

const fixture=(file:string)=>readFileSync(new URL('../src/imports/fixtures/'+file,import.meta.url),'utf8')
const csv=fixture('signals.csv')
const contacts=fixture('contacts.csv')
const [header,job,quote]=csv.trim().split('\n')

test('Zynt intake preserves attributed evidence, demotes vague claims and never imports decisions',()=>{
  const {signals}=importSignals('\ufeff'+csv+job+'\n','zynt')
  assert.deepEqual(signals.map(s=>s.kind),['context','intent'])
  assert.match(signals[1].evidence,/zynt · Anna Demo \[05:50\] Przygotowujemy/)
  assert.equal(importSignals(csv.replace('Przygotowujemy','Czy przygotowujemy'),'zynt').signals[1].kind,'context')
  assert.throws(()=>importSignals(csv.replace('transcript','signed'),'zynt'),/type/)
  assert.throws(()=>importSignals(csv+'\n'+quote.replace('Przygotowujemy','Nie przygotowujemy'),'zynt'),/conflicting/)
  assert.throws(()=>importSignals(csv,'bettercontact'))
})

test('rejects invalid source details and ambiguous mappings',()=>{
  for(const [field,bad] of [
    ['Firma Demo',' '],['2026-01-03','2025-02-29'],['2026-01-03','2999-12-01'],['05:50','05:99'],
    ['https://example.org','ftp://example.org'],['https://example.org','https://me:password@example.org'],
    ['Anna Demo',''],['Przygotowujemy wniosek o grant na kształcenie dorosłych.','']
  ]) assert.throws(()=>importSignals(csv.replace(field,bad),'zynt'))
  assert.throws(()=>importSignals(csv,'zynt',{title:'org'}),/own CSV column/)
  assert.throws(()=>importSignals(csv,'zynt',{title:'headline'}),/Missing mapped/)
  assert.throws(()=>importSignals(csv.replace('title','org'),'zynt'),/Duplicate CSV header/)
  assert.deepEqual(importSignals([header,job.replace('rozliczanie projektów unijnych','obsługa klienta')].join('\n'),'zynt').signals,[])
})

test('Loopster CSV maps to valid WATERFLOW_INPUT and preserves no customer permissions',t=>{
  const file=join(mkdtempSync(join(tmpdir(),'wf-import-')),'input.json')
  t.after(()=>rmSync(join(file,'..'),{recursive:true,force:true}))
  const output=execFileSync(process.execPath,['src/imports/cli.ts','signals','loopster','src/imports/fixtures/loopster.csv','src/imports/fixtures/loopster.mapping.json'])
  writeFileSync(file,output)
  const data=loadInput(file)
  assert.equal(data.signals[0].kind,'context')
  assert.equal(data.signals[0].org,'Firma Demo')
  assert.match(data.signals[0].evidence,/^loopster/)
  assert.equal(data.clients.length,0)
})

test('contact imports accept only verified named candidates and strip untrusted consent fields',()=>{
  const input='org,name,email,status,date,permission\n'+
    'A,Jan Demo,jan@example.org,verified,2026-01-01,granted\n'+
    'B,Ola Demo,ola@example.org,catch_all_safe,2026-01-02,granted\n'+
    'C,Ala Demo,,not_found,2026-01-02,granted\n'+
    'D,Team,office@example.org,true,2026-01-02,granted\n'
  const result=importContacts(input,'bettercontact')
  assert.deepEqual(result,{candidates:[{org:'A',name:'Jan Demo',email:'jan@example.org',provider:'bettercontact',checkedOn:'2026-01-01'}]})
  assert.equal(inputSchema.safeParse(result).success,false)
  assert.equal(importContacts(contacts.replace('status','emailStatus').replace('verified','deliverable'),'loopster',{status:'emailStatus'}).candidates.length,1)
  assert.throws(()=>importContacts(contacts.replace('jan@example.org','bad'),'bettercontact'),/email/)
  assert.throws(()=>importContacts(contacts+'Firma Demo,Jan Demo,other@example.org,verified,2026-01-03','bettercontact'),/conflicting/)
  assert.throws(()=>importContacts(contacts,'zynt'))
})
