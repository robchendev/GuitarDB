namespace Backend.Entities;

public class GuitaristGuitar
{
  public int GuitarId { get; set; }
  public Guitar Guitar { get; set; } = null!;
  public bool IsPrimary { get; set; }
}
