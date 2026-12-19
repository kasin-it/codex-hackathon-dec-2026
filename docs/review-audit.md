# Dashboard review history

Choose **Archiwizuj** in the signal table or **Archiwizuj sygnał** at the top of a brief, including one already accepted. The signal leaves the active queue, accepted leads and draft list. Use **Sygnały → Archiwum → Przywróć** to return it to the review queue. Previous rejections appear in the same archive. The API still stores `rejected` for this revision. A new revision needs a fresh review. Existing reminders and sales history are preserved.

When accepting, archiving or returning a signal for review, enter a reviewer name or identifier and a reason. Expand **Historia decyzji** in the decision dialog to see previous decisions across revisions, newest first. Cancel or press Escape to leave the decision unchanged. Reviewing a lead never sends a message or authorizes delivery.

**Reviewer names are self-reported.** The hosted dashboard authenticates access with a shared password. The loopback server checks the host. Neither verifies individual identity. Anyone with dashboard access can read the reasons, so keep secrets and personal contact data out of them.

## Recorded fields

Each successful decision appends a signal key, revision, decision, UTC timestamp, actor, reason and optional draft fingerprint. Hosted timestamps come from the server or database. The fingerprint uses the first 20 hex characters of SHA-256 over the UTF-8 JSON array `[subject,text]` of the displayed draft, falling back to the queue draft when previews are omitted. The journal stores no message body or recipient. A fingerprint identifies a version but cannot reconstruct it.

The dashboard posts `key`, `revision`, `decision`, `actor` (1–80 characters), `reason` (1–320) and `draftVersion` (fingerprint or null) to `/dashboard/reviews`. The server derives the version from the snapshot and rejects a supplied mismatch with HTTP 409. API clients can omit the fingerprint to record the current version. A successful response contains the existing `review` summary and the new `event`. The default GET still returns one latest summary per signal. GET with the `X-Review-History` header set to a signal key returns that signal's `events` in append order.

## Migration

Only the last decision per signal survives from the previous store. Imported rows retain their original timestamps and have null actor, reason and draft version. Earlier overwritten decisions cannot be recovered.

- **Local server** — Stop old writers and regenerate old HTML reports to include draft fingerprints. On the first successful review the single-process server atomically initializes a private `reviews.audit.jsonl` from `reviews.json` plus the new event. Local Eve uses `snapshots/<workspace>.reviews.audit.jsonl`. Later writes append one line each. The old file remains untouched and is ignored once the journal exists. Back up the journal. Invalid or incomplete lines cause reads and writes to fail closed.
- **Cloud** — With old writers stopped, apply [009_review_audit.sql](../src/storage/009_review_audit.sql) after [005_reviews.sql](../src/storage/005_reviews.sql). The migration can be rerun. Keep the existing review table permissions. Grant the runtime role SELECT on `public.waterflow_review_event` and INSERT on its `workspace, signal_key, revision, decision, recorded_at, actor, reason, draft_version` columns only. The current review and the new event are written in one statement. A trigger blocks updates, deletes and truncation.
- **Standalone HTML** — The browser appends to the existing localStorage array for the file and uses the browser clock. This history stays in the browser profile and can be edited or cleared. It never syncs to a server.

The journal protects normal application history. File owners and database administrators can still alter storage. Run `node --test tests/reviews.test.ts tests/sales.test.ts` for isolated review and sales checks.
