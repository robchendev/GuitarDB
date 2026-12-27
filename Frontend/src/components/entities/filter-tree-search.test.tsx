import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import {
  readFilterTree,
  serializeFilterTree,
  maxFilterLength,
} from '@/lib/entities/filter-tree';
import type { FilterGroup } from '@/types/entity-filters';
import { DEFAULT_SOUND_PROFILE_MINIMUM_ANSWERS } from '@/config/constants';
import { soundProfileTraits } from '@/lib/sound-profile/traits';
import { MAXIMUM_ANSWER_COUNT } from '@/lib/sound-profile/filter';

import { booleanFilter, choiceFilter, numberFilter } from './filter-options';
import { FilterTreeSearch } from './filter-tree-search';

const fields = [
  {
    ...numberFilter('soundProfile', 'Sound Profile'),
    valueType: 'soundProfile' as const,
  },
  numberFilter('scaleLength', 'Scale length (mm)'),
  booleanFilter('lockingTuners', 'Locking tuners'),
  choiceFilter('guitarType', 'Guitar type', {
    1: 'Acoustic',
    2: 'Classical',
    3: 'Solid-body electric',
    4: 'Hollow or semi-hollow electric',
  }),
];

async function addSoundProfile(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getAllByRole('button', { name: 'Add field' })[0]!);
  await user.click(screen.getByRole('button', { name: 'Sound Profile' }));
  return within(screen.getByRole('dialog', { name: 'Sound Profile' }));
}

function readHarness() {
  return readFilterTree(
    new URLSearchParams({
      filters: screen.getByLabelText('Filter URL').textContent ?? '',
    }),
    fields,
    'guitars',
  );
}

it('prevents applying a compound filter that would exceed the URL budget', async () => {
  const user = userEvent.setup();
  const initial: FilterGroup = {
    operator: 'and',
    items: Array.from({ length: 5 }, () => ({
      field: 'soundProfile',
      value: {
        operator: 'and',
        traits: soundProfileTraits.map(({ key }) => ({
          trait: key,
          lower: 0,
          upper: 10,
          minimumAnswers: MAXIMUM_ANSWER_COUNT,
        })),
      },
    })),
  };
  while (JSON.stringify(initial).length < maxFilterLength - 120)
    initial.items.push({
      field: 'scaleLength',
      value: 648.125,
      comparison: 'gte',
    });
  render(<Harness initial={initial} />);
  expect(readHarness()).toEqual({ group: initial });
  const dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Check all' }));
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled();
  expect(dialog.getByRole('alert')).toHaveTextContent(
    'This filter exceeds the URL filter limit.',
  );
});

it('preserves a dismissed precise dialog draft and applies only checked valid traits', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  let dialog = await addSoundProfile(user);
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled();
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  const lower = dialog.getByRole('textbox', { name: 'Tone min' });
  await user.clear(lower);
  await user.type(lower, '-1.234');
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  expect(screen.getByLabelText('Filter URL')).toHaveTextContent('');
  dialog = await addSoundProfile(user);
  expect(dialog.getByRole('textbox', { name: 'Tone min' })).toHaveValue(
    '-1.234',
  );
  const toneMaximum = dialog.getByRole('textbox', { name: 'Tone max' });
  await user.clear(toneMaximum);
  await user.type(toneMaximum, '.5');
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled();
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  dialog = await addSoundProfile(user);
  expect(dialog.getByRole('textbox', { name: 'Tone max' })).toHaveValue('.5');
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Attack' }));
  const upper = dialog.getByRole('textbox', { name: 'Attack max' });
  await user.clear(upper);
  await user.type(upper, 'invalid');
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled();
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Attack' }));
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(readHarness()).toEqual({
    group: {
      operator: 'and',
      items: [
        {
          field: 'soundProfile',
          value: {
            operator: 'and',
            traits: [
              {
                trait: 'tone',
                lower: 3.766,
                upper: 5.5,
                minimumAnswers: DEFAULT_SOUND_PROFILE_MINIMUM_ANSWERS,
              },
            ],
          },
        },
      ],
    },
  });
});

it('keeps linked minimums and separate filter drafts isolated through removal and reopening', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  let dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Attack' }));
  const toneMinimum = dialog.getByRole('textbox', {
    name: 'Tone min. votes',
  });
  await user.clear(toneMinimum);
  await user.type(toneMinimum, '7');
  expect(
    dialog.getByRole('textbox', { name: 'Attack min. votes' }),
  ).toHaveValue('7');
  await user.click(
    dialog.getByRole('button', { name: 'Unlink Tone min. votes' }),
  );
  const attackMinimum = dialog.getByRole('textbox', {
    name: 'Attack min. votes',
  });
  await user.clear(attackMinimum);
  await user.type(attackMinimum, '2');
  await user.click(
    dialog.getByRole('button', { name: 'Link Attack min. votes' }),
  );
  expect(dialog.getByRole('textbox', { name: 'Tone min. votes' })).toHaveValue(
    '2',
  );
  await user.click(
    dialog.getByRole('button', { name: 'Unlink Tone min. votes' }),
  );
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  dialog = await addSoundProfile(user);
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Tone' }),
  ).not.toBeChecked();
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Sustain' }));
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  await user.click(
    screen.getAllByRole('button', { name: /Sound Profile \(AND\):/ })[0]!,
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(
    dialog.getByRole('button', { name: 'Link Tone min. votes' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await user.clear(dialog.getByRole('textbox', { name: 'Tone min' }));
  await user.type(dialog.getByRole('textbox', { name: 'Tone min' }), '-2.345');
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getAllByRole('button', { name: 'Clear Sound Profile filter' })[1]!,
  );
  await user.click(
    screen.getByRole('button', { name: /Sound Profile \(AND\):/ }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Tone min' })).toHaveValue(
    '-2.345',
  );
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Sustain' }),
  ).not.toBeChecked();
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Sustain' }));
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  await user.click(
    screen.getAllByRole('button', { name: /Sound Profile \(AND\):/ })[1]!,
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  await user.clear(dialog.getByRole('textbox', { name: 'Sustain min' }));
  await user.type(
    dialog.getByRole('textbox', { name: 'Sustain min' }),
    '-3.456',
  );
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getAllByRole('button', { name: 'Clear Sound Profile filter' })[0]!,
  );
  await user.click(
    screen.getByRole('button', { name: /Sound Profile \(AND\):/ }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Sustain min' })).toHaveValue(
    '-3.456',
  );
});

it('restores URL filters and applies keyboard-selected operator and precise bounds', async () => {
  const user = userEvent.setup();
  const initial: FilterGroup = {
    operator: 'or',
    items: [
      {
        field: 'soundProfile',
        value: {
          operator: 'or',
          traits: [
            { trait: 'tone', lower: 4.123, upper: 6.5, minimumAnswers: 0 },
          ],
        },
      },
      { field: 'lockingTuners', value: true },
    ],
  };
  render(<Harness initial={initial} />);
  expect(
    screen.getByRole('button', { name: /Sound Profile \(OR\):/ }),
  ).toHaveTextContent('Tone: -0.877 to 1.5');
  await user.click(
    screen.getByRole('button', { name: /Sound Profile \(OR\):/ }),
  );
  const dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  dialog.getByRole('button', { name: 'OR' }).focus();
  await user.keyboard(' ');
  expect(dialog.getByRole('button', { name: 'AND' })).toHaveFocus();
  expect(dialog.getByRole('textbox', { name: 'Tone min' })).toHaveValue(
    '-0.877',
  );
  fireEvent.change(dialog.getByRole('slider', { name: 'Tone max range' }), {
    target: { value: '2.1' },
  });
  expect(dialog.getByRole('textbox', { name: 'Tone max' })).toHaveValue('2.1');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(readHarness()).toEqual({
    group: {
      ...initial,
      items: [
        {
          field: 'soundProfile',
          value: {
            operator: 'and',
            traits: [
              { trait: 'tone', lower: 4.123, upper: 7.1, minimumAnswers: 0 },
            ],
          },
        },
        initial.items[1],
      ],
    },
  });
});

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

it('applies Is not selected before the Guitar type value', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Guitar type' }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Guitar type comparison' }),
    'ne',
  );
  await user.click(screen.getByRole('combobox', { name: 'Guitar type' }));
  await user.type(
    screen.getByRole('combobox', { name: 'Guitar type' }),
    'Acoustic',
  );
  await user.keyboard('{Enter}');
  await user.click(await screen.findByRole('option', { name: 'Acoustic' }));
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
      items: [{ field: 'guitarType', value: 1, comparison: 'ne' }],
    },
  });
});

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
