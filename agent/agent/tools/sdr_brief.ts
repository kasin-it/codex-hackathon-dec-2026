import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Prepare a Polish SDR brief for one lead key with sources, opportunity, public contacts, questions, next step and holds. Internal use only.',
  inputSchema:z.strictObject({key:z.string().regex(/^[0-9a-f]{20}$/)}),
  async execute(input,ctx){
    requireAccess(ctx.session.auth.current)
    const {agentAction}=await import('../../../src/service.ts')
    return agentAction('brief',input)
  }
})
