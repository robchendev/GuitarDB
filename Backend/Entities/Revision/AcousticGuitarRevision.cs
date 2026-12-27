using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Entities.Revision;

public sealed class AcousticGuitarRevision : GuitarRevision, IResonantGuitarSpecifications, IAcousticGuitarMaterials
{
  public AcousticGuitarRevision(int id) : base(id) => GuitarType = GuitarType.Acoustic;
  public int? GuitarBracingTypeId { get; set; }
  public int? TopMaterialId { get; set; }
  public int? TopMaterialConstructionGradeId { get; set; }
  public int? BackMaterialId { get; set; }
  public int? BackMaterialConstructionGradeId { get; set; }
  public int? SidesMaterialId { get; set; }
  public int? SidesMaterialConstructionGradeId { get; set; }
  public int? BridgePinMaterialId { get; set; }
}
