using System.Diagnostics.CodeAnalysis;
using System.Text.Json;

namespace Backend.Common.Params;

public enum FilterOperator
{
  And,
  Or
}

public abstract record FilterNode;

public sealed record FilterCondition(string Field, JsonElement Value, string Comparison) : FilterNode;

public sealed record FilterScope(string Field, FilterGroup Value, string Comparison) : FilterNode;

public sealed record FilterGroup(FilterOperator Operator, IReadOnlyList<FilterNode> Items, string? Fieldset = null)
  : FilterNode, IParsable<FilterGroup>
{
  internal const int MaxGroupDepth = 3;
  internal const int MaxItems = 32;
  internal const int MaxLength = 4096;
  internal bool HasPredicates => Items.Any(node => node is FilterCondition
    || node is FilterScope scope && scope.Value.HasPredicates
    || node is FilterGroup group && group.HasPredicates);

  public static FilterGroup Parse(string s, IFormatProvider? provider)
    => TryParse(s, provider, out var result) ? result : throw new FormatException("Invalid entity filter group.");

  public static bool TryParse(string? s, IFormatProvider? provider, [NotNullWhen(true)] out FilterGroup? result)
  {
    result = null;
    if (string.IsNullOrWhiteSpace(s) || s.Length > MaxLength)
      return false;

    result = FilterTreeEncoding.Decode(s);
    return result != null;
  }

  internal IEnumerable<FilterCondition> Conditions()
  {
    foreach (var item in Items)
    {
      if (item is FilterCondition condition)
        yield return condition;
      else if (item is FilterGroup group)
        foreach (var nested in group.Conditions())
          yield return nested;
      else if (item is FilterScope scope)
      {
        foreach (var nested in scope.Value.Conditions())
          yield return nested;
      }
    }
  }

  internal static FilterGroup ReadJson(JsonElement value)
  {
    var remaining = MaxItems;
    return Group(value, 0);

    FilterGroup Group(JsonElement element, int depth, bool scope = false)
    {
      if (depth > MaxGroupDepth || element.ValueKind != JsonValueKind.Object)
        throw new FormatException("Invalid entity filter group.");
      var properties = element.EnumerateObject().Select(property => property.Name).ToArray();
      if (properties.Distinct().Count() != properties.Length
        || properties.Any(name => name is not ("operator" or "items" or "fieldset"))
        || !element.TryGetProperty("operator", out var operation) || operation.ValueKind != JsonValueKind.String
        || !element.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array)
        throw new FormatException("Invalid entity filter group.");
      var op = operation.GetString() switch
      {
        "and" => FilterOperator.And,
        "or" => FilterOperator.Or,
        _ => throw new FormatException("Invalid filter operator.")
      };
      string? fieldset = null;
      if (element.TryGetProperty("fieldset", out var metadata))
      {
        if (scope || metadata.ValueKind != JsonValueKind.String
          || !FilterTreeEncoding.IsFieldset(metadata.GetString()!))
          throw new FormatException("Invalid filter fieldset.");
        fieldset = metadata.GetString();
      }
      var nodes = new List<FilterNode>();
      foreach (var item in items.EnumerateArray())
      {
        if (--remaining < 0 || item.ValueKind != JsonValueKind.Object)
          throw new FormatException("Invalid entity filter node.");
        if (item.TryGetProperty("operator", out _))
        {
          nodes.Add(Group(item, depth + 1));
          continue;
        }
        var names = item.EnumerateObject().Select(property => property.Name).ToArray();
        if (names.Distinct().Count() != names.Length || names.Any(name => name is not ("field" or "value" or "comparison"))
          || !item.TryGetProperty("field", out var field) || field.ValueKind != JsonValueKind.String
          || !FilterTreeEncoding.IsField(field.GetString()!)
          || !item.TryGetProperty("value", out var payload))
          throw new FormatException("Invalid filter condition.");
        var comparison = "eq";
        if (item.TryGetProperty("comparison", out var comparisonValue))
        {
          if (comparisonValue.ValueKind != JsonValueKind.String)
            throw new FormatException("Invalid filter comparison.");
          comparison = comparisonValue.GetString()!;
        }
        if (!FilterTreeEncoding.IsComparison(comparison))
          throw new FormatException("Invalid filter comparison.");
        if (field.GetString() != "soundProfile" && payload.ValueKind == JsonValueKind.Object)
        {
          if (comparison is not ("eq" or "ne"))
            throw new FormatException("Invalid scope comparison.");
          nodes.Add(new FilterScope(field.GetString()!, Group(payload, depth + 1, scope: true), comparison));
        }
        else
          nodes.Add(new FilterCondition(field.GetString()!, payload.Clone(), comparison));
      }
      return new FilterGroup(op, nodes, fieldset);
    }
  }
}
