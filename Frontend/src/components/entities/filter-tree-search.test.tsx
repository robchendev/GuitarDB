import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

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

it('adds, compares and clears a decimal filter through the field picker', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Scale length (mm)' }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Scale length (mm) comparison' }),
    'gte',
  );
  await user.type(
    screen.getByRole('spinbutton', { name: /Scale length \(mm\)/ }),
    '648.125',
  );
  await user.click(screen.getByRole('button', { name: 'Add' }));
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
      items: [{ field: 'scaleLength', value: 648.125, comparison: 'gte' }],
    },
  });
  await user.click(
    screen.getByRole('button', { name: 'Clear scale length (mm) filter' }),
  );
  expect(screen.getByLabelText('Filter URL')).toHaveTextContent('');
});

it.each([
  { field: 'Locking tuners', key: 'lockingTuners', choice: 'Yes', value: true },
  { field: 'Guitar type', key: 'guitarType', choice: 'Acoustic', value: 1 },
])(
  'applies Is not selected before the $field value',
  async ({ field, key, choice, value }) => {
    const user = userEvent.setup();
    render(<Harness initial={{ operator: 'and', items: [] }} />);
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    await user.click(screen.getByRole('button', { name: field }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: `${field} comparison` }),
      'ne',
    );
    if (typeof value === 'boolean') {
      await user.click(screen.getByRole('button', { name: choice }));
    } else {
      await user.click(screen.getByRole('combobox', { name: field }));
      await user.type(screen.getByRole('combobox', { name: field }), choice);
      await user.keyboard('{Enter}');
      await user.click(await screen.findByRole('option', { name: choice }));
    }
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
        items: [{ field: key, value, comparison: 'ne' }],
      },
    });
  },
);

it('resets a numeric comparison when switching to a boolean field before adding it', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Scale length (mm)' }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Scale length (mm) comparison' }),
    'gte',
  );
  await user.click(
    screen.getByRole('button', { name: 'Back to previous field level' }),
  );
  await user.click(screen.getByRole('button', { name: 'Locking tuners' }));
  await user.click(screen.getByRole('button', { name: 'No' }));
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
      items: [{ field: 'lockingTuners', value: false }],
    },
  });
});

it.each(['isNull', 'isNotNull'])(
  'reports a stale %s filter URL instead of accepting it',
  async (comparison) => {
    const onChange = vi.fn();
    const state = readFilterTree(
      new URLSearchParams({
        filters: JSON.stringify({
          operator: 'and',
          items: [{ field: 'scaleLength', value: null, comparison }],
        }),
      }),
      fields,
      'guitars',
    );
    render(
      <FilterTreeSearch
        state={state}
        fields={fields}
        label="Guitar filters"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The filters in this URL are invalid.',
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onChange).toHaveBeenCalledWith({ operator: 'and', items: [] });
  },
);
