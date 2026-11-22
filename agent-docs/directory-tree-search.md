# Directory tree search

> **Maintenance:** Only edit this guide when you change how directory tree search works.

Each catalog directory can opt into the shared filter editor and choose which fields readers can search.

## How a search works

An **And** group requires all its conditions to match. An **Or** group requires at least one. Groups can contain other groups, so you can express a search like “match either of these countries, and also match this material.” Empty groups have no effect. If you also search by name, a result has to match both the name and the tree.

The URL stores the tree as JSON in `filters`, so you can share a search or return to it with the browser's Back button. Here's a tree before URL encoding:

```json
{
  "operator": "and",
  "items": [{ "field": "countryId", "value": "us" }]
}
```

[`EntityDirectoryPage`](../Frontend/src/components/entities/entity-directory.tsx) checks the tree against that directory's `filterFields`. If a condition is invalid, the page shows **Clear filters** and does not request results. The API checks independently and returns `400` for an invalid tree. It doesn't drop the bad condition and run a broader search. For a valid tree, the repository applies the whole filter in the database before counting or paging results.

## Add a field to a directory

1. In [`EntitySearchParams.cs`](../Backend/Common/Params/EntitySearchParams.cs), add the field to the directory's `FilterFields` map. Use `CatalogFilterQuery.ById` for a numeric catalog ID or `ByCountry` for a country ID. The rule supplies the EF Core expression that makes a record match. For a link in a collection, use `.Any(...)` to check whether the selected record is linked.
2. Add the same key and value type to `filterFields` in the frontend entity definition. Reuse `cachedFilter` if the options are already loaded by an existing query, or `relationshipFilter` for a public catalog lookup. Both are in [`filter-options.tsx`](../Frontend/src/components/catalog/filter-options.tsx). Use `quick` only when the field should appear without opening **+**.
3. Try the field on its own and in a nested And/Or search. Check that a nonmatching record stays out and that the total count reflects the filter.

## Add tree search to a new directory

1. Give the list endpoint a parameter type derived from `CatalogSearchParams<TEntity>` and define that directory's allowed fields. Pass the parameters through the controller and service to the repository. Lookup and revision endpoints don't need to change.
2. Call `ApplyCatalogFilters(parameters)` on the existing public query before projection and paging. Don't filter an already loaded page: you'll miss matches and report the wrong total.
3. Set `filterFields` on the entity definition passed to `EntityDirectoryPage`. In the list hook, accept `DirectorySearchParams`, build the request with `directorySearchQuery`, include the params in the query key, and respect the directory's `enabled` flag. The hook doesn't need its own editor or parser.

## Maintain the search contract

Keep field keys and stored values stable so saved links keep working. Numeric IDs must be positive 32-bit integers. Country filters use the catalog's two-letter ID, preserving its case. When you add a value type or change the tree limits, update both [`filter-tree.ts`](../Frontend/src/lib/catalog/filter-tree.ts) and the backend validation. The current limits are 32 nodes below the root, three levels of subgroups, and 4,096 characters of decoded JSON.

When changing URL handling, check a shared link, Back, an unsupported field, and a name search combined with the tree. If a query is slow, measure both the page and count queries on representative data before adding an index. See [#51](https://github.com/robchendev/GuitarDB/issues/51).
