import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { scan } from '../../lib/scan.ts'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description: 'Refresh official public sources against this team’s configured client interests. Only on explicit refresh requests.',
  inputSchema: z.strictObject({}),
  async execute(_, ctx) {
    requireAccess(ctx.session.auth.current)
    return scan()
  },
})
