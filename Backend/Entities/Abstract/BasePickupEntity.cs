using Backend.Enums;

namespace Backend.Entities.Abstract;

public abstract class BasePickupEntity
{
  public string Maker { get; set; } = string.Empty;
  public string Name { get; set; } = string.Empty;
  public PickupType? Type { get; set; }
  public string? Description { get; set; }
}
