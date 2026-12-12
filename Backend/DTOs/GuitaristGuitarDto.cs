namespace Backend.DTOs;

public class GuitaristGuitarDto : GuitaristRelationshipDto
{
  public bool IsPrimary { get; set; }

  public string? Brand { get; set; }
}
