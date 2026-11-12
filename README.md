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
controls and viewport presets support manual state/keyboard review. This is a
baseline for future redesign work, not a new automated test suite.

## Database (PostgreSQL)

Install PostgreSQL:

- [MacOS](https://postgresapp.com/)
- [Windows/Linux](https://www.postgresql.org/download/)

Choose an existing authorized development database, or explicitly provision a
separate disposable database on your installed PostgreSQL server. Set
`ConnectionStrings__DefaultConnection` privately in the API process environment
with its host, port, database, role and existing password. Do not rely on the
checked-in development connection example or change an existing role's password.

**Starting the API applies migrations and seeds empty tables.** Confirm the
database target before launch; never point local review at a real/shared database
implicitly. The [`run-local-stack` skill](.github/skills/run-local-stack/SKILL.md)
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
Run from that directory because seed files use relative paths. Environment
variables use `$env:NAME = ...` in PowerShell and `export NAME=...` in POSIX
shells; keep secret values out of shell history, screenshots and commits.

Start Vite separately as described above. Verify real catalog JSON through
`http://localhost:5173/api/guitars?page=1&pageSize=5`, then sign in with an
existing development account and verify `/api/account/checkAuth` through the
same frontend origin returns 200 with that session's bearer token (401 without
one). Confirm the catalog and `/settings` render. API startup can log a
migration/seed failure and still listen, so a running process or Swagger page
alone is not proof that the full stack works.

## Validation

Before every PR, make sure the tests work.

- Follow the [`create-pr` procedure](.github/skills/create-pr/SKILL.md), including root formatting and reviewing any formatter changes before committing.
- **Frontend:** in `/Frontend`, run `npm run lint` and `npm run build`. Automated frontend tests remain deferred.
- **Backend (xUnit):** in the `/Backend.Tests` directory, run `dotnet test`. There's no watch mode so you must run the command again each time to test.

## Development tooling

The agent tools are optional, development-only dependencies at the repository
root. They do not change the application runtime, install global tools or
approve a client's trust prompts. With Node.js **22.23.4** and the .NET SDK
pinned in `global.json` on PATH, run:

```sh
npm run agents:setup
npm run agents:verify
```

Setup installs the root lockfile with dependency lifecycle scripts disabled,
restores local `dotnet-ef` **10.0.15** from `.config/dotnet-tools.json`,
then verifies and downloads the reviewed skill sources. Repeating it preserves
unchanged sources and refuses to overwrite locally modified source files.
The Impeccable engine is downloaded only by explicit setup into
`.agent-tools-cache/impeccable-engine/0.1.18/<platform>`. The stock npm CLI and
platform packages are not installed, so they expose no alternate `.bin`
entrypoints. Every launch checks the cached binary's SHA-256 and exact engine
version; a missing or changed engine fails without a download or global fallback.
The verification command is offline and checks package pins, source checksums,
the native Impeccable engine, actual local `dotnet-ef` version and provider adapters. It does not start browsers,
the app or the database. Network access is needed for the initial npm/source
installation.

### Shared source and client setup

`AGENTS.md` is authoritative; `CLAUDE.md` and provider skill adapters point back
to it. The same source serves Copilot, Claude Code and Codex without symlinks or
separate vendored bundles.

| Client              | Project MCP configuration                              | Skills           |
| ------------------- | ------------------------------------------------------ | ---------------- |
| Claude Code         | `.mcp.json`                                            | `.claude/skills` |
| Codex               | `.codex/config.toml`, loaded only in trusted projects  | `.agents/skills` |
| Current Copilot CLI | `.mcp.json`; `.github/mcp.json` is the shared fallback | `.github/skills` |
| VS Code Copilot     | `.vscode/mcp.json`                                     | `.github/skills` |

Start the client inside this checkout, review its project trust/MCP approvals,
and reload skill discovery if needed. Copilot CLI prioritizes `.mcp.json` over
`.github/mcp.json`; VS Code's `servers` schema is not a CLI configuration.
Setup never edits user/global configurations. A successful local verification
is not evidence that a particular client has approved/discovered the tools;
check that client's skills/MCP view and make an actual tool request.

- **Impeccable 4.8.0 / engine 0.1.18:** use
  `npm run impeccable -- context` and
  `npm run impeccable -- detect --json <local-source-path>`.
  One unmodified reference source lives in `.impeccable/upstream`. Only
  on-demand local analysis is enabled: no design hooks, live helpers,
  background agents, auto-updates, paid APIs or design initialization.
  The guarded launcher forces `IMPECCABLE_LIVE_COPY_AGENT=off`,
  `DO_NOT_TRACK=1`, and disabled telemetry/update checks, including during the
  engine-version probe.
- **Official .NET skills:** only `dotnet-webapi` from `dotnet-aspnetcore` and
  `optimizing-ef-core-queries` from `dotnet-data`, pinned to commit
  `afae8fae4c6159a5fb4542c0f87e75b7d1e0f622`. Their single source is in
  `.agent-tools-cache/dotnet-skills`; adapters retain GuitarDB's existing
  controllers/services/repositories, API contracts and revision lifecycle.
  No marketplace, Blazor/MAUI, test generation, agents, LSP integration or
  runtime/package upgrades are installed.
- **Chrome DevTools MCP 1.12.0:** every project adapter launches the same
  root-installed executable, with `--isolated`, `--no-usage-statistics` and
  `--no-performance-crux`. Update checks are disabled. Node resolves the
  checkout even when the client starts in a subdirectory; stdout stays MCP-only.
- **Microsoft Learn MCP:** the official no-auth Streamable HTTP endpoint is
  `https://learn.microsoft.com/api/mcp`. It is free to access but is a managed
  remote service, so its implementation cannot be pinned. Use documentation
  search/fetch only, with public queries/URLs; never send private code, database
  data, secrets, logs or local account data. No authentication is configured.

Exact source commits, release URLs, file/archive SHA-256 values and package
versions are recorded in `scripts/agent-tools.sources.json`; npm integrity
values are in `package-lock.json`. Impeccable is copyright Paul Bakaus,
Apache-2.0; its original license is fetched from the pinned source commit,
SHA-256 verified and retained in `.impeccable/upstream/LICENSE`.
The selected .NET skills are copyright .NET Foundation and Contributors, MIT,
with their license retained in `.agent-tools-cache/dotnet-skills/LICENSE`.
We use the exact Impeccable skill archive and engine release assets because
the upstream npm CLI's `install` command downloads current skills and agents
even when its npm version is pinned. That CLI is deliberately not installed.

### Browser and accessibility review

Install **Google Chrome or Chrome for Testing** separately before browser work.
The tool setup does not download a browser or connect to a personal profile.
If you explicitly choose another Chromium browser, set the
`GUITARDB_BROWSER_EXECUTABLE` in the audit process or the client's MCP server
environment. Clients that filter inherited environment variables need explicit
local forwarding; do not commit a machine-specific browser path. Edge may work but is **not officially supported** by Chrome
DevTools MCP; it must not be reported as verified Chrome compatibility.
MCP filesystem operations also depend on client-provided roots; missing roots
is not a reason to enable unrestricted paths.

For an on-demand rendered local-page scan:

```sh
npm run audit:a11y -- http://localhost:5173/
```

This runs pinned **axe-core 4.14.0** locally in a separate headless browser,
prints WCAG 2.2 A/AA violations and incomplete checks, and closes its own
browser/profile. It uses no CDN, remote scanner or paid service and installs no
test framework, fixtures or CI gate. Findings are a report, not a failing test;
execution errors return a nonzero exit code. The optional axe DevTools browser
extension is not required or installed. Follow the `accessibility-audit` skill
for rendered-state, keyboard, focus, contrast, zoom/reflow and screen-reader
review. Clean automated results are not an accessibility certification.

## Revision workflow

`RevisionService` handles submission, author edits to pending/draft revisions, and moderator approval/rejection. Committed snapshots are public. Authors can read their own uncommitted snapshots; moderators can read all. Non-moderator entity histories show committed revisions only.

Commands use serializable transactions and PostgreSQL xmin checks. Approval revalidates content and commits live data, versions and sibling parents atomically. Revision edits require the loaded snapshot's `rowVersion`; creation requests do not. Reload after HTTP 409.

Guitar, Luthier, and Brand revision inputs accept an optional `countryId` identifying an existing two-character Country code. Omitted or null `countryId` clears Country when the revision is approved.

## Environment

For now, non-secret information will go inside `appsettings.Development.json`. Eventually we'll use appsettings.json for deployment, but no secret information should go in there.

# Contributing

Run `npm run format` to format the repo, or `npm run format:check` to check it.
Install the shared formatter first with `npm ci` at the repository root.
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
