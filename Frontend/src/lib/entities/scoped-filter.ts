import type {
  FilterContext,
  FilterGroup,
  ScopedFilterCondition,
} from '@/types/entity-filters';

export function isScopedFilter(
  node: FilterGroup['items'][number],
): node is ScopedFilterCondition {
  return (
    'field' in node && typeof node.value === 'object' && 'items' in node.value
  );
}

export function fieldsetContext(
  context: FilterContext | undefined,
  key: string,
): FilterContext {
  if (!context) throw new Error('Missing filter fieldset context.');
  const fieldset = context.fieldsets[key];
  if (!fieldset) throw new Error('Unsupported filter fieldset.');
  const fields = fieldset.fields.map((field) => ({
    ...field,
    label: field.pickerLabel ?? field.label,
  }));
  return {
    label: fieldset.label,
    fields,
    scopes: {},
    fieldsets: Object.fromEntries(
      Object.entries(context.fieldsets).filter(([key]) =>
        fieldset.parts?.includes(key),
      ),
    ),
    categories: fieldset.parts
      ? fieldset.parts.map((key) => ({
          key,
          label: context.fieldsets[key]!.label,
          fieldset: key,
          items: [],
        }))
      : fields,
  };
}
