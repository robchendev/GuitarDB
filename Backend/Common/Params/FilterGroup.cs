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

public sealed record FilterGroup(FilterOperator Operator, IReadOnlyList<FilterNode> Items)
  : FilterNode, IParsable<FilterGroup>
{
  private const int MaxGroupDepth = 3;
  private const int MaxItems = 32;
  internal const int MaxLength = 4096;

  public static FilterGroup Parse(string s, IFormatProvider? provider)
    => TryParse(s, provider, out var result) ? result : throw new FormatException("Invalid entity filter group.");

  public static bool TryParse(string? s, IFormatProvider? provider, [NotNullWhen(true)] out FilterGroup? result)
  {
    result = null;
    if (string.IsNullOrWhiteSpace(s) || s.Length > MaxLength)
      return false;

    try
    {
      using var document = JsonDocument.Parse(s, new JsonDocumentOptions { MaxDepth = 12 });
      var remaining = MaxItems;
      result = ReadGroup(document.RootElement, 0, ref remaining);
      return result != null;
    }
    catch (JsonException)
    {
      return false;
    }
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
    }
  }

  private static FilterGroup? ReadGroup(JsonElement node, int depth, ref int remaining)
  {
    if (depth > MaxGroupDepth || node.ValueKind != JsonValueKind.Object || node.GetPropertyCount() != 2
      || !TryReadProperty(node, "operator", out var op) || !TryReadString(op, out var operatorName)
      || !TryReadProperty(node, "items", out var items) || items.ValueKind != JsonValueKind.Array)
      return null;

    var operation = operatorName switch
    {
      "and" => FilterOperator.And,
      "or" => FilterOperator.Or,
      _ => (FilterOperator?)null
    };
    if (operation == null || items.GetArrayLength() > remaining)
      return null;

    var filters = new List<FilterNode>();
    foreach (var item in items.EnumerateArray())
    {
      if (--remaining < 0 || item.ValueKind != JsonValueKind.Object)
        return null;
      FilterNode? filter = TryReadProperty(item, "field", out _)
        ? ReadCondition(item)
        : ReadGroup(item, depth + 1, ref remaining);
      if (filter == null)
        return null;
      filters.Add(filter);
    }
    return new FilterGroup(operation.Value, filters);
  }

  private static FilterCondition? ReadCondition(JsonElement node)
  {
    if (node.GetPropertyCount() is not (2 or 3) || !TryReadProperty(node, "field", out var field)
      || !TryReadString(field, out var name) || name.Length == 0
      || !TryReadProperty(node, "value", out var value)
      || value.ValueKind is not (JsonValueKind.Number or JsonValueKind.String or JsonValueKind.True or JsonValueKind.False or JsonValueKind.Object)
      || (value.ValueKind == JsonValueKind.Object && name != "soundProfile")
      || (name == "soundProfile" && node.GetPropertyCount() != 2)
      || (value.ValueKind == JsonValueKind.String && !TryReadString(value, out _)))
      return null;
    var comparison = "eq";
    if (node.GetPropertyCount() == 3 && (!TryReadProperty(node, "comparison", out var operation)
      || !TryReadString(operation, out comparison)
      || comparison is not ("eq" or "ne" or "gt" or "gte" or "lt" or "lte")))
      return null;
    return new FilterCondition(name, value.Clone(), comparison);
  }

  // JsonDocument accepts some Unicode escapes that its property and value readers cannot decode.
  private static bool TryReadProperty(JsonElement node, string name, out JsonElement value)
  {
    try
    {
      return node.TryGetProperty(name, out value);
    }
    catch (InvalidOperationException)
    {
      value = default;
      return false;
    }
  }

  private static bool TryReadString(JsonElement element, [NotNullWhen(true)] out string? value)
  {
    value = null;
    if (element.ValueKind != JsonValueKind.String)
      return false;

    try
    {
      value = element.GetString();
      return value != null;
    }
    catch (InvalidOperationException)
    {
      return false;
    }
  }
}
