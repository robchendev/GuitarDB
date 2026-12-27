using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Entities.Catalog;
using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Entities;

public class Guitar : BaseGuitarEntity, IRevisableEntity, IResonantGuitarSpecifications,
  IAcousticGuitarMaterials, IElectricGuitarSpecifications, ISolidBodyGuitarSpecifications, IHollowGuitarSpecifications
{
  public override GuitarType GuitarType { get; set; }
  public int? GuitarBracingTypeId { get; set; }
  public GuitarBracingType? GuitarBracingType { get; set; }
  public int? TopMaterialId { get; set; }
  public Material? TopMaterial { get; set; }
  public int? TopMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? TopMaterialConstructionGrade { get; set; }
  public int? BackMaterialId { get; set; }
  public Material? BackMaterial { get; set; }
  public int? BackMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? BackMaterialConstructionGrade { get; set; }
  public int? SidesMaterialId { get; set; }
  public Material? SidesMaterial { get; set; }
  public int? SidesMaterialConstructionGradeId { get; set; }
  public MaterialConstructionGrade? SidesMaterialConstructionGrade { get; set; }
  public int? BridgePinMaterialId { get; set; }
  public Material? BridgePinMaterial { get; set; }
  public int? BodyMaterialId { get; set; }
  public Material? BodyMaterial { get; set; }
  public GuitarBodyConstruction? BodyConstruction { get; set; }
  public bool? HasVibrato { get; set; }
  public bool? BridgeStringLocking { get; set; }
  public bool? NutStringLocking { get; set; }
  public int Id { get; set; }
  public bool IsLocked { get; set; }
  public uint RowVersion { get; set; }
  public ICollection<GuitarRevision> Revisions { get; set; } = [];
  public ICollection<SoundProfileVote> SoundProfileVotes { get; set; } = [];
  public GuitarSoundProfileSummary? SoundProfileSummary { get; set; }
}
