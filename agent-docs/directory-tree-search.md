# Directory tree search

> **Maintenance:** Only edit this guide when you change how directory tree search works.

Each directory page can use the shared filter editor and choose which fields to make searchable.

## How a search works

An **And** group requires all its conditions to match. An **Or** group requires at least one. Groups can contain other groups, so you can express a search like “match either of these countries, and also match this material.” Empty groups have no effect. If you also search by name, a result has to match both the name and the tree.

The URL stores the tree in the compact `filters` parameter, so you can share a search or return to it with the browser's Back button. Here's the tree represented by an encoded search:

```json
{
  "operator": "and",
  "items": [{ "field": "countryId", "value": "us" }]
}
```

[`EntityDirectoryPage`](../Frontend/src/components/entities/entity-directory.tsx) validates the tree against the `FilterTreeConfig` passed in `filterConfig`. An invalid condition shows **Clear filters** and stops result loading. The API independently returns `400` for invalid trees. Valid filters run in the database before counting or paging.

## Add a field to a directory

1. In [`EntitySearchParams.cs`](../Backend/Common/Params/EntitySearchParams.cs), add the field to the directory's `FilterFields` map. Use `FilterTreeQuery.ById` with the database column for a numeric ID, `ByCountry` for a country ID, or `ByGuitaristLink` for a linked guitar, brand, or luthier. Rule definitions supply database identifiers; filter values are sent as SQL parameters.
2. Define the frontend field in `Frontend/src/features/<feature>/config/<entity>-filters.ts` and include it in the directory configuration composed in `Frontend/src/app/config/search-filters.ts`. Reuse `cachedFilter` for cached options or `relationshipFilter` for public entity lookups from [`filter-options.tsx`](../Frontend/src/components/entities/filter-options.tsx). The configuration's `defaults` entries select initially shown fields; add `identity` to initialize a related scope with its identity field.
3. Try the field on its own and in a nested And/Or search. Check that a nonmatching record stays out and that the total count reflects the filter.

## Add tree search to a new directory

1. Give the list endpoint a parameter type derived from `DirectorySearchParams<TEntity>` and define that directory's allowed fields. Pass the parameters through the controller and service to the repository. Lookup and revision endpoints don't need to change.
2. Call `FilterTreeQuery.PageAsync` with the directory parameters, normalized name, and result projection. PostgreSQL evaluates the filter tree before counting and paging. EF Core loads only the selected page and does not cache a compiled query for each filter combination.
3. Define a `FilterTreeConfig` with `root`, `contexts`, `matching` and any `defaults`, then pass it as `filterConfig` to `SearchDirectoryPage`. The list hook accepts `DirectorySearchParams`, builds its request with `directorySearchQuery`, includes the parameters in its query key and respects the directory's `enabled` flag.

## Maintain the search contract

Keep field keys and stored values stable so saved links keep working. Numeric IDs must be positive 32-bit integers. Country filters use the catalog's two-letter ID, preserving its case. When you add a value type or change the tree limits, update both [`filter-tree.ts`](../Frontend/src/lib/entities/filter-tree.ts) and the backend validation. The current limits are 32 nodes below the root, three levels of subgroups, and 4,096 characters in the encoded filter value.

When changing URL handling, check a shared link, Back, an unsupported field, and a name search combined with the tree. If a query is slow, measure both the page and count queries on representative data before adding an index. See [#51](https://github.com/robchendev/GuitarDB/issues/51).
