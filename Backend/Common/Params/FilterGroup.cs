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
  internal const int MaxGroupDepth = 3;
  internal const int MaxItems = 32;
  internal const int MaxLength = 4096;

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
    }
  }

}
