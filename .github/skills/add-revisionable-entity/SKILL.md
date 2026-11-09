---
name: add-revisionable-entity
description: Scaffold a new "revisionable" entity for GuitarDB (entity + revision entity + EF Core configurations + repository + service + controller + DTOs), following the existing Guitar/Brand/Luthier pattern. Use this whenever adding a new top-level catalog entity that needs community revision/approval workflow (e.g. the planned Guitarist entity).
---

# Add a revisionable entity

GuitarDB's catalog entities (`Guitar`, `Brand`, `Luthier`) aren't written to directly — edits go through a parallel "Revision" entity, approved by a moderator via a shared `RevisionMetadata` row. Every revisionable entity needs the same ~8 pieces. This skill lists them in order, using `Luthier` as the simplest reference example (prefer it over `Guitar`, which has many extra material/construction columns that aren't part of the core pattern).

Before starting, re-read `_plan-efcore-configuration-fixes.md` at the repo root if it still exists — it documents known bugs in the existing pattern (e.g. navigation collections declared as fields instead of properties) that must **not** be copied into the new entity.

## Steps

1. **Base entity shape** (`Backend/Entities/Abstract/Base<Name>Entity.cs`): an abstract class with the shared scalar/navigation properties (`Name`, `Description`, any FK + navigation properties). All navigation collection properties must use `{ get; set; } = [];` — never a bare field — or EF Core will silently ignore them.

2. **Entity** (`Backend/Entities/<Name>.cs`): `public class <Name> : Base<Name>Entity, IHasId`, adding `Id`, a `Revisions` collection (`ICollection<<Name>Revision> Revisions { get; set; } = [];`), and any other real back-references (as real properties, not fields).

3. **Revision entity** (`Backend/Entities/Revision/<Name>Revision.cs`): `public class <Name>Revision : Base<Name>Entity, IRevisionEntity`, with `Id` using `[DatabaseGenerated(DatabaseGeneratedOption.None)]` and a constructor taking the id (it's shared with `RevisionMetadata`'s id — see `GuitarRevision.cs` for the exact pattern), plus a nullable `<Name>Id`/`<Name>` pair pointing back at the live entity.

4. **Wire the new revision into `RevisionMetadata`** (`Backend/Entities/Revision/RevisionMetadata.cs`): add a nullable `<Name>Revision? <Name>Revision { get; set; }` navigation property alongside the existing ones.

5. **EF Core configurations** (`Backend/Data/Configurations/<Name>Configuration.cs` and `Backend/Data/Configurations/Revision/<Name>RevisionConfiguration.cs`): mirror `LuthierConfiguration.cs` and `LuthierRevisionConfiguration.cs` exactly — composite unique index, max-length properties, the revision's `HasOne(...).WithMany(e => e.Revisions)`, and the 1:1 `HasOne(...).WithOne(rm => rm.<Name>Revision).HasForeignKey<<Name>Revision>(r => r.Id).OnDelete(DeleteBehavior.Cascade)` link to `RevisionMetadata`. Explicitly configure any FK relationship (e.g. to `Country`) — don't rely on EF Core convention to infer it.

6. **Register the `DbSet`s** in `Backend/Data/DataContext.cs` (both the entity and its revision), under the existing "revisionable entities" / "revision system" comments.

7. **DTOs** (`Backend/DTOs/Abstract/Base<Name>Dto.cs`, `<Name>Dto.cs`, `<Name>ExcerptDto.cs`, `<Name>CreateRevisionDto.cs`, `<Name>RevisionSnapshotDto.cs`) — mirror the Luthier DTO set. Spell "Excerpt" correctly (an existing typo — `LuthierExerptDto`/`CountryExerptDto` — should NOT be copied into new code; see `_plan-efcore-configuration-fixes.md`).

8. **Repository, Service, Controller**: mirror `LuthierRepository.cs`/`ILuthierRepository`, `LuthierService.cs`, and `LuthiersController.cs`. If issue #21 (generic `RevisionableRepository`/`RevisionableService` base class) has already landed, inherit from the generic base instead of hand-writing these from scratch — check whether that refactor exists before duplicating the old per-entity pattern.

9. **Migration**: after everything compiles, run `dotnet ef migrations add Add<Name> --project Backend` and review the generated migration before applying it (see the `efcore-migration-review` skill).

10. **Seed data** (optional but consistent with existing entities): add a `<Name>s.json` / `<Name>Revisions.json` under `Backend/Data/Seed/SeedData/` and register them in `Backend/Extensions/HostExtensions.cs`.

## Done when

- The new entity follows every step above with no bare navigation fields.
- `dotnet build` and `dotnet test` (in `Backend.Tests`) succeed.
- A migration exists and was reviewed, not just auto-applied.
