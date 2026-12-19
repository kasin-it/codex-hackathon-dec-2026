# Zynt w Waterflow

[API Zynt](https://app.getzynt.com/docs) dostarcza dwa rodzaje informacji do obserwacji. [Moduł odczytu](../src/zynt.ts) używa tylko żądań GET. Nie edytuje scenariuszy, list, statusów ani CRM.

## Jak powstaje wpis

1. **Sygnały konta.** Pobieramy do trzech stron po 100 najnowszych wpisów z `/api/v1/signals` z ostatnich 90 dni. Pomijamy zakończone pozycje i niejednoznaczne przypisania. Wymagamy jednej organizacji docelowej lub tylko jednej rozpoznanej organizacji, związku z Polską i słów dotyczących grantów. Związek z Polską może wynikać z domeny .pl lub określeń geograficznych i programowych. Data oznacza odbiór przez Zynt.
2. **Aktywność instytucji.** Dla domen civitas.edu.pl, swps.pl, pcss.pl, uwb.edu.pl i lukasiewicz.gov.pl sprawdzamy nazwę i domenę w `/api/v1/companies/lookup`. Po potwierdzeniu tożsamości pobieramy do trzech stron po 100 najnowszych wpisów z `/api/v1/companies/{id}/timeline?period=90&limit=100`. Instytucja musi być autorem lub tematem materiału. Pomijamy same wzmianki, komentarze, reakcje i udostępnienia. Data oznacza wykrycie przez Zynt.

Obydwa źródła wymagają linku HTTPS do materiału oraz wzmianki o grantach, dofinansowaniu, dotacjach, funduszach UE lub wybranych programach. Przechowujemy nazwę organizacji, link, dzień w strefie Europe/Warsaw i kategorię dopasowania. Pomijamy dane osób, identyfikatory konta i treść streszczeń. Powtórki łączymy po nazwie organizacji i oczyszczonym URL.

Każdy wynik trafia do **Obserwacji**. Przed kwalifikacją sprawdź oryginalną publikację, jej datę, rolę instytucji oraz faktyczny etap finansowania. Sam sygnał nie potwierdza wniosku, przyznania grantu ani zgody na kontakt.

## Kontrola

Ustaw `ZYNT_API_KEY` po stronie serwera. Klucz skopiuj z [ustawień API](https://app.getzynt.com/settings/api-keys). Bez niego moduł pomija pobieranie. `received` opisuje liczbę odczytanych rekordów przed kwalifikacją. `truncated` oznacza, że istnieją kolejne strony poza limitem. `failed` w odczycie aktywności liczy instytucje, dla których nie udało się potwierdzić tożsamości lub pobrać danych. Sprawdź scenariusz na koncie, jeśli żaden rekord nie dotyczy grantów.

Testy offline uruchom poleceniem `node --test tests/zynt.test.ts`.
