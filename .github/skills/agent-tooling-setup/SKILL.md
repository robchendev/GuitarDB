---
name: agent-tooling-setup
description: Use to install or verify the pinned project development-agent tooling.
---

Follow root `AGENTS.md`. From the repository root with Node.js 22.23.4 and
the .NET SDK pinned in `global.json` on PATH:

1. Run `npm run agents:setup`. It uses the npm lockfile, skips dependency lifecycle
   scripts, restores the local `dotnet-ef` 10.0.15 tool, verifies the pinned Impeccable archive/native engine and selected
   official .NET skill files, and installs one local source per upstream.
   The exact engine release asset is SHA-256 checked before it is written to
   `.agent-tools-cache/impeccable-engine`; the original Apache-2.0 license is
   downloaded from the pinned source commit and independently SHA-256 checked.
   No stock Impeccable npm CLI/platform packages or alternate `.bin` launchers
   are installed.
   Existing generated files must match their reviewed checksums; move modified
   files aside yourself rather than forcing an overwrite.
2. Run `npm run agents:verify`. This checks source integrity, package/engine
   versions, actual local `dotnet-ef` version and the project adapters. It does not change global configuration,
   trust a project, approve tools, install browsers or start the application.
   Engine launches verify both hash and version and never download or fall back
   to global binaries when the cache is missing or changed.
3. Open the client **inside this repository**, review and approve its project
   trust and MCP prompts yourself, then reload skill discovery as appropriate.
   The supported project manifests are `.mcp.json` (Claude Code and current
   Copilot CLI), `.github/mcp.json` (Copilot CLI shared fallback),
   `.codex/config.toml` (trusted Codex project), and `.vscode/mcp.json` (VS Code).
   Copilot CLI gives `.mcp.json` precedence over `.github/mcp.json`.
4. Verify client discovery with its skills/MCP view. In a separate browser
   instance, ask Chrome DevTools MCP to open the existing local app and inspect
   its title. Chrome must already be installed; Edge is not officially supported.
   Do not attach a personal browser or change another session's app/database.
5. To verify Learn, request public ASP.NET Core documentation using
   `microsoft_docs_search` and optionally `microsoft_docs_fetch`. Do not send
   repository code, database data, private logs, secrets or local account data.

Do not invoke upstream installers/updates, enable hooks, install the full .NET
marketplace or run background agents. Updating a source requires a separate
review of its exact version/commit, license, checksums and installation behavior.
