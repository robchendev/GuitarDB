import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter, useSearchParams } from 'react-router';

import { readFilterTree, serializeFilterTree } from '@/lib/catalog/filter-tree';
import type {
  FilterField,
  FilterGroup,
  FilterOption,
  FilterOptionsProps,
} from '@/types/catalog-filters';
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
  field('topMaterialGradeId', 'Top grade', [{ id: 1, name: 'AAA' }]),
];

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

function StoryTree({ label }: { label: string }) {
  const [search] = useSearchParams();
  return (
    <FilterTreeSearch
      label={label}
      fields={fields}
      state={readFilterTree(search, fields, 'guitars')}
    />
  );
}

const meta = {
  title: 'Catalog/Filter Tree Search',
  component: FilterTreeSearch,
  parameters: { controls: { disable: true } },
  args: { fields, label: 'Guitar filters', state: { group } },
  render: ({ label }) => (
    <MemoryRouter
      initialEntries={[
        `/guitars?${new URLSearchParams({ filters: serializeFilterTree(group) })}`,
      ]}
    >
      <StoryTree label={label} />
    </MemoryRouter>
  ),
} satisfies Meta<typeof FilterTreeSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NestedGroups: Story = {};
export const Narrow: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
