using System.Diagnostics.CodeAnalysis;
using System.Text.Json;

namespace Backend.Common.Params;

public enum GuitarFilterField
{
  BrandId,
  LuthierId
}

public abstract record GuitarFilter;

public sealed record GuitarFilterCondition(GuitarFilterField Field, int Value) : GuitarFilter;

public sealed record GuitarFilterGroup(CatalogFilterMatch Match, IReadOnlyList<GuitarFilter> Items)
  : GuitarFilter, IParsable<GuitarFilterGroup>
{
  private const int MaxGroupDepth = 3;
  private const int MaxItems = 32;

  public static GuitarFilterGroup Parse(string s, IFormatProvider? provider)
    => TryParse(s, provider, out var result) ? result : throw new FormatException("Invalid guitar filter group.");

  public static bool TryParse(string? s, IFormatProvider? provider, [NotNullWhen(true)] out GuitarFilterGroup? result)
  {
    result = null;
    if (string.IsNullOrWhiteSpace(s) || s.Length > 4096)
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

  private static GuitarFilterGroup? ReadGroup(JsonElement node, int depth, ref int remaining)
  {
    if (depth > MaxGroupDepth || node.ValueKind != JsonValueKind.Object || node.GetPropertyCount() != 2
      || !node.TryGetProperty("operator", out var op) || op.ValueKind != JsonValueKind.String
      || !node.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array)
      return null;

    var match = op.GetString() switch
    {
      "and" => CatalogFilterMatch.All,
      "or" => CatalogFilterMatch.Any,
      _ => (CatalogFilterMatch?)null
    };
    if (match == null || items.GetArrayLength() > remaining)
      return null;

    var filters = new List<GuitarFilter>();
    foreach (var item in items.EnumerateArray())
    {
      if (--remaining < 0 || item.ValueKind != JsonValueKind.Object)
        return null;
      GuitarFilter? filter = item.TryGetProperty("operator", out _)
        ? ReadGroup(item, depth + 1, ref remaining)
        : ReadCondition(item);
      if (filter == null)
        return null;
      filters.Add(filter);
    }
    return new GuitarFilterGroup(match.Value, filters);
  }

  private static GuitarFilterCondition? ReadCondition(JsonElement node)
  {
    if (node.GetPropertyCount() != 2 || !node.TryGetProperty("field", out var field)
      || field.ValueKind != JsonValueKind.String || !node.TryGetProperty("value", out var value)
      || value.ValueKind != JsonValueKind.Number || !value.TryGetInt32(out var id) || id < 1)
      return null;

    var name = field.GetString();
    if (!Enum.TryParse<GuitarFilterField>(name, ignoreCase: true, out var parsed)
      || !string.Equals(name, JsonNamingPolicy.CamelCase.ConvertName(parsed.ToString()), StringComparison.Ordinal))
      return null;
    return new GuitarFilterCondition(parsed, id);
  }
}
