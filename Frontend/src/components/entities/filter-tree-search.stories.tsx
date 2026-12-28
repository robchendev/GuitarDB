import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';

import { filterMatching } from '@/config/filter-match-labels';
import type {
  FilterField,
  FilterGroup,
  FilterOption,
  FilterOptionsProps,
  FilterTreeConfig,
} from '@/types/entity-filters';
import { matchesLookup } from '@/utils/lookup';

import { FilterTreeSearch } from './filter-tree-search';

function field(
  key: string,
  label: string,
  options: FilterOption[],
  quick = false,
): FilterField {
  function StoryOptions({ query, value, children }: FilterOptionsProps) {
    return children({
      results:
        query === null
          ? undefined
          : options.filter((option) => matchesLookup(option, query)),
      name: options.find((option) => option.id === value)?.name,
      pending: false,
      error: null,
      selectedError: null,
      selectedResolved: true,
    });
  }

  return { key, label, valueType: 'id', quick, Options: StoryOptions };
}

const fields = [
  field(
    'brandId',
    'Brand',
    [
      { id: 1, name: 'Taylor Guitars' },
      { id: 2, name: 'Natasha Guitars' },
    ],
    true,
  ),
  field('luthierId', 'Luthier', [{ id: 1, name: 'Andreas Cuntz' }], true),
  field('topMaterialId', 'Top material', [{ id: 1, name: 'Indian Rosewood' }]),
  field('topMaterialConstructionGradeId', 'Top construction / grade', [
    { id: 1, name: 'Solid AAA' },
  ]),
];

const config: FilterTreeConfig = {
  root: {
    label: 'guitars',
    fields,
    scopes: {},
    fieldsets: {},
  },
  contexts: {},
  matching: filterMatching,
};

const group: FilterGroup = {
  operator: 'or',
  items: [
    { field: 'brandId', value: 1 },
    {
      operator: 'and',
      items: [
        { field: 'luthierId', value: 1 },
        { field: 'topMaterialId', value: 1 },
      ],
    },
  ],
};

function StoryTree(props: ComponentProps<typeof FilterTreeSearch>) {
  const [state, setState] = useState(props.state);
  return (
    <FilterTreeSearch
      {...props}
      state={state}
      onChange={(group) => setState({ group })}
    />
  );
}

const meta = {
  title: 'Entities/Filter Tree Search',
  component: FilterTreeSearch,
  parameters: { controls: { disable: true } },
  args: {
    config,
    label: 'Guitar filters',
    state: { group },
    onChange: () => undefined,
  },
  render: (args) => <StoryTree {...args} />,
} satisfies Meta<typeof FilterTreeSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NestedGroups: Story = {};
export const Narrow: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
