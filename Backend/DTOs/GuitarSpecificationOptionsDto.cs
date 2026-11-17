namespace Backend.DTOs;

public class GuitarSpecificationOptionsDto
{
  public required List<CatalogExcerptDto> GuitarTypes { get; set; }
  public required List<CatalogExcerptDto> BodyShapes { get; set; }
  public required List<CatalogExcerptDto> BracingTypes { get; set; }
  public required List<CatalogExcerptDto> Materials { get; set; }
  public required List<CatalogExcerptDto> MaterialConstructions { get; set; }
  public required List<CatalogExcerptDto> MaterialGrades { get; set; }
}
