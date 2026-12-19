import { z } from 'zod'
import { signalSchema, warsawDay, digest } from './pipeline.ts'
import type { Signal } from './types.ts'
import { scrapeLoopster } from './loopster.ts'
import { remaining, type Pilot } from './pilot.ts'

const savedJobs=z.object({signals:z.array(signalSchema)})

export async function automateJobs(existing:Signal[],pilot:Pilot,scheduled:boolean,
  search=scrapeLoopster,now=new Date()){
  const today=warsawDay(now)
  const entries=await pilot.history('loopster')
  const seen=new Set(existing.flatMap(s=>[s.id,s.url]))
  const earliest=warsawDay(new Date(now.getTime()-90*86400000))
  const signals:Signal[]=[]
  for(const entry of entries){
    const saved=savedJobs.safeParse(entry.result)
    if(!saved.success)continue
    for(const s of saved.data.signals){
      if(!s.id.startsWith('job:loopster:')||!s.at||s.at<earliest||s.expires&&s.expires<=today||seen.has(s.id)||seen.has(s.url))continue
      signals.push(s)
      seen.add(s.id)
      seen.add(s.url)
    }
  }
  let available=0, left=remaining('loopster',entries)
  let warning=entries.some(e=>!e.result)
  try{
    const previous=entries.find(e=>e.result)
    const since=previous?.reserved
    const check=await search({limit:0,since,now})
    if(check.mode==='disabled')warning=true
    available=check.approximateTotal
    const size=Math.min(left,check.left??0,available,previous?5:10)
    if(scheduled&&size>0&&!entries.some(e=>e.operation===digest(today))&&await pilot.reserve('loopster',today,size)){
      left-=size
      const result=await search({limit:size,since,now,existing:[...existing,...signals]})
      await pilot.save('loopster',today,result)
      signals.push(...result.signals)
    }
  }catch{warning=true}
  return {signals,available,left,warning}
}
