# Agent snapshot storage

One deployment serves one trusted workspace. The agent supplies the complete JSON batch with a UTC `created` timestamp from the start of the scan, for example `new Date().toISOString()`. Configure workspace identity on the server. Keep it independent of chat messages, tool arguments and model output. Use separate database and store credentials for deployments with different trust boundaries.

## Cloud setup

1. Set `WATERFLOW_STORAGE=cloud` and `WATERFLOW_WORKSPACE=waterflow-prod`. Workspace names start with a lowercase ASCII letter or digit and permit lowercase letters, digits, underscores and hyphens up to 64 characters.
2. Connect [Neon Postgres](https://neon.com/docs/serverless/serverless-driver) and set server-only `DATABASE_URL`. Apply [001_snapshots.sql](001_snapshots.sql) once with a migration role. The runtime role needs schema usage plus select, insert and update on `public.waterflow_latest_snapshot`.
3. Connect a [private Vercel Blob store](https://vercel.com/docs/vercel-blob/private-storage) and set server-only `BLOB_READ_WRITE_TOKEN`. Use a separate workspace name and resources for preview deployments.

The writer uploads a unique private JSON object before moving the database pointer. A late older scan cannot replace a newer snapshot. Reads verify the object path and SHA-256 digest. A missing pointer returns `null`. If a referenced object goes missing, reads fail. Old and unreferenced uploads remain private until cleaned up. For retention, keep all current pointers and allow for in-flight uploads and readers before removing any older objects.

## Local development

Set `WATERFLOW_STORAGE=local`, `WATERFLOW_WORKSPACE=demo` and `WATERFLOW_DIR=.waterflow` for single-process local use. The adapter replaces `.waterflow/snapshots/demo.json` atomically. Vercel deployments refuse local mode. No cloud error triggers a file fallback.

Run `node --test tests/storage.test.ts` from the repository root. Tests use an isolated directory and in-memory provider doubles. They make no external requests.
