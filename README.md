[License](LICENSE)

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

# Contributing

Run `npm run format` to format the repo, or `npm run format:check` to check it. Use the recommended VS Code extensions for formatting on save. Frontend conventions are defined in [`Frontend/AGENTS.md`](Frontend/AGENTS.md).

## Dev QoL

View postman collection and current system design files at https://drive.google.com/drive/folders/1DwAAinVfh1acoeLnDJgPP51gNhoecVis?usp=sharing

## MacOS Quirks

Disable AirPlay Receiver, otherwise you will randomly get 403 Forbidden errors on every request. https://stackoverflow.com/a/70562478
