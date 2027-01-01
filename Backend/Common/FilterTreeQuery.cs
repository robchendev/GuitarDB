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
  public Func<DataContext, LambdaExpression>? ContextSelector { get; init; }
  public LambdaExpression? Collection { get; init; }
  public bool Numeric { get; init; }
  public bool ContainsValue { get; init; }
  public bool EqualityOnly { get; init; }

  public bool IsValid(FilterCondition condition)
    => (condition.ChoiceOperator is null || condition.Field == "tagId" && condition.Comparison == "eq"
        && condition.ChoiceOperator is FilterOperator.And or FilterOperator.Or)
      && (EqualityOnly ? condition.Comparison == "eq" && ReadValue(condition.Value) is not null
      : (condition.Comparison is "eq" or "ne" || Numeric && condition.Comparison is "gt" or "gte" or "lt" or "lte")
        && ReadValue(condition.Value) is not null);
}

internal static class FilterTreeQuery
{
  public static FilterRule ById(string column) => new(ReadId, column);

  public static FilterRule ByCountry() => new(value =>
    value.ValueKind == JsonValueKind.String && value.GetString() is { Length: 2 } code && code.All(char.IsAsciiLetter)
      ? code : null, "country_id");

  public static FilterRule ByGuitaristLink(string table) => table switch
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

  public static FilterRule SoundProfile() => new(value => SoundProfileFilter.Read(value)) { EqualityOnly = true };

  public static FilterRule ReviewCount() => Number("", integer: true) with
  {
    ContextSelector = context => (Expression<Func<Guitar, int>>)(guitar => context.GuitarReviews.Count(review => review.GuitarId == guitar.Id && !review.IsHidden))
  };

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
    => new(read) { Collection = collection, Selector = selector };

  public static IQueryable<TEntity> ApplyScalarFilters<TEntity>(DataContext context,
    DirectorySearchParams<TEntity> parameters, string? normalizedName)
    where TEntity : class, IHasId
  {
    IQueryable<TEntity> query = context.Set<TEntity>();
    var entity = Expression.Parameter(typeof(TEntity), "entity");
    var rootContext = FilterContext.For(typeof(TEntity));
    if (parameters.Filters is { } group)
    {
      if (!rootContext.IsValid(group))
        throw new InvalidOperationException("Entity filter must be validated before building its query.");
      if (Build(group, rootContext, entity) is { } predicate)
        query = query.Where(Expression.Lambda<Func<TEntity, bool>>(predicate, entity));
    }
    if (parameters.Id is int id)
      query = query.Where(entry => entry.Id == id);
    if (normalizedName is not null)
      query = query.Where(entry => EF.Property<string>(entry, "NormalizedName").Contains(normalizedName));
    return query;

    Expression? Build(FilterGroup filters, FilterContext filterContext, Expression target)
    {
      var predicate = Combine(filters.Items.Select(node => BindNode(node, filterContext, target)).OfType<Expression>(), filters.Operator);
      return filters.Excluded && predicate is not null ? Expression.Not(predicate) : predicate;
    }

    Expression? BindNode(FilterNode node, FilterContext filterContext, Expression target) => node switch
    {
      FilterGroup subgroup => Build(subgroup, filterContext, target),
      FilterCondition condition => Bind(condition, filterContext, target),
      FilterScope scope => BindScope(scope, filterContext, target),
      _ => throw new InvalidOperationException("Unsupported entity filter node.")
    };

    Expression? BindScope(FilterScope scope, FilterContext filterContext, Expression target)
    {
      var relationship = filterContext.Relationships[scope.Field];
      var relatedContext = FilterContext.For(relationship.EntityType, nested: true);
      Expression match;
      if (relationship.Collection is { } collection)
      {
        var link = Expression.Parameter(relationship.Selector.Parameters[0].Type, "link");
        var related = new ReplaceParameter(relationship.Selector.Parameters[0], link).Visit(relationship.Selector.Body)!;
        var predicate = Build(scope.Value, relatedContext, related);
        if (predicate is null) return null;
        predicate = Exists(related, predicate);
        match = Expression.Call(typeof(Enumerable), nameof(Enumerable.Any), [link.Type],
          new ReplaceParameter(collection.Parameters[0], target).Visit(collection.Body)!,
          Expression.Lambda(predicate, link));
      }
      else
      {
        var related = new ReplaceParameter(relationship.Selector.Parameters[0], target).Visit(relationship.Selector.Body)!;
        var predicate = Build(scope.Value, relatedContext, related);
        if (predicate is null) return null;
        match = Exists(related, predicate);
      }
      return scope.Comparison == "ne" ? Expression.Not(match) : match;
    }

    Expression Exists(Expression related, Expression predicate)
      => Expression.AndAlso(Expression.NotEqual(related, Expression.Constant(null, related.Type)), predicate);

    Expression Bind(FilterCondition condition, FilterContext filterContext, Expression target)
    {
      if (!filterContext.Fields.TryGetValue(condition.Field, out var rule) || !rule.IsValid(condition))
        throw new InvalidOperationException("Entity filter must be validated before building its query.");
      if (rule.ReadValue(condition.Value) is SoundProfileFilter profile)
        return SoundProfileQuery.MatchProfile(profile, target);
      if (rule.Collection is not null)
      {
        var related = Expression.Parameter(rule.Selector!.Parameters[0].Type, "related");
        var positive = condition.Comparison == "ne" ? "eq" : condition.Comparison;
        var match = Any(rule, target, related, Compare(condition with { Comparison = positive }, rule, related));
        return condition.Comparison == "ne" ? Expression.Not(match) : match;
      }
      return Compare(condition, rule, target);
    }

    Expression Compare(FilterCondition condition, FilterRule rule, Expression target)
    {
      var property = (rule.ContextSelector?.Invoke(context) ?? rule.Selector) is { } selector
        ? new ReplaceParameter(selector.Parameters[0], target).Visit(selector.Body)!
        : Expression.Property(target, context.Model.FindEntityType(target.Type)!.GetProperties()
          .Single(property => property.GetColumnName() == rule.Column).Name);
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

    Expression Any(FilterRule rule, Expression target, ParameterExpression related, Expression predicate)
      => Expression.Call(typeof(Enumerable), nameof(Enumerable.Any), [related.Type],
        new ReplaceParameter(rule.Collection!.Parameters[0], target).Visit(rule.Collection.Body)!,
        Expression.Lambda(predicate, related));
  }

  private static Expression? Combine(IEnumerable<Expression> parts, FilterOperator operation)
    => parts.Aggregate<Expression, Expression?>(null, (result, part) => result is null ? part
      : operation == FilterOperator.Or ? Expression.OrElse(result, part) : Expression.AndAlso(result, part));

  public static async Task<PagedList<TResult>> PageAsync<TEntity, TResult>(DataContext context,
    DirectorySearchParams<TEntity> parameters, string? normalizedName,
    Func<IQueryable<TEntity>, IQueryable<TResult>> project) where TEntity : class, IHasId
  {
    var query = ApplyScalarFilters(context, parameters, normalizedName);
    if (parameters.Filters?.HasPredicates != true)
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
