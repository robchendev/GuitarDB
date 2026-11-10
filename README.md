## Planning

View [Planned Features](https://github.com/users/robchendev/projects/1/views/2)

# Initial Setup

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

[Install .NET 9](https://dotnet.microsoft.com/en-us/download)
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

Guitar, Luthier, and Brand changes are submitted as typed snapshots with shared revision metadata. `RevisionService` handles submission, author-only editing of pending/draft revisions, moderator approval/rejection, version allocation and pending sibling reparenting. Committed snapshots are public; authors can read their own other snapshots, and moderators can read all snapshots. Entity history lists show committed revisions to non-moderators.

Each command runs in one PostgreSQL serializable transaction. Metadata and its shared-key snapshot are saved together even when two saves are needed to obtain the metadata ID. Approval checks the submitted row version against tracked metadata, revalidates content, and commits the live entity, metadata and sibling parent links atomically. Concurrent changes and database constraint conflicts return HTTP 409; clients should reload before retrying. Unexpected persistence errors go through the standard exception logger.

Entity-specific content adapters validate and map their own fields. Their registered identity projections supply entity type, name and ID to global revision queries, with filtering, ordering and pagination performed in the database. Catalog searches and content diffs stay entity-specific, while controllers handle claims and HTTP headers.

Guitar, Luthier, and Brand revision inputs accept an optional `countryId` identifying an existing two-character Country code. Omitted or null `countryId` clears Country when the revision is approved.

## Environment

For now, non-secret information will go inside `appsettings.Development.json`. Eventually we'll use appsettings.json for deployment, but no secret information should go in there.

# Contributing

## Commits

Please structure your commits like `[feat] some feature`, it doesnt matter what goes in `[]` as long as it makes sense.

## Branching & Pull Requests

Branches and Pull Requests should be named similar to the issue ticket, for example, for an issue numbered **#123** and titled **[Feat] Brewers Revision System**:

- branch name: `123-brewer-revision-system`
- pull request title: [Feat] Revision System for Brewers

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
