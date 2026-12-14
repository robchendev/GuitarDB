using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;

namespace Backend.Entities;

public class Pickup : BasePickupEntity, IRevisableEntity
{
  public int Id { get; set; }
  public bool IsLocked { get; set; }
  public uint RowVersion { get; set; }
  public ICollection<PickupRevision> Revisions { get; set; } = [];
}
