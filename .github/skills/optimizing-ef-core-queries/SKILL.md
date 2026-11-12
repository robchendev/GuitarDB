---
name: optimizing-ef-core-queries
description: Use for evidence-based EF Core query correctness and performance review.
---

Run `npm run agents:setup` if needed. Read root `AGENTS.md`, then
`.agent-tools-cache/dotnet-skills/optimizing-ef-core-queries/SKILL.md`.

Preserve GuitarDB's repositories, revision lifecycle, serializable transactions,
xmin concurrency and approval side effects; never bypass `IRevisionService`.
Distinguish source evidence from measurements. Use sanitized logs/plans; obtain
approval before shared-database access, migrations or sensitive logging.
Follow `efcore-migration-review` for authorized migrations. Do not infer permission
for tests, scaffolding, packages, agents, LSP servers, hooks or architecture changes.

Retain the .NET Foundation and Contributors' MIT license beside the selected
`dotnet/skills` source; use `scripts/agent-tools.sources.json` for pins and hashes.
