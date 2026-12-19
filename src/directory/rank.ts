import type { Contact } from '../pipeline.ts'

export function isNamedStaff(name:string) {
  return /^\p{Lu}\p{Ll}+(?: \p{Lu}\p{Ll}+){1,2}(?:-\p{Lu}\p{Ll}+)?$/u.test(name)
    && !/^(?:biuro|kontakt|sekretariat|centrala|company|dział|zespół|centrum|kierownik|dyrektor) /iu.test(name)
}

function priority({contact,role}:Contact) {
  if(!isNamedStaff(contact))return 5
  if(/rekrut|recruit|kadr|rzecznik|prelegent/iu.test(role))return 6
  if(/^(?:prezes zarządu|wspólniczka, członek zarządu|partner w grupie innology)/iu.test(role))return 0
  if(!/projekt|grant|obsługi badań|dotacj|fundusz/iu.test(role))return 4
  if(/^(?:dyrektor|kierownik|head of|director)/iu.test(role))return 0
  if(/zastępca|koordynator|coordinator|manager/iu.test(role))return 1
  return 2
}

// Ranking affects the SDR's reading order only. A candidate is never a verified channel.
export function rankContacts(rows:Contact[]):Contact[] {
  return rows.toSorted((a,b)=>priority(a)-priority(b)||Number(!!b.email)-Number(!!a.email)
    ||Number(!!b.phone)-Number(!!a.phone))
}
