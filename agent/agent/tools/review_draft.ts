import { defineTool } from 'eve/tools'
import { always } from 'eve/tools/approval'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description: 'Review one saved Polish draft. Use the exact key and revision from inspect_lead. Approval permits this preview only. Never sends.',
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
