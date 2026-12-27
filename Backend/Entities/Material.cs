using Backend.Common.Interfaces;

namespace Backend.Entities;

public class Material : IHasId
{
  public int Id { get; set; }
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
}
