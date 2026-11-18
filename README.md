## Planning

View [Planned Features](https://github.com/users/robchendev/projects/4)

# Initial Setup

Install Node.js 22.23.4, the [.NET 10 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/10.0) version in `global.json`, and PostgreSQL 15+. Run `npm run setup`.

Set `ConnectionStrings__DefaultConnection` and `TokenKey` privately, then run:

```sh
dotnet run --project Backend --no-launch-profile -- --InitializeDatabase=true
dotnet run --project Backend --no-launch-profile --urls http://localhost:5000
npm --prefix Frontend run dev
```

## Front End (React)

The Vite server proxies `/api` to `http://localhost:5000`; set `API_PROXY_TARGET` to change it. Production hosting must serve `index.html` for SPA routes and reverse-proxy `/api` to the backend. `npm run build` produces `Frontend/dist`; the Vite proxy runs only in dev/preview, not in deployed files. A separate `VITE_API_URL` origin also requires the backend to allow that origin.

Production hosting is not configured.

Run `npm --prefix Frontend run storybook` for the local component workbench at http://localhost:6006, or `npm --prefix Frontend run build-storybook` for a static build.

## Database (PostgreSQL)

Install PostgreSQL:

- [MacOS](https://postgresapp.com/)
- [Windows/Linux](https://www.postgresql.org/download/)

## Back End (.NET)

Set `TokenKey` privately to a signing key of at least 64 characters, and set `ASPNETCORE_ENVIRONMENT` to `Development` in the API process environment. Environment variables use `$env:NAME = ...` in PowerShell and `export NAME=...` in POSIX shells; keep secret values out of shell history, screenshots and commits.

## Validation

- Follow the [`create-pr` procedure](.agents/skills/create-pr/SKILL.md), including root formatting and reviewing any formatter changes before committing.
- **Frontend:** `npm -C Frontend test`, `npm -C Frontend run lint`, `npm -C Frontend run build`.
- **Backend:** Set `GUITARDB_TEST_POSTGRES` to a test PostgreSQL connection using `Database=postgres` and a role with create-database permission. In `Backend.Tests`, run `dotnet test`.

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

Committed snapshots are public. Private drafts are visible only to their author, including when another user is a moderator. Moderators can review submitted revisions. Drafts are excluded from public history, contributions and moderation queues.

Use Save draft or the one-minute autosave to preserve changed, unfinished content. Autosave writes only when content has changed. Resume or discard saved work from My drafts. Only successfully saved changes are recoverable; explicit submission runs full validation before entering moderation.

Revision edits require the loaded snapshot's `rowVersion`; creation requests do not. Reload after HTTP 409.

Guitar, Luthier, and Brand revision inputs accept an optional `countryId` identifying an existing two-character Country code. Omitted or null `countryId` clears Country when the revision is approved.

# Contributing

Run `npm run format` to format the repo, or `npm run format:check` to check it. Use the recommended VS Code extensions for formatting on save. Frontend conventions are defined in [`Frontend/AGENTS.md`](Frontend/AGENTS.md).

## Commits

Please structure your commits like `[feat] some feature`, it doesnt matter what goes in `[]` as long as it makes sense.

## Branching & Pull Requests

Branches and Pull Requests should be named similar to the issue ticket, for example, for an issue numbered **#123** and titled **[Feat] Luthier Revision System**:

- branch name: `123-luthier-revision-system`
- pull request title: [Feat] Luthier Revision System

## Dev QoL

View postman collection and current system design files at https://drive.google.com/drive/folders/1DwAAinVfh1acoeLnDJgPP51gNhoecVis?usp=sharing

## MacOS Quirks

Disable AirPlay Receiver, otherwise you will randomly get 403 Forbidden errors on every request. https://stackoverflow.com/a/70562478
