using Backend.Interfaces.Entities;

namespace Backend.Services.RevisionContent;

internal static class GuitarMaterialContent
{
  public static (string Part, int? Material, int? ConstructionGrade)[] Selections(IGuitarMaterials content)
    => [
      ("Fingerboard", content.FingerboardMaterialId, content.FingerboardMaterialConstructionGradeId),
      ("Neck", content.NeckMaterialId, content.NeckMaterialConstructionGradeId),
      ("Top", content.TopMaterialId, content.TopMaterialConstructionGradeId),
      ("Back", content.BackMaterialId, content.BackMaterialConstructionGradeId),
      ("Sides", content.SidesMaterialId, content.SidesMaterialConstructionGradeId),
      ("Bridge", content.BridgeMaterialId, content.BridgeMaterialConstructionGradeId),
      ("Binding", content.BindingMaterialId, null),
      ("Saddle", content.SaddleMaterialId, null),
      ("Nut", content.NutMaterialId, null),
      ("Bridge pin", content.BridgePinMaterialId, null)
    ];

  public static bool HasChanges(IGuitarMaterials current, IGuitarMaterials proposed)
    => !Selections(current).SequenceEqual(Selections(proposed));

  public static void Copy(IGuitarMaterials source, IGuitarMaterials target)
  {
    target.FingerboardMaterialId = source.FingerboardMaterialId;
    target.FingerboardMaterialConstructionGradeId = source.FingerboardMaterialConstructionGradeId;
    target.NeckMaterialId = source.NeckMaterialId;
    target.NeckMaterialConstructionGradeId = source.NeckMaterialConstructionGradeId;
    target.TopMaterialId = source.TopMaterialId;
    target.TopMaterialConstructionGradeId = source.TopMaterialConstructionGradeId;
    target.BackMaterialId = source.BackMaterialId;
    target.BackMaterialConstructionGradeId = source.BackMaterialConstructionGradeId;
    target.SidesMaterialId = source.SidesMaterialId;
    target.SidesMaterialConstructionGradeId = source.SidesMaterialConstructionGradeId;
    target.BridgeMaterialId = source.BridgeMaterialId;
    target.BridgeMaterialConstructionGradeId = source.BridgeMaterialConstructionGradeId;
    target.BindingMaterialId = source.BindingMaterialId;
    target.SaddleMaterialId = source.SaddleMaterialId;
    target.NutMaterialId = source.NutMaterialId;
    target.BridgePinMaterialId = source.BridgePinMaterialId;
  }
}
