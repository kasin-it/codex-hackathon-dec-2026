import { defineTool } from 'eve/tools'
import { companyQuery, researchCompany } from '../../../src/inbound/service.ts'
import { requireAccess } from '../../lib/auth.ts'

export default defineTool({
  description:'Search podcasts and videos, check recent official news for supported organizations and read saved evidence. Use an organization key, name, NIP or domain. Set publicName only for a verified public organization name outside the scan. A mention alone proves no affiliation or funding.',
  inputSchema:companyQuery,
  async execute(input,ctx){
    requireAccess(ctx.session.auth.current)
    return researchCompany(input)
  }
})
