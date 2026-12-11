namespace Backend.Entities;

public class GuitaristLuthier
{
  public int LuthierId { get; set; }
  public Luthier Luthier { get; set; } = null!;
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}
