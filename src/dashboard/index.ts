import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { writeAtomic } from '../atomic-file.ts'
import { receipt } from '../delivery.ts'
import { dashboardData, renderDashboard, type Queue } from './render.ts'

export function writeDashboard(root:string, batch:Queue, outdated=false) {
  const data=dashboardData(batch,outdated,row=>existsSync(receipt(root,row)))
  const target=join(root,batch.mode==='demo'?'dashboard-demo.html':'dashboard.html')
  writeAtomic(target,renderDashboard(data))
  return target
}
