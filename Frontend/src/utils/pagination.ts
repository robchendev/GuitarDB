export function routeId(value: string | undefined) {
  const id = Number(value);
  return /^[1-9]\d*$/.test(value ?? '') &&
    Number.isSafeInteger(id) &&
    id <= 2_147_483_647
    ? id
    : null;
}

export function boundedInteger(
  value: string | null,
  fallback: number,
  min: number,
  max: number,
) {
  if (!value) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}
