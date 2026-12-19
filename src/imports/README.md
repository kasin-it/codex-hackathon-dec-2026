# Import grant signals and email candidates

Run these commands from the project root after `npm ci`. They read local CSV files and print JSON. No login, network call or credit spend is involved. The fixtures use fictional organizations.

## Signal intake

```sh
node src/imports/cli.ts signals zynt src/imports/fixtures/signals.csv
node src/imports/cli.ts signals loopster src/imports/fixtures/loopster.csv src/imports/fixtures/loopster.mapping.json
```

[Zynt documents API, MCP and CRM outputs](https://getzynt.com/pl/integracje). Save permitted records to a local CSV using the Waterflow fields below. [Loopster event tables](https://docs.loopster.ai/guides/features/signal-monitors) vary by monitor, and its [CSV export](https://docs.loopster.ai/guides/data-processing/exporting) uses the visible columns. The optional JSON mapping pairs **Waterflow field names with exact CSV headers**. Unmapped fields use their own names. Check the headers in your account before using [the example mapping](fixtures/loopster.mapping.json).

| Field | What to provide |
| --- | --- |
| `type` | Add a reviewed value of `job` or `transcript`. Ignore the vendor’s score. |
| `org`, `title`, `url` | Identified employer or speaker affiliation, original listing or recording title, original public HTTP(S) link without credentials. |
| `date`, optional `expires` | Publication date and optional closing date, YYYY-MM-DD. Omit unknown expiry. |
| `quote` | Original Polish job duty or verbatim spoken excerpt. Check the underlying record first. Map a Summary column only if it contains the exact excerpt. |
| `speaker`, `timestamp` | Required for transcripts. Use MM:SS or HH:MM:SS. |
| `topics` | Optional pipe-separated tags from the [calls adapter](../calls.ts), e.g. `rd\|innovation`. |

Use UTF-8 comma-delimited CSV with one header row. The importer validates format locally. It cannot verify an employer or a quote by visiting the link. The [existing classifiers](../intent.ts) keep relevant jobs as context and reserve intent for an attributed first-person plan to apply. Unrelated records are skipped. Conflicting records at the same source location stop the import. Only grant decision sources can establish an award or a rejection.

Try an isolated run without replacing a live client file or scan.

```sh
(
  set -eu
  umask 077
  export WATERFLOW_DIR="$(mktemp -d)"
  export WATERFLOW_INPUT="$WATERFLOW_DIR/input.json"
  node src/imports/cli.ts signals zynt src/imports/fixtures/signals.csv > "$WATERFLOW_INPUT"
  npm run gtm -- import
  npm run gtm -- list
)
```

The example dates may fall outside the active window. For a live run, merge the emitted `signals` array into a copy of your existing private input file, retaining `clients` and `calls`. Point `WATERFLOW_INPUT` at that file. Keep all private files outside version control.

## Email candidates

```sh
node src/imports/cli.ts contacts bettercontact src/imports/fixtures/contacts.csv
node src/imports/cli.ts contacts loopster src/imports/fixtures/contacts.csv
```

Provide `org,name,email,status,date` with the full name and verification date. Use the same optional mapping format, e.g. `{"status":"emailStatus"}` if that is the actual column name. [BetterContact](https://bettercontact.rocks/integrations/) documents a verified flag. [Loopster’s BetterContact integration](https://docs.loopster.ai/integrations/email-finders/bettercontact) exposes email quality. Waterflow accepts only `verified`, `true` or `deliverable` from the email verification field. It skips common generic and recruiting inboxes, catch-alls and misses. Conflicting identity matches stop the import.

The emitted `candidates` file cannot serve as pipeline settings. Check the employer domain, named person, current role and suppression list before copying any address into a private client record. Keep permission unknown unless you have independent evidence of opt-in for that channel and purpose.

Run `node --test tests/imports.test.ts` to exercise the importer and CLI offline.
