import { describe, expect, it } from 'vitest';

import vectors from '../../../../Backend.Tests/Fixtures/search-filter-encoding.json';
import type { FilterGroup } from '@/types/entity-filters';
import { soundProfileTraits } from '@/lib/sound-profile/traits';

import {
  decodeFilterTree,
  encodeFilterTree,
  FilterEncodingError,
} from './filter-tree-encoding';
import { maxFilterDepth, maxFilterItems, maxFilterLength } from './filter-tree';

const limits = {
  length: maxFilterLength,
  items: maxFilterItems,
  depth: maxFilterDepth,
};

describe('compact search filters', () => {
  it('restores shared scalar, date, boolean, nested and precise profile search vectors', () => {
    for (const vector of vectors) {
      const tree = vector.tree as FilterGroup;
      expect(decodeFilterTree(vector.encoded, limits)).toEqual(tree);
      if (!('apiOnly' in vector && vector.apiOnly))
        expect(encodeFilterTree(tree)).toBe(vector.encoded);
    }
  });

  it('round trips unsigned boundaries, floating precision and all comparisons', () => {
    const tree: FilterGroup = {
      operator: 'or',
      items: [0, 48, 49, 688, 689, 4784, 4785, 2_147_483_647].map((value) => ({
        field: 'reviewCount',
        value,
      })),
    };
    for (const comparison of ['eq', 'ne', 'gte', 'gt', 'lte', 'lt'] as const)
      tree.items.push({
        field: 'scaleLength',
        value: 648.123456789123,
        comparison,
      });
    const decoded = decodeFilterTree(encodeFilterTree(tree), limits);
    expect(decoded).toEqual({
      ...tree,
      items: tree.items.map((item) =>
        'comparison' in item && item.comparison === 'eq'
          ? { field: item.field, value: item.value }
          : item,
      ),
    });
    for (const value of [1e-100, Number.MIN_VALUE, 1e28, Number.MAX_VALUE]) {
      const scalar: FilterGroup = {
        operator: 'and',
        items: [{ field: 'scaleLength', value }],
      };
      expect(decodeFilterTree(encodeFilterTree(scalar), limits)).toEqual(
        scalar,
      );
    }
  });

  it('accepts structurally bounded large searches and rejects oversized or malformed payloads', () => {
    const profile: FilterGroup['items'][number] = {
      field: 'soundProfile',
      value: {
        operator: 'or',
        traits: soundProfileTraits.map(({ key }) => ({
          trait: key,
          lower: 4,
          upper: 6,
        })),
      },
    };
    const tree: FilterGroup = {
      operator: 'and',
      items: Array.from({ length: 32 }, () => profile),
    };
    const encoded = encodeFilterTree(tree);
    expect(JSON.stringify(tree).length).toBeGreaterThan(maxFilterLength);
    expect(decodeFilterTree(encoded, limits)).toEqual(tree);
    const tooMany = encodeFilterTree({
      ...tree,
      items: [...tree.items, profile],
    });
    expect(() => decodeFilterTree(tooMany, limits)).toThrow(
      FilterEncodingError,
    );
    for (const payload of [
      '',
      '0',
      '0120',
      '0120Oa0',
      '01-0000000',
      '01270',
      '012N70',
      '015800',
      '015802000000',
      '018w1_',
      '018w1--',
      '018w1_M',
      '0120?',
      '017N723',
      '017N70',
      '017N710',
      '017N813',
      '012N713',
      '01' + '-'.repeat(maxFilterLength),
    ])
      expect(() => decodeFilterTree(payload, limits)).toThrow(
        FilterEncodingError,
      );
    expect(() => decodeFilterTree('010101010100', limits)).toThrow(
      FilterEncodingError,
    );
    for (const value of [false, '3', 0, 1.5, 2_147_483_648]) {
      const invalid: FilterGroup = {
        operator: 'and',
        items: [{ field: 'tagId', value, choiceOperator: 'or' }],
      };
      expect(() => encodeFilterTree(invalid)).toThrow(FilterEncodingError);
    }
  });
});
