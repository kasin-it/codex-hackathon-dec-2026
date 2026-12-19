# Which sponsor tools should Waterflow use?

**Try Zynt for early signals and BetterContact for missing work emails.** Keep official grant records as the evidence for each decision. Use the Vercel plugin during development. These are optional integrations evaluated on 19 December 2026. No accounts were opened, credits claimed or contacts uploaded for this assessment.

## Where the tools fit

| Pipeline | Evidence to collect | What the agent prepares |
|---|---|---|
| Grant received | Read [PARP decisions](https://www.parp.gov.pl/component/grants/grants/sciezka-smart) and match project IDs to the [agreement register](https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/). Use Zynt for related hiring or announcements. | If only selected, monitor signing. Once signed, identify the reporting lead and offer a first-report checklist. |
| Application unsuccessful | Require an explicit latest decision and check appeals. A missing award, job ad or vendor score cannot establish rejection. | Find the next relevant call. List material the team might reuse and requirements to recheck. |
| Considering a grant | Use [Zynt’s signal catalogue](https://getzynt.com/pl/katalog-sygnalow) for tenders, announced plans, grant news and hiring. Save the original link, date and excerpt. | A request for proposal-writing help justifies an application checklist. A grant coordinator vacancy alone calls for research. |
| New call for existing clients | Monitor official calls such as [PARP](https://www.parp.gov.pl/harmonogram-naborow) and [NAWA](https://nawa.gov.pl/). Compare open dates, audience, region and topic with the client’s saved interests. | Prepare one alert per client and call. Include the official link, deadline, reason for fit, unresolved conditions and offer to check eligibility. Use the existing relationship contact. |

## Run a small trial

1. **Zynt.** Set up an [API or MCP](https://getzynt.com/pl/integracje) watch for Polish grant advisers and R&D teams. Try `przygotowanie wniosku o dofinansowanie`, `poszukujemy partnera do projektu` and `koordynator projektów unijnych`. During the offered seven-day trial, count unique, verified early signals missed by direct monitoring. Reject entries lacking a traceable source. Check whether the trial includes integration access.
2. **BetterContact.** Start with 20 named leads whose roles and employer domains are confirmed but whose work emails are missing. Skip generic offices and recruiting contacts. The [event page](https://gtmweek.bettercontact.rocks/) offers 500 credits to eligible new accounts and documents the Codex MCP command `npx -y bettercontact mcp` with `BETTERCONTACT_API_KEY` stored as a secret. Request email only. At one credit per email found and zero per miss, the pilot costs at most 20 credits. Leave mobile lookup off at ten credits per hit. Retain the provider, check date and verification status. Keep conflicting matches on hold.
3. **Loopster.** Try its [hosted MCP](https://docs.loopster.ai/api-reference/mcp/overview) or [REST API](https://docs.loopster.ai/api-reference/v1/introduction) only for unresolved contacts. Use a separate table, cap spend and measure additional verified work emails. Check the organizer’s `GTMWEEK` offer in the workspace before assuming 10,000 credits. [Loopster’s public site](https://loopster.ai/) describes wallet billing.

A verified email establishes reachability. Keep outreach on hold until the intended channel and purpose are permitted. Review the Polish draft in chat. See the [contact workflow](Waterflow-GTM.md#enrich).

## Development and separate options

- **[Vercel plugin](https://vercel.com/plugin).** Use in Codex for AI Gateway, Workflow and SDK guidance. Deployment credentials and account operations are separate.
- **[E2E Inc](https://github.com/e2e-inc/e2e).** Optional for a plain-language test of a future review UI. Keep the existing Playwright checks and prioritize pipeline tests for revised decisions, expired calls, duplicate alerts and suppressed contacts.
- **[HeyReach](https://www.heyreach.io/).** Defer. It automates LinkedIn campaigns. The requested client alerts use email. The organizer’s first-month discount does not change the channel.
- **[Viktor challenge](https://docs.viktor.com/viktor-gtm-challenge).** Separate employee LinkedIn demo with fictional people and conversations only. Use a replaceable mock connector, screen recipients, personalize replies, enforce limits and deduplication, allow intervention and stopping, and reach a Cal.com link in two or three messages. Submit the repo with a short README explaining reply ownership and the first bottleneck at 100 employees. Keep real grant leads out of this demo.
