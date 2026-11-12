---
name: run-local-stack
description: Start or verify the real React, ASP.NET Core and PostgreSQL development stack without replacing existing services or changing account credentials.
---

# Run the local stack

## Inspect and choose the database

1. Read `README.md`, `global.json`, `Frontend/package.json`, `Backend/Properties/launchSettings.json`, `Backend/Program.cs` and `Backend/Extensions/HostExtensions.cs`. Inspect listeners, process ownership and configuration.
2. Reuse a healthy existing stack. Preserve other sessions' services, ports, browser storage, passwords and data; never reseed or reset credentials to fix login.
3. Obtain explicit database-target approval before API startup: **startup applies migrations and seeds empty tables**. Check startup errors even if HTTP listens; never infer readiness from an open port or Swagger.
4. For an authorized disposable database, use installed PostgreSQL tools, an unused loopback port and a new absolute ignored data directory owned by this session. Run `initdb -D <data-directory> -U <new-owner> --auth=scram-sha-256 --pwprompt`, then `pg_ctl -D <data-directory> -l <private-log> -o "-h 127.0.0.1 -p <port>" start` and `createdb -h 127.0.0.1 -p <port> -U <new-owner> -W <new-database>`. Never initialize/delete existing directories; enter credentials privately, not in command arguments/logs.
5. Obtain approval before provisioning on an existing server; use the authorized role and its unchanged password.

## Configure and launch

1. Use `Frontend/package.json`'s Node requirement and `global.json`'s SDK. Restore missing dependencies from the root with `npm ci`, `npm --prefix Frontend ci`, `dotnet restore guitardb.sln` and `dotnet tool restore`. Verify `dotnet tool run dotnet-ef --version` against `.config/dotnet-tools.json`.
2. Set `ConnectionStrings__DefaultConnection` with the authorized host/port/database/role/password, `TokenKey` with at least 64 characters, and `ASPNETCORE_ENVIRONMENT=Development` privately in the API process. Never commit/print credentials or assume an ignored `appsettings.json` exists.
3. Run `dotnet run --no-launch-profile --urls http://localhost:5000` from `Backend`. Confirm the effective database target privately and inspect migration/seed errors.
4. Separately run `npm --prefix Frontend run dev -- --host localhost --port 5173 --strictPort` from the root. Set `API_PROXY_TARGET` only for an explicitly chosen API endpoint differing from `http://localhost:5000`; never silently change ports.
5. Use owned visible terminals or the host's detached-process option for retained services. Record exact handles/PIDs, ports and owned directories without credentials; do not promise persistence for attached processes.

## Verify the actual workflow

1. Check frontend/API responses and `pg_isready -h 127.0.0.1 -p <port>`, then verify actual application data.
2. Request `/api/guitars?page=1&pageSize=5` through the frontend origin; require catalog JSON and rendered `/guitars` rows, not HTML/proxy errors.
3. Sign in with an existing development account in an isolated profile. Preserve the contributor's browser session; exclude passwords/tokens from output, screenshots and artifacts.
4. Call `/api/account/checkAuth` through the frontend proxy: require 200 with that session's bearer token and 401 anonymously. Verify `/settings`; do not register users or mutate data solely to prove readiness.
5. Report reachable URLs and missing prerequisites/login/proxy/schema/seed failures. Do not claim a frontend-only preview is full-stack or weaken authorization/hide errors.

## Stop only owned helpers

Close owned temporary QA browsers and Storybook/preview processes; leave retained review services running. Stop only owned exact handles/PIDs, never executable names. For an owned disposable PostgreSQL cluster, stop dependents before `pg_ctl -D <exact-owned-data-directory> stop -m fast`. Preserve data unless deletion was requested; never delete parent directories or wildcard paths.
