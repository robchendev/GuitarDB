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
  public bool? IsLeftHanded { get; set; }
  public int? WeightGrams { get; set; }
}
