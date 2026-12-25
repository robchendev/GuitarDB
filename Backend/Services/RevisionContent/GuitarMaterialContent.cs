using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Services.RevisionContent;

internal static class GuitarMaterialContent
{
  public static IResonantGuitarSpecifications? Resonant(IGuitarSpecifications content)
    => content.GuitarType == GuitarType.SolidBodyElectric ? null : content as IResonantGuitarSpecifications;

  public static IAcousticGuitarMaterials? Acoustic(IGuitarSpecifications content)
    => content.GuitarType is GuitarType.Acoustic or GuitarType.Classical ? content as IAcousticGuitarMaterials : null;

  public static (string Part, int? Material, int? ConstructionGrade)[] Selections(IGuitarSpecifications content)
  {
    var resonant = Resonant(content);
    var acoustic = Acoustic(content);
    return [
      ("Fingerboard", content.FingerboardMaterialId, content.FingerboardMaterialConstructionGradeId),
      ("Neck", content.NeckMaterialId, content.NeckMaterialConstructionGradeId),
      ("Binding", content.BindingMaterialId, null),
      ("Nut", content.NutMaterialId, null),
      ("Top", resonant?.TopMaterialId, resonant?.TopMaterialConstructionGradeId),
      ("Back", resonant?.BackMaterialId, resonant?.BackMaterialConstructionGradeId),
      ("Sides", resonant?.SidesMaterialId, resonant?.SidesMaterialConstructionGradeId),
      ("Bridge", content.BridgeMaterialId, content.BridgeMaterialConstructionGradeId),
      ("Saddle", content.SaddleMaterialId, null),
      ("Bridge pin", acoustic?.BridgePinMaterialId, null),
      ("Body", content.GuitarType == GuitarType.SolidBodyElectric ? (content as ISolidBodyGuitarSpecifications)?.BodyMaterialId : null, null)
    ];
  }

  public static bool HasChanges(IGuitarSpecifications current, IGuitarSpecifications proposed)
    => !Selections(current).SequenceEqual(Selections(proposed));

  public static void Copy(IGuitarSpecifications source, IGuitarSpecifications target)
  {
    target.FingerboardMaterialId = source.FingerboardMaterialId;
    target.FingerboardMaterialConstructionGradeId = source.FingerboardMaterialConstructionGradeId;
    target.NeckMaterialId = source.NeckMaterialId;
    target.NeckMaterialConstructionGradeId = source.NeckMaterialConstructionGradeId;
    target.BindingMaterialId = source.BindingMaterialId;
    target.NutMaterialId = source.NutMaterialId;
    target.BridgeMaterialId = source.BridgeMaterialId;
    target.BridgeMaterialConstructionGradeId = source.BridgeMaterialConstructionGradeId;
    target.SaddleMaterialId = source.SaddleMaterialId;
    if (target is IResonantGuitarSpecifications resonantTarget)
    {
      var resonant = Resonant(source);
      resonantTarget.TopMaterialId = resonant?.TopMaterialId;
      resonantTarget.TopMaterialConstructionGradeId = resonant?.TopMaterialConstructionGradeId;
      resonantTarget.BackMaterialId = resonant?.BackMaterialId;
      resonantTarget.BackMaterialConstructionGradeId = resonant?.BackMaterialConstructionGradeId;
      resonantTarget.SidesMaterialId = resonant?.SidesMaterialId;
      resonantTarget.SidesMaterialConstructionGradeId = resonant?.SidesMaterialConstructionGradeId;
    }
    if (target is IAcousticGuitarMaterials acousticTarget)
    {
      var acoustic = Acoustic(source);
      acousticTarget.BridgePinMaterialId = acoustic?.BridgePinMaterialId;
    }
    if (target is ISolidBodyGuitarSpecifications solidTarget)
      solidTarget.BodyMaterialId = source.GuitarType == GuitarType.SolidBodyElectric
        ? (source as ISolidBodyGuitarSpecifications)?.BodyMaterialId : null;
  }
}
