# Impact biznesowy Waterflow

## Czym jest Waterflow

- **Co:** aplikacja webowa dla project managerów: asystent AI + system wspierający PMO (biura zarządzania projektami).
- **Jak działa:** nie zarządza zadaniami ani zespołem projektowym; koordynuje zespoły i alignment między nimi na podstawie informacji z projektu i pilnuje procesu projektowego (etapy, terminy, dokumenty).
- **Hasło:** „Intelligent execution, following your lead.”
- **Dla kogo:** organizacje, które prowadzą projekty, a nie mają zasobów na informatyka i project managera.
- **Problem:** czas tracony na raportowanie, koordynację zespołu i partnerów, zbieranie dokumentów i potwierdzeń; wersje dokumentów krążące mailem; brak podkładki na ustalenia i decyzje, gdy przychodzi kontrola.
- **W projektach grantowych:** przygotowanie wniosku, koordynacja partnerów, wersjonowanie dokumentów, ślad ustaleń i decyzji (podkładka na kontrolę), proces projektu zakładany z umowy (etapy, kamienie milowe, terminy raportów), alignment między zespołami i partnerami, kompletowanie dokumentów, dane gotowe do raportu, portfel wielu projektów.
- **Czego nie robi:** nie zastępuje systemów grantodawców (CST2021, OSF, Funding & Tenders); spina pracę wokół nich. Nie pisze merytorycznej treści wniosku i nie ocenia jej jakości; pomaga zarządzać procesem składania wniosku (kto, co i na kiedy dostarcza, wersje, załączniki, zgody partnerów).
- **Kto:** Waterflow Labs; kontakt: marek@waterflow.app.

## Kontekst i ustalenia

Jedna z uczelni niepublicznych jest zainteresowana Waterflow. Uczelnia prowadzi projekty grantowe, czyli dotacje na konkretne wdrożenia. Analizujemy, czy i jak Waterflow odpowiada na ich potrzeby.

- Uczelnia prowadzi projekty finansowane z dotacji (wniosek, harmonogram, budżet, sprawozdania, rozliczenie).
- Uczelnia z projektami grantowymi zwykle ma biuro projektów, czyli PMO. Szukamy właśnie PMO jako design partnera.
- Zaczynamy od mapy źródeł finansowania w Polsce, potem przechodzimy do procesu grantowego uczelni.

## Pipeline GTM

*Diagram: Pipeline GTM: od publicznego sygnału do klienta, który poleca (pipeline GTM · 4 triggery, 5 etapów, pętla monitoringu)*

Sygnały z publicznych źródeł dają cztery triggery; leady przechodzą przez kwalifikację do ICP i pierwszy kontakt (zaproszenie do bycia design partnerem), a rozmowa discovery prowadzi do design partnera i klienta, który poleca Waterflow. Leady „nie teraz” wracają do monitoringu i trafiają do lejka przy kolejnym naborze. Kwalifikację i pierwszy kontakt prowadzi SDR, rozmowę discovery i design partnera prowadzą founderzy.

## Aplikacja do obsługi pipeline’u GTM

Na podstawie tego dokumentu budujemy wewnętrzną aplikację, która prowadzi cały pipeline: od publicznego sygnału do design partnera i klienta. Aplikacja zbiera i porządkuje dane, a decyzje i pierwszy kontakt zostają po stronie człowieka (SDR i founderów). Stan dziś: Waterflow nie ma żadnego mechanizmu outboundu; leady przychodzą tylko organicznie, więc aplikacja i cały pipeline powstają od zera.

**Jak to będzie działać:**

| Moduł | Co robi | Na czym się opiera (sekcje dokumentu) |
| --- | --- | --- |
| 1. Zbieranie sygnałów | regularnie pobiera listy wyników i niewybranych (PARP, NCBR, NCN, MFiPR), ogłoszenia o naborze partnera, oferty pracy na PM-a grantowego, Partner Search, posty i odcinki podcastów | Źródła triggerów zakupowych, Harmonogram 2027 |
| 2. Rozpoznanie triggera | przypisuje sygnał do jednego z czterech triggerów; łączy sygnały tej samej organizacji (np. numer projektu z ogłoszenia o pracę z listą wyników) i usuwa duplikaty po KRS/NIP | Triggery zakupowe |
| 3. Karta leada i scoring ICP | uzupełnia dane z KRS, CEIDG, REGON i strony www; liczy dopasowanie do ICP (segment, wielkość, brak IT i PM, liczba projektów); nadaje priorytet | ICP, Segmenty, Brief dla SDR |
| 4. Kontakt i zgodność | zapisuje źródło każdego kontaktu, rejestr zgód i sprzeciwów; podsuwa szkielet wiadomości dla danego triggera (zaproszenie do bycia design partnerem i discovery); SDR edytuje i wysyła sam | Kontakty i ograniczenia prawne, Zasada messagingu, Szkielety outboundu |
| 5. Discovery | notatki z rozmów według pytań discovery, mapa ról (champion, economic buyer, typ Challenger), etap wg Kazanjy’ego | Persony, Brief dla SDR |
| 6. Design partner i klient | status pilotażu, feedback do produktu, polecenia i case study | Pipeline GTM, ICP |
| 7. Monitoring | leady „nie teraz” i „nie dostał” z datą kolejnego naboru; alert, gdy pojawi się nowy sygnał | Monitoring po odrzuceniu, Harmonogram 2027 |
| 8. Raporty | lejek według triggera, źródła i segmentu; które z nich dają design partnerów | Pipeline GTM |

**Benefity dla Waterflow:**

- **Szybkość:** lead pojawia się w dniu publikacji listy lub ogłoszenia, więc kontakt trafia w okno triggera (zaraz po wynikach, przed naborem, w trakcie rekrutacji).
- **Skala przy małym zespole:** SDR pracuje na gotowych kartach leada zamiast ręcznie przeszukiwać dziesiątki list i PDF-ów.
- **Fokus na ICP:** scoring odsiewa organizacje z własnym PMO i IT, a na górze listy są te, które najbardziej odczuwają ból procesu.
- **Zgodność z prawem w procesie:** źródło danych, zgody i sprzeciwy są zapisane przy każdym kontakcie (RODO, art. 398 PKE); wysyłkę zawsze robi człowiek.
- **Nic nie ginie:** organizacje, które przegrały albo powiedziały „nie teraz”, wracają automatycznie przy kolejnym naborze.
- **Uczenie się na danych:** widać, które triggery, źródła i segmenty dają design partnerów, więc ICP i messaging poprawiamy na liczbach, a nie na intuicji.
- **Wiedza dla produktu:** notatki z discovery trafiają w jedno miejsce i zasilają roadmapę Waterflow.
- **Pierwszy powtarzalny kanał pozyskania:** dziś leady przychodzą tylko organicznie; aplikacja daje Waterflow własny, przewidywalny strumień rozmów z ICP.

**Do ustalenia:** które źródła da się pobierać automatycznie (API, Excel MFiPR) a które tylko ręcznie (PDF-y list, BIP, LinkedIn, którego regulamin zabrania scrapowania); integracja z CRM; kto utrzymuje źródła, gdy instytucje zmieniają format list.

## Słowniczek

Najważniejsze hasła z świata grantów i sprzedaży używane w tym dokumencie.

**Uczestnicy i instytucje**

| Hasło | Co znaczy |
| --- | --- |
| Wnioskodawca | podmiot, który składa wniosek o dofinansowanie (jeszcze nie ma umowy) |
| Beneficjent | podmiot, który dostał dofinansowanie i podpisał umowę; realizuje i rozlicza projekt |
| Ostateczny odbiorca wsparcia | odpowiednik beneficjenta w KPO |
| Grantobiorca | beneficjent w programach grantowych (np. NCN, NAWA) |
| Lider i partner (konsorcjum) | lider składa wniosek i odpowiada przed grantodawcą; partnerzy realizują część projektu na podstawie umowy konsorcjum |
| Kierownik projektu | osoba odpowiedzialna za projekt; w NCN widoczna z imienia i nazwiska na liście rankingowej |
| Grantodawca | instytucja, która daje pieniądze i ocenia wnioski (potocznie: PARP, NCBR, NCN, NAWA, KE) |
| Instytucja Zarządzająca (IZ) | odpowiada za cały program (np. ministerstwo dla FENG, urząd marszałkowski dla programu regionalnego) |
| Instytucja Pośrednicząca (IP) | prowadzi nabory i umowy w imieniu IZ (np. PARP, NCBR w FENG) |
| Krajowy / Horyzontalny Punkt Kontaktowy (KPK, HPK) | bezpłatne wsparcie dla wnioskodawców Horyzontu Europa |
| PIFE | Punkty Informacyjne Funduszy Europejskich: bezpłatne konsultacje i spotkania dla wnioskodawców |

**Struktura finansowania**

| Hasło | Co znaczy |
| --- | --- |
| Perspektywa finansowa | siedmioletni okres budżetu UE (obecnie 2021–2027, kolejna 2028–2034) |
| Fundusz | źródło pieniędzy UE, np. EFRR, EFS+, Fundusz Spójności |
| Program | plan wydawania pieniędzy z funduszów, np. FENG, FERS, program regionalny |
| Priorytet i działanie | części programu; działanie to konkretny typ wsparcia (np. FENG 1.1 Ścieżka SMART) |
| Nabór / konkurs | okres składania wniosków w danym działaniu, z własnym budżetem i regulaminem |
| Alokacja | pula pieniędzy przypisana programowi lub naborowi |
| Dofinansowanie / dotacja / grant | pieniądze przyznane na projekt; „grant” częściej w nauce, „dotacja” w funduszach UE |
| Wkład własny | część kosztów projektu, którą beneficjent pokrywa sam |
| Koszty kwalifikowalne | wydatki, które można rozliczyć z dofinansowania |
| Koszty pośrednie | koszty zarządzania i administracji projektu, często rozliczane ryczałtem (tu może się zmieścić Waterflow) |
| Pomoc publiczna / de minimis | zasady wsparcia firm z pieniędzy publicznych; de minimis to pomoc o małej wartości z limitem |

**Proces i dokumenty**

| Hasło | Co znaczy |
| --- | --- |
| Regulamin wyboru projektów (RWP) | zasady naboru; załączniki to m.in. wzór wniosku, wzór umowy i kryteria |
| Wniosek o dofinansowanie | formularz z opisem projektu, budżetem i harmonogramem |
| Lista ocenionych projektów / lista rankingowa | wynik naboru: kto dostał, kto nie; lista rezerwowa to wnioski blisko finansowania |
| Protest | odwołanie od negatywnej oceny wniosku |
| Umowa o dofinansowanie | umowa beneficjenta z grantodawcą; w KPO: umowa o objęcie przedsięwzięcia wsparciem |
| Harmonogram płatności | plan, kiedy beneficjent składa wnioski o płatność i na jakie kwoty |
| Wniosek o płatność | okresowe rozliczenie projektu w funduszach UE: wydatki, postęp, wskaźniki; rodzaje: zaliczkowy, refundacyjny, sprawozdawczy, końcowy |
| Zaliczka / refundacja | pieniądze z góry albo zwrot już poniesionych wydatków |
| Raport roczny / okresowy / końcowy | sprawozdanie z realizacji (NCN, Horyzont Europa, NAWA) |
| Wskaźniki (produktu i rezultatu) | mierzalne efekty, które projekt obiecuje we wniosku |
| Kamień milowy | ważny punkt kontrolny w harmonogramie projektu (w KPO warunek rozliczenia) |
| Aneks | zmiana umowy o dofinansowanie |
| Zasada konkurencyjności | sposób wyboru dostawców w projekcie UE przez beneficjenta, który nie stosuje Prawa zamówień publicznych |
| Korekta finansowa | obniżenie dofinansowania za błędy, np. w zamówieniach |
| Trwałość projektu | okres po zakończeniu projektu, w którym trzeba utrzymać jego efekty |
| Kontraktacja | wartość podpisanych umów w programie |

**Systemy**

| Hasło | Co znaczy |
| --- | --- |
| CST2021 | centralny system funduszów UE 2021–2027; WOD2021 do wniosków, SL2021 do rozliczeń |
| LSI | lokalny system do wniosków, np. w PARP lub NCBR |
| SOWA EFS | generator wniosków w FERS i regionalnym EFS+ |
| OSF | system do wniosków i raportów w NCN |
| Funding & Tenders Portal | portal KE dla Horyzontu Europa i innych programów unijnych |
| Beneficiary Module | system KE do raportów Erasmus+ |
| e-Granty | budowana platforma państwowa dla grantów naukowych (zastąpi m.in. OSF) |

**Sprzedaż (GTM)**

| Hasło | Co znaczy |
| --- | --- |
| GTM (go-to-market) | plan wejścia produktu na rynek: komu, jak i za ile sprzedajemy |
| ICP | profil idealnego klienta |
| Economic buyer | osoba, która zatwierdza wydatek (właściciel, prezes, rektor) |
| Champion | osoba wewnątrz organizacji, która chce Waterflow i przekonuje decydenta (osoba składająca wniosek) |
| SDR | handlowiec od pierwszego kontaktu i kwalifikacji leadów |
| Lead | potencjalny klient |
| Trigger zakupowy | zdarzenie, po którym klient jest gotów kupić (dostał / nie dostał dotacji) |
| Outbound / inbound | my piszemy do klienta / klient przychodzi do nas |
| Informacja handlowa | w prawie: każda wiadomość promująca usługi firmy; wymaga zgody odbiorcy |
| Design partner | pierwszy klient, który współtworzy produkt w zamian za wczesny dostęp |

## Źródła finansowania w Polsce

Firmy i instytucje w Polsce korzystają z sześciu głównych rodzin źródeł. Każda ma innego operatora, inne zasady raportowania i inny system do składania wniosków.

1. **Fundusze UE 2021–2027, programy krajowe:** FENG (innowacje i B+R w firmach, operatorzy PARP i NCBR), FERS (kompetencje, edukacja, uczelnie), FEnIKS (infrastruktura, klimat, środowisko), FERC (rozwój cyfrowy), FEPW (Polska Wschodnia).
2. **Fundusze UE, 16 programów regionalnych:** nabory prowadzą urzędy marszałkowskie.
3. **KPO (Krajowy Plan Odbudowy):** inwestycje muszą być zakończone i rozliczone do końca 2026 r., więc wiele organizacji jest teraz w fazie rozliczeń końcowych.
4. **Agencje krajowe:** NCN (badania podstawowe), NCBR (badania stosowane, B+R z firmami), NAWA (wymiana akademicka), ABM (badania medyczne), PARP (wsparcie MŚP), programy Ministra Nauki (np. „Granty na granty”).
5. **Programy UE zarządzane z Brukseli:** Horyzont Europa, Erasmus+, Interreg, LIFE, Digital Europe.
6. **Inne:** Fundusze EOG i norweskie, Fundusz Wyszehradzki, programy bilateralne, a także finansowanie zwrotne (pożyczki i gwarancje BGK, fundusze regionalne).

## Ile pieniędzy płynie przez fundusze

Fundusze UE 2021–2027 to ok. 33,4 tys. umów o łącznej wartości 316,1 mld zł (stan na 6 grudnia 2026), czyli średnio ok. 9,5 mln zł na projekt. KPO działa odwrotnie: ponad 871 tys. drobnych umów, średnio ok. 177 tys. zł.

| Źródło | Pula | Kto dostaje | Liczba umów | Średnio na projekt |
| --- | --- | --- | --- | --- |
| [FEnIKS](https://www.cupt.gov.pl/en/aktualnosc/various/polska-inauguruje-programy-europejskie-na-lata-2021-2027/) | 24,2 mld € (114,1 mld zł) | spółki energetyczne i transportowe, samorządy, GDDKiA | 287 (maj 2025) | ok. 66 mln zł (FEnIKS i FEPW razem) |
| [FENG](https://www.cupt.gov.pl/en/aktualnosc/various/polska-inauguruje-programy-europejskie-na-lata-2021-2027/) | 7,9 mld € (37,6 mld zł) | innowacyjne firmy, MŚP, konsorcja z uczelniami | brak danych | SMART zwykle 7–14 mln zł; Granty na Eurogranty ok. 60 tys. zł |
| [FERS](https://www.cupt.gov.pl/en/aktualnosc/various/polska-inauguruje-programy-europejskie-na-lata-2021-2027/) | 4 mld € (19,1 mld zł) | uczelnie, NGO, urzędy pracy, szkoły | brak danych | projekty uczelni ok. 1,7 mln zł |
| [FERC](https://www.cupt.gov.pl/en/aktualnosc/various/polska-inauguruje-programy-europejskie-na-lata-2021-2027/) | ok. 2 mld € (9,4 mld zł) | telekomy, administracja, samorządy | brak danych | brak danych |
| [FEPW](https://www.cupt.gov.pl/en/aktualnosc/various/polska-inauguruje-programy-europejskie-na-lata-2021-2027/) | 2,65 mld € (12,5 mld zł) | firmy i samorządy z 5 województw wschodnich | 41 (maj 2025) | ok. 66 mln zł (FEnIKS i FEPW razem) |
| [16 programów regionalnych](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/02/Otworz-sie-na-nowe-mozliwosci-2025.pdf) | 158,2 mld zł | MŚP, gminy, szpitale, szkoły | np. Lubelskie: 1 664 | Lubelskie: ok. 4,3 mln zł |
| [Fundusze UE razem](https://feniks.gov.pl/aktualnosci/) | – | wszyscy powyżej | 33 413 | ok. 9,5 mln zł |
| [KPO](https://www.pap.pl/aktualnosci/pelczynska-nalecz-podpisalismy-juz-600-tys-umow-na-inwestycje-z-kpo) | 59,8 mld € (25,27 mld € dotacji, 34,54 mld € pożyczek) | samorządy, firmy, szkoły, osoby | ponad 871 tys. | ok. 177 tys. zł |
| [NCN](https://www.gov.pl/web/nauka/jubileusz-narodowego-centrum-nauki--miliardy-na-rozwoj-innowacyjnej-polski) | ok. 1,68 mld zł rocznie (2026) | uczelnie, instytuty, naukowcy | ok. 34 tys. od 2011 r. | ok. 545 tys. zł |
| [Horyzont Europa](https://xyz.pl/?p=278175) | budżet UE; udział Polski 1,85% | uczelnie, instytuty, firmy | brak danych | firmy z PL łącznie ok. 1,14 mld € |

Średnie to wyliczenie: łączna kwota podzielona przez liczbę umów. Dane FEnIKS i FEPW pochodzą z maja 2025, pozostałe z 2026.

*Chart: Programy regionalne, FEnIKS i KPO to ponad 80% pieniędzy (alokacje 2021–2027: MFiPR (funduszeeuropejskie.gov.pl), KPO: NIK · bez NCN, NAWA, Horyzontu i Erasmus+ (inny okres i baza))*

Pieniądze są skoncentrowane w trzech miejscach: programach regionalnych, FEnIKS i KPO. FENG, kluczowy dla MŚP z B+R, to ok. 8% puli.

*Chart: KPO to ponad 90% wszystkich umów (KPO: MFiPR; Fundusze UE: Portal Funduszy Europejskich, 6.12.2026; NCN: MNiSW · brak podziału umów FE na programy)*

Pod względem liczby umów dominuje KPO, ale to setki tysięcy drobnych umów. Podziału 33,4 tys. umów funduszy UE na poszczególne programy nie ma w opublikowanych podsumowaniach; da się go policzyć z Listy projektów MFiPR.

*Chart: Największe nabory FENG przyciągają po kilkaset wniosków (komunikaty PARP i NCBR o naborach 2025–2026 · brak opublikowanych sum per instytucja)*

Instytucje pośredniczące nie publikują łącznej liczby wnioskodawców; podają ją dla każdego naboru osobno. Przykład skuteczności: w Ścieżce SMART dla konsorcjów (NCBR) z 515 wniosków do finansowania wybrano 64, czyli ok. 12%; pozostałe to trigger „nie dostał”.

## Wnioski dla Waterflow

Waterflow pasuje do dużych projektów grantowych z ciężką sprawozdawczością, a uczelnia, która się zgłosiła, jest właśnie w tym segmencie.

- **Segment docelowy:** ok. 33 tys. projektów UE, średnio prawie 10 mln zł, z harmonogramem, budżetem w kategoriach kosztów i raportami okresowymi. Tu jest PMO.
- **Poza zasięgiem:** setki tysięcy drobnych umów KPO, za małych na nasze narzędzie.
- **Nasza wartość:** każdy grantodawca ma inne zasady raportowania, kategorie kosztów, wzory wniosków i systemy (np. OSF w NCN, portal KE dla Horyzontu). Uczelnia prowadzi kilka takich rodzin naraz.
- **Uczelnia, która się zgłosiła:** typowe źródła uczelni to FERS, NCN, NAWA i Horyzont Europa. Do potwierdzenia, z których korzysta naprawdę.

## Wzory dokumentów i proces grantowy

Wszystkie główne źródła finansowania publikują wzory dokumentów i opis procesu, więc da się je zamodelować w Waterflow. Różnią się systemem, w którym składa się dokumenty, i rytmem raportowania.

| Źródło | Publikowane wzory | Gdzie opisany proces | System | Raportowanie |
| --- | --- | --- | --- | --- |
| [FENG (PARP, NCBR)](https://www.parp.gov.pl/harmonogram-naborow/grants/wspolfinansowanie-dzialan-edih-1) | wzór wniosku, instrukcja wypełniania, wzór umowy, kryteria wyboru | Regulamin wyboru projektów (RWP) dla każdego naboru | LSI PARP (wnioski), CST2021 (rozliczenia) | wnioski o płatność wg harmonogramu, nie rzadziej niż co 3 miesiące, z częścią sprawozdawczą |
| [FERS](https://efs.men.gov.pl/wp-content/uploads/2026/06/Zalacznik-nr-6b-WZOR-UMOWY-FERS-rzeczywiste_forma-papierowa-lipiec-2025-1.pdf) | wzór umowy o dofinansowanie, Zasady finansowania FERS | RWP + Zasady finansowania (rodzaje i terminy wniosków o płatność) | SOWA EFS (wnioski), CST2021 | wnioski o płatność w okresach z umowy (miesiąc, kwartał) |
| [Wytyczne 2021–2027 (wszystkie fundusze UE)](https://www.gov.pl/web/ncbr/dokumenty-programowe) | wytyczne kwalifikowalności wydatków, monitorowania, kontroli | wspólne dla wszystkich programów UE | – | – |
| [KPO](https://www.gov.pl/attachment/ed60e44d-a576-4ac1-acc3-f1138d14425a) | wzór umowy o objęcie przedsięwzięcia wsparciem, osobny dla każdego naboru | Regulamin wyboru przedsięwzięć | WOD2021 (wnioski), CST2021 (rozliczenia) | wnioski o płatność, kamienie milowe |
| [NCN](https://ncn.gov.pl/sites/default/files/pliki/formularze/opus31-wzor-umowy.pdf) | wzór umowy dla każdego konkursu (OPUS, PRELUDIUM, SONATA BIS, MAESTRO) | Regulamin przyznawania środków | OSF (ZSUN/OSF, prowadzi OPI) | raporty roczne i raport końcowy |
| [NAWA](https://nawa.gov.pl/images/Preludium-Bis-5/Wzor-raportu.pdf) | wzór umowy, wzór raportu końcowego, Podręcznik Beneficjenta | Regulamin programu | system NAWA | raport końcowy do 30 dni po zakończeniu projektu |
| [NCBR (Fundusze EOG i norweskie)](https://www.gov.pl/web/ncbr/realizacja-projektu3) | wzór umowy, wzory raportów okresowych, przewodnik kwalifikowalności kosztów | strona „Realizacja projektu” dla każdego programu | LSI NCBR | raport okresowy do 60 dni po zakończeniu okresu |
| [Horyzont Europa](https://ec.europa.eu/info/funding-tenders/opportunities/docs/2021-2027/common/agr-contr/general-mga_horizon-euratom_en.pdf) | Model Grant Agreement (wersja 1.2 z 1 czerwca 2026), szablony raportów okresowych | Annotated Grant Agreement (umowa z komentarzem i przykładami) | Funding & Tenders Portal | raport okresowy (część techniczna A i B + finansowa) do 60 dni po zakończeniu okresu |
| [Erasmus+ (FRSE)](https://erasmusplus.org.pl/uploaded_files/1759780261_1759752673raporty-koncowe-ka220-hed-2022-2024-prezentacja-03.pdf) | wzory umów finansowych i załączników, wzór umowy z uczestnikiem mobilności | zasady umowy dla każdej akcji (KA131, KA220) | Beneficiary Module (KE), FRSE Online | raport końcowy do 60 dni po zakończeniu projektu |

**Wspólny cykl życia projektu grantowego** (u każdego grantodawcy te same etapy, inne nazwy):

1. Nabór: ogłoszenie, regulamin, kryteria.
2. Wniosek: formularz w systemie grantodawcy, budżet, harmonogram.
3. Ocena: formalna i merytoryczna, lista rankingowa, procedura odwoławcza.
4. Umowa: podpisanie wg wzoru, załączniki (harmonogram płatności, budżet).
5. Realizacja: zadania, zatrudnienie zespołu, zamówienia, ewidencja wydatków.
6. Raportowanie okresowe: wnioski o płatność lub raporty roczne, wskaźniki, kamienie milowe.
7. Zmiany: aneksy, przesunięcia w budżecie.
8. Raport końcowy i rozliczenie, potem kontrola i okres trwałości.

**Wniosek dla Waterflow:** wzory są publiczne, więc możemy przygotować gotowe szablony projektu dla każdego grantodawcy (etapy, terminy raportów, kategorie kosztów). Uczelnia korzysta z kilku systemów naraz (CST2021, SOWA EFS, OSF, Funding & Tenders Portal, Beneficiary Module). Waterflow ich nie zastępuje, tylko spina terminy, informacje i dokumenty z nich w jednym miejscu.

## Proces grantowy w Waterflow

Waterflow prowadzi projekt od przygotowania wniosku do rozliczenia. Nabór i ocena są po stronie grantodawcy: Waterflow pilnuje ich terminów, a dane z wniosku przenosi wprost do projektu.

*Diagram: Beneficjent i partnerzy pracują w Waterflow (proces grantowy w Waterflow · 8 etapów, cykl raportowania)*

Etapy 5–7 powtarzają się co okres rozliczeniowy, aż do raportu końcowego.

Proces ma cztery fazy:

1. **Wniosek:** nabór, przygotowanie i złożenie wniosku, ocena (etapy 1–3).
2. **Umowa:** podpisanie umowy o dofinansowanie i umowy partnerskiej (etap 4).
3. **Realizacja:** realizacja, zmiany i raporty okresowe; powtarza się co okres rozliczeniowy (etapy 5–7).
4. **Rozliczenie:** raport końcowy, kontrola i archiwum, czyli zamknięcie projektu (etap 8).

*Diagram: Projekt grantowy z perspektywy klienta: cztery fazy, każda kończy się dokumentami (model kaskadowy projektu grantowego · 4 fazy i ich deliverables)*

Z perspektywy klienta projekt grantowy to kaskada: każda faza kończy się zestawem dokumentów, które otwierają następną. Waterflow pilnuje, żeby w każdej fazie te dokumenty powstały na czas i w uzgodnionej wersji.

**Dokumenty na każdym etapie (propozycja roli Waterflow do potwierdzenia):**

1. **Nabór:** ogłoszenie, regulamin wyboru projektów, kryteria wyboru, wzór wniosku, wzór umowy, instrukcja wypełniania.
   - Waterflow: szablon projektu pod danego grantodawcę.
2. **Wniosek:** formularz w systemie grantodawcy, budżet w kategoriach kosztów, harmonogram zadań, opis zespołu, oświadczenia, list intencyjny lub umowa konsorcjum.
   - Waterflow: przygotowanie wniosku w jednym miejscu: proces i terminy przygotowania, uzgodnienia między zespołami i partnerami, budżet i harmonogram, załączniki i oświadczenia.
3. **Ocena:** wezwania do uzupełnień, karta oceny, lista rankingowa, ewentualny protest.
   - Waterflow: terminy odpowiedzi na wezwania.
4. **Umowa:** dokumenty do podpisania umowy, umowa wg wzoru, harmonogram płatności, zabezpieczenie (np. weksel).
   - Waterflow: proces projektu zakładany z umowy: etapy, kamienie milowe, terminy raportów.
5. **Realizacja:** umowy z zespołem, zamówienia i faktury, ewidencja wydatków, dokumentacja wskaźników, materiały promocyjne.
   - Waterflow: pilnowanie procesu, alignment między zespołami na podstawie informacji z projektu, zbieranie potwierdzeń i dokumentów.
6. **Zmiany:** wniosek o zmianę, aneks do umowy, przesunięcia w budżecie.
   - Waterflow: ślad zmian i aktualizacja harmonogramu.
7. **Raporty okresowe:** wniosek o płatność (fundusze UE), raport roczny (NCN), raport okresowy (Horyzont Europa).
   - Waterflow: kompletowanie danych i dokumentów przed terminem raportu.
8. **Rozliczenie:** raport końcowy, wniosek o płatność końcową, kontrola i audyt, dokumenty z okresu trwałości.
   - Waterflow: archiwum projektu gotowe do kontroli.

## Triggery zakupowe: publiczne źródła

Mamy cztery triggery zakupowe: podmiot dostał dotację albo podmiot jej nie dostał. Oba widać publicznie, bo listy ocenionych projektów w funduszach UE obejmują zarówno wybrane, jak i odrzucone wnioski.

- **Dostał dotację:** musi w kilka tygodni zorganizować projekt (zespół, harmonogram, budżet, raporty). Waterflow sprzedajemy jako narzędzie do realizacji.
- **Nie dostał dotacji:** zwykle składa wniosek ponownie w kolejnym naborze albo realizuje część projektu z własnych środków. Waterflow sprzedajemy jako narzędzie do lepszego przygotowania następnego wniosku i prowadzenia projektu bez dotacji.
- **Myśli o dotacji:** szykuje się do naboru, szuka partnerów albo ludzi do projektu. Waterflow sprzedajemy jako narzędzie do przygotowania wniosku i do prowadzenia projektu od pierwszego dnia po wygranej.
- **Rekrutuje project managera do dotacji:** szuka kierownika lub koordynatora projektu grantowego. Ma projekt (albo zaraz będzie miał) i brakuje mu ludzi do jego prowadzenia.

### Źródła triggerów zakupowych: podmiot dostał dotację

| Trigger | Źródło | Co widać | Uwagi |
| --- | --- | --- | --- |
| Dostała grant (przed umową) | [Listy ocenionych projektów PARP i NCBR (FENG)](https://feng.parp.gov.pl/storage/grants/documents/1368/Lista-ocenionych-projektow-16.01.2026-r.---02.04.2026-r.pdf) | nazwa wnioskodawcy, tytuł, koszt projektu, przyznana kwota | publikowane po każdym naborze; moment tuż przed podpisaniem umowy |
| Dostała grant (przed umową) | [Listy rankingowe NCN](https://ncn.gov.pl/sites/default/files/listy-rankingowe/opus-26-bez-lap_lr_wszystko.pdf) | kierownik projektu, jednostka (wydział), kwota | kilka razy w roku, wg harmonogramu konkursów; widać, które wydziały uczelni wygrywają |
| Dostała grant (przed umową) | [Wyniki konkursów NCBR](https://www.gov.pl/web/ncbr/lider-xv---wyniki-oceny-merytorycznej-wnioskow-zlozonych-w-konkursie) | lista rankingowa, decyzje o finansowaniu | po każdym konkursie |
| Realizuje projekt UE | [Mapa Dotacji UE](https://mapadotacji.gov.pl/projekty/1674627/?lang=en) | beneficjent, wartość projektu, dofinansowanie, program, działanie, województwo | wyszukiwarka z mapą, perspektywa 2021–2027 |
| Realizuje projekt UE | [Lista projektów MFiPR](https://www.gov.pl/web/fundusze-regiony/lista-projektow-realizowanych-z-funduszy-europejskich-2014-2020---30-czerwca-2026-roku) | każdy projekt i beneficjent, plik Excel | aktualizowana co miesiąc; znalazłem plik dla 2014–2020, wersję 2021–2027 trzeba namierzyć |
| Realizuje projekt UE | [Kohesio (KE)](https://kohesio.ec.europa.eu/pl/informacje) | projekty i beneficjenci z całej UE, dane do pobrania | projekty 2021–2027 dochodzą stopniowo |
| Realizuje projekt KPO | [kpo.gov.pl, „Sprawdź inwestycje z KPO”](https://biznes.interia.pl/gospodarka/news-tak-przez-polske-plyna-pieniadze-z-kpo-jest-sposob-na-sprawd,nId,7984516) | mapa inwestycji, zestawienia umów i beneficjentów | KPO kończy się z końcem 2026, więc to raczej trigger „rozliczenie” niż „nowy projekt” |
| Realizuje projekt cyfrowy | [CPPC, zestawienie umów w realizacji](https://www.gov.pl/web/cppc/strona-glowna) | aktualna lista umów z FERC, FERS i KPO |  |
| Realizuje projekt Horyzont Europa | [CORDIS](https://www.cordis.europa.eu/projects/en) | projekty i organizacje, pełne dane do pobrania jako open data | do tego dashboard Horyzontu z filtrem po kraju i organizacji |
| Kupuje narzędzia lub usługi | [e-Zamówienia, Biuletyn Zamówień Publicznych](https://media.ezamowienia.gov.pl/pod/2020/12/BZP-5.1.pdf) | ogłoszenia i plany postępowań, przeglądanie bez logowania | plany postępowań pokazują zakupy z wyprzedzeniem |
| Kupuje narzędzia lub usługi | [TED (zamówienia powyżej progów UE)](https://europa.eu/youreurope/business/selling-in-eu/public-contracts/search-bid-public-tender/indexamp_pl.htm) | ogłoszenia dużych zamówień publicznych |  |

### Źródła triggerów zakupowych: podmiot nie dostał dotacji

| Źródło | Co widać | Uwagi |
| --- | --- | --- |
| [Listy ocenionych projektów PARP (np. INNOSTART, FENG)](https://www.gov.pl/attachment/b2a3e0db-dfdf-4b46-8563-2231920a1fb2) | osobna część „Projekty niewybrane do dofinansowania”: nazwa wnioskodawcy, tytuł, koszt, liczba niespełnionych kryteriów | najlepsze źródło: widać też, czy odpadł formalnie, czy merytorycznie |
| [Listy ocenionych projektów NCBR (Ścieżka SMART, FENG)](https://www.gov.pl/attachment/76136cec-91c7-481a-a249-450d61ef4b06) | wszystkie ocenione wnioski ze statusem (wybrany, skierowany do II etapu, niewybrany) |  |
| [Listy rankingowe NCBR (np. LIDER)](https://www.gov.pl/web/ncbr/lider-xv---wyniki-oceny-merytorycznej-wnioskow-zlozonych-w-konkursie) | lista wszystkich projektów ocenianych merytorycznie |  |
| [Listy rezerwowe NCN](https://ncn.gov.pl/sites/default/files/listy-rankingowe/opus25_lr_rez.pdf) | wnioski, które były blisko finansowania | NCN nie publikuje odrzuconych, tylko listy rankingowe i rezerwowe |

Do sprawdzenia: Horyzont Europa i Erasmus+ nie publikują odrzuconych wniosków, więc tam trigger „nie dostał” jest niewidoczny. Regionalne programy FE publikują listy ocenionych projektów podobnie jak PARP i NCBR, ale trzeba to potwierdzić dla konkretnych województw.

**Monitoring po odrzuceniu:** organizacja, która nie dostała dotacji, zostaje na liście obserwowanych. Sprawdzamy, czy znowu złoży wniosek; jeśli tak, przechodzi do triggera „podmiot myśli o dotacji”.

- Harmonogram naborów: kiedy rusza kolejna runda tego samego programu lub działania; w karcie leada zapisujemy jej datę.
- Sygnały przygotowań: ogłoszenie o naborze partnera, oferta pracy przy projektach, post o nowym wniosku.
- Listy kolejnej rundy: czy organizacja jest na liście wniosków ocenionych lub wybranych (wtedy przechodzi do triggera „podmiot dostał dotację”).
- Moment kontaktu: przed otwarciem kolejnego naboru, gdy zaczyna się praca nad wnioskiem.

### Źródła triggerów zakupowych: podmiot myśli o dotacji

Ten trigger pojawia się najwcześniej: przed złożeniem wniosku. Informacje bierzemy tylko z publicznie dostępnych źródeł w internecie.

| Źródło | Co widać | Uwagi |
| --- | --- | --- |
| Ogłoszenia o otwartym naborze partnera (art. 39 ustawy wdrożeniowej), np. [Uniwersytet Medyczny we Wrocławiu](https://www.umw.edu.pl/sites/default/files/2026-01/Og%C5%82oszenie%20o%20otwartym%20naborze%20na%20partnera%20TECHKRYT%2012022026-sig-sig.pdf), [Miasto Chełm](https://samorzad.gov.pl/attachment/6ee510ba-b233-4210-883f-8ab18345af93) | kto przygotowuje wniosek, do jakiego programu i działania, zakres projektu, termin i kontakt | podmioty publiczne muszą ogłosić nabór partnera przed złożeniem wniosku partnerskiego; publikują je w BIP i na swoich stronach |
| [Partner Search na Funding & Tenders Portal](https://webgate.ec.europa.eu/funding-tenders-opportunities/spaces/IT/pages/8912929/Find+partners) | organizacje, które szukają partnerów do konkretnego naboru UE (Horyzont Europa i inne), z profilem | programy UE; kontakt przez portal |
| Oferty pracy na portalach i LinkedIn | rekrutacja specjalisty ds. funduszy, grant writera, koordynatora projektu | sygnał przygotowań i jednocześnie braku ludzi (cecha ICP) |
| Posty i aktualności firm (LinkedIn, strona www, lokalne media) | „przygotowujemy wniosek”, „planujemy inwestycję z dofinansowaniem” | ręczny research lub monitoring słów kluczowych |
| BIP gmin i powiatów | uchwały o przystąpieniu do projektu, zabezpieczeniu wkładu własnego, zmiany w wieloletniej prognozie finansowej | segment samorządowy, niższy priorytet |
| Wykazy projektów strategicznych i ZIT w programach regionalnych | projekty zaplanowane do złożenia w trybie niekonkurencyjnym | lista z nazwami beneficjentów, z dużym wyprzedzeniem |
| Harmonogram naborów + listy „nie dostał” z poprzednich rund | kto pasuje profilem do zbliżającego się naboru i już raz próbował | łączymy z triggerem „nie dostał dotacji” |

Kontakt podlega tym samym ograniczeniom co pozostałe triggery: pierwszy kontakt jako zaproszenie do bycia design partnerem i rozmowa o problemie, bez oferty. Kontakt z ogłoszenia o naborze partnera służy sprawie partnerstwa, więc nie używamy go do sprzedaży.

### Źródła triggerów zakupowych: rekrutacja project managera do dotacji

Ogłoszenie o pracę na kierownika projektu grantowego to jeden z najmocniejszych sygnałów: organizacja sama mówi, że potrzebuje kogoś do prowadzenia projektu.

| Źródło | Co widać | Uwagi |
| --- | --- | --- |
| Portale pracy (Pracuj.pl, LinkedIn Jobs, Indeed) | stanowiska typu kierownik projektu, koordynator projektu UE, specjalista ds. rozliczania dotacji; często nazwa programu i numer projektu | wyszukiwanie po słowach: „projekt UE”, „FERS”, „FENG”, „KPO”, „dofinansowanie” |
| Strony karier i BIP uczelni, gmin, instytucji | ogłoszenia o naborze na stanowisko w projekcie, z tytułem projektu i okresem zatrudnienia | podmioty publiczne publikują nabory w BIP |
| ngo.pl (ogłoszenia o pracę w organizacjach) | fundacje i stowarzyszenia szukające koordynatorów projektów | segment NGO |
| Ogłoszenia w samym projekcie | regulaminy rekrutacji personelu projektu, zapytania ofertowe na zarządzanie projektem | zapytania ofertowe widać w Bazie Konkurencyjności |

**Jak łączyć z innymi triggerami:** ogłoszenie z numerem projektu sprawdzamy na listach wyników; jeśli projekt już wygrał, lead dostaje trigger „dostał dotację”. Jeśli rekrutacja jest przed naborem, to trigger „myśli o dotacji”.

**Moment kontaktu:** zaraz po publikacji ogłoszenia; rekrutacja trwa tygodnie, a projekt już biegnie.

### Źródła triggerów zakupowych: podcasty i wystąpienia

Ktoś z organizacji mówi publicznie o grantach: w podcaście, wywiadzie wideo albo na webinarze. To sygnał dla każdego z czterech triggerów, a często od razu wskazuje championa.

| Co mówi | Trigger | Gdzie szukać |
| --- | --- | --- |
| planuje wniosek, opowiada o przygotowaniach | myśli o dotacji | Spotify, Apple Podcasts, YouTube: wyszukiwanie po nazwach programów (FENG, FERS, KPO, Horyzont) i słowach „grant”, „dotacja” |
| szuka kierownika projektu, mówi o braku ludzi do grantów | rekrutuje PM-a | odcinki o zespole i rekrutacji; LinkedIn Live, webinary branżowe |
| opowiada o realizacji projektu, raportach, rozliczeniu | dostał dotację | wywiady z beneficjentami, studia przypadku, podcasty branżowe (startupy, NGO, uczelnie) |
| mówi o frustracji po przegranym naborze | nie dostał dotacji | odcinki o błędach i lekcjach z wniosków; komentarze pod wynikami naborów |

**Jak użyć:** zapisujemy w karcie leada odcinek, minutę i cytat; w pierwszej wiadomości odnosimy się do tego, co rozmówca powiedział, i zapraszamy go do rozmowy o tym problemie jako design partnera. Transkrypcje na YouTube pozwalają przeszukiwać odcinki po słowach.

**Jak to wykorzystać:**

- Śledzić listy rankingowe NCN, PARP i NCBR i odzywać się w oknie między wynikiem a podpisaniem umowy.
- Mapa Dotacji, Kohesio i CORDIS pozwalają zbudować listę organizacji, które prowadzą kilka projektów naraz (powyżej 3–5 to kandydaci na PMO).
- W BZP szukać fraz typu „system do zarządzania projektami”, „obsługa projektu”, „rozliczanie projektu”: to organizacje, które już płacą za ten problem.
- Do sprawdzenia: oferty pracy typu „koordynator projektu” lub „specjalista ds. rozliczeń” (portale pracy, BIP uczelni). Nowy etat przy projekcie to też trigger.

### Dane dostępne o podmiocie, który dostał grant

Każde źródło podaje nazwę podmiotu, tytuł projektu i kwotę. Najbogatsze są listy ocenionych projektów FENG i CORDIS. Imię i nazwisko osoby kontaktowej daje tylko NCN (kierownik projektu).

| Program / źródło | Dane per podmiot | Format |
| --- | --- | --- |
| [FENG: listy ocenionych projektów NCBR](https://www.gov.pl/attachment/9240eaa5-a3ba-4827-8567-76100aeb70b9) | numer wniosku, nazwa wnioskodawcy, tytuł projektu, koszt całkowity, koszt kwalifikowalny, wnioskowana i rekomendowana kwota dofinansowania, liczba punktów, status, uwagi | PDF po każdym naborze |
| [FENG: listy ocenionych projektów PARP](https://feng.parp.gov.pl/storage/grants/documents/1368/Lista-ocenionych-projektow-16.01.2026-r.---02.04.2026-r.pdf) | numer wniosku, nazwa wnioskodawcy, tytuł, przyznana kwota, część kryteriów (np. przynależność do Krajowego Klastra Kluczowego, stopa bezrobocia w powiecie) | PDF po każdym naborze |
| [Wszystkie programy FE 2021–2027: Mapa Dotacji UE](https://mapadotacji.gov.pl/projekty/1674627/?lang=en) | tytuł, beneficjent, wartość projektu, dofinansowanie UE, województwo, powiat, program, działanie, fundusz, opis projektu | strona www z wyszukiwarką |
| Wszystkie programy FE 2021–2027: lista operacji (art. 49 rozporządzenia 2021/1060) | wg rozporządzenia: nazwa beneficjenta, czy to przedsiębiorstwo, nazwa i cel operacji, daty rozpoczęcia i zakończenia, koszt całkowity, fundusz i cel szczegółowy, stopa dofinansowania UE, lokalizacja, rodzaj interwencji (zakres pola do weryfikacji w pliku) | Excel, aktualizowany co najmniej co 4 miesiące |
| [NCN: listy rankingowe](https://www.ncn.gov.pl/sites/default/files/listy-rankingowe/opus27-lr.pdf) | pozycja na liście, panel, tytuł projektu, kierownik projektu, nazwa podmiotu, jednostka (wydział), partnerzy, przyznane finansowanie | PDF po każdym konkursie |
| [NCN: baza projektów](https://projekty.ncn.gov.pl/en/index.php?konkurs=82) | kierownik projektu, jednostka, konkurs, panel, słowa kluczowe, kupowana aparatura | wyszukiwarka www |
| [Horyzont Europa: CORDIS](https://www.cordis.europa.eu/projects/en) | projekt: cel, koszt, dofinansowanie UE, daty, typ działania; organizacja: nazwa, typ, rola w projekcie (koordynator lub partner), adres, strona www, czy MŚP | open data (CSV/Excel) do pobrania |
| [KPO: kpo.gov.pl](https://biznes.interia.pl/gospodarka/news-tak-przez-polske-plyna-pieniadze-z-kpo-jest-sposob-na-sprawd,nId,7984516) | mapa inwestycji, zestawienia umów i beneficjentów | zakres pól do sprawdzenia |
| NAWA, Erasmus+ | brak danych | do sprawdzenia |

Uwaga: dane o osobach (np. kierownik projektu w NCN) to dane osobowe. Kontakt B2B jest możliwy, ale trzeba to uwzględnić w procesie outboundu (RODO).

### Kontakty (e-mail, telefon): skąd i na jakich zasadach

E-mail i telefon da się znaleźć publicznie, ale w Polsce wysłanie oferty e-mailem lub telefonem bez uprzedniej zgody jest zakazane także w relacji B2B. To zmienia projekt outboundu.

**Gdzie szukać kontaktów:**

- Strona firmy lub uczelni: zakładka kontakt, zespół, biuro projektów; na uczelniach katalogi pracowników i BIP.
- [CEIDG](https://api.sejm.gov.pl/eli/acts/DU/2022/541/text/U/D20220541Lj.pdf): dla jednoosobowych działalności e-mail, strona www i telefon, jeśli przedsiębiorca je podał.
- KRS: skład zarządu (nazwiska), bez kontaktów.
- NCN: kierownik projektu i jednostka z listy rankingowej, kontakt na stronie wydziału.
- Płatne bazy B2B z danymi z CEIDG, KRS i REGON (np. [Obeg: e-mail 0,09 zł, telefon 0,18 zł za rekord](https://hackceleration.com/pl/labs/polski/baza-firm)).

**Ograniczenia prawne (do potwierdzenia z prawnikiem):**

- [Art. 398 Prawa komunikacji elektronicznej](https://www.prawo.pl/biznes/zgody-marketingowe-i-kontakty-handlowe-co-mowi-prawo-komunikacji-elektronicznej,530981.html) zakazuje wysyłania informacji handlowej (w tym marketingu bezpośredniego) e-mailem i telefonem bez uprzedniej zgody odbiorcy. Przepis nie różnicuje osób fizycznych i firm.
- Wg UOKiK już telefon z prośbą o zgodę na przedstawienie oferty jest marketingiem bezpośrednim.
- Kontakty osób (imię, nazwisko, e-mail służbowy) to dane osobowe: RODO wymaga podstawy przetwarzania i poinformowania osoby, skąd mamy jej dane.

**Kanały, które omijają problem zgody (do przemyślenia):**

- Spotkania na wydarzeniach (konferencje grantowe, dni informacyjne NCN, PARP, KPK), zgodnie z taktyką Marka.
- List tradycyjny na adres firmy (poczta papierowa nie jest środkiem komunikacji elektronicznej).
- Partnerzy, którzy już mają relację: firmy doradcze piszące wnioski grantowe.
- Inbound: treści i webinary o rozliczaniu grantów, formularz zgód na stronie.
- LinkedIn: status prawny wiadomości handlowych do sprawdzenia.

### Pierwszy kontakt bez ofertowania

Przeformułowanie oferty nie zmienia jej charakteru prawnego: informacja handlowa to każda informacja służąca bezpośrednio lub pośrednio promowaniu usług albo wizerunku przedsiębiorcy. Liczy się cel wiadomości, nie słowa. Realne są dwa typy pierwszego kontaktu, które mają inny cel niż sprzedaż (oba to szara strefa, do potwierdzenia z prawnikiem).

**A. Zaproszenie do bycia design partnerem i rozmowa o problemie (customer discovery)**:

1. Kim jestem: założyciel, prowadzę badanie o tym, jak organizacje zarządzają projektami grantowymi.
2. Dlaczego ta osoba: realizuje projekt z \[program\] (fakt publiczny, bez gratulacji sprzedażowych).
3. Zaproszenie: do bycia design partnerem; zaczynamy od krótkiej rozmowy o ich doświadczeniach z raportowaniem i koordynacją.
4. Czego nie będzie: brak oferty, prezentacji produktu, cen, linków do demo.
5. Możliwość odmowy i informacja, skąd mamy kontakt (RODO).

Warunek: to musi być prawdziwe badanie. Jeśli rozmowa zejdzie na Waterflow, to z inicjatywy rozmówcy.

**E-mail: prośba o rozmowę badawczą (wersja robocza)**

Temat: Rozmowa o zarządzaniu projektami grantowymi (badanie)

> Dzień dobry \[Imię\],
>
> nazywam się Marek Budkowski i jestem założycielem młodego startupu Waterflow Labs. Jesteśmy na etapie poznawania rynku: chcemy zrozumieć, jak organizacje realizujące projekty grantowe radzą sobie z raportowaniem, koordynacją zespołu i dokumentacją.
>
> Piszę do Pana/Pani, ponieważ \[organizacja\] realizuje projekt w ramach \[program\] (informacja z publicznej listy \[źródło\]).
>
> Szukamy kilku organizacji, które zostaną design partnerami Waterflow: dostaną wczesny dostęp i realny wpływ na to, jak narzędzie będzie działać. Zaczynamy od rozmowy o problemie: czy znalazłby Pan/znalazłaby Pani 20 minut, żeby opowiedzieć o swoich doświadczeniach? Interesuje nas, co w realizacji projektu zajmuje najwięcej czasu i co dziś działa, a co nie. To nie będzie prezentacja sprzedażowa.
>
> Jeśli temat nie jest dla Pana/Pani interesujący, proszę po prostu odpisać „nie”, a nie będę się więcej kontaktować. Pana/Pani adres pochodzi z \[źródło kontaktu\]; informację o przetwarzaniu danych znajdzie Pan/Pani tutaj: \[link do klauzuli RODO\].
>
> Z pozdrowieniami,\
Marek Budkowski\
Waterflow Labs, marek@waterflow.app

Pytanie o dopasowanie produktu („czy nasz produkt pasowałby do rozwiązania Waszych problemów”) celowo nie jest w e-mailu: zmienia charakter wiadomości na handlowy. Zadajemy je na końcu rozmowy, jeśli rozmówca jest zainteresowany.

**B. Prośba o zgodę na przesłanie informacji**

1. Kim jestem i czego dotyczyłaby informacja (temat, nie treść oferty).
2. Jakim kanałem (e-mail lub telefon).
3. Pytanie o zgodę, bez zachęt i argumentów sprzedażowych.

Ryzyko B: UOKiK uznał telefon z prośbą o zgodę za marketing bezpośredni; dla e-maila stanowisko do sprawdzenia.

## Zasada messagingu: design partner i discovery problemu

Każda wiadomość outboundowa, niezależnie od triggera, to zaproszenie do bycia design partnerem Waterflow i rozmowa o problemie. Nie sprzedajemy produktu, nie pokazujemy cennika, nie umawiamy demo w pierwszej wiadomości.

**Ból, w który celujemy:** zarządzanie procesem przygotowania i składania wniosku (terminy, wersje dokumentów, załączniki i oświadczenia, uzgodnienia z zespołami i partnerami), a nie jego merytoryka. Nie obiecujemy lepszej treści wniosku ani większej szansy na wygraną.

- **Co dostaje design partner:** wczesny dostęp do Waterflow, realny wpływ na produkt, bezpośredni kontakt z founderami.
- **Czego oczekujemy:** rozmowy discovery o problemie, testu na własnym projekcie grantowym, regularnej informacji zwrotnej.
- **Pytania discovery:** co w projekcie grantowym zajmuje najwięcej czasu; jak dziś uzgadniacie pracę zespołów i partnerów; gdzie gubią się dokumenty, wersje i decyzje; co było najtrudniejsze przy ostatnim wniosku lub raporcie; czym to dziś ogarniacie.
- **Uwaga prawna:** zaproszenie bez ceny i oferty jest bliżej rozmowy badawczej niż informacji handlowej, ale granica nie jest ostra; do potwierdzenia z prawnikiem przed wysyłką na zimno.

## Szkielet outboundu: podmiot dostał dotację

Główny przekaz (wersja Marka): „Dostaliście dotację. Będziecie musieli spędzić dużo czasu na raportowaniu, koordynacji wniosków i potwierdzeń. Możemy to rozwiązać naszym softwarem.”

Elementy wiadomości w tej kolejności:

1. **Trigger:** dostaliście dotację (konkretny konkurs lub program z listy rankingowej).
2. **Ból:** czeka Was dużo czasu na raportowaniu, koordynacji wniosków i partnerów, wersjonowaniu dokumentów i zbieraniu potwierdzeń (podkładki na wszystko) (rodzaj raportów i ich rytm zależny od grantodawcy).
3. **Rozwiązanie:** Waterflow pilnuje procesu projektu i uzgadnia zespoły na podstawie informacji, terminów i dokumentów.
4. **Wezwanie do działania:** zaproszenie do bycia design partnerem; pierwszy krok to rozmowa o problemie, bez pokazu i oferty.

## Szkielet outboundu: podmiot nie dostał dotacji

Główny przekaz (wersja Marka): „Składaliście wniosek o grant, wiecie, jakie to trudne. Pomożemy Wam w tym kolejnym razem.”

Elementy wiadomości w tej kolejności:

1. **Trigger:** składaliście wniosek w \[konkurs lub program\] (publiczna lista ocenionych projektów). Bez wytykania wyniku: nie piszemy „nie dostaliście”, tylko odnosimy się do wysiłku przy wniosku.
2. **Ból:** przygotowanie wniosku to dużo pracy: koordynacja zespołu i partnerów, wersje dokumentów, budżet, załączniki i terminy.
3. **Rozwiązanie:** Waterflow porządkuje przygotowanie wniosku i zachowuje całą pracę z poprzedniego podejścia, więc kolejny wniosek nie zaczyna się od zera.
4. **Haczyk czasowy:** najbliższy nabór w tym samym lub podobnym programie (z harmonogramu 2027).
5. **Wezwanie do działania:** zaproszenie do bycia design partnerem; pierwszy krok to rozmowa o tym, co było najtrudniejsze przy ostatnim wniosku.

Dopasowanie do powodu odrzucenia (widocznego na listach PARP i NCBR):

- **Odrzucony formalnie** (niespełnione kryteria obligatoryjne): akcent na kompletność dokumentów, załączników i terminów.
- **Odrzucony merytorycznie lub na liście rezerwowej:** akcent na lepszą organizację pracy nad wnioskiem i szybki powrót w kolejnym naborze.

Uwaga: Waterflow nie obiecuje, że wniosek wygra, i nie poprawia jego treści merytorycznej; porządkuje proces przygotowania i składania.

## Szkielet outboundu: podmiot myśli o dotacji

Główny przekaz: masz przed sobą mega trudny proces wnioskowania; pomożemy Ci w nim naszym softwarem, a jeśli dostaniesz dofinansowanie, pomożemy Ci też zrealizować projekt.

Elementy wiadomości:

1. **Kontekst:** skąd wiemy (ogłoszenie o naborze partnera, post, oferta pracy), nazwa naboru i jego termin.
2. **Problem:** wniosek pisany pod presją terminu, załączniki i oświadczenia rozproszone w mailach, koordynacja partnerów, budżet i harmonogram w kilku wersjach.
3. **Rozwiązanie:** Waterflow prowadzi proces przygotowania i składania wniosku (nie jego merytorykę), a po wygranej projekt zakłada się wprost z wniosku.
4. **Prośba:** zaproszenie do bycia design partnerem; pierwszy krok to rozmowa o tym, jak przygotowują wnioski, bez oferty.

Czas: kontakt na kilka tygodni przed końcem naboru, nie w ostatnim tygodniu, gdy zespół nie ma czasu na rozmowy.

## Harmonogram 2027: wydarzenia i terminy wyników

Kalendarz obejmuje wszystkie programy z tego dokumentu. Są w nim trzy typy dat: nabory (ktoś właśnie pisze wniosek), wyniki (trigger „dostał / nie dostał”) i wydarzenia (spotkania na żywo). Część harmonogramów na 2027 nie jest jeszcze opublikowana; te pozycje są oznaczone.

| Kiedy (2027) | Program | Co | Typ |
| --- | --- | --- | --- |
| do 31 marca | [FENG (PARP)](https://www.parp.gov.pl/storage/grants/documents/1368/Ogloszenie-o-naborze_2.12FENG_nabor_2026_23102026.pdf) | Granty na Eurogranty: nabór od 19 listopada 2026 | nabór |
| 19 stycznia – 29 kwietnia | [FENG (PARP)](https://www.parp.gov.pl/storage/grants/documents/771/Ogloszenie-o-naborze_2.25FENG_nabor_2026_17122026a.pdf) | Promocja marki innowacyjnych MŚP | nabór |
| 4 stycznia – 31 marca | [FEnIKS (NFOŚiGW)](https://www.gov.pl/web/nfosigw/nabory-zakonczone) | nabory przesunięte na 2027 | nabór |
| początek lutego | [Erasmus+](https://tu-dresden.de/forschung-transfer/services-fuer-forschende/european-project-center/ressourcen/dateien/dokumente/erasmus-factsheet) | Capacity Building in Higher Education | nabór |
| ok. 18 lutego | [Erasmus+](https://www.oph.fi/en/news/2026/final-calls-erasmus-programming-period-now-open) | KA1 mobilność (szkolnictwo wyższe i inne sektory); nabór 2027 otwarty 18 listopada 2026 | nabór |
| 16 lutego / 4 marca | [Erasmus+](https://www.zabala.eu/news/erasmus-calls-2027/) | Erasmus Mundus Joint Masters / European Universities | nabór |
| ok. 9 marca | [Erasmus+](https://www.oph.fi/en/news/2026/final-calls-erasmus-programming-period-now-open) | KA2 Partnerstwa współpracy | nabór |
| do 15 marca | [NCN](https://ncn.gov.pl/en/finansowanie-nauki/konkursy/harmonogram) | SONATINA 11 (od 15 grudnia 2026) | nabór |
| marzec | [NCN](https://ncn.gov.pl/en/finansowanie-nauki/konkursy/harmonogram) | wyniki SONATA BIS 16, MAESTRO 18 | wyniki |
| wiosna | [NCN (Fundusze EOG)](https://www.gov.pl/web/fundusze-regiony/ruszyly-dwa-konkursy-dla-naukowcow-ponad-50-mln-euro-na-badania-podstawowe-realizowane-we-wspolpracy-z-partnerami-z-norwegii-islandii-lub-liechtensteinu) | wyniki GRIEG BIS | wyniki |
| kwiecień | [Horyzont Europa](https://www.abdn.ac.uk/media/site/staffnet/documents/Horizon-Europe-2026-27-Overview-calls.docx) | Klaster 1 Zdrowie, termin 2027 (ostatnie konkursy programu) | nabór |
| tydzień 19–23 kwietnia | [Europejski Kongres Gospodarczy](https://superbiz.se.pl/technologie/europejski-kongres-gospodarczy-2027-znamy-termin-wielkiego-wydarzenia-aa-A6Ng-1BNb-dMrC.html) | Katowice; dokładne 3 dni do ogłoszenia | wydarzenie |
| maj (zwykle) | [NCN](https://www.ncn.gov.pl/sites/default/files/pliki/inne_dokumenty/2026-dni-ncn-katowice-warsztaty-dla-pracownikow-administracji.pdf) | Dni NCN z warsztatami dla administracji jednostek naukowych; w 2026: 6–7 maja | wydarzenie |
| czerwiec | [NCN](https://ncn.gov.pl/en/finansowanie-nauki/konkursy/harmonogram) | wyniki OPUS 32, SONATA 22 | wyniki |
| do 30 czerwca | [KPO](https://www.gov.pl/attachment/3a29b03d-1f05-40ee-a510-0f592a2c030f) | część projektów KPO ma okres realizacji wydłużony do 30.06.2027: rozliczenia końcowe | rozliczenie |
| 31 lipca | [NAWA / NCBR](https://www.gov.pl/web/ncbr/polskie-powroty-nawa-2026) | wyniki Polskie Powroty NAWA 2026 | wyniki |
| wrzesień | [NCN](https://ncn.gov.pl/en/finansowanie-nauki/konkursy/harmonogram) | wyniki SONATINA 11 | wyniki |
| III kwartał | [Digital Europe](https://www.gov.pl/attachment/f625216e-f859-44b6-bcdd-2297bde39416) | nabory z obszaru cyberbezpieczeństwa | nabór |
| 5 października | [Erasmus+](https://www.oph.fi/en/news/2026/final-calls-erasmus-programming-period-now-open) | drugi termin KA1 (młodzież) | nabór |
| do listopada | [NCN](https://ncn.gov.pl/en/finansowanie-nauki/konkursy/harmonogram) | wyniki Weave (projekty międzynarodowe) | wyniki |
| cały rok | [FENG, FERS, FEPW](https://www.parp.gov.pl/harmonogram-naborow?programs=popw) | harmonogramy aktualizowane kwartalnie (ostatnie z września 2026); nabory 2027 do wpisania po aktualizacji | nabór / wyniki |
| cały rok | FERC, NCBR, ABM, Programy Ministra Nauki | harmonogramy 2027 jeszcze nieopublikowane | do sprawdzenia |
| cały rok | [NAWA](https://www.nawa.gov.pl/en/nawa-programmes/nawa-programmes-alias/harmonogram-naborow) | roczny harmonogram naborów; na stronie jest wersja 2026, 2027 do publikacji | do sprawdzenia |
| cały rok | 16 programów regionalnych FE | nabory i konferencje wojewódzkie (np. [FE dla Pomorza, wrzesień 2026](https://funduszeuepomorskie.pl/wydarzenia/9107-konferencja-programu-regionalnego-fundusze-europejskie-dla-pomorza-2021-2027)) | do zebrania |
| cały rok | Horyzont Europa (KPK) | wydarzenia o ostatnich konkursach i 10. Programie Ramowym (2028–2034) | wydarzenie |
| cały rok | Interreg, LIFE, Fundusz Wyszehradzki | terminy 2027 do sprawdzenia | do sprawdzenia |

### Spotkania face to face dla wnioskodawców

Każdy duży program ma własną sieć spotkań stacjonarnych. Najgęstsza jest sieć PIFE (wszystkie fundusze UE, każde województwo); dla uczelni najważniejsze są Horyzontalne Punkty Kontaktowe, FRSE i Dni NCN. Konkretne daty na 2027 trzeba śledzić w kalendarzach organizatorów.

| Organizator | Programy | Format spotkań | Przykłady (2026) | Gdzie śledzić |
| --- | --- | --- | --- | --- |
| [Sieć Punktów Informacyjnych FE (PIFE)](https://rpo.lubelskie.pl/site/assets/files/3719553/oferta_pife_-_gpi_-_20_03_2025.pdf) | FENG, FERS, FEPW, FEnIKS, FERC, programy regionalne | stacjonarne spotkania informacyjne, dyżury w gminach, spotkania na uczelniach, konsultacje indywidualne, mobilne punkty | ok. 50 punktów we wszystkich województwach; np. GPI Lublin: spotkanie dla przedsiębiorców o FENG, 21.05.2026 | [funduszeeuropejskie.gov.pl/strony/o-funduszach/punkty](https://www.funduszeeuropejskie.gov.pl/strony/o-funduszach/punkty) |
| [PARP](https://www.parp.gov.pl/component/content/article/84167:parp-zaprasza-na-spotkania-regionalne-dla-przedsiebiorcow-kolejne-26-kwietnia-w-gorzowie-wielkopolskim) | FENG, FEPW, FERS | regionalne spotkania informacyjne w 16 miastach (stacjonarnie + online, z ekspertami PARP na miejscu); spotkania przed naborami częściej online | spotkania regionalne o naborach FE 2021–2027, np. Ścieżka SMART | kalendarz wydarzeń PARP |
| [NCBR](https://www.gov.pl/web/ncbr/ncbr-spotka-sie-z-przedsiebiorcami-w-krakowie) | FENG, FERS, KPO | objazd regionalny „Silny Biznes. Silne Regiony”; spotkania o naborach głównie online | Bydgoszcz 7.05, Wrocław 11.05, Kraków 18.05, Poznań 26.05, Łódź 9.06, Kielce 15.06.2026 | aktualności NCBR |
| [NCBR (FERS dla uczelni)](https://www.gov.pl/attachment/e8aa2314-91de-4617-a272-35872bcd58f2) | FERS: Umiejętności w szkolnictwie wyższym | spotkanie informacyjne dla uczelni, hybrydowo | Warszawa, 2.06.2025 | strona naboru FERS w NCBR |
| [NCN](https://www.ncn.gov.pl/sites/default/files/pliki/inne_dokumenty/2026-dni-ncn-katowice-warsztaty-dla-pracownikow-administracji.pdf) | NCN | Dni NCN z warsztatami dla administracji jednostek naukowych (wnioski, umowy, raporty) | Katowice, 6–7.05.2026 | ncn.gov.pl |
| [Horyzontalne Punkty Kontaktowe (KPK NCBR)](https://www.gov.pl/web/hpkppw/zapowiedzi) | Horyzont Europa | stacjonarne szkolenia i warsztaty, dyżury eksperckie (często hybrydowo); osobny punkt dla każdego makroregionu | Kraków: ABC przygotowania projektu, 14.07.2026; [Łódź: warsztat przygotowania wniosków, 20.11.2026](https://www.gov.pl/web/hpkpc/zapowiedzi); [Szczecin: dyżur ekspercki, 24.03.2026](https://www.gov.pl/web/hpkpz/zapowiedzi?page=3) | zakładki „Zapowiedzi” HPK na gov.pl |
| [FRSE (Narodowa Agencja Erasmus+)](https://konferencje.etwinning.pl/storage/conferences/202606/k0v2PgMk4lPTkxkN2P6ljHE7OIZQ2psgP2UwXEbG.pdf) | Erasmus+, Europejski Korpus Solidarności | Regionalne Punkty Informacyjne, centra Erasmus+ InnHUB (m.in. Kraków, Łódź), Forum Programu Erasmus+, spotkania informacyjne dla szkolnictwa wyższego (częściowo online) | spotkania informacyjne przed terminami KA1 i KA2 (styczeń–luty) | frse.org.pl/rpi, erasmusplus.org.pl |
| Urzędy marszałkowskie | 16 programów regionalnych | konferencje programowe i spotkania dla wnioskodawców | [FE dla Pomorza, Ustka, 24–25.09.2026](https://funduszeuepomorskie.pl/wydarzenia/9107-konferencja-programu-regionalnego-fundusze-europejskie-dla-pomorza-2021-2027) | strony programów regionalnych |
| NAWA | programy NAWA | do sprawdzenia |  | nawa.gov.pl |

Najlepiej dopasowane wydarzenie: warsztaty Dni NCN dla administracji jednostek naukowych (wnioski, umowy, raporty roczne i końcowe), bo przychodzą na nie dokładnie ludzie z biur projektów uczelni.

## Konkurencja

Takie narzędzia istnieją, ale rynek jest rozdrobniony. Najbliższy konkurent bezpośredni (EMDESK) jest skupiony na Horyzoncie Europa, polskie narzędzia obejmują pojedyncze fundusze, a najczęstszym „konkurentem” jest Excel, mail i firma doradcza. Największe ryzyko dla segmentu nauki to rządowa platforma e-Granty.

| Kategoria | Przykłady | Co robi | Zagrożenie dla Waterflow |
| --- | --- | --- | --- |
| Systemy grantodawców | CST2021 (SL2021, WOD2021), OSF, LSI PARP i NCBR, Funding & Tenders Portal, Beneficiary Module | składanie wniosków i rozliczanie; beneficjent musi z nich korzystać | niskie: obowiązkowe, ale nie służą do prowadzenia projektu wewnątrz organizacji; Waterflow je uzupełnia |
| Państwowa platforma dla nauki | [e-Granty (MNiSW, OPI PIB, NCBR)](https://www.gov.pl/web/nauka/nowa-platforma-e-granty-z-dofinansowaniem-8573-mln-zl--cyfrowa-rewolucja-w-finansowaniu-nauki-i-badan) | jedna platforma do wniosków, umów i rozliczeń grantów naukowych; zastąpi systemy OSF, NCBR, NAWA, NCN; projekt za 85,7 mln zł, realizacja do września 2028 | średnie–wysokie w segmencie nauki: może przejąć część raportowania; nie obejmie funduszów UE poza nauką |
| Narzędzia do projektów UE (zagraniczne) | [EMDESK](https://emdesk.com) (Niemcy) | zarządzanie projektami Horyzontu Europa: szablony RIA/IA/CSA, finanse, raporty, portfel projektów, zgodność z RODO; od ok. 6 €/mies. | wysokie dla projektów Horyzontu; słabe pokrycie polskich programów (FENG, FERS, KPO, NCN) |
| Narzędzia do projektów UE (polskie) | [Beneficjent.com.pl](https://www.beneficjent.com.pl/content/presentation), [Rozliczanie.com](https://sohaus.pl/realizacje/rozliczanie-com/) | Beneficjent: zarządzanie projektami EFRR i ochrona przed korektami; Rozliczanie.com: baza wiedzy i narzędzia do rozliczeń | średnie: bezpośredni konkurenci w PL, węższe pokrycie programów; do sprawdzenia aktywność i cennik |
| ERP z modułem projektów | [SIMPLE.ERP](https://simple.com.pl/gfx/simple/userfiles/files/aktualnosci/uniwersytet_lodzki_wywiad.pdf) (np. Uniwersytet Łódzki), [SAP Grantee Management](https://help.sap.com/doc/acfecc53a8b77214e10000000a174cb4/3.6/en-US/69fdcc53a8b77214e10000000a174cb4.html), [Symfonia eDokumenty](https://symfonia.pl/edokumenty/zarzadzanie-projektami/) | finanse i księgowość projektów w dużych organizacjach | niskie–średnie: duże uczelnie i firmy; słabe w codziennej koordynacji zespołu |
| Ogólne narzędzia PM z AI | [ClickUp](https://clickup.com/pl/blog/598110/ai-do-zarzadzania-dotacjami-na-uniwersytetach), Jira, Monday, Asana, Odoo | elastyczne zarządzanie zadaniami; ClickUp promuje agenta AI do obsługi grantów | średnie: tanie i znane, ale bez wiedzy o programach i wzorach dokumentów; wymagają konfiguracji |
| Status quo | Excel, mail, dyski współdzielone | większość MŚP i małych organizacji | najwyższe: „radzimy sobie” to główny obiekcja |
| Usługi zamiast narzędzia | firmy doradcze rozliczające projekty (np. [Innology](https://www.innology.pro/oferta/rozliczanie-dotacji-unijnych)) | rozliczanie i raporty za beneficjenta | średnie jako substytut; jednocześnie najlepszy segment i kanał dla Waterflow |

**Gdzie Waterflow może się wyróżnić (do potwierdzenia z produktem):**

- Polskie programy w jednym miejscu: FENG, FERS, KPO, NCN, programy regionalne, a nie tylko Horyzont (EMDESK) czy EFRR (Beneficjent).
- Asystent AI dla project managera: kompletowanie dokumentów, przypomnienia, przygotowanie danych do raportu.
- Portfel projektów dla PMO i firm doradczych: wielu klientów i grantodawców naraz.
- Szybki start z szablonów opartych na publicznych wzorach dokumentów.

**Do zbadania:** czy e-Granty dadzą API (szansa na integrację zamiast konkurencji), aktywność i ceny polskich narzędzi, co faktycznie używają firmy doradcze.

## ICP (Ideal Customer Profile)

Definicja Marka: ICP to podmiot, który od razu rozumie, że ma potrzebę, nie ma uwag do produktu, jest za niego bardzo wdzięczny i opowiada o nim wszystkim znajomym. Ma za mało zasobów, żeby zatrudnić informatyka i project managera.

Te cechy widać dopiero po sprzedaży, więc do wyszukiwania leadów tłumaczymy je na sygnały widoczne wcześniej:

| Cecha ICP | Sygnał widoczny przed kontaktem | Gdzie go szukać |
| --- | --- | --- |
| Ma za mało zasobów na informatyka i project managera | mała firma lub organizacja (mikro / małe MŚP, NGO, mała uczelnia niepubliczna); projekt grantowy duży względem wielkości firmy; brak ofert pracy na IT i PM; projekty prowadzi właściciel lub jedna osoba z administracji | KRS / CEIDG / REGON (wielkość), listy wyników (wartość projektu), strona firmy i portale pracy |
| Od razu rozumie potrzebę | prowadzi kilka projektów naraz; zbliża się termin raportu; właśnie dostał grant i musi zorganizować projekt; miał wcześniej korektę lub opóźnienie | listy wyników, Mapa Dotacji, harmonogram płatności typowy dla programu |
| Nie ma uwag do produktu | jego proces pasuje do tego, co Waterflow już robi (program obsługiwany szablonem); dziś pracuje w Excelu i mailu | segment i program z karty leada; rozmowa badawcza |
| Jest wdzięczny | duży ból przy małym zespole (1–2 osoby od projektów); szybki, odczuwalny efekt (pierwszy raport złożony sprawniej) | rozmowa badawcza; mierzymy oszczędzony czas w pilotażu |
| Poleca znajomym | działa w sieci podobnych podmiotów: klaster, konsorcjum, firma doradcza z wieloma klientami, stowarzyszenie branżowe; bywa na wydarzeniach grantowych | partnerzy konsorcjum (listy NCN, CORDIS), klastry (FENG), uczestnicy wydarzeń |

Najbliżej tej definicji są dziś: firmy doradcze (wielu klientów = naturalne polecenia) oraz MŚP z projektem FENG realizowanym w konsorcjum (ból + sieć partnerów).

## ICP: uczelnie niepubliczne

Założenie robocze: ICP to uczelnia niepubliczna podobna do tej, która się do nas zgłosiła. Takich uczelni było w 2024 r. 207 na 359 wszystkich ([Eurydice, dane RAD-on](https://eurydice.eacea.ec.europa.eu/pl/eurypedia/poland/rodzaje-instytucji-szkolnictwa-wyzszego)), a ich liczba studentów rośnie szybciej niż na uczelniach publicznych ([PKA](https://pka.edu.pl/wp-content/uploads/2026/06/Miedzy-wzrostem-a-stagnacja_raport-PKA.pdf)).

**Profil (wzór: uczelnia, która się zgłosiła):** niepubliczna uczelnia akademicka, nauki społeczne, kilka projektów grantowych naraz, ma kartę Erasmus+, mały dział projektów lub jedna osoba od grantów, brak własnego PMO.

**Gdzie to ICP jest:**

| Program / nabór | Kto tam jest (przykłady z list) | Gdzie lista |
| --- | --- | --- |
| FERS 01.05 Umiejętności w szkolnictwie wyższym (NCBR): kształcenie dorosłych | 34 projekty uczelni, 98,9 mln zł; wśród beneficjentów m.in. Akademia Humanitas, Uniwersytet WSB Merito w Gdańsku | [NCBR: wyniki naboru](https://www.gov.pl/web/ncbr/ucz-sie-pracuj-i-awansuj-uczelnie-pomoga-w-rozwoju-kariery), [projekty FERS](https://www.gov.pl/web/ncbr/projekty-fers) |
| FERS: uczelniane centra dostępności | 11 uczelni, ok. 48,4 mln zł; w tym niepubliczne Collegium Verum i Uniwersytet Andrzeja Frycza Modrzewskiego | [MNiSW](https://www.gov.pl/web/nauka/fundusze-europejskie-na-uczelniane-centra-wiedzy-o-dostepnosci-projekty-ruszaja) |
| FERS + NAWA: sojusze Uniwersytetów Europejskich, umiędzynarodowienie | 49 z 65 wniosków z finansowaniem, ponad 82 mln zł | [NCBR](https://www.gov.pl/web/ncbr/fundusze-europejskie-wzmacniaja-miedzynarodowa-wspolprace-polskich-uczelni) |
| Erasmus+ (FRSE): mobilność KA1 i partnerstwa KA2 | każda uczelnia z kartą ECHE, także małe niepubliczne | wyniki FRSE, Erasmus+ Project Results Platform |
| Programy regionalne (EFS+) | uczelnie z projektami szkoleniowymi i edukacyjnymi w swoim województwie | listy wyników naborów w urzędach marszałkowskich |
| NCN, Horyzont Europa | rzadziej małe uczelnie niepubliczne; niższy priorytet | listy rankingowe NCN, CORDIS |

**Jak zbudować listę:** lista uczelni niepublicznych z RAD-on/POL-on (nazwa, typ, województwo), porównana z listami beneficjentów FERS, NAWA i Erasmus+. Uczelnia, która jest na obu listach, to lead.

**Kto kupuje:** economic buyer to rektor albo kanclerz lub założyciel uczelni; champion to kierownik działu projektów albo biura współpracy międzynarodowej, który składa wnioski.

## Persony: economic buyer

Decyzję o zakupie podejmuje osoba, która odpowiada za pieniądze i ryzyko organizacji: właściciel, prezes zarządu albo rektor. Każdy z nich kupuje co innego: spokój, kontrolę lub reputację.

| Persona | Segment | Na czym mu zależy | Czego się boi | Typowe obiekcje | Jak dotrzeć | Kąt przekazu |
| --- | --- | --- | --- | --- | --- | --- |
| Właściciel | mikro i małe MŚP, firmy doradcze | czas (sam prowadzi projekt), żeby grant nie odciągał od biznesu, kolejne dotacje | zwrot dotacji lub korekta finansowa, chaos w dokumentach przed kontrolą | „radzę sobie w Excelu”, „nie mam czasu na wdrożenie”, koszt | wydarzenia PARP, NCBR i PIFE w regionie, polecenia z konsorcjum i klastra | odzyskany czas i spokój przy raportach bez zatrudniania PM |
| Prezes zarządu | średnie MŚP, spółki z projektami B+R, instytuty | kontrola portfela projektów, przewidywalność płatności z grantu (cash flow), raport dla rady nadzorczej | utrata części dofinansowania, opóźnione transze, zależność od jednej osoby | „mamy już ERP”, bezpieczeństwo danych, kto to będzie obsługiwał | Europejski Kongres Gospodarczy, wydarzenia NCBR, rekomendacja firmy doradczej | widoczność wszystkich projektów i terminów w jednym miejscu, mniejsze ryzyko finansowe |
| Rektor uczelni | uczelnie niepubliczne i publiczne (bez fokusu) | rozwój uczelni, więcej wygranych grantów, reputacja | błędy w rozliczeniu przy małym biurze projektów, kontrola | procedury zakupowe, RODO, „mamy biuro projektów” | leady przychodzące, Dni NCN, wydarzenia HPK i FRSE | biuro projektów obsłuży więcej grantów bez nowych etatów |

## Persona: champion

Championem jest osoba składająca wniosek: to ona najbardziej odczuwa ból, bo od wniosku do raportu końcowego zbiera dokumenty, pilnuje terminów i odpowiada przed economic buyerem. Waterflow sprzedajemy jej, a ona „sprzedaje” go właścicielowi, prezesowi lub rektorowi.

| Segment | Kto jest championem | Uwagi |
| --- | --- | --- |
| Mikro i małe MŚP | właściciel albo jedna osoba z administracji | w mikrofirmie champion i economic buyer to często ta sama osoba: krótka decyzja |
| Średnie MŚP, spółki B+R | specjalista ds. projektów lub kierownik projektu B+R | musi przekonać prezesa |
| Firmy doradcze | konsultant prowadzący wnioski klientów | sam jest użytkownikiem i może polecić Waterflow klientom |
| Uczelnie, instytuty | pracownik biura projektów albo kierownik projektu (naukowiec) | biuro projektów obsługuje wiele wniosków naraz |

**Jego ból:** zbieranie dokumentów i potwierdzeń od zespołu, terminy wniosków i raportów, wezwania do uzupełnień, kilka systemów grantodawców naraz, koordynacja partnerów konsorcjum, pilnowanie wersji dokumentów, potrzeba podkładki na każde ustalenie i decyzję, odpowiedzialność za błędy bez wsparcia.

**Czego potrzebuje od nas, żeby przekonać economic buyera:** prostego uzasadnienia biznesowego (oszczędzony czas, mniejsze ryzyko zwrotu dotacji), informacji, czy Waterflow można sfinansować z budżetu projektu, i krótkiego pilotażu z mierzalnym efektem.

**Gdzie go spotkać:** warsztaty dla wnioskodawców (PIFE, Horyzontalne Punkty Kontaktowe, spotkania PARP i NCBR, Dni NCN), czyli dokładnie tam, gdzie uczy się składać wnioski. Na listach wyników widoczny jest tylko w NCN (kierownik projektu); w pozostałych programach znamy organizację, a championa ustalamy w rozmowie.

Do opisania później: kwestor lub główna księgowa (rozlicza wydatki) jako osoba wpływająca na decyzję w większych organizacjach.

## Segmenty klientów wg wnioskodawców

Najlepiej pasują organizacje, które prowadzą kilka projektów grantowych naraz, mają ciężkie raportowanie i nie mają własnego IT do automatyzacji. Uczelnie zostają w portfelu, ale nie są fokusem: od nich zaczęliśmy, bo jedna z uczelni dała organiczny sygnał zainteresowania Waterflow.

Kryteria oceny: liczba równoległych projektów, złożoność raportowania, brak własnego IT, prosta ścieżka zakupu (prywatny budżet vs zamówienia publiczne), widoczność w publicznych listach wyników.

| Segment | Programy | Typowy projekt | Dopasowanie | Dlaczego |
| --- | --- | --- | --- | --- |
| Firmy doradcze i operatorzy projektów (piszą i rozliczają wnioski dla klientów) | wszystkie, głównie FENG, FEPW, programy regionalne, KPO | wiele projektów klientów naraz | wysokie | prowadzą dziesiątki projektów równolegle, zarabiają na sprawności, decyzja zakupowa szybka; mogą też być kanałem do swoich klientów |
| Innowacyjne MŚP z projektami B+R | FENG (Ścieżka SMART, STEP), NCBR, Horyzont Europa (EIC) | zwykle 7–14 mln zł, często w konsorcjum | wysokie | duży projekt przy małym zespole, raporty co kwartał w CST2021, rzadko własne PMO i IT |
| Instytuty badawcze (sieć Łukasiewicz, instytuty PAN) | NCN, NCBR, FENG (konsorcja), Horyzont Europa | od kilkuset tys. do kilku mln zł, wiele naraz | wysokie | portfel projektów u różnych grantodawców, biuro projektów = PMO; ale zakupy publiczne |
| NGO i firmy szkoleniowe | FERS, regionalne EFS+, Erasmus+ | kilkaset tys. do kilku mln zł | średnie | dużo raportowania (uczestnicy, wskaźniki), brak IT; mniejsze budżety na narzędzia |
| Firmy OZE / PV i efektywności energetycznej | FEnIKS, FEPW, programy regionalne, KPO | od kilku mln zł wzwyż | średnie | pasuje do dotychczasowego kierunku (PV); wiele inwestycji, ale część firm ma własne zespoły projektowe |
| Samorządy (gminy, powiaty) | programy regionalne, FEnIKS, KPO, FERC (np. cyberbezpieczeństwo) | od kilkuset tys. do kilkudziesięciu mln zł | średnie | wiele projektów naraz i małe zespoły; zakupy publiczne i długie decyzje |
| Szpitale i podmioty medyczne | KPO (ochrona zdrowia), ABM, programy regionalne | duże inwestycje | niskie / do zbadania | złożone projekty, ale zakupy publiczne i regulacje |
| Duże spółki infrastrukturalne i energetyczne | FEnIKS, KPO | średnio ok. 66 mln zł | niskie | mają własne PMO, IT i narzędzia klasy enterprise |
| Mikrofirmy z małymi grantami | KPO, Granty na Eurogranty, bony | kilkadziesiąt do kilkuset tys. zł | niskie | jeden prosty projekt, za mało pracy dla narzędzia |
| Uczelnie publiczne | NCN, NAWA, FERS, Horyzont Europa, Erasmus+ | portfel wielu projektów | wysokie, bez fokusu | organiczny sygnał (uczelnia, która się zgłosiła); obsługujemy leady przychodzące, bez aktywnego outboundu |

**Uczelnie niepubliczne: osobny segment**

Uczelnie niepubliczne korzystają z tych samych programów co publiczne (NCN, NAWA, FERS, Horyzont Europa, Erasmus+), ale kupują inaczej. Dopasowanie: wysokie, bez fokusu. Uczelnia, która się zgłosiła, to przykład organicznego sygnału z tego segmentu: rozmowy z takimi leadami prowadzimy, ale nie budujemy pod nie outboundu.

- Mniej projektów niż duże uczelnie publiczne, a biuro projektów często to jedna–dwie osoby: większy ból koordynacji.
- Decyzję podejmuje zarząd lub rektor, zwykle szybciej niż na uczelni publicznej.
- Do sprawdzenia: czy podlegają Prawu zamówień publicznych; przy zakupie z budżetu projektu UE może obowiązywać zasada konkurencyjności z wytycznych kwalifikowalności.

**Priorytet na start (propozycja):**

1. Firmy doradcze i operatorzy projektów: najszybsza decyzja i efekt mnożnikowy.
2. Innowacyjne MŚP z FENG: widoczne na listach ocenionych projektów, wyraźny trigger „dostał / nie dostał”.
3. Instytuty badawcze: model PMO, ale dłuższa ścieżka zakupu.

Do potwierdzenia: firm doradczych nie widać na listach wyników (wnioski składa klient), więc ten segment wymaga innego źródła leadów, np. listy partnerów PARP czy katalogi firm doradczych.

## Firmy doradcze: jak pasują do GTM

Firmy, które żyją ze składania i rozliczania wniosków za innych, są dla Waterflow jednocześnie klientem, kanałem, konkurencją i potencjalnym blokerem. Bezpieczne pozycjonowanie: Waterflow to narzędzie dla doradcy, a nie zamiennik doradcy.

| Rola | Co to znaczy | Co robimy |
| --- | --- | --- |
| Klient | prowadzą dziesiątki wniosków i projektów klientów naraz; mają ten sam ból x liczba klientów (koordynacja, wersje dokumentów, podkładki) | sprzedaż Waterflow jako narzędzia do obsługi portfela klientów: więcej projektów na jednego konsultanta |
| Kanał | doradca wprowadza Waterflow do klienta jako wspólne miejsce pracy (klient dostarcza dokumenty, doradca składa wniosek i raporty) | program partnerski: darmowe konto dla doradcy, prowizja lub rabat za klientów, wspólne materiały |
| Konkurencja | klient płaci doradcy zamiast kupić narzędzie („to oni się tym zajmują”) | nie sprzedajemy Waterflow jako zamiennika usługi; pokazujemy, że klient i doradca pracują w nim razem |
| Bloker | doradca może się obawiać, że narzędzie odbierze mu klienta lub obniży cenę usługi | żadnego outboundu do klientów doradcy z przekazem „zróbcie to sami”; w rozmowie z beneficjentem pytamy o doradcę i proponujemy wspólną pracę |

**Wpływ na outbound do beneficjentów:**

- Część leadów z list wyników ma wniosek przygotowany przez doradcę. SDR pyta w rozmowie: „Czy wniosek przygotowywaliście sami, czy z firmą doradczą?”
- Jeśli z doradcą: doradca jest influencerem (a czasem blokerem); proponujemy Waterflow jako wspólne miejsce pracy klienta i doradcy, a doradcę zapraszamy do programu partnerskiego.
- Szkielet „nie dostał dotacji” nie może sugerować, że doradca zawiódł.

**Do ustalenia:** modele rozliczeń doradców (opłata za wniosek, success fee od przyznanej kwoty, abonament za rozliczanie) i jak Waterflow wpisuje się w każdy z nich; gdzie szukać doradców (strony www, LinkedIn, wydarzenia PIFE, PARP i NCBR, na których są zawsze obecni).

## Brief dla SDR: karta leada

Każdy lead z list wyników dostaje jedną kartę z sześciu bloków: kto, gdzie aplikował, po co, gdzie jest biuro, co robi, jak go spotkać. Wszystkie pola da się wypełnić z publicznych źródeł opisanych wyżej.

| Blok | Pola | Źródło |
| --- | --- | --- |
| 1. Kto | nazwa podmiotu, NIP / KRS / REGON, typ (firma, uczelnia, instytut, samorząd), wielkość (MŚP / duża), osoba przy projekcie (kierownik projektu w NCN, zarząd z KRS) | listy rankingowe i listy ocenionych projektów, KRS, CEIDG, REGON, CORDIS (flaga MŚP) |
| 2. Gdzie aplikował | program, działanie lub konkurs, numer wniosku, status (wybrany / niewybrany / lista rezerwowa), data wyników | listy ocenionych projektów PARP i NCBR, listy rankingowe NCN, CORDIS |
| 3. Po co | tytuł i opis projektu, koszt całkowity, dofinansowanie, okres realizacji, partnerzy konsorcjum, kupowana aparatura | Mapa Dotacji UE (opis), CORDIS (cel projektu), baza projektów NCN (słowa kluczowe, aparatura) |
| 4. Gdzie jest biuro | adres siedziby, województwo i powiat realizacji projektu; na uczelni: wydział i biuro projektów | KRS / CEIDG / REGON, Mapa Dotacji, lista rankingowa NCN (jednostka poziomu II) |
| 5. Co robi | branża (PKD), strona www, inne projekty grantowe (liczba i źródła) | KRS / CEIDG, strona firmy, Mapa Dotacji, Kohesio, CORDIS |
| 6. Jak go spotkać | najbliższe wydarzenie w regionie (PIFE, HPK, NCBR, FRSE, Dni NCN), kanał pierwszego kontaktu zgodny z zasadami z sekcji o kontaktach | harmonogram 2027 i tabela spotkań face to face w tym dokumencie |

**Dane z wniosku: kto aplikował (to, co jest publiczne)**

Pełne wnioski nie są publikowane. Grantodawcy ujawniają tylko wybrane pola, różne w każdym programie:

| Źródło | Kto aplikował | Inne dane z wniosku |
| --- | --- | --- |
| FENG: listy ocenionych projektów (PARP, NCBR) | wnioskodawca (nazwa firmy lub lider konsorcjum) | numer wniosku, tytuł, koszt całkowity i kwalifikowalny, wnioskowana kwota, punkty, status |
| NCN: listy rankingowe i baza projektów | kierownik projektu (imię i nazwisko), podmiot, jednostka (wydział), partnerzy grupy podmiotów | panel, tytuł (PL i EN), przyznana kwota, słowa kluczowe, aparatura |
| Mapa Dotacji UE | beneficjent | tytuł, opis projektu, wartość, dofinansowanie, program, działanie, lokalizacja |
| CORDIS (Horyzont Europa) | wszyscy uczestnicy z rolą (koordynator, partner) | cel projektu, budżet, wkład UE na organizację, daty, typ działania |

Nie jest publiczne: treść wniosku, budżet szczegółowy, harmonogram zadań, skład zespołu (poza kierownikiem w NCN), osoba, która fizycznie składała wniosek. Te informacje zbieramy dopiero w rozmowie badawczej.

**Kwalifikacja (wypełnia sprzedaż):**

- Segment: dostał dotację / nie dostał.
- Liczba równoległych projektów grantowych (3 i więcej = kandydat na PMO i design partnera).
- Grantodawcy i ich rytm raportowania (z sekcji o wzorach dokumentów).
- Okno czasowe: od wyniku do podpisania umowy, termin najbliższego raportu.
- Czy ma własne IT, które samo automatyzuje procesy (wtedy niższy priorytet).
- Priorytet: wysoki / średni / niski.

**Pierwszy krok:** rozmowa badawcza albo spotkanie na wydarzeniu w regionie leada.

**Mapa ról w organizacji leada (komitet zakupowy)**

SDR ustala, kto pełni każdą rolę. Puste pole = ryzyko dla transakcji.

| Rola | Kto to w Waterflow | Co SDR ma ustalić | Przykładowe pytanie |
| --- | --- | --- | --- |
| Economic buyer | właściciel, prezes zarządu, rektor | kto zatwierdza wydatek i z jakiego budżetu (własny czy projektowy) | „Kto u Państwa decyduje o narzędziach do projektów?” |
| Champion | osoba składająca wniosek | czy czuje ból i czy ma dostęp do economic buyera | „Co zajmuje Pani najwięcej czasu przy rozliczaniu projektu?” |
| Użytkownicy końcowi | zespół projektu dostarczający dokumenty (naukowcy, inżynierowie, księgowość) | ile osób, jak dziś przekazują dokumenty | „Jak zbiera Pani potwierdzenia od zespołu?” |
| Influencer | główna księgowa lub kwestor, IT (jeśli jest), zewnętrzna firma doradcza | czyja opinia waży przy decyzji | „Kto jeszcze musiałby zobaczyć narzędzie?” |
| Zakupy i prawo | dział zamówień (uczelnie, instytuty), inspektor ochrony danych | czy obowiązuje przetarg lub zasada konkurencyjności, wymagania RODO | „Jak wygląda u Państwa zakup oprogramowania?” |
| Blocker | autor obecnego systemu w Excelu, IT z własnym rozwiązaniem, firma doradcza bojąca się utraty zleceń | kto straciłby na zmianie | „Co musiałoby się stać, żeby zmienić obecny sposób pracy?” |

**Typ rozmówcy (Challenger)**

SDR zaznacza, czy champion jest „mobilizatorem”, który przesunie zakup do przodu:

- Mobilizator (priorytet): Go-Getter (sam pcha zmiany), Teacher (przekonuje innych), Skeptic (ostrożny, ale po przekonaniu przekona zarząd, np. główna księgowa).
- Rozmówca bez siły sprawczej: Guide (daje informacje o procesie i decydentach), Friend (miły, bez wpływu), Climber (patrzy na własną korzyść).
- Jeśli champion jest Friendem lub Guide’em: szukać mobilizatora w tej samej organizacji.

**Etapy leada (Founding Sales, Pete Kazanjy)**

| Etap | Lead jest na nim, gdy… | Zadanie SDR |
| --- | --- | --- |
| 1. Świadomość problemu | wie, że rozliczanie i koordynacja kosztują go czas lub ryzyko | rozmowa badawcza, nazwanie bólu |
| 2. Problem jest priorytetem | ma termin raportu, nowy grant lub korektę za sobą | potwierdzić pilność i okno czasowe |
| 3. Preferencja rozwiązania | woli Waterflow niż Excel, EMDESK czy firmę doradczą | demo, szablon pod jego grantodawcę |
| 4. Umowa handlowa | economic buyer akceptuje cenę i warunki | przekazać founderowi, wsparcie przy pilotażu |
| 5. Polecanie | klient poleca Waterflow innym (definicja ICP) | prośba o polecenie i case study |

Cel founder-led sales: ok. 50 dem i skuteczność min. 20% przed zatrudnieniem pierwszego handlowca.

**Proces budowania listy:**

1. Po ogłoszeniu wyników (harmonogram 2027) pobrać listę wybranych i niewybranych wniosków.
2. Uzupełnić bloki 1, 4 i 5 z rejestrów (KRS, CEIDG, REGON) i strony podmiotu.
3. Policzyć inne projekty podmiotu w Mapie Dotacji, Kohesio i CORDIS.
4. Przypisać najbliższe wydarzenie w regionie.
5. Ustalić priorytet i pierwszy krok.

## Otwarte pytania i luki w danych

- [ ] Kto jest kontaktem po stronie uczelni (rola, dział) i jak doszło do kontaktu?
- [ ] Ile projektów grantowych prowadzi ta uczelnia i od jakich grantodawców?
- [ ] Czy mają PMO lub biuro projektów, które może być design partnerem?
- [ ] Jak wygląda ich proces grantowy i co w nim najbardziej boli?
- [ ] Czy mają własne IT, które samo automatyzuje takie rzeczy?
- [ ] Uzupełnić liczbę umów dla FENG, FERS, FERC i FEPW z publicznej „Listy projektów” ministerstwa.
- [ ] Dodać dane NCBR i NAWA.

## Źródła

- [Budżety programów krajowych 2021–2027 (CUPT)](https://www.cupt.gov.pl/en/aktualnosc/various/polska-inauguruje-programy-europejskie-na-lata-2021-2027/)
- [Budżety w złotówkach i programy regionalne (funduszeeuropejskie.gov.pl)](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/02/Otworz-sie-na-nowe-mozliwosci-2025.pdf)
- [Postępy w realizacji programów 2021–2027 (Portal Funduszy Europejskich)](https://feniks.gov.pl/aktualnosci/)
- [FEnIKS i FEPW: 328 projektów (Ministerstwo Klimatu)](https://www.gov.pl/web/klimat/ponad-polowa-srodkow-pienieznych-z-feniks-i-fepw-juz-rozdysponowana)
- [Granty na Eurogranty: 816 wniosków (PARP)](https://www.parp.gov.pl/component/content/article/91529:rekordowe-zainteresowanie-grantami-na-eurogranty-prawie-49-mln-zl-na-przygotowanie-projektow-europejskich)
- [FERS dla uczelni (NCBR)](https://www.gov.pl/web/ncbr/fundusze-europejskie-wzmacniaja-miedzynarodowa-wspolprace-polskich-uczelni)
- [Stan wdrażania FE dla Lubelskiego](https://funduszeue.lubelskie.pl/assets/files/55471/zal__nr_36_prezentacja_stan_wdrazania_fel_22_06_2026.pdf)
- [KPO: struktura 59,8 mld € (PAP)](https://www.pap.pl/aktualnosci/pelczynska-nalecz-podpisalismy-juz-600-tys-umow-na-inwestycje-z-kpo)
- [KPO: 871 tys. umów](https://xyz.pl/dzieje-sie/resort-funduszy-z-kpo-do-beneficjentow-trafilo-30-miliardow-zlotych-2810)
- [KPO: termin rozliczenia do końca 2026](https://fakturownia.pl/aktualnosci/dotacje-europejskie-w-2026-roku-kto-i-ile-moze-otrzymac.md)
- [NCN: budżet 2026](https://ncn.gov.pl/sites/default/files/pliki/centrum-prasowe/NCN_broszura_2026.pdf)
- [NCN: 34 tys. projektów od 2011 r. (MNiSW)](https://www.gov.pl/web/nauka/jubileusz-narodowego-centrum-nauki--miliardy-na-rozwoj-innowacyjnej-polski)
- [Horyzont Europa: udział Polski](https://xyz.pl/?p=278175)

## Aneks: skróty

| Skrót | Rozwinięcie |
| --- | --- |
| ABM | Agencja Badań Medycznych |
| B+R | badania i rozwój |
| BGK | Bank Gospodarstwa Krajowego |
| BIP | Biuletyn Informacji Publicznej |
| BZP | Biuletyn Zamówień Publicznych |
| CEIDG | Centralna Ewidencja i Informacja o Działalności Gospodarczej |
| CORDIS | baza projektów badawczych UE (Community Research and Development Information Service) |
| CPPC | Centrum Projektów Polska Cyfrowa |
| CST2021 | Centralny System Teleinformatyczny 2021 |
| CUPT | Centrum Unijnych Projektów Transportowych |
| EFRR | Europejski Fundusz Rozwoju Regionalnego |
| EFS+ | Europejski Fundusz Społeczny Plus |
| EIC / ERC | Europejska Rada ds. Innowacji / Europejska Rada ds. Badań Naukowych (części Horyzontu Europa) |
| EKG | Europejski Kongres Gospodarczy |
| EOG | Europejski Obszar Gospodarczy (Fundusze EOG i norweskie) |
| FE | Fundusze Europejskie |
| FENG | Fundusze Europejskie dla Nowoczesnej Gospodarki |
| FEnIKS | Fundusze Europejskie na Infrastrukturę, Klimat, Środowisko |
| FEPW | Fundusze Europejskie dla Polski Wschodniej |
| FERC | Fundusze Europejskie na Rozwój Cyfrowy |
| FERS | Fundusze Europejskie dla Rozwoju Społecznego |
| FRSE | Fundacja Rozwoju Systemu Edukacji (Narodowa Agencja Erasmus+) |
| GPI / LPI | Główny / Lokalny Punkt Informacyjny Funduszy Europejskich |
| GTM | go-to-market |
| HPK / KPK | Horyzontalny / Krajowy Punkt Kontaktowy (Horyzont Europa) |
| ICP | Ideal Customer Profile, profil idealnego klienta |
| IP / IZ | Instytucja Pośrednicząca / Instytucja Zarządzająca |
| ION | Instytucja Organizująca Nabór |
| KA1 / KA2 | Akcja Kluczowa 1 (mobilność) / Akcja Kluczowa 2 (partnerstwa) w Erasmus+ |
| KE | Komisja Europejska |
| KPO | Krajowy Plan Odbudowy i Zwiększania Odporności |
| KRS | Krajowy Rejestr Sądowy |
| LSI | Lokalny System Informatyczny (np. PARP, NCBR) |
| MFiPR | Ministerstwo Funduszy i Polityki Regionalnej |
| MNiSW | Ministerstwo Nauki i Szkolnictwa Wyższego |
| MŚP | małe i średnie przedsiębiorstwa |
| NAWA | Narodowa Agencja Wymiany Akademickiej |
| NCBR | Narodowe Centrum Badań i Rozwoju |
| NCN | Narodowe Centrum Nauki |
| NFOŚiGW | Narodowy Fundusz Ochrony Środowiska i Gospodarki Wodnej |
| OPI PIB | Ośrodek Przetwarzania Informacji – Państwowy Instytut Badawczy |
| OSF | Obsługa Strumieni Finansowania (system NCN) |
| PARP | Polska Agencja Rozwoju Przedsiębiorczości |
| PIFE | Punkty Informacyjne Funduszy Europejskich |
| PKD | Polska Klasyfikacja Działalności |
| PKE | Prawo komunikacji elektronicznej |
| PM / PMO | project manager / Project Management Office (biuro zarządzania projektami) |
| PZP | Prawo zamówień publicznych |
| REGON | rejestr podmiotów gospodarki narodowej (GUS) |
| RIA / IA / CSA | typy projektów w Horyzoncie Europa: badawczo-innowacyjne / innowacyjne / koordynacyjno-wspierające |
| RODO | Ogólne rozporządzenie o ochronie danych (GDPR) |
| RWP | Regulamin wyboru projektów |
| SDR | Sales Development Representative, handlowiec od pierwszego kontaktu |
| SL2021 / WOD2021 | aplikacje CST2021 do rozliczeń / do wniosków |
| SOWA EFS | System Obsługi Wniosków Aplikacyjnych EFS |
| STEP | Platforma Technologii Strategicznych dla Europy |
| TED | Tenders Electronic Daily (dziennik zamówień publicznych UE) |
| UOKiK | Urząd Ochrony Konkurencji i Konsumentów |
