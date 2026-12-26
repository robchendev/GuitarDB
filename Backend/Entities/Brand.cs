using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;

namespace Backend.Entities;

public class Brand : BaseBrandEntity, IRevisableEntity
{
  public int Id { get; set; }
  public bool IsLocked { get; set; }
  public uint RowVersion { get; set; }

  public ICollection<BrandRevision> Revisions { get; set; } = [];
  public ICollection<Guitar> Guitars { get; set; } = [];
  public ICollection<StringSet> StringSets { get; set; } = [];
  public ICollection<TunerMachineHead> TunerMachineHeads { get; set; } = [];
  public ICollection<Pickup> Pickups { get; set; } = [];
}
