namespace Backend.Entities.Abstract;

public abstract class BaseTunerMachineHeadEntity
{
  public int? BrandId { get; set; }
  public Brand? Brand { get; set; }
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
}
