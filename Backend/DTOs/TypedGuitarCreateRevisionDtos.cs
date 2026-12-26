using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.DTOs;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class AcousticGuitarCreateRevisionDto : GuitarCreateRevisionDto, IResonantGuitarSpecifications, IAcousticGuitarMaterials
{
  [JsonIgnore]
  public override GuitarType GuitarType => GuitarType.Acoustic;
  [Range(1, int.MaxValue)]
  public int? GuitarBracingTypeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgePinMaterialId { get; set; }
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class ClassicalGuitarCreateRevisionDto : GuitarCreateRevisionDto, IResonantGuitarSpecifications, IAcousticGuitarMaterials
{
  [JsonIgnore]
  public override GuitarType GuitarType => GuitarType.Classical;
  [Range(1, int.MaxValue)]
  public int? GuitarBracingTypeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BridgePinMaterialId { get; set; }
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class SolidBodyElectricGuitarCreateRevisionDto : GuitarCreateRevisionDto, IElectricGuitarSpecifications,
  ISolidBodyGuitarSpecifications
{
  [JsonIgnore]
  public override GuitarType GuitarType => GuitarType.SolidBodyElectric;
  [Range(1, int.MaxValue)]
  public int? BodyMaterialId { get; set; }
  public bool? HasVibrato { get; set; }
  public bool? BridgeStringLocking { get; set; }
  public bool? NutStringLocking { get; set; }
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class HollowOrSemiHollowElectricGuitarCreateRevisionDto : GuitarCreateRevisionDto,
  IResonantGuitarSpecifications, IElectricGuitarSpecifications, IHollowGuitarSpecifications
{
  [JsonIgnore]
  public override GuitarType GuitarType => GuitarType.HollowOrSemiHollowElectric;
  public GuitarBodyConstruction? BodyConstruction { get; set; }
  [Range(1, int.MaxValue)]
  public int? GuitarBracingTypeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? TopMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? BackMaterialConstructionGradeId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialId { get; set; }
  [Range(1, int.MaxValue)]
  public int? SidesMaterialConstructionGradeId { get; set; }
  public bool? HasVibrato { get; set; }
  public bool? BridgeStringLocking { get; set; }
  public bool? NutStringLocking { get; set; }
}
