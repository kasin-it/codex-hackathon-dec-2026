# Waterflow GTM engine

Waterflow finds organizations preparing or managing grants, records the evidence and drafts a Polish follow-up. Start with the [four interactive scenarios](docs/Waterflow-pipelines.html). Each one shows the source, prospect, proposed offer and reason to hold.

**No dashboard or API key is needed for the local demo.** Use the [Eve agent](agent/README.md) for chat. The local CLI can run the pipelines independently.

Explore the [interactive data flow, stack and SWPS example](docs/Waterflow-data-flow.html). Connect an MCP client with the [Waterflow MCP guide](docs/mcp.md) to browse grant calls, match organizations, inspect evidence and see public contacts from the latest scan. Request an SDR handoff with `sdr_brief` or catch up on changes with `list_sdr_briefs`. The default tools are read-only.

## Business impact

Waterflow has relied on inbound leads. The GTM engine gives the sales team a repeatable way to find **design partners** willing to test Waterflow on a real grant project. It ranks organizations and links each brief to the public records behind it, so a rep can focus on deciding whom to approach and when.

**Take a newly signed grant agreement.** A rep can ask the project coordinator how they collect documents from partners. If that work slows down reporting, the team can offer to map who owes what by the next deadline. Compare the hours spent chasing documents with the previous reporting cycle to see whether the pilot helped.

Track which sources lead to conversations and pilots. The [business impact analysis (in Polish)](docs/impact-biznesowy.md) covers target customers, buying signals and questions for the first conversation.

## First run

Use Node.js 26 for the whole project. The root CLI also supports Node.js 22.18 or newer. Run from the repository root.

```sh
npm ci
npm run gtm -- demo
WATERFLOW_DEMO=1 node src/service/demo.ts
```

The first demo shows the CLI summary. The second runs the agent tools directly and displays evidence and Polish drafts. Expect four examples on hold. The [fixture](fixtures/demo.json) replays 19 December 2026 with three public records and one fictional client. The CLI demo writes a separate snapshot. Neither demo needs the model, sends email or refreshes the live queue.

| Path | Evidence and decision | Next action |
|---|---|---|
| [Award](docs/Waterflow-pipelines.html#signed) | INTERMAG signed an agreement. A selection alone stays on hold. | Identify the reporting lead and offer to map documents for one report in 20 minutes. |
| [Retry](docs/Waterflow-pipelines.html#declined) | SWPS received an explicit negative decision. Check appeals and compare the next Erasmus+ round. | Show what can be reused. Verify eligibility, partners and dates first. |
| [Intent](docs/Waterflow-pipelines.html#planning) | Powiat Tarnowski sought a partner to prepare a joint application. | Verify the partner deadline and offer an application checklist. A grant-related vacancy alone goes to monitoring. |
| [Client alert](docs/Waterflow-pipelines.html#calls) | A new call matches a saved client's topics, applicant type and geography. | Review the official rules and offer a short eligibility check with the deadline and link. |

## Run a live scan

```sh
npm run gtm -- scan
npm run gtm -- list --changes intent
npm run gtm -- list SWPS
npm run gtm -- blockers
```

Open **Blokady kontaktu** on the graph or run `npm run gtm -- blockers` for counts and steps to resolve each hold. Use `--demo` for the demo snapshot. A signal can appear in several groups. An opt-out always takes precedence. The same breakdown is available from `pipeline_status` in Eve and MCP.

Run `npm run gtm -- list --changes` to see new or changed leads from the last successful scan. The first run establishes the baseline. Filter by organization or by `award`, `retry`, `intent`, `alert` or `monitor`.

Use `npm run gtm -- show KEY` with a returned key. Check the original evidence, dates, matched topics, directory suggestions, hold reasons and draft. A draft may appear on hold. Awards and application plans older than 90 days without a specific expiry move to monitoring.

**[First live scan, 19 December 2026](docs/Waterflow-first-run.md)** covered 386 PDF decisions, 1,311 signed projects, 23 call candidates, two explicit plans and two job postings. All 1,684 queue entries stayed on hold. The client-alert demo used a fictional SME.

- **Decisions and signatures.** The [decision reader](src/decisions.ts) covers three specific 2026 PDFs from NCBR FERS, NCBR SMART and Erasmus+ KA220-HED. It discovers replacement attachments for these rounds, tolerates small layout shifts and extra records, and checks numbering, minimum coverage, IDs and explicit decisions. Ambiguous links or incomplete tables stop publication. New rounds still require configuration. The [agreement register](https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-lista-umow-z-miejscami-realizacji/) supplies FENG.01.01 and FERS.01.05 signatures. Check the workbook date. The reader can fall back to the November 2026 edition.
- **Intent.** The [collector](src/intent.ts) checks two county sites and five careers pages. [Podcast collection](docs/podcasts.md) reads Radio Naukowe transcripts and PCSS episode descriptions. Local scans can also download recordings and generate timestamped Polish captions. Recruitment contacts stay out of outreach.
- **Calls.** The [call reader](src/calls.ts) checks the [national and regional workbooks](https://funduszeeuropejskie.gov.pl/aktualne-nabory/) and one 2027 Erasmus+ form. Matches favor shared topics before the earliest deadline when finding a follow-on call. The matcher excludes the closing day in Warsaw to avoid sending after an unknown cutoff. Recheck the exact hour and rules before outreach.

**Daily operation.** Run `npm run gtm -- watch` in a supervised process for an immediate scan and another 24 hours after each run. Stop with Ctrl+C. Alternatively configure the Eve schedule for weekdays at 08:00 Warsaw time. Choose one scheduler. Delivery is disabled by default. A separate [scheduled delivery](docs/delivery-history.md) requires an exact dated operator approval.

**Local files.** Use `WATERFLOW_DIR` to change the default private directory `.waterflow/`. Check warnings and the scan's `failed` list. A failed collector writes `partial.json` and leaves `current.json` unchanged. An interrupted or failed live scan blocks sends until another full scan succeeds. Verify the snapshot date and missing sources before relying on a result. Local files contain contact and evidence data. Keep them out of source control.

## Scheduled pilot

The [production panel](https://waterflow-gtm.vercel.app/dashboard) and agent read the same saved scan. Open **Skan** for current progress and scan warnings. **Narzędzia** lists provider details and remaining allowances. **[Zynt](docs/zynt.md)** shows grant mentions from the account feed and five organizations. Check the original publication before qualifying the lead. **Loopster** shows potential hiring signals. **BetterContact** shows organizations with candidate addresses. **Podcasty** distinguishes publisher transcripts, episode notes and timestamped automatic captions.

The [pilot decision](docs/wiki/agent-and-tools.md) covers 25 job records, 5 work-email lookups and 60 audio minutes across all scheduled runs. Only the scheduled handler starts new paid requests. Agent refreshes use saved results, unmetered job counts and pending lookup status checks. Standalone manual lookups are independent of this scheduler and require separate confirmation. The pilot has no delivery step.

## Single-user SDR dashboard

Start with the ideal customer profile (ICP) above the [graph](https://waterflow-gtm.vercel.app/dashboard) or open the [five-step guide](https://waterflow-gtm.vercel.app/dashboard/instrukcja). Look for Polish grant advisers serving multiple clients and R&D SMEs managing three or more concurrent grants or one complex consortium. Verify how much work the team handles and who collects the documents.

- **Prioritize.** Sort **Sygnały** or **Leady i brief** by highest score. Open the brief to see what contributed to the [0–100 score](src/dashboard/scoring.ts). Always check contact permission separately.
- **Review.** [Szkice maili](https://waterflow-gtm.vercel.app/dashboard/szkice) shows read-only drafts and suggested wording. Enter your name or identifier and reason for each decision. Expand **Historia decyzji** to see prior decisions and draft versions. The [review history](docs/review-audit.md) uses self-reported names and requires [migration 009](src/storage/009_review_audit.sql) in the cloud. Accepting a signal never sends mail.
- **Follow up.** In the brief, choose **Zaplanuj follow-up**. Set a date and add an optional note of up to 240 characters. [Przypomnienia](https://waterflow-gtm.vercel.app/dashboard/przypomnienia) groups tasks by **Zaległe**, **Na dziś** and **Zaplanowane**. Edit a task there or mark it complete to remove it from the active list. No reminder triggers email. Notes stay out of exported HTML and copied briefs.

- **Configure ICP.** On **Graf**, open **Edytuj ICP**. Write a description, choose target segments and the minimum number of signed agreements, then divide 100 points among event strength, fit, scale, timing and contact. **Zapisz i przelicz** reranks the saved scan without a new collection. The description guides the reader. Only structured criteria affect scores. To return to the original profile, choose **Przywróć domyślne** and save.
- **Track sales.** Accept a signal, select **Etap sprzedaży** in the brief, then choose **Zapisz etap**. Mark a lost opportunity with its reason. Changes apply across the organization and appear in CRM history. A stage update never sends mail.
- **Measure results.** In **Analityka** (`/dashboard/analityka`), expand a stage or score band to inspect organizations. The funnel counts each organization once, including sales history outside the current scan. Conversion counts transitions recorded in order. Skipped stages are left blank in the history. The latest status determines wins and losses. The first manual stage freezes attribution for the tables. The current score chart always uses each organization's highest score from the latest scan.

Apply [migration 007](src/storage/007_sales.sql) and [migration 008](src/storage/008_icp.sql) for hosted sales history and ICP settings. See [storage permissions](src/storage/README.md). Local reports use separate private files. Standalone HTML keeps the default ICP and excludes saved sales history.

Active pages check for new data every 30 seconds in production, 10 seconds on loopback and 5 seconds during a scan or while its progress panel is open.

For cloud storage, apply [migration 006](src/storage/006_followups.sql) and grant the runtime role `SELECT`, `INSERT`, `UPDATE` and `DELETE` on `public.waterflow_followup`. The hosted dashboard requires a signed-in session for both `GET` and `POST /dashboard/followups`. The loopback server supports reminders without a login. The standalone HTML export has no reminder service.

## Local dashboard and pilot

After a live scan, run `npm run dashboard` and open [the local dashboard](http://127.0.0.1:3030/dashboard). Use `npm run gtm -- dashboard` for a standalone HTML file. The [source inventory](docs/Waterflow-zrodla.md) explains what each feed covers. Run `node src/source-report.ts` to see current counts. The panel includes evidence, organization names and public directory contacts. Private client contact details stay out of the HTML. The standalone export omits email drafts. The local server checks for updated files automatically. The [password-protected dashboard](https://waterflow-gtm.vercel.app/dashboard) reads the same cloud snapshot as the agent. The local CLI has its own queue. On a trusted machine configured with the production workspace and storage credentials, `npm run dashboard:cloud` mirrors the cloud panel on loopback. Local viewers do not prompt for a password. A failed scan keeps the previous queue with a warning.

For an offline demonstration run `npm run gtm -- demo` followed by `npm run gtm -- dashboard --demo`. The demo has its own output file.

Use the [Civitas pilot](fixtures/civitas.json) in a separate workspace to test university alerts. In the agent, set `WATERFLOW_CLIENTS_JSON` to the file’s clients array. The topics and region are working assumptions. Pilot profiles always block delivery even when other contact fields are filled.

```sh
WATERFLOW_DIR=.waterflow/pilot WATERFLOW_INPUT=fixtures/civitas.json npm run gtm -- scan
WATERFLOW_DIR=.waterflow/pilot WATERFLOW_INPUT=fixtures/civitas.json npm run gtm -- dashboard
```

## Bring your own client list

Set `WATERFLOW_INPUT` to a private JSON file or use `.waterflow/input.json`. Start with [the client example](fixtures/client.example.json). Use a stable ID for each client and a ten-digit NIP string when available. `alerts: true` requests matching. Email permission has its own fields. No saved clients means no client alerts.

```json
{
  "clients": [{
    "id": "sample-sme",
    "org": "Example SME",
    "topics": ["eurogrants", "rd"],
    "audience": ["sme"],
    "region": "łódzkie",
    "alerts": true,
    "permission": "unknown"
  }]
}
```

Use exact tags from the [call reader](src/calls.ts). Add optional `signals`, `calls`, `transcripts` or `jobs` arrays using the [input schema](src/sources.ts). The [CSV import guide](src/imports/README.md) covers sponsor exports. Test a file offline with an isolated state directory. This keeps imported rows separate from a real queue.

```sh
WATERFLOW_DIR=.waterflow/sandbox WATERFLOW_INPUT=fixtures/demo.json npm run gtm -- import
WATERFLOW_DIR=.waterflow/sandbox npm run gtm -- list
```

Import uses today's date. A live scan combines the configured input with the public sources. Avoid importing historical calls into a production scan.

## Verify the contact and review the draft

1. Confirm the role on a staff or project page. Check the exact person and employer. Run the [public directory check](src/directory/README.md) with `node src/directory/cli.ts` to recheck [the research CSV](docs/waterflow-contacts.csv). Verify responsibility for the specific project separately. Record `contact`, `role`, `roleSource`, `roleVerified` and the verified work `email` on the client.
2. For a missing email, an authorized operator can run `npm run gtm -- enrich CLIENT_ID --confirm-lookup`. This shares a verified two-part name and organization with BetterContact and can spend credits. Save the returned request ID. Use `npm run gtm -- enrich CLIENT_ID --status REQUEST_ID` until the request finishes. Repeating the submission can spend credits twice. Check the [request history](https://app.bettercontact.rocks/) if the receipt is missing. Verify the returned candidate before updating the profile.
3. Record `permission` as `unknown`, `granted` or `opted-out`. For granted email permission, record the supporting `consentRef` and the exact authorized `purposes`, chosen from `award`, `retry`, `intent` and `alert`. Record opt-outs immediately. Run a fresh scan after any change.
4. Only a reviewer with explicit authorization to send should use `npm run gtm -- send KEY --approve REVISION`. **This delivers a real email.** Review the recipient, source, eligibility and exact message from `show`. The CLI requires a same-day live scan, unchanged settings, matching revision and `review` status. Eve has no send tool. The CLI and Eve maintain separate snapshots. To deliver a message discussed in chat, run a live CLI scan with the same client data and review the CLI revision.

Use `npm run resend -- status` for a read-only check. A sending-only key returns `restricted` on the domain listing. The dedicated simulator command `npm run resend -- test --confirm-test` sends one synthetic message to [Resend’s test address](https://resend.com/docs/dashboard/emails/send-test-emails). It never loads a lead. Both commands read `.waterflow/resend.env`. The approved send path also loads this file when no provider or delivery credentials are already set. The scheduled send path remains disabled unless an operator sets an exact dated approval.

Configure [shared delivery history](docs/delivery-history.md) before combining CLI and scheduled sends. Both need the same workspace, database and stable client IDs. Reconcile any earlier local receipts before enabling a cloud schedule. The agent and dashboard show prior attempts when loading leads.

Keep the delivery directory stable. A `reserved` receipt after a provider error requires checking the provider’s logs before any retry. An `accepted` receipt confirms provider handoff only. The Resend transport also sends the approved revision as an [idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). Use a monitored address for replies.

## Controlled delivery demo

Run `npm run demo:delivery` to inspect the INTERMAG agreement from today's complete live scan, the initial holds, test profile qualification, exact draft and revision. The pinned evidence must match and still be within the 90-day window. The contact and permission exist only for the simulator. The original lead stays on hold.

After reviewing the draft, `npm run demo:delivery -- --approve-test REVISION` submits it once to `delivered@resend.dev`. The command accepts no custom address, message or reply route. It uses Resend credentials and a separate local ledger in `.waterflow/delivery-demo/`. Run `npm run demo:delivery -- --receipt` to replay the saved approval and provider result without sending again. See the [recorded run](docs/test-results.md).

## Accounts and environment

Use [the environment checklist](.env.example) to configure only the needed variables through the runtime or a secret manager. Keep them out of client JSON, prompts and version control.

| Capability | Configuration |
|---|---|
| Local research | No provider keys. Optional `WATERFLOW_DIR` and `WATERFLOW_INPUT`. |
| [Vercel Eve chat](agent/README.md) | Separate npm package in `agent/`. Set `WATERFLOW_WORKSPACE` and a random `WATERFLOW_JWT_SECRET` of at least 32 bytes. Follow the [agent guide](agent/README.md) to issue an analyst or reviewer token. Use `AI_GATEWAY_API_KEY` locally or Vercel OIDC in deployment. Configure the OpenAI key in AI Gateway and disable provider-key fallback for strict BYOK. See the [budget and routing notes](docs/Waterflow-stack.md#openai-through-vercel-ai-gateway). |
| Eve service | `WATERFLOW_DEMO=1` selects fixture data for the agent service only. The CLI uses its own `demo` command. Live mode takes an optional `WATERFLOW_CLIENTS_JSON` array. The chat model still needs Gateway credentials. Enable `WATERFLOW_SCHEDULE_ENABLED=1` only after configuring cloud storage. |
| [Neon and private Vercel Blob](src/storage/README.md) | Apply the storage migration. Set `WATERFLOW_STORAGE=cloud`, `WATERFLOW_WORKSPACE`, `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`. Use `WATERFLOW_STORAGE=local` only outside Vercel. |
| Local API checks | `npm run providers` checks Zynt health, Resend access when configured, BetterContact balance and Loopster table access. Set `ZYNT_API_KEY`, `BETTERCONTACT_API_KEY` and `LOOPSTER_API_KEY` in the environment or the respective private files `.waterflow/{zynt,bettercontact,loopster}.env`. These checks never submit leads. |
| Optional BetterContact | `BETTERCONTACT_API_KEY` for explicitly requested lookups. The scheduled pilot uses the same key for automatic lookups. Manual CSV imports remain available. |
| CLI delivery with [Resend](https://resend.com/docs/api-reference/emails/send-email) | Set `WATERFLOW_MAIL_PROVIDER=resend`, `RESEND_API_KEY` and `RESEND_FROM` (email address on a verified domain). Optional `RESEND_REPLY_TO`. Keep credentials out of the chat agent. |
| Alternative SMTP delivery | `WATERFLOW_MAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_PORT` (465 by default or 587). |

## Checks and references

For a complete record, install dependencies in both packages and the browsers below, then run `npm run test:report`. Each run preserves seven logs and a JSON summary under `test-reports/<UTC timestamp>/`. CI uploads these reports for 30 days, including failed suites. See [test results](docs/test-results.md) and [the restart and 24-hour check](docs/persistence.md).

```sh
npm run typecheck
npm test
npx playwright install chromium
npx @e2e-dev/web install chromium
npm run e2e
```

After configuring Eve, try “Scan the sources, show SWPS with the original decision and next call, and tell me what still needs checking.” Review the cited row and deadline, then request a draft in the same conversation.

Run the browser checks with Node 26. The [E2E.com suite](tests/waterflow.e2e.ts) runs against an isolated dashboard on desktop and phone viewports. It uses synthetic inputs and needs no credentials, model calls or production data. Run it alone with `npm run e2e:waterflow`. The Playwright suite covers the interactive guides, polling and additional dashboard cases. Follow the [agent guide](agent/README.md) for the separate build and authentication checks. Live cloud connections, charged lookups and delivery need separate configuration and authorization.

[Sales playbook](docs/Waterflow-GTM.md) · [Source map](docs/Waterflow-GTM.html) · [Sponsor tools](docs/Waterflow-tools.md) · [Original strategy](https://claude.ai/artifact/5PbFiLfo84V2t4Q9KM3xpg#f3e88e5f-edc3) · [Decision log](docs/wiki/index.md)
