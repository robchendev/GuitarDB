using System.Text;
using System.Text.Json;

namespace Backend.Tests.Integration;

internal static class CompactFilters
{
  private static readonly JsonElement Configuration = JsonSerializer.Deserialize<JsonElement>(
    File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "config", "search-filter-encoding.json")));
  private static readonly string Alphabet = Configuration.GetProperty("alphabet").GetString()!;

  public static string Encode(object filters) => Node(JsonSerializer.SerializeToElement(filters));

  private static int Id(string section, string key) => Configuration.GetProperty(section).GetProperty(key).GetInt32();

  private static int FieldsetId(string key)
    => Configuration.GetProperty("fieldsets").TryGetProperty(key, out var id)
      ? id.GetInt32() : Id("categories", key);

  private static string Node(JsonElement node)
  {
    if (node.TryGetProperty("operator", out var operation))
      return (node.TryGetProperty("fieldset", out var fieldset)
        ? Integer(Id("groupMarkers", node.TryGetProperty("excluded", out var excluded) && excluded.GetBoolean()
          ? "excludedFieldset" : "fieldset")) + Integer(FieldsetId(fieldset.GetString()!)) : "")
        + Integer(Id("groups", operation.GetString()!)) + Integer(node.GetProperty("items").GetArrayLength())
        + string.Concat(node.GetProperty("items").EnumerateArray().Select(Node));
    var field = node.GetProperty("field").GetString()!;
    var value = node.GetProperty("value");
    var comparison = node.TryGetProperty("comparison", out var op) ? op.GetString()! : "eq";
    string type, payload;
    if (node.TryGetProperty("choiceOperator", out var choiceOperator))
    {
      type = "choice";
      payload = Integer(Id("groups", choiceOperator.GetString()!)) + Integer(value.GetInt32());
    }
    else if (field == "soundProfile")
    {
      type = "soundProfile";
      payload = Integer(Id("groups", value.GetProperty("operator").GetString()!)) + Integer(value.GetProperty("traits").GetArrayLength());
      foreach (var trait in value.GetProperty("traits").EnumerateArray())
        payload += Integer(Id("traits", trait.GetProperty("trait").GetString()!))
          + Integer((long)(trait.GetProperty("lower").GetDecimal() * 1000))
          + Integer((long)(trait.GetProperty("upper").GetDecimal() * 1000));
    }
    else if (value.ValueKind == JsonValueKind.Object)
    {
      type = "scope";
      payload = Node(value);
    }
    else if (value.ValueKind is JsonValueKind.True or JsonValueKind.False)
    {
      type = "boolean";
      payload = Integer(value.GetBoolean() ? 1 : 0);
    }
    else if (value.ValueKind == JsonValueKind.String)
    {
      type = field == "countryId" ? "country" : "text";
      payload = type == "country" ? value.GetString()! : Text(value.GetString()!);
    }
    else if (value.ValueKind == JsonValueKind.Number && value.TryGetInt64(out var integer) && integer >= 0 && integer < 69810262705)
    {
      type = "unsignedInteger";
      payload = Integer(integer);
    }
    else
    {
      type = "decimal";
      payload = Text(value.GetRawText());
    }
    return Integer(Id("fields", field)) + Integer(Id("comparisons", comparison) + 8 * Id("valueTypes", type)) + payload;
  }

  private static string Text(string text)
  {
    var bytes = Encoding.UTF8.GetBytes(text);
    var value = Convert.ToBase64String(bytes).TrimEnd('=');
    const string standard = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    return Integer(bytes.Length) + string.Concat(value.Select(character => Alphabet[standard.IndexOf(character)]));
  }

  private static string Integer(long value)
  {
    if (value < 49) return Alphabet[(int)value].ToString();
    if (value < 689) return string.Concat(Alphabet[49 + (int)((value - 49) / 64)], Alphabet[(int)((value - 49) % 64)]);
    (int Prefix, long Start, int Digits)[] ranges =
      [(59, 689, 2), (60, 4785, 3), (61, 266929, 4), (62, 17044145, 5), (63, 1090785969, 6)];
    foreach (var range in ranges)
    {
      if (value >= range.Start + Math.Pow(64, range.Digits)) continue;
      var offset = value - range.Start;
      var digits = new char[range.Digits];
      for (var index = range.Digits - 1; index >= 0; index--)
      {
        digits[index] = Alphabet[(int)(offset % 64)];
        offset /= 64;
      }
      return Alphabet[range.Prefix] + new string(digits);
    }
    throw new ArgumentOutOfRangeException(nameof(value));
  }
}
