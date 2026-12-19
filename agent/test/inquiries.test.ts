import test from 'node:test'
import assert from 'node:assert/strict'
import { z } from 'zod'
import research from '../agent/tools/research_company.ts'
import analyze from '../agent/tools/analyze_inquiry.ts'
import list from '../agent/tools/list_inquiries.ts'

test('inquiry and media tools require the current workspace and guard draft previews',async t=>{
  process.env.WATERFLOW_WORKSPACE='demo'
  process.env.WATERFLOW_DEMO='1'
  const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected request')})
  const caller=(role:string,workspace='demo')=>({session:{auth:{current:{authenticator:'waterflow',attributes:{role,workspace}}}}} as never)
  const analyst=caller('analyst'),reviewer=caller('reviewer'),other=caller('reviewer','other')
  const message={from:'fictional-sender@swps.pl',text:'Jak rozliczyć grant? confidential-message'}
  const company={query:'swps.pl'}
  await assert.rejects(async()=>research.execute(company,other),/authorized/)
  await assert.rejects(async()=>analyze.execute(message,other),/authorized/)
  await assert.rejects(async()=>list.execute({},other),/authorized/)
  assert.partialDeepStrictEqual(await research.execute(company,analyst),{status:'research',sendAllowed:false})
  assert.deepEqual(await list.execute({},analyst),{available:false,items:[]})
  const report=await analyze.execute(message,analyst)
  assert.partialDeepStrictEqual(report,{status:'review',intent:'reporting',sendAllowed:false})
  assert.doesNotMatch(JSON.stringify(report),/fictional-sender|confidential-message|"draft"/)
  assert.ok(analyze.approval&&list.approval)
  await assert.rejects(async()=>analyze.execute({...message,preview:true},analyst),/authorized/)
  await assert.rejects(async()=>list.execute({preview:true},analyst),/authorized/)
  await assert.rejects(async()=>list.execute({preview:true},reviewer),/inquiry id/)
  const preview=await analyze.execute({...message,preview:true},reviewer)
  z.object({previewOnly:z.literal(true),draft:z.object({text:z.string().min(1)})}).parse(preview)
  assert.equal(spy.mock.callCount(),0)
})
