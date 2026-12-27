using System.Text.Json;

namespace Backend.Common.Params;

internal sealed record SoundProfileTraitFilter(string Trait, decimal Lower, decimal Upper);

internal sealed record SoundProfileFilter(FilterOperator Operator, IReadOnlyList<SoundProfileTraitFilter> Traits)
{
  public static SoundProfileFilter? Read(JsonElement value)
  {
    try
    {
      return ReadValue(value);
    }
    catch (InvalidOperationException)
    {
      return null;
    }
  }

  private static SoundProfileFilter? ReadValue(JsonElement value)
  {
    if (value.ValueKind != JsonValueKind.Object || value.GetPropertyCount() != 2
      || !value.TryGetProperty("operator", out var operation) || operation.ValueKind != JsonValueKind.String
      || !value.TryGetProperty("traits", out var traits) || traits.ValueKind != JsonValueKind.Array
      || traits.GetArrayLength() is < 1 or > SoundProfileQuery.TraitCount)
      return null;
    var combination = operation.GetString() switch
    {
      "and" => FilterOperator.And,
      "or" => FilterOperator.Or,
      _ => (FilterOperator?)null
    };
    if (combination == null) return null;
    var selected = new List<SoundProfileTraitFilter>();
    var keys = new HashSet<string>(StringComparer.Ordinal);
    foreach (var trait in traits.EnumerateArray())
    {
      if (trait.ValueKind != JsonValueKind.Object || trait.GetPropertyCount() != 3
        || !trait.TryGetProperty("trait", out var key) || key.ValueKind != JsonValueKind.String
        || key.GetString() is not { } name || !SoundProfileQuery.Properties.ContainsKey(name) || !keys.Add(name)
        || !trait.TryGetProperty("lower", out var lower) || !ReadBound(lower, out var minimum)
        || !trait.TryGetProperty("upper", out var upper) || !ReadBound(upper, out var maximum) || minimum > maximum)
        return null;
      selected.Add(new(name, minimum, maximum));
    }
    return new(combination.Value, selected);
  }

  private static bool ReadBound(JsonElement value, out decimal bound)
  {
    bound = 0;
    return value.ValueKind == JsonValueKind.Number && value.TryGetDecimal(out bound)
      && bound is >= SoundProfileQuery.MinimumRating and <= SoundProfileQuery.MaximumRating
      && decimal.Round(bound, SoundProfileQuery.BoundPrecision) == bound;
  }
}
