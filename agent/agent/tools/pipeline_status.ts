import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Read the latest scan progress, public directory coverage, Zynt results and Resend setup. Does not scan, send mail or spend credits.',
  inputSchema:z.strictObject({}),
  async execute(_,ctx){
    requireAccess(ctx.session.auth.current)
    if(process.env.WATERFLOW_DEMO==='1')return {mode:'demo',sending:false}
    const {dashboardQueue}=await import('../../../src/service.ts')
    try{
      const data=await dashboardQueue()
      if(!data)return {saved:false}
      return {saved:true,created:data.created,changedLeads:data.changedKeys?.length??0,counts:data.counts,activity:data.activity,
        warnings:data.failed,reviewable:data.rows.filter(r=>r.status==='review').length,
        delivery:'manual CLI only'}
    }catch{throw Error('Could not read the latest scan.')}
  }
})
