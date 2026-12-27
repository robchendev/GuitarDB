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
  public int SoundProfileVoteCount { get; set; }
  public int SoundProfileToneCount { get; set; }
  public double? SoundProfileToneAverage { get; set; }
  public double? SoundProfileToneMedian { get; set; }
  public int SoundProfileSustainCount { get; set; }
  public double? SoundProfileSustainAverage { get; set; }
  public double? SoundProfileSustainMedian { get; set; }
  public int SoundProfileAttackCount { get; set; }
  public double? SoundProfileAttackAverage { get; set; }
  public double? SoundProfileAttackMedian { get; set; }
  public int SoundProfileNoteSeparationCount { get; set; }
  public double? SoundProfileNoteSeparationAverage { get; set; }
  public double? SoundProfileNoteSeparationMedian { get; set; }
  public int SoundProfileOvertonesCount { get; set; }
  public double? SoundProfileOvertonesAverage { get; set; }
  public double? SoundProfileOvertonesMedian { get; set; }
  public int SoundProfileFullnessCount { get; set; }
  public double? SoundProfileFullnessAverage { get; set; }
  public double? SoundProfileFullnessMedian { get; set; }
  public int SoundProfileDynamicRangeCount { get; set; }
  public double? SoundProfileDynamicRangeAverage { get; set; }
  public double? SoundProfileDynamicRangeMedian { get; set; }
  public int SoundProfileAcousticVolumeCount { get; set; }
  public double? SoundProfileAcousticVolumeAverage { get; set; }
  public double? SoundProfileAcousticVolumeMedian { get; set; }
}
