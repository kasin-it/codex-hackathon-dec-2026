export const normalize = (text:string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

export type Organization = {org:string,nip?:string}
export const matchesOrg = (a:Organization,b:Organization) =>
  a.nip && b.nip ? a.nip===b.nip : normalize(a.org)===normalize(b.org)
