import { defineTool } from 'eve/tools'
import { requireAccess } from '../../lib/auth.ts'
import { briefFilters } from '../../../src/sdr-queue.ts'

export default defineTool({
  description:'Get five SDR briefs for new or changed leads from the last scan. Use since for a date range, scope=all to include all current leads. Follow nextPage.',
  inputSchema:briefFilters,
  async execute(input,ctx){
    requireAccess(ctx.session.auth.current)
    const {agentAction}=await import('../../../src/service.ts')
    return agentAction('briefs',input)
  }
})
