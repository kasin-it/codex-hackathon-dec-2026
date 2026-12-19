# Waterflow agent

Use [Eve’s HTTP channel](https://eve.dev/docs/channels/eve) from a terminal or a trusted chat adapter. Each deployment serves one team. The agent scans public records, lists candidates, inspects evidence and previews a Polish draft after approval. It has no mail, shell, file, arbitrary web or paid enrichment tool.

## Run locally

Use Node 26. The agent imports the repository’s [shared service](../src/service.ts) and its dependencies. Install both lockfiles from the project root.

```sh
npm ci
cd agent
npm ci
npm run typecheck
npm run build
npm test
```

Tests use isolated, ephemeral keys and the built loopback HTTP server. They require no paid credentials. If the build warns about the optional S3 reader or sandbox provider, this application uses neither.

For a local session, create a temporary signing key in a trusted terminal. Keep the signer separate from browser clients. Save the user token in a variable before starting the process.

```sh
export WATERFLOW_WORKSPACE=demo
export WATERFLOW_DEMO=1
export WATERFLOW_JWT_SECRET="$(openssl rand -hex 32)"
USER_TOKEN="$(node scripts/token.ts local-reviewer reviewer)"
npm start -- --host 127.0.0.1 --port 3030 --no-schedules &
AGENT_URL=http://127.0.0.1:3030
```

For an authentication check, wait for the local server to start, then open an empty session. This makes no model request.

```sh
curl -fsS "$AGENT_URL/eve/v1/session" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H 'Content-Type: application/json' -d '{}'
```

**Chat requests use billable inference even with demo data.** Configure Gateway before starting the process to use chat. Demo mode only switches the grant data to the [four examples](../fixtures/demo.json). Use the root CLI for an entirely offline demo.

```sh
curl -fsS "$AGENT_URL/eve/v1/session" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"message":"Find SWPS, show the next call and cite the decision.","operationId":"swps-review-01"}'
```

Reuse the operation ID only when retrying the same request. Set `SESSION_ID` to the returned `sessionId`. Read newline-delimited events with the same credential. Use `?follow=false` for a finite snapshot.

```sh
curl -fsSN -H "Authorization: Bearer $USER_TOKEN" \
  "$AGENT_URL/eve/v1/session/$SESSION_ID/stream"
```

Send follow-ups to `POST /eve/v1/session/$SESSION_ID` with the same headers and a JSON `message`. To preview a Polish draft, ask for a specific lead. The agent uses the lead key and revision. [Eve pauses for approval](https://eve.dev/docs/human-in-the-loop). Reply to the same endpoint using the interaction ID and option ID from that event, e.g. `{"answers":[{"interactionId":"req_A","optionId":"approve"}]}`. A changed revision requires a fresh inspection. Approval never authorizes delivery. Use the [separate CLI](../README.md) for a reviewed send.

## Configuration

- **Authentication.** Set a different random `WATERFLOW_JWT_SECRET` of at least 32 bytes per deployment and a `WATERFLOW_WORKSPACE` matching `^[a-z0-9][a-z0-9_-]{0,63}$`. On a trusted backend, issue HS256 JWTs with issuer `waterflow`, audience `waterflow-agent`, stable user ID in `sub`, expiry in `exp`, exact `workspace` and role `analyst` or `reviewer`. The token helper issues a 30-minute token for local development. Only reviewers can use the draft tool. The workspace, role and subject determine Eve session membership. Rotate the key to invalidate outstanding tokens. Missing configuration denies session access. The health endpoint is public.
- **Gateway.** Set server-only `AI_GATEWAY_API_KEY` locally. Use Vercel OIDC on Vercel. Add the OpenAI key in team [AI Gateway BYOK settings](https://vercel.com/docs/ai-gateway/authentication-and-byok/byok), ensure it is active, and enable **No Fallback to Vercel Keys** before model use. The provider allowlist in [agent.ts](agent/agent.ts) selects OpenAI and cannot enforce the team credential restriction. Strict BYOK requires purchased Gateway credits and a positive balance. Check charges before use.
- **Local live data.** Unset `WATERFLOW_DEMO`, set `WATERFLOW_STORAGE=local` and `WATERFLOW_DIR` to an isolated absolute directory. Set `WATERFLOW_CLIENTS_JSON` to a JSON array of client profiles for personalized matches. Ask for a scan before listing. This snapshot store is separate from the CLI delivery queue.
- **Cloud.** Include parent repository files when building with the project root set to `agent/`. Install both lockfiles. Set `WATERFLOW_STORAGE=cloud`, configure `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` for private storage and apply the [snapshot migration](../src/storage/001_snapshots.sql) and [activity and pilot migration](../src/storage/002_scan_operations.sql) per the [storage guide](../src/storage/README.md). Omit demo mode.
- **Dashboard.** `/dashboard` displays the current workspace snapshot and checks for changes every 30 seconds, or every five seconds during a scan or while viewing sources. Set `WATERFLOW_DASHBOARD_HASH` to a random 16-byte salt in hex, a dot and the hex of a 32-byte Node scrypt digest using the hex salt string. A login sets a secure HTTP-only cookie for 12 hours. Changing the salt invalidates existing sessions.
- **Schedule.** [The weekday schedule](agent/schedules/watchlist.ts) only collects data and saves snapshots. Activate with `WATERFLOW_SCHEDULE_ENABLED=1` after cloud setup. The cron runs at 08:00 Europe/Warsaw on weekdays. It can transcribe podcast audio through the configured Gateway. It never sends outreach. A partial scan fails the scheduled run so the operator can investigate. Leave it disabled until the cloud environment has been tested. [Eve schedule semantics](https://eve.dev/docs/schedules).


## Scheduled pilot

Set `WATERFLOW_PILOT_ENABLED=1` on production only. Provide `LOOPSTER_API_KEY`, `BETTERCONTACT_API_KEY` and `WATERFLOW_PODCAST_MINUTES_PER_DAY=10` in the same environment. See [job filtering](../docs/loopster.md) and [audio limits](../docs/podcasts.md). The [ledger](../src/pilot.ts) reserves units before making a request. Concurrent requests use a database lock per workspace and provider. A missing result after reservation requires manual reconciliation against provider history. Never delete reservations to retry a timeout. Disable new requests by turning off the pilot. Read-only actions can inspect the most recent saved scan.

## Zynt and Resend

Provide server-only `ZYNT_API_KEY` for the [account feed and institutional publications](../docs/zynt.md). Set server-only `RESEND_API_KEY` and `RESEND_FROM` to enable the read-only Resend access check. The agent's `pipeline_status` tool reads the latest scan and never sends. Only the [reviewed CLI](../README.md#verify-the-contact-and-review-the-draft) can submit an actual draft.
