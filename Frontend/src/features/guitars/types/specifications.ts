import { z } from 'zod';

export const GuitarType = {
  Acoustic: 1,
  Classical: 2,
  SolidBodyElectric: 3,
  HollowOrSemiHollowElectric: 4,
} as const;

export const guitarTypeSchema = z.enum(GuitarType);
export type GuitarType = z.infer<typeof guitarTypeSchema>;
export const guitarTypeLabels = {
  [GuitarType.Acoustic]: 'Acoustic',
  [GuitarType.Classical]: 'Classical',
  [GuitarType.SolidBodyElectric]: 'Solid-body electric',
  [GuitarType.HollowOrSemiHollowElectric]: 'Hollow / semi-hollow electric',
} satisfies Record<GuitarType, string>;

export const BodyConstruction = { Hollow: 1, SemiHollow: 2 } as const;
export const bodyConstructionSchema = z.enum(BodyConstruction);
export const bodyConstructionLabels = {
  [BodyConstruction.Hollow]: 'Hollow',
  [BodyConstruction.SemiHollow]: 'Semi-hollow',
};

export const NeckJoint = {
  BoltOn: 1,
  SetNeck: 2,
  NeckThrough: 3,
  Dovetail: 4,
  MortiseAndTenon: 5,
} as const;
export const neckJointSchema = z.enum(NeckJoint);
export const neckJointLabels = {
  [NeckJoint.BoltOn]: 'Bolt-on',
  [NeckJoint.SetNeck]: 'Set neck',
  [NeckJoint.NeckThrough]: 'Neck-through',
  [NeckJoint.Dovetail]: 'Dovetail',
  [NeckJoint.MortiseAndTenon]: 'Mortise and tenon',
};

export const FingerboardRadiusType = {
  Flat: 1,
  Constant: 2,
  Compound: 3,
} as const;
export const fingerboardRadiusTypeSchema = z.enum(FingerboardRadiusType);
export const fingerboardRadiusTypeLabels = {
  [FingerboardRadiusType.Flat]: 'Flat',
  [FingerboardRadiusType.Constant]: 'Constant',
  [FingerboardRadiusType.Compound]: 'Compound',
};

export const PickupPosition = {
  Neck: 1,
  Middle: 2,
  Bridge: 3,
  UnderSaddle: 4,
  Soundhole: 5,
  Contact: 6,
  Internal: 7,
  External: 8,
} as const;
export const pickupPositionSchema = z.enum(PickupPosition);
export const pickupPositionLabels = {
  [PickupPosition.Neck]: 'Neck',
  [PickupPosition.Middle]: 'Middle',
  [PickupPosition.Bridge]: 'Bridge',
  [PickupPosition.UnderSaddle]: 'Under saddle',
  [PickupPosition.Soundhole]: 'Soundhole',
  [PickupPosition.Contact]: 'Contact',
  [PickupPosition.Internal]: 'Internal',
  [PickupPosition.External]: 'External',
};

export const MAXIMUM_SPECIFICATION_COUNT = 2_147_483_647;
export const MINIMUM_DIMENSION_MM = 0.001;
export const MAXIMUM_DIMENSION_MM = 9999.999;
export const MINIMUM_TUNER_GEAR_RATIO = 0.01;
export const MAXIMUM_TUNER_GEAR_RATIO = 999.99;

export function isAcousticGuitar(type: GuitarType | undefined) {
  return type === GuitarType.Acoustic || type === GuitarType.Classical;
}

export function hasResonantBody(type: GuitarType | undefined) {
  return (
    isAcousticGuitar(type) || type === GuitarType.HollowOrSemiHollowElectric
  );
}

export function isElectricGuitar(type: GuitarType | undefined) {
  return (
    type === GuitarType.SolidBodyElectric ||
    type === GuitarType.HollowOrSemiHollowElectric
  );
}
