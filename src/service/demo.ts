import { z } from 'zod'
import { agentAction } from '../service.ts'

if(process.env.WATERFLOW_DEMO!=='1')throw Error('Use WATERFLOW_DEMO=1 node src/service/demo.ts for the offline replay.')

const result = z.object({mode:z.literal('demo'),day:z.string(),lanes:z.record(z.string(),z.number())})
  .parse(await agentAction('scan',{}))
const {leads} = z.object({leads:z.array(z.object({key:z.string()}))})
  .parse(await agentAction('list',{}))
const examples = []
for(const {key} of leads){
  const show=z.looseObject({revision:z.string()}).parse(await agentAction('show',{key}))
  const {draft}=z.object({previewOnly:z.literal(true),draft:z.object({subject:z.string(),text:z.string()})})
    .parse(await agentAction('draft',{key,revision:show.revision}))
  examples.push({...show,draft})
}
console.log(JSON.stringify({...result,previewOnly:true,examples},null,2))
