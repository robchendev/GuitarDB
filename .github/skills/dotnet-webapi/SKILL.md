---
name: dotnet-webapi
description: Use for ASP.NET Core controller endpoints, HTTP semantics, DTOs and API error handling.
---

Read root `AGENTS.md` first, then the single reviewed official skill at
`.agent-tools-cache/dotnet-skills/dotnet-webapi/SKILL.md`
(`npm run agents:setup` installs it).

GuitarDB's existing conventions and the user's scope override generic upstream
defaults: preserve controllers → services → repositories, revision commands
through `IRevisionService`, existing DTO shapes, serialization and public API
contracts. Do not convert DTOs, switch architecture, add OpenAPI packages,
change runtime/package versions or generate `.http` files/tests simply because
the upstream checklist suggests them. Build and use existing validation only.
Do not install plugins, agents, LSP servers, hooks or model defaults.

Source: .NET Foundation and Contributors, `dotnet/skills` official
`dotnet-aspnetcore` plugin, MIT. Exact commit, file SHA-256 and license location
are recorded in `scripts/agent-tools.sources.json`; the MIT license is kept
beside the single downloaded source.
