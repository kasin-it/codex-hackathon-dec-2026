# Agent and tools

On 19 December 2026 the owner requested an agent-first workflow usable without a dashboard. The [architecture proposal](../Waterflow-stack.md) chose TypeScript, Vercel Eve, AI Gateway with an OpenAI project key, Neon Postgres, private Blob and Playwright. The proposal kept the chat agent separate from delivery.

On 19 December 2026 the team chose a credential-free replay for the [four scenarios](../Waterflow-pipelines.html). The owner planned to provision external accounts separately. A fixture replay could demonstrate a match and draft without proving that paid providers or delivery worked.

On 19 December 2026 the [tool assessment](../Waterflow-tools.md) prioritized Zynt for early signals and BetterContact for missing email addresses, with Loopster for unresolved contacts. It deferred LinkedIn automation and kept the fictional Viktor challenge separate from real prospects.

## Hosting

On 19 December 2026 the owner authorized connecting [the hackathon repository](https://github.com/kasin-it/codex-hackathon-dec-2026) to [waterflow-gtm](https://vercel.com/kcpis-projects/waterflow-gtm) and deploying from `main`. Vercel builds `agent/` with access to the shared source and installs both lockfiles. OpenAI BYOK was verified with a synthetic Gateway request.

The hackathon environments share a free Frankfurt Neon database and a private Frankfurt Blob store. The agent uses distinct workspace names (`waterflow-dev`, `waterflow-prod`) and signing keys. These workspaces share storage credentials. Separate resources are needed for teams that do not trust each other. Preview deployments have no storage credentials.

On 19 December 2026 the owner requested recurring scans and a dashboard synchronized with the agent. The production watchlist runs weekdays at 08:00 Europe/Warsaw. The [read-only dashboard](https://waterflow-gtm.vercel.app/dashboard) displays the latest saved agent snapshot. Scheduled runs collect public directory contacts and published podcast evidence. The full audio archive and subtitle files stay local. Email delivery remains a separate manual action.

## Scheduled provider pilot

On 19 December 2026 the owner authorized cumulative limits of 25 Loopster job records, 5 BetterContact work-email lookups and 60 minutes of audio through existing credits or OpenAI BYOK. Zynt and outreach are on hold. We chose to fetch up to 10 jobs initially and 5 on subsequent days with new results. New audio is limited to 10 rounded minutes per Warsaw day. Each reservation in [Neon](../../src/storage/002_scan_operations.sql) counts even if the outcome is uncertain. Reconcile such calls before changing limits.

Only named staff whose project-office role is confirmed in a current public directory qualify for automatic lookup. The private dashboard marks same-domain deliverable addresses as candidates. It leaves client profiles and permissions unchanged. [Loopster jobs](../loopster.md) stay in monitoring. [Podcast evidence](../podcasts.md) includes at most one short automatic excerpt per PCSS recording, with a timestamp for review.

[Decision log](index.md) · [Four grant paths](grant-paths.md) · [Contact and delivery](outreach.md)

## Zynt and Resend

On 19 December 2026 the owner requested activation of Zynt and Resend. The [Zynt adapter](../zynt.md) reads the account feed and checks five public institutional domains. A dated mention enters monitoring with a source link. [Contact and delivery](outreach.md) describes the one approved Resend test. The dashboard identifies registry contacts separately from official staff and company pages. The agent can inspect these results with `pipeline_status`.

## MCP access

On 19 December 2026 the team added [a local MCP server](../mcp.md) in [the hackathon repository](https://github.com/kasin-it/codex-hackathon-dec-2026/commit/ab33a61a808a67fc99ea7918ffa8f7bf50e6a904). The project uses stdio with the production workspace. Agents can inspect the scan, search calls and organizations, follow queue matches and open source evidence. This connection has six read tools. It cannot start a scan, spend provider credits or send messages. Draft preview requires a separate reviewer configuration. The authenticated Eve agent also supports organization profiles.

## SDR handoff

On 19 December 2026 the team added [two SDR tools](https://github.com/kasin-it/codex-hackathon-dec-2026/commit/42b6a7693c5700b2f4a092072631d9105c5326d5), bringing the default MCP inventory to eight. Eve and MCP prepare briefs from the latest saved data when requested. Each successful scan keeps the most recent change date for active leads so the team can catch up across several days. Contact details and holds are checked again at read time. See the [interactive data flow](../Waterflow-data-flow.html) and [operating guide](../mcp.md).

Vercel Schedules reported an active `eve.watchlist` schedule at 08.00 Europe/Warsaw on weekdays. The first four executions on 19 December were manual invocations. The next scheduled occurrence was Monday 21 December 2026. A scan updates the queue without initiating a conversation or sending email.

### Review leads without the dashboard

The [Eve agent](../../agent/agent/agent.ts) and [MCP server](../../src/mcp/server.ts) read the same saved briefs. An SDR can ask either agent “Pokaż leady z analizą Luny. Dla pierwszego podaj dowody, kontakt z podanym źródłem, blokady i kolejny krok.”

1. Call `pipeline_status` and check the workspace mode and scan date. Label demo data and flag stale results.
2. Call `list_sdr_briefs` with `{"scope":"all","preparedOnly":true}`. Pass `nextPage` as `page` for the next five results. Use `{}` instead for the latest changes including leads without Luna analysis.
3. Pass the selected `briefs[i].key` to `sdr_brief`. Check the optional `preparation.brief` against the original signal, grant call and `preparation.sources`. Cite the source URL and publication date. `preparedAt` dates the analysis. Use `organization_profile` with `query` set to `organization.orgKey` for the wider history.
4. Report the contact's role, source and any holds. A work address alone never establishes permission to email. Both brief tools omit the draft.

Only preview a draft when the user explicitly asks. In Eve, call `inspect_lead` and pass its current `key` and `revision` to `review_draft`. This requires a reviewer and approval for that preview. In MCP, a reviewer uses `lead_evidence` followed by `preview_draft` with the same two fields on a server configured with `--reviewer`. The preview prefers saved Luna copy when available. If blocked, report the reason and stop. Neither path sends email.

## Dashboard and SDR decisions

On 19 December 2026 the team adopted the supplied Polish dashboard. Its workflow cards and table count pending signals from the saved scan. The provider section also reports raw volumes before deduplication, including limits, warnings and integrations that returned no matches. A contact may appear on several signals. The refresh button reads saved data and does not spend provider credits.

An SDR can accept, reject or restore a signal. [Neon](../../src/storage/005_reviews.sql) stores the latest decision for each workspace and signal key. Decisions apply only to the reviewed revision. The local cloud mirror and [MCP](../mcp.md) use the same decisions. Standalone HTML keeps decisions in browser storage. CRM handoff is manual via the copy button.

Approving a signal never sends a message. The separate scheduled mail path requires an exact key, revision and Warsaw day in WATERFLOW_APPROVED_SEND, documented permission, verified role, a fresh clean scan and an unused delivery reservation. It remains disabled. The Resend simulator accepted one synthetic message. The inbound webhook remains unconfigured and has only been exercised with isolated fixtures.

## Navigation, previews and releases

The [SDR preparation step](../../src/prepare-sdr.ts) runs after successful collection in scheduled cloud pilot scans. Leave `WATERFLOW_SDR_ENABLED` unset for this default, set it to `0` to pause new preparation, or `1` to include manual cloud scans. Each successful snapshot carries the attempt counter for the Warsaw day. The scanner allocates up to five attempts across sequential runs, one per organization. Avoid overlapping scans because this counter is not a transactional billing limit. Public research is limited to the [verified organization list](../../src/org-research.ts). Other leads use matching evidence already in the scan.

The [Luna adapter](../../src/luna-sdr.ts) sends only categorical facts to AI Gateway. The model chooses an offer and question. Local code adds dates and approved public references. Unchanged evidence can reuse the result for up to seven days. A stale snapshot, changed evidence, opt-out or identity conflict hides it. Inference failures leave the original template available where permitted. Opening a page, polling or reading a brief never invokes the model. In **Szkice maili**, select **GPT-6 Luna** to inspect saved results. The generated text is separate from the delivery queue.

Automatic podcast searches also support organizations with an exact name match in the public RAD-on register. Only the canonical institution name is searched. Official news still requires a reviewed index. The scanner and MCP brief tools use the saved ICP weights, with default scoring and a diagnostic if the settings are unavailable.

See the [production source audit](scan-health.md) for the initial coverage and evidence of scheduled execution.

On 19 December 2026 the owner requested separate dashboard pages, automatic polling and email previews without delivery. The hosted dashboard and trusted cloud mirror show the draft from the pipeline where available. Other supported signals can show suggested copy that never enters the delivery queue. The standalone export excludes these messages. The SDR guide uses a current signal from the queue.

The owner requested pushes to main after project changes. Run the [project checks](../../README.md#checks-and-references), commit only the intended changes, push to main and check the resulting production deployment. The E2E.com and Playwright suites use synthetic or offline data.

## Single-user priorities and follow-ups

On 19 December 2026 the owner chose a single SDR workspace with internal reminders. The [ICP](../Waterflow-GTM.md#ideal-customer-profile-icp) appears above the graph. The SDR can sort signals and leads by score and inspect the reasons in the brief. The [scoring rules](../../src/dashboard/scoring.ts) award up to 35 points for the event, 25 for customer fit, 10 for scale, 15 for timing and 15 for contact evidence. A public address can contribute points while outreach remains on hold. Scan warnings are available inside **Skan**.

Each signal can have one active [reminder](https://waterflow-gtm.vercel.app/dashboard/przypomnienia) with a due date and a private note of up to 240 characters. A rescan preserves the reminder for the same signal key. The hosted dashboard reads and updates reminders separately through the authenticated [follow-up API](../../src/dashboard/followups.ts). [Migration 006](../../src/storage/006_followups.sql) stores active reminders by workspace and signal key. Completion removes the active record. Neither the HTML export nor the CRM copy includes private notes.

Reminders do not send mail or change contact permissions. The SDR handles CRM updates manually. Multi-user assignment, a full CRM and conversion analytics remain outside this release.
