using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class MaterialRevision : BaseMaterialEntity, IRevisionEntity
{
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? MaterialId { get; set; }
  public Material? Material { get; set; }

  public MaterialRevision(int id)
  {
    if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
    Id = id;
  }
}
