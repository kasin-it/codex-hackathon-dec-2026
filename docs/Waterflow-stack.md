# Waterflow agent stack

The [Vercel Eve agent](../agent/agent/agent.ts) and [local CLI](../src/cli.ts) share a [TypeScript matching engine](../src/pipeline.ts). Use chat for research and draft review. Only the CLI has a delivery command. The two interfaces keep separate snapshots and approvals.

[Four interactive pipelines](Waterflow-pipelines.html) · [Operator guide](../README.md) · [CSV imports](../src/imports/README.md) · [Sponsor tools](Waterflow-tools.md)

## Try the service without credentials

From the repository root with Node.js 26 and dependencies installed via `npm ci`, run

```sh
WATERFLOW_DEMO=1 node src/service/demo.ts
```

This [offline replay](../src/service/demo.ts) exercises scan, list, inspection and draft preview directly against the [19 December 2026 fixture](../fixtures/demo.json). Expect four Polish draft previews on hold, one each for an award, an unsuccessful application, application intent and a fictional client alert. It bypasses the model and HTTP channel, writes no live snapshot and sends nothing. Chat still needs authentication and Gateway access even when using fixture data.

## Use the agent

> Refresh the sources. Show SWPS, the original decision, the next call and what we still need to verify.

The [Eve HTTP channel](https://eve.dev/docs/channels/eve) serves one workspace per deployment. [Authentication](../agent/lib/auth.ts) checks the bearer token’s issuer, audience, subject, expiry, workspace and role. Analysts and reviewers can research. Only reviewers can preview drafts. Use the [agent setup guide](../agent/README.md) and [token helper](../agent/scripts/token.ts).

| [Eve tool](../agent/agent/tools) | What the service returns |
|---|---|
| `scan_grants()` | Refresh public records on request. A failed collector returns `partial: true`, `saved: false`, counts and failed sources. The previous good snapshot remains available. |
| `list_leads({ query })` | Search by organization, project, ID or lane. Follow `nextQuery` for the next eight results. |
| `inspect_lead({ key })` | Read the original evidence, matched topics, deadlines, hold reasons, proposed action and revision. |
| `review_draft({ key, revision })` | After [explicit approval](https://eve.dev/docs/human-in-the-loop), preview the matching Polish draft. Stale snapshots, changed revisions or unavailable drafts require a new check. Approval leaves all holds intact. |

The [service](../src/service.ts) recalculates matches using the current `WATERFLOW_CLIENTS_JSON` on each live request. Without client profiles there are no client alerts. The agent cannot update contacts, grant permission, book meetings or send email.

## Storage and scheduling

- **Agent.** [Cloud storage](../src/storage/README.md) stores the evidence snapshot in private Vercel Blob. Neon Postgres tracks the latest object and digest for the workspace. Configure `WATERFLOW_STORAGE=cloud` on Vercel. Local development can use `WATERFLOW_STORAGE=local` with `WATERFLOW_DIR` and `WATERFLOW_WORKSPACE`.
- **CLI.** `npm run gtm -- scan` reads public feeds and local input. A complete run updates `.waterflow/current.json`. A failed collector writes `partial.json` separately. A failed or interrupted live run blocks delivery until a new full scan succeeds. Check feed warnings for skipped records.
- **Choose one scheduler.** Enable the [Eve schedule](../agent/agent/schedules/watchlist.ts) with `WATERFLOW_SCHEDULE_ENABLED=1` for live cloud scans at 08:00 Warsaw time on weekdays. Alternatively, `npm run gtm -- watch` runs immediately and waits 24 hours after each scan. Neither sends email.

## Email boundary

An authorized operator must inspect the CLI’s own record with `npm run gtm -- show KEY`. [Delivery](../src/delivery.ts) requires explicit approval of that revision, a complete same-day live scan, unchanged settings, verified contact and role, documented permission for that purpose and no remaining holds. A chat preview cannot authorize SMTP. Keep SMTP credentials out of Eve.

The CLI reserves a receipt before SMTP handoff. If the result is uncertain, reconcile against provider logs before any retry. An accepted receipt confirms handoff only. See the [operator guide](../README.md#verify-the-contact-and-review-the-draft) for the real send command.

## OpenAI through Vercel AI Gateway

- [Eve’s model configuration](https://eve.dev/docs/agent-config) selects [`openai/gpt-5.4-mini`](https://vercel.com/ai-gateway/models/openai/gpt-5.4-mini). The configured [provider restriction](https://vercel.com/docs/ai-gateway/models-and-providers/provider-options) limits routing to OpenAI. Vercel credentials can still be used by default.
- Put the OpenAI project key in team **AI Gateway → Bring Your Own Key** and confirm **In Use**. Enable **Settings → Restrictions → No Fallback to Vercel Keys** for strict BYOK. This setting affects the team.
- [Gateway authentication](https://vercel.com/docs/ai-gateway/authentication-and-byok) uses Vercel OIDC on deployments or server-only `AI_GATEWAY_API_KEY` locally. Keep user tokens and provider keys separate.
- [Strict BYOK](https://vercel.com/docs/ai-gateway/authentication-and-byok/byok) requires purchased Gateway credits and a positive balance. Budget **$0.20 per 1,000 requests plus OpenAI usage**. The offline replay incurs no inference charges.

## Verification

Run `npm test` for the pipeline, service, storage and delivery checks. `npm run e2e` exercises the interactive guides with Playwright. In the separate `agent/` package, build before running [HTTP authentication tests](../agent/test/http.test.ts). Passing local checks does not verify paid inference, cloud credentials or live email delivery.
