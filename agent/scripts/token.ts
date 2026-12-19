import { SignJWT } from 'jose'
import { audience, issuer, signingKey, validWorkspace } from '../lib/auth.ts'

const [subject, role] = process.argv.slice(2)
const workspace = process.env.WATERFLOW_WORKSPACE
if (!subject?.trim() || !validWorkspace(workspace) || (role !== 'analyst' && role !== 'reviewer')) {
  throw new Error('Set WATERFLOW_WORKSPACE and use node scripts/token.ts <user-id> analyst|reviewer')
}
const token = await new SignJWT({ workspace, role }).setProtectedHeader({ alg: 'HS256' })
  .setSubject(subject).setIssuer(issuer).setAudience(audience)
  .setIssuedAt().setExpirationTime('30m').sign(signingKey())
process.stdout.write(token)
