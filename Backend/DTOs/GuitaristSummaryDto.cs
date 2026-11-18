namespace Backend.DTOs;

public class GuitaristSummaryDto
{
  public required int Id { get; set; }
  public required string Name { get; set; }
  public string? Description { get; set; }
  public CountryExcerptDto? Country { get; set; }
}
