using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Backend.DTOs.Abstract;
using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.DTOs;

[JsonConverter(typeof(GuitarCreateRevisionDtoJsonConverter))]
public abstract class GuitarCreateRevisionDto : BaseRevisionDto, IGuitarSpecifications
{
  [JsonIgnore]
  public abstract GuitarType GuitarType { get; }

  [Required(AllowEmptyStrings = true, ErrorMessage = "Name is required.")]
  [MaxLength(100, ErrorMessage = "Name must be at most 100 characters long.")]
  public required string Name { get; set; } = string.Empty;

  [MaxLength(2000, ErrorMessage = "Description must be at most 2000 characters long.")]
  public string? Description { get; set; }

  [Range(1, int.MaxValue, ErrorMessage = "Brand ID must be greater than 0.")]
  public int? BrandId { get; set; }
  [Range(1, int.MaxValue, ErrorMessage = "Luthier ID must be greater than 0.")]
  public int? LuthierId { get; set; }
  [MinLength(2, ErrorMessage = "Country ID must be exactly 2 characters long.")]
  [MaxLength(2, ErrorMessage = "Country ID must be exactly 2 characters long.")]
  public string? CountryId { get; set; }
  [Required]
  public List<GuitarPickupInput> Pickups { get; set; } = [];
  [Range(1, int.MaxValue)]
  public int? StringSetId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TunerMachineHeadId { get; set; }
  [Range(1, int.MaxValue)]
  public int? GuitarBodyShapeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NumberOfStrings { get; set; }
  [Range(0, int.MaxValue)]
  public int? NumberOfFrets { get; set; }
  public decimal? ScaleLength { get; set; }
  public bool? IsLeftHanded { get; set; }
  [Range(1, int.MaxValue)]
  public int? WeightGrams { get; set; }
  public decimal? NutWidthMm { get; set; }
  public GuitarNeckJoint? NeckJoint { get; set; }
  public FingerboardRadiusType? FingerboardRadiusType { get; set; }
  public decimal? FingerboardRadiusMm { get; set; }
  public decimal? FingerboardEndRadiusMm { get; set; }
  public bool? LockingTuners { get; set; }
  public decimal? TunerGearRatio { get; set; }
  public bool? HasOnboardPreamp { get; set; }
  public bool? SupportsCoilSplitting { get; set; }
  public bool? SupportsCoilTapping { get; set; }
  [Range(1, int.MaxValue)]
  public int? FingerboardMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? FingerboardMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NeckMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NeckMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BindingMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NutMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgeMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgeMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SaddleMaterialId { get; set; }
}
