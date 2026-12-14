namespace Backend.Entities;

public class ModerationAudit
{
  public int Id { get; set; }
  public int? ActorId { get; set; }
  public User? Actor { get; set; }
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public string Action { get; set; } = string.Empty;
  public string TargetType { get; set; } = string.Empty;
  public int TargetId { get; set; }
  public string Before { get; set; } = string.Empty;
  public string After { get; set; } = string.Empty;
}
