using System.Text;
using System.Text.Json;

namespace Backend.Common.Params;

internal static class FilterTreeEncoding
{
  private const long IntegerLimit = 69810262705;
  private const int SingleSymbolIntegerLimit = 49;
  private const int ExtendedIntegerPrefixStart = 59;
  private const int IntegerRadix = 64;
  private const int BitsPerByte = 8;
  private const int BitsPerEncodedSymbol = 6;
  private const int ComparisonCodeRadix = 8;
  private static readonly (int Prefix, long Start, int Digits)[] IntegerRanges =
    [(59, 689, 2), (60, 4785, 3), (61, 266929, 4), (62, 17044145, 5), (63, 1090785969, 6)];
  private static readonly Configuration Config = JsonSerializer.Deserialize<Configuration>(
    File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "config", "search-filter-encoding.json")),
    new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? throw new InvalidOperationException("Missing search filter encoding configuration.");
  private static readonly Dictionary<int, string> Fields = Config.Fields.ToDictionary(pair => pair.Value, pair => pair.Key);
  private static readonly Dictionary<int, string> Comparisons = Config.Comparisons.ToDictionary(pair => pair.Value, pair => pair.Key);
  private static readonly Dictionary<int, string> Traits = Config.Traits.ToDictionary(pair => pair.Value, pair => pair.Key);
  private static readonly Dictionary<int, string> Fieldsets = Config.Fieldsets.Concat(Config.Categories)
    .ToDictionary(pair => pair.Value, pair => pair.Key);
  private static readonly UTF8Encoding Utf8 = new(false, true);

  static FilterTreeEncoding()
  {
    if (Config.GroupMarkers.Values.Distinct().Count() != Config.GroupMarkers.Count
      || Config.GroupMarkers.Values.Intersect(Config.Groups.Values).Any()
      || Config.GroupMarkers.Values.Intersect(Config.Fields.Values).Any())
      throw new InvalidOperationException("Filter group markers must be distinct from group codes and field IDs.");
  }

  internal static bool IsCategory(string fieldset) => Config.Categories.ContainsKey(fieldset);
  internal static bool IsFieldset(string fieldset) => Config.Fieldsets.ContainsKey(fieldset) || IsCategory(fieldset);

  internal static FilterGroup? Decode(string encoded)
  {
    try
    {
      return new Reader(encoded).Read();
    }
    catch (FormatException)
    {
      return null;
    }
    catch (DecoderFallbackException)
    {
      return null;
    }
    catch (JsonException)
    {
      return null;
    }
  }

  private sealed class Reader(string encoded)
  {
    private int position;
    private int remaining = FilterGroup.MaxItems;

    internal FilterGroup Read()
    {
      var group = GroupNode(Integer(), 0);
      if (position != encoded.Length) throw new FormatException();
      return group;
    }

    private int Digit()
    {
      if (position == encoded.Length) throw new FormatException();
      var digit = Config.Alphabet.IndexOf(encoded[position++]);
      return digit >= 0 ? digit : throw new FormatException();
    }

    private long Integer(long maximum = IntegerLimit - 1)
    {
      var prefix = Digit();
      long value;
      if (prefix < SingleSymbolIntegerLimit) value = prefix;
      else if (prefix < ExtendedIntegerPrefixStart)
        value = SingleSymbolIntegerLimit + (prefix - SingleSymbolIntegerLimit) * IntegerRadix + Digit();
      else
      {
        var range = IntegerRanges[prefix - ExtendedIntegerPrefixStart];
        long offset = 0;
        for (var index = 0; index < range.Digits; index++) offset = offset * IntegerRadix + Digit();
        value = range.Start + offset;
      }
      return value <= maximum ? value : throw new FormatException();
    }

    private string Text()
    {
      var length = (int)Integer(encoded.Length * BitsPerEncodedSymbol / BitsPerByte);
      var symbols = (length * BitsPerByte + (BitsPerEncodedSymbol - 1)) / BitsPerEncodedSymbol;
      if (symbols > encoded.Length - position) throw new FormatException();
      var bytes = new byte[length];
      var bits = 0;
      var bitCount = 0;
      var offset = 0;
      for (var index = 0; index < symbols; index++)
      {
        bits = (bits << BitsPerEncodedSymbol) | Digit();
        bitCount += BitsPerEncodedSymbol;
        if (bitCount >= BitsPerByte)
        {
          bitCount -= BitsPerByte;
          bytes[offset++] = (byte)(bits >> bitCount);
        }
        bits &= (1 << bitCount) - 1;
      }
      if (bits != 0) throw new FormatException();
      return Utf8.GetString(bytes);
    }

    private FilterGroup GroupNode(long marker, int depth)
    {
      var excluded = marker == Config.GroupMarkers["excludedFieldset"];
      if (marker != Config.GroupMarkers["fieldset"] && !excluded)
        return Group(marker, depth);
      var id = Integer(int.MaxValue);
      if (!Fieldsets.TryGetValue((int)id, out var fieldset)) throw new FormatException();
      return Group(Integer(), depth) with { Fieldset = fieldset, Excluded = excluded };
    }

    private FilterGroup Group(long operation, int depth)
    {
      if (depth > FilterGroup.MaxGroupDepth) throw new FormatException();
      var op = Operation(operation);
      var count = Integer(remaining);
      var nodes = new List<FilterNode>();
      for (var index = 0; index < count; index++)
      {
        if (--remaining < 0) throw new FormatException();
        var id = Integer();
        if (id == Config.Groups["and"] || id == Config.Groups["or"] || Config.GroupMarkers.Values.Any(marker => marker == id))
        {
          nodes.Add(GroupNode(id, depth + 1));
          continue;
        }
        if (id > int.MaxValue || !Fields.TryGetValue((int)id, out var field)) throw new FormatException();
        var header = Integer();
        if (!Comparisons.TryGetValue((int)(header % ComparisonCodeRadix), out var comparison)) throw new FormatException();
        var type = header / ComparisonCodeRadix;
        if (type == Config.ValueTypes["choice"])
        {
          if (field != "tagId" || comparison != "eq") throw new FormatException();
          var choiceOperator = Operation(Integer());
          var choiceId = Integer(int.MaxValue);
          if (choiceId == 0) throw new FormatException();
          nodes.Add(new FilterCondition(field, JsonSerializer.SerializeToElement(choiceId), comparison, choiceOperator));
          continue;
        }
        if (type == Config.ValueTypes["scope"])
        {
          if (comparison is not ("eq" or "ne")) throw new FormatException();
          nodes.Add(new FilterScope(field, Group(Integer(), depth + 1), comparison));
          continue;
        }
        JsonElement value;
        if (type == Config.ValueTypes["soundProfile"])
        {
          if (field != "soundProfile" || comparison != "eq") throw new FormatException();
          value = Profile();
        }
        else if (type == Config.ValueTypes["unsignedInteger"]) value = JsonSerializer.SerializeToElement(Integer());
        else if (type == Config.ValueTypes["boolean"]) value = JsonSerializer.SerializeToElement(Integer(1) == 1);
        else if (type == Config.ValueTypes["country"])
          value = JsonSerializer.SerializeToElement(string.Concat(Config.Alphabet[Digit()], Config.Alphabet[Digit()]));
        else if (type == Config.ValueTypes["text"]) value = JsonSerializer.SerializeToElement(Text());
        else if (type == Config.ValueTypes["decimal"])
        {
          using var document = JsonDocument.Parse(Text());
          value = document.RootElement;
          if (value.ValueKind != JsonValueKind.Number || !value.TryGetDecimal(out var number) || number < 0)
            throw new FormatException();
          value = value.Clone();
        }
        else throw new FormatException();
        nodes.Add(new FilterCondition(field, value, comparison));
      }
      return new FilterGroup(op, nodes);
    }

    private JsonElement Profile()
    {
      var op = Operation(Integer());
      var count = Integer(SoundProfileQuery.TraitCount);
      if (count == 0) throw new FormatException();
      var selected = new HashSet<string>(StringComparer.Ordinal);
      var traits = new List<object>();
      var scale = (decimal)Math.Pow(10, SoundProfileQuery.BoundPrecision);
      for (var index = 0; index < count; index++)
      {
        var id = Integer();
        if (id > int.MaxValue || !Traits.TryGetValue((int)id, out var trait) || !selected.Add(trait)) throw new FormatException();
        var lower = Integer((long)(SoundProfileQuery.MaximumRating * scale)) / scale;
        var upper = Integer((long)(SoundProfileQuery.MaximumRating * scale)) / scale;
        if (lower > upper) throw new FormatException();
        traits.Add(new { trait, lower, upper });
      }
      return JsonSerializer.SerializeToElement(new { @operator = op == FilterOperator.And ? "and" : "or", traits });
    }

    private static FilterOperator Operation(long value)
      => value == Config.Groups["and"] ? FilterOperator.And : value == Config.Groups["or"] ? FilterOperator.Or : throw new FormatException();
  }

  private sealed record Configuration(
    string Alphabet,
    Dictionary<string, int> Groups,
    Dictionary<string, int> GroupMarkers,
    Dictionary<string, int> Comparisons,
    Dictionary<string, int> ValueTypes,
    Dictionary<string, int> Fields,
    Dictionary<string, int> Fieldsets,
    Dictionary<string, int> Categories,
    Dictionary<string, int> Traits);
}
