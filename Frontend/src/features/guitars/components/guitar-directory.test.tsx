import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FilterGroup, FilterTreeConfig } from '@/types/entity-filters';
import { queryClient } from '@/lib/react-query';
import { serializeFilterTree } from '@/lib/entities/filter-tree';
import {
  abortableResponse,
  deferred,
  guitar,
  json,
  page,
  requestUrl,
  requestFilters,
  specificationOptions,
  sessionUser,
} from '@/testing/fixtures';
import { setCurrentUser } from '@/stores/session';
import { renderRoute } from '@/testing/render';
import { filterMatching } from '@/config/filter-match-labels';
import { EntityDetails } from '@/components/entities/entity-details';
import { EntityDirectoryPage } from '@/components/entities/entity-directory';

import { guitarDefinition } from './guitar-definition';
import {
  guitarFilterCategories,
  guitarFilterFields,
  guitarFilterFieldsets,
} from '../config/guitar-filters';
import { guitarMaterialFields } from '../constants/material-fields';
import { guitarFieldLabels } from '../constants/field-labels';
import { useSaveSoundProfile } from '../api/save-sound-profile';
import { useSaveReview } from '../api/save-review';

const guitarFilterConfig: FilterTreeConfig = {
  root: {
    label: 'guitars',
    fields: guitarFilterFields,
    categories: guitarFilterCategories,
    scopes: {},
    fieldsets: guitarFilterFieldsets,
  },
  contexts: {},
  matching: filterMatching,
  defaults: [{ field: 'brandId' }, { field: 'luthierId' }],
};

const exclusionChoice = filterMatching.choices.find(
  ({ value }) => value === 'ne',
)!;
const exclusionChoiceName = `${exclusionChoice.label} (${exclusionChoice.description})`;

function rootAdd() {
  const root = screen.getByRole('group', { name: 'Guitar filters' });
  return within(root)
    .getAllByRole('button', { name: 'Add field' })
    .find((button) => button.closest('[role=group]') === root)!;
}

function ContributionControl({ kind }: { kind: 'vote' | 'review' }) {
  const vote = useSaveSoundProfile(guitar.id, 1);
  const review = useSaveReview(guitar.id, 1);
  return (
    <button
      type="button"
      onClick={() => {
        if (kind === 'vote') vote.mutate({ tone: 6 });
        else review.mutate({ review: 'A useful guitar.' });
      }}
    >
      Save contribution
    </button>
  );
}

it.each(['vote', 'review'] as const)(
  'refreshes active aggregate search membership after saving a %s',
  async (kind) => {
    setCurrentUser(sessionUser());
    let saved = false;
    const filters: FilterGroup = {
      operator: 'and',
      items:
        kind === 'vote'
          ? [
              {
                field: 'soundProfile',
                value: {
                  operator: 'and',
                  traits: [{ trait: 'tone', lower: 6, upper: 6 }],
                },
              },
            ]
          : [{ field: 'reviewCount', value: 1, comparison: 'gte' }],
    };
    vi.mocked(globalThis.fetch).mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      if (url.pathname.replace(/\/$/, '') === '/api/guitars')
        return Promise.resolve(page(saved ? [guitar] : []));
      if (
        url.pathname ===
          `/api/guitars/${guitar.id}/sound-profiles/mine/${kind}` &&
        options?.method === (kind === 'vote' ? 'PATCH' : 'PUT')
      ) {
        saved = true;
        return Promise.resolve(json(true));
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderRoute(
      <>
        <EntityDirectoryPage
          entity={guitarDefinition}
          filterConfig={guitarFilterConfig}
        />
        <ContributionControl kind={kind} />
      </>,
      `/guitars?${new URLSearchParams({ filters: serializeFilterTree(filters) })}`,
      '/guitars',
    );
    await screen.findByText('No guitars found.');
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Save contribution' }));
    expect(
      await screen.findByRole('link', { name: guitar.name }),
    ).toBeInTheDocument();
  },
);

const filterCatalog = {
  ...specificationOptions,
  materials: [{ id: 101, name: 'Rosewood' }],
  materialConstructionGrades: [{ id: 103, name: 'Solid AAA' }],
};

describe('fixed-choice classification filters', () => {
  it('searches complete material choices without losing checked values and submits exclusion directly from the open picker', async () => {
    const catalog = {
      ...filterCatalog,
      materials: [
        { id: 101, name: 'Rosewood' },
        { id: 102, name: 'Maple' },
      ],
    };
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        new URL(requestUrl(input)).pathname === '/api/guitars/specifications'
          ? json(catalog)
          : page([guitar]),
      ),
    );
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars',
      '/guitars',
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    const picker = within(screen.getByRole('dialog', { name: 'Add field' }));
    for (const name of ['Materials', 'Fingerboard', 'Material'])
      await user.click(picker.getByRole('button', { name }));
    const search = picker.getByRole('searchbox', {
      name: 'Material search',
    });
    await user.type(search, 'Rosewood');
    await user.click(await picker.findByRole('checkbox', { name: 'Rosewood' }));
    await user.clear(search);
    await user.type(search, 'Maple');
    await user.click(picker.getByRole('checkbox', { name: 'Maple' }));
    await user.clear(search);
    await user.type(search, 'Rosewood');
    expect(picker.getByRole('checkbox', { name: 'Rosewood' })).toBeChecked();
    expect(picker.queryByText(/was not found/)).not.toBeInTheDocument();
    await user.click(picker.getByRole('button', { name: 'Material mode' }));
    await user.click(picker.getByRole('radio', { name: exclusionChoiceName }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const filters: FilterGroup = {
      operator: 'and',
      items: [
        {
          operator: 'and',
          fieldset: 'materials',
          items: [
            {
              operator: 'and',
              fieldset: 'fingerboardMaterial',
              items: [
                {
                  operator: 'and',
                  items: [101, 102].map((value) => ({
                    field: 'fingerboardMaterialId',
                    value,
                    comparison: 'ne',
                  })),
                },
              ],
            },
          ],
        },
      ],
    };
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual(filters);
    await user.click(picker.getByRole('button', { name: 'Close Add field' }));
    await user.click(
      screen.getByRole('button', {
        name: 'Material: ≠ Material (2)',
      }),
    );
    expect(screen.getByRole('checkbox', { name: 'Rosewood' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Maple' })).toBeChecked();
  });

  it('restores and edits multiple country IDs without creating a duplicate quick filter', async () => {
    const filters: FilterGroup = {
      operator: 'and',
      items: [
        {
          operator: 'or',
          items: [
            { field: 'countryId', value: 'us' },
            { field: 'countryId', value: 'jp' },
          ],
        },
      ],
    };
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        new URL(requestUrl(input)).pathname === '/api/countries'
          ? json([
              { id: 'us', name: 'United States' },
              { id: 'jp', name: 'Japan' },
            ])
          : page([guitar]),
      ),
    );
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={{
          ...guitarFilterConfig,
          defaults: [{ field: 'countryId' }],
        }}
      />,
      `/guitars?${new URLSearchParams({ filters: serializeFilterTree(filters) })}`,
      '/guitars',
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Made in: (2)' }));
    expect(
      await screen.findByRole('checkbox', { name: 'United States' }),
    ).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Japan' })).toBeChecked();
    await user.type(
      screen.getByRole('searchbox', { name: 'Made in search' }),
      'Japan',
    );
    await user.click(screen.getByRole('checkbox', { name: 'Japan' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      operator: 'and',
      items: [{ field: 'countryId', value: 'us' }],
    });
    expect(
      await screen.findByRole('button', { name: 'Made in: United States' }),
    ).toBeVisible();
  });

  it('keeps a missing selected specification ID visible and lets the user clear it', async () => {
    const filters: FilterGroup = {
      operator: 'and',
      items: [{ field: 'guitarBodyShapeId', value: 999 }],
    };
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        new URL(requestUrl(input)).pathname === '/api/guitars/specifications'
          ? json(filterCatalog)
          : page([guitar]),
      ),
    );
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      `/guitars?${new URLSearchParams({ filters: serializeFilterTree(filters) })}`,
      '/guitars',
    );
    expect(
      await screen.findByText('Body shape #999 was not found.'),
    ).toBeVisible();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Body shape: #999' }));
    expect(
      within(screen.getByRole('dialog', { name: 'Body shape' })).getByRole(
        'status',
      ),
    ).toHaveTextContent('Body shape #999 was not found.');
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual(filters);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Remove Body shape filter',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      new URLSearchParams(router.state.location.search).has('filters'),
    ).toBe(false);
  });

  it('keeps different fields independently editable across their panels', async () => {
    vi.mocked(fetch).mockResolvedValue(page([guitar]));
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars',
      '/guitars',
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    const picker = within(screen.getByRole('dialog', { name: 'Add field' }));
    await user.click(picker.getByRole('button', { name: 'Body' }));
    await user.click(picker.getByRole('button', { name: 'Guitar type' }));
    await user.click(picker.getByRole('button', { name: 'Guitar type mode' }));
    await user.click(picker.getByRole('radio', { name: exclusionChoiceName }));
    await user.click(picker.getByRole('checkbox', { name: 'Acoustic' }));
    await user.click(picker.getByRole('button', { name: 'Close Add field' }));
    await user.click(rootAdd());
    const secondPicker = within(
      screen.getByRole('dialog', { name: 'Add field' }),
    );
    await user.click(secondPicker.getByRole('button', { name: 'Body' }));
    await user.click(
      secondPicker.getByRole('button', { name: 'Body construction' }),
    );
    await user.click(
      secondPicker.getByRole('checkbox', { name: 'Semi-hollow' }),
    );
    await user.click(
      secondPicker.getByRole('button', { name: 'Close Add field' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Guitar type: ≠ Acoustic' }),
    );
    const firstPicker = within(
      screen.getByRole('dialog', { name: 'Guitar type' }),
    );
    expect(
      firstPicker.getByRole('checkbox', { name: 'Acoustic' }),
    ).toBeChecked();
    await user.click(
      firstPicker.getByRole('button', { name: 'Guitar type mode' }),
    );
    expect(
      firstPicker.getByRole('radio', { name: exclusionChoiceName }),
    ).toHaveAttribute('aria-checked', 'true');
    await user.click(
      firstPicker.getByRole('radio', { name: exclusionChoiceName }),
    );
    await user.click(firstPicker.getByRole('checkbox', { name: 'Classical' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      operator: 'and',
      items: [
        {
          operator: 'and',
          fieldset: 'body',
          items: [
            {
              operator: 'and',
              items: [
                { field: 'guitarType', value: 1, comparison: 'ne' },
                { field: 'guitarType', value: 2, comparison: 'ne' },
              ],
            },
          ],
        },
        {
          operator: 'and',
          fieldset: 'body',
          items: [{ field: 'bodyConstruction', value: 2 }],
        },
      ],
    });
  });

  it.each([
    ['guitarType', 'Body'],
    ['bodyConstruction', 'Body'],
    ['guitarBodyShapeId', 'Body'],
    ['guitarBracingTypeId', 'Body'],
    ['neckJoint', 'Neck and fingerboard'],
    ['fingerboardRadiusType', 'Neck and fingerboard'],
    ['pickupPosition', 'Electronics'],
    ['pickupSensingTechnology', 'Electronics'],
    ['pickupMagneticCoilConstruction', 'Electronics'],
    ['pickupPowerRequirement', 'Electronics'],
  ])(
    'edits and restores multiple %s choices and exclusion through search URLs',
    async (key, category) => {
      const field = guitarFilterFields.find((field) => field.key === key);
      if (!field) throw new Error('Missing classification field.');
      const container = guitarFilterCategories.find(
        (entry) => 'items' in entry && entry.label === category,
      );
      if (!container || !('items' in container))
        throw new Error('Missing classification category.');
      const choices =
        field.values ??
        (key === 'guitarBodyShapeId'
          ? [
              { id: 71, name: 'Dreadnought' },
              { id: 72, name: 'Parlor' },
            ]
          : [
              { id: 81, name: 'X bracing' },
              { id: 82, name: 'Fan bracing' },
            ]);
      const [first, second] = choices;
      if (!first || !second) throw new Error('Missing classification choices.');
      const options = {
        ...specificationOptions,
        bodyShapes:
          key === 'guitarBodyShapeId'
            ? choices
            : specificationOptions.bodyShapes,
        bracingTypes:
          key === 'guitarBracingTypeId'
            ? choices
            : specificationOptions.bracingTypes,
      };
      const requests: FilterGroup[] = [];
      const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
        const url = new URL(requestUrl(input));
        if (url.pathname === '/api/guitars/specifications')
          return Promise.resolve(json(options));
        if (url.searchParams.has('filters'))
          requests.push(requestFilters(url.searchParams));
        return Promise.resolve(
          page([guitar], Number(url.searchParams.get('page')), 20, 25),
        );
      });
      const { router } = renderRoute(
        <EntityDirectoryPage
          entity={guitarDefinition}
          filterConfig={guitarFilterConfig}
        />,
        '/guitars?n=model&p=2',
        '/guitars',
      );
      const user = userEvent.setup();
      await screen.findByRole('link', { name: guitar.name });
      const add = screen.getByRole('button', { name: 'Add field' });
      await user.click(add);
      const picker = within(screen.getByRole('dialog', { name: 'Add field' }));
      await user.click(picker.getByRole('button', { name: category }));
      await user.click(picker.getByRole('button', { name: field.label }));
      await user.click(
        await picker.findByRole('checkbox', { name: first.name }),
      );
      await user.click(picker.getByRole('checkbox', { name: second.name }));
      expect(picker.getByRole('checkbox', { name: first.name })).toBeChecked();
      expect(router.state.location.search).toBe('?n=model&p=2');
      await user.click(picker.getByRole('button', { name: 'Close Add field' }));
      expect(
        screen.getByRole('button', {
          name: `${field.label}: ${field.label} (2)`,
        }),
      ).toHaveFocus();
      const included: FilterGroup = {
        operator: 'and',
        items: [
          {
            operator: 'and',
            fieldset: container.fieldset,
            items: [
              {
                operator: 'or',
                items: choices
                  .slice(0, 2)
                  .map(({ id }) => ({ field: key, value: id })),
              },
            ],
          },
        ],
      };
      await user.click(screen.getByRole('button', { name: 'Search' }));
      await waitFor(() => expect(requests).toContainEqual(included));
      expect(new URLSearchParams(router.state.location.search).get('p')).toBe(
        '1',
      );
      const trigger = screen.getByRole('button', {
        name: `${field.label}: ${field.label} (2)`,
      });
      await user.click(trigger);
      const popup = within(screen.getByRole('dialog', { name: field.label }));
      expect(popup.getByRole('checkbox', { name: first.name })).toBeChecked();
      expect(popup.getByRole('checkbox', { name: second.name })).toBeChecked();
      await user.click(
        popup.getByRole('button', { name: `${field.label} mode` }),
      );
      await user.click(popup.getByRole('radio', { name: exclusionChoiceName }));
      expect(
        screen.getByRole('combobox', { name: `${field.label} matching` }),
      ).toHaveValue('ne');
      await user.keyboard('{Escape}');
      expect(trigger).toHaveFocus();
      await user.click(screen.getByRole('button', { name: 'Search' }));
      const excluded: FilterGroup = {
        operator: 'and',
        items: [
          {
            operator: 'and',
            fieldset: container.fieldset,
            items: [
              {
                operator: 'and',
                items: choices.slice(0, 2).map(({ id }) => ({
                  field: key,
                  value: id,
                  comparison: 'ne',
                })),
              },
            ],
          },
        ],
      };
      await waitFor(() => expect(requests).toContainEqual(excluded));
      await user.click(trigger);
      const restored = within(
        screen.getByRole('dialog', { name: field.label }),
      );
      await user.click(
        restored.getByRole('button', { name: `${field.label} mode` }),
      );
      expect(
        restored.getByRole('radio', { name: exclusionChoiceName }),
      ).toHaveAttribute('aria-checked', 'true');
      await user.click(
        restored.getByRole('radio', { name: exclusionChoiceName }),
      );
      await user.click(restored.getByRole('checkbox', { name: second.name }));
      expect(trigger).toHaveAccessibleName(`${field.label}: ≠ ${first.name}`);
      await user.click(restored.getByRole('checkbox', { name: first.name }));
      await user.click(screen.getByRole('button', { name: 'Search' }));
      expect(
        new URLSearchParams(router.state.location.search).has('filters'),
      ).toBe(false);
      expect(
        fetch.mock.calls.filter(
          ([input]) =>
            new URL(requestUrl(input)).pathname ===
            '/api/guitars/specifications',
        ),
      ).toHaveLength(field.values ? 0 : 1);
    },
  );

  it('reports option loading and request failures, then retries the full cached choice list', async () => {
    const response = deferred<Response>();
    let attempts = 0;
    vi.mocked(fetch).mockImplementation((input) => {
      if (
        new URL(requestUrl(input)).pathname === '/api/guitars/specifications'
      ) {
        attempts++;
        return attempts === 1
          ? response.promise
          : Promise.resolve(
              json({
                ...specificationOptions,
                bodyShapes: [{ id: 71, name: 'Dreadnought' }],
              }),
            );
      }
      return Promise.resolve(page([guitar]));
    });
    renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars',
      '/guitars',
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    const picker = within(screen.getByRole('dialog', { name: 'Add field' }));
    await user.click(picker.getByRole('button', { name: 'Body' }));
    await user.click(
      picker.getByRole('button', { name: guitarFieldLabels.guitarBodyShape }),
    );
    expect(picker.getByRole('status')).toHaveTextContent('Loading options...');
    act(() => response.resolve(json({ title: 'Options unavailable' }, 500)));
    expect(await picker.findByRole('alert')).toBeInTheDocument();
    await user.click(picker.getByRole('button', { name: 'Try again' }));
    expect(
      await picker.findByRole('checkbox', { name: 'Dreadnought' }),
    ).not.toBeChecked();
    await user.click(picker.getByRole('checkbox', { name: 'Dreadnought' }));
    await user.click(picker.getByRole('button', { name: 'Close Add field' }));
    await user.click(
      screen.getByRole('button', { name: 'Body shape: Dreadnought' }),
    );
    expect(
      await screen.findByRole('checkbox', { name: 'Dreadnought' }),
    ).toBeChecked();
    expect(attempts).toBe(2);
  });
});

describe('material filter picker', () => {
  it.each(guitarMaterialFields)(
    'selects and parses $key through its cached option source and directory request',
    async (definition) => {
      const { key, options } = definition;
      const selected = filterCatalog[options][0];
      if (!selected) throw new Error('Missing material option fixture.');
      const condition = { field: `${key}Id`, value: selected.id };
      const filters = {
        operator: 'and',
        items: [
          {
            operator: 'and',
            fieldset: 'materials',
            items: [
              {
                operator: 'and',
                fieldset:
                  'requires' in definition
                    ? definition.requires.replace(/Id$/, '')
                    : key,
                items: [condition],
              },
            ],
          },
        ],
      };
      const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
        const url = new URL(requestUrl(input));
        if (url.pathname === '/api/guitars/specifications')
          return Promise.resolve(json(filterCatalog));
        if (url.pathname.replace(/\/$/, '') === '/api/guitars') {
          if (url.searchParams.has('filters'))
            expect(requestFilters(url.searchParams)).toEqual(filters);
          return Promise.resolve(
            page(
              [
                {
                  ...guitar,
                  name: url.searchParams.has('filters')
                    ? 'Matching guitar'
                    : 'Initial guitar',
                },
              ],
              Number(url.searchParams.get('page')),
              20,
              25,
            ),
          );
        }
        throw new Error(`Unexpected request: ${url}`);
      });
      const { router } = renderRoute(
        <EntityDirectoryPage
          entity={guitarDefinition}
          filterConfig={guitarFilterConfig}
        />,
        '/guitars?n=model&p=2',
        '/guitars',
      );
      const user = userEvent.setup();
      await screen.findByRole('link', { name: 'Initial guitar' });
      const trigger = screen.getByRole('button', { name: 'Add field' });
      await user.click(trigger);
      const dialog = screen.getByRole('dialog', { name: 'Add field' });
      await user.click(
        within(dialog).getByRole('button', { name: 'Materials' }),
      );
      const category =
        options === 'materials' ? 'Material' : 'Construction / Grade';
      await user.click(
        within(dialog).getByRole('button', {
          name: guitarFieldLabels[key].replace(
            / (material|construction \/ grade)$/,
            '',
          ),
        }),
      );
      await user.click(within(dialog).getByRole('button', { name: category }));
      const input = within(dialog).getByRole('searchbox', {
        name: `${category} search`,
      });
      expect(input).toHaveFocus();
      expect(
        new URLSearchParams(router.state.location.search).has('filters'),
      ).toBe(false);
      await user.type(input, selected.name);
      await user.click(
        await within(dialog).findByRole('checkbox', {
          name: selected.name,
        }),
      );
      await user.click(
        within(dialog).getByRole('button', { name: 'Close Add field' }),
      );
      expect(
        screen.getByRole('button', {
          name: `${category}: ${selected.name}`,
        }),
      ).toHaveFocus();
      expect(router.state.location.search).toBe('?n=model&p=2');
      expect(
        screen.getByRole('link', { name: 'Initial guitar' }),
      ).toBeVisible();
      expect(
        fetch.mock.calls.filter(([input]) =>
          /\/api\/guitars\/?$/.test(new URL(requestUrl(input)).pathname),
        ),
      ).toHaveLength(1);
      const name = screen.getByRole('textbox', { name: 'Name' });
      await user.clear(name);
      await user.type(name, 'updated');
      await user.click(screen.getByRole('button', { name: 'Search' }));
      expect(
        await screen.findByRole('link', { name: 'Matching guitar' }),
      ).toBeVisible();
      const search = new URLSearchParams(router.state.location.search);
      expect(requestFilters(search)).toEqual(filters);
      expect(search.get('n')).toBe('updated');
      expect(search.get('p')).toBe('1');
      expect(
        fetch.mock.calls.filter(
          ([input]) =>
            new URL(requestUrl(input)).pathname ===
            '/api/guitars/specifications',
        ),
      ).toHaveLength(1);
    },
  );

  it.each(['topMaterialId', 'topMaterialConstructionGradeId'])(
    'opens %s filter links',
    async (field) => {
      const value = field === 'topMaterialId' ? 101 : 103;
      const filters: FilterGroup = {
        operator: 'and',
        items: [{ field, value }],
      };
      vi.mocked(fetch).mockImplementation((input) => {
        const url = new URL(requestUrl(input));
        if (url.pathname === '/api/guitars/specifications')
          return Promise.resolve(json(filterCatalog));
        expect(requestFilters(url.searchParams)).toEqual(filters);
        return Promise.resolve(page([guitar]));
      });
      renderRoute(
        <EntityDirectoryPage
          entity={guitarDefinition}
          filterConfig={guitarFilterConfig}
        />,
        `/guitars?${new URLSearchParams({ filters: serializeFilterTree(filters) })}`,
        '/guitars',
      );
      expect(
        await screen.findByRole('link', { name: guitar.name }),
      ).toBeVisible();
      expect(
        await screen.findByRole('button', {
          name:
            field === 'topMaterialId'
              ? 'Top material: Rosewood'
              : 'Top construction / grade: Solid AAA',
        }),
      ).toBeVisible();
    },
  );

  it('navigates persistent categories with the keyboard and saves one part criterion', async () => {
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        new URL(requestUrl(input)).pathname === '/api/guitars/specifications'
          ? json(filterCatalog)
          : page([guitar]),
      ),
    );
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars',
      '/guitars',
    );
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Add field' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Materials' }));
    const part = screen.getByRole('button', { name: 'Back' });
    part.focus();
    await user.keyboard('{Enter}');
    await user.click(
      screen.getByRole('button', { name: 'Back to previous field level' }),
    );
    expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus();
    await user.keyboard('{Enter}');
    const grade = screen.getByRole('button', { name: 'Construction / Grade' });
    grade.focus();
    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('searchbox', {
        name: 'Construction / Grade search',
      }),
    ).toHaveFocus();
    await user.keyboard('AAA');
    await user.click(
      await screen.findByRole('checkbox', { name: 'Solid AAA' }),
    );
    await user.click(screen.getByRole('button', { name: 'Close Add field' }));
    expect(
      screen.getByRole('button', {
        name: 'Construction / Grade: Solid AAA',
      }),
    ).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      operator: 'and',
      items: [
        {
          operator: 'and',
          fieldset: 'materials',
          items: [
            {
              operator: 'and',
              fieldset: 'backMaterial',
              items: [{ field: 'backMaterialConstructionGradeId', value: 103 }],
            },
          ],
        },
      ],
    });
    await user.click(rootAdd());
    await user.click(screen.getByRole('button', { name: 'Close Add field' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(rootAdd()).toHaveFocus();
  });
});

describe('entity directory navigation', () => {
  it('keeps a validated displayed page while a new page loads, then applies new records and cached history', async () => {
    queryClient.setDefaultOptions({
      ...queryClient.getDefaultOptions(),
      queries: {
        ...queryClient.getDefaultOptions().queries,
        staleTime: 30_000,
      },
    });
    const first = deferred<Response>();
    const second = deferred<Response>();
    const initial = Array.from({ length: 20 }, (_, id) => ({
      ...guitar,
      id: id + 1,
      name: `Original ${id + 1}`,
    }));
    const next = [{ ...guitar, id: 21, name: 'Next page guitar' }];
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((input) =>
        new URL(requestUrl(input)).searchParams.get('page') === '2'
          ? second.promise
          : first.promise,
      );
    const user = userEvent.setup();
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars?p=1',
      '/guitars',
    );
    const pager = screen.getByRole('group', { name: 'Pagination' });
    expect(screen.getByRole('status')).toHaveTextContent(/Loading/);
    await act(async () => {
      first.resolve(page(initial, 1, 20, 21));
      await first.promise;
    });
    await screen.findByRole('link', { name: 'Original 1' });
    const current = within(pager).getByRole('button', { name: 'Page 1' });
    await user.click(within(pager).getByRole('button', { name: 'Next' }));
    expect(router.state.location.search).toBe('?p=2');
    expect(screen.getByRole('link', { name: 'Original 1' })).toBeVisible();
    expect(screen.getByText('1-20 of 21')).toBeVisible();
    expect(within(pager).getByRole('button', { name: 'Page 1' })).toBe(current);
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toBeDisabled();
    expect(pager).toHaveAttribute('aria-busy', 'true');
    await act(async () => {
      second.resolve(page(next, 2, 20, 21));
      await second.promise;
    });
    expect(
      await screen.findByRole('link', { name: 'Next page guitar' }),
    ).toBeVisible();
    expect(screen.getByText('21-21 of 21')).toBeVisible();
    expect(
      within(pager).getByRole('button', { name: 'Page 2' }),
    ).toHaveAttribute('aria-current', 'page');
    await act(() => router.navigate(-1));
    expect(
      await screen.findByRole('link', { name: 'Original 1' }),
    ).toBeVisible();
    expect(screen.getByText('1-20 of 21')).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each(['filter', 'page size'] as const)(
    'does not retain old guitar results across a changed %s',
    async (change) => {
      const oldPage = deferred<Response>();
      const replacement = deferred<Response>();
      let oldSignal: AbortSignal | null | undefined;
      const initial = Array.from({ length: 5 }, (_, id) => ({
        ...guitar,
        id: id + 1,
        name: `Original ${id + 1}`,
      }));
      vi.mocked(fetch).mockImplementation((input, options) => {
        const params = new URL(requestUrl(input)).searchParams;
        if (params.get('name') === 'Missing' || params.get('pageSize') === '10')
          return replacement.promise;
        if (params.get('page') === '2') {
          oldSignal = options?.signal;
          return abortableResponse(oldPage.promise, oldSignal);
        }
        return Promise.resolve(page(initial, 1, 5, 20));
      });
      const user = userEvent.setup();
      const { router } = renderRoute(
        <EntityDirectoryPage
          entity={guitarDefinition}
          filterConfig={guitarFilterConfig}
        />,
        '/guitars?p=1&s=5',
        '/guitars',
      );
      await screen.findByRole('link', { name: 'Original 1' });
      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByRole('link', { name: 'Original 1' })).toBeVisible();
      if (change === 'filter') {
        await user.type(
          screen.getByRole('textbox', { name: 'Name' }),
          'Missing',
        );
        await user.click(screen.getByRole('button', { name: 'Search' }));
      } else await act(() => router.navigate('/guitars?p=1&s=10'));
      await waitFor(() => expect(oldSignal?.aborted).toBe(true));
      expect(screen.getByRole('status')).toHaveTextContent('Loading pages');
      expect(
        screen.queryByRole('link', { name: 'Original 1' }),
      ).not.toBeInTheDocument();
      await act(async () => {
        oldPage.resolve(
          page([{ ...guitar, id: 6, name: 'Old page result' }], 2, 5, 20),
        );
        await oldPage.promise;
      });
      expect(
        screen.queryByRole('link', { name: 'Old page result' }),
      ).not.toBeInTheDocument();
      await act(async () => {
        replacement.resolve(
          change === 'filter'
            ? page([], 1, 5, 0)
            : page([{ ...guitar, id: 21, name: 'New size result' }], 1, 10, 1),
        );
        await replacement.promise;
      });
      if (change === 'filter') {
        expect(
          await screen.findByText('No guitars found for your search!'),
        ).toBeVisible();
        expect(screen.getByText('0-0 of 0')).toBeVisible();
      } else {
        expect(
          await screen.findByRole('link', { name: 'New size result' }),
        ).toBeVisible();
        expect(screen.getByText('1-1 of 1')).toBeVisible();
      }
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
      expect(new URLSearchParams(router.state.location.search).get('p')).toBe(
        '1',
      );
    },
  );

  it('uses the shared ellipsis jump without fetching on typing and preserves the filtered detail return URL', async () => {
    const guitars = Array.from({ length: 50 }, (_, index) => ({
      ...guitar,
      id: index + 1,
      name: `Stage ${index + 1}`,
    }));
    const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      if (url.pathname === '/api/guitars/31')
        return Promise.resolve(json(guitars[30]));
      const name = url.searchParams.get('name') ?? '';
      const items = guitars.filter((item) => item.name.includes(name));
      const current = Number(url.searchParams.get('page'));
      const size = Number(url.searchParams.get('pageSize'));
      return Promise.resolve(
        page(
          items.slice((current - 1) * size, current * size),
          current,
          size,
          items.length,
        ),
      );
    });
    const user = userEvent.setup();
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars?s=5&n=Stage',
      '/guitars',
      [
        {
          path: '/guitars/:id',
          element: <EntityDetails entity={guitarDefinition} />,
        },
      ],
    );
    await screen.findByRole('link', { name: 'Stage 1' });
    await user.click(screen.getByRole('button', { name: /Jump to page/ }));
    const dialog = screen.getByRole('dialog', { name: 'Go to page' });
    const input = within(dialog).getByRole('textbox', { name: 'Page number' });
    expect(input).toHaveFocus();
    await user.type(input, '7');
    expect(fetch).toHaveBeenCalledOnce();
    await user.click(within(dialog).getByRole('button', { name: 'Go' }));
    const link = await screen.findByRole('link', { name: 'Stage 31' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Page 7' })).toHaveFocus(),
    );
    const request = new URL(requestUrl(fetch.mock.calls.at(-1)?.[0]));
    expect(request.searchParams.get('page')).toBe('7');
    expect(request.searchParams.get('pageSize')).toBe('5');
    expect(request.searchParams.get('name')).toBe('Stage');
    const applied =
      router.state.location.pathname + router.state.location.search;
    await user.click(link);
    await screen.findByRole('heading', { name: 'Stage 31' });
    expect(screen.getByRole('link', { name: 'All Guitars' })).toHaveAttribute(
      'href',
      applied,
    );
    await user.click(screen.getByRole('link', { name: 'All Guitars' }));
    await screen.findByRole('link', { name: 'Stage 31' });
    expect(screen.getByRole('button', { name: 'Page 7' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Stage');
  });

  it('renders names, makers and votes with explicit unassigned cells from one page request', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(
      page([
        {
          ...guitar,
          name: 'Assigned model',
          brand: { id: 4, name: 'Workshop Brand' },
          luthier: { id: 9, name: 'Independent Builder' },
          votes: 3,
        },
        { ...guitar, id: 8, name: 'Unassigned model' },
      ]),
    );
    renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
    );
    const assigned = await screen.findByRole('row', {
      name: 'Assigned model Workshop Brand, Independent Builder 3',
    });
    const table = screen.getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((heading) => heading.textContent),
    ).toEqual(['Name', 'Maker', 'Votes']);
    expect(
      within(assigned)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Assigned model', 'Workshop Brand, Independent Builder', '3']);
    expect(within(assigned).getAllByRole('link')).toHaveLength(3);
    expect(
      within(assigned).getByRole('link', { name: 'Assigned model' }),
    ).toHaveAttribute('href', '/guitars/7');
    expect(
      within(assigned).getByRole('link', { name: 'Workshop Brand' }),
    ).toHaveAttribute('href', '/brands/4');
    expect(
      within(assigned).getByRole('link', { name: 'Independent Builder' }),
    ).toHaveAttribute('href', '/luthiers/9');
    const unassigned = screen.getByRole('row', {
      name: 'Unassigned model \u2014 \u2014',
    });
    expect(
      within(unassigned)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Unassigned model', '\u2014', '\u2014']);
    expect(fetch).toHaveBeenCalledOnce();
    expect(new URL(requestUrl(fetch.mock.calls[0]?.[0])).pathname).toBe(
      '/api/guitars/',
    );
  });

  it('reports an incompatible old response instead of claiming its missing brand is unassigned', async () => {
    const withoutBrand: Partial<typeof guitar> = { ...guitar };
    delete withoutBrand.brand;
    vi.mocked(fetch).mockResolvedValue(page([withoutBrand]));
    renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'GuitarDB returned an unexpected response.',
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  it('applies filters, resets paging and retains applied URL state through details and back/forward', async () => {
    const original = { ...guitar, name: 'Original guitar' };
    const filtered = { ...guitar, id: 8, name: 'Applied guitar' };
    const guitars = [
      ...Array.from({ length: 5 }, (_, index) => ({
        ...guitar,
        id: index + 1,
        name: `Original guitar ${index + 1}`,
      })),
      original,
      filtered,
    ];
    const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      if (url.pathname === '/api/guitars/8')
        return Promise.resolve(json(filtered));
      if (url.pathname.replace(/\/$/, '') !== '/api/guitars')
        throw new Error(`Unexpected request: ${url.pathname}`);
      const name = url.searchParams.get('name') ?? '';
      const matches = guitars.filter((item) => item.name.includes(name));
      const currentPage = Number(url.searchParams.get('page'));
      const pageSize = Number(url.searchParams.get('pageSize'));
      return Promise.resolve(
        page(
          matches.slice((currentPage - 1) * pageSize, currentPage * pageSize),
          currentPage,
          pageSize,
          matches.length,
        ),
      );
    });
    const user = userEvent.setup();
    const { router } = renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      '/guitars?p=2&s=5&n=Original',
      '/guitars',
      [
        {
          path: '/guitars/:id',
          element: <EntityDetails entity={guitarDefinition} />,
        },
      ],
    );
    await screen.findByRole('link', { name: 'Original guitar' });
    expect(
      new URL(requestUrl(fetch.mock.calls[0]?.[0])).searchParams.get('name'),
    ).toBe('Original');
    const search = screen.getByRole('textbox', { name: 'Name' });
    await user.clear(search);
    await user.type(search, 'Applied');
    expect(fetch).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(router.state.location.search).toContain('n=Applied'),
    );
    const applied =
      router.state.location.pathname + router.state.location.search;
    expect(new URLSearchParams(router.state.location.search).get('p')).toBe(
      '1',
    );
    expect(new URLSearchParams(router.state.location.search).get('s')).toBe(
      '5',
    );
    expect(search).toHaveValue('Applied');
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    );
    const link = await screen.findByRole('link', { name: 'Applied guitar' });
    expect(
      screen.queryByRole('link', { name: 'Original guitar' }),
    ).not.toBeInTheDocument();
    expect(
      new URL(requestUrl(fetch.mock.calls.at(-1)?.[0])).searchParams.get(
        'name',
      ),
    ).toBe('Applied');
    await user.click(link);
    await screen.findByRole('heading', { name: 'Applied guitar' });
    expect(screen.getByRole('link', { name: 'All Guitars' })).toHaveAttribute(
      'href',
      applied,
    );
    await user.click(screen.getByRole('link', { name: 'All Guitars' }));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
    await act(() => router.navigate(-1));
    await screen.findByRole('heading', { name: 'Applied guitar' });
    await act(() => router.navigate(-1));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
    await act(() => router.navigate(-1));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Original',
    );
    await act(() => router.navigate(1));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
  });

  it('shows loading, actionable failure, retry and an empty result without stuck feedback', async () => {
    const pending = deferred<Response>();
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockReturnValueOnce(pending.promise);
    const user = userEvent.setup();
    renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading pages');
    pending.resolve(json('Search service unavailable', 503));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong on the server',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    fetch.mockResolvedValue(page([]));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No guitars found.')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('refuses oversized URL filters before requesting data', () => {
    renderRoute(
      <EntityDirectoryPage
        entity={guitarDefinition}
        filterConfig={guitarFilterConfig}
      />,
      `/guitars?n=${'n'.repeat(101)}`,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Name cannot be more than 100 characters',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['/guitars/not-an-id', '/guitars/7'])(
    'renders a missing resource with a usable return link %s',
    async (path) => {
      vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }));
      renderRoute(
        <EntityDetails entity={guitarDefinition} />,
        path,
        '/guitars/:id',
      );
      expect(
        await screen.findByRole('heading', { name: 'Guitar Not Found' }),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: 'All Guitars' })).toHaveAttribute(
        'href',
        '/guitars',
      );
    },
  );
});
