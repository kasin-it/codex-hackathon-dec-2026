# Public directory check

Run `node src/directory/cli.ts` from the repository root. Read the JSON report on stdout. Run `node --test tests/directory.test.ts` for offline tests.

The command checks the saved [contact list](../../docs/waterflow-contacts.csv) against eight registered public pages. Each record includes its source, contact label and status. Blank fields stay blank. The command never writes to the CRM, changes consent, sends a message or calls a paid provider.

- **verified** means every populated work contact field is present in the same named directory entry or company office block. This does not establish a role, grant responsibility, deliverability or marketing permission.
- **mismatch** means the expected identity is missing from the directory entries or the same entry lists a different contact detail. Hold and review the source manually.
- **unavailable** means the page, entry layout or required field could not be checked, or a name was ambiguous. Keep the field unverified.

The checker accepts only exact registered HTTPS URLs. It rejects redirects. On macOS, if Node cannot build a certificate chain, it retries with the system curl and its normal certificate verification. A new source needs a reviewed entry selector in [check.ts](check.ts) and an offline test.
