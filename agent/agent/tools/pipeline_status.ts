import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Read scan progress, overlapping contact hold counts and next steps, delivery attempts, directory coverage, Zynt results and Resend setup. Does not scan, send mail or spend credits.',
  inputSchema:z.strictObject({}),
  async execute(_,ctx){
    requireAccess(ctx.session.auth.current)
    const demo=process.env.WATERFLOW_DEMO==='1'
    const {readQueue}=await import('../../../src/service.ts')
    const {blockerSummary}=await import('../../../src/blockers.ts')
    const {organizationRows}=await import('../../../src/dashboard/organizations.ts')
    try{
      const data=await readQueue(demo)
      if(!data)return {saved:false}
      const blockers=blockerSummary(organizationRows(data.rows,data.data.clients).map(e=>e.row))
      if(demo)return {mode:'demo',sending:false,blockers}
      return {saved:true,created:data.created,changedLeads:data.changedKeys?.length??0,counts:data.counts,activity:data.activity,
        warnings:data.failed,reviewable:blockers.review,blockers,attemptedLeads:data.attempts?.size??0,
        delivery:'Chat cannot send. Check the shared ledger before authorizing delivery.'}
    }catch{throw Error('Could not read the latest scan.')}
  }
})
