using Backend.Common;
using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Services.RevisionContent;

internal static class GuitarSpecificationContent
{
  public const decimal MinimumDimension = 0.001m;
  public const decimal MaximumDimension = 9999.999m;
  public const int DimensionDecimalPlaces = 3;
  public const decimal MinimumGearRatio = 0.01m;
  public const decimal MaximumGearRatio = 999.99m;
  public const int GearRatioDecimalPlaces = 2;
  public const int MaximumPickupTextLength = 100;

  public static string? NormalizeText(string? value)
    => string.IsNullOrWhiteSpace(value) ? null : MultilineText.Normalize(value);

  public static IElectricGuitarSpecifications? Electric(IGuitarSpecifications content)
    => content.GuitarType is GuitarType.SolidBodyElectric or GuitarType.HollowOrSemiHollowElectric
      ? content as IElectricGuitarSpecifications : null;

  public static object?[] Values(IGuitarSpecifications content)
  {
    var electric = Electric(content);
    return [
      content.GuitarType, content.GuitarBodyShapeId, GuitarMaterialContent.Resonant(content)?.GuitarBracingTypeId,
      content.NumberOfStrings, content.NumberOfFrets, content.ScaleLength, content.StringSetId,
      content.IsLeftHanded, content.WeightGrams, content.NutWidthMm, content.NeckJoint,
      content.FingerboardRadiusType, content.FingerboardRadiusMm, content.FingerboardEndRadiusMm,
      content.LockingTuners, content.TunerGearRatio, content.HasOnboardPreamp,
      electric?.HasVibrato, electric?.BridgeStringLocking, electric?.NutStringLocking,
      content.SupportsCoilSplitting, content.SupportsCoilTapping,
      content.GuitarType == GuitarType.HollowOrSemiHollowElectric ? (content as IHollowGuitarSpecifications)?.BodyConstruction : null
    ];
  }

  public static void Copy(IGuitarSpecifications source, IGuitarSpecifications target)
  {
    target.GuitarBodyShapeId = source.GuitarBodyShapeId;
    target.NumberOfStrings = source.NumberOfStrings;
    target.NumberOfFrets = source.NumberOfFrets;
    target.ScaleLength = source.ScaleLength;
    target.StringSetId = source.StringSetId;
    target.IsLeftHanded = source.IsLeftHanded;
    target.WeightGrams = source.WeightGrams;
    target.NutWidthMm = source.NutWidthMm;
    target.NeckJoint = source.NeckJoint;
    target.FingerboardRadiusType = source.FingerboardRadiusType;
    target.FingerboardRadiusMm = source.FingerboardRadiusMm;
    target.FingerboardEndRadiusMm = source.FingerboardEndRadiusMm;
    target.LockingTuners = source.LockingTuners;
    target.TunerGearRatio = source.TunerGearRatio;
    target.HasOnboardPreamp = source.HasOnboardPreamp;
    target.SupportsCoilSplitting = source.SupportsCoilSplitting;
    target.SupportsCoilTapping = source.SupportsCoilTapping;
    if (target is IResonantGuitarSpecifications resonantTarget)
      resonantTarget.GuitarBracingTypeId = GuitarMaterialContent.Resonant(source)?.GuitarBracingTypeId;
    if (target is IElectricGuitarSpecifications electricTarget)
    {
      var electric = Electric(source);
      electricTarget.HasVibrato = electric?.HasVibrato;
      electricTarget.BridgeStringLocking = electric?.BridgeStringLocking;
      electricTarget.NutStringLocking = electric?.NutStringLocking;
    }
    if (target is IHollowGuitarSpecifications hollowTarget)
      hollowTarget.BodyConstruction = source.GuitarType == GuitarType.HollowOrSemiHollowElectric
        ? (source as IHollowGuitarSpecifications)?.BodyConstruction : null;
    GuitarMaterialContent.Copy(source, target);
  }
}
