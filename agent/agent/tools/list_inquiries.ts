import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { inboxQuery, inquiries } from '../../../src/inbound/service.ts'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Read five saved inquiry summaries or retrieve one analysis by id. This never accesses the mailbox. Only request preview with a specific id when the reviewer explicitly asks for a reply draft.',
  inputSchema:inboxQuery.extend({preview:z.boolean().optional()}),
  approval:({toolInput})=>toolInput?.preview?'user-approval':'not-applicable',
  async execute({preview=false,...input},ctx){
    requireAccess(ctx.session.auth.current,preview)
    if(preview&&!input.id)throw Error('Choose an inquiry id to preview a reply.')
    return inquiries(input,preview)
  }
})
