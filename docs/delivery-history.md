# Shared delivery history

Use one ledger for every sender in a workspace. Keep client IDs, call IDs and signal identities stable across the CLI and agent. A reservation covers one client and call, or one client and lead key when there is no call. A new scan, changed draft, extended deadline or different mail provider does not release it. Approval still binds the exact revision.

## Configure the ledger

- **Cloud** — Export `WATERFLOW_STORAGE=cloud`, `WATERFLOW_WORKSPACE` and `DATABASE_URL` to the CLI process and use the same workspace and database as the scheduled agent. The existing [delivery](../src/storage/003_delivery.sql) and [inquiry](../src/storage/004_inbound.sql) tables must be present. The runtime needs SELECT, INSERT and UPDATE on the former and SELECT on the latter. The CLI's `resend.env` loader reads mail credentials only.
- **Local** — Set `WATERFLOW_STORAGE=local` and use the same absolute `WATERFLOW_DIR` for the CLI and local agent. Give each workspace a separate directory. Legacy standalone CLI use without storage settings still defaults to `.waterflow`. Receipts stay in `delivery/<delivery-key>.json`. Scheduled delivery remains production cloud only.

The CLI keeps its scan and approvals local in both modes. In cloud mode it checks earlier local receipts, acquires the shared database reservation and creates a local receipt before handing off to SMTP or Resend. The scheduler uses the same atomic database insert, including the inbound opt-out check. A database error stops the operation. Neither chat approval nor a history lookup authorizes a send.

**Before switching stores**, pause sends and reconcile earlier reservations and acceptances with the destination ledger. The scheduler cannot see historical CLI files on another machine. There is no automatic backfill. Do not mix local-only senders with a cloud schedule or change workspaces to retry a message.

## Inspect an attempt

Use `npm run gtm -- list` to find attempted leads and `npm run gtm -- show KEY` to inspect the state. Both read the configured ledger. In cloud mode use these commands for scheduled attempts even if a static local HTML export predates the send.

- `reserved` blocks a second attempt, including after a timeout, interrupted process or failed confirmation write. Check the provider logs and reconcile manually before considering any retry.
- `accepted` records provider handoff. Inbox delivery is unconfirmed.

The isolated E2E simulator uses only its supplied directory even when cloud credentials are present. To exercise duplicate protection without network access, run `node --test tests/delivery-history.test.ts tests/outbound.test.ts tests/scheduled-delivery.test.ts`.
