import type { Lead } from './pipeline.ts'

const categories = {
  contact: 'Kontakt',
  consent: 'Zgoda',
  verification: 'Weryfikacja',
  other: 'Inne warunki',
}
type Category = keyof typeof categories
type Rule = { group: Category, label: string, action: string }
const rules = new Map<string, Rule>([
  ['verify named contact, role and work email', {
    group:'contact', label:'Niepełne dane kontaktowe',
    action:'Potwierdź imię i nazwisko, rolę i służbowy adres e-mail. Zapisz w profilu źródło potwierdzające rolę.',
  }],
  ['no documented email permission for this purpose', {
    group:'consent', label:'Brak potwierdzenia zgody na ten cel',
    action:'Brakuje udokumentowanej zgody na taki e-mail. Jeśli ją masz, zapisz w profilu cel i odnośnik do potwierdzenia.',
  }],
  ['conflicting decision or identity', {
    group:'verification', label:'Sprzeczne dane',
    action:'Porównaj decyzje źródłowe, numer wniosku i NIP. Wyjaśnij rozbieżności przed kontaktem.',
  }],
  ['confirm signed agreement', {
    group:'verification', label:'Niepotwierdzona umowa',
    action:'Sprawdź w rejestrze, czy podpisano umowę. Poczekaj na sygnał o podpisaniu.',
  }],
  ['verify event date', {
    group:'verification', label:'Niepewna data',
    action:'Sprawdź w źródle datę zdarzenia. Uzupełnij brakującą datę lub poczekaj na zdarzenie.',
  }],
  ['verify applicant type', {
    group:'verification', label:'Nieznany typ wnioskodawcy',
    action:'Porównaj typ organizacji z regulaminem naboru i uzupełnij profil.',
  }],
  ['no matching open call', {
    group:'other', label:'Brak pasującego otwartego naboru',
    action:'Sprawdź temat i region w profilu. Poczekaj na otwarcie pasującego naboru.',
  }],
  ['no current actionable event', {
    group:'other', label:'Obserwacja',
    action:'Poczekaj na decyzję lub aktualny sygnał o planowanym wniosku.',
  }],
  ['pilot profile', {
    group:'other', label:'Profil pilotażowy',
    action:'Pilotaż bez wysyłki. Używaj tego profilu wyłącznie do testów.',
  }],
  ['opt-out', {
    group:'other', label:'Rezygnacja z kontaktu',
    action:'Organizacja zrezygnowała z kontaktu. Pozostaw ją na liście wykluczeń.',
  }],
  ['unknown', {
    group:'other', label:'Nierozpoznana blokada',
    action:'Sprawdź warunki kontaktu w zapisie skanu. Wstrzymaj wysyłkę do wyjaśnienia.',
  }],
])

export const blockerActions = Object.fromEntries([...rules].map(([key,rule])=>[key,rule.action]))

// Count each held signal once per group. An opt-out supersedes any missing contact or permission.
export function blockerSummary(rows: readonly Pick<Lead,'status'|'reasons'>[]) {
  const counts = new Map<string,number>()
  const totals = new Map<Category,number>()
  let held = 0
  for (const row of rows) {
    if (row.status !== 'hold') continue
    held++
    const reasons = row.reasons.includes('opt-out') ? ['opt-out'] : row.reasons
    const keys = new Set(reasons.map(key=>rules.has(key) ? key : 'unknown'))
    if (!keys.size) keys.add('unknown')
    const groups = new Set<Category>()
    for (const key of keys) {
      counts.set(key,(counts.get(key)??0)+1)
      groups.add(rules.get(key)!.group)
    }
    for (const group of groups) totals.set(group,(totals.get(group)??0)+1)
  }
  const groups = (Object.keys(categories) as Category[]).map(id=>({
    id,label:categories[id],count:totals.get(id)??0,
    items:[...rules].flatMap(([reason,rule])=>rule.group===id && counts.has(reason)
      ? [{reason,label:rule.label,count:counts.get(reason)!,action:rule.action}] : []),
  }))
  return {total:rows.length,held,review:rows.length-held,groups}
}
