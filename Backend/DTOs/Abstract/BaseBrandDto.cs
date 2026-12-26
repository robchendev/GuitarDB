namespace Backend.DTOs.Abstract;

public class BaseBrandDto
{
  public required string Name { get; set; }
  public string? Description { get; set; }
  public CountryExcerptDto? Country { get; set; }
  public bool HasGuitars { get; set; }
  public List<string> Websites { get; set; } = [];
}
