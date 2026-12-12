namespace Backend.DTOs;

public class GuitaristRelationshipDto : CatalogExcerptDto
{
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}
