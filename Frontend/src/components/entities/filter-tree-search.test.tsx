import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { filterMatching } from '@/config/filter-match-labels';

import {
  readFilterTree,
  serializeFilterTree,
  maxFilterItems,
  maxFilterDepth,
  maxFilterLength,
} from '@/lib/entities/filter-tree';
import type {
  FilterField,
  FilterGroup,
  FilterContext,
  FilterContexts,
  FilterTreeConfig,
} from '@/types/entity-filters';
import { decodeFilterTree } from '@/lib/entities/filter-tree-encoding';
import { soundProfileTraits } from '@/lib/sound-profile/traits';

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
  const existing = screen.queryByRole('dialog', { name: 'Sound Profile' });
  if (existing)
    await user.click(within(existing).getByRole('button', { name: 'Close' }));
  await user.click(screen.getAllByRole('button', { name: 'Add field' })[0]!);
  await user.click(screen.getByRole('button', { name: 'Sound Profile' }));
  return within(screen.getByRole('dialog', { name: 'Sound Profile' }));
}

async function selectMatch(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  value: 'eq' | 'and' | 'ne' | 'gte' | 'lt',
) {
  const choice = [
    ...filterMatching.choices,
    ...filterMatching.comparisons,
  ].find((choice) => choice.value === value);
  if (!choice) throw new Error('Missing matching configuration.');
  await user.click(screen.getByRole('button', { name: label }));
  await user.click(
    screen.getByRole('radio', {
      name: `${choice.label}${choice.description ? ` (${choice.description})` : ''}`,
    }),
  );
}

function readHarness() {
  const encoded = screen.getByLabelText('Filter URL').textContent;
  return readFilterTree(
    new URLSearchParams(encoded ? { filters: encoded } : {}),
    fields,
    'guitars',
  );
}

function addFieldButton(group: HTMLElement) {
  return within(group)
    .getAllByRole('button', { name: 'Add field' })
    .find((button) => button.closest('[role=group]') === group)!;
}

async function removeCriterion(
  user: ReturnType<typeof userEvent.setup>,
  trigger: HTMLElement,
  label: string,
) {
  await user.click(trigger);
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: `Remove ${label} filter`,
    }),
  );
}

it('starts every new dialog with all traits and full ranges while preserving dismissed selections', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  let dialog = await addSoundProfile(user);
  expect(dialog.getByRole('checkbox', { name: 'Check all' })).toBeChecked();
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(readHarness()).toEqual({
    group: {
      operator: 'and',
      items: [
        {
          field: 'soundProfile',
          value: {
            operator: 'and',
            traits: soundProfileTraits.map(({ key }) => ({
              trait: key,
              lower: 0,
              upper: 10,
            })),
          },
        },
      ],
    },
  });
  dialog = await addSoundProfile(user);
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('-5');
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('5');
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile: Sound Profile' }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Tone' }),
  ).not.toBeChecked();
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Sustain' }),
  ).toBeChecked();
});

it('preserves a dismissed precise dialog draft and applies only checked valid traits', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  let dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Check all' }));
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled();
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  const lower = dialog.getByRole('textbox', { name: 'Tone min.' });
  await user.clear(lower);
  await user.type(lower, '-1.234');
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  expect(screen.getByLabelText('Filter URL')).toHaveTextContent('');
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile: Sound Profile' }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue(
    '-1.234',
  );
  const toneMaximum = dialog.getByRole('textbox', { name: 'Tone max.' });
  await user.clear(toneMaximum);
  await user.type(toneMaximum, '.5');
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled();
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile: Sound Profile' }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('.5');
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Attack' }));
  const upper = dialog.getByRole('textbox', { name: 'Attack max.' });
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
              },
            ],
          },
        },
      ],
    },
  });
});

it('keeps separate filter drafts isolated through removal and reopening', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  let dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Check all' }));
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  dialog = await addSoundProfile(user);
  expect(dialog.getByRole('checkbox', { name: 'Filter Tone' })).toBeChecked();
  await user.click(dialog.getByRole('checkbox', { name: 'Check all' }));
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Sustain' }));
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getAllByRole('button', { name: 'Sound Profile condition' })[0]!,
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  await user.clear(dialog.getByRole('textbox', { name: 'Tone min.' }));
  await user.type(dialog.getByRole('textbox', { name: 'Tone min.' }), '-2.345');
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await removeCriterion(
    user,
    screen.getAllByRole('button', { name: 'Sound Profile condition' })[1]!,
    'Sound Profile',
  );
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue(
    '-2.345',
  );
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Sustain' }),
  ).not.toBeChecked();
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Check all' }));
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Sustain' }));
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getAllByRole('button', { name: 'Sound Profile condition' })[1]!,
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  await user.clear(dialog.getByRole('textbox', { name: 'Sustain min.' }));
  await user.type(
    dialog.getByRole('textbox', { name: 'Sustain min.' }),
    '-3.456',
  );
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await removeCriterion(
    user,
    screen.getAllByRole('button', { name: 'Sound Profile condition' })[0]!,
    'Sound Profile',
  );
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Sustain min.' })).toHaveValue(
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
          traits: [{ trait: 'tone', lower: 4.123, upper: 6.5 }],
        },
      },
      { field: 'lockingTuners', value: true },
    ],
  };
  render(<Harness initial={initial} />);
  expect(
    screen.getByRole('button', { name: /^Sound Profile: Tone:/ }),
  ).toHaveTextContent('Tone: -0.877 to 1.5');
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  const dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  dialog.getByRole('button', { name: 'OR' }).focus();
  await user.keyboard(' ');
  expect(dialog.getByRole('button', { name: 'AND' })).toHaveFocus();
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue(
    '-0.877',
  );
  fireEvent.change(dialog.getByRole('slider', { name: 'Tone max. range' }), {
    target: { value: '2.1' },
  });
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('2.1');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(readHarness()).toEqual({
    group: {
      ...initial,
      items: [
        {
          field: 'soundProfile',
          value: {
            operator: 'and',
            traits: [{ trait: 'tone', lower: 4.123, upper: 7.1 }],
          },
        },
        initial.items[1],
      ],
    },
  });
});

it('moves the nearest bound on track presses without changing the other precise value', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  const dialog = await addSoundProfile(user);
  await user.click(dialog.getByRole('checkbox', { name: 'Check all' }));
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  const lower = dialog.getByRole('textbox', { name: 'Tone min.' });
  const upper = dialog.getByRole('textbox', { name: 'Tone max.' });
  fireEvent.change(lower, { target: { value: '-1.234' } });
  fireEvent.change(upper, { target: { value: '2.345' } });
  const minimumRange = dialog.getByRole('slider', { name: 'Tone min. range' });
  const maximumRange = dialog.getByRole('slider', { name: 'Tone max. range' });
  minimumRange.style.setProperty('--thumb-target-size', '24px');
  minimumRange.getBoundingClientRect = () => new DOMRect(0, 0, 124, 24);
  const band = minimumRange.parentElement!;
  function press(value: number) {
    fireEvent(
      band,
      new MouseEvent('pointerdown', {
        bubbles: true,
        button: 0,
        clientX: 12 + (value + 5) * 10,
        clientY: 12,
      }),
    );
  }
  press(4);
  expect(lower).toHaveValue('-1.234');
  expect(upper).toHaveValue('4');
  expect(maximumRange).toHaveFocus();
  press(-4);
  expect(lower).toHaveValue('-4');
  expect(upper).toHaveValue('4');
  expect(minimumRange).toHaveFocus();
  press(5);
  press(-5);
  expect(lower).toHaveValue('-5');
  expect(upper).toHaveValue('5');
  fireEvent.change(lower, { target: { value: '0' } });
  fireEvent.change(upper, { target: { value: '0' } });
  press(1);
  expect(lower).toHaveValue('0');
  expect(upper).toHaveValue('1');
  press(-1);
  expect(lower).toHaveValue('-1');
  expect(upper).toHaveValue('1');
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
                lower: 4,
                upper: 6,
              },
            ],
          },
        },
      ],
    },
  });
});

function Harness({
  initial,
  definitions = fields,
  context,
  contexts,
  defaults,
}: {
  initial: FilterGroup;
  definitions?: readonly FilterField[];
  context?: FilterContext;
  contexts?: FilterContexts;
  defaults?: FilterTreeConfig['defaults'];
}) {
  const [group, setGroup] = useState(initial);
  return (
    <>
      <FilterTreeSearch
        state={{ group }}
        config={{
          root: context ?? {
            label: 'guitars',
            fields: definitions,
            scopes: {},
            fieldsets: {},
          },
          contexts: contexts ?? {},
          matching: filterMatching,
          ...(defaults ? { defaults } : {}),
        }}
        label="Guitar filters"
        onChange={setGroup}
      />
      <output aria-label="Filter URL">{serializeFilterTree(group)}</output>
    </>
  );
}

it.each(['count', 'depth'])(
  'rejects a selection exceeding the filter %s limit without losing checked choices',
  async (limit) => {
    let group: FilterGroup = {
      operator: 'and',
      items: [{ field: 'guitarType', value: 1 }],
    };
    if (limit === 'count')
      group.items.push(
        ...Array.from({ length: maxFilterItems - 1 }, () => ({
          field: 'scaleLength',
          value: 648,
        })),
      );
    else
      for (let depth = 0; depth < maxFilterDepth; depth++)
        group = { operator: 'and', items: [group] };
    render(<Harness initial={group} />);
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', {
      name: 'Guitar type: Acoustic',
    });

    await user.click(trigger);
    await user.click(screen.getByRole('checkbox', { name: 'Classical' }));
    expect(
      within(screen.getByRole('dialog')).getByRole('alert'),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Acoustic' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Classical' }),
    ).not.toBeChecked();
    expect(readHarness()).toEqual({ group });
  },
);

function currentTree() {
  return decodeFilterTree(screen.getByLabelText('Filter URL').textContent, {
    length: maxFilterLength,
    items: maxFilterItems,
    depth: maxFilterDepth,
  });
}

const defaultBrand = choiceFilter('brandId', 'Brand', { 1: 'Acme' });
const defaultContext: FilterContext = {
  label: 'guitars',
  fields: [defaultBrand, numberFilter('scaleLength', 'Scale length (mm)')],
  scopes: {
    brandId: {
      context: 'brands',
      matchLabels: { positive: 'Has', negative: "Doesn't have" },
    },
  },
  fieldsets: {},
};
const defaultContexts: FilterContexts = {
  brands: {
    label: 'brands',
    fields: [{ ...defaultBrand, label: 'Name' }],
    scopes: {},
    fieldsets: {},
  },
};
const defaultScopes = [{ field: 'brandId', identity: 'brandId' }];

it('uses the same scope and identity query for configured defaults and explicitly added relationships', async () => {
  const user = userEvent.setup();
  render(
    <Harness
      initial={{ operator: 'and', items: [] }}
      context={defaultContext}
      contexts={defaultContexts}
      defaults={defaultScopes}
    />,
  );
  expect(readHarness()).toEqual({ group: { operator: 'and', items: [] } });
  await user.click(screen.getByRole('button', { name: 'Name: Name' }));
  await user.click(screen.getByRole('checkbox', { name: 'Acme' }));
  await user.keyboard('{Escape}');
  const expected = {
    field: 'brandId',
    value: { operator: 'and', items: [{ field: 'brandId', value: 1 }] },
  };
  expect(currentTree().items).toEqual([expected]);
  expect(
    within(screen.getByRole('group', { name: 'Brand' })).getByRole('button', {
      name: 'Name: Acme',
    }),
  ).toBeInTheDocument();
  await addInGroup(user, 'Guitar filters');
  await user.click(screen.getByRole('button', { name: 'Brand' }));
  await user.click(screen.getByRole('button', { name: 'Name' }));
  await user.click(screen.getByRole('checkbox', { name: 'Acme' }));
  expect(currentTree().items).toEqual([expected, expected]);
});

it('restores a configured scope without duplication and keeps flat bookmarked criteria in their wire order', async () => {
  const initial: FilterGroup = {
    operator: 'and',
    items: [
      { field: 'scaleLength', value: 648 },
      { field: 'brandId', value: 1, comparison: 'ne' },
      {
        field: 'brandId',
        comparison: 'ne',
        value: {
          operator: 'and',
          items: [{ field: 'brandId', value: 1, comparison: 'ne' }],
        },
      },
    ],
  };
  render(
    <Harness
      initial={initial}
      context={defaultContext}
      contexts={defaultContexts}
      defaults={defaultScopes}
    />,
  );
  const user = userEvent.setup();
  expect(screen.getAllByRole('group', { name: 'Brand' })).toHaveLength(1);
  expect(currentTree()).toEqual(initial);
  const scope = screen.getByRole('group', { name: 'Brand' });
  await user.click(within(scope).getByRole('button', { name: 'Name: ≠ Acme' }));
  expect(screen.getByRole('checkbox', { name: 'Acme' })).toBeChecked();
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Brand: ≠ Brand' }));
  expect(screen.getByRole('radio', { name: "Doesn't have" })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'Has' }));
  expect(currentTree().items).toEqual([
    ...initial.items.slice(0, 2),
    {
      field: 'brandId',
      value: {
        operator: 'and',
        items: [{ field: 'brandId', value: 1, comparison: 'ne' }],
      },
    },
  ]);
  await user.click(screen.getByRole('button', { name: 'Brand: Brand' }));
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Remove Brand filter',
    }),
  );
  expect(
    screen.queryByRole('group', { name: 'Brand' }),
  ).not.toBeInTheDocument();
  expect(
    addFieldButton(screen.getByRole('group', { name: 'Guitar filters' })),
  ).toHaveFocus();
  expect(currentTree().items).toEqual(initial.items.slice(0, 2));
});

it('exempts ineffective automatic defaults but reserves limits for explicit drafts and effective default scopes', async () => {
  const initial: FilterGroup = {
    operator: 'and',
    items: Array.from({ length: maxFilterItems - 1 }, () => ({
      field: 'scaleLength',
      value: 648,
    })),
  };
  render(
    <Harness
      initial={initial}
      context={defaultContext}
      contexts={defaultContexts}
      defaults={defaultScopes}
    />,
  );
  const user = userEvent.setup();
  const scope = screen.getByRole('group', { name: 'Brand' });
  await user.click(screen.getByRole('button', { name: 'Name: Name' }));
  await user.click(screen.getByRole('checkbox', { name: 'Acme' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Filter limit reached');
  expect(screen.getByRole('checkbox', { name: 'Acme' })).not.toBeChecked();
  expect(currentTree()).toEqual(initial);
  await user.keyboard('{Escape}');
  await removeCriterion(
    user,
    screen.getByRole('button', { name: 'Name: Name' }),
    'Name',
  );
  await addInGroup(user, 'Brand');
  await user.click(screen.getByRole('button', { name: 'Name' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Filter limit reached');
  expect(
    within(scope).queryByRole('button', { name: 'Name: Name' }),
  ).not.toBeInTheDocument();
  expect(currentTree()).toEqual(initial);
});

async function addInGroup(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  const group = screen.getByRole('group', { name });
  const button = within(group)
    .getAllByRole('button', { name: 'Add field' })
    .find((button) => button.closest('[role=group]') === group)!;
  await user.click(button);
}

it('creates a related scope beside quick fields and negates its complete child query', async () => {
  const brand = choiceFilter('brandId', 'Brand', { 1: 'Acme' });
  const country: FilterField = {
    key: 'countryId',
    label: 'Country',
    valueType: 'country',
    fixedChoices: true,
    Options: ({ children, value }) =>
      children({
        results: [{ id: 'us', name: 'United States' }],
        name: value === 'us' ? 'United States' : undefined,
        pending: false,
        error: null,
        selectedError: null,
        selectedResolved: true,
      }),
  };
  const target: FilterContext = {
    label: 'brands',
    fields: [country],
    scopes: {},
    fieldsets: {},
  };
  const context: FilterContext = {
    label: 'guitars',
    fields: [brand],
    scopes: {
      brandId: {
        context: 'brands',
        matchLabels: { positive: 'Has', negative: "Doesn't have" },
      },
    },
    fieldsets: {},
  };
  const user = userEvent.setup();
  render(
    <Harness
      initial={{ operator: 'and', items: [] }}
      definitions={[brand]}
      context={context}
      contexts={{ brands: target }}
      defaults={[{ field: brand.key }]}
    />,
  );
  await addInGroup(user, 'Guitar filters');
  await user.click(screen.getByRole('button', { name: 'Brand' }));
  expect(readHarness()).toEqual({ group: { operator: 'and', items: [] } });
  await user.click(screen.getByRole('button', { name: 'Country' }));
  await user.click(screen.getByRole('checkbox', { name: 'United States' }));
  await user.keyboard('{Escape}');
  const trigger = within(
    screen.getByRole('group', { name: 'Brand' }),
  ).getByRole('button', { name: 'Brand: Brand' });
  await user.click(trigger);
  await user.click(screen.getByRole('radio', { name: "Doesn't have" }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  expect(screen.getByRole('radio', { name: "Doesn't have" })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: "Doesn't have" }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const expected: FilterGroup = {
    operator: 'and',
    items: [
      {
        field: 'brandId',
        comparison: 'ne',
        value: {
          operator: 'and',
          items: [{ field: 'countryId', value: 'us' }],
        },
      },
    ],
  };
  expect(currentTree()).toEqual(expected);
  expect(
    readFilterTree(
      new URLSearchParams({ filters: serializeFilterTree(expected) }),
      [brand],
      'guitars',
      context,
      { brands: target },
    ),
  ).toEqual({ group: expected });
});

it('keeps Material and Construction / Grade criteria attached to their selected part', async () => {
  const material = choiceFilter('topMaterialId', 'Top material', {
    1: 'Spruce',
  });
  const grade = choiceFilter(
    'topMaterialConstructionGradeId',
    'Top construction',
    { 1: 'Solid' },
  );
  const back = choiceFilter('backMaterialId', 'Back material', { 2: 'Maple' });
  const context: FilterContext = {
    label: 'guitars',
    fields: [material, grade, back],
    scopes: {},
    categories: [
      {
        key: 'materials',
        label: 'Materials',
        fieldset: 'materials',
        items: [],
      },
    ],
    fieldsets: {
      materials: {
        label: 'Materials',
        matchLabels: { positive: 'Has', negative: "Doesn't have" },
        fields: [],
        parts: ['topMaterial', 'backMaterial'],
      },
      topMaterial: {
        label: 'Top',
        matchLabels: { positive: 'Has', negative: "Doesn't have" },
        fields: [
          { ...material, label: 'Material' },
          { ...grade, label: 'Construction / Grade' },
        ],
      },
      backMaterial: {
        label: 'Back',
        matchLabels: { positive: 'Has', negative: "Doesn't have" },
        fields: [{ ...back, label: 'Material' }],
      },
    },
  };
  const user = userEvent.setup();
  render(
    <Harness
      initial={{ operator: 'and', items: [] }}
      definitions={context.fields}
      context={context}
    />,
  );
  await addInGroup(user, 'Guitar filters');
  await user.click(screen.getByRole('button', { name: 'Materials' }));
  await user.click(screen.getByRole('button', { name: 'Top' }));
  expect(readHarness()).toEqual({ group: { operator: 'and', items: [] } });
  await user.keyboard('{Escape}');
  expect(readHarness()).toEqual({ group: { operator: 'and', items: [] } });
  await addInGroup(user, 'Guitar filters');
  await user.click(screen.getByRole('button', { name: 'Materials' }));
  await user.click(screen.getByRole('button', { name: 'Top' }));
  await user.click(screen.getByRole('button', { name: 'Material' }));
  await user.click(screen.getByRole('checkbox', { name: 'Spruce' }));
  await user.keyboard('{Escape}');
  await addInGroup(user, 'Top');
  await user.click(
    screen.getByRole('button', { name: 'Construction / Grade' }),
  );
  await user.click(screen.getByRole('checkbox', { name: 'Solid' }));
  await user.keyboard('{Escape}');
  await addInGroup(user, 'Materials');
  await user.click(screen.getByRole('button', { name: 'Back' }));
  await user.click(screen.getByRole('button', { name: 'Material' }));
  await user.click(screen.getByRole('checkbox', { name: 'Maple' }));
  await user.keyboard('{Escape}');
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'and',
        fieldset: 'materials',
        items: [
          {
            operator: 'and',
            fieldset: 'topMaterial',
            items: [
              { field: material.key, value: 1 },
              { field: grade.key, value: 1 },
            ],
          },
          {
            operator: 'and',
            fieldset: 'backMaterial',
            items: [{ field: back.key, value: 2 }],
          },
        ],
      },
    ],
  });
  for (const name of ['Materials', 'Top']) {
    const trigger = within(screen.getByRole('group', { name })).getByRole(
      'button',
      { name: `${name}: ${name}` },
    );
    await user.click(trigger);
    expect(screen.getByRole('radio', { name: 'Has' })).toHaveFocus();
    await user.keyboard('{End}{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    expect(screen.getByRole('radio', { name: "Doesn't have" })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: "Doesn't have" }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  }
  const materials = currentTree().items[0] as FilterGroup;
  expect(materials.excluded).toBe(true);
  expect((materials.items[0] as FilterGroup).excluded).toBe(true);
  expect((materials.items[0] as FilterGroup).items).toEqual([
    { field: material.key, value: 1 },
    { field: grade.key, value: 1 },
  ]);
});

it('changes whole-part matching without changing leaf comparisons and restores the excluded branch', async () => {
  const material = choiceFilter('topMaterialId', 'Material', {
    1: 'Spruce',
    2: 'Maple',
  });
  const matchLabels = {
    positive: 'Has a top that matches these filters.',
    negative: "Doesn't have a top that matches these filters.",
  };
  const context: FilterContext = {
    label: 'guitars',
    fields: [material],
    scopes: {},
    fieldsets: {
      topMaterial: { label: 'Top', fields: [material], matchLabels },
    },
  };
  const part: FilterGroup = {
    operator: 'or',
    fieldset: 'topMaterial',
    items: [
      { field: material.key, value: 1 },
      { field: material.key, value: 2 },
    ],
  };
  render(
    <Harness
      initial={{ operator: 'and', items: [part] }}
      definitions={[material]}
      context={context}
    />,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Top: Top' }));
  await user.click(screen.getByRole('radio', { name: matchLabels.negative }));
  await user.keyboard('{Escape}');
  const expected: FilterGroup = {
    operator: 'and',
    items: [{ ...part, excluded: true }],
  };
  expect(currentTree()).toEqual(expected);
  await user.click(screen.getByRole('button', { name: 'Top: ≠ Top' }));
  expect(
    screen.getByRole('radio', { name: matchLabels.negative }),
  ).toBeChecked();
  expect(
    readFilterTree(
      new URLSearchParams({ filters: serializeFilterTree(expected) }),
      [material],
      'guitars',
      context,
    ),
  ).toEqual({ group: expected });
});

it('rejects an atomic part insertion without committing its pending ancestors', async () => {
  const material = choiceFilter('topMaterialId', 'Material', { 1: 'Spruce' });
  const matchLabels = { positive: 'Has', negative: "Doesn't have" };
  const context: FilterContext = {
    label: 'guitars',
    fields: [...fields, material],
    scopes: {},
    categories: [
      {
        key: 'materials',
        label: 'Materials',
        fieldset: 'materials',
        items: [],
      },
    ],
    fieldsets: {
      materials: {
        label: 'Materials',
        fields: [],
        parts: ['topMaterial'],
        matchLabels,
      },
      topMaterial: { label: 'Top', fields: [material], matchLabels },
    },
  };
  const initial: FilterGroup = {
    operator: 'and',
    items: Array.from({ length: maxFilterItems - 1 }, () => ({
      field: 'scaleLength',
      value: 648,
    })),
  };
  render(
    <Harness
      initial={initial}
      definitions={context.fields}
      context={context}
    />,
  );
  const user = userEvent.setup();
  await addInGroup(user, 'Guitar filters');
  await user.click(screen.getByRole('button', { name: 'Materials' }));
  await user.click(screen.getByRole('button', { name: 'Top' }));
  await user.click(screen.getByRole('button', { name: 'Material' }));
  expect(
    within(screen.getByRole('dialog')).getByRole('alert'),
  ).toHaveTextContent('Filter limit reached');
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Material' })).toBeVisible();
  expect(
    screen.queryByRole('group', { name: 'Materials' }),
  ).not.toBeInTheDocument();
  expect(currentTree()).toEqual(initial);
});

it.each(['pickupSensingTechnology', 'sensingTechnology'])(
  'offers OR and NOT OR for %s and preserves both selected values',
  async (key) => {
    const definition = choiceFilter(
      key,
      'Sensing technology',
      { 1: 'Magnetic', 2: 'Piezo' },
      'enumSet',
    );
    const user = userEvent.setup();
    render(
      <Harness
        initial={{ operator: 'and', items: [] }}
        definitions={[definition]}
      />,
    );
    await addInGroup(user, 'Guitar filters');
    await user.click(
      screen.getByRole('button', { name: 'Sensing technology' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Sensing technology mode' }),
    );
    expect(
      screen
        .getAllByRole('radio')
        .map((choice) => choice.getAttribute('aria-label')),
    ).toEqual([
      'OR (Matches any selected value)',
      'OR (Does not match any selected value)',
    ]);
    await user.click(
      screen.getByRole('radio', { name: 'OR (Matches any selected value)' }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Magnetic' }));
    expect(
      screen.getByRole('button', { name: 'Sensing technology mode' }),
    ).toHaveTextContent('OR');
    await user.click(screen.getByRole('button', { name: 'Close Add field' }));
    await user.click(
      screen.getByRole('button', { name: 'Sensing technology: Magnetic' }),
    );
    expect(
      screen.getByRole('button', { name: 'Sensing technology mode' }),
    ).toHaveTextContent('OR');
    await user.click(screen.getByRole('checkbox', { name: 'Piezo' }));
    await user.keyboard('{Escape}');
    const tree = currentTree();
    expect(tree).toEqual({
      operator: 'and',
      items: [
        {
          operator: 'or',
          items: [
            { field: definition.key, value: 1 },
            { field: definition.key, value: 2 },
          ],
        },
      ],
    });
    await user.click(
      screen.getByRole('button', {
        name: 'Sensing technology: Sensing technology (2)',
      }),
    );
    expect(screen.getByRole('checkbox', { name: 'Magnetic' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Piezo' })).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Sensing technology mode' }),
    ).toHaveTextContent('OR');
    await selectMatch(user, 'Sensing technology mode', 'ne');
    await user.keyboard('{Escape}');
    expect(currentTree()).toEqual({
      operator: 'and',
      items: [
        {
          operator: 'and',
          items: [
            { field: key, value: 1, comparison: 'ne' },
            { field: key, value: 2, comparison: 'ne' },
          ],
        },
      ],
    });
  },
);

it.each(['pickupSensingTechnology', 'sensingTechnology'])(
  'preserves an explicit AND group for %s when opening its field editor',
  async (key) => {
    const definition = choiceFilter(
      key,
      'Sensing technology',
      { 1: 'Magnetic', 2: 'Piezo' },
      'enumSet',
    );
    const initial: FilterGroup = {
      operator: 'and',
      items: [
        {
          operator: 'and',
          items: [
            { field: key, value: 1 },
            { field: key, value: 2 },
          ],
        },
      ],
    };
    render(<Harness initial={initial} definitions={[definition]} />);
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Sensing technology: Magnetic' }),
    );
    expect(screen.getByRole('checkbox', { name: 'Magnetic' })).toBeChecked();
    await user.click(
      screen.getByRole('button', { name: 'Sensing technology mode' }),
    );
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    await user.keyboard('{Escape}');
    expect(currentTree()).toEqual(initial);
  },
);
it('adds a numeric condition after opening an existing choice popup', async () => {
  render(
    <Harness
      initial={{ operator: 'and', items: [{ field: 'guitarType', value: 1 }] }}
    />,
  );
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Guitar type: Acoustic' }),
  );
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  const picker = within(screen.getByRole('dialog', { name: 'Add field' }));
  await user.click(picker.getByRole('button', { name: 'Scale length (mm)' }));
  await user.type(
    picker.getByRole('textbox', { name: /Scale length \(mm\)/ }),
    '648',
  );
  await user.keyboard('{Enter}');
  expect(readHarness()).toEqual({
    group: {
      operator: 'and',
      items: [
        { field: 'guitarType', value: 1 },
        { field: 'scaleLength', value: 648 },
      ],
    },
  });
});

it('keeps independently created empty and repeated field instances separate from the effective query', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Guitar type' }));
  const first = screen.getByRole('button', {
    name: 'Guitar type: Guitar type',
  });
  expect(readHarness()).toEqual({ group: { operator: 'and', items: [] } });
  await user.click(screen.getByRole('checkbox', { name: 'Acoustic' }));
  expect(screen.getByRole('button', { name: 'Guitar type: Acoustic' })).toBe(
    first,
  );
  await user.click(screen.getByRole('button', { name: 'Close Add field' }));
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Guitar type' }));
  await user.click(screen.getByRole('checkbox', { name: 'Classical' }));
  await user.click(screen.getByRole('button', { name: 'Close Add field' }));
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [
      { field: 'guitarType', value: 1 },
      { field: 'guitarType', value: 2 },
    ],
  });
  const firstCriterion = screen.getByRole('button', {
    name: 'Guitar type: Acoustic',
  });
  await user.click(firstCriterion);
  expect(screen.getByRole('checkbox', { name: 'Acoustic' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Classical' })).not.toBeChecked();
  await user.click(screen.getByRole('checkbox', { name: 'Acoustic' }));
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [{ field: 'guitarType', value: 2 }],
  });
  expect(screen.getByRole('button', { name: 'Guitar type: Guitar type' })).toBe(
    firstCriterion,
  );
});

it('selects a matching description with the keyboard and returns to the same value editor', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Guitar type' }));
  const panel = screen.getByRole('dialog');
  const comparator = screen.getByRole('button', { name: 'Guitar type mode' });
  await user.click(comparator);
  const positive = filterMatching.choices.find(
    (choice) => choice.value === 'eq',
  )!;
  const negative = filterMatching.choices.find(
    (choice) => choice.value === 'ne',
  )!;
  expect(
    screen.getByRole('radio', {
      name: `${positive.label} (${positive.description})`,
    }),
  ).toHaveFocus();
  await user.keyboard('{ArrowDown}{Enter}');
  expect(screen.getByRole('dialog')).toBe(panel);
  expect(comparator).toHaveFocus();
  expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: 'Acoustic' }));
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [{ field: 'guitarType', value: 1, comparison: 'ne' }],
  });
  await user.click(comparator);
  expect(
    screen.getByRole('radio', {
      name: `${negative.label} (${negative.description})`,
    }),
  ).toBeChecked();
});

it('offers only positive matching for equality-only tags and combines their selected values', async () => {
  const definition = {
    ...choiceFilter('tagId', 'Tag', { 1: 'Technique', 2: 'Rhythm' }),
    equalityOnly: true,
  };
  render(
    <Harness
      initial={{ operator: 'and', items: [] }}
      definitions={[definition]}
    />,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Tag' }));
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  const mode = within(screen.getByRole('radiogroup', { name: 'Tag mode' }));
  expect(mode.getAllByRole('radio')).toHaveLength(1);
  expect(
    mode.getByRole('radio', { name: 'OR (Matches any selected value)' }),
  ).toBeChecked();
  await user.click(
    mode.getByRole('radio', { name: 'OR (Matches any selected value)' }),
  );
  await user.click(screen.getByRole('checkbox', { name: 'Technique' }));
  await user.click(screen.getByRole('checkbox', { name: 'Rhythm' }));
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'or',
        items: [
          { field: 'tagId', value: 1 },
          { field: 'tagId', value: 2 },
        ],
      },
    ],
  });
});

it('restores and edits a date criterion without invoking lookup options', async () => {
  const options = vi.fn(() => null);
  const date: FilterField = {
    key: 'createdAfter',
    label: 'Created after',
    valueType: 'date',
    comparisonDescriptions: { eq: 'On or after' },
    Options: options,
  };
  const user = userEvent.setup();
  render(
    <Harness
      initial={{
        operator: 'and',
        items: [{ field: date.key, value: '2020-01-01T00:00:00Z' }],
      }}
      definitions={[date]}
    />,
  );
  await user.click(
    screen.getByRole('button', { name: 'Created after: 2020-01-01' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Created after comparison' }),
  );
  const comparison = screen.getByRole('radiogroup', {
    name: 'Created after comparison',
  });
  expect(within(comparison).getAllByRole('radio')).toHaveLength(1);
  await user.click(
    within(comparison).getByRole('radio', { name: '= (On or after)' }),
  );
  const input = within(screen.getByRole('dialog')).getByLabelText(
    'Created after',
  );
  fireEvent.change(input, { target: { value: '2021-02-03' } });
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [{ field: date.key, value: '2021-02-03T00:00:00Z' }],
  });
  expect(options).not.toHaveBeenCalled();
});

it('keeps the picker usable when a choice reaches the filter limit', async () => {
  const initial: FilterGroup = {
    operator: 'and',
    items: Array.from({ length: maxFilterItems - 1 }, () => ({
      field: 'scaleLength',
      value: 648,
    })),
  };
  render(<Harness initial={initial} />);
  const user = userEvent.setup();
  await user.click(
    addFieldButton(screen.getByRole('group', { name: 'Guitar filters' })),
  );
  const picker = within(screen.getByRole('dialog', { name: 'Add field' }));
  await user.click(picker.getByRole('button', { name: 'Guitar type' }));
  await user.click(picker.getByRole('checkbox', { name: 'Acoustic' }));
  expect(picker.getByRole('checkbox', { name: 'Acoustic' })).toBeChecked();
  await user.click(picker.getByRole('checkbox', { name: 'Classical' }));
  expect(picker.getByRole('alert')).toBeInTheDocument();
  expect(picker.getByRole('checkbox', { name: 'Acoustic' })).toBeChecked();
  expect(picker.getByRole('checkbox', { name: 'Classical' })).not.toBeChecked();
  await user.click(picker.getByRole('checkbox', { name: 'Acoustic' }));
  expect(readHarness()).toEqual({ group: initial });
});

it.each([
  { occupied: maxFilterItems - 3, accepted: true },
  { occupied: maxFilterItems - 2, accepted: false },
])(
  'reserves the numeric group and its empty comparison with $occupied other predicates',
  async ({ occupied, accepted }) => {
    const initial: FilterGroup = {
      operator: 'and',
      items: [
        ...Array.from({ length: occupied }, () => ({
          field: 'lockingTuners',
          value: true,
        })),
        { field: 'scaleLength', value: 640, comparison: 'gt' },
      ],
    };
    render(<Harness initial={initial} />);
    const user = userEvent.setup();
    const owner = screen.getByRole('group', {
      name: 'Scale length (mm) filter',
    });
    await user.click(addFieldButton(owner));
    if (!accepted) {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Filter limit reached',
      );
      expect(readHarness()).toEqual({ group: initial });
      return;
    }
    const popup = screen.getByRole('dialog');
    await user.click(addFieldButton(owner));
    expect(screen.getByRole('dialog')).toBe(popup);
    await user.click(
      screen.getByRole('radio', { name: '≤ (Less than or equal to)' }),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Scale length (mm)' }),
      '700',
    );
    expect(readHarness()).toEqual({
      group: {
        operator: 'and',
        items: [
          ...initial.items.slice(0, -1),
          {
            operator: 'and',
            items: [
              initial.items.at(-1)!,
              { field: 'scaleLength', value: 700, comparison: 'lte' },
            ],
          },
        ],
      },
    });
  },
);

it('keeps a scalar at the maximum depth but rejects its second pending numeric comparison before editing', async () => {
  let nested: FilterGroup = {
    operator: 'and',
    items: [{ field: 'scaleLength', value: 640, comparison: 'gt' }],
  };
  for (let depth = 1; depth < maxFilterDepth; depth++)
    nested = { operator: 'or', items: [nested] };
  const initial: FilterGroup = { operator: 'and', items: [nested] };
  render(<Harness initial={initial} />);
  const user = userEvent.setup();
  await user.click(
    addFieldButton(
      screen.getByRole('group', { name: 'Scale length (mm) filter' }),
    ),
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The filters in this URL are invalid.',
  );
  expect(readHarness()).toEqual({ group: initial });
});

it.each([false, true])(
  'removes the numeric owner with its last comparison and preserves other bounds when wrapped=%s',
  async (wrapped) => {
    const lower = {
      field: 'scaleLength',
      value: 640,
      comparison: 'gt' as const,
    };
    const upper = {
      field: 'scaleLength',
      value: 700,
      comparison: 'lte' as const,
    };
    render(
      <Harness
        initial={{
          operator: 'and',
          items: [
            {
              operator: 'and',
              items: [
                lower,
                wrapped ? { operator: 'or', items: [upper] } : upper,
              ],
            },
          ],
        }}
      />,
    );
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Scale length (mm): ≤ 700' }),
    );
    const input = screen.getByRole('textbox', { name: 'Scale length (mm)' });
    await user.clear(input);
    await user.type(input, '700.000');
    await user.keyboard('{Enter}');
    const first = screen.getAllByRole('group', {
      name: 'Scale length (mm) comparison',
    })[0]!;
    await removeCriterion(
      user,
      within(first).getByRole('button', { name: 'Scale length (mm): > 640' }),
      'Scale length (mm) comparison',
    );
    expect(readHarness()).toEqual({
      group: {
        operator: 'and',
        items: [wrapped ? { operator: 'or', items: [upper] } : upper],
      },
    });
    await user.click(
      screen.getByRole('button', { name: 'Scale length (mm): ≤ 700.000' }),
    );
    expect(
      screen.getByRole('textbox', { name: 'Scale length (mm)' }),
    ).toHaveValue('700.000');
    await user.keyboard('{Enter}');
    await removeCriterion(
      user,
      screen.getByRole('button', { name: 'Scale length (mm): ≤ 700.000' }),
      'Scale length (mm) comparison',
    );
    expect(
      screen.queryByRole('group', { name: 'Scale length (mm) filter' }),
    ).not.toBeInTheDocument();
    expect(readHarness()).toEqual({ group: { operator: 'and', items: [] } });
  },
);

it('preserves mixed logical groups while reconstructing and clearing a same-field selector', async () => {
  const choices: FilterGroup = {
    operator: 'or',
    items: [
      { field: 'guitarType', value: 1 },
      { field: 'guitarType', value: 2 },
    ],
  };
  const mixed: FilterGroup = {
    operator: 'or',
    items: [
      { field: 'guitarType', value: 3 },
      { field: 'scaleLength', value: 648 },
    ],
  };
  render(<Harness initial={{ operator: 'and', items: [choices, mixed] }} />);
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', {
    name: 'Guitar type: Guitar type (2)',
  });

  trigger.focus();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('checkbox', { name: 'Classical' })).toBeChecked();
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  await user.keyboard(' ');
  await user.click(screen.getByRole('checkbox', { name: 'Acoustic' }));
  await user.click(screen.getByRole('checkbox', { name: 'Classical' }));
  expect(readHarness()).toEqual({ group: { operator: 'and', items: [mixed] } });
});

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
  await user.click(
    screen.getByRole('button', { name: 'Scale length (mm): ≥ 648.125' }),
  );
  const input = screen.getByRole('textbox', { name: 'Scale length (mm)' });
  await user.clear(input);
  await user.type(input, '650.375');
  await user.tab();
  await selectMatch(user, 'Scale length (mm) comparison', 'lt');
  await user.keyboard('{Escape}');
  await user.click(
    screen.getByRole('button', { name: 'Locking tuners: ≠ Locking tuners' }),
  );
  await user.click(screen.getByRole('radio', { name: 'Has' }));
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
  await selectMatch(user, 'Scale length (mm) comparison', 'gte');
  await user.type(
    screen.getByRole('textbox', { name: /Scale length \(mm\)/ }),
    '648.125',
  );
  await user.keyboard('{Enter}');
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
  await removeCriterion(
    user,
    screen.getByRole('button', { name: 'Scale length (mm): ≥ 648.125' }),
    'Scale length (mm) comparison',
  );
  expect(screen.getByLabelText('Filter URL')).toHaveTextContent('');
});

it('applies exclusion selected before the Guitar type value', async () => {
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [] }} />);
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Guitar type' }));
  await selectMatch(user, 'Guitar type mode', 'ne');
  await user.click(screen.getByRole('checkbox', { name: 'Acoustic' }));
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
  await selectMatch(user, 'Scale length (mm) comparison', 'gte');
  await user.click(
    screen.getByRole('button', { name: 'Back to previous field level' }),
  );
  await user.click(screen.getByRole('button', { name: 'Locking tuners' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(readHarness()).toEqual({
    group: {
      operator: 'and',
      items: [{ field: 'lockingTuners', value: true }],
    },
  });
  await user.click(
    screen.getByRole('button', { name: 'Locking tuners: Locking tuners' }),
  );
  await user.click(screen.getByRole('radio', { name: "Doesn't have" }));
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

it.each(['and', 'or'] as const)(
  'wraps with the opposite %s operator and lifts the sole child back',
  async (operator) => {
    const condition = { field: 'lockingTuners', value: true };
    const user = userEvent.setup();
    render(<Harness initial={{ operator, items: [condition] }} />);
    await user.click(
      screen.getByRole('button', { name: 'Locking tuners: Locking tuners' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Group Locking tuners filter' }),
    );
    const wrapperOperator = operator === 'and' ? 'or' : 'and';
    expect(currentTree()).toEqual({
      operator,
      items: [{ operator: wrapperOperator, items: [condition] }],
    });
    expect(
      within(screen.getByRole('group', { name: 'Filter subgroup' })).getByRole(
        'button',
        { name: 'Group operator' },
      ),
    ).toHaveTextContent(wrapperOperator.toUpperCase());
    await user.click(
      screen.getByRole('button', { name: 'Locking tuners: Locking tuners' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Ungroup Locking tuners filter' }),
    );
    expect(currentTree()).toEqual({ operator, items: [condition] });
    await user.click(
      screen.getByRole('button', { name: 'Locking tuners: Locking tuners' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Remove Locking tuners filter' }),
    );
    expect(readHarness()).toEqual({ group: { operator, items: [] } });
    expect(screen.getByRole('button', { name: 'Add field' })).toHaveFocus();
  },
);

it('lifts only the selected child and keeps its siblings in their logical wrapper', async () => {
  const selected = { field: 'lockingTuners', value: true };
  const sibling = { field: 'guitarType', value: 1 };
  const user = userEvent.setup();
  render(
    <Harness
      initial={{
        operator: 'and',
        items: [{ operator: 'or', items: [selected, sibling] }],
      }}
    />,
  );
  await user.click(
    screen.getByRole('button', { name: 'Locking tuners: Locking tuners' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Ungroup Locking tuners filter' }),
  );
  expect(currentTree()).toEqual({
    operator: 'and',
    items: [{ operator: 'or', items: [sibling] }, selected],
  });
  expect(
    within(screen.getByRole('group', { name: 'Filter subgroup' })).getByRole(
      'button',
      { name: 'Group operator' },
    ),
  ).toHaveTextContent('OR');
});

it('rejects wrapping a deep related subtree with one popup error and preserves its query', async () => {
  const brand = choiceFilter('brandId', 'Brand', { 1: 'Acme' });
  const country: FilterField = {
    key: 'countryId',
    label: 'Country',
    valueType: 'country',
    fixedChoices: true,
    Options: ({ children }) =>
      children({
        results: [{ id: 'us', name: 'United States' }],
        name: 'United States',
        pending: false,
        error: null,
        selectedError: null,
        selectedResolved: true,
      }),
  };
  const target: FilterContext = {
    label: 'brands',
    fields: [country],
    scopes: {},
    fieldsets: {},
  };
  const context: FilterContext = {
    label: 'guitars',
    fields: [brand],
    scopes: {
      brandId: {
        context: 'brands',
        matchLabels: { positive: 'Has', negative: "Doesn't have" },
      },
    },
    fieldsets: {},
  };
  let child: FilterGroup = {
    operator: 'and',
    items: [{ field: 'countryId', value: 'us' }],
  };
  for (let depth = 1; depth < maxFilterDepth; depth++)
    child = { operator: 'and', items: [child] };
  const initial: FilterGroup = {
    operator: 'and',
    items: [{ field: 'brandId', value: child }],
  };
  const user = userEvent.setup();
  render(
    <Harness
      initial={initial}
      definitions={[brand]}
      context={context}
      contexts={{ brands: target }}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Brand: Brand' }));
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Group Brand filter',
    }),
  );
  expect(
    within(screen.getByRole('dialog')).getByRole('alert'),
  ).toHaveTextContent('The filters in this URL are invalid.');
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.getByRole('radio', { name: 'Has' })).toBeChecked();
  expect(currentTree()).toEqual(initial);
});

it('preserves a raw Sound Profile draft through wrapping and lifting', async () => {
  const condition: FilterGroup['items'][number] = {
    field: 'soundProfile',
    value: {
      operator: 'and' as const,
      traits: [{ trait: 'tone' as const, lower: 4, upper: 6 }],
    },
  };
  const user = userEvent.setup();
  render(<Harness initial={{ operator: 'and', items: [condition] }} />);
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Tone min.' }), {
    target: { value: '1e-' },
  });
  await user.click(
    screen.getByRole('button', { name: 'Group Sound Profile filter' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  expect(screen.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('1e-');
  await user.click(
    screen.getByRole('button', { name: 'Ungroup Sound Profile filter' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  expect(screen.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('1e-');
  expect(currentTree()).toEqual({ operator: 'and', items: [condition] });
});

it('keeps active Add retriggers in the same popup and dismisses on outside pointer without stealing focus', async () => {
  render(
    <>
      <button type="button">Outside</button>
      <Harness initial={{ operator: 'and', items: [] }} />
    </>,
  );
  const user = userEvent.setup();
  const add = screen.getByRole('button', { name: 'Add field' });
  await user.click(add);
  await user.click(screen.getByRole('button', { name: 'Guitar type' }));
  const dialog = screen.getByRole('dialog');
  await user.keyboard('{Escape}');
  expect(screen.getByRole('dialog')).toBe(dialog);
  await user.click(add);
  expect(screen.getByRole('dialog')).toBe(dialog);
  expect(dialog).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Outside' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  await user.click(
    screen.getByRole('button', { name: 'Guitar type: Guitar type' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Close guitar type filter' }),
  );
  expect(
    screen.getByRole('button', { name: 'Guitar type: Guitar type' }),
  ).toHaveFocus();
});

it.each([
  { operator: 'and', field: 'guitarType' },
  { operator: 'or', field: 'guitarType' },
  { operator: 'and', field: 'brandId' },
  { operator: 'or', field: 'brandId' },
] as const)(
  'keeps a one-condition $operator $field group editable',
  async ({ operator, field }) => {
    const condition = {
      field,
      value: 1,
      ...(operator === 'and' ? { comparison: 'ne' as const } : {}),
    };
    render(
      <Harness
        definitions={[
          ...fields,
          {
            key: 'brandId',
            label: 'Brand',
            valueType: 'id',
            Options: ({ children, value }) =>
              children({
                results: undefined,
                name: value === 1 ? 'Acme' : undefined,
                pending: false,
                error: null,
                selectedError: null,
                selectedResolved: true,
              }),
          },
        ]}
        initial={{
          operator: 'and',
          items: [{ operator, items: [condition] }],
        }}
      />,
    );
    const user = userEvent.setup();
    const subgroup = within(
      screen.getByRole('group', { name: 'Filter subgroup' }),
    );
    const nextOperator = operator === 'and' ? 'or' : 'and';
    await user.click(subgroup.getByRole('button', { name: 'Group operator' }));
    await user.selectOptions(
      within(screen.getByRole('dialog')).getByRole('combobox', {
        name: 'Group operator',
      }),
      nextOperator,
    );
    await user.keyboard('{Escape}');
    await user.click(subgroup.getByRole('button', { name: 'Add field' }));
    await user.click(screen.getByRole('button', { name: 'Scale length (mm)' }));
    await user.type(
      screen.getByRole('textbox', { name: /Scale length/ }),
      '648',
    );
    await user.keyboard('{Enter}');
    expect(currentTree()).toEqual({
      operator: 'and',
      items: [
        {
          operator: nextOperator,
          items: [condition, { field: 'scaleLength', value: 648 }],
        },
      ],
    });
  },
);

it('uses definition-owned match phrases and restores the current boolean choice when reopened', async () => {
  const positive = 'Has locking tuners';
  const negative = "Doesn't have locking tuners";
  render(
    <Harness
      initial={{ operator: 'and', items: [] }}
      definitions={[
        booleanFilter('lockingTuners', 'Locking tuners', {
          positive,
          negative,
        }),
      ]}
    />,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Locking tuners' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const positiveTrigger = screen.getByRole('button', {
    name: 'Locking tuners: Locking tuners',
  });
  expect(positiveTrigger).toHaveFocus();
  await user.click(positiveTrigger);
  expect(screen.getByRole('radio', { name: positive })).toBeChecked();
  expect(screen.getByRole('radio', { name: positive })).toHaveFocus();
  await user.keyboard('{ArrowDown}{Enter}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const trigger = screen.getByRole('button', {
    name: 'Locking tuners: ≠ Locking tuners',
  });
  expect(trigger).toHaveTextContent('≠ Locking tuners');
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  expect(screen.getByRole('radio', { name: negative })).toBeChecked();
  expect(readHarness()).toEqual({
    group: {
      operator: 'and',
      items: [{ field: 'lockingTuners', value: false }],
    },
  });
});
