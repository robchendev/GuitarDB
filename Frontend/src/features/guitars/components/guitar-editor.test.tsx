import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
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
import { EntityEditor } from '@/components/entities/entity-editor';
import type { PickupExcerpt } from '@/types/pickup';

import {
  BodyConstruction,
  FingerboardRadiusType,
  GuitarType,
  PickupPosition,
} from '../types/specifications';
import type { GuitarRevision } from '../types/revisions';
import { guitarDefinition } from './guitar-definition';
import { GuitarForm } from './guitar-form';

describe('guitar submission', () => {
  beforeEach(() => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['guitar-specifications'], specificationOptions);
    queryClient.setQueryData(
      ['countries', 'lookup'],
      [
        { id: 'CN', name: 'China' },
        { id: 'US', name: 'United States' },
      ],
    );
  });

  it('clears the installed tuner without changing the guitar locking or ratio fields', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          baseRevisionId: 10,
          tunerMachineHead: {
            id: 8,
            name: '510',
            brand: { id: 3, name: 'Gotoh' },
          },
          lockingTuners: true,
          tunerGearRatio: 18.5,
        }}
        reload={vi.fn()}
        reloading={false}
      />,
      '/guitars/7/edit',
    );
    expect(screen.getByText(/Gotoh 510/)).toBeVisible();
    await user.click(
      screen.getByRole('combobox', { name: 'Installed tuner machine head' }),
    );
    await user.keyboard('{Backspace}{Escape}');
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Remove tuner relation',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      tunerMachineHeadId: null,
      lockingTuners: true,
      tunerGearRatio: 18.5,
      baseRevisionId: 10,
    });
  });

  it.each(['revoked', 'paused', 'locked'] as const)(
    'saves a private draft while %s publication is blocked',
    async (restriction) => {
      queryClient.setQueryData(['contribution-permissions', 1], {
        canEdit: restriction !== 'revoked',
        canVote: true,
        canReview: true,
        editingPaused: restriction === 'paused',
        reviewsPaused: false,
        isModerator: false,
      });
      queryClient.setQueryData(['entity-lock', 'Guitar', 7], {
        isLocked: restriction === 'locked',
        rowVersion: 5,
      });
      const fetch = vi
        .mocked(globalThis.fetch)
        .mockResolvedValue(json({ ...revision, id: 31, status: 'Draft' }));
      const user = userEvent.setup();
      renderRoute(
        <GuitarForm
          mode="edit"
          id={7}
          initial={{ ...guitar, baseRevisionId: 10 }}
          reload={vi.fn()}
          reloading={false}
        />,
        '/guitars/7/edit',
      );
      await user.type(
        screen.getByRole('textbox', { name: 'Description' }),
        ' private work',
      );
      expect(
        screen.getByRole('button', { name: 'Edit guitar' }),
      ).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Save draft' }));
      expect(
        await screen.findByRole('link', { name: 'Open saved draft' }),
      ).toHaveAttribute('href', '/guitars/7/revisions/31/edit');
      expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain(
        '/api/guitars/7/revisions?draft=true',
      );
      expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
        description: 'Original paragraph private work',
        baseRevisionId: 10,
      });
    },
  );

  it('validates input locally and submits the actual initial revision payload once while pending', async () => {
    const user = userEvent.setup();
    const pending = deferred<Response>();
    const fetch = vi.mocked(globalThis.fetch).mockReturnValue(pending.promise);
    const { router } = renderRoute(
      <EntityEditor
        entity={guitarDefinition}
        form={GuitarForm}
        mode="create"
      />,
      '/guitars/create',
      '/guitars/create',
      [
        {
          path: '/guitars/new/revisions/11',
          element: <p>Published revision destination</p>,
        },
      ],
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Guitar type' }),
      String(GuitarType.Acoustic),
    );
    expect(screen.getByText('0/2000')).toBeVisible();
    expect(screen.getByText('16/300')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(await screen.findByText('Please enter a name')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'New guitar',
    );
    const description = screen.getByRole('textbox', { name: 'Description' });
    await user.click(description);
    await user.paste('A meaningful description');
    expect(screen.getByText('24/2000')).toBeVisible();
    const comment = screen.getByRole('textbox', {
      name: 'Edit summary',
    });
    await user.clear(comment);
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(
      await screen.findByText('Please enter an edit summary'),
    ).toBeVisible();
    expect(comment).toHaveAccessibleDescription('Please enter an edit summary');
    expect(fetch).not.toHaveBeenCalled();
    await user.click(comment);
    await user.paste('Initial revision!');
    expect(screen.getByText('17/300')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(
      screen.getByRole('button', { name: 'Create guitar' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(fetch).toHaveBeenCalledOnce();
    const [url, options] = fetch.mock.calls[0]!;
    expect(new URL(requestUrl(url)).pathname).toBe('/api/guitars');
    expect(options?.method).toBe('POST');
    expect(requestBody(options)).toEqual({
      ...guitarSpecificationInput,
      name: 'New guitar',
      description: 'A meaningful description',
      comment: 'Initial revision!',
      luthierId: null,
      brandId: null,
      countryId: null,
    });
    pending.resolve(json({ ...revision, guitarId: null, name: 'New guitar' }));
    expect(
      await screen.findByText('Published revision destination'),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/guitars/new/revisions/11');
  });

  it('uses the loaded row version despite query refresh and blocks 409 resubmission until explicit reload', async () => {
    let remoteRowVersion = revision.rowVersion;
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((input, options) => {
        if (options?.method === 'PATCH') {
          remoteRowVersion = 99;
          return Promise.resolve(json('Revision changed on the server', 409));
        }
        expect(requestUrl(input)).toContain('/api/guitars/revisions/11');
        return Promise.resolve(
          json({ ...revision, rowVersion: remoteRowVersion }),
        );
      });
    const user = userEvent.setup();
    renderRoute(
      <EntityEditor
        entity={guitarDefinition}
        form={GuitarForm}
        mode="revision"
      />,
      '/guitars/7/revisions/11/edit',
      '/guitars/:id/revisions/:revisionId/edit',
    );
    const description = await screen.findByRole('textbox', {
      name: 'Description',
    });
    await user.type(description, ' unsaved edit');
    act(() => {
      queryClient.setQueryData(['guitars', 'revision', 11], {
        ...revision,
        rowVersion: 99,
        description: 'Updated on server',
      });
    });
    expect(description).toHaveValue('Original paragraph unsaved edit');
    await user.click(screen.getByRole('button', { name: 'Submit revision' }));
    expect(
      await screen.findByText(/Revision changed on the server/),
    ).toBeVisible();
    const mutations = fetch.mock.calls.filter(
      ([, options]) => options?.method === 'PATCH',
    );
    expect(mutations).toHaveLength(1);
    expect(requestBody(mutations[0]?.[1])).toMatchObject({ rowVersion: 42 });
    expect(
      screen.getByRole('button', { name: 'Submit revision' }),
    ).toBeDisabled();
    fetch.mockResolvedValue(
      json({
        ...revision,
        rowVersion: 100,
        description: 'Current server snapshot',
      }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Reload saved draft' }),
    );
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
        'Current server snapshot',
      ),
    );
    expect(
      screen.queryByText(/Revision changed on the server/),
    ).not.toBeInTheDocument();
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' next edit',
    );
    fetch.mockResolvedValue(json('Still invalid', 400));
    await user.click(screen.getByRole('button', { name: 'Submit revision' }));
    await screen.findByText(/Still invalid/);
    const latest = fetch.mock.calls
      .filter(([, options]) => options?.method === 'PATCH')
      .at(-1);
    expect(requestBody(latest?.[1])).toMatchObject({ rowVersion: 100 });
  });

  it.each([
    ['Brand', 'create'],
    ['Brand', 'edit'],
    ['Brand', 'revision'],
    ['Luthier', 'create'],
    ['Luthier', 'edit'],
    ['Luthier', 'revision'],
  ] as const)(
    'explicitly selects a %s in the %s form without submitting lookup text',
    async (label, mode) => {
      const selectedName = `Chosen ${label.toLowerCase()}`;
      const fetch = vi
        .mocked(globalThis.fetch)
        .mockImplementation((_input, options) =>
          Promise.resolve(
            options?.method === 'POST' || options?.method === 'PATCH'
              ? json(revision)
              : json([{ id: 3, name: selectedName }]),
          ),
        );
      const user = userEvent.setup();
      renderRoute(
        <GuitarForm
          mode={mode}
          id={mode === 'revision' ? 11 : mode === 'edit' ? 7 : null}
          initial={
            mode === 'revision' ? revision : mode === 'edit' ? guitar : null
          }
          reload={vi.fn()}
          reloading={false}
        />,
      );
      if (mode === 'create') {
        await user.selectOptions(
          screen.getByRole('combobox', { name: 'Guitar type' }),
          String(GuitarType.Acoustic),
        );
        await user.type(
          screen.getByRole('textbox', { name: 'Name' }),
          'New guitar',
        );
      }
      const lookup = screen.getByRole('combobox', { name: label });
      if (label === 'Luthier' && mode === 'edit') {
        await user.click(lookup);
        expect(await screen.findByText('Press Enter to search')).toBeVisible();
      }
      await user.type(lookup, 'Chosen');
      expect(fetch).not.toHaveBeenCalled();
      if (mode === 'edit')
        expect(
          screen.getByRole('button', { name: 'Edit guitar' }),
        ).toBeDisabled();
      await user.keyboard('{Enter}');
      await user.click(
        await screen.findByRole('option', { name: `${selectedName} (#3)` }),
      );
      expect(screen.getByText(`${selectedName} (#3)`)).toBeVisible();
      expect(lookup).toHaveFocus();
      if (mode === 'edit') {
        await user.type(
          screen.getByRole('textbox', { name: 'Edit summary' }),
          'Correct the brand',
        );
      }
      await user.click(
        screen.getByRole('button', {
          name:
            mode === 'create'
              ? 'Create guitar'
              : mode === 'edit'
                ? 'Edit guitar'
                : 'Submit revision',
        }),
      );
      await waitFor(() =>
        expect(
          fetch.mock.calls.some(
            ([, options]) =>
              options?.method === 'POST' || options?.method === 'PATCH',
          ),
        ).toBe(true),
      );
      const mutation = fetch.mock.calls.find(
        ([, options]) =>
          options?.method === 'POST' || options?.method === 'PATCH',
      );
      const payload = requestBody(mutation?.[1]);
      expect(payload).toMatchObject({
        brandId: label === 'Brand' ? 3 : null,
        countryId: null,
        luthierId: label === 'Luthier' ? 3 : null,
      });
      expect(payload).not.toHaveProperty('brandSearch');
      expect(payload).not.toHaveProperty('luthierSearch');
      if (mode === 'revision')
        expect(payload).toMatchObject({ rowVersion: 42 });
    },
  );

  it('clears only the loaded Brand and preserves other relationships in the proposal', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          brand: { id: 2, name: 'Existing brand' },
          country: { id: 'US', name: 'United States' },
          luthier: { id: 3, name: 'Existing maker' },
        }}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    const submit = screen.getByRole('button', { name: 'Edit guitar' });
    expect(submit).toBeDisabled();
    const lookup = screen.getByRole('combobox', { name: 'Brand' });
    expect(screen.getByText('Existing brand (#2)')).toBeVisible();
    await user.click(lookup);
    await user.keyboard('{Backspace}');
    expect(lookup).toHaveValue('');
    expect(lookup).toHaveAccessibleDescription('Name or #ID');
    expect(submit).toBeEnabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Remove incorrect brand',
    );
    await user.click(submit);
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      brandId: null,
      countryId: 'US',
      luthierId: 3,
    });
  });

  it.each(['Brand', 'Luthier'])(
    'shows %s loading, hides stale results and retries the submitted query on Enter without submitting the form',
    async (label) => {
      const first = deferred<Response>();
      const fetch = vi
        .mocked(globalThis.fetch)
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(json('Lookup unavailable', 503))
        .mockResolvedValueOnce(json([{ id: 3, name: 'Second maker' }]));
      const user = userEvent.setup();
      renderRoute(
        <GuitarForm
          mode="create"
          id={null}
          initial={null}
          reload={vi.fn()}
          reloading={false}
        />,
      );
      const lookup = screen.getByRole('combobox', { name: label });
      await user.type(lookup, 'First');
      expect(fetch).not.toHaveBeenCalled();
      await user.keyboard('{Enter}');
      expect(await screen.findByText('Loading...')).toBeVisible();
      await user.clear(lookup);
      await user.type(lookup, 'Second');
      expect(await screen.findByText('Press Enter to search')).toBeVisible();
      await act(async () => {
        first.resolve(json([{ id: 2, name: 'First maker' }]));
        await first.promise;
      });
      expect(
        screen.queryByRole('option', { name: 'First maker (#2)' }),
      ).not.toBeInTheDocument();
      expect(fetch).toHaveBeenCalledOnce();
      await user.keyboard('{Enter}');
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Something went wrong on the server. Please try again.',
      );
      await user.keyboard('{Enter}');
      expect(
        await screen.findByRole('option', { name: 'Second maker (#3)' }),
      ).toBeVisible();
      await user.keyboard('{ArrowDown}{Enter}');
      expect(screen.getByText('Second maker (#3)')).toBeVisible();
      expect(fetch).toHaveBeenCalledTimes(3);
      expect(fetch.mock.calls.every(([, options]) => !options?.method)).toBe(
        true,
      );
      expect(screen.queryByText('Please enter a name')).not.toBeInTheDocument();
    },
  );

  it('detects country-only edits and clearing while retaining the existing luthier', async () => {
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((input, options) =>
        Promise.resolve(
          options?.method === 'POST'
            ? json(revision)
            : json(
                new URL(requestUrl(input)).searchParams.get('name') === 'China'
                  ? [{ id: 'CN', name: 'China' }]
                  : [{ id: 'US', name: 'United States' }],
              ),
        ),
      );
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          baseRevisionId: 10,
          country: { id: 'US', name: 'United States' },
          luthier: { id: 3, name: 'Existing maker' },
        }}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    const country = screen.getByRole('combobox', { name: 'Made in' });
    const submit = screen.getByRole('button', { name: 'Edit guitar' });
    expect(screen.getByText('United States (#US)')).toBeVisible();
    expect(submit).toBeDisabled();
    await user.type(country, 'China');
    await user.keyboard('{Enter}');
    await user.click(
      await screen.findByRole('option', { name: 'China (#CN)' }),
    );
    expect(submit).toBeEnabled();
    await user.type(country, 'United');
    await user.keyboard('{Enter}');
    await user.click(
      await screen.findByRole('option', { name: 'United States (#US)' }),
    );
    expect(submit).toBeDisabled();
    await user.click(country);
    await user.keyboard('{Backspace}');
    await user.keyboard('{Escape}');
    expect(submit).toBeEnabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Clear the unverified manufacturing country',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() =>
      expect(
        fetch.mock.calls.filter(([, options]) => options?.method === 'POST'),
      ).toHaveLength(1),
    );
    const [url, options] = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    )!;
    expect(new URL(requestUrl(url)).pathname).toBe('/api/guitars/7/revisions');
    expect(options?.method).toBe('POST');
    expect(requestBody(options)).toEqual({
      ...guitarSpecificationInput,
      name: guitar.name,
      description: guitar.description,
      comment: 'Clear the unverified manufacturing country',
      baseRevisionId: 10,
      countryId: null,
      brandId: null,
      luthierId: 3,
    });
  });

  it('shows associated lookup validation without searching or submitting the form', async () => {
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={guitar}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    const lookup = screen.getByRole('combobox', { name: 'Luthier' });
    await user.click(lookup);
    await user.paste('x'.repeat(101));
    await user.keyboard('{Enter}');
    const error = await screen.findByRole('alert');
    expect(error).toBeVisible();
    expect(error).not.toBeEmptyDOMElement();
    expect(lookup).toHaveAttribute('aria-invalid', 'true');
    expect(lookup).toHaveAttribute('aria-errormessage', error.id);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [
      { ...revision, createdById: 2 },
      '/guitars/7/revisions/11/edit',
      'Only the author',
    ],
    [
      { ...revision, status: 'Committed' },
      '/guitars/7/revisions/11/edit',
      'Only the author',
    ],
    [revision, '/guitars/8/revisions/11/edit', 'does not belong'],
  ])(
    'does not expose editing for wrong author, terminal snapshot or wrong guitar %#',
    async (snapshot, path, message) => {
      vi.mocked(fetch).mockResolvedValue(json(snapshot));
      renderRoute(
        <EntityEditor
          entity={guitarDefinition}
          form={GuitarForm}
          mode="revision"
        />,
        path,
        '/guitars/:id/revisions/:revisionId/edit',
      );
      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(
        screen.queryByRole('button', { name: 'Submit revision' }),
      ).not.toBeInTheDocument();
    },
  );

  it('reports invalid editor routes without issuing a request', () => {
    renderRoute(
      <EntityEditor entity={guitarDefinition} form={GuitarForm} mode="edit" />,
      '/guitars/invalid/edit',
      '/guitars/:id/edit',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Invalid guitar or revision ID',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('requires a selected type and the hollow-body construction before publication', async () => {
    const user = userEvent.setup();
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    renderRoute(
      <GuitarForm
        mode="create"
        id={null}
        initial={null}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    const type = screen.getByRole('combobox', { name: 'Guitar type' });
    expect(type).toHaveValue('');
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'Hollow guitar',
    );
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(
      await screen.findByText('Please select a guitar type'),
    ).toBeVisible();
    expect(type).toHaveAccessibleDescription('Please select a guitar type');
    expect(fetch).not.toHaveBeenCalled();
    await user.selectOptions(
      type,
      String(GuitarType.HollowOrSemiHollowElectric),
    );
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    const construction = screen.getByRole('combobox', {
      name: 'Body construction',
    });
    expect(
      await screen.findByText('Please select a body construction'),
    ).toBeVisible();
    expect(construction).toHaveAccessibleDescription(
      'Please select a body construction',
    );
    await user.selectOptions(construction, String(BodyConstruction.SemiHollow));
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      guitarType: GuitarType.HollowOrSemiHollowElectric,
      bodyConstruction: BodyConstruction.SemiHollow,
    });
  });

  it.each([
    [GuitarType.SolidBodyElectric, GuitarType.HollowOrSemiHollowElectric],
    [GuitarType.HollowOrSemiHollowElectric, GuitarType.SolidBodyElectric],
  ] as const)(
    'round-trips loaded electric bridge and saddle materials through a private type change from %s to %s',
    async (sourceType, targetType) => {
      const user = userEvent.setup();
      const shared = {
        ...revision,
        status: 'Draft' as const,
        bridgeMaterial: { id: 4, name: 'Rosewood' },
        bridgeMaterialConstructionGrade: { id: 5, name: 'Quarter-sawn' },
        saddleMaterial: { id: 6, name: 'Bone' },
        numberOfStrings: 6,
        nutWidthMm: 43.5,
        fingerboardRadiusType: FingerboardRadiusType.Constant,
        fingerboardRadiusMm: 305,
      };
      const snapshot: GuitarRevision =
        sourceType === GuitarType.SolidBodyElectric
          ? { ...shared, guitarType: sourceType, bodyConstruction: null }
          : {
              ...shared,
              guitarType: sourceType,
              bodyConstruction: BodyConstruction.SemiHollow,
              topMaterial: { id: 3, name: 'Spruce' },
              guitarBracingType: { id: 8, name: 'Parallel' },
            };
      const fetch = vi
        .mocked(globalThis.fetch)
        .mockImplementation((_input, options) =>
          Promise.resolve(
            json(
              options?.method === 'PATCH'
                ? {
                    ...snapshot,
                    guitarType: targetType,
                    bodyConstruction: null,
                    topMaterial:
                      targetType === GuitarType.SolidBodyElectric
                        ? null
                        : snapshot.topMaterial,
                    guitarBracingType:
                      targetType === GuitarType.SolidBodyElectric
                        ? null
                        : snapshot.guitarBracingType,
                    hasVibrato: true,
                    rowVersion: 43,
                  }
                : snapshot,
            ),
          ),
        );
      renderRoute(
        <EntityEditor
          entity={guitarDefinition}
          form={GuitarForm}
          mode="revision"
        />,
        '/guitars/7/revisions/11/edit',
        '/guitars/:id/revisions/:revisionId/edit',
      );
      const type = await screen.findByRole('combobox', { name: 'Guitar type' });
      expect(type).toHaveValue(String(sourceType));
      for (const material of [
        'Rosewood (#4)',
        'Quarter-sawn (#5)',
        'Bone (#6)',
      ])
        expect(screen.getByText(material)).toBeVisible();
      await user.selectOptions(type, String(targetType));
      if (targetType === GuitarType.SolidBodyElectric) {
        expect(
          screen.queryByRole('combobox', { name: 'Top material' }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByRole('combobox', { name: 'Bracing' }),
        ).not.toBeInTheDocument();
        expect(
          screen.getByRole('combobox', { name: 'Body material' }),
        ).toBeVisible();
      } else {
        expect(
          screen.getByRole('combobox', { name: 'Top material' }),
        ).toBeVisible();
        expect(
          screen.getByRole('combobox', { name: 'Body construction' }),
        ).toHaveValue('');
      }
      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Vibrato' }),
        'true',
      );
      await user.click(screen.getByRole('button', { name: 'Save draft' }));
      await screen.findByText('Draft saved at', { exact: false });
      const writes = fetch.mock.calls.filter(
        ([, options]) => options?.method === 'PATCH',
      );
      expect(writes).toHaveLength(1);
      expect(requestUrl(writes[0]?.[0])).toContain('/api/guitars/revisions/11');
      const content = requestBody(writes[0]?.[1]);
      expect(content).toMatchObject({
        guitarType: targetType,
        rowVersion: 42,
        hasVibrato: true,
        bridgeMaterialId: 4,
        bridgeMaterialConstructionGradeId: 5,
        saddleMaterialId: 6,
        numberOfStrings: 6,
        nutWidthMm: 43.5,
        fingerboardRadiusType: FingerboardRadiusType.Constant,
        fingerboardRadiusMm: 305,
      });
      expect(content).not.toHaveProperty('bridgePinMaterialId');
      if (targetType === GuitarType.SolidBodyElectric) {
        expect(content).not.toHaveProperty('topMaterialId');
        expect(content).not.toHaveProperty('guitarBracingTypeId');
        expect(content).not.toHaveProperty('bodyConstruction');
      } else {
        expect(content).toMatchObject({
          topMaterialId: null,
          guitarBracingTypeId: null,
          bodyConstruction: null,
        });
      }
    },
  );

  it('keeps committed specifications and installations fixed while correcting text', async () => {
    setCurrentUser(sessionUser(['Moderator']));
    queryClient.setQueryData(['guitar-specifications'], specificationOptions);
    queryClient.setQueryData(
      ['countries', 'lookup'],
      [{ id: 'US', name: 'United States' }],
    );
    const user = userEvent.setup();
    const snapshot: GuitarRevision = {
      ...revision,
      status: 'Committed',
      version: 2,
      guitarType: GuitarType.SolidBodyElectric,
      bodyMaterial: { id: 4, name: 'Mahogany' },
      country: { id: 'US', name: 'United States' },
      numberOfStrings: 6,
      nutWidthMm: 43.5,
      fingerboardRadiusType: FingerboardRadiusType.Constant,
      fingerboardRadiusMm: 305,
      lockingTuners: true,
      supportsCoilSplitting: true,
      pickups: [
        {
          ordinal: 0,
          pickup: null,
          pickupText: 'Custom bridge pickup',
          position: PickupPosition.Bridge,
        },
      ],
    };
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    renderRoute(
      <GuitarForm
        mode="revision"
        id={11}
        initial={snapshot}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    expect(
      screen.getByRole('combobox', { name: 'Guitar type' }),
    ).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Guitar type' })).toHaveValue(
      String(GuitarType.SolidBodyElectric),
    );
    for (const label of [
      'Body material',
      'Made in',
      'Fingerboard radius type',
      'Coil splitting',
    ])
      expect(screen.getByLabelText(label)).toBeDisabled();
    expect(
      screen.getByRole('spinbutton', { name: 'Nut width (mm)' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('spinbutton', { name: 'Number of strings' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add pickup' })).toBeDisabled();
    expect(
      screen.getByRole('textbox', { name: 'Pickup text 1' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('radio', { name: 'Pickup relation 1' }),
    ).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Pickup text 1' })).toBeDisabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' corrected',
    );
    await user.click(
      screen.getByRole('button', { name: 'Edit guitar revision' }),
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      guitarType: GuitarType.SolidBodyElectric,
      rowVersion: 42,
      description: 'Original paragraph corrected',
      bodyMaterialId: 4,
      countryId: 'US',
      numberOfStrings: 6,
      nutWidthMm: 43.5,
      fingerboardRadiusType: FingerboardRadiusType.Constant,
      fingerboardRadiusMm: 305,
      lockingTuners: true,
      supportsCoilSplitting: true,
      pickups: [
        {
          pickupId: null,
          pickupText: 'Custom bridge pickup',
          position: PickupPosition.Bridge,
        },
      ],
    });
  });

  it('submits repeated linked pickups and text installations in their edited order', async () => {
    const pickup = {
      id: 8,
      name: 'Classic pickup',
      brand: null,
      sensingTechnologies: [1],
      magneticCoilConstruction: 1,
      powerRequirement: 1,
    };
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_input, options) =>
        Promise.resolve(
          options?.method === 'POST' ? json(revision) : page([pickup]),
        ),
      );
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={guitar}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    for (const position of [PickupPosition.Neck, PickupPosition.Bridge]) {
      await user.click(screen.getByRole('button', { name: 'Add pickup' }));
      const row = position === PickupPosition.Neck ? 1 : 2;
      const product = screen.getByRole('combobox', {
        name: `Pickup relation ${row}`,
      });
      await user.type(product, 'Classic');
      await user.keyboard('{Enter}');
      await user.click(
        await screen.findByRole('option', {
          name: 'Classic pickup (Magnetic) (#8)',
        }),
      );
      expect(
        screen.getAllByText('Classic pickup (Magnetic) (#8)'),
      ).toHaveLength(row);
      await user.selectOptions(
        screen.getByRole('combobox', { name: `Pickup position ${row}` }),
        String(position),
      );
    }
    await user.click(screen.getByRole('button', { name: 'Add pickup' }));
    await user.click(screen.getByRole('radio', { name: 'Pickup text 3' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Pickup text 3' }),
      '  Custom contact pickup  ',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Pickup position 3' }),
      String(PickupPosition.Contact),
    );
    await user.click(screen.getByRole('button', { name: 'Move pickup 3 up' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Document the installed pickups',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() =>
      expect(
        fetch.mock.calls.some(([, options]) => options?.method === 'POST'),
      ).toBe(true),
    );
    const write = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestBody(write?.[1])).toMatchObject({
      pickups: [
        { pickupId: 8, pickupText: null, position: PickupPosition.Neck },
        {
          pickupId: null,
          pickupText: 'Custom contact pickup',
          position: PickupPosition.Contact,
        },
        { pickupId: 8, pickupText: null, position: PickupPosition.Bridge },
      ],
    });
  });

  it('switches loaded pickup modes, clears the alternative and preserves positions on submission', async () => {
    const pickup: PickupExcerpt = {
      id: 8,
      name: 'Classic pickup',
      brand: null,
      sensingTechnologies: [1],
      magneticCoilConstruction: 1,
      powerRequirement: 1,
    };
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_input, options) =>
        Promise.resolve(
          options?.method === 'POST' ? json(revision) : page([pickup]),
        ),
      );
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          pickups: [
            {
              ordinal: 0,
              pickup,
              pickupText: null,
              position: PickupPosition.Neck,
            },
            {
              ordinal: 1,
              pickup: null,
              pickupText: 'Factory bridge pickup',
              position: PickupPosition.Bridge,
            },
          ],
        }}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    expect(
      screen.getByRole('radio', { name: 'Pickup relation 1' }),
    ).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pickup text 2' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Pickup text 2' })).toHaveValue(
      'Factory bridge pickup',
    );
    expect(
      screen.queryByRole('textbox', { name: 'Pickup text 1' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: 'Pickup relation 2' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Pickup text 1' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Pickup text 1' }),
      'Custom neck sensor',
    );
    await user.click(screen.getByRole('radio', { name: 'Pickup relation 2' }));
    await user.type(
      screen.getByRole('combobox', { name: 'Pickup relation 2' }),
      'Classic',
    );
    await user.keyboard('{Enter}');
    await user.click(
      await screen.findByRole('option', {
        name: 'Classic pickup (Magnetic) (#8)',
      }),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Describe the two installations',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() =>
      expect(
        fetch.mock.calls.some(([, options]) => options?.method === 'POST'),
      ).toBe(true),
    );
    const write = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestBody(write?.[1])).toMatchObject({
      pickups: [
        {
          pickupId: null,
          pickupText: 'Custom neck sensor',
          position: PickupPosition.Neck,
        },
        { pickupId: 8, pickupText: null, position: PickupPosition.Bridge },
      ],
    });
  });

  it('keeps an empty text-mode installation with its position when reordering and removing other rows', async () => {
    const user = userEvent.setup();
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          pickups: [
            {
              ordinal: 0,
              pickup: null,
              pickupText: 'Neck sensor',
              position: PickupPosition.Neck,
            },
            {
              ordinal: 1,
              pickup: null,
              pickupText: 'Bridge sensor',
              position: PickupPosition.Bridge,
            },
          ],
        }}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Add pickup' }));
    await user.click(screen.getByRole('radio', { name: 'Pickup text 3' }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Pickup position 3' }),
      String(PickupPosition.Contact),
    );
    await user.click(screen.getByRole('button', { name: 'Move pickup 3 up' }));
    expect(screen.getByRole('radio', { name: 'Pickup text 2' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Pickup text 2' })).toHaveValue(
      '',
    );
    expect(screen.getByRole('textbox', { name: 'Pickup text 3' })).toHaveValue(
      'Bridge sensor',
    );
    await user.click(screen.getByRole('button', { name: 'Remove pickup 1' }));
    expect(screen.getByRole('radio', { name: 'Pickup text 1' })).toBeChecked();
    expect(
      screen.getByRole('combobox', { name: 'Pickup position 1' }),
    ).toHaveValue(String(PickupPosition.Contact));
    await user.type(
      screen.getByRole('textbox', { name: 'Pickup text 1' }),
      'Contact sensor',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Reorder and remove installations',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      pickups: [
        {
          pickupId: null,
          pickupText: 'Contact sensor',
          position: PickupPosition.Contact,
        },
        {
          pickupId: null,
          pickupText: 'Bridge sensor',
          position: PickupPosition.Bridge,
        },
      ],
    });
  });

  it('validates the active pickup mode and clears its error when a product is selected', async () => {
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={guitar}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Add pickup' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Add installation',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    expect(
      await screen.findByText('Please select a pickup or enter pickup text'),
    ).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Pickup relation 1' }),
    ).toHaveAccessibleDescription(
      /Please select a pickup or enter pickup text$/,
    );
    expect(fetch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('radio', { name: 'Pickup text 1' }));
    expect(
      screen.getByRole('textbox', { name: 'Pickup text 1' }),
    ).toHaveAccessibleDescription(
      'Please select a pickup or enter pickup text',
    );
    await user.click(screen.getByRole('radio', { name: 'Pickup relation 1' }));
    vi.mocked(globalThis.fetch).mockResolvedValue(
      page([
        {
          id: 8,
          name: 'Classic pickup',
          brand: null,
          sensingTechnologies: [1],
          magneticCoilConstruction: 1,
          powerRequirement: 1,
        },
      ]),
    );
    await user.type(
      screen.getByRole('combobox', { name: 'Pickup relation 1' }),
      'Classic',
    );
    await user.keyboard('{Enter}');
    await user.click(
      await screen.findByRole('option', {
        name: 'Classic pickup (Magnetic) (#8)',
      }),
    );
    expect(screen.getByText('Classic pickup (Magnetic) (#8)')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Pickup relation 1' }),
      ).toHaveAccessibleDescription(''),
    );
  });

  it.each([
    { radiusType: FingerboardRadiusType.Constant, startingRadius: null },
    { radiusType: FingerboardRadiusType.Compound, startingRadius: null },
    { radiusType: FingerboardRadiusType.Compound, startingRadius: 254.125 },
  ])(
    'submits known radius classifications with optional measurements ($radiusType, $startingRadius)',
    async ({ radiusType, startingRadius }) => {
      const user = userEvent.setup();
      const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(
        json({
          ...revision,
          fingerboardRadiusType: radiusType,
          fingerboardRadiusMm: startingRadius,
          fingerboardEndRadiusMm: null,
        }),
      );
      renderRoute(
        <GuitarForm
          mode="edit"
          id={7}
          initial={guitar}
          reload={vi.fn()}
          reloading={false}
        />,
      );
      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Fingerboard radius type' }),
        String(radiusType),
      );
      await user.type(
        screen.getByRole('textbox', { name: 'Edit summary' }),
        'Document known fingerboard geometry',
      );
      if (startingRadius !== null)
        await user.type(
          screen.getByRole('spinbutton', { name: 'Fingerboard radius (mm)' }),
          String(startingRadius),
        );
      await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
      await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
      expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
        fingerboardRadiusType: radiusType,
        fingerboardRadiusMm: startingRadius,
        fingerboardEndRadiusMm: null,
      });
    },
  );

  it('edits acoustic magnetic coil controls independently of pickup power and the onboard preamp', async () => {
    const user = userEvent.setup();
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          pickups: [
            {
              ordinal: 0,
              pickup: {
                id: 8,
                name: 'Soundhole humbucker',
                brand: null,
                sensingTechnologies: [1],
                magneticCoilConstruction: 2,
                powerRequirement: 1,
              },
              pickupText: null,
              position: PickupPosition.Soundhole,
            },
          ],
        }}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Coil splitting' }),
      'true',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Coil tapping' }),
      'true',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Document the acoustic pickup wiring',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      guitarType: GuitarType.Acoustic,
      supportsCoilSplitting: true,
      supportsCoilTapping: true,
      hasOnboardPreamp: null,
      pickups: [
        { pickupId: 8, pickupText: null, position: PickupPosition.Soundhole },
      ],
    });
  });
});
