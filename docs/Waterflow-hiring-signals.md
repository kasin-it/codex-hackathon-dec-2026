# Hiring signals for Waterflow

A grant project manager vacancy can reveal **who coordinates the work, which documents move between teams and why the timing matters**. Prioritize a recent posting with explicit grant duties and independent evidence of funded work. A vacancy alone leaves the grant outcome, workload, buying intent and permission unknown.

## Three leads checked on 19 December 2026

| Account and evidence | What to do with it |
|---|---|
| **Bart Sp. z o.o., Słupno · R&D company.** [Pracuj.pl listing 1005254578](https://www.pracuj.pl/praca/koordynator-ds-projektow-i-dotacji-k-m-slupno-pow-wolominski,oferta,1005254578) appeared in [17 December results](https://www.pracuj.pl/praca/finance%20and%20accounting%20specialist%20%28project%20accounting%29%3Bkw/polska%3Bct%2C1) and displayed a 1 January closing date. The coordinator handles grant deadlines, invoices and audit files with outside advisers. Prior grant experience is preferred. | **Research first.** [Bart’s project list](https://bart.pl/eu-projects/) gives 31 December 2027 as the end of an international promotion project. [PARP](https://www.parp.gov.pl/?id=91689&view=article) also confirms separate SMART funding. The vacancy names neither project. |
| **BLDG · grant adviser.** Its [careers index](https://bldg.pl/kariera/) lists an [EU project settlement specialist](https://bldg.pl/kariera/specjalista-ds-rozliczania-projektow/). The role requires three years of experience and oversight of several projects. It involves payment claims, client documents and accounting. | **Strong fit, timing unknown.** The posting is undated. Check who leads client reporting and how many grants are active. Resolve the legal entity before merging records because the form and footer name different entities. |
| **Centrum Szkoleń i Innowacji, Lublin · training provider.** [Pracuj.pl listing 1005252168](https://www.pracuj.pl/praca/koordynator-koordynatorka-ds-projektow-unijnych-lublin-gesia-5,oferta,1005252168) displayed a 31 December closing date. It requires direct experience delivering EU-funded training and knowledge of EFS/EFS+ reporting. | **Secondary segment.** Check the number of concurrent projects and who collects participant evidence before ranking alongside advisers or R&D companies. |

## Agent workflow

1. **Discover.** Search for `("kierownik projektu" OR "project manager" OR "koordynator" OR "specjalista ds. rozliczania") ("projekty unijne" OR "wnioski o płatność" OR "EFS+" OR "FENG" OR "NCBR")`. Include feminine forms and spelling variants. Use Pracuj.pl for manual discovery. Its [terms, section 5.4(d)](https://grupapracuj.pl/file/fc438d2b-fd43-4a47-abb1-0fc5039532b3#page=13) restrict reuse of works and databases. Use licensed feeds or permitted employer pages for scheduled collection.
2. **Extract.** Check access rules first. Fetch changed listings daily, parse `JobPosting` JSON-LD when present and compare it with visible responsibilities, requirements and dates. For plain HTML use the headings and adjacent lists. Skip blocked pages and application forms. Distinguish required experience from *mile widziane* (preferred). Ignore generic PM roles and references to subsidized employee benefits.
3. **Record.** Store `employer`, `domain`, `location`, `role`, `source_url`, `listing_id`, `posted_at`, `valid_through`, `first_seen`, `last_checked`, `status`, `experience_requirement`, `grant_tasks` and `evidence_url`. Keep missing dates null. Group reposts by employer, role, location and duties. A repost alone adds no hiring volume. Remove the timing boost when a listing closes, disappears or lacks reliable dates.
4. **Qualify.** Verify employer identity and NIP, then check grant records and the company’s project pages. Save the job as account evidence. Link a specific project only when the posting identifies it. Look up the current reporting lead or finance owner separately. Exclude recruitment inboxes and candidate data. Follow the [GTM playbook](Waterflow-GTM.md) for role verification and permission.

**Example agent response for Bart**

> Bart’s vacancy and project portfolio make it worth checking how finance and outside advisers share audit files. The number of concurrent grants and the reporting owner are unknown. Verify those next. Keep `marketing_permission=unknown` and `send_status=hold`.
>
> Discovery question for an invited conversation — *Jak zespół finansowy i zewnętrzni doradcy sprawdzają, których faktur i załączników jeszcze brakuje przed rozliczeniem projektu?*
