using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Entities.Revision;

public sealed class ClassicalGuitarRevision : GuitarRevision, IResonantGuitarSpecifications, IAcousticGuitarMaterials
{
  public ClassicalGuitarRevision(int id) : base(id) => GuitarType = GuitarType.Classical;
  public int? GuitarBracingTypeId { get; set; }
  public int? TopMaterialId { get; set; }
  public int? TopMaterialConstructionGradeId { get; set; }
  public int? BackMaterialId { get; set; }
  public int? BackMaterialConstructionGradeId { get; set; }
  public int? SidesMaterialId { get; set; }
  public int? SidesMaterialConstructionGradeId { get; set; }
  public int? BridgePinMaterialId { get; set; }
}
