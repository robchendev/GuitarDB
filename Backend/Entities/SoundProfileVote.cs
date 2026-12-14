using Backend.Entities.Abstract;

namespace Backend.Entities;

public class SoundProfileVote : BaseEntity
{
  public const int MaxReviewLength = 10_000;

  public int GuitarId { get; set; }
  public Guitar Guitar { get; set; } = null!;
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public DateTime UpdatedAt { get; set; }
  public string? Review { get; set; }
  public bool IsHidden { get; set; }
  public uint RowVersion { get; set; }
  public short? Tone { get; set; }
  public short? Sustain { get; set; }
  public short? Attack { get; set; }
  public short? NoteSeparation { get; set; }
  public short? Overtones { get; set; }
  public short? Fullness { get; set; }
  public short? DynamicRange { get; set; }
  public short? AcousticVolume { get; set; }
}
