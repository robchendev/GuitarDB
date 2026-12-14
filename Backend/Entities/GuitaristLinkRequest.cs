using Backend.Enums;

namespace Backend.Entities;

public class GuitaristLinkRequest
{
  public int Id { get; set; }
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public int GuitaristId { get; set; }
  public Guitarist Guitarist { get; set; } = null!;
  public string Proof { get; set; } = string.Empty;
  public GuitaristLinkRequestStatus Status { get; set; } = GuitaristLinkRequestStatus.Pending;
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public int? ReviewedById { get; set; }
  public User? ReviewedBy { get; set; }
  public DateTime? ReviewedAt { get; set; }
  public uint RowVersion { get; set; }
}
