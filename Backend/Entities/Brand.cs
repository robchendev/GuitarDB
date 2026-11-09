using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;

namespace Backend.Entities;

public class Brand : BaseBrandEntity, IHasId
{
  public int Id { get; set; }

  public ICollection<BrandRevision> Revisions { get; set; } = [];
  public ICollection<Guitar> Guitars { get; set; } = [];
}
