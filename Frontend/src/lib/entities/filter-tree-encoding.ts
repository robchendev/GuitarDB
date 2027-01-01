import config from '../../../../config/search-filter-encoding.json';
import { isScopedFilter } from './scoped-filter';
import type { FilterComparison, FilterGroup } from '@/types/entity-filters';
import {
  SOUND_PROFILE_BOUND_PRECISION,
  soundProfileFilterSchema,
} from '@/lib/sound-profile/filter';
import type { SoundProfileTrait } from '@/lib/sound-profile/values';

const { alphabet, groups, comparisons, valueTypes } = config;
const fieldsetIds = new Map([
  ...Object.entries(config.fieldsets),
  ...Object.entries(config.categories),
]);
const fieldsetNames = new Map([...fieldsetIds].map(([key, id]) => [id, key]));
if (fieldsetIds.size !== fieldsetNames.size)
  throw new Error('Named filter container IDs must be unique.');
const fieldsetMarker = config.groupMarkers.fieldset;
const excludedFieldsetMarker = config.groupMarkers.excludedFieldset;
const groupMarkers = Object.values(config.groupMarkers);
if (
  new Set(groupMarkers).size !== groupMarkers.length ||
  groupMarkers.some(
    (marker) =>
      Object.values(config.fields).includes(marker) ||
      Object.values(groups).includes(marker),
  )
)
  throw new Error(
    'Filter group markers must be distinct from fields and operators.',
  );
const fields = new Map(Object.entries(config.fields));
const fieldNames = new Map(
  Object.entries(config.fields).map(([key, id]) => [id, key]),
);
const traitIds = new Map(Object.entries(config.traits));
const traitNames = new Map(
  Object.entries(config.traits).map(([key, id]) => [
    id,
    key as SoundProfileTrait,
  ]),
);
const comparisonNames = new Map(
  Object.entries(comparisons).map(([key, id]) => [id, key as FilterComparison]),
);
const digits = new Map(
  [...alphabet].map((character, index) => [character, index]),
);
const integerRanges = [
  { prefix: 59, start: 689, digits: 2 },
  { prefix: 60, start: 4785, digits: 3 },
  { prefix: 61, start: 266929, digits: 4 },
  { prefix: 62, start: 17044145, digits: 5 },
  { prefix: 63, start: 1090785969, digits: 6 },
] as const;
const integerLimit = 69810262705;
const singleSymbolIntegerLimit = 49;
const extendedIntegerPrefixStart = 59;
const integerRadix = 64;
const bitsPerByte = 8;
const bitsPerEncodedSymbol = 6;
const encodedSymbolMask = integerRadix - 1;
const byteMask = (1 << bitsPerByte) - 1;
const twoSymbolIntegerLimit =
  singleSymbolIntegerLimit +
  (extendedIntegerPrefixStart - singleSymbolIntegerLimit) * integerRadix;
const comparisonCodeRadix = 8;
const maximumChoiceId = 2_147_483_647;
type FilterNode = FilterGroup['items'][number];
const boundScale = 10 ** SOUND_PROFILE_BOUND_PRECISION;
const utf8 = new TextEncoder();
const utf8Reader = new TextDecoder('utf-8', { fatal: true });

export class FilterEncodingError extends Error {}

function invalid(): never {
  throw new FilterEncodingError('Invalid entity filter tree.');
}

function unsigned(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value >= integerLimit) invalid();
  if (value < singleSymbolIntegerLimit) return alphabet.charAt(value);
  if (value < twoSymbolIntegerLimit) {
    const offset = value - singleSymbolIntegerLimit;
    return (
      alphabet.charAt(
        singleSymbolIntegerLimit + Math.floor(offset / integerRadix),
      ) + alphabet.charAt(offset % integerRadix)
    );
  }
  const range = integerRanges.find(
    ({ start, digits }) => value < start + integerRadix ** digits,
  );
  if (!range) return invalid();
  let offset = value - range.start;
  let result = '';
  for (let index = 0; index < range.digits; index++) {
    result = alphabet.charAt(offset % integerRadix) + result;
    offset = Math.floor(offset / integerRadix);
  }
  return alphabet.charAt(range.prefix) + result;
}

function text(value: string): string {
  const bytes = utf8.encode(value);
  let result = unsigned(bytes.length);
  let bits = 0;
  let remaining = 0;
  for (const byte of bytes) {
    bits = (bits << bitsPerByte) | byte;
    remaining += bitsPerByte;
    while (remaining >= bitsPerEncodedSymbol) {
      remaining -= bitsPerEncodedSymbol;
      result += alphabet.charAt((bits >>> remaining) & encodedSymbolMask);
    }
    bits &= (1 << remaining) - 1;
  }
  if (remaining)
    result += alphabet.charAt(bits << (bitsPerEncodedSymbol - remaining));
  return result;
}

function node(input: FilterNode): string {
  if ('operator' in input) {
    if (input.excluded !== undefined && !input.fieldset) return invalid();
    return (
      (input.fieldset
        ? unsigned(input.excluded ? excludedFieldsetMarker : fieldsetMarker) +
          unsigned(fieldsetIds.get(input.fieldset) ?? invalid())
        : '') +
      unsigned(groups[input.operator]) +
      unsigned(input.items.length) +
      input.items.map(node).join('')
    );
  }
  const field = fields.get(input.field);
  if (field === undefined) return invalid();
  const comparison = 'comparison' in input ? (input.comparison ?? 'eq') : 'eq';
  let type: number;
  let payload: string;
  if ('choiceOperator' in input && input.choiceOperator !== undefined) {
    if (
      input.field !== 'tagId' ||
      comparison !== 'eq' ||
      (input.choiceOperator !== 'and' && input.choiceOperator !== 'or') ||
      typeof input.value !== 'number' ||
      !Number.isInteger(input.value) ||
      input.value < 1 ||
      input.value > maximumChoiceId
    )
      return invalid();
    type = valueTypes.choice;
    payload = unsigned(groups[input.choiceOperator]) + unsigned(input.value);
  } else if (isScopedFilter(input)) {
    if (input.value.fieldset) return invalid();
    type = valueTypes.scope;
    payload = node(input.value);
  } else if (
    input.field === 'soundProfile' &&
    typeof input.value === 'object'
  ) {
    const profile = soundProfileFilterSchema.parse(input.value);
    type = valueTypes.soundProfile;
    payload =
      unsigned(groups[profile.operator]) + unsigned(profile.traits.length);
    for (const trait of profile.traits) {
      const id = traitIds.get(trait.trait);
      if (id === undefined) return invalid();
      payload +=
        unsigned(id) +
        unsigned(Math.round(trait.lower * boundScale)) +
        unsigned(Math.round(trait.upper * boundScale));
    }
  } else if (typeof input.value === 'boolean') {
    type = valueTypes.boolean;
    payload = unsigned(Number(input.value));
  } else if (typeof input.value === 'string') {
    type = input.field === 'countryId' ? valueTypes.country : valueTypes.text;
    payload = type === valueTypes.country ? input.value : text(input.value);
  } else if (
    typeof input.value === 'number' &&
    Number.isFinite(input.value) &&
    input.value >= 0
  ) {
    const integer = Number.isInteger(input.value) && input.value < integerLimit;
    type = integer ? valueTypes.unsignedInteger : valueTypes.decimal;
    payload = integer
      ? unsigned(input.value)
      : text(JSON.stringify(input.value));
  } else return invalid();
  return (
    unsigned(field) +
    unsigned(comparisons[comparison] + comparisonCodeRadix * type) +
    payload
  );
}

export function encodeFilterTree(group: FilterGroup): string {
  return node(group);
}

export function decodeFilterTree(
  encoded: string,
  limits: { length: number; items: number; depth: number },
): FilterGroup {
  if (!encoded.length || encoded.length > limits.length) return invalid();
  let position = 0;
  let budget = limits.items;
  function digit() {
    const value = digits.get(encoded.charAt(position++));
    return value ?? invalid();
  }
  function integer(maximum = integerLimit - 1): number {
    const prefix = digit();
    let value: number;
    if (prefix < singleSymbolIntegerLimit) value = prefix;
    else if (prefix < extendedIntegerPrefixStart)
      value =
        singleSymbolIntegerLimit +
        (prefix - singleSymbolIntegerLimit) * integerRadix +
        digit();
    else {
      const range = integerRanges.find((range) => range.prefix === prefix);
      if (!range) return invalid();
      let offset = 0;
      for (let index = 0; index < range.digits; index++)
        offset = offset * integerRadix + digit();
      value = range.start + offset;
    }
    return value <= maximum ? value : invalid();
  }
  function readText(): string {
    const length = integer(
      Math.floor(
        ((encoded.length - position - 1) * bitsPerEncodedSymbol) / bitsPerByte,
      ),
    );
    const symbols = Math.ceil((length * bitsPerByte) / bitsPerEncodedSymbol);
    if (symbols > encoded.length - position) return invalid();
    const bytes = new Uint8Array(length);
    let bits = 0;
    let remaining = 0;
    let index = 0;
    for (let symbol = 0; symbol < symbols; symbol++) {
      bits = (bits << bitsPerEncodedSymbol) | digit();
      remaining += bitsPerEncodedSymbol;
      if (remaining >= bitsPerByte) {
        remaining -= bitsPerByte;
        bytes[index++] = (bits >>> remaining) & byteMask;
      }
      bits &= (1 << remaining) - 1;
    }
    if (bits !== 0) return invalid();
    try {
      return utf8Reader.decode(bytes);
    } catch (error) {
      if (error instanceof TypeError) return invalid();
      throw error;
    }
  }
  function group(operator: number, depth: number): FilterGroup {
    if (
      depth > limits.depth ||
      (operator !== groups.and && operator !== groups.or)
    )
      return invalid();
    const count = integer(budget);
    const items: FilterNode[] = [];
    for (let index = 0; index < count; index++) {
      if (--budget < 0) return invalid();
      const id = integer();
      if (id === fieldsetMarker || id === excludedFieldsetMarker) {
        const fieldset = fieldsetNames.get(integer());
        if (!fieldset) return invalid();
        items.push({
          ...group(integer(), depth + 1),
          fieldset,
          ...(id === excludedFieldsetMarker ? { excluded: true } : {}),
        });
        continue;
      }
      if (id === groups.and || id === groups.or) {
        items.push(group(id, depth + 1));
        continue;
      }
      const field = fieldNames.get(id);
      if (!field) return invalid();
      const header = integer();
      const comparison = comparisonNames.get(header % comparisonCodeRadix);
      const type = Math.floor(header / comparisonCodeRadix);
      if (!comparison) return invalid();
      if (type === valueTypes.choice) {
        if (field !== 'tagId' || comparison !== 'eq') return invalid();
        const choiceOperator = integer(groups.or);
        const value = integer(maximumChoiceId);
        if (value === 0) return invalid();
        items.push({
          field,
          value,
          choiceOperator: choiceOperator === groups.and ? 'and' : 'or',
        });
        continue;
      }
      if (type === valueTypes.scope) {
        if (comparison !== 'eq' && comparison !== 'ne') return invalid();
        items.push({
          field,
          value: group(integer(), depth + 1),
          ...(comparison === 'ne' ? { comparison } : {}),
        });
        continue;
      }
      if (type === valueTypes.soundProfile) {
        if (field !== 'soundProfile' || comparison !== 'eq') return invalid();
        const operator = integer(1);
        const traitCount = integer(traitNames.size);
        if (!traitCount) return invalid();
        const traits = [];
        const selected = new Set<string>();
        for (let trait = 0; trait < traitCount; trait++) {
          const name = traitNames.get(integer());
          if (!name || selected.has(name)) return invalid();
          selected.add(name);
          const lower = integer(10 * boundScale) / boundScale;
          const upper = integer(10 * boundScale) / boundScale;
          if (lower > upper) return invalid();
          traits.push({ trait: name, lower, upper });
        }
        items.push({
          field,
          value: { operator: operator === groups.and ? 'and' : 'or', traits },
        });
        continue;
      }
      let value: number | string | boolean;
      if (type === valueTypes.unsignedInteger) value = integer();
      else if (type === valueTypes.boolean) value = Boolean(integer(1));
      else if (type === valueTypes.country)
        value = alphabet.charAt(digit()) + alphabet.charAt(digit());
      else if (type === valueTypes.text) value = readText();
      else if (type === valueTypes.decimal) {
        const literal = readText();
        if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(literal))
          return invalid();
        value = Number(literal);
        if (!Number.isFinite(value) || value < 0) return invalid();
      } else return invalid();
      items.push({
        field,
        value,
        ...(comparison !== 'eq' ? { comparison } : {}),
      });
    }
    return { operator: operator === groups.and ? 'and' : 'or', items };
  }
  const root = integer();
  let result: FilterGroup;
  if (root === fieldsetMarker || root === excludedFieldsetMarker) {
    const fieldset = fieldsetNames.get(integer());
    if (!fieldset) return invalid();
    result = {
      ...group(integer(), 0),
      fieldset,
      ...(root === excludedFieldsetMarker ? { excluded: true } : {}),
    };
  } else result = group(root, 0);
  if (position !== encoded.length) return invalid();
  return result;
}
