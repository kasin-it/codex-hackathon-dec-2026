# Waterflow · źródła sygnałów

Skan z **2026-12-19** o 15:22:48 czasu warszawskiego. Liczba zgłoszonych błędów źródeł — **0**.

Wyniki obejmują tylko wskazane dokumenty i strony. Liczymy rekordy przed łączeniem wniosków z umowami. Jedna organizacja może wystąpić wielokrotnie.

## Wyniki konkursów

| Lista | Wnioski | Wybrane | Odrzucone | Rezerwa | Odczyt |
|---|---:|---:|---:|---:|---|
| [Erasmus+ KA220-HED 2026](https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf) | 191 | 20 | 55 | 116 | Pobrano |
| [NCBR FERS 01.05](https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5) | 131 | 44 | 87 | 0 | Pobrano |
| [NCBR Ścieżka SMART](https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110) | 64 | 36 | 28 | 0 | Pobrano |
| Razem | 386 | 100 | 170 | 116 | Pobrano |

Wybór projektu wymaga osobnego sprawdzenia podpisu. Trzy listy PDF dotyczą konkretnych rund. Po zmianie dokumentu trzeba sprawdzić układ tabeli i liczbę wierszy.

## Umowy, nabory i sygnały z rynku

| Źródło | Rekordy | Zakres | Odczyt |
|---|---:|---|---|
| [Umowy na 2026-11-30](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx) | 1311 | FENG 01.01 — 915, FERS 01.05 — 396. Jeden wpis na numer projektu | Pobrano |
| [Nabory krajowe](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/NABORY_Krajowe_Programy_grudzien_aktualizacja.xlsx) | 7 | Arkusz Funduszy Europejskich po filtrach | Pobrano |
| [Nabory regionalne](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/Nabory_Programy_Regionalne_grudzien_aktualizacja.xlsx) | 15 | Arkusz Funduszy Europejskich po filtrach | Pobrano |
| [Erasmus+ KA220-HED 2027](https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf) | 1 | I runda, termin z pierwszej strony formularza | Pobrano |
| [Powiat Tarnowski](https://powiattarnowski.pl/starostwo/ogloszenie-o-otwartym-naborze-partnera-do-wspolnego-przygotowania-i-realizacji-projektu/) | 1 | Do 10 wpisów z wyszukiwarki WordPress o naborze partnera | Pobrano |
| [Powiat Dąbrowski](https://samorzad.gov.pl/web/powiat-dabrowski/ogloszenie-o-otwartym-naborze-partnera-do-wspolnego-przygotowania-i-realizacji-projektu-w-ramach-programu-fundusze-europejskie-dla-malopolski-2021--2027-dzialanie-1502-zwiekszenie-odpornosci-i-gotowosci-cywilnej-w-szkolach) | 1 | Do 3 ogłoszeń z aktualności i załączone warunki naboru partnera | Pobrano |
| [BLDG 1](https://bldg.pl/kariera/doradca-ds-funduszy-europejskich/), [BLDG 2](https://bldg.pl/kariera/specjalista-ds-rozliczania-projektow/) | 2 | Do 5 ogłoszeń o pracę. Obowiązki grantowe uzasadniają dalsze sprawdzenie organizacji | Pobrano |
| [Sieć Łukasiewicz](https://lukasiewicz.gov.pl/kariera/) | 2 | Oferty pracy dotyczące grantów | Pobrano |
| [Grantera](https://grantera.pl/kariera/) | 2 | Oferty pracy dotyczące grantów | Pobrano |
| [4system](https://polska.4system.com/kariera.html) | 3 | Oferty pracy dotyczące grantów | Pobrano |
| [mdotacje](https://mdotacje.pl/kariera/) | 1 | Oferty pracy dotyczące grantów | Pobrano |
| [Radio Naukowe](https://radionaukowe.pl/?s=grant) | 1 | Wypowiedzi gości w transkrypcjach | Pobrano |
| [PCSS Talks](https://www.pcss.pl/podcast/) | 3 | Opisy wydawcy i transkrypcje automatyczne (3) | Pobrano |
| [Zynt](zynt.md) | 2 | Sygnały sprawdzone: 4, wpisy organizacji: 497. Tylko do obserwacji | Pobrano |

Kontakty z katalogów publicznych i [RAD-on](https://radon.nauka.gov.pl/opendata/polon/institutions) — 207. Wymagają sprawdzenia roli. Liczba ostrzeżeń dotyczących dodatkowych źródeł — 0.

W dniu skanu **22 z 23** naborów spełniało warunek dat. Pomijamy nabory przed startem i od dnia zamknięcia. Trzeba jeszcze sprawdzić typ wnioskodawcy, temat oraz region.

**Starsze sygnały — 1221.** Liczymy informacje o wyborze, podpisaniu umowy lub planie złożenia wniosku sprzed ponad 90 dni bez terminu ważności. Po sprawdzeniu nowszych wersji wniosku [reguły kolejki](../src/pipeline.ts) kierują takie zdarzenia do obserwacji.

[Wykaz naborów](https://funduszeeuropejskie.gov.pl/aktualne-nabory/) i [rejestr podpisanych umów](https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/) mogą publikować nowe arkusze. Sprawdź datę pliku. Brak wyników może oznaczać brak pasujących wpisów lub zmianę układu strony.

## Poza automatycznym pobieraniem

- Tabele pomijają dane wprowadzone ręcznie. Liczba dodatkowych sygnałów — 0, liczba dodatkowych naborów — 0.
- Pozostałe podcasty, webinary i dodatkowe oferty pracy można dodać przez [import treści](../src/imports/README.md).
- Skan lokalny nie wykorzystuje limitów pilotażu. Harmonogram na Vercelu pobiera oferty z [Loopster](loopster.md) i sprawdza brakujące adresy służbowe przez BetterContact.

## Aktualizacja

Uruchom w katalogu projektu. Po niepełnym skanie raport pokazuje wyniki częściowe.

```sh
npm run gtm -- scan
node src/source-report.ts > docs/Waterflow-zrodla.md
```
