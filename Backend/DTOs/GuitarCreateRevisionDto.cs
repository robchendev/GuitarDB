using System.ComponentModel.DataAnnotations;
using Backend.DTOs.Abstract;
using Backend.Interfaces.Entities;

namespace Backend.DTOs;

public class GuitarCreateRevisionDto : BaseRevisionDto, IValidatableObject, IGuitarMaterials
{
  [Required(AllowEmptyStrings = true, ErrorMessage = "Name is required.")]
  [MaxLength(100, ErrorMessage = "Name must be at most 100 characters long.")]
  public required string Name { get; set; } = string.Empty;

  [MaxLength(2000, ErrorMessage = "Description must be at most 2000 characters long.")]
  public string? Description { get; set; }

  [Range(1, int.MaxValue, ErrorMessage = "Brand ID must be greater than 0.")]
  public int? BrandId { get; set; }

  [Range(1, int.MaxValue, ErrorMessage = "Luthier ID must be greater than 0.")]
  public int? LuthierId { get; set; }

  [Range(1, int.MaxValue)]
  public int? BrandRevisionId { get; set; }

  [Range(1, int.MaxValue)]
  public int? LuthierRevisionId { get; set; }

  [MinLength(2, ErrorMessage = "Country ID must be exactly 2 characters long.")]
  [MaxLength(2, ErrorMessage = "Country ID must be exactly 2 characters long.")]
  public string? CountryId { get; set; }

  [Range(1, int.MaxValue)]
  public int? GuitarTypeId { get; set; }

  [Range(1, int.MaxValue)]
  public int? GuitarBodyShapeId { get; set; }

  [Range(1, int.MaxValue)]
  public int? GuitarBracingTypeId { get; set; }

  [Range(1, int.MaxValue)]
  public int? NumberOfStrings { get; set; }

  [Range(0, int.MaxValue)]
  public int? NumberOfFrets { get; set; }

  [Range(typeof(decimal), "0.001", "9999.999")]
  public decimal? ScaleLength { get; set; }

  public bool? IsLeftHanded { get; set; }

  [Range(1, int.MaxValue)]
  public int? WeightGrams { get; set; }

  [Range(1, int.MaxValue)]
  public int? FingerboardMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? FingerboardMaterialConstructionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? FingerboardMaterialGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NeckMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NeckMaterialConstructionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NeckMaterialGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialConstructionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialConstructionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialConstructionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgeMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgeMaterialConstructionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgeMaterialGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BindingMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SaddleMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? NutMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgePinMaterialId { get; set; }

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (BrandId != null && BrandRevisionId != null)
      yield return new ValidationResult("Choose a public Brand or a pending Brand revision, not both.", [nameof(BrandRevisionId)]);
    if (LuthierId != null && LuthierRevisionId != null)
      yield return new ValidationResult("Choose a public Luthier or a pending Luthier revision, not both.", [nameof(LuthierRevisionId)]);
    if (ScaleLength is decimal scaleLength && decimal.Round(scaleLength, 3) != scaleLength)
      yield return new ValidationResult("Scale length must have at most 3 decimal places.", [nameof(ScaleLength)]);
  }
}
