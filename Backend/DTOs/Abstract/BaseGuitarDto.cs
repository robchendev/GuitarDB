namespace Backend.DTOs.Abstract;

public class BaseGuitarDto
{
  public required string Name { get; set; }
  public string? Description { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public LuthierExcerptDto? Luthier { get; set; }
  public CountryExcerptDto? Country { get; set; }
  public CatalogExcerptDto? GuitarType { get; set; }
  public CatalogExcerptDto? GuitarBodyShape { get; set; }
  public CatalogExcerptDto? GuitarBracingType { get; set; }
  public int? NumberOfStrings { get; set; }
  public int? NumberOfFrets { get; set; }
  public decimal? ScaleLength { get; set; }
  public List<PickupExcerptDto> Pickups { get; set; } = [];
  public StringSetExcerptDto? StringSet { get; set; }
  public bool? IsLeftHanded { get; set; }
  public int? WeightGrams { get; set; }
  public CatalogExcerptDto? FingerboardMaterial { get; set; }
  public CatalogExcerptDto? FingerboardMaterialConstructionGrade { get; set; }
  public CatalogExcerptDto? NeckMaterial { get; set; }
  public CatalogExcerptDto? NeckMaterialConstructionGrade { get; set; }
  public CatalogExcerptDto? TopMaterial { get; set; }
  public CatalogExcerptDto? TopMaterialConstructionGrade { get; set; }
  public CatalogExcerptDto? BackMaterial { get; set; }
  public CatalogExcerptDto? BackMaterialConstructionGrade { get; set; }
  public CatalogExcerptDto? SidesMaterial { get; set; }
  public CatalogExcerptDto? SidesMaterialConstructionGrade { get; set; }
  public CatalogExcerptDto? BridgeMaterial { get; set; }
  public CatalogExcerptDto? BridgeMaterialConstructionGrade { get; set; }
  public CatalogExcerptDto? BindingMaterial { get; set; }
  public CatalogExcerptDto? SaddleMaterial { get; set; }
  public CatalogExcerptDto? NutMaterial { get; set; }
  public CatalogExcerptDto? BridgePinMaterial { get; set; }
}
