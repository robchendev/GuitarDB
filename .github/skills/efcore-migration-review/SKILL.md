---
name: efcore-migration-review
description: Checklist for safely reviewing an EF Core migration before it's applied, specific to GuitarDB's revision system and PostgreSQL setup. Use this any time `dotnet ef migrations add` is run, before running `dotnet ef database update` or merging the migration.
---

# Review an EF Core migration

Migrations live in `Backend/Migrations/`. Use the .NET SDK matching `Backend/Backend.csproj`.

## Steps

1. When adding a migration, run `dotnet ef migrations add <Name> --project Backend` from the repo root.

2. Read `Up()` and `Down()` in full and review the snapshot diff:
   - Compare foreign keys, nullability, inverse navigations, and delete behavior against the runtime Npgsql model and snapshot. Preserve existing policies unless approved. Optional `ClientSetNull` is not database cascade deletion; inverse-only changes may not require schema changes.
   - Preserve shared-primary-key revision/RevisionMetadata links and each entity's separate revision history.
   - Check new or required columns against existing data, including defaults or an approved data migration.
   - Check index changes and PostgreSQL null/case-sensitive uniqueness without assuming a new identity policy.
   - Check extension dependencies; plain PostgreSQL must work without PostGIS.

3. Generate and inspect forward and downgrade SQL with `dotnet ef migrations script --project Backend` and `dotnet ef migrations script <NewMigration> <PreviousMigration> --project Backend`.

4. Apply only to a verified disposable/development PostgreSQL database. Check fresh migrations, upgrades, rollbacks, startup, and seeds. Startup applies migrations and seeds automatically; never run it against an unverified connection. Mocks and EF InMemory cannot verify PostgreSQL constraints.

5. Run `dotnet ef migrations has-pending-model-changes --project Backend` to verify the model and snapshot agree.

6. If a newly created, unapplied migration is wrong, fix the model/configuration, remove only that migration with `dotnet ef migrations remove --project Backend`, and regenerate it. Do not remove or rewrite previously applied migrations.
