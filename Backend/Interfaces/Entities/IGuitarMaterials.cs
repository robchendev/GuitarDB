namespace Backend.Interfaces.Entities;

public interface IGuitarMaterials
{
  int? FingerboardMaterialId { get; set; }
  int? FingerboardMaterialConstructionId { get; set; }
  int? FingerboardMaterialGradeId { get; set; }
  int? NeckMaterialId { get; set; }
  int? NeckMaterialConstructionId { get; set; }
  int? NeckMaterialGradeId { get; set; }
  int? TopMaterialId { get; set; }
  int? TopMaterialConstructionId { get; set; }
  int? TopMaterialGradeId { get; set; }
  int? BackMaterialId { get; set; }
  int? BackMaterialConstructionId { get; set; }
  int? BackMaterialGradeId { get; set; }
  int? SidesMaterialId { get; set; }
  int? SidesMaterialConstructionId { get; set; }
  int? SidesMaterialGradeId { get; set; }
  int? BridgeMaterialId { get; set; }
  int? BridgeMaterialConstructionId { get; set; }
  int? BridgeMaterialGradeId { get; set; }
  int? BindingMaterialId { get; set; }
  int? SaddleMaterialId { get; set; }
  int? NutMaterialId { get; set; }
  int? BridgePinMaterialId { get; set; }
}
