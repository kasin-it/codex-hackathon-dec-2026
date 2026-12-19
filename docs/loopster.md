# Oferty pracy z Loopster

[Wyszukiwanie Jobs](https://docs.loopster.ai/api-reference/v1/endpoints/search#jobs) sprawdza polskie oferty kierowników i koordynatorów projektów. Filtr opisu obejmuje rozliczanie projektów unijnych, wnioski o dofinansowanie i zarządzanie grantami. Wykluczamy agencje rekrutacyjne. [Filtry Loopster](https://docs.loopster.ai/api-reference/v1/endpoints/search-filters) mogą dopasować słowa w dowolnej kolejności.

## Co trafia do panelu

- Liczba dopasowań to szacunek przed pobraniem i odfiltrowaniem ofert. Gdy API zwraca `totalIsLowerBound`, wynik oznacza dolną granicę.
- Każda przyjęta oferta ma pracodawcę, stanowisko, datę publikacji i link do ogłoszenia. Powtórki sprawdzamy po identyfikatorze, adresie oraz parze organizacja i stanowisko.
- Wpis `job:loopster:…` trafia do obserwacji. Przed kwalifikacją sprawdź obowiązki, pracodawcę i aktualność w ogłoszeniu. Samo dopasowanie nie potwierdza wniosku ani decyzji grantowej. Nie kopiujemy wygenerowanych streszczeń ani danych rekrutera.

## Harmonogram na Vercelu

Pilotaż ma łączny limit 25 pobrań. Przy pierwszym skanie pobieramy do 10 ofert. Kolejne skany pobierają do 5 na dzień po sprawdzeniu dostępnej puli i bezpłatnej liczby dopasowań. Zakres nowego wyszukiwania liczymy od ostatniego zapisanego pobrania i zaokrąglamy w górę do pełnej doby. Zapisane ogłoszenia pozostają widoczne maksymalnie 90 dni. Skan ręczny agenta wyświetla zapisane wyniki i sprawdza liczbę ofert.

## Ustawienia i koszty

Moduł [scrapeLoopster](../src/loopster.ts) pomija wyszukiwanie bez `LOOPSTER_API_KEY`. Domyślny limit `WATERFLOW_LOOPSTER_MAX_RECORDS=0` uruchamia wyłącznie liczenie. Można je sprawdzić lokalnie niezależnie od limitu skanu.

```sh
node --env-file=.waterflow/loopster.env --input-type=module -e "import {scrapeLoopster} from './src/loopster.ts'; console.log(await scrapeLoopster({limit:0}))"
```

Dodatni limit od 1 do 50 oznacza jedną stronę najnowszych ofert na wywołanie. Powtórne uruchomienie może zużyć kolejne rekordy, także za oferty odfiltrowane po pobraniu. Według [zasad Loopster](https://docs.loopster.ai/api-reference/mcp/jobs-tools) samo liczenie zużywa wywołanie API, ale nie zużywa rekordów. Jeśli dostawca zwraca stan konta, `charged` podaje faktyczne zużycie, a `left` pozostałą pulę. Flaga `truncated` wskazuje dostępną kolejną stronę. Moduł nie pobiera jej automatycznie i nie powtarza nieudanych żądań.

Bez parametru `since` wyszukiwanie obejmuje ostatnie 90 dni. Data poprzedniego skanu zawęża okres w górę do pełnej liczby dni, od 1 do 90. Loopster filtruje według publikacji. Oferta dodana do indeksu z opóźnieniem może więc wypaść z krótkiego okna. Parametr `existing` służy do pomijania znanych ofert w wyniku. Nie obniża kosztu pobrania.

Testy lokalne bez sieci uruchamia `node --test tests/loopster.test.ts`.
