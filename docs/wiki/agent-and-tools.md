# Agent and tools

On 19 December 2026 the owner requested an agent-first workflow usable without a dashboard. The [architecture proposal](../Waterflow-stack.md) chose TypeScript, Vercel Eve, AI Gateway with an OpenAI project key, Neon Postgres, private Blob and Playwright. The proposal kept the chat agent separate from delivery.

On 19 December 2026 the team chose a credential-free replay for the [four scenarios](../Waterflow-pipelines.html). The owner planned to provision external accounts separately. A fixture replay could demonstrate a match and draft without proving that paid providers or delivery worked.

On 19 December 2026 the [tool assessment](../Waterflow-tools.md) prioritized Zynt for early signals and BetterContact for missing email addresses, with Loopster for unresolved contacts. It deferred LinkedIn automation and kept the fictional Viktor challenge separate from real prospects.

## Hosting

On 19 December 2026 the owner authorized connecting [the hackathon repository](https://github.com/kasin-it/codex-hackathon-dec-2026) to [waterflow-gtm](https://vercel.com/kcpis-projects/waterflow-gtm) and deploying from `main`. Vercel builds `agent/` with access to the shared source and installs both lockfiles. OpenAI BYOK was verified with a synthetic Gateway request.

The hackathon environments share a free Frankfurt Neon database and a private Frankfurt Blob store. The agent uses distinct workspace names (`waterflow-dev`, `waterflow-prod`) and signing keys. These workspaces share storage credentials. Separate resources are needed for teams that do not trust each other. Preview deployments have no storage credentials.

On 19 December 2026 the owner requested recurring scans and a dashboard synchronized with the agent. The production watchlist runs weekdays at 08:00 Europe/Warsaw. The [read-only dashboard](https://waterflow-gtm.vercel.app/dashboard) displays the latest saved agent snapshot. Scheduled runs collect public directory contacts and published podcast evidence. Full audio archives and automatic subtitles stay local. Paid contact lookups and email delivery remain separate manual actions.

[Decision log](index.md) · [Four grant paths](grant-paths.md) · [Contact and delivery](outreach.md)
