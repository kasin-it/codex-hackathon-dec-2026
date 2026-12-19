import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description: 'List saved candidates. Filter by award, retry, intent, alert, monitor, jobs, zynt, loopster, podcasts, contacts, bettercontact or an organization, project or ID.',
  inputSchema: z.strictObject({ query: z.string().trim().max(120).optional() }),
  async execute(input, ctx) {
    requireAccess(ctx.session.auth.current)
    const { agentAction } = await import('../../../src/service.ts')
    return agentAction('list', input)
  },
})
