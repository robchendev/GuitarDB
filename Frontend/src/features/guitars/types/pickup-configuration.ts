import {
  MagneticCoilConstruction,
  PickupSensingTechnology,
} from '@/types/pickup';

import type { PickupInstallation } from './guitar';
import { PickupPosition } from './specifications';

const magneticPositions = [
  PickupPosition.Bridge,
  PickupPosition.Middle,
  PickupPosition.Neck,
];
const coilSymbols = {
  [MagneticCoilConstruction.SingleCoil]: 'S',
  [MagneticCoilConstruction.Humbucker]: 'H',
};

export function magneticPickupConfiguration(
  installations: PickupInstallation[],
) {
  if (installations.some(({ pickup }) => pickup?.sensingTechnologies == null))
    return null;
  const magnetic = installations.filter(({ pickup }) =>
    pickup?.sensingTechnologies?.includes(PickupSensingTechnology.Magnetic),
  );
  if (
    magnetic.length === 0 ||
    magnetic.some(
      ({ pickup, position }) =>
        position === null ||
        !magneticPositions.some((known) => known === position) ||
        (pickup?.magneticCoilConstruction !==
          MagneticCoilConstruction.SingleCoil &&
          pickup?.magneticCoilConstruction !==
            MagneticCoilConstruction.Humbucker),
    ) ||
    new Set(magnetic.map(({ position }) => position)).size !== magnetic.length
  )
    return null;
  return magneticPositions
    .flatMap((position) =>
      magnetic
        .filter((installation) => installation.position === position)
        .map(({ pickup }) =>
          pickup?.magneticCoilConstruction ===
          MagneticCoilConstruction.SingleCoil
            ? coilSymbols[MagneticCoilConstruction.SingleCoil]
            : coilSymbols[MagneticCoilConstruction.Humbucker],
        ),
    )
    .join('');
}
