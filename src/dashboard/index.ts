import { existsSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { receipt } from '../delivery.ts'
import { dashboardData, renderDashboard, type Queue } from './render.ts'

export function writeDashboard(root:string, batch:Queue, outdated=false) {
  const data=dashboardData(batch,outdated,row=>existsSync(receipt(root,row)))
  const target=join(root,batch.mode==='demo'?'dashboard-demo.html':'dashboard.html')
  const tmp=target+'.'+randomUUID()
  try{
    writeFileSync(tmp,renderDashboard(data),{mode:0o600,flag:'wx'})
    renameSync(tmp,target)
  }finally{rmSync(tmp,{force:true})}
  return target
}
