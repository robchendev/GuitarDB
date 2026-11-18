namespace Backend.DTOs;

public class GuitaristDuplicateCandidateDto
{
  public int? GuitaristId { get; set; }
  public int? RevisionId { get; set; }
  public required string Name { get; set; }
  public string? Description { get; set; }
}
