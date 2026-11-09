---
name: efcore-migration-review
description: Checklist for safely reviewing an EF Core migration before it's applied, specific to GuitarDB's revision system and PostgreSQL/PostGIS setup. Use this any time `dotnet ef migrations add` is run, before running `dotnet ef database update` or merging the migration.
---

# Review an EF Core migration

GuitarDB's migrations live in `Backend/Migrations/`. Because of the revision system's shared primary keys (`GuitarRevision.Id` == `RevisionMetadata.Id`, etc.) and PostGIS usage, a default auto-generated migration is more likely than usual to contain something that needs a second look.

## Steps

1. Run `dotnet ef migrations add <Name> --project Backend` from the repo root (requires the .NET SDK matching the project's `TargetFramework` — see `Backend/Backend.csproj`).

2. **Read the generated `Up()`/`Down()` methods in full** — don't just trust that it built. Specifically check for:
   - **Unintended cascade deletes.** Any new foreign key should use the same `DeleteBehavior` convention already used elsewhere for that kind of relationship (`Restrict`/`SetNull` for catalog references like `CountryId`, `Cascade` only for the Revision↔RevisionMetadata 1:1 link). If EF Core inferred a relationship instead of it being explicitly configured, it often defaults to `Cascade`, which is usually wrong here — go back and add explicit configuration in an `IEntityTypeConfiguration<T>` instead of accepting the convention-inferred FK.
   - **New columns on existing tables with existing data** — confirm the column is nullable or has a sensible default, or that this is intentionally a breaking migration.
   - **Index changes** on `Guitars`/`Brands`/`Luthiers`/their Revision tables — these have composite unique indexes (name+country, name+brand); make sure a migration doesn't accidentally drop or narrow one.
   - **PostGIS-related columns** — if the migration touches anything geospatial, confirm the `Npgsql.EntityFrameworkCore.PostgreSQL.NetTopologySuite` package is still correctly wired (check the migration references the right column type, not a generic `geometry` default).

3. Check the migration's model snapshot diff (`Backend/Migrations/DataContextModelSnapshot.cs`) only shows the change you intended — an unexpectedly large diff usually means an unrelated convention-based relationship got reconfigured as a side effect.

4. Apply locally with `dotnet ef database update --project Backend` against your local dev Postgres instance and confirm the app still starts and seed data still loads correctly (see `Backend/Extensions/HostExtensions.cs` — seeding runs on startup).

5. If anything in steps 2–3 looks wrong, don't hand-edit the generated migration file — fix the configuration in `Backend/Data/Configurations/` and regenerate (`dotnet ef migrations remove --project Backend` then re-add) so the model snapshot and the configuration code stay in sync.

## Done when

- The migration's `Up()`/`Down()` were read, not just generated and trusted.
- Delete behaviors, indexes, and PostGIS columns were specifically checked.
- The migration applies cleanly to a local dev database and the app starts and seeds data.
