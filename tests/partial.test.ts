import test from 'node:test'
import assert from 'node:assert/strict'
import Excel from 'exceljs'
import { collect } from '../src/sources.ts'
import { scrapeIntent } from '../src/intent.ts'
import { scrapeCalls } from '../src/calls.ts'

test('collect reports missing feeds and keeps intact rows from the same adapters', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 19) })
  t.mock.method(console, 'error', () => {})
  const book = new Excel.Workbook()
  book.addWorksheet('Krajowe').addRows([
    ['Nazwa działania', 'Tryb naboru', 'Data rozpoczęcia', 'Data zakończenia', 'Grupa docelowa', 'Link do naboru'],
    ['Ścieżka SMART', 'konkurencyjny', '01.12.2026', '31.01.2027', 'MŚP', 'https://example.org/call'],
  ])
  const bytes = await book.xlsx.writeBuffer()
  t.mock.method(globalThis, 'fetch', async (url:string) => {
    if (url.endsWith('aktualne-nabory/')) return new Response('<a href="/wp-content/uploads/krajowe.xlsx">Krajowe</a>')
    if (url.endsWith('/krajowe.xlsx')) return new Response(bytes)
    if (url.includes('wp-json')) return Response.json([])
    if (url.endsWith('/kariera/')) return new Response('<h3><a href="https://bldg.pl/kariera/pm">PM</a><a href="https://bldg.pl/kariera/other">Other</a></h3>')
    if (url.endsWith('/pm/')) return new Response('<li class="elementor-icon-list-text">Rozliczanie projektów unijnych.</li>')
    return new Response(null, {status:503})
  })
  const {data,failed,counts} = await collect({signals:[],calls:[],clients:[]})
  assert.deepEqual(failed.sort(), ['calls.erasmus','calls.regional','decisions','intent.careers','intent.dabrowa','signed'])
  assert.equal(counts.calls,1)
  assert.equal(counts.intent,1)
  assert.equal(data.calls[0].title,'Ścieżka SMART')
  assert.equal(data.signals[0].org,'BLDG')
})

test('reports individual unavailable workbooks even after the Erasmus+ round ends', async t=>{
  t.mock.timers.enable({ apis:['Date'], now:Date.UTC(2028,0,1) })
  t.mock.method(globalThis, 'fetch', async (url:string) => {
    if (url.endsWith('aktualne-nabory/')) return new Response(
      '<a href="/wp-content/uploads/krajowe.xlsx">National</a><a href="/wp-content/uploads/regionalne.xlsx">Regional</a>')
    throw new Error('Workbook unavailable')
  })
  const failed:string[]=[]
  assert.deepEqual(await scrapeCalls(name=>failed.push(name)),[])
  assert.deepEqual(failed.sort(),['national','regional'])
  await assert.rejects(scrapeCalls(),/Workbook unavailable/)
})

test('all intent feed failures are named, direct callers still receive a rejection', async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}))
  const failed:string[]=[]
  assert.deepEqual(await scrapeIntent(name=>failed.push(name)),[])
  assert.deepEqual(failed.sort(),['careers','dabrowa','tarnow'])
  await assert.rejects(scrapeIntent(), /All intent sources failed/)
})
