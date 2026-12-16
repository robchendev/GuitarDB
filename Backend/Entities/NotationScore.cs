namespace Backend.Entities;

public class NotationScore
{
  public Guid Id { get; set; }
  public int? CreatedById { get; set; }
  public User? CreatedBy { get; set; }
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public int FormatVersion { get; set; } = 1;
  public int BarCount { get; set; }
  public int NoteCount { get; set; }
  public int TrackCount { get; set; }
  public int UncompressedBytes { get; set; }
  public byte[] CompressedData { get; set; } = [];
  public ICollection<TutorialNotationReference> References { get; set; } = [];
}
