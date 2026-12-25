using Backend.Enums;

namespace Backend.Entities.Abstract;

public abstract class BasePickupEntity
{
  public int? BrandId { get; set; }
  public Brand? Brand { get; set; }
  public string Name { get; set; } = string.Empty;
  public PickupSensingTechnology[]? SensingTechnologies { get; set; }
  public MagneticCoilConstruction? MagneticCoilConstruction { get; set; }
  public PickupPowerRequirement? PowerRequirement { get; set; }
  public string? Description { get; set; }
}
