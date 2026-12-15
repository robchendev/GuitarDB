namespace Backend.DTOs;

public class MaterialDto
{
  public int Id { get; set; }
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
  public int? BaseRevisionId { get; set; }
}
