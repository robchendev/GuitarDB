using Backend.Common.Interfaces;
using Backend.Enums;

namespace Backend.DTOs;

public class PickupExcerptDto : IHasId
{
  public required int Id { get; set; }
  public required string Name { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public PickupSensingTechnology[]? SensingTechnologies { get; set; }
  public MagneticCoilConstruction? MagneticCoilConstruction { get; set; }
  public PickupPowerRequirement? PowerRequirement { get; set; }
}

public class PickupDto : PickupExcerptDto
{
  public int? BaseRevisionId { get; set; }
  public string? Description { get; set; }
}
