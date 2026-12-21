using System.Data;
using System.Data.Common;
using System.Linq.Expressions;
using System.Text.Json;
using Backend.Common.Interfaces;
using Backend.Common.Params;
using Backend.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Backend.Common;

internal sealed record FilterRule(string Predicate, Func<JsonElement, object?> ReadValue, string? Column = null);

internal static class FilterTreeQuery
{
  public static FilterRule ById(string column) => new($"entry.{column} = {{value}}", ReadId, column);

  public static FilterRule ByCountry() => new("entry.country_id = {value}",
    value => value.ValueKind == JsonValueKind.String && value.GetString() is { Length: 2 } code && code.All(char.IsAsciiLetter)
      ? code : null, "country_id");

  public static FilterRule ByGuitaristLink(string table, string column)
    => new($"EXISTS (SELECT 1 FROM {table} AS link WHERE link.guitarist_id = entry.id AND link.{column} = {{value}})", ReadId);

  public static IQueryable<TEntity> ApplyScalarFilters<TEntity>(DataContext context,
    DirectorySearchParams<TEntity> parameters, string? normalizedName)
    where TEntity : class, IHasId
  {
    IQueryable<TEntity> query = context.Set<TEntity>();
    var entity = Expression.Parameter(typeof(TEntity), "entity");
    if (parameters.Filters is { } group && Build(group) is { } predicate)
      query = query.Where(Expression.Lambda<Func<TEntity, bool>>(predicate, entity));
    if (parameters.Id is int id)
      query = query.Where(entry => entry.Id == id);
    if (normalizedName is not null)
      query = query.Where(entry => EF.Property<string>(entry, "NormalizedName").Contains(normalizedName));
    return query;

    Expression? Build(FilterGroup filters)
    {
      Expression? result = null;
      foreach (var item in filters.Items)
      {
        var part = item switch
        {
          FilterGroup subgroup => Build(subgroup),
          FilterCondition condition => Bind(condition),
          _ => throw new InvalidOperationException("Unsupported entity filter node.")
        };
        if (part is null)
          continue;
        result = result is null ? part : filters.Operator == FilterOperator.Or
          ? Expression.OrElse(result, part) : Expression.AndAlso(result, part);
      }
      return result;
    }

    Expression Bind(FilterCondition condition)
    {
      if (!parameters.FilterFields.TryGetValue(condition.Field, out var rule) || rule.ReadValue(condition.Value) is not { } value)
        throw new InvalidOperationException("Entity filter must be validated before building its query.");
      if (rule.Column is null)
        throw new InvalidOperationException("The entity filter does not target a scalar property.");
      var property = context.Model.FindEntityType(typeof(TEntity))!.GetProperties()
        .Single(property => property.GetColumnName() == rule.Column);
      Expression<Func<object>> parameter = () => value;
      return Expression.Equal(Expression.Property(entity, property.Name), Expression.Convert(parameter.Body, property.ClrType));
    }
  }

  public static Task<PagedList<TResult>> PageAsync<TEntity, TResult>(DataContext context, DirectorySearchParams<TEntity> parameters,
    string? normalizedName, Func<IQueryable<TEntity>, IQueryable<TResult>> project)
    where TEntity : class, IHasId
  {
    if (parameters.Filters is { } group && group.Conditions().Any())
      return FilteredPageAsync(context, parameters, normalizedName, project);

    IQueryable<TEntity> query = context.Set<TEntity>();
    if (parameters.Id is int id)
      query = query.Where(entity => entity.Id == id);
    if (normalizedName is not null)
      query = query.Where(entity => EF.Property<string>(entity, "NormalizedName").Contains(normalizedName));
    return PagedList<TResult>.CreateAsync(project(query.OrderByDescending(entity => entity.Id)), parameters.Page, parameters.PageSize);
  }

  private static async Task<PagedList<TResult>> FilteredPageAsync<TEntity, TResult>(DataContext context,
    DirectorySearchParams<TEntity> parameters, string? normalizedName,
    Func<IQueryable<TEntity>, IQueryable<TResult>> project)
    where TEntity : class, IHasId
  {
    ArgumentOutOfRangeException.ThrowIfLessThan(parameters.Page, 1);
    ArgumentOutOfRangeException.ThrowIfLessThan(parameters.PageSize, 1);

    // Keep the count, page IDs, and projected rows on one database snapshot.
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    await using var command = context.Database.GetDbConnection().CreateCommand();
    command.Transaction = transaction.GetDbTransaction();
    if (context.Database.GetCommandTimeout() is int timeout)
      command.CommandTimeout = timeout;

    // Only rule-defined SQL and parameter positions are composed here. No user values become SQL text.
    var predicate = Predicate(parameters, normalizedName, command);
    var offset = AddParameter(command, ((long)parameters.Page - 1) * parameters.PageSize);
    var limit = AddParameter(command, parameters.PageSize);
    var table = parameters.DirectoryName;
    command.CommandText = $"""
      SELECT totals.total, page.id
      FROM (SELECT count(*)::int AS total FROM {table} AS entry WHERE {predicate}) AS totals
      LEFT JOIN LATERAL (
        SELECT entry.id FROM {table} AS entry
        WHERE {predicate} AND {offset} < totals.total
        ORDER BY entry.id DESC LIMIT {limit} OFFSET {offset}
      ) AS page ON true
      """;

    var ids = new List<int>();
    int count;
    await using (var reader = await command.ExecuteReaderAsync())
    {
      if (!await reader.ReadAsync())
        throw new InvalidOperationException("The filtered count query did not return a row.");
      count = reader.GetInt32(0);
      do
      {
        if (!reader.IsDBNull(1))
          ids.Add(reader.GetInt32(1));
      }
      while (await reader.ReadAsync());
    }

    // EF only compiles the fixed projection by page IDs, never the dynamic filter.
    var pageIds = ids.ToArray();
    var items = pageIds.Length == 0 ? [] : await project(context.Set<TEntity>()
      .Where(entity => pageIds.Contains(entity.Id)).OrderByDescending(entity => entity.Id)).ToListAsync();
    await transaction.CommitAsync();
    return new PagedList<TResult>(items, count, parameters.Page, parameters.PageSize);
  }

  private static string? Build(FilterGroup group, IReadOnlyDictionary<string, FilterRule> fields, DbCommand command)
  {
    var parts = group.Items.Select(item => item switch
    {
      FilterGroup subgroup => Build(subgroup, fields, command),
      FilterCondition condition => Bind(condition, fields, command),
      _ => throw new InvalidOperationException("Unsupported entity filter node.")
    }).OfType<string>().ToArray();
    return parts.Length == 0 ? null : $"({string.Join(group.Operator == FilterOperator.Or ? " OR " : " AND ", parts)})";
  }

  private static string Bind(FilterCondition condition, IReadOnlyDictionary<string, FilterRule> fields, DbCommand command)
  {
    if (!fields.TryGetValue(condition.Field, out var rule) || rule.ReadValue(condition.Value) is not { } value)
      throw new InvalidOperationException("Entity filter must be validated before building its query.");
    return rule.Predicate.Replace("{value}", AddParameter(command, value), StringComparison.Ordinal);
  }

  internal static string Predicate<TEntity>(DirectorySearchParams<TEntity> parameters, string? normalizedName, DbCommand command)
  {
    var predicate = parameters.Filters is { } group ? Build(group, parameters.FilterFields, command) ?? "true" : "true";
    if (parameters.Id is int id)
      predicate += $" AND entry.id = {AddParameter(command, id)}";
    if (normalizedName is not null)
    {
      var pattern = "%" + normalizedName.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
      predicate += $" AND entry.normalized_name LIKE {AddParameter(command, pattern)} ESCAPE chr(92)";
    }
    return predicate;
  }

  internal static string AddParameter(DbCommand command, object value)
  {
    var parameter = command.CreateParameter();
    parameter.Value = value;
    command.Parameters.Add(parameter);
    return $"${command.Parameters.Count}";
  }

  private static object? ReadId(JsonElement value)
    => value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var id) && id > 0 ? id : null;
}
