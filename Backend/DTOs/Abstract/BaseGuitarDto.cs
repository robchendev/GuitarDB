namespace Backend.DTOs.Abstract;

public class BaseGuitarDto
{
  public required string Name { get; set; }
  public string? Description { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public LuthierExcerptDto? Luthier { get; set; }
  public CountryExcerptDto? Country { get; set; }
}
