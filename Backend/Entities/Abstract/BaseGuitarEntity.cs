using Backend.Entities.Catalog;
using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Entities.Abstract;

public abstract class BaseGuitarEntity : IGuitarSpecifications
{
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
  public int? LuthierId { get; set; }
  public Luthier? Luthier { get; set; }
  public int? BrandId { get; set; }
  public Brand? Brand { get; set; }
  public string? CountryId { get; set; }
  public Country? Country { get; set; }
  public abstract GuitarType GuitarType { get; set; }
  public int? GuitarBodyShapeId { get; set; }
  public GuitarBodyShape? GuitarBodyShape { get; set; }
  public int? NumberOfStrings { get; set; }
  public int? NumberOfFrets { get; set; }
  public decimal? ScaleLength { get; set; }
  public ICollection<GuitarPickup> Pickups { get; set; } = [];
  public int? StringSetId { get; set; }
  public StringSet? StringSet { get; set; }
  public int? TunerMachineHeadId { get; set; }
  public TunerMachineHead? TunerMachineHead { get; set; }
  public bool? IsLeftHanded { get; set; }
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
  public int? FingerboardMaterialId { get; set; }
  public Material? FingerboardMaterial { get; set; }
  public int? FingerboardMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? FingerboardMaterialConstructionGrade { get; set; }
  public int? NeckMaterialId { get; set; }
  public Material? NeckMaterial { get; set; }
  public int? NeckMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? NeckMaterialConstructionGrade { get; set; }
  public int? BindingMaterialId { get; set; }
  public Material? BindingMaterial { get; set; }
  public int? NutMaterialId { get; set; }
  public Material? NutMaterial { get; set; }
  public int? BridgeMaterialId { get; set; }
  public Material? BridgeMaterial { get; set; }
  public int? BridgeMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? BridgeMaterialConstructionGrade { get; set; }
  public int? SaddleMaterialId { get; set; }
  public Material? SaddleMaterial { get; set; }
}
