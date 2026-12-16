namespace Backend.DTOs;

public class GuitarSpecificationOptionsDto
{
  public required List<CatalogExcerptDto> GuitarTypes { get; set; }
  public required List<CatalogExcerptDto> BodyShapes { get; set; }
  public required List<CatalogExcerptDto> BracingTypes { get; set; }
  public required List<CatalogExcerptDto> Materials { get; set; }
  public required List<CatalogExcerptDto> MaterialConstructionGrades { get; set; }
}
