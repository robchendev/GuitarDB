---
name: run-local-stack
description: Start or verify the real React, ASP.NET Core and PostgreSQL development stack without replacing existing services or changing account credentials.
---

# Run the local stack

## Inspect and choose the database

1. Read `README.md`, `global.json`, `Frontend/package.json`, `Backend/Properties/launchSettings.json`, `Backend/Program.cs` and `Backend/Extensions/HostExtensions.cs`. Inspect existing listeners, process ownership and contributor configuration before starting anything.
2. Reuse an existing healthy stack when requested. Do not stop another session's services, change its ports, clear browser storage, rotate passwords or reseed its database.
3. Ask the contributor to identify and authorize the development database before starting the API. Startup **applies migrations and seeds empty tables**. Migration/seed failures are logged and can leave the HTTP server running; an open port or Swagger page is not proof of readiness. Never connect to a real/shared database implicitly.
4. For an explicitly requested disposable review database, use the contributor's installed PostgreSQL tools. Choose an unused loopback port and an absolute, ignored data directory owned by this session. Run `initdb -D <data-directory> -U <new-owner> --auth=scram-sha-256 --pwprompt`, then `pg_ctl -D <data-directory> -l <private-log> -o "-h 127.0.0.1 -p <port>" start` and `createdb -h 127.0.0.1 -p <port> -U <new-owner> -W <new-database>`. Do not reuse, initialize or delete an existing data directory. Track ownership and use interactive/private credential entry, never passwords in command arguments or logs.
5. On an existing server, provision a separate database only with explicit approval and the contributor's existing authorized role. Do not reset that role's password. Preserve existing seed/review account credentials; a failed login is a configuration problem to report, not permission to change passwords.

## Configure and launch

1. Use the Node version required by `Frontend/package.json` and the SDK pinned by `global.json`. From the root run `npm ci`, `npm --prefix Frontend ci`, `dotnet restore guitardb.sln` and `dotnet tool restore` when dependencies need installation/restoration. `dotnet tool run dotnet-ef --version` must match `.config/dotnet-tools.json`.
2. Set `ConnectionStrings__DefaultConnection` and `TokenKey` privately in the API process environment. The connection must explicitly name the authorized host, port, database and role; use its existing password. Use a private signing key of at least 64 characters. Do not commit credentials, print environment values or assume an ignored `appsettings.json` exists.
3. Set `ASPNETCORE_ENVIRONMENT=Development` for the API process. In `Backend`, run `dotnet run --no-launch-profile --urls http://localhost:5000`. Keep the working directory in `Backend` because seed files use relative paths. Confirm the effective database target privately and inspect migration/seed errors before continuing.
4. In a separate terminal, run `npm --prefix Frontend run dev -- --host localhost --port 5173 --strictPort` from the root. The default `/api` proxy targets `http://localhost:5000`; set `API_PROXY_TARGET` in the frontend process if an explicitly chosen private API port differs. Do not silently use the next available port.
5. Keep services in visible owned terminals, or use the host's supported detached-process option when the contributor needs them after the task. Record exact handles/PIDs, commands, ports and owned directories privately, without credentials. Never claim a non-detached process will survive session shutdown.

## Verify the actual workflow

1. Check the frontend document, API and PostgreSQL listener, but do not stop at an HTTP shell response. `pg_isready -h 127.0.0.1 -p <port>` only confirms PostgreSQL accepts connections, not that application credentials/schema are correct.
2. Through the frontend origin, request `/api/guitars?page=1&pageSize=5` and verify JSON catalog data, not HTML or a proxy error. Open `/guitars` and confirm real catalog rows render.
3. Sign in through the real frontend with a contributor-provided existing development account. Use an isolated browser/profile for agent QA; do not log out or alter the contributor's browser session. Keep passwords and tokens out of screenshots, output and artifacts.
4. With that session's bearer token, call `/api/account/checkAuth` **through the frontend proxy** and require HTTP 200; an anonymous request must return 401. Confirm a protected page such as `/settings` loads. Do not register users or submit account/catalog mutations solely to prove readiness.
5. Report exact reachable URLs and any missing prerequisite, login, proxy, schema or seed failure. A frontend-only preview is not a full-stack review. Do not weaken authorization or hide errors to declare success.

## Stop only owned helpers

Close the owned isolated QA browser and temporary Storybook/preview processes. Leave explicitly retained contributor review services running. Stop only exact process handles/PIDs that this session owns; never kill by executable name. For an owned disposable PostgreSQL cluster, use `pg_ctl -D <exact-owned-data-directory> stop -m fast` after dependent owned processes stop. Preserve its data unless deletion was explicitly requested; never delete a parent directory or wildcard path.
