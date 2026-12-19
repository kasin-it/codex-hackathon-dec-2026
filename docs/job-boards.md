# Monitoring ofert pracy

[Skaner ofert](../src/job-boards.ts) odczytuje publiczne strony pracodawców i tablicę instytutów Łukasiewicza. Sygnał oznacza, że w ofercie znaleziono obowiązek lub wymóg dotyczący grantów. Trafia do obserwacji bez szkicu wiadomości. Wakat sam w sobie nie potwierdza wniosku, przyznania środków ani chęci zakupu.

| Źródło | Obserwacja z 19 grudnia 2026 | Wyniki |
|---|---|---:|
| [4system](https://polska.4system.com/kariera.html#msg-box4-3) | Kierownik realizacji projektów unijnych, specjalista ds. realizacji i specjalista ds. rozliczeń. Brak dat | 3 |
| [Grantera](https://grantera.pl/kariera/) | Specjaliści ds. pozyskiwania dotacji i rozliczania projektów UE. Brak dat | 2 |
| [Łukasiewicz](https://lukasiewicz.gov.pl/kariera/) | Przemysłowy Instytut Motoryzacji wymienił doświadczenie przy projektach publicznych jako dodatkowy atut. Termin rekrutacji 20 stycznia 2027 | 2 |
| [mdotacje.pl](https://mdotacje.pl/kariera/specjalista-rozliczanie-projektow-unijnych/) | Obsługa projektów unijnych i wniosków o płatność. Data publikacji z JobPosting 26 października 2026 | 1 |

Liczby pokazują oferty, a jedna organizacja może wystąpić kilka razy. Dwa wcześniejsze ogłoszenia [BLDG](https://bldg.pl/kariera/) zbiera osobny [skaner](../src/intent.ts). Przy ofertach bez dat należy potwierdzić aktualność na stronie firmy. Data wygaśnięcia ogłoszenia dotyczy rekrutacji, nie konkursu grantowego.

Podczas jednego skanu analizujemy do 40 sekcji z pierwszej strony każdej tablicy i maksymalnie dwie dodatkowe strony ofert mdotacje.pl. Łukasiewicz publikuje szczegóły na stronie zbiorczej. Do rekordu trafia odnośnik do ogłoszenia instytutu. Odrzucamy oferty z nieprawidłowym lub minionym terminem, formularze i linie zawierające numery telefonów lub adresy e-mail. Awaria pojedynczego źródła powoduje ostrzeżenie i pozostawia wyniki pozostałych stron.

Lokalne testy bez sieci można uruchomić przez `node --test tests/job-boards.test.ts`. Weryfikacja publicznych źródeł bez kont i kluczy:

```sh
node --input-type=module -e "import {scrapeJobBoards} from './src/job-boards.ts'; console.table(await scrapeJobBoards(console.error))"
```
