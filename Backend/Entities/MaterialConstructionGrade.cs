using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;

namespace Backend.Entities;

public class MaterialConstructionGrade : BaseMaterialConstructionGradeEntity, IRevisableEntity
{
  public int Id { get; set; }
  public bool IsLocked { get; set; }
  public uint RowVersion { get; set; }
  public ICollection<MaterialConstructionGradeRevision> Revisions { get; set; } = [];
}
