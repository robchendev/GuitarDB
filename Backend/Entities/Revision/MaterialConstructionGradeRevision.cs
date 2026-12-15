using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class MaterialConstructionGradeRevision : BaseMaterialConstructionGradeEntity, IRevisionEntity
{
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? MaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? MaterialConstructionGrade { get; set; }

  public MaterialConstructionGradeRevision(int id)
  {
    if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
    Id = id;
  }
}
