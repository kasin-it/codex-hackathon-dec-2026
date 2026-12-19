import { validWorkspace } from '../../src/workspace.ts'
import { jwtVerify } from 'jose'
import type { AuthFn } from 'eve/channels/auth'

export const issuer = 'waterflow'
export const audience = 'waterflow-agent'
export { validWorkspace }

export function signingKey() {
  const secret = new TextEncoder().encode(process.env.WATERFLOW_JWT_SECRET?.trim())
  if (secret.length < 32) throw new Error('Configure a random WATERFLOW_JWT_SECRET of at least 32 bytes')
  return secret
}

export const authenticate: AuthFn<Request> = async request => {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  const workspace = process.env.WATERFLOW_WORKSPACE
  if (!token || !validWorkspace(workspace)) return null
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      issuer, audience, algorithms: ['HS256'], requiredClaims: ['sub', 'exp'],
    })
    const { sub, role } = payload
    if (typeof sub !== 'string' || !sub.trim() || payload.workspace !== workspace ||
        (role !== 'reviewer' && role !== 'analyst')) return null
    // Distinct Eve session membership after a role change, even for the same subject.
    return {
      authenticator: issuer, principalType: 'user',
      principalId: [workspace, role, sub].join(':'),
      attributes: { workspace, role },
    }
  } catch {
    return null
  }
}

export function requireAccess(principal: { authenticator?: string; attributes?: unknown } | null | undefined, review = false) {
  const attrs = principal?.attributes
  const workspace = process.env.WATERFLOW_WORKSPACE
  if (principal?.authenticator !== issuer || !validWorkspace(workspace) ||
      !attrs || typeof attrs !== 'object' || !('workspace' in attrs) || attrs.workspace !== workspace ||
      !('role' in attrs) || (attrs.role !== 'reviewer' && (review || attrs.role !== 'analyst'))) {
    throw new Error('This action requires an authorized Waterflow team member.')
  }
}
