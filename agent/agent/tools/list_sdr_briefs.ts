import { defineTool } from 'eve/tools'
import { requireAccess } from '../../lib/auth.ts'
import { briefFilters } from '../../../src/sdr-queue.ts'

export default defineTool({
  description:'Read up to five SDR briefs. Defaults to new or changed leads from the last scan. Use since for changes across days. For all current briefs with saved GPT-6 Luna analysis, use scope=all and preparedOnly=true. Pass nextPage as page.',
  inputSchema:briefFilters,
  async execute(input,ctx){
    requireAccess(ctx.session.auth.current)
    const {agentAction}=await import('../../../src/service.ts')
    return agentAction('briefs',input)
  }
})
