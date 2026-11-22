using System.Diagnostics.CodeAnalysis;
using System.Text.Json;

namespace Backend.Common.Params;

public enum CatalogFilterOperator
{
  And,
  Or
}

public abstract record CatalogFilter;

public sealed record CatalogFilterCondition(string Field, JsonElement Value) : CatalogFilter;

public sealed record CatalogFilterGroup(CatalogFilterOperator Operator, IReadOnlyList<CatalogFilter> Items)
  : CatalogFilter, IParsable<CatalogFilterGroup>
{
  private const int MaxGroupDepth = 3;
  private const int MaxItems = 32;
  internal const int MaxLength = 4096;

  public static CatalogFilterGroup Parse(string s, IFormatProvider? provider)
    => TryParse(s, provider, out var result) ? result : throw new FormatException("Invalid catalog filter group.");

  public static bool TryParse(string? s, IFormatProvider? provider, [NotNullWhen(true)] out CatalogFilterGroup? result)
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

  internal IEnumerable<CatalogFilterCondition> Conditions()
  {
    foreach (var item in Items)
    {
      if (item is CatalogFilterCondition condition)
        yield return condition;
      else if (item is CatalogFilterGroup group)
        foreach (var nested in group.Conditions())
          yield return nested;
    }
  }

  private static CatalogFilterGroup? ReadGroup(JsonElement node, int depth, ref int remaining)
  {
    if (depth > MaxGroupDepth || node.ValueKind != JsonValueKind.Object || node.GetPropertyCount() != 2
      || !node.TryGetProperty("operator", out var op) || op.ValueKind != JsonValueKind.String
      || !node.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array)
      return null;

    var operation = op.GetString() switch
    {
      "and" => CatalogFilterOperator.And,
      "or" => CatalogFilterOperator.Or,
      _ => (CatalogFilterOperator?)null
    };
    if (operation == null || items.GetArrayLength() > remaining)
      return null;

    var filters = new List<CatalogFilter>();
    foreach (var item in items.EnumerateArray())
    {
      if (--remaining < 0 || item.ValueKind != JsonValueKind.Object)
        return null;
      CatalogFilter? filter = item.TryGetProperty("operator", out _)
        ? ReadGroup(item, depth + 1, ref remaining)
        : ReadCondition(item);
      if (filter == null)
        return null;
      filters.Add(filter);
    }
    return new CatalogFilterGroup(operation.Value, filters);
  }

  private static CatalogFilterCondition? ReadCondition(JsonElement node)
  {
    if (node.GetPropertyCount() != 2 || !node.TryGetProperty("field", out var field)
      || field.ValueKind != JsonValueKind.String || field.GetString() is not { Length: > 0 } name
      || !node.TryGetProperty("value", out var value)
      || value.ValueKind is not (JsonValueKind.Number or JsonValueKind.String))
      return null;
    return new CatalogFilterCondition(name, value.Clone());
  }
}
