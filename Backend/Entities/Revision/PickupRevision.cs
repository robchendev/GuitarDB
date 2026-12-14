using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class PickupRevision : BasePickupEntity, IRevisionEntity
{
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? PickupId { get; set; }
  public Pickup? Pickup { get; set; }

  public PickupRevision(int id)
  {
    if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
    Id = id;
  }
}
