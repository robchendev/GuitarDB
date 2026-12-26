import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import {
  readFilterTree,
  serializeFilterTree,
} from '@/lib/entities/filter-tree';
import type { FilterGroup } from '@/types/entity-filters';

import { booleanFilter, choiceFilter, numberFilter } from './filter-options';
import { FilterTreeSearch } from './filter-tree-search';

const fields = [
  numberFilter('scaleLength', 'Scale length (mm)'),
  booleanFilter('lockingTuners', 'Locking tuners'),
  choiceFilter('guitarType', 'Guitar type', {
    1: 'Acoustic',
    3: 'Solid-body electric',
  }),
];

function Harness({ initial }: { initial: FilterGroup }) {
  const [group, setGroup] = useState(initial);
  return (
    <>
      <FilterTreeSearch
        state={{ group }}
        fields={fields}
        label="Guitar filters"
        onChange={setGroup}
      />
      <output aria-label="Filter URL">{serializeFilterTree(group)}</output>
    </>
  );
}

it('edits decimal thresholds and boolean values without losing nested conditions or comparisons', async () => {
  const user = userEvent.setup();
  render(
    <Harness
      initial={{
        operator: 'and',
        items: [
          { field: 'scaleLength', value: 648.125, comparison: 'gte' },
          {
            operator: 'or',
            items: [
              { field: 'lockingTuners', value: false },
              { field: 'guitarType', value: 3 },
            ],
          },
        ],
      }}
    />,
  );
  const input = screen.getByRole('spinbutton', { name: 'Scale length (mm)' });
  await user.clear(input);
  await user.type(input, '650.375');
  await user.tab();
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Scale length (mm) comparison' }),
    'lt',
  );
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Locking tuners' }),
    'true',
  );
  const encoded = screen.getByLabelText('Filter URL').textContent ?? '';
  expect(
    readFilterTree(
      new URLSearchParams({ filters: encoded }),
      fields,
      'guitars',
    ),
  ).toEqual({
    group: {
      operator: 'and',
      items: [
        { field: 'scaleLength', value: 650.375, comparison: 'lt' },
        {
          operator: 'or',
          items: [
            { field: 'lockingTuners', value: true },
            { field: 'guitarType', value: 3 },
          ],
        },
      ],
    },
  });
});

it('adds and removes an unknown numeric filter through the field picker', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Scale length (mm)' }));
  await user.click(screen.getByRole('button', { name: 'Unknown' }));
  expect(
    readFilterTree(
      new URLSearchParams({
        filters: screen.getByLabelText('Filter URL').textContent ?? '',
      }),
      fields,
      'guitars',
    ),
  ).toEqual({
    group: {
      operator: 'and',
      items: [{ field: 'scaleLength', value: null, comparison: 'isNull' }],
    },
  });
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Scale length (mm) comparison' }),
    'isNotNull',
  );
  expect(screen.getByLabelText('Filter URL')).toHaveTextContent('isNotNull');
  await user.click(
    screen.getByRole('button', { name: 'Remove Scale length (mm) filter' }),
  );
  expect(screen.getByLabelText('Filter URL')).toHaveTextContent('');
});
