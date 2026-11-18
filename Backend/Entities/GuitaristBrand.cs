namespace Backend.Entities;

public class GuitaristBrand
{
  public int BrandId { get; set; }
  public Brand Brand { get; set; } = null!;
}
