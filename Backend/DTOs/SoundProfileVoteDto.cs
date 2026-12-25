namespace Backend.DTOs;

public class SoundProfileVoteDto : SoundProfileInput
{
  public string? Review { get; set; }
  public int UserId { get; set; }
  public string? Username { get; set; }
  public DateTime UpdatedAt { get; set; }
  [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
  public bool? IsHidden { get; set; }
  [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
  public uint? RowVersion { get; set; }
}

public sealed record SoundProfileTraitDto(int Count, double? Average, double? Median);
public sealed record MySoundProfileDto(SoundProfileVoteDto? Profile, bool HasStoredVote);
