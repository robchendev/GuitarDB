namespace Backend.Entities;

public class GuitaristAccountLink
{
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public int GuitaristId { get; set; }
  public Guitarist Guitarist { get; set; } = null!;
  public int? LinkedById { get; set; }
  public User? LinkedBy { get; set; }
  public DateTime LinkedAt { get; set; } = DateTime.UtcNow;
}
