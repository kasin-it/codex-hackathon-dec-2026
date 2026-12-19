import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Read one Polish SDR brief by lead key, including contacts, opportunity, holds and next step. Optional preparation contains saved GPT-6 Luna analysis and research sources. Verify claims against evidence. No email text or sending.',
  inputSchema:z.strictObject({key:z.string().regex(/^[0-9a-f]{20}$/)}),
  async execute(input,ctx){
    requireAccess(ctx.session.auth.current)
    const {agentAction}=await import('../../../src/service.ts')
    return agentAction('brief',input)
  }
})
