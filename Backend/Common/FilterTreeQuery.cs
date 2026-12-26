using System.Data;
using System.Linq.Expressions;
using System.Text.Json;
using Backend.Common.Interfaces;
using Backend.Common.Params;
using Backend.Data;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Common;

internal sealed record FilterRule(Func<JsonElement, object?> ReadValue, string? Column = null)
{
  public LambdaExpression? Selector { get; init; }
  public LambdaExpression? Collection { get; init; }
  public bool Numeric { get; init; }
  public bool ContainsValue { get; init; }
  public bool Correlate { get; init; }
  public bool EqualityOnly { get; init; }

  public bool IsValid(FilterCondition condition)
    => EqualityOnly ? condition.Comparison == "eq" && ReadValue(condition.Value) is not null
      : condition.Comparison is "isNull" or "isNotNull"
      ? condition.Value.ValueKind == JsonValueKind.Null && (Column is not null || Selector is not null)
      : (condition.Comparison is "eq" or "ne" || Numeric && condition.Comparison is "gt" or "gte" or "lt" or "lte")
        && ReadValue(condition.Value) is not null;
}

internal static class FilterTreeQuery
{
  public static FilterRule ById(string column) => new(ReadId, column);

  public static FilterRule ByCountry() => new(value =>
    value.ValueKind == JsonValueKind.String && value.GetString() is { Length: 2 } code && code.All(char.IsAsciiLetter)
      ? code : null, "country_id");

  public static FilterRule ByGuitaristLink(string table, string column) => table switch
  {
    "guitarists_guitars" => Related<Guitarist, GuitaristGuitar, int>(g => g.Guitars, g => g.GuitarId, ReadId),
    "guitarists_brands" => Related<Guitarist, GuitaristBrand, int>(g => g.Brands, b => b.BrandId, ReadId),
    "guitarists_luthiers" => Related<Guitarist, GuitaristLuthier, int>(g => g.Luthiers, l => l.LuthierId, ReadId),
    _ => throw new InvalidOperationException("Unsupported guitarist relationship.")
  };

  public static FilterRule Number(string column, bool integer = false) => new(value =>
    value.ValueKind == JsonValueKind.Number
      ? integer ? value.TryGetInt32(out var count) && count >= 0 ? count : null
        : value.TryGetDecimal(out var number) && number >= 0 ? number : null
      : null, column)
  { Numeric = true };

  public static FilterRule Boolean(string column) => new(value => value.ValueKind switch
  {
    JsonValueKind.True => true,
    JsonValueKind.False => false,
    _ => (object?)null
  }, column);

  public static FilterRule Enum<TEnum>(string column) where TEnum : struct, Enum
    => new(ReadEnum<TEnum>, column);

  public static FilterRule SensingTechnology<TEntity>(Expression<Func<TEntity, Enums.PickupSensingTechnology[]?>> selector)
    => new(ReadEnum<Enums.PickupSensingTechnology>) { Selector = selector, ContainsValue = true };

  public static FilterRule PickupId() => Related<Guitar, GuitarPickup, int?>(g => g.Pickups, p => p.PickupId, ReadId);
  public static FilterRule PickupPosition() => Related<Guitar, GuitarPickup, Enums.PickupPosition?>(
    g => g.Pickups, p => p.Position, ReadEnum<Enums.PickupPosition>);
  public static FilterRule PickupBrand() => Related<Guitar, GuitarPickup, int?>(
    g => g.Pickups, p => p.Pickup!.BrandId, ReadId);
  public static FilterRule PickupCoil() => Related<Guitar, GuitarPickup, Enums.MagneticCoilConstruction?>(
    g => g.Pickups, p => p.Pickup!.MagneticCoilConstruction, ReadEnum<Enums.MagneticCoilConstruction>);
  public static FilterRule PickupPower() => Related<Guitar, GuitarPickup, Enums.PickupPowerRequirement?>(
    g => g.Pickups, p => p.Pickup!.PowerRequirement, ReadEnum<Enums.PickupPowerRequirement>);
  public static FilterRule PickupTechnology() => Related<Guitar, GuitarPickup, Enums.PickupSensingTechnology[]?>(
    g => g.Pickups, p => p.Pickup!.SensingTechnologies, ReadEnum<Enums.PickupSensingTechnology>) with
  { ContainsValue = true };

  private static FilterRule Related<TEntity, TRelated, TValue>(Expression<Func<TEntity, IEnumerable<TRelated>>> collection,
    Expression<Func<TRelated, TValue>> selector, Func<JsonElement, object?> read)
    => new(read) { Collection = collection, Selector = selector, Correlate = typeof(TRelated) == typeof(GuitarPickup) };

  public static IQueryable<TEntity> ApplyScalarFilters<TEntity>(DataContext context,
    DirectorySearchParams<TEntity> parameters, string? normalizedName)
    where TEntity : class, IHasId
  {
    IQueryable<TEntity> query = context.Set<TEntity>();
    var entity = Expression.Parameter(typeof(TEntity), "entity");
    if (parameters.Filters is { } group && Build(group, entity) is { } predicate)
      query = query.Where(Expression.Lambda<Func<TEntity, bool>>(predicate, entity));
    if (parameters.Id is int id)
      query = query.Where(entry => entry.Id == id);
    if (normalizedName is not null)
      query = query.Where(entry => EF.Property<string>(entry, "NormalizedName").Contains(normalizedName));
    return query;

    bool HasNegativeCollectionCondition(FilterNode node)
      => Conditions(node).Any(condition => parameters.FilterFields[condition.Field].Collection is not null
        && condition.Comparison is "ne" or "isNull");

    Expression? Build(FilterGroup filters, ParameterExpression target)
    {
      var parts = new List<Expression>();
      var relationships = new Dictionary<string, List<FilterNode>>();
      var anchors = filters.Items.Where(item => !HasNegativeCollectionCondition(item)).Select(Relationship).OfType<string>().ToHashSet();
      foreach (var item in filters.Items)
      {
        var relationship = Relationship(item);
        if (relationship is null && NestedRelationship(item) is { } nested && anchors.Contains(nested))
          relationship = nested;
        if (filters.Operator == FilterOperator.And && relationship is not null && target == entity && !HasNegativeCollectionCondition(item))
        {
          if (!relationships.TryGetValue(relationship, out var nodes))
            relationships[relationship] = nodes = [];
          nodes.Add(item);
        }
        else if (BindNode(item, target) is { } part)
          parts.Add(part);
      }
      foreach (var nodes in relationships.Values)
      {
        var condition = Conditions(nodes[0]).First(c => parameters.FilterFields[c.Field].Collection is not null);
        var rule = parameters.FilterFields[condition.Field];
        var related = Expression.Parameter(rule.Selector!.Parameters[0].Type, "related");
        var predicate = Build(new FilterGroup(FilterOperator.And, nodes), related)!;
        parts.Add(Any(rule, related, predicate));
      }
      return Combine(parts, filters.Operator);
    }

    Expression? BindNode(FilterNode node, ParameterExpression target) => node switch
    {
      FilterGroup subgroup => Build(subgroup, target),
      FilterCondition condition => Bind(condition, target),
      _ => throw new InvalidOperationException("Unsupported entity filter node.")
    };

    string? Relationship(FilterNode node)
    {
      var rules = Conditions(node).Select(c => parameters.FilterFields[c.Field]).ToArray();
      if (rules.Length == 0 || rules.Any(r => !r.Correlate))
        return null;
      var names = rules.Select(r => r.Collection!.Body.ToString()).Distinct().ToArray();
      return names.Length == 1 ? names[0] : null;
    }

    string? NestedRelationship(FilterNode node)
    {
      var rules = Conditions(node).Select(c => parameters.FilterFields[c.Field]).Where(r => r.Collection is not null).ToArray();
      if (rules.Length == 0 || rules.Any(r => !r.Correlate))
        return null;
      var names = rules.Select(r => r.Collection!.Body.ToString()).Distinct().ToArray();
      return names.Length == 1 ? names[0] : null;
    }

    Expression Bind(FilterCondition condition, ParameterExpression target)
    {
      if (!parameters.FilterFields.TryGetValue(condition.Field, out var rule) || !rule.IsValid(condition))
        throw new InvalidOperationException("Entity filter must be validated before building its query.");
      if (rule.Collection is not null && target == entity)
      {
        var related = Expression.Parameter(rule.Selector!.Parameters[0].Type, "related");
        // Negative collection filters exclude matching installations, including guitars with no installations.
        var positive = condition.Comparison switch { "ne" => "eq", "isNull" => "isNotNull", _ => condition.Comparison };
        var match = Any(rule, related, Compare(condition with { Comparison = positive }, rule, related));
        return condition.Comparison is "ne" or "isNull" ? Expression.Not(match) : match;
      }
      return Compare(condition, rule, target);
    }

    Expression Compare(FilterCondition condition, FilterRule rule, ParameterExpression target)
    {
      var source = rule.Collection is null ? entity : target;
      var property = rule.Selector is { } selector
        ? new ReplaceParameter(selector.Parameters[0], source).Visit(selector.Body)!
        : Expression.Property(source, context.Model.FindEntityType(typeof(TEntity))!.GetProperties()
          .Single(property => property.GetColumnName() == rule.Column).Name);
      if (condition.Comparison is "isNull" or "isNotNull")
      {
        if (property.Type.IsValueType && Nullable.GetUnderlyingType(property.Type) is null)
          return Expression.Constant(condition.Comparison == "isNotNull");
        return condition.Comparison == "isNull"
          ? Expression.Equal(property, Expression.Constant(null, property.Type))
          : Expression.NotEqual(property, Expression.Constant(null, property.Type));
      }
      var value = rule.ReadValue(condition.Value)!;
      var type = rule.ContainsValue ? property.Type.GetElementType()! : Nullable.GetUnderlyingType(property.Type) ?? property.Type;
      if (type.IsEnum) value = System.Enum.ToObject(type, value);
      else value = Convert.ChangeType(value, type, System.Globalization.CultureInfo.InvariantCulture);
      Expression<Func<object>> parameter = () => value;
      var argument = Expression.Convert(parameter.Body, type);
      if (rule.ContainsValue)
      {
        var contains = Expression.AndAlso(Expression.NotEqual(property, Expression.Constant(null, property.Type)),
          Expression.Call(typeof(Enumerable), nameof(Enumerable.Contains), [type], property, argument));
        return condition.Comparison == "ne" ? Expression.Not(contains) : contains;
      }
      var typed = Expression.Convert(argument, property.Type);
      return condition.Comparison switch
      {
        "eq" => Expression.Equal(property, typed),
        "ne" => Expression.NotEqual(property, typed),
        "gt" => Expression.GreaterThan(property, typed),
        "gte" => Expression.GreaterThanOrEqual(property, typed),
        "lt" => Expression.LessThan(property, typed),
        "lte" => Expression.LessThanOrEqual(property, typed),
        _ => throw new InvalidOperationException("Unsupported entity filter comparison.")
      };
    }

    Expression Any(FilterRule rule, ParameterExpression related, Expression predicate)
      => Expression.Call(typeof(Enumerable), nameof(Enumerable.Any), [related.Type],
        new ReplaceParameter(rule.Collection!.Parameters[0], entity).Visit(rule.Collection.Body)!,
        Expression.Lambda(predicate, related));
  }

  private static IEnumerable<FilterCondition> Conditions(FilterNode node)
    => node is FilterCondition condition ? [condition] : ((FilterGroup)node).Conditions();
  private static Expression? Combine(IEnumerable<Expression> parts, FilterOperator operation)
    => parts.Aggregate<Expression, Expression?>(null, (result, part) => result is null ? part
      : operation == FilterOperator.Or ? Expression.OrElse(result, part) : Expression.AndAlso(result, part));

  public static async Task<PagedList<TResult>> PageAsync<TEntity, TResult>(DataContext context,
    DirectorySearchParams<TEntity> parameters, string? normalizedName,
    Func<IQueryable<TEntity>, IQueryable<TResult>> project) where TEntity : class, IHasId
  {
    var query = ApplyScalarFilters(context, parameters, normalizedName);
    if (parameters.Filters?.Conditions().Any() != true)
      return await PagedList<TResult>.CreateAsync(project(query.OrderByDescending(entity => entity.Id)), parameters.Page, parameters.PageSize);
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    var page = await PagedList<TResult>.CreateAsync(project(query.OrderByDescending(entity => entity.Id)), parameters.Page, parameters.PageSize);
    await transaction.CommitAsync();
    return page;
  }

  private sealed class ReplaceParameter(ParameterExpression source, Expression target) : ExpressionVisitor
  {
    protected override Expression VisitParameter(ParameterExpression node) => node == source ? target : node;
  }

  private static object? ReadId(JsonElement value)
    => value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var id) && id > 0 ? id : null;
  private static object? ReadEnum<TEnum>(JsonElement value) where TEnum : struct, Enum
    => value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var number) && System.Enum.IsDefined(typeof(TEnum), number)
      ? number : null;
}
