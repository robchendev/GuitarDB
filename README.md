## Planning

View [Planned Features](https://github.com/users/robchendev/projects/1/views/2)

# Initial Setup

## Front End (React)

Use Node.js 22.23.4. Run `npm ci` at the repository root for shared formatting, then `npm ci` in `Frontend`. Copy `Frontend/.env.example` to `Frontend/.env.local`, then run `npm run dev` in `Frontend` (http://localhost:5173). The Vite server proxies `/api` to `http://localhost:5000`; set `API_PROXY_TARGET` to change it. Production hosting must serve `index.html` for SPA routes and reverse-proxy `/api` to the backend. `npm run build` produces `Frontend/dist`; the Vite proxy runs only in dev/preview, not in deployed files. A separate `VITE_API_URL` origin also requires the backend to allow that origin.

Production hosting is not configured.

Run `npm --prefix Frontend run storybook` for the local component workbench at http://localhost:6006, or `npm --prefix Frontend run build-storybook` for a static build. Stories use existing shared components, CSS Modules and global tokens; review states and keyboard behavior with controls and viewport presets.

## Database (PostgreSQL)

Install PostgreSQL:

- [MacOS](https://postgresapp.com/)
- [Windows/Linux](https://www.postgresql.org/download/)

Choose an authorized development database or explicitly provision a disposable one. Set `ConnectionStrings__DefaultConnection` privately in the API process environment with its host, port, database, role and existing password. Do not use the checked-in connection example implicitly or change existing passwords.

**Starting the API applies migrations and seeds empty tables.** Confirm the development database target before launch.

## Back End (.NET)

[Install the .NET 10 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/10.0). Use the SDK version in `global.json`; CI and the cloud agent use the same pin. From the repository root, run `dotnet restore guitardb.sln` and `dotnet tool restore`. The repository-local EF CLI is pinned to the existing EF Core 10.0.15 packages; verify with `dotnet tool run dotnet-ef --version`. Do not install or update a global EF tool for this project.

Set `TokenKey` privately to a signing key of at least 64 characters, and set `ASPNETCORE_ENVIRONMENT` to `Development` in the API process environment. In `Backend`, run `dotnet run --no-launch-profile --urls http://localhost:5000`. Keep `Backend` as the working directory for seed-file paths. Environment variables use `$env:NAME = ...` in PowerShell and `export NAME=...` in POSIX shells; keep secret values out of shell history, screenshots and commits.

Start Vite, open http://localhost:5173/guitars and sign in with an existing development account. Confirm the catalog and `/settings` load; check migration/seed errors even if the API listens.

## Validation

Before every PR, make sure the tests work.

- Follow the [`create-pr` procedure](.agents/skills/create-pr/SKILL.md), including root formatting and reviewing any formatter changes before committing.
- **Frontend:** in `/Frontend`, run `npm run lint` and `npm run build`. Automated frontend tests remain deferred.
- **Backend (xUnit):** in the `/Backend.Tests` directory, run `dotnet test`. There's no watch mode so you must run the command again each time to test.

## Optional agent tools

With the prerequisites above installed, run:

```sh
npm run agents:setup
npm run agents:verify
```

Open your client in this repository and review its trust/tool prompts. Rerun setup after editing shared skills in `.agents/skills`. Use Microsoft Learn only for public documentation.

For browser tools, install **Chrome or Chrome for Testing** separately. To scan a running local page:

```sh
npm run audit:a11y -- http://localhost:5173/
```

Review findings manually; automated scans do not certify accessibility. [Tool sources and licenses](scripts/agent-tools.sources.json).

## Revision workflow

`RevisionService` handles submission, author edits to pending/draft revisions, and moderator approval/rejection. Committed snapshots are public. Authors can read their own uncommitted snapshots; moderators can read all. Non-moderator entity histories show committed revisions only.

Commands use serializable transactions and PostgreSQL xmin checks. Approval revalidates content and commits live data, versions and sibling parents atomically. Revision edits require the loaded snapshot's `rowVersion`; creation requests do not. Reload after HTTP 409.

Guitar, Luthier, and Brand revision inputs accept an optional `countryId` identifying an existing two-character Country code. Omitted or null `countryId` clears Country when the revision is approved.

## Environment

For now, non-secret information will go inside `appsettings.Development.json`. Eventually we'll use appsettings.json for deployment, but no secret information should go in there.

# Contributing

Run `npm run format` to format the repo, or `npm run format:check` to check it. Install the shared tools first with `npm ci` at the repository root. Use the recommended VS Code extensions for formatting on save. Frontend conventions are defined in [`Frontend/AGENTS.md`](Frontend/AGENTS.md).

## Commits

Please structure your commits like `[feat] some feature`, it doesnt matter what goes in `[]` as long as it makes sense.

## Branching & Pull Requests

Branches and Pull Requests should be named similar to the issue ticket, for example, for an issue numbered **#123** and titled **[Feat] Luthier Revision System**:

- branch name: `123-luthier-revision-system`
- pull request title: [Feat] Luthier Revision System

## Dev QoL

If you are using VSCode, install the workspace extensions in `/.vscode/extensions`.

View postman collection and current system design files at https://drive.google.com/drive/folders/1DwAAinVfh1acoeLnDJgPP51gNhoecVis?usp=sharing

## MacOS Quirks

**If you are on MacOS, there are some issues you may run into, documented here.**

Disable AirPlay Receiver, otherwise you will randomly get 403 Forbidden errors on every request. It was a massive pain to figure out what was wrong. https://stackoverflow.com/a/70562478
