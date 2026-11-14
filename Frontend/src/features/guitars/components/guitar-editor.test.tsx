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
import formPreview from './guitar-form-view.stories';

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
    await user.type(description, 'A meaningful description');
    await user.click(screen.getByRole('heading', { name: 'Create guitar' }));
    expect(description).not.toHaveFocus();
    await user.keyboard('Not field input');
    expect(description).toHaveValue('A meaningful description');
    expect(screen.getByText('24/2000')).toBeVisible();
    const comment = screen.getByRole('textbox', {
      name: 'Comment (briefly describe why this change is needed)',
    });
    await user.clear(comment);
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(await screen.findByText('Please enter a comment')).toBeVisible();
    expect(comment).toHaveAccessibleDescription('Please enter a comment');
    expect(fetch).not.toHaveBeenCalled();
    await user.type(comment, 'Initial revision!');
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
      name: 'New guitar',
      description: 'A meaningful description',
      comment: 'Initial revision!',
      luthierId: null,
      countryId: null,
    });
    pending.resolve(json({ ...revision, guitarId: null, name: 'New guitar' }));
    expect(
      await screen.findByText('Pending revision destination'),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/guitars/new/revisions/11');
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
    expect(
      screen.getByRole('button', { name: 'Search Luthier' }),
    ).toHaveFocus();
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

  it('retains existing unexposed country and luthier values in an edit submission', async () => {
    setCurrentUser(sessionUser());
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(revision));
    const user = userEvent.setup();
    renderRoute(
      <GuitarForm
        mode="edit"
        id={7}
        initial={{
          ...guitar,
          country: { id: 'US', name: 'United States' },
          luthier: { id: 3, name: 'Existing maker' },
        }}
        reload={vi.fn()}
        reloading={false}
      />,
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' corrected',
    );
    await user.type(
      screen.getByRole('textbox', { name: /Comment/ }),
      'Correct the description',
    );
    await user.click(screen.getByRole('button', { name: 'Edit guitar' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    const [url, options] = fetch.mock.calls[0]!;
    expect(requestUrl(url)).toContain('/api/guitars/7/create-revision');
    expect(options?.method).toBe('POST');
    expect(requestBody(options)).toEqual({
      name: guitar.name,
      description: `${guitar.description} corrected`,
      comment: 'Correct the description',
      countryId: 'US',
      luthierId: 3,
    });
  });

  it('shows associated lookup validation without searching or submitting the form', async () => {
    setCurrentUser(sessionUser());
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
    const lookup = screen.getByRole('textbox', { name: 'Luthier' });
    await user.type(lookup, 'x'.repeat(101));
    await user.click(screen.getByRole('button', { name: 'Search Luthier' }));
    const error = await screen.findByRole('alert');
    expect(error).toBeVisible();
    expect(error).not.toBeEmptyDOMElement();
    expect(lookup).toHaveAttribute('aria-invalid', 'true');
    expect(lookup).toHaveAttribute('aria-describedby', error.id);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('uses the real form validation in Storybook but only reports local values', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute(
      formPreview.render({
        mode: 'create',
        state: 'ready',
        lookupState: 'interactive',
        longContent: false,
      }),
      '/preview',
    );
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(await screen.findByText('Please enter a name')).toBeVisible();
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'Local sample',
    );
    await user.click(screen.getByRole('button', { name: 'Create guitar' }));
    expect(
      await screen.findByRole('region', {
        name: 'Validated local form values (not an API payload)',
      }),
    ).toHaveTextContent('"name": "Local sample"');
    expect(fetch).not.toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/preview');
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
