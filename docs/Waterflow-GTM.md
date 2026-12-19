# Waterflow GTM playbook for Polish grant teams

**Working version, 19 December 2026**  
For the founder, sales team and lead research agent. Based on the [Waterflow strategy](https://claude.ai/artifact/5PbFiLfo84V2t4Q9KM3xpg#f3e88e5f-edc3), [grant decisions](grant-gtm-sources.md), [podcast research](waterflow-media-signals.md) and [eight sample contacts](waterflow-contacts.csv).

[Four grant pipelines](Waterflow-pipelines.html) · [Run the scrapers](../README.md) · [Sponsor tools](Waterflow-tools.md) · [Interactive workflow](Waterflow-GTM.html) · [Lead sources and offers](Waterflow-leads.svg) · [Workflow without sources](Waterflow-workflow.svg) · [Tech stack diagram](Waterflow-stack.svg) · [Agent architecture](Waterflow-stack.md) · [Hiring research](Waterflow-hiring-signals.md)

**Start with grant advisers and R&D SMEs.** Find a coordinator who has to collect evidence from several people before a real deadline. Offer to organize one reporting cycle with them. Use the existing Civitas connection to learn how a university project office works.

**The first offer in Polish**

> Wybierzmy jeden najbliższy raport. Na podstawie zanonimizowanej listy wymagań ustalimy, kto dostarcza każdy dokument i do kiedy. Przed wysyłką sprawdzimy, czego jeszcze brakuje. Po raporcie porównamy czas pracy z poprzednim cyklem.

**Use this playbook in order**

1. [Choose an account and the person to involve](#target).
2. [Find evidence in public sources](#sources).
3. [Enrich the organization, project and contact](#enrich).
4. [Qualify the lead and pick the right next step](#qualify).
5. [Select a Polish email template](#emails).
6. [Run discovery, a pilot and a buying decision](#pilot).
7. [Look up GTM and grant terminology](#glossary).

The segment priorities and buyer roles come from the strategy. The workflow, messages and test targets below are proposals. Verify product capabilities before offering a demo. Keep formal submissions in the funder’s system, such as CST2021, OSF or the EU Funding & Tenders Portal.

<a id="target"></a>

## Positioning and ideal customer profile

**Positioning** explains who Waterflow helps, what work changes and why a team would switch. The brief identifies spreadsheets, email and shared drives as the main alternatives. Teams still submit through the funder’s portal.

**Polish one-liner**

> Waterflow pomaga zespołom przygotować wniosek i rozliczyć dotację. Przed każdym terminem koordynator widzi, jakich dokumentów brakuje, kto ma je dostarczyć i do kiedy.

**Landing page copy to test**

- **Headline** — „Których dokumentów brakuje do następnego raportu?”
- **Subheadline** — „Połącz wymagania z umowy, terminy i osoby odpowiedzialne. Zobacz, co jest gotowe, a o co trzeba jeszcze poprosić zespół lub partnerów.”
- **CTA** — „Zobacz przykładową listę dokumentów”

**30-second pitch for a workshop**

> „Kiedy zbliża się termin raportu, nawet dobrze prowadzony arkusz nie zawsze mówi, czy ostatnia wersja załącznika dotarła i kto ją zatwierdził. W Waterflow zaczynamy od jednego wymogu z umowy. Przypisujemy do niego dokument, osobę odpowiedzialną i termin. Koordynator może wtedy sprawdzić, co zostało do zrobienia, zanim otworzy system grantodawcy. Jak wygląda to dziś u Państwa?”

### Ideal customer profile (ICP)

An ICP describes the organization most likely to benefit and buy. Use this brief for account selection.

> Prioritize Polish grant advisers managing multiple clients and small or medium-sized R&D companies coordinating funded projects with partners. Look for three or more concurrent grants or one complex consortium. Favor teams where one or two people chase documents, reconcile versions and prepare reports, with limited IT support. Confirm the workload, current tools and next deadline. Mark missing evidence as unknown.

Treat the three-grant threshold as a starting point. Deprioritize one-off proposals and teams that already handle reminders, document collection and review reliably.

| Segment | Problem to test | Value proposition to test |
|---|---|---|
| Grant advisers | Consultants chase attachments across clients. | See which client files need attention before each deadline. |
| R&D companies | The owner or project lead collects evidence from several partners. | Prepare the next report with fewer follow-ups. |
| Research institutes | A small project management office (PMO) serves several funders. | See deadlines across grants while keeping each funder’s requirements separate. |
| Universities | A project office handles multiple internal approvals. | Identify missing documents before internal review. |

The brief records interest from Civitas. It is a potential **design partner**, a team that helps shape the product by testing it during a real reporting cycle.

**Secondary segments.** Consider NGOs and training providers with participant reporting, renewable energy firms coordinating investments, and local authorities or hospitals managing multiple grants. Check budget, purchase procedures and internal support before expanding beyond the initial segments.

### Buying committee

A **persona** describes a person’s responsibilities and motivation. One owner can fill several roles.

| Role | How to recognize them |
|---|---|
| Champion | The consultant, administrator or researcher who feels the problem and advocates for change internally. |
| Mobilizer | Someone who gets colleagues to act. A champion demonstrates this by arranging a review with finance or bringing a real checklist. |
| Economic buyer | The person authorized to approve spending. Verify whether the owner, CEO, rector or a delegate controls the budget. |
| End user | A colleague who supplies evidence, checks costs or prepares reports. |
| Influencer | A finance officer or adviser whose recommendation affects the decision. |
| Blocker | Someone who can stop adoption. Ask what IT, procurement or privacy staff would need to approve a pilot. |

A useful guide can describe a process or make an introduction. Look for an internal sponsor who can also get others to act. Ask „Kto jeszcze musiałby zobaczyć taki sposób pracy przed podjęciem decyzji?” Include the accountant or university bursar (*kwestor*) early if they approve the evidence.

### Advisers as customers and partners

Ask „Czy wniosek przygotowali Państwo samodzielnie, czy z firmą doradczą?” If an adviser participates, invite both sides to test one shared checklist. The adviser retains the client relationship and can introduce Waterflow to other clients after a successful pilot.

**Partner pitch.** „Państwa konsultant nadal prowadzi klienta. Waterflow pomaga obu stronom sprawdzić, których dokumentów brakuje i kto ma je uzupełnić.”

An adviser can also see Waterflow as competition. Keep them involved and agree who owns communication with the client. A referral discount or free adviser account is an option to test after a pilot, not an existing offer.

<a id="sources"></a>

## Where to find leads

Start with advisers and R&D applicants. The frequencies below are suggested checks for Waterflow. Store the source URL, publication date, last check and page or timestamp for each signal.

| Priority and source | What to collect | What to do next |
|---|---|---|
| 1. Grant advisers, weekly. [PARP provider directory](https://uslugirozwojowe.parp.gov.pl/wyszukiwarka/dostawca-uslug/szukaj) | Search the web for `site:uslugirozwojowe.parp.gov.pl/wyszukiwarka/dostawca-uslug/podglad "rozliczanie projektów"`. Capture provider ID, NIP, website, service description and office contact. | [KLS Partners](https://uslugirozwojowe.parp.gov.pl/wyszukiwarka/dostawca-uslug/podglad?id=198971) describes client reporting and audits. [GrantPro](https://uslugirozwojowe.parp.gov.pl/wyszukiwarka/dostawca-uslug/podglad?id=216848) also offers training. Confirm who actually manages client reports. Use the provider’s NIP, since PARP lists its own in the footer. |
| 1. Adviser websites, monthly. [Innology](https://www.innology.pro/) and [ECDF Dotacje](https://ecdf.pl/) | Look for *pozyskiwanie dotacji*, *rozliczanie projektów* and *sprawozdawczość*. Capture named consultants, programmes and public case studies. | Prioritize firms that help clients both apply and report. Ask how many clients have overlapping deadlines. Lifetime project counts cannot answer this. |
| 2. R&D applicants, weekly and daily around results. [PARP Ścieżka SMART](https://www.parp.gov.pl/component/grants/grants/sciezka-smart) | In *Lista projektów*, open the latest *Aktualizacja* for the relevant stage. Extract application ID, company, title, section heading, points and funding. | [Round 1/2026, revision 4](https://www.parp.gov.pl/storage/grants/documents/743/Sciezka-SMART-1_2026---Aktualizacja-nr-4-listy-ocenionych-Etap-2.pdf) lists selected proposals on page 1 and negative decisions on page 114. Confirm a signed agreement before treating a selection as delivery work. |
| 3. Research offices, weekly. [NCBR FERS](https://www.gov.pl/web/ncbr/aktualnosci-fers), [NCN projects](https://projekty.ncn.gov.pl/) and the [signed agreements register](https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/) | Capture the latest decision, investigator where listed, NIP, project dates and partners. | Count distinct projects with overlapping dates. Look up the responsible office. [24 worked examples](grant-gtm-sources.md). |
| 4. Interviews, weekly. [PCSS Talks](https://www.pcss.pl/podcast/), [NCN RSS](https://anchor.fm/s/da58c82c/podcast/rss), [CORDIScovery](https://cordis.europa.eu/videos-podcasts/en) | Match guests and project names to the shortlist. Save the original recording date, clip and speaker’s words. | Flag an explicit operational problem separately from project scale. [Timestamped examples](waterflow-media-signals.md). |
| 5. Hiring, daily. [Grant roles and example vacancies](Waterflow-hiring-signals.md) | Scan permitted employer pages and licensed feeds for grant project managers, coordinators and settlement specialists. Save the employer, listing ID, dates, duties and required versus preferred experience. | Cross-check funding and identify the current reporting owner. Exclude recruiter and applicant details. Remove the timing boost on expiry. |

**For applicants in other programmes**, check [PARP startup platforms](https://www.parp.gov.pl/component/grants/grants/2023-platformy-startowe-dla-nowych-pomyslow-komponent-iia---wsparcie-rozwoju-dzialalnosci-gospodarczej-startupu), [FNP First Team](https://fnp.org.pl/component/fnp_pages/page/wyniki-konkursow) and [Polish Erasmus+ decisions](https://erasmusplus.org.pl/dokumenty?download_category=wynikikonkursu). Extract the outcome from the table heading or actual decision column. Use the [grant research](grant-gtm-sources.md) for worked PDF examples.

**Find a follow-on opportunity weekly.** Check [PARP Eurogrants](https://www.parp.gov.pl/harmonogram-naborow/grants/granty-na-eurogranty-1) for eligible EU proposal preparation, [NAWA](https://nawa.gov.pl/instytucje/partnerstwa-strategiczne/ogloszenie) for international academic cooperation and the [FERS calendar](https://rozwojspoleczny.gov.pl/dokumenty/harmonogram-naborow-wnioskow-dla-programu-fundusze-europejskie-dla-rozwoju-spolecznego-2021-2028/) for planned calls. Confirm applicant type, activity, geography, required partners and deadline in the current rules. Record any unknown eligibility conditions before suggesting a match.

<a id="enrich"></a>

## How to enrich a grant or podcast lead

Start with the [contact CSV](waterflow-contacts.csv). Keep the evidence for the opportunity in `signal_url` and the evidence for the contact in `directory_url`.

1. **Identify the event.** For grants, save the funder, call, application ID, decision, date, revision and source page. Keep decision history by application. For podcasts, save the episode URL, timestamp, speaker, affiliation, project, recording date and a short excerpt. Verify names against the publisher’s notes. If the guest describes a client’s problem, verify the client before assigning the signal.
2. **Match the organization.** Search the [KRS register](https://wyszukiwarka-krs.ms.gov.pl/) by legal name or NIP. The [free current extract](https://www.gov.pl/web/gov/uzyskaj-informacje-z-krajowego-rejestru-sadowego) identifies authorized representatives. Use [CEIDG for sole traders](https://biznes.gov.pl/pl/portal/0093). Cross-check the tax ID in [REGON](https://wyszukiwarkaregon.stat.gov.pl/appBIR/index.aspx) against the company website. Store identifiers as strings. Without a shared ID, require a matching name, location and project before merging.
3. **Find the person doing the work.** Substitute the organization’s domain, project and speaker into these searches.

   | Target | Query |
   | --- | --- |
   | SME project lead | `site:example.pl "nazwa projektu" "kierownik projektu"` |
   | Adviser handling client reports | `site:example.pl "rozliczanie dotacji" "zespół"` |
   | University administrator | `site:example.edu.pl "dział projektów" "kontakt"` |
   | Podcast guest | `site:example.pl "Imię Nazwisko" "projekty"` |

4. **Capture public work details.** Read the staff profile, project page or office directory. Match the email and phone to the same person’s entry. Label shared inboxes and switchboards as office contacts. Store Polish numbers as `48` plus nine digits in the CSV. Preserve extensions separately. Leave missing values blank. If official pages conflict, save both URLs, flag the disputed field and withhold that value.
5. **Deduplicate and qualify.** Match accounts by NIP. Match people by account plus a verified individual email or staff profile URL. Keep shared inboxes at account level. Track `role_evidence` as `confirmed`, `inferred` or `unknown` for each responsibility. Recheck roles and dates before use. Record permission separately for email and phone. Default to `marketing_permission=unknown` and `send_status=hold`.

### What the lead record must contain

The CSV is a starting list of contacts. Keep the following six blocks for each account and linked application. Save the source URL and checked date for each new fact.

| Block | Required fields |
|---|---|
| Identity | Legal name, segment, domain, NIP or other ID, size if verified |
| Application | Funder, programme, call ID, application ID, stage, raw result, date, revision and evidence link |
| Project | Purpose, requested and awarded amounts separately, dates, partners, role and next known milestone |
| Office | Registered location, delivery region, responsible team or faculty, work contact and directory source |
| Workload | Other overlapping project IDs, adviser involvement, current workflow, confirmed pain or an explicitly marked hypothesis |
| Next interaction | Champion and budget owner if known, channel, permission by purpose, event or introduction, next check, owner and date |

**Where contact details come from.** The six FERS decision PDFs, Erasmus+ list and signed agreement workbook checked in the [research](grant-gtm-sources.md) did not publish applicant phone numbers or emails. A funder’s help desk belongs to the agency. A university’s project office may cover many grants. A named investigator may have no budget authority.

**Podcast example.** [PCSS Talks at 05:50](https://www.pcss.pl/files/2026/04/pcss-podcast-30.mp3#t=350,390) describes an 11-site project. The [consortium announcement](https://www.pcss.pl/puchacz-nowa-infrastruktura-dla-cyberbezpieczenstwa-i-ai/) confirms the participants. The [directory](https://www.pcss.pl/kierownictwo/) lists Agnieszka Stokłosa as head of Project Support. Her job title is confirmed. Her ownership of PUCHACZ reporting remains unknown. Save the clip and ask how partner evidence is collected. Do not label the technical guests as buyers.

<a id="qualify"></a>

## Qualification and lead routing

Keep three decisions separate. **Fit** asks whether the team resembles the ICP. **Timing** asks why this week matters. **Permission** determines which action is available. Strong evidence on one does not fill a gap in another.

| Public event | Check before acting | Best next step |
|---|---|---|
| Application submitted or shortlisted | Verify the list actually names the applicant and the stage. | Record interest in the programme and monitor the next decision. |
| Selected or recommended | Look up the agreement by project ID. Capture the award separately from the requested amount. | Offer a kickoff checklist if the team wants help. Confirm signing before referring to a live contract. |
| Signed or approaching a report | Check the actual milestone and who collects evidence. Never calculate a report deadline from the award date alone. | Map one deliverable to an owner, evidence and internal review date. |
| Unsuccessful on formal grounds | Use the agency’s explicit decision or the applicant’s explanation. | Review completeness, attachments, signatures and dates. |
| Unsuccessful after assessment | Check revisions and appeals. A score alone cannot explain the result. | Match the next call and show which material might be reusable. Let the team interpret reviewer feedback. |
| Reserve, withdrawn or missing from a list | Keep all three statuses distinct. A zero award can also mean reserve. | Monitor reserve updates. Keep a missing result unknown. Do not start a rejection sequence. |
| Podcast, panel or interview | Identify the speaker, employer at recording time, project, date and timestamp. Listen for first-person evidence of manual work or a search for a tool. | A direct account of chasing files supports a specific question. General advice or consortium size only justifies further research. |
| Hiring a grant project manager | Verify reporting, payment claims or audit duties and check whether the vacancy is current. Confirm the employer’s projects independently. | Investigate handoffs between finance, advisers and project staff. Do not infer a specific project, purchase intent or a confirmed problem from the vacancy. |

**Suggested queue for the daily review**

- **Prioritize** when a target team has a concrete upcoming task and a named person confirms a problem or asks for help.
- **Investigate** when a recent award, application or recording gives a credible reason to check, but no one has confirmed the need. Find the workflow owner and a means of introduction.
- **Monitor** when the next event is pending or the only evidence is an old talk. Set a date or event to check again.
- **Skip** when the match is wrong, the problem is already solved or the use case falls outside the product. Record opt-outs separately and suppress outreach regardless of priority.

### Example lead card from a real award

The [starter CSV](waterflow-contacts.csv) captured the selection and left signature verification open. The register check below resolves that question. Keep both pieces of evidence when updating the CRM.

| Field | Verified information or remaining question |
|---|---|
| Account | [INTERMAG sp. z o.o.](https://intermag.pl/kontakt/), Olkusz, NIP `6370112065`. |
| Application | [PARP SMART, revision 4, row 1](https://www.parp.gov.pl/storage/grants/documents/743/Sciezka-SMART-1_2026---Aktualizacja-nr-4-listy-ocenionych-Etap-2.pdf). Project `FENG.01.01-IP.02-0261/26` received a positive decision for PLN 4,187,048.23. |
| Signed agreement | The [30 November register](https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/525_Umowy_pelna_lista_2026_11_30.xlsx) matches both project ID and NIP. Signed 16 October 2026. Scheduled 1 September 2026 to 31 October 2030. The amount is project funding, not a software budget. |
| Contact | The company publishes `intermag@intermag.pl` and `+48 32 645 59 00`. These reach the office. The reporting lead, adviser and budget owner remain unknown. |
| Decision | **Investigate. Hold marketing.** Confirm who owns the next report and whether the team wants a walkthrough. Seek an introduction through a shared event or adviser. |

### How to match a second opportunity

1. Take the previous project’s purpose, applicant type, geography, partner structure, budget and maturity. Record what the title alone leaves unknown.
2. Check the new rules for eligible applicants, activities, partners, costs, geography and dates. Reject clear mismatches. Mark unconfirmed criteria as questions.
3. Bring a one-page comparison to the team. Include the official link, deadline and time zone, reusable work, changed criteria and any missing partner or attachment. Ask whether they intend to apply before doing more work.

**Example.** [The 2026 Erasmus+ results, row 137](https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf) identify Uniwersytet SWPS and *Legal (Communication) Design Mindset*. The [2027 KA220-HED form](https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf) gives 9 March 2027 at noon Brussels time for the national agency route. Check the [current guide](https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/cooperation-partnerships), including at least three organizations from three different eligible countries. Recheck partner commitments and priorities. This is a candidate for review, not confirmed eligibility.

Other leads may fit [NAWA Strategic Partnerships](https://www.nawa.gov.pl/nawa/aktualnosci/ruszyl-nabor-wnioskow-do-programu-partnerstwa-strategiczne-nawa) for international cooperation or [PARP Granty na Eurogranty](https://www.parp.gov.pl/harmonogram-naborow/grants/granty-na-eurogranty-1) for preparing an eligible EU proposal. The latter covers preparation costs. It cannot replace the underlying project grant.

## Choosing a contact channel

**Default to research only.** A public work address, podcast appearance or awarded grant does not establish consent. Keep a separate permission record for each contact, purpose and channel. Record the request or consent, when and where it came from, what it covers and any withdrawal. All eight sample contacts start on hold.

| Route | Practical action |
|---|---|
| Adviser or consortium partner | Ask the mutual contact to offer an introduction. Let the prospect choose whether to request a follow-up. |
| Workshop or conference | Meet applicants at PARP, NCBR, NCN, university events or a regional European Funds information point (PIFE). Offer a reporting checklist. Record what the person asks to receive. |
| Inbound | Run a short session on preparing the first report. Fulfil the resource request and make further marketing a separate choice. |
| Public directory only | Verify the role and keep the record on hold. Do not disguise a pitch as research, call for consent or assume a social message is exempt. |

For Polish email and phone marketing, document prior consent under [Article 398 of the Electronic Communications Law](https://eli.gov.pl/api/acts/DU/2024/1221/text.html). For identifiable work contacts, document the processing basis, source, applicable privacy notice and objections under [GDPR Articles 6, 14 and 21](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/). Provide the required privacy information and honor refusals. Keep campaign sending manual and separate from enrichment.

<a id="emails"></a>

## Polish email templates

Use only when the recipient requested the message or gave permission for this purpose and channel. Replace every bracketed field. Confirm the sender, recipient’s role, current decision and any deadline. A public address or podcast appearance alone gives no permission. Keep the existing thread for follow-ups. The signoff assumes the founder is sending it. Replace it for another sender. Include the applicable privacy information and a clear way to decline further contact.

**Reusable structure.** Start with the requested topic, refer to one checked fact, offer one concrete deliverable and ask one question. Avoid “we know how to win,” statements about why someone lost and unsupported estimates of hours saved.

### New award

Use after confirming a signed agreement and an upcoming first report.

**Temat** — Pierwszy raport w projekcie [nazwa projektu]

> Dzień dobry,
>
> proponuję zacząć od listy załączników do pierwszego raportu w projekcie [nazwa projektu].
>
> W Waterflow możemy rozpisać jeden wymóg z umowy na konkretne dokumenty, osoby i terminy. Wystarczy fragment bez danych poufnych.
>
> Czy możemy przeznaczyć na to 15 minut w [dzień] o [godzina]?
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

### Another application after an unsuccessful round

This example uses [SWPS’s 2026 application, row 137](https://erasmusplus.org.pl/brepo/panel_repo_files/2026/07/31/lqp5en/ka220-hed-wyniki-na-strone-2026.pdf) and the [2027 call](https://erasmus-plus.ec.europa.eu/sites/default/files/2026-11/cooperation-partnerships-higher-education-KA220-HED.pdf). Verify eligibility and partner interest. For a formal rejection, focus on the specific missing requirement only when confirmed.

**Temat** — Erasmus+ KA220-HED do 9 marca. Co można wykorzystać ponownie?

> Dzień dobry,
>
> jeśli planują Państwo wrócić do projektu „Legal (Communication) Design Mindset”, kolejny nabór KA220-HED kończy się 9 marca 2027 r. o 12.00 czasu brukselskiego.
>
> Mogę porównać wymagania nowego naboru z poprzednim planem prac i na jednej stronie zaznaczyć, co można wykorzystać ponownie, a co wymaga potwierdzenia przez partnerów.
>
> Czy takie zestawienie przyda się Państwu przed decyzją o ponownym złożeniu wniosku?
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

### Grant adviser partnership

**Temat** — Wspólna lista dokumentów dla doradcy i klienta

> Dzień dobry,
>
> proponuję przetestować Waterflow przy jednym rozliczeniu. Państwa konsultant ustala, jakich dokumentów potrzebuje, a klient widzi, co ma dostarczyć i do kiedy. Kontakt z klientem pozostaje po Państwa stronie.
>
> Po rozliczeniu porównamy liczbę przypomnień i czas pracy konsultanta z poprzednim okresem. Czy możemy wspólnie wybrać jeden projekt do takiej próby?
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

### Podcast follow-up

Address the project office. [PCSS Talks at 05:50](https://www.pcss.pl/files/2026/04/pcss-podcast-30.mp3#t=350,390) establishes the scale. The administrative process is an open question.

**Temat** — PUCHACZ. Jak 11 ośrodków zbiera dokumenty do raportu?

> Dzień dobry,
>
> w PCSS Talks usłyszałem, że w projekcie PUCHACZ uczestniczy 11 ośrodków. Jak przed terminem raportu sprawdzają Państwo, od których partnerów brakuje jeszcze dokumentów?
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

### Hiring for grant reporting

For an invited conversation after verifying the team’s role. Keep the recruitment channel separate.

> **Temat — Dokumenty do rozliczenia projektu**
>
> Dzień dobry,
>
> W opisie stanowiska koordynatora projektów wspominają Państwo o współpracy z doradcami przy rozliczeniach. Jak zespół finansowy i doradcy sprawdzają, których faktur i załączników jeszcze brakuje przed terminem?
>
> Jeśli to przydatne, mogę przygotować przykładową listę kontrolną dla jednego raportu. Czy warto ją przesłać?
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

### Research interview

Use for someone who agreed to research. Keep the meeting free of product pitches.

**Temat** — 20 minut o przygotowaniu ostatniego raportu

> Dzień dobry,
>
> dziękuję za zgodę na rozmowę. Jako założyciel Waterflow Labs badam, jak zespoły przygotowują raporty z projektów grantowych.
>
> Chciałbym przejść z Państwem przez ostatnie rozliczenie, od pierwszej prośby o dokumenty do zatwierdzenia raportu. Wystarczy opis, bez udostępniania plików. Nie planuję prezentacji produktu.
>
> Czy możemy porozmawiać przez 20 minut w terminie [data i godzina]?
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

### One reminder

Only if follow-up is within scope. Stop on refusal or after this unanswered reminder.

**Temat** — Re: [oryginalny temat]

> Dzień dobry,
>
> czy temat [konkretna sprawa] jest jeszcze aktualny? Jeśli tak, proponuję 15 minut w [dzień] o [godzina]. Jeśli nie, zostawmy temat bez dalszych przypomnień.
>
> Pozdrawiam  
> Marek Budkowski, Waterflow Labs

<a id="pilot"></a>

## Discovery, pilot and buying decision

### Run a 20-minute discovery call

Use a real recent report or application. Ask for the sequence of events before discussing any feature.

| Minutes | Ask in Polish | What to record |
|---|---|---|
| 0–4 | „Proszę opowiedzieć o ostatnim raporcie. Kto odpowiadał za jego złożenie i kiedy upływał termin?” | Owner, deadline, programme and actual sequence |
| 4–9 | „Którego dokumentu brakowało najdłużej? Jak ustalili Państwo, kto ma go dostarczyć?” | Where work stalled, current tools and handoffs |
| 9–13 | „Ile czasu zajęło zebranie materiałów? Ile razy trzeba było się przypominać?” | Baseline hours, reminders, missing items and rework |
| 13–17 | „Czy w rozliczeniu uczestniczy firma doradcza? Kto zatwierdza koszty, a kto decyduje o zakupie narzędzi?” | Adviser, finance, budget authority, IT and purchasing route |
| 17–20 | „Co musiałoby się zmienić, żeby kolejny raport był łatwiejszy do przygotowania?” | Desired outcome, priority, next milestone and agreed next step |

For a research-only conversation, finish with a summary and ask whether you understood it correctly. In a separate, invited sales discussion, offer a pilot if the team has a concrete task to test.

### Handle common objections

| What you hear | Reply in Polish |
|---|---|
| „Excel nam wystarcza.” | „Co działa w arkuszu najlepiej? Czy widać w nim też, kto jeszcze nie przesłał dokumentu i która wersja jest zatwierdzona?” |
| „Mamy już CST2021 albo OSF.” | „Jak wygląda praca od pierwszej prośby o dokumenty do chwili, gdy można je wprowadzić do systemu?” |
| „Zajmuje się tym doradca.” | „Które dokumenty nadal przygotowuje Państwa zespół? Jeśli to przydatne, możemy zaprosić doradcę do rozmowy.” |
| „Nie mamy czasu na wdrożenie.” | „Zacznijmy od jednego wymogu i jednej listy dokumentów. Po próbie zdecydują Państwo, czy warto rozszerzać zakres.” |
| „Czy można to sfinansować z dotacji?” | „Sprawdźmy wspólnie regulamin, budżet i zasady zakupów z osobą odpowiedzialną za rozliczenie. Bez tego nie mogę potwierdzić kwalifikowalności kosztu.” |

### Pilot and handoff

1. **Agree on scope.** One coordinator, one report or submission, one internal deadline. Start with a redacted requirement. Confirm access rules and which product functions are available. Label any manual assistance.
2. **Measure a baseline.** Use the last comparable cycle. Record hours spent collecting documents, reminders sent and outstanding items at internal review. Include setup time in the pilot.
3. **Run the cycle.** Give each requirement a responsible person, internal date, evidence link and reviewer. The authorized team submits through the official portal.
4. **Review with the buyer.** Compare like-for-like work, identify what changed and ask whether to repeat on a second project. Estimate time value as hours saved × agreed hourly cost. Do not count the grant amount as revenue or promise a reduction in audit risk.

### Track the sales pipeline

| Stage | Evidence needed to advance |
|---|---|
| Research | A sourced account, specific event, plausible owner and allowed next step |
| Problem acknowledged | The team describes a concrete difficulty in its own words |
| Priority confirmed | The team identifies a deadline, consequence and owner willing to act |
| Solution preferred | The team chooses a pilot over its current process and agrees on success measures |
| Commercial agreement | Authorized buyer accepts scope, price and purchase process. Record a win only when the agreement is in place |
| Repeat or referral | The customer adds a project, introduces a peer or agrees to a case study |

**First experiment, proposed.** Invite four advisers, four R&D firms and two project offices through permitted channels. Aim for two measured pilots. Review the reasons for declines and track each segment separately. The [founder’s strategy](https://claude.ai/artifact/5PbFiLfo84V2t4Q9KM3xpg#f3e88e5f-edc3) suggests about 50 demos at a 20% or better close rate before hiring a salesperson. Treat this as a planning hypothesis. Count distinct accounts that bought divided by distinct accounts demoed in the same mature cohort.

<a id="glossary"></a>

## GTM and grant terminology

| Term | Working definition for Waterflow |
|---|---|
| GTM, go-to-market | Who to reach, what to offer, how to reach them and what turns interest into a purchase. |
| ICP, ideal customer profile | The organization that benefits most and has a credible buying path. A persona describes an individual within it. |
| SME or MŚP, R&D or B+R | Small and medium-sized enterprise, research and development. Confirm formal SME status against the relevant call rules. |
| PMO, project management office | A team coordinating several projects. Polish directory terms include *biuro projektów*, *dział projektów* and *centrum obsługi projektów*. |
| Job to be done | The outcome the person needs, such as a complete evidence pack before finance reviews it. |
| Pain point | An observed difficulty, such as three reminder rounds to collect one attachment. Record who said it and when. |
| Value proposition | The benefit the team can test, such as fewer follow-ups per report. |
| Positioning | Why Waterflow is relevant given the team’s current tools and alternatives. |
| Account, contact, lead | An organization, a person or office connected to it, and a reason to investigate that account now. One account may have several contacts and applications. |
| Signal, trigger, intent | A signal is observable evidence. A trigger is an event that changes timing. Intent requires evidence of interest in a solution, such as a request to compare tools. |
| Enrichment | Adding verified identifiers, projects, roles, contact channels and sources to a record. |
| MQL and SQL | If using these CRM labels, a marketing-qualified lead has fit and relevant engagement. A sales-qualified lead has a confirmed problem, owner and next step. A grant result alone qualifies for research. |
| SDR and CRM | A sales development representative researches and qualifies accounts. A customer relationship management system records evidence, roles, permissions and next actions. The founder can perform both tasks initially. |
| Channel, inbound and outbound | A channel is a route to the customer. Inbound begins with their request. Outbound begins with an account the team selected. An adviser can provide introductions. |
| CTA, call to action | One specific request, such as choosing one report for a 15-minute walkthrough. |
| Design partner and pilot | A design partner helps shape the product through feedback. A pilot is a time-limited test with a baseline and decision date. Neither implies a purchase. |
| Applicant, beneficiary and consortium | The applicant submitted a proposal. A beneficiary receives support under the programme. A consortium delivers jointly. Its coordinator and partners can have different reporting responsibilities. |
| Call, application and grant agreement | The funding opportunity, one submission to it and the resulting contract if signed. Keep their identifiers and dates separate. |
| PARP, NCBR, NCN, NAWA | Polish agencies responsible respectively for enterprise development, research and development, basic research and academic exchange. |
| FENG and FERS | Polish EU-funded programmes for the modern economy and social development. In this playbook, SMART is a route to business leads and FERS 01.05 to university applicants. |
| NIP, KRS, REGON, CEIDG | Tax ID, National Court Register, statistical business register and register of individual entrepreneurs. Use identifiers to resolve similar organization names. |
