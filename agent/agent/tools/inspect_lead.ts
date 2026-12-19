import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description: 'Inspect one saved lead by key, including evidence, hold reasons, next action and revision.',
  inputSchema: z.strictObject({ key: z.string().regex(/^[0-9a-f]{20}$/) }),
  async execute(input, ctx) {
    requireAccess(ctx.session.auth.current)
    const { agentAction } = await import('../../../src/service.ts')
    return agentAction('show', input)
  },
})
