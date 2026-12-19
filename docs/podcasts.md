# Podcasty i transkrypcje

Waterflow pobiera opublikowane teksty i sprawdza pierwsze 4096 bajtów nagrań. Do wspólnej kolejki trafia krótki fragment z datą publikacji oraz odsyłaczem. Wszystkie takie wpisy mają status kontekstowy. Przed wykorzystaniem wypowiedzi potwierdź rolę rozmówcy, organizację, aktualność projektu i sens wypowiedzi.

- [Radio Naukowe](https://radionaukowe.pl/?s=grant) — do sześciu odcinków z wyników wyszukiwania hasła „grant”. Szukamy wypowiedzi gościa o grancie lub finansowaniu z nazwanym programem bądź instytucją. Wymagamy pojedynczego gościa, obsługiwanej afiliacji w biogramie i podpisanej wypowiedzi w transkrypcji. Numer fragmentu oznacza kolejność bloku tekstu w transkrypcji. Wydawca nie podaje minut. Afiliacja gościa nie potwierdza, że uczelnia otrzymała grant. [Przykładowy odcinek o badaniach nad moralnością](https://radionaukowe.pl/podcast/dlaczego-ciagle-sie-usprawiedliwiamy-prof-mariola-paruzel-czachura/) zawiera wzmiankę o finansowaniu SONATA BIS.
- [PCSS Talks](https://www.pcss.pl/podcast/) — do trzech odcinków z opisem finansowania i wzmianką o PCSS. Wpisy w kolejce opisują notę wydawcy. Nie przypisujemy tych słów rozmówcy. Lokalnie można wygenerować napisy z plików MP3, by sprawdzić wypowiedzi.

## Uruchomienie lokalne

Lokalny skan `npm run gtm -- scan` pobiera nagrania i teksty wydawców. Jeśli model Whisper jest dostępny, skan generuje też napisy dla jednego oczekującego odcinka PCSS. Ustaw `WATERFLOW_ARCHIVE_AUDIO=0`, aby wyłączyć lokalną archiwizację i transkrypcję. Kolejny skan odczyta gotowe napisy.

Poszczególne etapy można również wykonać osobno.

```sh
node src/podcasts.ts
node src/podcasts.ts --download
node src/transcribe-local.ts
```

Pierwsza komenda wypisuje wykryte sygnały. Druga dodatkowo pobiera opublikowane transkrypcje i po jednym brakującym nagraniu na wydawcę. Pobieranie obejmuje maksymalnie 120 MB na plik i 240 MB na uruchomienie. Trzecia komenda opracowuje jeden odcinek PCSS bez napisów. Ponowne wywołania obsługują kolejne nagrania.

Dane lokalne pozostają w katalogu `.waterflow/podcasts/` lub w podkatalogu `podcasts/` ustawionego `WATERFLOW_DIR`. Pliki o tej samej nazwie zawierają źródło i metadane w JSON, nagranie w MP3, transkrypcję wydawcy w TXT albo automatyczne napisy w WebVTT. Plik VTT zawiera znaczniki czasu. Rozpoznawanie mowy może przekręcać nazwy i nie rozróżnia mówców. Przed przypisaniem wypowiedzi odsłuchaj wskazany fragment. Pełne nagrania i napisy pozostają poza Vercel i repozytorium.

Do generowania napisów wymagane są [whisper-cli z whisper.cpp](https://github.com/ggml-org/whisper.cpp) z obsługą MP3 i [wielojęzyczny model ggml-base.bin](https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin) w `.waterflow/models/` lub pod ścieżką ustawioną przez `WATERFLOW_WHISPER_MODEL`. Przy niestandardowym `WATERFLOW_DIR` model jest szukany w jego podkatalogu `models/`. Sprawdź [sumę kontrolną modelu](https://github.com/ggml-org/whisper.cpp/tree/master/models) przed użyciem. Przetwarzanie lokalne nie wymaga klucza API.

## Przetwarzanie na Vercelu

Każdy skan odczytuje opis PCSS i sprawdza istniejący wynik w prywatnym Vercel Blob. Panel pokazuje osobno liczbę tekstów wydawcy, ukończonych transkrypcji, odcinków oczekujących i przetworzonych fragmentów. Wpis zachowuje opis wydawcy. Jeśli wykryjemy słowa o finansowaniu, dodajemy krótki fragment z oznaczeniem „Transkrypcja automatyczna” i czasem rozpoczęcia segmentu albo całego fragmentu audio, gdy model nie zwróci dokładnych czasów. Tekst wymaga odsłuchania. Automatyczna transkrypcja nie ustala mówcy, beneficjenta ani zgody na kontakt.

Wykonanie płatne wymaga jednocześnie wszystkich poniższych ustawień.

- Włączony skan cykliczny oraz `WATERFLOW_STORAGE=cloud`, `WATERFLOW_WORKSPACE`, `BLOB_READ_WRITE_TOKEN` i `DATABASE_URL` z [tabelą rezerwacji](../src/storage/002_scan_operations.sql).
- `WATERFLOW_PODCAST_MINUTES_PER_DAY` ustawione na liczbę całkowitą od 1 do 30. Brak wartości lub zero wyłącza nowe zlecenia. Każdy fragment zaokrąglamy w górę do pełnej minuty. Limit dobowy działa według czasu warszawskiego. Łączny limit pilotażu to 60 minut na przestrzeń roboczą.
- [AI Gateway Speech to Text](https://vercel.com/docs/ai-gateway/modalities/speech-to-text) z modelem `openai/whisper-1` i językiem polskim. Funkcja korzysta z OIDC Vercela lub serwerowego `AI_GATEWAY_API_KEY`. Przed aktywacją dodaj własny klucz OpenAI w ustawieniach BYOK i [wyłącz zastępowanie go kluczem Vercela](https://vercel.com/changelog/byok-teams-on-ai-gateway-can-now-use-their-own-keys-for-fallback). Kod zezwala tylko na dostawcę OpenAI. Ustawienie klucza zastępczego należy do zespołu Gateway.

Usługa czyta pliki MP3 PCSS do 120 MB o stabilnym ETag i obsłudze zakresów bajtów. Wysyła do modelu tylko kolejne fragmenty MPEG-1 Layer III do 120 sekund i 3 MB. Zapisuje pozycję, czas przetworzonego materiału i maksymalnie jeden wycinek tekstu. Zmiana ETag otwiera nową wersję odcinka. Skan ręczny odczytuje zapisane wyniki bez nowych zleceń.

Ostrzeżenie `podcasts.reservation` oznacza wyczerpanie limitu lub wcześniejszą rezerwację tego samego fragmentu. Po niejednoznacznym błędzie sprawdź historię Gateway i rezerwacje w Neon przed podjęciem decyzji o ponowieniu. System pomija wcześniej zarezerwowany fragment i nadal sprawdza inne odcinki. Gdy przetwarzanie nie powiedzie się, zachowujemy opis wydawcy.

### Wykorzystanie gotowych napisów

Aby uniknąć ponownego zlecenia, dopasuj lokalne napisy WebVTT do bieżących plików PCSS. Pierwsze polecenie sprawdza dopasowania bez zapisu. Drugie zapisuje do wybranej przestrzeni roboczej samą pozycję i krótki fragment. Wymaga ustawienia `WATERFLOW_WORKSPACE` i `BLOB_READ_WRITE_TOKEN`.

```sh
node src/podcast-seed.ts
node src/podcast-seed.ts --write
```

Dopasowanie wymaga tego samego URL, rozmiaru nagrania i pierwszych 4096 bajtów. Kolejny skan wyświetli wynik. Pliki MP3 i VTT pozostają na komputerze.

## Testy offline

```sh
node --test tests/podcast*.test.ts tests/transcribe-local.test.ts
```
