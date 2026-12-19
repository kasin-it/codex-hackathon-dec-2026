# Podcasty i transkrypcje

Waterflow pobiera opublikowane teksty i sprawdza pierwsze 4096 bajtów nagrań. Do wspólnej kolejki trafia krótki fragment z datą publikacji oraz odsyłaczem. Wszystkie takie wpisy mają status kontekstowy. Przed wykorzystaniem wypowiedzi potwierdź rolę rozmówcy, organizację, aktualność projektu i sens wypowiedzi.

- [Radio Naukowe](https://radionaukowe.pl/?s=grant) — do sześciu odcinków z wyników wyszukiwania hasła „grant”. Szukamy wypowiedzi gościa o grancie lub finansowaniu z nazwanym programem bądź instytucją. Wymagamy pojedynczego gościa, obsługiwanej afiliacji w biogramie i podpisanej wypowiedzi w transkrypcji. Numer fragmentu oznacza kolejność bloku tekstu w transkrypcji. Wydawca nie podaje minut. Afiliacja gościa nie potwierdza, że uczelnia otrzymała grant. [Przykładowy odcinek o badaniach nad moralnością](https://radionaukowe.pl/podcast/dlaczego-ciagle-sie-usprawiedliwiamy-prof-mariola-paruzel-czachura/) zawiera wzmiankę o finansowaniu SONATA BIS.
- [PCSS Talks](https://www.pcss.pl/podcast/) — do trzech odcinków z opisem finansowania i wzmianką o PCSS. Wpisy w kolejce opisują notę wydawcy. Nie przypisujemy tych słów rozmówcy. Lokalnie można wygenerować napisy z plików MP3, by sprawdzić wypowiedzi.

## Uruchomienie lokalne

Lokalny skan `npm run gtm -- scan` pobiera nagrania i teksty wydawców. Jeśli model Whisper jest dostępny, skan generuje też napisy dla jednego oczekującego odcinka PCSS. Ustaw `WATERFLOW_ARCHIVE_AUDIO=0`, aby wyłączyć lokalną archiwizację i transkrypcję. Skan na Vercelu korzysta z materiałów tekstowych wydawców.

Poszczególne etapy można również wykonać osobno.

```sh
node src/podcasts.ts
node src/podcasts.ts --download
node src/transcribe-local.ts
```

Pierwsza komenda wypisuje wykryte sygnały. Druga dodatkowo pobiera opublikowane transkrypcje i po jednym brakującym nagraniu na wydawcę. Pobieranie obejmuje maksymalnie 120 MB na plik i 240 MB na uruchomienie. Trzecia komenda opracowuje jeden odcinek PCSS bez napisów. Ponowne wywołania obsługują kolejne nagrania.

Dane lokalne pozostają w katalogu `.waterflow/podcasts/` lub w podkatalogu `podcasts/` ustawionego `WATERFLOW_DIR`. Pliki o tej samej nazwie zawierają źródło i metadane w JSON, nagranie w MP3, transkrypcję wydawcy w TXT albo automatyczne napisy w WebVTT. Plik VTT zawiera znaczniki czasu. Rozpoznawanie mowy może przekręcać nazwy i nie rozróżnia mówców. Przed przypisaniem wypowiedzi odsłuchaj wskazany fragment. Pełne nagrania i napisy pozostają poza Vercel i repozytorium.

Do generowania napisów wymagane są [whisper-cli z whisper.cpp](https://github.com/ggml-org/whisper.cpp) z obsługą MP3 i [wielojęzyczny model ggml-base.bin](https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin) w `.waterflow/models/` lub pod ścieżką ustawioną przez `WATERFLOW_WHISPER_MODEL`. Przy niestandardowym `WATERFLOW_DIR` model jest szukany w jego podkatalogu `models/`. Sprawdź [sumę kontrolną modelu](https://github.com/ggml-org/whisper.cpp/tree/master/models) przed użyciem. Przetwarzanie lokalne nie wymaga klucza API.

## Testy offline

```sh
node --test tests/podcasts.test.ts tests/transcribe-local.test.ts
```
