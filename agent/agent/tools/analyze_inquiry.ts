import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { manualInquiry, manualQuery } from '../../../src/inbound/service.ts'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Analyze a user-supplied inquiry, match the sender domain and check public media for a matched organization. Does not read the mailbox, save the inquiry or send a response. Only request preview for an explicit reviewer request for a reply draft.',
  inputSchema:manualQuery.extend({preview:z.boolean().optional()}),
  approval:({toolInput})=>toolInput?.preview?'user-approval':'not-applicable',
  async execute({preview=false,...input},ctx){
    requireAccess(ctx.session.auth.current,preview)
    return manualInquiry(input,preview)
  }
})
