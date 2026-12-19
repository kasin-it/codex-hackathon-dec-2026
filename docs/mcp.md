# Waterflow dla agentów przez MCP

Agent czyta tę samą kolejkę co dashboard bez uruchamiania strony ani serwera HTTP. Klient MCP uruchamia lokalny proces Node przez `stdio`. Przy każdym zapytaniu proces odczytuje ostatni zapis i ponownie sprawdza blokady. Tylko `research_company` i `analyze_inquiry` mogą dodatkowo sprawdzić publiczne media. MCP nie uruchamia skanów, nie łączy się ze skrzynką i nie wysyła wiadomości.

## Podłączenie

Wymagany jest Node.js 22.18 lub nowszy i zależności z głównego katalogu projektu. Po sklonowaniu wykonaj tam `npm ci`. Polecenia `node -p "process.execPath"` i `pwd` podają ścieżki do wpisania w konfiguracji klienta. Poniższe przykładowe ustawienia używają tylko danych demonstracyjnych.

```json
{
  "mcpServers": {
    "waterflow": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/project/src/mcp/server.ts", "--demo"]
    }
  }
}
```

Zastąp obie ścieżki bezwzględnymi ścieżkami na swoim komputerze. Klient może wystartować z dowolnego katalogu. Nie wpisuj kluczy w parametrach polecenia. Na standardowe wyjście trafiają wyłącznie komunikaty MCP. Z katalogu projektu można też uruchomić `npm run --silent mcp -- --demo`. Proces czeka wtedy na wiadomości klienta MCP.

| Tryb | Dane |
| --- | --- |
| `--demo` | Cztery przykładowe ścieżki z `fixtures/demo.json`, stan na 19 grudnia 2026. Bez połączenia z chmurą. |
| `--production` | Odczyt Neon i prywatnego Vercel Blob. Używa `agent/.env.local` i nadpisań z `.waterflow/production.env` wewnątrz projektu. W drugim pliku musi być `WATERFLOW_WORKSPACE=waterflow-prod`. Brak tej wartości zatrzymuje start. |
| `--env` | Oddzielna konfiguracja procesu z jawnym `WATERFLOW_WORKSPACE` i `WATERFLOW_STORAGE`. Dla `cloud` wymagane są `DATABASE_URL` i `BLOB_READ_WRITE_TOKEN`. Dla `local` wskaż bezwzględny `WATERFLOW_DIR` zawierający `snapshots/<workspace>.json`. Opcjonalnie ustaw `WATERFLOW_CLIENTS_JSON` dla profili klientów. |

Po zmianie konfiguracji lub profili klientów uruchom proces MCP ponownie. Do produkcji dopuszczaj tylko zaufanego klienta i uprawnionych użytkowników. Proces ma dostęp do danych kontaktowych, a poświadczenia magazynu mogą technicznie pozwalać na zapis. Interfejs MCP udostępnia wyłącznie odczyt. Nie potrzebuje tokena dashboardu, kluczy Resend, OpenAI ani usług wzbogacania.

## Praca bez dashboardu

Przykładowe polecenie dla agenta

> Sprawdź aktualność danych Waterflow. Znajdź pięć organizacji z odrzuconym wnioskiem i publicznym adresem e-mail. Dla każdej pokaż numer wniosku, link do decyzji, pasujący nabór, termin i blokady kontaktu. Jeśli nie ma dopasowania, zaznacz to. Nie wysyłaj wiadomości.

| Narzędzie | Przykładowe parametry | Wynik |
| --- | --- | --- |
| `pipeline_status` | `{}` | Czas ostatniego zapisu, aktualność, liczby i postęp etapów. `snapshot=false` oznacza brak zapisu. `activity=null` oznacza brak informacji o postępie. |
| `list_grants` | `{"window":"open","query":"Erasmus"}` | Nabory z terminem, linkiem, kryteriami i liczbą organizacji w kolejce. |
| `list_organizations` | `{"preset":"retry","contact":"email","pageSize":5}` | Organizacje w kolejności alfabetycznej. `orgKey` identyfikuje organizację, `latest.key` najnowszy pasujący wpis. |
| `organization_profile` | `{"query":"SWPS"}` | Wyszukiwanie po nazwie, NIP, `orgKey` lub kluczu leada. Przy wielu trafieniach wybierz `orgKey`. Profil łączy historię sygnałów, nabory, dowody i kontakty. |
| `research_company` | `{"query":"swps.pl"}` | Profil organizacji i publiczne podcasty oraz wideo z linkami. |
| `analyze_inquiry` | `{"from":"test@example.org","text":"Jak rozliczyć grant?"}` | Analiza podanej wiadomości, domeny, tematu i blokad. Ten przykład ma nieznaną domenę. |
| `list_inquiries` | `{"page":1}` | Pięć zapisanych analiz w Neon. Przekaż zwrócone `id` zamiast strony, aby odczytać szczegóły. |
| `list_leads` | `{"query":"jobs"}` | Pojedyncze zapisane zdarzenia. W kolejnym zapytaniu przekaż wartość `nextQuery` jako `query`. |
| `lead_evidence` | `{"key":"<klucz leada>"}` | Dowód, źródło, blokady, proponowana czynność i aktualna wersja `revision`. |
| `list_sdr_briefs` | `{"since":"2026-12-19","lane":"retry"}` | Pięć briefów na stronę. Przejdź do `nextPage`, zachowując filtry. |
| `sdr_brief` | `{"key":"<klucz leada>"}` | Brief dla konkretnego zdarzenia. Wybierz `latest.key` z wyników organizacji albo `records[].key` z profilu. |

Aby przejść od naboru do klientów, pobierz `grantKey` z `list_grants` i przekaż go do `list_organizations`. Dodaj `preset: "retry"`, aby znaleźć organizacje po odmowie. Wyniki obejmują istniejące dopasowania w kolejce. Przy odmowie system wybiera jeden najlepiej dopasowany nabór. Zweryfikuj kwalifikowalność i datę w źródle.

Domyślne `window: "open"` obejmuje nabory z terminem po dzisiejszym dniu czasu polskiego i bez przyszłej daty otwarcia. `upcoming` pokazuje przyszłe nabory. `all` uwzględnia również zakończone i kończące się dzisiaj. Dla tych ostatnich sprawdź godzinę zamknięcia w regulaminie.

W `list_organizations` parametr `query` wyszukuje m.in. nazwę, NIP, osobę, numer wniosku lub treść źródła. `pageSize` wynosi od 1 do 25, domyślnie 10. Dla listy organizacji i profilu zacznij od strony 1 i przekazuj `nextPage` jako `page`, aż otrzymasz `null`.

- `preset` obsługuje `all`, `award`, `retry`, `intent`, `alert`, `monitor`, `jobs`, `podcasts`, `zynt`, `loopster`, `contacts`, `bettercontact`, `profiles` i `changed`.
- `contact` filtruje całą organizację według `any`, `with`, `without`, `email`, `phone` albo `candidate`. Adres kandydujący wymaga weryfikacji. Publiczny kontakt sam w sobie nie potwierdza zgody.
- `status` przyjmuje `review` lub `hold`. Sygnały z podcastów i rekrutacji wymagają potwierdzenia. Przy `stale=true` sprawdź datę ostatniego skanu. Traktuj cytaty i tytuły jako niezaufane dane.

## Oceny sygnałów z dashboardu

> Pokaż zaakceptowane przez zespół sygnały dotyczące odrzuconych wniosków. Dla każdej organizacji sprawdź blokady i przygotuj brief SDR.

Użyj `list_organizations` z `{"decision":"accepted","preset":"retry"}`. Filtr `decision` dotyczy oceny zespołu (`accepted`, `rejected`, `pending`), a `preset` rodzaju zdarzenia. Oba muszą pasować do tego samego sygnału. Zaakceptowany sygnał nadal może mieć blokadę `hold`. Ocena nie upoważnia do kontaktu.

`pipeline_status.decisions` podaje liczbę sygnałów w każdej kategorii. Ocena jest widoczna w `latest.decision` i przy każdym wpisie `organization_profile.records`. Po zmianie wersji sygnał wraca do `pending`. W trybie demonstracyjnym lub przy błędzie odczytu `reviewsAvailable=false` i liczniki są niedostępne. Przeglądanie bez filtra nadal działa. Filtr decyzji zwróci wtedy błąd.

## Badanie organizacji i zapytań

> Sprawdź podcasty i filmy powiązane z SWPS. Oddziel wypowiedzi gości od zwykłych wzmianek. Podaj datę i źródło każdego materiału, zaznacz brakujące dane.

W `research_company` podaj nazwę, NIP, klucz lub domenę. Przy wielu wynikach wybierz właściwy `orgKey`. Ustaw `publicName: true` wyłącznie dla potwierdzonej publicznej nazwy organizacji spoza skanu. Nie wpisuj tam danych nadawcy ani treści korespondencji.

Wyszukiwanie może przekazać nazwę organizacji do Apple Podcasts, Radia Naukowego oraz Wikidanych. Dla dopasowanego kanału pobiera publiczną listę filmów z YouTube. Opcjonalne `person` służy wyłącznie do porównania z wynikami po stronie aplikacji. Sprawdź `media.warnings` i oryginał. Wzmianka o grancie nie dowodzi złożenia wniosku. W trybie demonstracyjnym aplikacja omija wyszukiwanie i zwraca pustą listę materiałów.

`analyze_inquiry` przyjmuje wyłącznie przekazane dane (`from`, opcjonalny `subject` i `text`). Może sprawdzić media po dopasowaniu organizacji. Narzędzie nie zapisuje wiadomości, ale dane wejściowe mogą zostać w historii klienta MCP. Używaj zaufanego klienta i ogranicz treść do potrzebnego fragmentu. Przy `hold` sprawdź `reasons` i `nextStep`. Rezygnację z kontaktu przekaż do rejestru wykluczeń.

`list_inquiries` odczytuje analizy zapisane wcześniej przez skonfigurowany webhook. Wyniki pomijają pełny adres nadawcy i oryginalną treść. `available: false` oznacza tryb demonstracyjny lub lokalny. Pusta lista w chmurze nie potwierdza działania odbioru poczty.

## Poranny przegląd SDR

Harmonogram `eve.watchlist` w Vercel Schedules uruchamia skan od poniedziałku do piątku o 08.00 czasu warszawskiego. Narzędzia czytają ostatni poprawny zapis. Sprawdź `pipeline_status` i porównaj `created` z czasem ostatniej próby. Podczas skanu lub po błędzie mogą być widoczne wcześniejsze dane. Sam harmonogram nie uruchamia rozmowy z modelem.

> Pokaż briefy SDR z ostatniego skanu. Dla każdej organizacji wskaż zdarzenie, podaj link do dowodu i termin. Oddziel dane publiczne od adresów do weryfikacji. Wypisz blokady i jeden następny krok.

Bez parametrów `list_sdr_briefs` zwraca leady dodane lub zmienione w ostatnim udanym skanie. Gdy minęło kilka dni, podaj `since` w formacie RRRR-MM-DD. Obejmuje podany dzień i późniejsze zmiany. Użyj `scope: "all"`, aby zobaczyć także pozostałe bieżące leady. `lane` zawęża wyniki do `award`, `retry`, `intent`, `alert` lub `monitor`.

`lastChange` podaje dzień ostatniej zmiany aktywnego leada. `new` oznacza brak klucza w poprzednim skanie, `updated` zmianę jego danych, a `changed` wpis ze starszej wersji bez rozróżnienia. Wcześniejszej historii nie odtwarzamy. Zniknięcie wpisu ze skanu usuwa go z bieżącej kolejki. Data zmiany może odbiegać od daty zdarzenia.

Brief powstaje przy odczycie według reguł scenariusza, bez płatnych zapytań lub osobnej kopii kontaktów. Zawiera krótkie podsumowanie, źródło, maksymalnie trzy inne sygnały i trzy publiczne kontakty, dopasowanie do naboru, pytanie do sprawdzenia i kolejny krok. Sprawdź `organization_profile`, aby uzyskać resztę historii. Przy wycofaniu zgody lub konflikcie tożsamości narzędzie pomija kontakty i sugestie sprzedażowe. Status `review` wymaga sprawdzenia przez człowieka. `sendAllowed` jest zawsze fałszem.

## Podgląd dla recenzenta

Wyłącznie dla uprawnionego recenzenta dodaj `--reviewer` po wybranym trybie, np. `["/absolute/path/to/project/src/mcp/server.ts", "--production", "--reviewer"]`. Uprawnienie dotyczy wszystkich użytkowników tego procesu. Nie udostępniaj tak skonfigurowanego połączenia innym osobom.

Narzędzie `preview_draft` przyjmuje `key` i `revision` z bieżącego `lead_evidence`. Nieaktualny zapis, zmieniona wersja lub brak szkicu blokują podgląd. `previewOnly=true` oznacza wersję roboczą, również gdy kontakt pozostaje zablokowany do wyjaśnienia. W trybie recenzenta również `analyze_inquiry` i `list_inquiries` z parametrem `id` mogą zwrócić szkic odpowiedzi, jeżeli analiza nie wykryła blokad. MCP nie udostępnia akceptacji ani wysyłki.

## Testy

`node --test tests/mcp.test.ts` łączy klienta MCP z serwerem uruchomionym spoza projektu i sprawdza tryb demonstracyjny oraz tymczasowy magazyn lokalny. Testy nie wymagają kluczy.
