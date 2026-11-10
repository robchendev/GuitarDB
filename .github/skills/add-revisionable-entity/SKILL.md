---
name: add-revisionable-entity
description: Use when adding a catalog entity with revision submission and approval.
---

# Add a revisionable entity

Check available plans in `~/git/plans` and EF configurations. Follow `Luthier` for a small example and `Guitar` for additional relationships. Preserve the entity's agreed identity and delete policies.

## Steps

1. Define live/snapshot content in `Backend/Entities/Abstract/Base<Name>Entity.cs`. Declare navigation collections as properties and configure relationships explicitly.

2. Add the live entity implementing `IHasId`, with its own `Revisions` collection.

3. Add the snapshot implementing `IRevisionEntity`, with a non-generated shared metadata key, a positive-ID constructor and a nullable live-entity link.

4. Add its nullable navigation to `RevisionMetadata`. Configure the shared-key link with `Cascade`, the nullable live link with `SetNull`, and the entity's property limits, indexes and other FKs.

5. Register both `DbSet`s in `DataContext`.

6. Define read, excerpt, input and snapshot DTOs. Inherit revision inputs from `BaseRevisionDto`; implement `IRevisionSnapshotDto` on snapshots.

7. Implement `IRevisionContent<TEntity, TRevision, TInput>` under `Backend/Services/RevisionContent/`: queryable identity, submission/approval validation, comparisons, snapshot creation/editing and live content application/linking. Do not manage metadata, permissions, status, versions, saves or transactions in adapters.

8. Register the adapter with `AddRevisionContent<TEntity, TRevision, TInput, TContent>`. Implement entity-specific catalog/snapshot queries and diffs; delegate commands to `IRevisionService`. Handle `RevisionActor` and HTTP headers in controllers. Keep catalog query/output types out of lifecycle generics.

9. Run `dotnet ef migrations add Add<Name> --project Backend`; review it with `efcore-migration-review` before applying.

10. Add seed JSON under `Backend/Data/Seed/SeedData/` and register it in `HostExtensions` if needed.

## Verify

Run `dotnet build` and `dotnet test` in `Backend.Tests`.
