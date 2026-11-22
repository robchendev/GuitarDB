using System.Linq.Expressions;
using System.Text.Json;
using Backend.Common.Params;
using Microsoft.EntityFrameworkCore.Query;

namespace Backend.Common;

internal delegate Expression<Func<TEntity, bool>>? CatalogFilterRule<TEntity>(JsonElement value);

internal static class CatalogFilterQuery
{
  public static CatalogFilterRule<TEntity> ById<TEntity>(Func<int, Expression<Func<TEntity, bool>>> match)
    => value => value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var id) && id > 0
      ? match(id)
      : null;

  public static CatalogFilterRule<TEntity> ByCountry<TEntity>(Func<string, Expression<Func<TEntity, bool>>> match)
    => value => value.ValueKind == JsonValueKind.String && value.GetString() is { Length: 2 } code
      && code.All(char.IsAsciiLetter)
      ? match(code)
      : null;

  public static IQueryable<TEntity> ApplyCatalogFilters<TEntity>(this IQueryable<TEntity> query, CatalogSearchParams<TEntity> parameters)
  {
    if (parameters.Filters is not { } group)
      return query;

    var entity = Expression.Parameter(typeof(TEntity));
    var predicate = Build(group, parameters.FilterFields, entity);
    return predicate is null ? query : query.Where(Expression.Lambda<Func<TEntity, bool>>(predicate, entity));
  }

  private static Expression? Build<TEntity>(CatalogFilterGroup group,
    IReadOnlyDictionary<string, CatalogFilterRule<TEntity>> fields, ParameterExpression entity)
  {
    Expression? combined = null;
    foreach (var item in group.Items)
    {
      var expression = item switch
      {
        CatalogFilterGroup subgroup => Build(subgroup, fields, entity),
        CatalogFilterCondition condition => Bind(condition, fields, entity),
        _ => throw new InvalidOperationException("Unsupported catalog filter node.")
      };
      if (expression is null)
        continue;
      combined = combined is null ? expression : group.Operator == CatalogFilterOperator.Or
        ? Expression.OrElse(combined, expression)
        : Expression.AndAlso(combined, expression);
    }
    return combined;
  }

  private static Expression Bind<TEntity>(CatalogFilterCondition condition,
    IReadOnlyDictionary<string, CatalogFilterRule<TEntity>> fields, ParameterExpression entity)
  {
    if (!fields.TryGetValue(condition.Field, out var rule) || rule(condition.Value) is not { } predicate)
      throw new InvalidOperationException("Catalog filter must be validated before building its query.");

    return ReplacingExpressionVisitor.Replace(predicate.Parameters[0], entity, predicate.Body);
  }
}
