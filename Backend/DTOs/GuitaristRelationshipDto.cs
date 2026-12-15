namespace Backend.DTOs;

public class GuitaristRelationshipDto
{
  public int Id { get; set; }
  public string Name { get; set; } = null!;
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}
