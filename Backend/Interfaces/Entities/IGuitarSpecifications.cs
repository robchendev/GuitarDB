using Backend.Enums;

namespace Backend.Interfaces.Entities;

public interface IGuitarSpecifications : IGuitarMaterials
{
  GuitarType GuitarType { get; }
  int? GuitarBodyShapeId { get; set; }
  int? NumberOfStrings { get; set; }
  int? NumberOfFrets { get; set; }
  decimal? ScaleLength { get; set; }
  int? StringSetId { get; set; }
  bool? IsLeftHanded { get; set; }
  int? WeightGrams { get; set; }
  decimal? NutWidthMm { get; set; }
  GuitarNeckJoint? NeckJoint { get; set; }
  FingerboardRadiusType? FingerboardRadiusType { get; set; }
  decimal? FingerboardRadiusMm { get; set; }
  decimal? FingerboardEndRadiusMm { get; set; }
  bool? LockingTuners { get; set; }
  decimal? TunerGearRatio { get; set; }
  bool? HasOnboardPreamp { get; set; }
  bool? SupportsCoilSplitting { get; set; }
  bool? SupportsCoilTapping { get; set; }
}

public interface IResonantGuitarSpecifications : IResonantGuitarMaterials
{
  int? GuitarBracingTypeId { get; set; }
}

public interface IElectricGuitarSpecifications
{
  bool? HasVibrato { get; set; }
  bool? BridgeStringLocking { get; set; }
  bool? NutStringLocking { get; set; }
}

public interface ISolidBodyGuitarSpecifications
{
  int? BodyMaterialId { get; set; }
}

public interface IHollowGuitarSpecifications
{
  GuitarBodyConstruction? BodyConstruction { get; set; }
}
