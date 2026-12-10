namespace Backend.DTOs;

public class RelationshipOptionDto
{
  public int? Id { get; set; }
  public int? RevisionId { get; set; }
  public string Name { get; set; } = null!;
  public string? Brand { get; set; }
}
