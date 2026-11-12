---
name: optimizing-ef-core-queries
description: Use for evidence-based EF Core query correctness and performance review.
---

Read root `AGENTS.md` first, then the single reviewed official skill at
`.agent-tools-cache/dotnet-skills/optimizing-ef-core-queries/SKILL.md`
(`npm run agents:setup` installs it).

Preserve GuitarDB's repositories, revision lifecycle, serializable transactions,
xmin concurrency and approval side effects. Generic bulk-write advice does not
permit bypassing `IRevisionService`. Distinguish source evidence from measured
performance. Use supplied sanitized logs/plans first; do not query or mutate a
shared database, generate/apply migrations or turn on sensitive logging without
the user's approval. Follow the existing `efcore-migration-review` procedure
when a separately authorized task needs a migration. Do not add tests,
scaffolding, packages, agents, LSP servers, hooks or architecture upgrades.

Source: .NET Foundation and Contributors, `dotnet/skills` official `dotnet-data`
plugin, MIT. Exact commit, file SHA-256 and license are recorded in
`scripts/agent-tools.sources.json` and the downloaded source directory.
