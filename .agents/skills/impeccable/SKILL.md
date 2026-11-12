---
name: impeccable
description: Use on demand for interface design critique, polish and local-source design analysis.
---

Read root `AGENTS.md`, then `.github/skills/impeccable/SKILL.md`.
The single reviewed source is `.impeccable/upstream/SKILL.md`, not a provider copy.
Only `npm run impeccable -- <analysis-command>` may launch its engine:
the wrapper forces `IMPECCABLE_LIVE_COPY_AGENT=off` and `DO_NOT_TRACK=1`.
Never run upstream installers, launchers, hooks, live helpers or external agents.
