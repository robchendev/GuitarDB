using Backend.Enums;

namespace Backend.Entities;

public class VerificationRequest
{
  public int Id { get; set; }
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public string EntityType { get; set; } = null!;
  public int EntityId { get; set; }
  public string EntityName { get; set; } = null!;
  public string Proof { get; set; } = null!;
  public VerificationRequestStatus Status { get; set; } = VerificationRequestStatus.Pending;
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public int? ReviewedById { get; set; }
  public User? ReviewedBy { get; set; }
  public DateTime? ReviewedAt { get; set; }
}
