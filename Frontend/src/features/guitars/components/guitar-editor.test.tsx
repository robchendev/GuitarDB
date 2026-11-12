import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  guitar,
  json,
  requestBody,
  requestUrl,
  revision,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { GuitarEditor } from './guitar-editor';
import { GuitarForm } from './guitar-form';

describe('guitar submission', () => {
  it('validates input locally and submits the actual initial revision payload once while pending', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const pending = deferred<Response>();
    const fetch = vi.mocked(globalThis.fetch).mockReturnValue(pending.promise);
    const { router } = renderRoute(
      <GuitarEditor mode="create" />,
      '/guitars/create',
      '/guitars/create',
      [
        {
          path: '/guitars/new/revisions/11',
          element: <p>Pending revision destination</p>,
        },
      ],
    );
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(await screen.findByText('Please enter a name')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'New guitar',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      'A meaningful description',
    );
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
      name: 'New guitar',
      description: 'A meaningful description',
      comment: 'Initial revision',
      luthierId: null,
      countryId: null,
    });
    pending.resolve(json({ ...revision, guitarId: null, name: 'New guitar' }));
    expect(
      await screen.findByText('Pending revision destination'),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/guitars/new/revisions/11');
  });

  it('editing a catalog guitar is a pending revision request and invalidates actual guitar/history caches', async () => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['guitars', 'detail', 7], guitar);
    queryClient.setQueryData(['revisions', 'user', 1], []);
    queryClient.setQueryData(['users', 'list'], []);
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={guitar}
        reload={vi.fn()}
        reloading={false}
      />,
      '/editor',
      '/editor',
      [
        {
          path: '/guitars/7/revisions/11',
          element: <p>Update revision destination</p>,
        },
      ],
    );
    expect(screen.getByRole('button', { name: 'Edit guitar' })).toBeDisabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' updated',
    );
    await user.type(
      screen.getByRole('textbox', { name: /Comment/ }),
      'Explain the change',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    expect(
      await screen.findByText('Update revision destination'),
    ).toBeVisible();
    expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain(
      '/api/guitars/7/create-revision',
    );
    expect(fetch.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(requestBody(fetch.mock.calls[0]?.[1])).not.toHaveProperty(
      'rowVersion',
    );
    expect(
      queryClient.getQueryState(['guitars', 'detail', 7])?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(['revisions', 'user', 1])?.isInvalidated,
    ).toBe(true);
    expect(queryClient.getQueryState(['users', 'list'])?.isInvalidated).toBe(
      false,
    );
  });

  it('uses the loaded row version despite query refresh and blocks 409 resubmission until explicit reload', async () => {
    setCurrentUser(sessionUser());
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
      <GuitarEditor mode="revision" />,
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

  it('looks up and explicitly assigns a luthier instead of submitting the search text', async () => {
    setCurrentUser(sessionUser());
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
    await user.type(screen.getByRole('textbox', { name: 'Luthier' }), 'Chosen');
    expect(screen.getByRole('button', { name: 'Edit guitar' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Search Luthier' }));
    await user.click(
      await screen.findByRole('button', { name: 'Assign Chosen maker' }),
    );
    expect(screen.getByText('Selected luthier: Chosen maker')).toBeVisible();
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
      setCurrentUser(sessionUser());
      vi.mocked(fetch).mockResolvedValue(json(snapshot));
      renderRoute(
        <GuitarEditor mode="revision" />,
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
      <GuitarEditor mode="edit" />,
      '/guitars/invalid/edit',
      '/guitars/:id/edit',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Invalid guitar or revision ID',
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
