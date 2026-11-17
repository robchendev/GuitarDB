using Backend.Interfaces.Entities;

namespace Backend.Services.RevisionContent;

internal static class GuitarMaterialContent
{
  public static (string Part, int? Material, int? Construction, int? Grade)[] Selections(IGuitarMaterials content)
    => [
      ("Fingerboard", content.FingerboardMaterialId, content.FingerboardMaterialConstructionId, content.FingerboardMaterialGradeId),
      ("Neck", content.NeckMaterialId, content.NeckMaterialConstructionId, content.NeckMaterialGradeId),
      ("Top", content.TopMaterialId, content.TopMaterialConstructionId, content.TopMaterialGradeId),
      ("Back", content.BackMaterialId, content.BackMaterialConstructionId, content.BackMaterialGradeId),
      ("Sides", content.SidesMaterialId, content.SidesMaterialConstructionId, content.SidesMaterialGradeId),
      ("Bridge", content.BridgeMaterialId, content.BridgeMaterialConstructionId, content.BridgeMaterialGradeId),
      ("Binding", content.BindingMaterialId, null, null),
      ("Saddle", content.SaddleMaterialId, null, null),
      ("Nut", content.NutMaterialId, null, null),
      ("Bridge pin", content.BridgePinMaterialId, null, null)
    ];

  public static bool HasChanges(IGuitarMaterials current, IGuitarMaterials proposed)
    => !Selections(current).SequenceEqual(Selections(proposed));

  public static void Copy(IGuitarMaterials source, IGuitarMaterials target)
  {
    target.FingerboardMaterialId = source.FingerboardMaterialId;
    target.FingerboardMaterialConstructionId = source.FingerboardMaterialConstructionId;
    target.FingerboardMaterialGradeId = source.FingerboardMaterialGradeId;
    target.NeckMaterialId = source.NeckMaterialId;
    target.NeckMaterialConstructionId = source.NeckMaterialConstructionId;
    target.NeckMaterialGradeId = source.NeckMaterialGradeId;
    target.TopMaterialId = source.TopMaterialId;
    target.TopMaterialConstructionId = source.TopMaterialConstructionId;
    target.TopMaterialGradeId = source.TopMaterialGradeId;
    target.BackMaterialId = source.BackMaterialId;
    target.BackMaterialConstructionId = source.BackMaterialConstructionId;
    target.BackMaterialGradeId = source.BackMaterialGradeId;
    target.SidesMaterialId = source.SidesMaterialId;
    target.SidesMaterialConstructionId = source.SidesMaterialConstructionId;
    target.SidesMaterialGradeId = source.SidesMaterialGradeId;
    target.BridgeMaterialId = source.BridgeMaterialId;
    target.BridgeMaterialConstructionId = source.BridgeMaterialConstructionId;
    target.BridgeMaterialGradeId = source.BridgeMaterialGradeId;
    target.BindingMaterialId = source.BindingMaterialId;
    target.SaddleMaterialId = source.SaddleMaterialId;
    target.NutMaterialId = source.NutMaterialId;
    target.BridgePinMaterialId = source.BridgePinMaterialId;
  }
}
