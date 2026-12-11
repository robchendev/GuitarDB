namespace Backend.DTOs;

public class RevisionDependencyDto
{
  public string Field { get; set; } = null!;
  public string EntityType { get; set; } = null!;
  public int RevisionId { get; set; }
  public int? EntityId { get; set; }
  public string Name { get; set; } = null!;
  public string Status { get; set; } = null!;
  public bool IsPrimary { get; set; }
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}
