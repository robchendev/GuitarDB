---
name: efcore-migration-review
description: Checklist for safely reviewing an EF Core migration before it's applied, specific to GuitarDB's revision system and PostgreSQL setup. Use this any time `dotnet ef migrations add` is run, before running `dotnet ef database update` or merging the migration.
---

# Review an EF Core migration

GuitarDB's migrations live in `Backend/Migrations/`. Pay particular attention to the revision system's shared primary keys (`GuitarRevision.Id` == `RevisionMetadata.Id`, etc.). The application uses plain PostgreSQL; no spatial provider or PostGIS extension is required.

## Steps

1. Run `dotnet ef migrations add <Name> --project Backend` from the repo root (requires the .NET SDK matching the project's `TargetFramework` — see `Backend/Backend.csproj`).

2. **Read the generated `Up()`/`Down()` methods in full** — don't just trust that it built. Specifically check for:
   - **Unintended delete-policy changes.** Compare each foreign key with the existing runtime Npgsql model and snapshot, not an assumed universal policy. Optional relationships conventionally use `ClientSetNull`, which does not create database cascade deletion; required relationships conventionally use `Cascade`. Existing Country references use `ClientSetNull`, live Guitar-to-Luthier uses `Restrict`, revision-to-live-entity and audit references use `SetNull`, and both revision-to-metadata and SoundProfileVote-to-Guitar use `Cascade`. Preserve these choices unless a behavior change was approved. Pairing an existing inverse navigation does not by itself require a schema migration.
   - **New columns on existing tables with existing data** — confirm the column is nullable or has a sensible default, or that this is intentionally a breaking migration.
   - **Index changes** on live and revision tables. Live Brand/Luthier have composite unique indexes on name+country, and live Guitar has one on name+brand; revision tables do not share those uniqueness rules. Preserve existing indexes unless identity changes were explicitly approved, accounting for PostgreSQL null and case behavior.
   - **Unintended extension dependencies.** There are no spatial columns or queries. Confirm the runtime model and generated forward/downgrade SQL do not unexpectedly require PostGIS. The legacy initial migration's unused extension creation was removed for fresh-database compatibility; the `RemoveUnusedPostGis` migration records the cleaned model without uninstalling an extension from an existing database.

3. Check the migration's model snapshot diff (`Backend/Migrations/DataContextModelSnapshot.cs`) only shows the change you intended — an unexpectedly large diff usually means an unrelated convention-based relationship got reconfigured as a side effect.

4. Inspect the generated forward and downgrade SQL, then apply with `dotnet ef database update --project Backend` only against a verified disposable/development PostgreSQL database. Confirm the schema, constraints, migration round trip, application startup and seed loading. Do not start the app against an unverified connection: `Backend/Extensions/HostExtensions.cs` automatically applies migrations and seeds on startup. Mocks and EF InMemory do not verify PostgreSQL constraint behavior.

5. If anything in steps 2–3 looks wrong, don't hand-edit the generated migration file — fix the configuration in `Backend/Data/Configurations/` and regenerate (`dotnet ef migrations remove --project Backend` then re-add) so the model snapshot and the configuration code stay in sync.

## Done when

- The migration's `Up()`/`Down()` were read, not just generated and trusted.
- Delete behaviors, indexes, and extension dependencies were specifically checked.
- The migration applies cleanly to a local dev database and the app starts and seeds data.
