---
name: dotnet-webapi
description: Use for ASP.NET Core controller endpoints, HTTP semantics, DTOs and API error handling.
---

Run `npm run agents:setup` if needed. Read root `AGENTS.md`, then
`.agent-tools-cache/dotnet-skills/dotnet-webapi/SKILL.md`.

Preserve controllers → services → repositories, `IRevisionService` commands,
DTOs, serialization and public API contracts. Follow project conventions and
user scope over upstream defaults. Use existing build/validation; do not infer
permission for architecture/DTO conversions, packages, upgrades, generated
files/tests, plugins, agents, LSP servers, hooks or model defaults.

Retain the .NET Foundation and Contributors' MIT license beside the selected
`dotnet/skills` source; use `scripts/agent-tools.sources.json` for pins and hashes.
