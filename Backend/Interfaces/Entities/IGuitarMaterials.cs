namespace Backend.Interfaces.Entities;

public interface IGuitarMaterials
{
  int? FingerboardMaterialId { get; set; }
  int? FingerboardMaterialConstructionGradeId { get; set; }
  int? NeckMaterialId { get; set; }
  int? NeckMaterialConstructionGradeId { get; set; }
  int? TopMaterialId { get; set; }
  int? TopMaterialConstructionGradeId { get; set; }
  int? BackMaterialId { get; set; }
  int? BackMaterialConstructionGradeId { get; set; }
  int? SidesMaterialId { get; set; }
  int? SidesMaterialConstructionGradeId { get; set; }
  int? BridgeMaterialId { get; set; }
  int? BridgeMaterialConstructionGradeId { get; set; }
  int? BindingMaterialId { get; set; }
  int? SaddleMaterialId { get; set; }
  int? NutMaterialId { get; set; }
  int? BridgePinMaterialId { get; set; }
}
