using Backend.Entities.Abstract;

namespace Backend.Entities;

public class GuitarReview : BaseEntity
{
  public const int MaxReviewLength = 10_000;

  public int GuitarId { get; set; }
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public string Review { get; set; } = string.Empty;
  public DateTime UpdatedAt { get; set; }
  public bool IsHidden { get; set; }
  public uint RowVersion { get; set; }
}
