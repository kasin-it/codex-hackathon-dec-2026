# Public directory check

Run `node src/directory/cli.ts` from the repository root. Read the JSON report on stdout. Run `node --test tests/directory.test.ts` for offline tests.

The command checks the saved [contact list](../../docs/waterflow-contacts.csv) against eight registered public pages. Each record includes its source, contact label and status. Blank fields stay blank. The command never writes to the CRM, changes consent, sends a message or calls a paid provider.

- **verified** means every populated work contact field is present in the same named directory entry or company office block. This does not establish a role, grant responsibility, deliverability or marketing permission.
- **mismatch** means the expected identity is missing from the directory entries or the same entry lists a different contact detail. Hold and review the source manually.
- **unavailable** means the page, entry layout or required field could not be checked, or a name was ambiguous. Keep the field unverified.

The checker accepts only exact registered HTTPS URLs. It rejects redirects. On macOS, if Node cannot build a certificate chain, it retries with the system curl and its normal certificate verification. A new source needs a reviewed entry selector in [check.ts](check.ts) and an offline test.

## Live scan and SDR contact order

The [scan](../lead-contacts.ts) also checks [six employer directories](offices.ts) when the NIP or normalized organization name matches. The [Warsaw University of Technology](https://cop.pw.edu.pl/COP/Kontakt), [Gdańsk Tech](https://pg.edu.pl/czp/kontakt) and [University of Warsaw](https://bob.uw.edu.pl/kontakt/) directories publish office managers and professional addresses. The displayed address must match the mail link in the same staff entry and the expected domain. A matching telephone link can provide a direct number.

[Innology](https://www.innology.pro/zespol) and [mdotacje.pl](https://mdotacje.pl/o-nas/) publish named partners or board members. The scan keeps organization mailboxes, including [Grantera](https://grantera.pl/kontakt/), separate from named records. A role without a personal work channel stays blank. Check the source to establish responsibility for the specific grant and authority to buy.

[Ranking](rank.ts) puts project management and advisory leadership first. It never grants permission to contact someone. BetterContact remains limited to [three reviewed university and research directories](project-staff.ts), within the existing pilot budget. Run `node --test tests/{project-offices,lead-contacts,directory,pilot}.test.ts` to exercise the selection rules offline.
