namespace Backend.DTOs.Abstract;

public class BaseLuthierDto
{
  public required string Name { get; set; }
  public string? Description { get; set; }
  public CountryExcerptDto? Country { get; set; }
  public List<string> Websites { get; set; } = [];
}
