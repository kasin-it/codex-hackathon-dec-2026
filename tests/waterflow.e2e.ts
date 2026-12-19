import { test, expect } from 'e2e'

test.describe('Waterflow SDR',()=>{
  const project='Warsztaty edukacyjne'
  const org='Fundacja Próbna'

  test('the graph opens only the filtered queue, then a linked brief and a read-only email',async({app,screen})=>{
    await app.open('/dashboard')
    const retry=screen.getByRole('link',/^Nie dostał dotacji/)
    await expect(retry).toBeVisible()
    await expect(screen.getByRole('searchbox','Szukaj sygnałów')).not.toBeVisible()
    await retry.tap()
    await expect(screen.getByRole('button','Bez dotacji · 1')).toBeVisible()
    await expect(screen.getByRole('button','Wywiad o raportach')).not.toBeVisible()
    await screen.getByRole('button',project).tap()
    await expect(screen.getByRole('heading',org)).toBeVisible()
    await screen.getByRole('link','Zobacz szkic maila').tap()

    await expect(screen.getByRole('heading','Kolejna możliwość finansowania')).toBeVisible()
    await expect(screen.getByText('Tylko podgląd · wysyłka wyłączona')).toBeVisible()
    await expect(screen.getByRole('button','Kopiuj szkic')).toBeVisible()
    await expect(screen.getByRole('button',/Wyślij/)).toHaveCount(0)
  })

  test('the podcast filter opens a research signal with a contact hold',async({app,screen})=>{
    await app.open('/dashboard/instrukcja')
    await screen.getByRole('link',/^Podcasty z ostatniego skanu/).tap()
    await screen.getByRole('button','Wywiad o raportach').tap()

    await expect(screen.getByRole('heading','Instytut Testowy')).toBeVisible()
    await expect(screen.getByText('Kontakt wstrzymany')).toBeVisible()
  })

  test('qualification persists across page loads and undo restores the signal',async({app,screen})=>{
    const route='/dashboard/sygnaly?filtr=pm'
    await app.open(route)
    await screen.getByRole('button','Akceptuj').tap()
    await screen.getByPlaceholder('Imię lub identyfikator').fill('Ada')
    await screen.getByPlaceholder('Co przesądziło o decyzji?').fill('Potwierdzono ofertę')
    await screen.getByRole('button','Zapisz decyzję').tap()
    await expect(screen.getByRole('button','Cofnij akceptację')).toBeVisible()
    await app.open('/dashboard/leady')
    await expect(screen.getByRole('heading','Firma Próbna')).toBeVisible()
    await screen.getByRole('link','Historia i CRM').tap()
    await expect(screen.getByText('Akceptacja sygnału')).toBeVisible()
    await screen.getByRole('link','Wróć do briefu').tap()
    await screen.getByRole('button','Cofnij akceptację').tap()
    await screen.getByText('Historia decyzji').tap()
    await expect(screen.getByText('Ada · Potwierdzono ofertę')).toBeVisible()
    await screen.getByPlaceholder('Imię lub identyfikator').fill('Ada')
    await screen.getByPlaceholder('Co przesądziło o decyzji?').fill('Wymaga ponownego sprawdzenia')
    await screen.getByRole('button','Zapisz decyzję').tap()

    await expect(screen.getByRole('button','Kierownik projektu grantowego')).toBeVisible()
  })

  test('provider inventory remains visible when a demo has no usage metrics',async({app,screen})=>{
    await app.open('/dashboard/narzedzia')
    for(const name of ['Zynt','Loopster','BetterContact','Resend','E2E.com i Playwright'])
      await expect(screen.getByRole('heading',name)).toBeVisible()
  })

  test('a dated internal reminder opens in the agenda and can be completed',async({app,screen})=>{
    const note='Sprawdź regulamin konkursu'
    await app.open('/dashboard/sygnaly?filtr=niedostal')
    await screen.getByRole('button',project).tap()
    await screen.getByRole('button','Zaplanuj follow-up').tap()
    await screen.getByPlaceholder('Co chcesz sprawdzić?').fill(note)
    await screen.getByRole('button','Zapisz przypomnienie').tap()
    await expect(screen.getByRole('button','Edytuj follow-up')).toBeVisible()
    await app.open('/dashboard/przypomnienia')
    await expect(screen.getByText(note)).toBeVisible()
    await screen.getByRole('button','Wykonane').tap()

    await expect(screen.getByText(note)).not.toBeVisible()
  })
})

test('archive a pending signal from its brief, reload and restore it from the table',async({app,screen})=>{
  const project='Wywiad o raportach'
  await app.open('/dashboard/sygnaly?filtr=podcasts')
  await screen.getByRole('button',project).tap()
  await screen.getByRole('button','Archiwizuj sygnał').tap()
  await screen.getByPlaceholder('Imię lub identyfikator').fill('Ada')
  await screen.getByPlaceholder('Co przesądziło o decyzji?').fill('Poza zakresem')
  await screen.getByRole('button','Zapisz decyzję').tap()
  await expect(screen.getByRole('button','Archiwum · 1')).toBeVisible()
  await app.open('/dashboard/sygnaly')
  await expect(screen.getByRole('button','Archiwum · 1')).toBeVisible()
  await expect(screen.getByRole('button',project)).not.toBeVisible()
  await screen.getByRole('button','Archiwum · 1').tap()
  await expect(screen.getByRole('button',project)).toBeVisible()
  await screen.getByRole('button','Przywróć').tap()
  await screen.getByPlaceholder('Imię lub identyfikator').fill('Ada')
  await screen.getByPlaceholder('Co przesądziło o decyzji?').fill('Ponowna ocena')
  await screen.getByRole('button','Zapisz decyzję').tap()
  await expect(screen.getByRole('button','Archiwum · 0')).toBeVisible()
  await screen.getByRole('button',/^Wszystkie ·/).tap()
  await expect(screen.getByRole('button',project)).toBeVisible()
})
