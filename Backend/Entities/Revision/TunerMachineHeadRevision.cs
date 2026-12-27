using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class TunerMachineHeadRevision : BaseTunerMachineHeadEntity, IRevisionEntity
{
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? TunerMachineHeadId { get; set; }
  public TunerMachineHead? TunerMachineHead { get; set; }

  public TunerMachineHeadRevision(int id)
  {
    if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
    Id = id;
  }
}
