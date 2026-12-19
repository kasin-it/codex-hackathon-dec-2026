# Waterflow · wyniki z 19 grudnia 2026

**251 z 251 testów przeszło lokalnie** na Node.js 26.8.1. Obie kontrole TypeScript i kompilacja agenta zakończyły się powodzeniem. [Pełna lista wyników](test-run-2026-12-19.txt) zawiera nazwy i czasy testów.

| Zestaw | Wynik |
| --- | ---: |
| Aplikacja i integracje | 203/203 |
| Playwright | 31/31 |
| Scenariusze Waterflow na komputerze i telefonie | 10/10 |
| Agent, uprawnienia i HTTP | 7/7 |

Uruchomienie `npm run test:report` zapisało siedem logów i plik `results.json` w lokalnym katalogu `test-reports/2026-12-19T16-00-51.699Z/`. Kolejne uruchomienia mają osobne katalogi. CI przechowuje artefakty przez 30 dni. Testy wyścigu CLI i harmonogramu korzystają z symulowanego transportu Neon. Nie zmieniano produkcyjnej bazy.

## Sygnał i kontrolowana wysyłka

1. Skan z 19 grudnia zawierał umowę INTERMAG z 16 października 2026, numer `FENG.01.01-IP.02-0261/26`, wiersz 32294 [publicznego rejestru](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx).
2. Sygnał `5fc014b36c8e9d4b460f` pozostał wstrzymany w kolejce. Brakowało zweryfikowanego kontaktu i udokumentowanej zgody. Izolowany profil symulatora spełnił oba warunki tylko dla adresu testowego.
3. Po sprawdzeniu podglądu agent uruchomił `--approve-test` dla wersji `9fda478bbd0392bcbf01` o temacie „Dokumenty do pierwszego raportu”. Lokalny zapis zawiera nazwę konta systemowego, czas, powód i treść.
4. O 16:56 czasu polskiego Resend przyjął jedną wiadomość do `delivered@resend.dev`. Status `accepted` potwierdza przyjęcie przez dostawcę. Nikt w INTERMAG nie był adresatem. Polecenie `npm run demo:delivery -- --receipt` pokazuje zapis bez kolejnej wysyłki.

## Blokady i źródła

Skan zawierał 1699 wstrzymanych sygnałów. Dane kontaktowe wymagały potwierdzenia w 1699 przypadkach, zgoda w 344, dodatkowa weryfikacja w 264, a pozostałe warunki w 1356. Grupy się nakładają. Rozwiń „Blokady kontaktu” na grafie lub uruchom `npm run gtm -- blockers`.

Odczyt trzech publicznych PDF-ów zwrócił 386 decyzji. Parser nadal wymaga konfiguracji dla nowych edycji konkursów. Testy obejmują zmianę marginesów, dodatkowe rekordy, braki w numeracji, nieznane statusy i niejednoznaczne linki.

## Trwałość danych

**Restart przeszedł w obu próbach. Kontrola po 24 godzinach oczekuje.** Proces zapisujący zakończył pracę, a drugi proces odczytał zgodny skan, decyzję, przypomnienie, zdarzenie sprzedażowe i profil ICP. Próby dotyczą lokalnego dysku. [Sposób pomiaru](persistence.md).

| Format decyzji | Start UTC | Najwcześniejsza kontrola UTC |
| --- | --- | --- |
| Poprzedni zapis | 19.12.2026 15:55:11.267 | 20.12.2026 15:55:11.267 |
| Dziennik audytu | 19.12.2026 15:59:45.079 | 20.12.2026 15:59:45.079 |

Kontrola jest zaplanowana na 20 grudnia o 17:05 czasu polskiego. Odczyt bez zmiany danych wykonują poniższe polecenia.

```sh
node scripts/persistence.ts check
node scripts/persistence.ts check .waterflow/persistence-probe-audit
```
