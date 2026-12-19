import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Read one organization across the saved scan by name, Polish NIP, orgKey or lead key. Includes public contact candidates, grant evidence, call dates and next actions. Resolve multiple matches by orgKey. Follow nextPage with the same query.',
  inputSchema:z.strictObject({
    query:z.string().trim().min(1).max(240),
    page:z.int().min(1).max(100000).optional()
  }),
  async execute(input,ctx){
    requireAccess(ctx.session.auth.current)
    const { agentAction }=await import('../../../src/service.ts')
    return agentAction('organization',input)
  }
})
