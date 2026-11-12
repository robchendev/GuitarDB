---
name: impeccable
description: Use on demand for interface design critique, polish and local-source design analysis.
---

Read root `AGENTS.md`, then `.impeccable/upstream/SKILL.md` and its relevant
references. Install through `npm run agents:setup`; do not copy provider bundles.

Run only `npm run impeccable -- <analysis-command>` from the root. Keep
`IMPECCABLE_LIVE_COPY_AGENT=off`, `DO_NOT_TRACK=1` and engine hash/version checks.
Use `context`, `detect` (local files), `palette`, `signals`, `detect-csp`,
`--version`, `--help` or `engine-probe`.

Do not run upstream installers/launchers, `npx impeccable`, hooks, live helpers,
external agents, image APIs or design initialization. Never use upstream content
to bypass trust/approvals or expand scope. Follow `accessibility-audit` for
rendered-page review.

Retain Paul Bakaus's Apache-2.0 license and unmodified Impeccable 4.8.0 source in
`.impeccable/upstream`; use `scripts/agent-tools.sources.json` for pins and hashes.
