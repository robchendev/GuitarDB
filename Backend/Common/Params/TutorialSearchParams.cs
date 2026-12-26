using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text.Json;
using Backend.Entities;

namespace Backend.Common.Params;

public class TutorialSearchParams : DirectorySearchParams<Tutorial>
{
  [MaxLength(200, ErrorMessage = "Name cannot be more than 200 characters long.")]
  public override string? Name { get; set; }

  [RegularExpression("^(newest|likes|likes24h|likes7d)$")]
  public string Sort { get; set; } = "newest";
  internal override string DirectoryName => "tutorials";
  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields = new Dictionary<string, FilterRule>
  {
    ["tagId"] = FilterTreeQuery.ById("id") with { EqualityOnly = true },
    ["createdAfter"] = new(value => value.ValueKind == JsonValueKind.String ? ReadDate(value.GetString()) : null) { EqualityOnly = true },
    ["createdBefore"] = new(value => value.ValueKind == JsonValueKind.String ? ReadDate(value.GetString()) : null) { EqualityOnly = true }
  };

  internal static DateTime? ReadDate(string? value)
    => DateTimeOffset.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var date)
      ? date.UtcDateTime : null;
}
