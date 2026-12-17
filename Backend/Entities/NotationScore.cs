namespace Backend.Entities;

public class NotationScore
{
  public Guid Id { get; set; }
  public int? CreatedById { get; set; }
  public User? CreatedBy { get; set; }
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public int UncompressedBytes { get; set; }
  public byte[] CompressedData { get; set; } = [];
  public ICollection<TutorialNotationReference> References { get; set; } = [];
}
