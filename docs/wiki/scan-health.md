# Production scan audit · 19 December 2026

Read-only check at 16:34 CET against production commit `5e6df6c`. The [watchlist](../../agent/agent/schedules/watchlist.ts) was active in Vercel Schedules for 08:00 Europe/Warsaw on weekdays. All four executions succeeded, each invoked manually on Saturday at 14:31, 14:39, 15:09 and 15:23. Four private snapshot uploads matched those runs. **The first automatic run is due Monday 21 December at 08:00.** Confirm a non-manual execution and a matching new snapshot before declaring unattended collection verified.

The last scan ran from 15:23:40 to 15:24:07 CET. Neon and the integrity-checked Blob snapshot agreed on the start time. The scan yielded **1,722 signals, 1,706 queue rows and 1,078 organizations**. Of 281 organizations outside monitoring, 144 had at least one matched directory contact. A directory contact can be a general office. All queue rows were on hold. Automatic outbound was disabled.

| Source | Last saved result | Coverage |
|---|---|---|
| Grant decisions | 386 applications across NCBR FERS (131), SMART (64) and Erasmus+ (191) | 100 selected, 170 rejected, 116 reserve. The three PDFs cover specific rounds. |
| Signed projects | 396 FERS and 915 SMART | Register dated 30 November. 1,201 of 1,311 signatures were older than 90 days. |
| Calls | 7 national, 15 regional, 1 Erasmus+ | 22 of 23 passed the date filter. Eligibility requires review. |
| Intent | Tarnów 1, Dąbrowa 1, BLDG 2 | Two partner calls and two hiring signals. |
| Job boards | Łukasiewicz 2, Grantera 2, 4system 3, mdotacje 1 | Only one of eight records had a publication date. |
| Loopster | 7 retained offers | Zero new offers reported available. 15 of 25 pilot retrievals remain. |
| Podcasts | Radio Naukowe 1, PCSS Talks 3 | March–June 2026. Three completed transcripts were reused, with zero new audio chunks and no pending recordings. 59 of 60 pilot minutes remain. |
| Zynt | 2 matches from 4 feed signals and 497 timeline records | Pagination reached its cap. Coverage is partial. |
| Public contacts | RAD-on 202, Civitas 2, INTERMAG 1, PCSS 1 | No Innology record in this snapshot. Only the University of Białystok directory reported a failed check. The runtime logs were outside retention, so the cause is unconfirmed. |
| BetterContact | 2 candidate addresses from 3 eligible records | None pending. 2 of 5 pilot lookups remain. Addresses require verification. |

Evidence came from `vercel schedules list`, `vercel schedules executions list eve.watchlist --since 7d`, Neon activity and pilot reservations, private snapshot metadata, [feed counters](../../src/dashboard/vendors.ts) and the authenticated dashboard configuration. The dashboard indicated no static Gateway credential. This check did not exercise runtime OIDC, model inference, mail or any paid provider.

## Production pilot after deployment

The fifth manual invocation started at 16:38:43 CET on 19 December and succeeded. The protected dashboard and MCP returned the same preview for a signed project. Of 1,078 organizations, 206 had at least one matched contact. The 214 directory records included nine named people and four published individual email addresses. The two BetterContact candidates remain unverified. The Vercel log recorded HTTP 503 for the University of Białystok directory despite a successful local read.

Five Luna requests produced five internal draft previews. Four organizations had matching public research sources. The briefs linked to 15 news articles and one Zynt signal. No new pilot units were consumed for Loopster, BetterContact or audio. The run did not send mail. The first unattended execution remains unverified.
