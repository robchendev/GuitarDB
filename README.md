## Planning

View [Planned Features](https://github.com/users/robchendev/projects/1/views/2)

# Initial Setup

## Front End (React)

Use Node.js 22.23.4. Run `npm ci` at the repository root for shared formatting,
then `npm ci` in `Frontend`. Copy `Frontend/.env.example` to
`Frontend/.env.local`, then run `npm run dev` in `Frontend` (http://localhost:5173).
The Vite server proxies `/api` to `http://localhost:5000`; set `API_PROXY_TARGET`
to change it. Production hosting must serve `index.html` for SPA routes and
reverse-proxy `/api` to the backend. `npm run build` produces `Frontend/dist`;
the Vite proxy runs only in dev/preview, not in deployed files. A separate
`VITE_API_URL` origin also requires the backend to allow that origin.

Production hosting is not configured.

Run `npm --prefix Frontend run storybook` for the local component workbench at
http://localhost:6006, or `npm --prefix Frontend run build-storybook` for a static
build. Stories use existing shared components, CSS Modules and global tokens;
review states and keyboard behavior with controls and viewport presets.

## Database (PostgreSQL)

Install PostgreSQL:

- [MacOS](https://postgresapp.com/)
- [Windows/Linux](https://www.postgresql.org/download/)

Choose an authorized development database or explicitly provision a disposable
one. Set
`ConnectionStrings__DefaultConnection` privately in the API process environment
with its host, port, database, role and existing password. Do not use the
checked-in connection example implicitly or change existing passwords.

**Starting the API applies migrations and seeds empty tables.** Confirm the
database target before launch; never point local review at a real/shared database
implicitly. The [`run-local-stack` skill](.agents/skills/run-local-stack/SKILL.md)
covers isolated provisioning, readiness checks and owned-process cleanup.

## Back End (.NET)

[Install the .NET 10 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/10.0).
Use the SDK version in `global.json`; CI and the cloud agent use the same pin.
From the repository root, run `dotnet restore guitardb.sln` and
`dotnet tool restore`. The repository-local EF CLI is pinned to the existing
EF Core 10.0.15 packages; verify with `dotnet tool run dotnet-ef --version`.
Do not install or update a global EF tool for this project.

Set `TokenKey` privately to a signing key of at least 64 characters, and set
`ASPNETCORE_ENVIRONMENT` to `Development` in the API process environment. In
`Backend`, run `dotnet run --no-launch-profile --urls http://localhost:5000`.
Keep `Backend` as the working directory for seed-file paths. Environment
variables use `$env:NAME = ...` in PowerShell and `export NAME=...` in POSIX
shells; keep secret values out of shell history, screenshots and commits.

Start Vite separately as described above. Verify real catalog JSON through
`http://localhost:5173/api/guitars?page=1&pageSize=5`, then sign in with an
existing development account and verify `/api/account/checkAuth` through the
same frontend origin returns 200 with that session's bearer token (401 without
one). Confirm the catalog and `/settings` render; check migration/seed errors
even if the API listens.

## Validation

Before every PR, make sure the tests work.

- Follow the [`create-pr` procedure](.agents/skills/create-pr/SKILL.md), including root formatting and reviewing any formatter changes before committing.
- **Frontend:** in `/Frontend`, run `npm run lint` and `npm run build`. Automated frontend tests remain deferred.
- **Backend (xUnit):** in the `/Backend.Tests` directory, run `dotnet test`. There's no watch mode so you must run the command again each time to test.

## Development tooling

For optional project-local agent tools, put Node.js **22.23.4** and the SDK pinned
in `global.json` on PATH, then run:

```sh
npm run agents:setup
npm run agents:verify
```

Setup needs network access, disables npm lifecycle scripts and restores
checksum-pinned sources, the native engine and local `dotnet-ef` **10.0.15**.
Verification is offline. Move modified generated files aside yourself; setup
refuses overwrites. Engine launches check hash/version and never download or
fall back to global tools.

### Shared source and client setup

| Client              | Project MCP configuration                              | Skills                     |
| ------------------- | ------------------------------------------------------ | -------------------------- |
| Claude Code         | `.mcp.json`                                            | Generated `.claude/skills` |
| Codex               | `.codex/config.toml`, loaded only in trusted projects  | `.agents/skills`           |
| Current Copilot CLI | `.mcp.json`; `.github/mcp.json` is the shared fallback | `.agents/skills`           |
| VS Code Copilot     | `.vscode/mcp.json`                                     | `.agents/skills`           |

Edit skills only in `.agents/skills`, then run setup to sync complete folders to
the ignored Claude copy. Verification detects stale copies; setup refuses to
overwrite local edits. Move edited generated files aside before resyncing.

Start the client inside this checkout, review trust/MCP prompts and reload
discovery. Copilot CLI prioritizes `.mcp.json` over `.github/mcp.json`.
Verify discovery with an actual tool request; setup does not approve prompts
or edit global configuration. Follow `AGENTS.md` and the linked project skills.

- **Impeccable 4.8.0 / engine 0.1.18:** use
  `npm run impeccable -- context` and
  `npm run impeccable -- detect --json <local-source-path>`.
  Keep local analysis only, `IMPECCABLE_LIVE_COPY_AGENT=off` and telemetry/update
  checks disabled. Do not run stock CLI/alternate launchers, hooks, live helpers,
  external agents, paid APIs or design initialization.
- **Official EF query guidance:** load `optimizing-ef-core-queries` from
  `.agent-tools-cache/dotnet-skills`.
  Preserve project architecture, API contracts and revision rules.
- **Chrome DevTools MCP 1.12.0:** use the root-pinned isolated browser wrapper;
  keep usage statistics, CrUX reporting and update checks disabled.
- **Microsoft Learn MCP:** use public documentation search/fetch at
  `https://learn.microsoft.com/api/mcp` only. Never send private code, database
  data, secrets, logs or account data. This no-auth managed endpoint cannot be
  version-pinned.

Keep provenance, exact commits/releases and SHA-256 pins in
`scripts/agent-tools.sources.json` and npm integrity in `package-lock.json`.
Retain Paul Bakaus's Apache-2.0 Impeccable license at
`.impeccable/upstream/LICENSE` and the .NET Foundation and Contributors' MIT
license at `.agent-tools-cache/dotnet-skills/LICENSE`.

### Browser and accessibility review

Install **Google Chrome or Chrome for Testing** separately. Use isolated
development profiles, not personal browsers. For an explicitly chosen browser,
set `GUITARDB_BROWSER_EXECUTABLE` in the audit/MCP process environment; forward it
locally if the client filters inherited variables. Do not commit machine paths.
Edge is **not officially supported** by Chrome DevTools MCP; do not claim verified
Chrome compatibility from Edge results. Supply MCP roots rather than enabling
unrestricted filesystem access.

For an on-demand rendered local-page scan:

```sh
npm run audit:a11y -- http://localhost:5173/
```

The local **axe-core 4.14.0** scan reports WCAG 2.2 A/AA violations and incomplete
checks, then closes its isolated browser/profile. Findings are report-only;
execution errors fail. No test suite, CI gate or extension is installed.
Follow `accessibility-audit` for manual keyboard, focus, contrast, zoom/reflow
and screen-reader review; a scan does not certify accessibility.

## Revision workflow

`RevisionService` handles submission, author edits to pending/draft revisions, and moderator approval/rejection. Committed snapshots are public. Authors can read their own uncommitted snapshots; moderators can read all. Non-moderator entity histories show committed revisions only.

Commands use serializable transactions and PostgreSQL xmin checks. Approval revalidates content and commits live data, versions and sibling parents atomically. Revision edits require the loaded snapshot's `rowVersion`; creation requests do not. Reload after HTTP 409.

Guitar, Luthier, and Brand revision inputs accept an optional `countryId` identifying an existing two-character Country code. Omitted or null `countryId` clears Country when the revision is approved.

## Environment

For now, non-secret information will go inside `appsettings.Development.json`. Eventually we'll use appsettings.json for deployment, but no secret information should go in there.

# Contributing

Run `npm run format` to format the repo, or `npm run format:check` to check it.
Install the shared formatter first with `npm ci` at the repository root.
Prettier runs before Stylelint's CSS rule-block spacing fixes. Install the
recommended Stylelint extension for CSS fixes on save in VS Code.
Bulletproof React naming, structure and dependency boundaries are defined in [`Frontend/AGENTS.md`](Frontend/AGENTS.md).

## Commits

Please structure your commits like `[feat] some feature`, it doesnt matter what goes in `[]` as long as it makes sense.

## Branching & Pull Requests

Branches and Pull Requests should be named similar to the issue ticket, for example, for an issue numbered **#123** and titled **[Feat] Luthier Revision System**:

- branch name: `123-luthier-revision-system`
- pull request title: [Feat] Luthier Revision System

## Dev QoL

If you are using VSCode, install the workspace extensions in `/.vscode/extensions`.

View postman collection and current system design files at
https://drive.google.com/drive/folders/1DwAAinVfh1acoeLnDJgPP51gNhoecVis?usp=sharing

## MacOS Quirks

**If you are on MacOS, there are some issues you may run into, documented here.**

Disable AirPlay Receiver, otherwise you will randomly get 403 Forbidden errors on every request. It was a massive pain to figure out what was wrong. https://stackoverflow.com/a/70562478
