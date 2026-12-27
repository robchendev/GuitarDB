import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EntityEditor } from '@/components/entities/entity-editor';
import { EntityHistory } from '@/components/entities/entity-history';
import { EntityRevision } from '@/components/entities/entity-revision';
import { brandDefinition } from '@/features/brands/components/brand-definition';
import { BrandForm } from '@/features/brands/components/brand-form';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';
import { GuitaristForm } from '@/features/guitarists/components/guitarist-form';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { GuitarForm } from '@/features/guitars/components/guitar-form';
import { GuitarType } from '@/features/guitars/types/specifications';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';
import { LuthierForm } from '@/features/luthiers/components/luthier-form';
import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  guitar,
  guitarSpecificationInput,
  json,
  page,
  requestBody,
  requestUrl,
  revision,
  sessionUser,
  specificationOptions,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

const current = {
  ...guitar,
  guitarType: GuitarType.SolidBodyElectric,
  baseRevisionId: 30,
  hasGuitars: false,
  gender: null,
  guitars: [],
  brands: [],
  luthiers: [],
  websites: ['https://current.example.test'],
  platforms: [{ platform: 'Other', url: 'https://current.example.test/music' }],
};
const historical = {
  ...revision,
  id: 10,
  status: 'Committed',
  version: 1,
  createdById: 2,
  brandId: 7,
  luthierId: 7,
  guitaristId: 7,
  hasGuitars: false,
  name: 'Historical name',
  description: 'Historical description',
  country: { id: 'US', name: 'United States' },
  numberOfStrings: 12,
  pickups: [
    {
      ordinal: 0,
      pickup: {
        id: 8,
        brand: { id: 17, name: 'Fishman' },
        name: 'Rare Earth',
        sensingTechnologies: [1],
        magneticCoilConstruction: 1,
        powerRequirement: 1,
      },
      pickupText: null,
      position: 5,
    },
    {
      ordinal: 1,
      pickup: {
        id: 9,
        brand: { id: 18, name: 'LR Baggs' },
        name: 'Element',
        sensingTechnologies: [2],
        magneticCoilConstruction: null,
        powerRequirement: 2,
      },
      pickupText: null,
      position: 4,
    },
  ],
  stringSet: {
    id: 4,
    name: 'EJ16',
    brand: { id: 19, name: "D'Addario" },
    gauge: 'Light (.012-.053)',
    wrapMaterial: 'Phosphor Bronze',
  },
  tunerMachineHead: {
    id: 6,
    name: '510',
    brand: { id: 20, name: 'Gotoh' },
  },
  scaleLength: 632.46,
  isLeftHanded: false,
  gender: 2,
  guitars: [
    {
      id: 4,
      name: 'Historical guitar',
      isPrimary: true,
      startDate: '1999-02-01',
      endDate: '2001-12-31',
    },
  ],
  brands: [
    { id: 5, name: 'Historical brand', startDate: '2002-01-01', endDate: null },
  ],
  luthiers: [],
  websites: [
    'https://artist.example.test',
    'https://label.example.test/artist',
  ],
  platforms: [
    { platform: 'Spotify', url: 'https://open.spotify.com/artist/example' },
  ],
};
const editors = [
  {
    resource: 'guitars',
    render: () => (
      <EntityEditor entity={guitarDefinition} form={GuitarForm} mode="edit" />
    ),
    input: {
      ...guitarSpecificationInput,
      brandId: null,
      luthierId: null,
      numberOfStrings: 12,
      pickups: [
        { pickupId: 8, pickupText: null, position: 5 },
        { pickupId: 9, pickupText: null, position: 4 },
      ],
      stringSetId: 4,
      tunerMachineHeadId: 6,
      scaleLength: 632.46,
      isLeftHanded: false,
    },
  },
  {
    resource: 'brands',
    render: () => (
      <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />
    ),
    input: {
      websites: historical.websites,
    },
  },
  {
    resource: 'luthiers',
    render: () => (
      <EntityEditor entity={luthierDefinition} form={LuthierForm} mode="edit" />
    ),
    input: {
      websites: historical.websites,
    },
  },
  {
    resource: 'guitarists',
    render: () => (
      <EntityEditor
        entity={guitaristDefinition}
        form={GuitaristForm}
        mode="edit"
      />
    ),
    input: {
      gender: 2,
      websites: historical.websites,
      platforms: historical.platforms,
      guitars: [
        {
          guitarId: 4,
          isPrimary: true,
          startDate: '1999-02-01',
          endDate: '2001-12-31',
        },
      ],
      brands: [{ brandId: 5, startDate: '2002-01-01', endDate: null }],
      luthiers: [],
    },
  },
];

describe('reverting historical revisions', () => {
  beforeEach(() => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['guitar-specifications'], specificationOptions);
  });

  it.each(editors)(
    'opens historical $resource content and submits a new revision against the current head',
    async ({ resource, render, input }) => {
      const user = userEvent.setup();
      const fetch = vi
        .mocked(globalThis.fetch)
        .mockImplementation((url, options) =>
          Promise.resolve(
            json(
              options?.method === 'POST'
                ? {
                    ...historical,
                    id: 31,
                    status: 'Committed',
                    version: null,
                    parentRevisionId: 30,
                  }
                : requestUrl(url).endsWith('/revisions/10')
                  ? historical
                  : current,
            ),
          ),
        );
      renderRoute(
        render(),
        `/${resource}/7/edit?revertRevisionId=10`,
        `/${resource}/:id/edit`,
        [{ path: `/${resource}/7/revisions/31`, element: <p>New revision</p> }],
      );
      expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
        'Historical name',
      );
      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
        'Historical description',
      );
      const summary = screen.getByRole('textbox', { name: 'Edit summary' });
      expect(summary).toHaveValue('Revert to version 1');
      if (resource === 'guitars')
        expect(
          screen.getByRole('combobox', { name: 'Guitar type' }),
        ).toHaveValue(String(GuitarType.Acoustic));
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
      await user.clear(summary);
      await user.type(summary, 'Restore the documented original values');
      await user.click(
        screen.getByRole('button', {
          name: /^Edit (guitar|brand|luthier|guitarist)$/,
        }),
      );
      await screen.findByText('New revision');
      const writes = fetch.mock.calls.filter(
        ([, options]) => options?.method === 'POST',
      );
      expect(writes).toHaveLength(1);
      expect(requestUrl(writes[0]?.[0])).toContain(
        `/api/${resource}/7/revisions`,
      );
      expect(requestBody(writes[0]?.[1])).toEqual({
        ...input,
        name: historical.name,
        description: historical.description,
        countryId: 'US',
        comment: 'Restore the documented original values',
        baseRevisionId: 30,
      });
    },
  );

  it('saves the initially populated historical content as a private draft using the current base', async () => {
    const user = userEvent.setup();
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((url, options) =>
        Promise.resolve(
          json(
            options?.method === 'POST'
              ? { ...historical, id: 31, status: 'Draft', parentRevisionId: 30 }
              : options?.method === 'PATCH'
                ? {
                    ...historical,
                    id: 31,
                    status: 'Committed',
                    parentRevisionId: 30,
                  }
                : requestUrl(url).endsWith('/revisions/10')
                  ? historical
                  : current,
          ),
        ),
      );
    renderRoute(
      <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />,
      '/brands/7/edit?revertRevisionId=10',
      '/brands/:id/edit',
      [{ path: '/brands/7/revisions/31', element: <p>Submitted draft</p> }],
    );
    await user.click(await screen.findByRole('button', { name: 'Save draft' }));
    await screen.findByRole('button', { name: 'Submit revision' });
    const saved = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestUrl(saved?.[0])).toContain('/brands/7/revisions?draft=true');
    expect(requestBody(saved?.[1])).toEqual({
      baseRevisionId: 30,
      name: historical.name,
      description: historical.description,
      countryId: 'US',
      websites: historical.websites,
      comment: 'Revert to version 1',
    });
    await user.click(screen.getByRole('button', { name: 'Submit revision' }));
    await screen.findByText('Submitted draft');
    const submitted = fetch.mock.calls.find(
      ([, options]) => options?.method === 'PATCH',
    );
    expect(requestUrl(submitted?.[0])).toContain(
      '/brands/revisions/31?submit=true',
    );
    expect(requestBody(submitted?.[1])).toMatchObject({
      baseRevisionId: 30,
      rowVersion: 42,
    });
  });

  it('keeps the loaded current-head token after refresh and requires explicit reload after a conflict', async () => {
    const user = userEvent.setup();
    let baseRevisionId = 30;
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((url, options) => {
        if (options?.method === 'POST')
          return Promise.resolve(
            baseRevisionId === 30
              ? json('The public entry changed after you opened it.', 409)
              : json({
                  ...historical,
                  id: 31,
                  status: 'Committed',
                  version: null,
                  parentRevisionId: baseRevisionId,
                }),
          );
        return Promise.resolve(
          json(
            requestUrl(url).endsWith('/revisions/10')
              ? historical
              : { ...current, baseRevisionId },
          ),
        );
      });
    queryClient.setQueryData(['brands', 'detail', 7], {
      ...current,
      baseRevisionId: 5,
    });
    renderRoute(
      <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />,
      '/brands/7/edit?revertRevisionId=10',
      '/brands/:id/edit',
      [{ path: '/brands/7/revisions/31', element: <p>Rebased revision</p> }],
    );
    await screen.findByRole('textbox', { name: 'Name' });
    act(() => {
      queryClient.setQueryData(['brands', 'detail', 7], {
        ...current,
        baseRevisionId: 40,
      });
    });
    await user.click(screen.getByRole('button', { name: 'Edit brand' }));
    await screen.findByText(/The public entry changed since you opened it/);
    expect(screen.getByRole('button', { name: 'Edit brand' })).toBeDisabled();
    expect(
      requestBody(
        fetch.mock.calls.find(([, options]) => options?.method === 'POST')?.[1],
      ),
    ).toMatchObject({ baseRevisionId: 30 });
    baseRevisionId = 40;
    await user.click(
      screen.getByRole('button', { name: 'Reload current entry' }),
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Edit brand' })).toBeEnabled(),
    );
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
      historical.name,
    );
    await user.click(screen.getByRole('button', { name: 'Edit brand' }));
    await screen.findByText('Rebased revision');
    expect(
      requestBody(
        fetch.mock.calls
          .filter(([, options]) => options?.method === 'POST')
          .at(-1)?.[1],
      ),
    ).toMatchObject({ baseRevisionId: 40 });
  });

  it.each([
    { status: 'Draft', version: null },
    { status: 'Draft', version: null },
    { status: 'Committed', version: null },
    { status: 'Committed', id: 30 },
    { status: 'Committed', brandId: 8 },
    { status: 'Committed', brandId: null },
  ])('rejects an ineligible direct source %#', async (source) => {
    vi.mocked(fetch).mockImplementation((url) =>
      Promise.resolve(
        json(
          requestUrl(url).includes('/revisions/')
            ? { ...historical, ...source }
            : current,
        ),
      ),
    );
    renderRoute(
      <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />,
      '/brands/7/edit?revertRevisionId=10',
      '/brands/:id/edit',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only an older committed revision',
    );
    expect(
      screen.queryByRole('button', { name: 'Edit brand' }),
    ).not.toBeInTheDocument();
  });

  it.each(['', 'abc', '0', '-1', '10&revertRevisionId=20'])(
    'rejects malformed source IDs: %s',
    async (source) => {
      vi.mocked(fetch).mockResolvedValue(json(current));
      renderRoute(
        <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />,
        `/brands/7/edit?revertRevisionId=${source}`,
        '/brands/:id/edit',
      );
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Invalid source revision ID',
      );
    },
  );

  it('preserves access errors for unavailable or nonpublic sources even when a snapshot is cached', async () => {
    queryClient.setQueryData(['brands', 'revision', 10], historical);
    queryClient.setQueryData(['brands', 'detail', 7], current);
    vi.mocked(fetch).mockImplementation((url) =>
      Promise.resolve(
        requestUrl(url).includes('/revisions/')
          ? json('Revision not found or user has no access', 404)
          : json(current),
      ),
    );
    renderRoute(
      <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />,
      '/brands/7/edit?revertRevisionId=10',
      '/brands/:id/edit',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Revision not found or user has no access',
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('opens a historical revision from history and restores its content through the revision page action', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockImplementation((url) => {
      if (new URL(requestUrl(url)).pathname.endsWith('/revisions')) {
        const response = page(
          [
            { ...historical, id: 30, version: 2 },
            historical,
            { ...historical, id: 40, status: 'Committed', version: null },
          ],
          1,
          20,
        );
        response.headers.set('Brand-Name', current.name);
        return Promise.resolve(response);
      }
      return Promise.resolve(
        json(requestUrl(url).endsWith('/revisions/10') ? historical : current),
      );
    });
    renderRoute(
      <EntityHistory entity={brandDefinition} />,
      '/brands/7/revisions',
      '/brands/:id/revisions',
      [
        {
          path: '/brands/:id/revisions/:revisionId1',
          element: <EntityRevision entity={brandDefinition} />,
        },
        {
          path: '/brands/:id/edit',
          element: (
            <EntityEditor
              entity={brandDefinition}
              form={BrandForm}
              mode="edit"
            />
          ),
        },
      ],
    );
    const revisionLink = await screen.findByRole('link', { name: 'r10' });
    expect(revisionLink).toHaveAttribute('href', '/brands/7/revisions/10');
    await user.click(revisionLink);
    const revertLink = await screen.findByRole('link', {
      name: 'Revert',
    });
    expect(revertLink.parentElement).toHaveTextContent(
      'Brand #7 · Committed · Revert',
    );
    expect(revertLink).toHaveAttribute(
      'href',
      '/brands/7/edit?revertRevisionId=10',
    );
    await user.click(revertLink);
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      historical.name,
    );
    expect(screen.getByRole('textbox', { name: 'Edit summary' })).toHaveValue(
      'Revert to version 1',
    );
    expect(screen.getByRole('button', { name: 'Edit brand' })).toBeEnabled();
  });
});
