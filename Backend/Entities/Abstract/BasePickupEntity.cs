using Backend.Enums;

namespace Backend.Entities.Abstract;

public abstract class BasePickupEntity
{
  public int? BrandId { get; set; }
  public Brand? Brand { get; set; }
  public string? LegacyMaker { get; set; }
  public string Name { get; set; } = string.Empty;
  public PickupType? Type { get; set; }
  public string? Description { get; set; }
}
