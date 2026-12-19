# Kontakty do organizacji ze skanu

Przy każdym skanie Waterflow sprawdza organizacje z sygnałów i profili. Kontakt pojawia się przy pasującej organizacji i zawiera link do źródła. Nie zmienia profilu, zgody na kontakt ani osoby odpowiedzialnej za wniosek.

## Źródła

- [Publiczny katalog instytucji POL-on w RAD-on](https://radon.nauka.gov.pl/pomoc/knowledge-base/414/) dostarcza adresy instytucjonalne i telefony. Waterflow przegląda wszystkie strony rejestru i bierze pod uwagę działające polskie instytucje. Porównuje NIP. Jeśli sygnał nie ma NIP, wymaga jednoznacznej zgodności bieżącej nazwy po ujednoliceniu wielkości liter i odstępów. Każdy odnośnik wskazuje konkretny wpis przez identyfikator instytucji. Rektorat może skierować do biura projektów, ale sam wpis nie ustala osoby prowadzącej dany projekt.
- Z [listy redakcyjnej](waterflow-contacts.csv) korzystamy przy sprawdzaniu biur INTERMAG i Innology oraz pracowników obsługi projektów PCSS i Uniwersytetu w Białymstoku. [Moduł kontaktów](../src/lead-contacts.ts) zawiera ten podzbiór, aby działał również po zbudowaniu aplikacji na Vercel. Nowy wpis wymaga aktualizacji reguły i testu dla konkretnego katalogu. Zapisany kontakt trafia do wyników, jeśli wszystkie zapisane kanały nadal występują w pojedynczym wpisie. Do rozmów o innych projektach nie przypisujemy automatycznie gości audycji ani autorów badań.
- [Dział Projektów Uniwersytetu Civitas](https://civitas.edu.pl/pl/nauka-i-rozwoj/dzial-koordynacji-projektow) podaje aktualny zespół. Odczytujemy nazwisko, funkcję i telefon z jednego akapitu. Pomijamy ukryte adresy e-mail i nieaktualny kontakt z arkusza. Oddzielny [wpis Civitas w RAD-on](https://radon.nauka.gov.pl/opendata/polon/institutions?institutionUuid=58bdce52-e319-4ebc-8565-cf242318e51c) służy wyłącznie jako kontakt ogólny.

## Kontrola wyniku

Licznik `counts.contacts` podaje liczbę kontaktów, a nie liczbę organizacji ani projektów. Kilka projektów może mieć ten sam kontakt. Przed każdą wiadomością potwierdź aktualną rolę przy tym wniosku i uprawnienie do kontaktu. Skan nie zużywa kredytów dostawców danych ani nie wysyła wiadomości.

Ostrzeżenie `contacts.radon` oznacza, że nie udało się potwierdzić całego rejestru. W takim przypadku wyniki z części stron są pomijane. Ostrzeżenie `contacts.<domena>` oznacza błąd pobrania lub brak potwierdzenia na stronie danej organizacji. Pozostałe źródła działają niezależnie.

Testy bez sieci można uruchomić poleceniem `node --test tests/lead-contacts.test.ts tests/directory.test.ts`.
