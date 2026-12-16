using Backend.Entities.Catalog;
using Backend.Interfaces.Entities;

namespace Backend.Entities.Abstract;

public abstract class BaseGuitarEntity : IGuitarMaterials
{
  // SHARED META INFO 
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
  // public int? Year { get; set; } // replace with Year? Month? Day? To separate unknowns

  // ORIGIN INFO
  public int? LuthierId { get; set; }
  public Luthier? Luthier { get; set; }
  public int? BrandId { get; set; }
  public Brand? Brand { get; set; }
  public string? CountryId { get; set; } // jp, ca, us
  public Country? Country { get; set; }

  // SHARED CONSTRUCTION INFO
  public int? GuitarTypeId { get; set; } // Acoustic, Electric, Classical
  public GuitarType? GuitarType { get; set; }
  public int? GuitarBodyShapeId { get; set; }
  public GuitarBodyShape? GuitarBodyShape { get; set; }
  public int? GuitarBracingTypeId { get; set; }
  public GuitarBracingType? GuitarBracingType { get; set; }
  public int? NumberOfStrings { get; set; }
  public int? NumberOfFrets { get; set; }
  public decimal? ScaleLength { get; set; } // e.g. 650mm,
  public ICollection<GuitarPickup> Pickups { get; set; } = [];
  public int? StringSetId { get; set; }
  public StringSet? StringSet { get; set; }
  public bool? IsLeftHanded { get; set; }
  public int? WeightGrams { get; set; }

  // Enforce this programmatically and on a DB level

  // SHARED MATERIAL INFO 

  // FINGERBOARD
  public int? FingerboardMaterialId { get; set; }
  public Material? FingerboardMaterial { get; set; }
  public int? FingerboardMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? FingerboardMaterialConstructionGrade { get; set; }

  // NECK
  public int? NeckMaterialId { get; set; }
  public Material? NeckMaterial { get; set; }
  public int? NeckMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? NeckMaterialConstructionGrade { get; set; }

  // ACOUSTIC MATERIAL INFO

  // TOP
  public int? TopMaterialId { get; set; }
  public Material? TopMaterial { get; set; }
  public int? TopMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? TopMaterialConstructionGrade { get; set; }

  // BACK
  public int? BackMaterialId { get; set; }
  public Material? BackMaterial { get; set; }
  public int? BackMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? BackMaterialConstructionGrade { get; set; }

  // SIDES
  public int? SidesMaterialId { get; set; }
  public Material? SidesMaterial { get; set; }
  public int? SidesMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? SidesMaterialConstructionGrade { get; set; }

  // BRIDGE
  public int? BridgeMaterialId { get; set; }
  public Material? BridgeMaterial { get; set; }
  public int? BridgeMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? BridgeMaterialConstructionGrade { get; set; }

  // BINDING
  public int? BindingMaterialId { get; set; }
  public Material? BindingMaterial { get; set; }

  // SADDLE
  public int? SaddleMaterialId { get; set; }
  public Material? SaddleMaterial { get; set; }

  // NUT
  public int? NutMaterialId { get; set; }
  public Material? NutMaterial { get; set; }

  // BRIDGE PIN
  public int? BridgePinMaterialId { get; set; }
  public Material? BridgePinMaterial { get; set; }

  // If the guitar type is electric, we add more columns here. It would share some properties above like weight, frets, strings
  // but the fields like TopMaterial would be null. Null columns take up a trivial amount of space.
}
