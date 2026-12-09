using Backend.Entities.Catalog;
using Backend.Enums;

namespace Backend.Entities.Abstract;

public abstract class BaseGuitaristEntity
{
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
  public string? CountryId { get; set; }
  public Country? Country { get; set; }
  public Gender? Gender { get; set; }
  public ICollection<GuitaristWebsite> Websites { get; set; } = [];
  public ICollection<GuitaristPlatform> Platforms { get; set; } = [];
  public ICollection<GuitaristGuitar> Guitars { get; set; } = [];
  public ICollection<GuitaristBrand> Brands { get; set; } = [];
  public ICollection<GuitaristLuthier> Luthiers { get; set; } = [];
}
