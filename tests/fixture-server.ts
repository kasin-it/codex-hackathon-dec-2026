import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dashboardData, renderDashboard } from '../src/dashboard/render.ts'
import { buildQueue, inputSchema, warsawDay } from '../src/pipeline.ts'

// Never reuse the developer's mirror or its reviews for browser tests.
const root=mkdtempSync(join(tmpdir(),'waterflow-synthetic-'))
process.env.WATERFLOW_DIR=root
process.env.WATERFLOW_MIRROR='0'
process.env.WATERFLOW_STORAGE='local'
process.once('exit',()=>rmSync(root,{recursive:true,force:true}))
process.once('SIGTERM',()=>process.exit(0))
process.once('SIGINT',()=>process.exit(0))

const day=warsawDay()
const data=inputSchema.parse({
  signals:[
    {id:'decision:test',kind:'rejected',org:'Fundacja Próbna',title:'Warsztaty edukacyjne',
      topics:['education'],url:'https://example.test/results',at:day,evidence:'Wniosek niewybrany'},
    {id:'podcast:test',kind:'context',org:'Instytut Testowy',title:'Wywiad o raportach',
      url:'https://example.test/podcast',at:day,evidence:'Rozmowa o dokumentach'},
    {id:'job:test',kind:'context',org:'Firma Próbna',title:'Kierownik projektu grantowego',
      url:'https://example.test/job',at:day,evidence:'Doświadczenie w rozliczaniu dotacji'}
  ],
  calls:[{id:'call:test',title:'Kolejny nabór edukacyjny',topics:['education'],deadline:'2099-12-01',
    url:'https://example.test/call',evidence:'Wymagany plan projektu'}]
})
const rows=buildQueue(data,[],day)
const view=dashboardData({mode:'demo',day,created:new Date().toISOString(),failed:[],counts:{},
  rows,data},false,undefined,true)
writeFileSync(join(root,'dashboard.html'),renderDashboard(view),{mode:0o600})
await import('../src/dashboard/server.ts')
