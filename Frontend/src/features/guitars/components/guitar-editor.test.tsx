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
  requestBody,
  requestUrl,
  revision,
  sessionUser,
  specificationOptions,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import { EntityEditor } from '@/components/entities/entity-editor';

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
          element: <p>Pending revision destination</p>,
        },
      ],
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
      name: 'Comment (briefly describe why this change is needed)',
    });
    await user.clear(comment);
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(await screen.findByText('Please enter a comment')).toBeVisible();
    expect(comment).toHaveAccessibleDescription('Please enter a comment');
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
    expect(requestUrl(url)).toContain('/api/guitars/create');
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
      await screen.findByText('Pending revision destination'),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/guitars/new/revisions/11');
  });

  it('uses the loaded row version despite query refresh and blocks 409 resubmission until explicit reload', async () => {
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((input, options) => {
        if (options?.method === 'PATCH')
          return Promise.resolve(json('Revision changed on the server', 409));
        expect(requestUrl(input)).toContain('/api/guitars/revisions/11');
        return Promise.resolve(json(revision));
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
    await user.click(
      screen.getByRole('button', { name: 'Edit guitar revision' }),
    );
    expect(
      await screen.findByText(/This revision changed since you loaded it/),
    ).toBeVisible();
    const mutations = fetch.mock.calls.filter(
      ([, options]) => options?.method === 'PATCH',
    );
    expect(mutations).toHaveLength(1);
    expect(requestBody(mutations[0]?.[1])).toMatchObject({ rowVersion: 42 });
    expect(
      screen.getByRole('button', { name: 'Edit guitar revision' }),
    ).toBeDisabled();
    fetch.mockResolvedValue(
      json({
        ...revision,
        rowVersion: 100,
        description: 'Current server snapshot',
      }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Reload current revision' }),
    );
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
        'Current server snapshot',
      ),
    );
    expect(
      screen.queryByText(/This revision changed since you loaded it/),
    ).not.toBeInTheDocument();
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' next edit',
    );
    fetch.mockResolvedValue(json('Still pending', 400));
    await user.click(
      screen.getByRole('button', { name: 'Edit guitar revision' }),
    );
    await screen.findByText(/Still pending/);
    const latest = fetch.mock.calls
      .filter(([, options]) => options?.method === 'PATCH')
      .at(-1);
    expect(requestBody(latest?.[1])).toMatchObject({ rowVersion: 100 });
  });

  it('searches Luthiers only on Enter and explicitly selects instead of submitting the search text', async () => {
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_input, options) =>
        Promise.resolve(
          options?.method === 'POST'
            ? json(revision)
            : json([{ id: 3, name: 'Chosen maker', country: null }]),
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
    const lookup = screen.getByRole('combobox', { name: 'Luthier' });
    await user.click(lookup);
    expect(await screen.findByText('Press Enter to search')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    await user.type(lookup, 'Chosen');
    expect(screen.getByRole('button', { name: 'Edit guitar' })).toBeDisabled();
    expect(fetch).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    await user.click(
      await screen.findByRole('option', { name: 'Chosen maker (#3)' }),
    );
    expect(screen.getByText('Chosen maker (#3)')).toBeVisible();
    expect(lookup).toHaveFocus();
    await user.type(
      screen.getByRole('textbox', { name: /Comment/ }),
      'Assign the correct maker',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() =>
      expect(
        fetch.mock.calls.some(([, options]) => options?.method === 'POST'),
      ).toBe(true),
    );
    const mutation = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestBody(mutation?.[1])).toMatchObject({ luthierId: 3 });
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
        await user.type(
          screen.getByRole('textbox', { name: 'Name' }),
          'New guitar',
        );
      }
      const lookup = screen.getByRole('combobox', { name: label });
      await user.type(lookup, 'Chosen');
      expect(fetch).not.toHaveBeenCalled();
      await user.keyboard('{Enter}');
      await user.click(
        await screen.findByRole('option', { name: `${selectedName} (#3)` }),
      );
      expect(screen.getByText(`${selectedName} (#3)`)).toBeVisible();
      expect(lookup).toHaveFocus();
      if (mode === 'edit') {
        await user.type(
          screen.getByRole('textbox', { name: /Comment/ }),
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
                : 'Edit guitar revision',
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
    expect(screen.getByText('Search brand by name or #ID...')).toBeVisible();
    expect(submit).toBeEnabled();
    await user.type(
      screen.getByRole('textbox', { name: /Comment/ }),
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
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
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
      screen.getByRole('textbox', { name: /Comment/ }),
      'Clear the unverified manufacturing country',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    const [url, options] = fetch.mock.calls[0]!;
    expect(requestUrl(url)).toContain('/api/guitars/7/create-revision');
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
        screen.queryByRole('button', { name: 'Edit guitar revision' }),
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
});
