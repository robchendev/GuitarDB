export const genders = [
  { id: 1, name: 'Man' },
  { id: 2, name: 'Woman' },
  { id: 3, name: 'Non-binary' },
] as const;

export function genderName(value: number | null) {
  return genders.find((gender) => gender.id === value)?.name;
}
