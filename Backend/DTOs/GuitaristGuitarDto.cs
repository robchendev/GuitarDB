namespace Backend.DTOs;

public class GuitaristGuitarDto : CatalogExcerptDto
{
  public bool IsPrimary { get; set; }

  public string? Brand { get; set; }
}
