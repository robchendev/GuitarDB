# Database caching

Store frequently queried derived values on the entity they describe. Queries read those columns directly; database triggers refresh them when source rows change. A scheduled rebuild recalculates them from the authoritative source data.

EF Core handles entity mapping, application reads and writes, and migrations. PostgreSQL functions and triggers maintain the cached values; their SQL definitions are installed through EF Core migrations.

The lifecycle is:

```text
source change -> trigger -> refresh affected entities -> commit
scheduled rebuild -------> same refresh function
```

## Worked example: caching public review counts

Suppose Guitar searches need a cached `PublicReviewCount`. Its source is `guitar_reviews`, and a review contributes when `is_hidden` is false.

A Guitar with three public reviews and two hidden reviews has a count of three. Hiding one public review changes the count to two. Moving a public review to another Guitar refreshes both Guitars.

### 1. Add a database-owned field

Add the property to `Guitar`, keeping it out of content inputs and revision snapshots:

```csharp
public int PublicReviewCount { get; set; }
```

In its EF configuration, use `PropertySaveBehavior` from `Microsoft.EntityFrameworkCore.Metadata`:

```csharp
var count = builder.Property(guitar => guitar.PublicReviewCount)
  .HasDefaultValue(0).ValueGeneratedOnAddOrUpdate();
count.Metadata.SetBeforeSaveBehavior(PropertySaveBehavior.Ignore);
count.Metadata.SetAfterSaveBehavior(PropertySaveBehavior.Ignore);
```

This gives an entity without public reviews a zero count and puts the database in control of the value during ordinary entity saves.

### 2. Define the calculation and triggers

Add the integer column with a zero default in an EF Core migration. Put the following definitions in `migrationBuilder.Sql(...)`:

```sql
CREATE FUNCTION public.refresh_guitar_review_counts(affected_guitar_ids integer[])
RETURNS void LANGUAGE plpgsql VOLATILE AS $$
BEGIN
    PERFORM id FROM public.guitars
    WHERE id = ANY(affected_guitar_ids)
    ORDER BY id FOR NO KEY UPDATE;

    UPDATE public.guitars target
    SET public_review_count = counts.review_count
    FROM (
        SELECT guitar.id, count(review.id)::integer AS review_count
        FROM public.guitars guitar
        LEFT JOIN public.guitar_reviews review
            ON review.guitar_id = guitar.id AND NOT review.is_hidden
        WHERE guitar.id = ANY(affected_guitar_ids)
        GROUP BY guitar.id
    ) counts
    WHERE target.id = counts.id
      AND target.public_review_count IS DISTINCT FROM counts.review_count;
END;
$$;

CREATE FUNCTION public.guitar_reviews_refresh_counts()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE affected_ids integer[];
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id)
        INTO affected_ids FROM new_reviews;
    ELSIF TG_OP = 'DELETE' THEN
        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id)
        INTO affected_ids FROM old_reviews;
    ELSE
        SELECT array_agg(guitar_id ORDER BY guitar_id)
        INTO affected_ids
        FROM (
            SELECT guitar_id FROM old_reviews
            UNION SELECT guitar_id FROM new_reviews
        ) changed;
    END IF;
    PERFORM public.refresh_guitar_review_counts(affected_ids);
    RETURN NULL;
END;
$$;

CREATE TRIGGER guitar_reviews_insert_counts
AFTER INSERT ON public.guitar_reviews REFERENCING NEW TABLE AS new_reviews
FOR EACH STATEMENT EXECUTE FUNCTION public.guitar_reviews_refresh_counts();

CREATE TRIGGER guitar_reviews_update_counts
AFTER UPDATE ON public.guitar_reviews
REFERENCING OLD TABLE AS old_reviews NEW TABLE AS new_reviews
FOR EACH STATEMENT EXECUTE FUNCTION public.guitar_reviews_refresh_counts();

CREATE TRIGGER guitar_reviews_delete_counts
AFTER DELETE ON public.guitar_reviews REFERENCING OLD TABLE AS old_reviews
FOR EACH STATEMENT EXECUTE FUNCTION public.guitar_reviews_refresh_counts();
```

The left join produces zero after the last contributing review is removed. Transition tables collect every affected Guitar in a bulk statement. `IS DISTINCT FROM` avoids writing the Guitar when its count stays the same, such as when only a review's text changes.

### 3. Backfill and schedule rebuilding

Backfill existing Guitars in the migration by calling the same function with every ID:

```sql
SELECT public.refresh_guitar_review_counts(
    ARRAY(SELECT id FROM public.guitars ORDER BY id));
```

Use the same call in a scoped repository rebuild operation:

```csharp
await using var transaction = await context.Database.BeginTransactionAsync(
  IsolationLevel.ReadCommitted, cancellationToken);
await context.Database.ExecuteSqlRawAsync(
  "SELECT public.refresh_guitar_review_counts(ARRAY(SELECT id FROM public.guitars ORDER BY id))",
  cancellationToken);
await transaction.CommitAsync(cancellationToken);
```

Register a hosted service that calls this repository operation at startup and on a backend-configured interval. Give the setting a name such as `reviewCountFullRebuildIntervalHours`. Each run uses a fresh service scope; failures are logged and retried on the next scheduled run.

The migration's `Down` removes the triggers, trigger function, refresh function and cached column in that order.

### 4. Read the cached value

Filter and project the property through EF Core:

```csharp
var guitars = await context.Guitars
  .Where(guitar => guitar.PublicReviewCount >= minimumReviews)
  .Select(guitar => new { guitar.Id, guitar.Name, guitar.PublicReviewCount })
  .ToArrayAsync(cancellationToken);
```

Apply current access and eligibility rules in the query or service. For this example, the cached count's contribution rule is `NOT is_hidden`.

## Consistency and verification

Keep the source write and trigger refresh in the same transaction. Lock parent rows in ascending order before aggregation; `FOR NO KEY UPDATE` is compatible with foreign-key key-share locks. Full rebuilds use `READ COMMITTED` so aggregation after a lock wait observes committed changes. Serialization or deadlock retries repeat the entire transaction.

Changing a cached value advances the owning row's PostgreSQL `xmin`. Existing optimistic-concurrency checks observe that change. A refresh with identical values preserves the row version.

Verify the example with public and hidden reviews, hiding/unhiding, deletion of the last review, moving reviews between Guitars, bulk changes, concurrent writes and rollback. Compare the stored count with a raw count. Confirm that a no-op rebuild preserves the row version and that ordinary entity saves cannot overwrite the cached field.

## Adapting the pattern

For another count, change the source table and contribution rule. For averages or medians, add the corresponding fields and calculate them in the same refresh function. An empty average or median is null; its contributing count is zero. Keep one calculation shared by the triggers and scheduled rebuild.

Sound Profile is the current implementation: see its [field configuration](../Backend/Data/Configurations/GuitarConfiguration.cs), [refresh SQL](../Backend/Migrations/20261227224424_MoveSoundProfileStatisticsToGuitars.cs) and [hosted rebuild service](../Backend/Services/SoundProfileStatisticsRefreshService.cs).
