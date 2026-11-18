type Reference = { id: number | string; name: string };

export function lookupLabel(option: Reference): string;
export function lookupLabel(
  option: Reference | null | undefined,
): string | undefined;
export function lookupLabel(option: Reference | null | undefined) {
  return option ? `${option.name} (#${option.id})` : undefined;
}

export function matchesLookup(option: Reference, query: string) {
  const search = query.trim().toLowerCase();
  return search.startsWith('#')
    ? String(option.id).toLowerCase() === search.slice(1).trim()
    : option.name.toLowerCase().includes(search);
}
