## Planning

View [Planned Features](https://github.com/users/robchendev/projects/1/views/2)

# Initial Setup

## Front End (React migration)

Use Node.js 22.23.4. Run `npm ci` at the repository root for shared formatting,
then `npm ci` in `Frontend-react`. Copy `Frontend-react/.env.example` to
`Frontend-react/.env.local`, then run `npm run dev` in `Frontend-react`.
The Vite server proxies `/api` to `http://localhost:5000`; set `API_PROXY_TARGET`
to change it. Production hosting must serve `index.html` for SPA routes and
reverse-proxy `/api` to the backend. `npm run build` produces `Frontend-react/dist`;
the Vite proxy runs only in dev/preview, not in deployed files. A separate
`VITE_API_URL` origin also requires the backend to allow that origin.

React supports authentication, guitar browsing, creation/editing, revision
history/comparisons, author revision editing, users/contributions, account
settings and existing admin workflows. Angular is retained until the repo-local
cutover. Set `VITE_LEGACY_APP_URL` to its absolute base URL for developer/demo links;
sessions are separate when the apps use different origins. No token is passed
between them. Without that setting, deferred links are labelled unavailable.

In `Frontend-react`, run `npm run lint`, `npm run typecheck`, and `npm run build`.
React test tooling and test ports are deferred.
No deployment host is configured in this repository. Live deployment is separate
from the repo-local migration.

## Front End (Angular)

[Install Node.js](https://nodejs.org/en)
In the `/Frontend` directory

Initial install

```
npm install -g @angular/cli
npm install
```

Run development build

```
ng serve
```

## Database (PostgreSQL)

Install PostgreSQL:

- [MacOS](https://postgresapp.com/)
- [Windows/Linux](https://www.postgresql.org/download/)

The backend expects to connect using the following credentials, also defined in `appsettings.Development.json`:

- Database: guitardb
- Username: postgres
- Password: 1234

The backend creates the development database at startup. Verify the connection targets a development database before running the app; startup applies migrations and seeds data.

## Back End (.NET)

[Install the .NET 10 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/10.0).
Use the SDK version in `global.json`; CI and the cloud agent use the same pin.
In the `/Backend` directory,

`appsettings.json` is intentionally ignored in git, so it won't appear in your cloned repo. You will need to create the file in the `/Backend` folder with the following temporary contents:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "TokenKey": "anything works here, as long as it is a string of length >= 64 characters",
  "AllowedHosts": "*"
}
```

Initial install

```
dotnet restore
```

Run development build

```
dotnet run
```

## Testing (Jest, xUnit)

Before every PR, make sure the tests work.

- **Frontend (Jest):** in the `/Frontend` directory, run `npm run tests` for a single pass-through of tests, or `npm run tests:watch` to keep it running as you work. In watch mode, Jest will automatically detect changed files through git and run tests for them if they exist.
- **Backend (xUnit):** in the `/Backend.Tests` directory, run `dotnet test`. There's no watch mode so you must run the command again each time to test.

## Revision workflow

`RevisionService` handles submission, author edits to pending/draft revisions, and moderator approval/rejection. Committed snapshots are public. Authors can read their own uncommitted snapshots; moderators can read all. Non-moderator entity histories show committed revisions only.

Commands use serializable transactions and PostgreSQL xmin checks. Approval revalidates content and commits live data, versions and sibling parents atomically. Revision edits require the loaded snapshot's `rowVersion`; creation requests do not. Reload after HTTP 409.

Guitar, Luthier, and Brand revision inputs accept an optional `countryId` identifying an existing two-character Country code. Omitted or null `countryId` clears Country when the revision is approved.

## Environment

For now, non-secret information will go inside `appsettings.Development.json`. Eventually we'll use appsettings.json for deployment, but no secret information should go in there.

# Contributing

Run `npm run format` to format the repo, or `npm run format:check` to check it.
Install the shared formatter first with `npm ci` at the repository root.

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

If you encounter issues running `npm run test:watch`, you can fix it by installing watchman and tweaking file descriptor sizes:

```
brew install watchman
sudo launchctl limit maxfiles 16384 16384 && ulimit -n 16384
```
