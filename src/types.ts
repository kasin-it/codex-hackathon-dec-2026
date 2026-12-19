export type Signal = {
  id: string
  org: string
  kind: 'selected'|'signed'|'rejected'|'intent'|'context'|'reserve'
  title: string
  url: string
  evidence: string
  at?: string
  expires?: string
  nip?: string
  topics?: string[]
  applicationId?: string
}
export type Call = {
  id: string
  title: string
  url: string
  evidence: string
  deadline: string
  opens?: string
  topics: string[]
  audience?: string[]
  regions?: string[]
}
