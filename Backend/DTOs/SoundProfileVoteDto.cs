namespace Backend.DTOs;

public class SoundProfileVoteDto : SoundProfileInput
{
  public int UserId { get; set; }
  public string? Username { get; set; }
  public DateTime UpdatedAt { get; set; }
}

public sealed record SoundProfileTraitDto(int Count, double? Average, double? Median);
public sealed record MySoundProfileDto(SoundProfileVoteDto? Profile);
