# Waterflow · Polish grant applications as a sales signal

Research snapshot, 19 December 2026. [Waterflow brief](https://claude.ai/artifact/5PbFiLfo84V2t4Q9KM3xpg#f3e88e5f-edc3). The target is a university project office that prepares applications and manages reporting across multiple grants.

**Start with the 24 institutions below.** Each has a signed project from an earlier NCBR university administration call and a separate unsuccessful application in the 10 December lifelong learning results. A project office handling both has two plausible needs, keeping existing grants on schedule and preparing the next proposal. These signals establish grant activity. The team, workload and buying intent still need qualification.

## Sources to scrape first

| Priority | Source and entry point | What to extract |
| --- | --- | --- |
| 1 | [NCBR FERS announcements](https://www.gov.pl/web/ncbr/aktualnosci-fers) → [December decisions](https://www.gov.pl/web/ncbr/informacja-o-wynikach-oceny-projektow-w-naborze-nr-fers0105-ip08-00126-uczenie-sie-przez-cale-zycie---rozwoj-oferty-uczelni) | Follow the article links and download `a.file-download[href*="/attachment/"]` under *Materiały*. The [combined list](https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5) has 134 applications, 44 recommended, 87 negative and 3 withdrawn. Join the [positive](https://www.gov.pl/attachment/aa7a3a4f-e718-42df-8cfd-6bfd5c08c80d) and [negative](https://www.gov.pl/attachment/9dd8916f-ca6e-4d3b-9984-9e28a0d20deb) tables by project number for scores and amounts. The negative file includes requested funding and criteria flags. |
| 2 | [Polish EU funds signed agreements](https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/) → [30 November XLSX](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx) | Get the current download button’s `data-url`. Join on *Numer projektu*. Save beneficiary, NIP, signed date, project dates and funding. Count distinct projects because locations can repeat. Refresh when a new workbook appears. This snapshot predates the December results. |
| 3 | [Erasmus+ Poland decisions](https://erasmusplus.org.pl/dokumenty?download_category=wynikikonkursu) → [2026 higher education PDF](https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf) | Follow links containing `ka220-hed` and `wyniki`. I counted 191 unique applications, 20 accepted, 116 on reserve and 55 rejected. Capture ID, title, applicant, decision and award. Reserve and rejected rows both show zero euros. Read *Decyzja* and check subsequent updates. |
| 4 | [NCBR stage I announcement](https://www.gov.pl/web/ncbr/informacja-o-zakonczeniu-i-etapu-oceny-merytorycznej-wnioskow-o-dofinansowanie-w-naborze-nr-fers0105-ip08-00126-uczenie-sie-przez-cale-zycie---rozwoj-oferty-uczelni) → [shortlist PDF](https://www.gov.pl/attachment/2bf78a81-f9d1-405c-a80f-6a6a44ac62c7) | Early evidence of a submission. On 27 August, 117 of the 134 applicants advanced. The list includes applicant name, title and project number months before the December outcome. Absence from a shortlist is inconclusive. |

**Keep decisions at application level.** Retain call ID, project ID, publication date, source URL, page, raw status and revision. Watch for *aktualizacja* and *po procedurze odwoławczej*. In the [May revision](https://www.gov.pl/web/ncbr/aktualizacja-wynikow-oceny-projektow-w-naborze-nr-fers0105-ip08-00225-wzmocnienie-potencjalu-administracyjnego-uczelni-po-procedurze-odwolawczej), an appeal led to a new recommendation. A recommendation alone does not establish a signed agreement. Use the register for that.

## What the sources reveal

- **Collegium Da Vinci** signed [project 0352/25](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx) on 12 January 2026 for PLN 1,651,268.40 in funding, scheduled through March 2029. Its [separate proposal 0114/26](https://www.gov.pl/attachment/9dd8916f-ca6e-4d3b-9984-9e28a0d20deb#page=1) requested PLN 3,570,495 and scored 94.5. The [last selected proposal](https://www.gov.pl/attachment/aa7a3a4f-e718-42df-8cfd-6bfd5c08c80d) also scored 94.5. Use that as a reason to review fit. The score alone cannot explain the decision.
- **Uniwersytet Civitas**, the example in the brief, appears in the [revised negative list](https://www.gov.pl/attachment/b879fd66-e32b-48fd-9615-09d3559a4a78) at row 19. Its administration proposal 0449/25 requested PLN 1,535,994.60. Its [Projects Department](https://civitas.edu.pl/pl/nauka-i-rozwoj/dzial-koordynacji-projektow) explicitly covers funding discovery, preparation and coordination. Use equivalent institutional pages to find the responsible office. Civitas is a separate example outside the 24 below.
- **Uniwersytet SWPS** has an explicitly rejected [KA220-HED proposal, row 137](https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf), *Legal (Communication) Design Mindset*. The next KA220-HED round is a concrete opportunity to examine with the team. Check for a newer decision, a revised project and an eligible consortium first.

## Where to find the next opportunity

| Source | Matching rule |
| --- | --- |
| [NAWA Strategic Partnerships](https://nawa.gov.pl/instytucje/partnerstwa-strategiczne/ogloszenie) · [agency summary](https://www.nawa.gov.pl/nawa/aktualnosci/ruszyl-nabor-wnioskow-do-programu-partnerstwa-strategiczne-nawa) | Due **11 February 2027 at 15:00**. PLN 700,000–2.2 million for 12–24 months. Screen international teaching, staff training or administration projects for at least one foreign university or research partner and at least three eligible activities. A purely internal administration project would need a new international component. |
| [Erasmus+ 2027 KA220-HED application](https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf) · [eligibility and scoring](https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/cooperation-partnerships) | Due **9 March 2027 at noon Brussels time** for the national agency route. Start with the 55 explicit rejections. Check for at least three organizations from three different EU or associated countries, the current priorities and the team's assessment feedback. |
| [FERS schedule](https://rozwojspoleczny.gov.pl/dokumenty/harmonogram-naborow-wnioskow-dla-programu-fundusze-europejskie-dla-rozwoju-spolecznego-2021-2028/) · [17 December XLSX](https://rozwojspoleczny.gov.pl/wp-content/uploads/2026/12/Harmonogram-naborow-FERS-IVQ2026-podpisany.xlsx) | Read the current button’s `data-url` and compare revisions by action, applicant eligibility, subject, region and dates. I found no 01.05 repeat in this edition. Verify each call against its published rules before recommending it. |

**Offer by outcome.** For signed projects, offer to map the agreement into deadlines, owners and reporting evidence. For an unsuccessful proposal, offer a one-page comparison with a named call showing reusable work, missing requirements and the deadline. Avoid promising a win or implying knowledge of confidential reviewer feedback.

## 24 institutions with an earlier contract and a December rejection

I extracted the [May post-appeal table](https://www.gov.pl/attachment/ef45d52e-800b-439c-9c0d-5afe634ba8e7) and the [December table](https://www.gov.pl/attachment/0f8ecb04-3052-4756-a9e6-43cfefec0bf5) with PyMuPDF `find_tables()`. Matching names after case folding and collapsing whitespace produced 96 common names. Of those, 24 had an earlier selection and a December rejection. All 24 earlier IDs also appear in the [signed agreements workbook](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx) with planned dates covering 19 December. Across the full December list, 54 of 87 unsuccessful applicants and 29 of 44 selected applicants matched at least two such projects.

The IDs below share the prefix `FERS.01.05-IP.08-`. The last column counts distinct signed projects across all programmes in the workbook whose dates cover 19 December and whose beneficiary name matches exactly after normalization. Names can change and schedules can slip. Treat counts as estimates of workload and confirm identity by NIP where available.

| Institution | Signed project | Rejected proposal | Projects in date range |
| --- | --- | --- | ---: |
| Politechnika Wrocławska | 0439/25 | 0157/26 | 20 |
| Politechnika Łódzka | 0419/25 | 0150/26 | 16 |
| Politechnika Warszawska | 0386/25 | 0144/26 | 15 |
| Politechnika Śląska | 0369/25 | 0194/26 | 11 |
| Akademia Górniczo-Hutnicza im. Stanisława Staszica w Krakowie | 0442/25 | 0224/26 | 10 |
| Akademia WSB | 0341/25 | 0179/26 | 8 |
| Uniwersytet w Białymstoku | 0389/25 | 0195/26 | 7 |
| Akademia Humanitas | 0354/25 | 0180/26 | 6 |
| Uczelnia Korczaka – Akademia Nauk Stosowanych | 0379/25 | 0196/26 | 6 |
| Śląski Uniwersytet Medyczny w Katowicach | 0382/25 | 0128/26 | 6 |
| Akademia Finansów i Biznesu Vistula | 0317/25 | 0221/26 | 5 |
| Akademia Wychowania Fizycznego Józefa Piłsudskiego w Warszawie | 0358/25 | 0104/26 | 5 |
| Międzynarodowa Akademia Nauk Stosowanych w Łomży | 0344/25 | 0146/26 | 5 |
| Uniwersytet Opolski | 0404/25 | 0135/26 | 5 |
| Akademia Nauk Stosowanych w Nowym Targu | 0415/25 | 0149/26 | 4 |
| Karkonoska Akademia Nauk Stosowanych w Jeleniej Górze | 0314/25 | 0113/26 | 4 |
| Politechnika Koszalińska | 0430/25 | 0151/26 | 4 |
| Uniwersytet Jana Długosza w Częstochowie | 0315/25 | 0109/26 | 4 |
| Uniwersytet Pomorski w Słupsku | 0387/25 | 0181/26 | 4 |
| Akademia Nauk Stosowanych WSGE im. A. De Gasperi w Józefowie | 0356/25 | 0108/26 | 3 |
| Akademia Wychowania Fizycznego i Sportu im. Jędrzeja Śniadeckiego w Gdańsku | 0329/25 | 0155/26 | 3 |
| Collegium Da Vinci | 0352/25 | 0114/26 | 2 |
| Państwowa Akademia Nauk Stosowanych w Chełmie | 0377/25 | 0138/26 | 2 |
| Uniwersytet Ekonomiczny w Katowicach | 0413/25 | 0188/26 | 2 |

## Other markets and programmes

### Polish companies

- **[PARP startup platforms, component IIa](https://www.parp.gov.pl/component/grants/grants/2023-platformy-startowe-dla-nowych-pomyslow-komponent-iia---wsparcie-rozwoju-dzialalnosci-gospodarczej-startupu)**. The revised 2026 lists for call `FEPW.01.01-IP.01-004/25` show [84 selected](https://www.parp.gov.pl/storage/grants/documents/772/Aktualizacja-nr-1-do-Listy-projektow-wybranych-do-dofinansowania.pdf) and [64 unsuccessful](https://www.parp.gov.pl/storage/grants/documents/772/Aktualizacja-nr-1-do-Listy-projektow-niewybranych-do-dofinansowania.pdf) applications. The latter requested **PLN 36.05 million** combined. Both text PDFs give application ID, applicant, project, cost, requested and recommended funding, and score. APTEKA.ONLINE received a PLN 599,930 recommendation. Fairy Mount Games requested PLN 598,192.50 and was unsuccessful. Take the outcome from the list heading and check for newer `Aktualizacja` files before outreach.
- **[NCBR Ścieżka SMART for large companies](https://www.gov.pl/web/ncbr/zakonczenie-oceny-wnioskow-zlozonych-w-ramach-naboru-nr-feng0101-ip01-00126--sciezka-smart-dla-duzych-przedsiebiorstw)**. On 26 October 2026, 36 applications were selected and 28 were unsuccessful at stage II. Two others withdrew at that stage. The [final ranking PDF](https://www.gov.pl/attachment/357c8e37-f38a-43c7-9e0e-7ac82def0110) includes an explicit status, applicant, project ID, title, costs, amounts and points. BALTON was selected on page 1 and Fieldbee Polska was unsuccessful on page 10. Selection precedes contracting.

### Norway

The [Research Council's public dataset](https://data.norge.no/datasets/d23bbbfa-fdad-4dab-b31b-4daadbfa3299) offers a [direct CSV](https://raw.githubusercontent.com/Forskningsradet/open-data/main/datasets/soknader2/dataset.csv). In the 88,268-row snapshot checked on 19 December 2026, filtering to `sektor = Næringsliv` and `soknadsdato >= 2025-01-01` yielded **332 refusals** (`prosjektfase = Avslag`) and **423 awards** (`Bevilgning`) across 534 distinct organization numbers. Other phases were excluded. The latest submission was 21 August 2026.

Use `prosjektnummer` for the application, `organisasjonsnummer` and `prosjektansvarlig_navn` for the organization, and `prosjekttittel`, `sokt_belop` and `tildelt_belop` for project and amounts. Sample IDs include BERGVERK AS (365414, refused) and SHIFT MATERIALS AS (365570, awarded). The [agency describes quarterly updates](https://www.forskningsradet.no/tall-analyse/statistikk/offentlige-data/databeskrivelse/). Track changes between snapshots because `soknadsdato` records the submission date.

### UK

The [National Lottery Heritage Fund decision archive](https://www.heritagefund.org.uk/about/decisions) is an English-language source for community and heritage organizations. The [19 October 2026 North of England schedule](https://www.heritagefund.org.uk/about/decisions/england-north-delegated-decisions-october-2026) has **27 rejections, 16 awards and one withdrawal**. Parse each HTML `h3` project title with its following `Applicant` and `Decision` paragraphs. Walking Mum’s Club CIC was declined and Proud and Diverse Cumbria CIC was awarded £147,589. Use meeting date, region, applicant and title as a composite key. Declined entries lack requested amounts.
