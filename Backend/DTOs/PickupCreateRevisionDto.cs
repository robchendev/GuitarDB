using System.ComponentModel.DataAnnotations;
using Backend.DTOs.Abstract;
using Backend.Enums;

namespace Backend.DTOs;

public class PickupCreateRevisionDto : BaseRevisionDto
{
  [Required(AllowEmptyStrings = true), MaxLength(100)]
  public required string Name { get; set; }

  [Range(1, int.MaxValue)]
  public int? BrandId { get; set; }

  public PickupSensingTechnology[]? SensingTechnologies { get; set; }

  [EnumDataType(typeof(MagneticCoilConstruction))]
  public MagneticCoilConstruction? MagneticCoilConstruction { get; set; }

  [EnumDataType(typeof(PickupPowerRequirement))]
  public PickupPowerRequirement? PowerRequirement { get; set; }

  [MaxLength(2000)]
  public string? Description { get; set; }
}
