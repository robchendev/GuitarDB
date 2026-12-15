namespace Backend.Entities.Abstract;

public abstract class BaseStringSetEntity
{
  public int? BrandId { get; set; }
  public Brand? Brand { get; set; }
  public string Name { get; set; } = string.Empty;
  public string WrapMaterial { get; set; } = string.Empty;
  public string Gauge { get; set; } = string.Empty;
  public string? Description { get; set; }
}
