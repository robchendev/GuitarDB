using Backend.Enums;

namespace Backend.DTOs.Abstract;

public class BaseGuitaristDto
{
  public required string Name { get; set; }
  public string? Description { get; set; }
  public CountryExcerptDto? Country { get; set; }
  public Gender? Gender { get; set; }
  public List<string> Websites { get; set; } = [];
  public List<GuitaristPlatformDto> Platforms { get; set; } = [];
  public List<GuitaristGuitarDto> Guitars { get; set; } = [];
  public List<CatalogExcerptDto> Brands { get; set; } = [];
  public List<CatalogExcerptDto> Luthiers { get; set; } = [];
}
