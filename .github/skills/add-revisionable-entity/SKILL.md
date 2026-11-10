---
name: add-revisionable-entity
description: Scaffold a new "revisionable" entity for GuitarDB (entity + revision entity + EF Core configurations + repository + service + controller + DTOs), following the existing Guitar/Brand/Luthier pattern. Use this whenever adding a new top-level catalog entity that needs community revision/approval workflow (e.g. the planned Guitarist entity).
---

# Add a revisionable entity

GuitarDB's catalog entities (`Guitar`, `Brand`, `Luthier`) aren't written to directly — edits go through a parallel revision entity, approved by a moderator via a shared `RevisionMetadata` row. `RevisionService` owns the lifecycle for every entity; typed content adapters own fields that can differ completely between entities. Use `Luthier` as a small example and `Guitar` for additional relationships.

Before starting, check relevant `_plan-*.md` documents and current EF configurations. Preserve the intended identity, relationship and delete policies for the new entity rather than assuming every entity has the same rules.

## Steps

1. Define the shared live/snapshot content shape in `Backend/Entities/Abstract/Base<Name>Entity.cs`, including the entity's scalar and navigation properties. Declare navigation collections as properties with `{ get; set; } = [];` and configure their relationships explicitly.

2. Add `Backend/Entities/<Name>.cs` implementing `IHasId`, with `Id`, its own `Revisions` collection and any live back-references.

3. Add `Backend/Entities/Revision/<Name>Revision.cs` implementing `IRevisionEntity`, with a non-generated shared metadata key and a constructor requiring a positive ID. Add a nullable `<Name>Id`/`<Name>` pair linking to the live entity.

4. Add a nullable revision navigation to `Backend/Entities/Revision/RevisionMetadata.cs`.

5. Add EF configurations for the entity's agreed identity index, property limits and relationships. Follow `LuthierRevisionConfiguration.cs` for the nullable revision-to-live link with `SetNull` and the shared-key metadata link with `Cascade`. Explicitly configure every FK, including Country when applicable.

6. Register live and revision `DbSet`s in `Backend/Data/DataContext.cs`.

7. Define the entity's own read, excerpt, revision input and snapshot DTOs. Revision inputs inherit `BaseRevisionDto` for the comment; snapshot DTOs implement `IRevisionSnapshotDto` for metadata.

8. Implement `IRevisionContent<TEntity, TRevision, TInput>` under `Backend/Services/RevisionContent/`. Supply a database-queryable identity projection, submission/approval content validation, comparisons, shared-key snapshot construction/editing, live content application and the snapshot-to-live link. Do not create metadata, check lifecycle permissions/statuses, allocate versions, save or start transactions in the adapter. Keep new fields here and in explicit projections/diffs, not in `RevisionService`.

9. Register the adapter with `AddRevisionContent<TEntity, TRevision, TInput, TContent>` in `ApplicationServiceExtensions`. This supplies both the typed adapter and `IRevisionIdentitySource` for global reads. Add explicit catalog/snapshot projections and content diffs, and delegate commands to `IRevisionService`, following `LuthierService`. Controllers translate claims into `RevisionActor` and add response headers. Keep catalog query/output types out of lifecycle generics.

10. Once the code compiles, run `dotnet ef migrations add Add<Name> --project Backend` and review the migration before applying it, using the `efcore-migration-review` skill.

11. If seed data is needed, add live/revision JSON under `Backend/Data/Seed/SeedData/` and register it in `Backend/Extensions/HostExtensions.cs`.

## Done when

- The new entity follows every step above with no bare navigation fields.
- Revision commands use the shared service, and global revision reads identify the new type through its registered identity projection.
- `dotnet build` and `dotnet test` (in `Backend.Tests`) succeed.
- A migration exists and was reviewed, not just auto-applied.
