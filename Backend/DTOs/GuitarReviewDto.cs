using System.Text.Json.Serialization;

namespace Backend.DTOs;

public class GuitarReviewExcerptDto
{
  public const int ExcerptLength = 300;
  public int UserId { get; set; }
  public string? Username { get; set; }
  public DateTime UpdatedAt { get; set; }
  public string Excerpt { get; set; } = string.Empty;
  public bool HasMore { get; set; }
  [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
  public bool? IsHidden { get; set; }
}

public class GuitarReviewDto
{
  public int Id { get; set; }
  public int UserId { get; set; }
  public string? Username { get; set; }
  public DateTime UpdatedAt { get; set; }
  public string Review { get; set; } = string.Empty;
  public SoundProfileInput? SoundProfile { get; set; }
  [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
  public bool? IsHidden { get; set; }
  [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
  public uint? RowVersion { get; set; }
}

public sealed record MyGuitarReviewDto(string? Review, bool IsHidden);
