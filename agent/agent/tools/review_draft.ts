import { defineTool } from 'eve/tools'
import { always } from 'eve/tools/approval'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description: 'Reviewer preview of one Polish draft, preferring the saved GPT-6 Luna version when available. Use the current key and revision from inspect_lead. Approval covers this preview only. Never sends.',
  approval: always(),
  inputSchema: z.strictObject({
    key: z.string().regex(/^[0-9a-f]{20}$/),
    revision: z.string().regex(/^[0-9a-f]{20}$/),
  }),
  async execute(input, ctx) {
    requireAccess(ctx.session.auth.current, true)
    const { agentAction } = await import('../../../src/service.ts')
    return agentAction('draft', input)
  },
})
