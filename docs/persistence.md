# Local durability check

From the repository root, start a probe on the disk you want to test.

```sh
node scripts/persistence.ts start
```

A child process writes a synthetic scan, review, follow-up, sales event and customer profile using Waterflow’s local storage and dashboard handlers. Once the writer exits, the parent reloads all five records and compares them with the write results. On success it saves the UTC start time, writer PID, restart result and SHA-256 digest in `.waterflow/persistence-probe/start.json`. The JSON output includes `eligibleAt`, the earliest UTC time for the 24-hour check.

Keep the directory intact. No process needs to stay running. Use the same disk and directory to check at or after `eligibleAt`.

```sh
node scripts/persistence.ts check
```

| Exit code | JSON status | Meaning |
| --- | --- | --- |
| 0 | `passed` | All records match after at least 86,400,000 ms. |
| 2 | `pending` | All records match so far. Check again at `eligibleAt`. |
| 1 | `failed` | The probe could not verify the records or baseline. Inspect `error`. |

Checks are read-only. Save the output of both commands as evidence. To repeat, pass the same fresh directory as the final argument to both commands. Start refuses a nonempty directory so it cannot reset a pending run.

This measures local persistence across processes using the host clock. It requires a reliable clock and makes no cloud calls or external sends. Run `node --test tests/persistence.test.ts` for the restart, corruption and timing tests. The tests simulate the clock boundary. Only a separate check after a real day establishes 24-hour retention.
