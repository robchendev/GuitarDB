using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Entities.Revision;

public sealed class HollowOrSemiHollowElectricGuitarRevision : GuitarRevision, IResonantGuitarSpecifications,
  IElectricGuitarSpecifications, IHollowGuitarSpecifications
{
  public HollowOrSemiHollowElectricGuitarRevision(int id) : base(id) => GuitarType = GuitarType.HollowOrSemiHollowElectric;
  public GuitarBodyConstruction? BodyConstruction { get; set; }
  public int? GuitarBracingTypeId { get; set; }
  public int? TopMaterialId { get; set; }
  public int? TopMaterialConstructionGradeId { get; set; }
  public int? BackMaterialId { get; set; }
  public int? BackMaterialConstructionGradeId { get; set; }
  public int? SidesMaterialId { get; set; }
  public int? SidesMaterialConstructionGradeId { get; set; }
  public bool? HasVibrato { get; set; }
  public bool? BridgeStringLocking { get; set; }
  public bool? NutStringLocking { get; set; }
}
