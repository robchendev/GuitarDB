namespace Backend.Entities.Abstract;

public abstract class BaseMaterialEntity
{
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
}
