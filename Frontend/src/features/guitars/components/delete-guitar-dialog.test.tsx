import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { DeleteEntityDialog } from '@/components/entities/delete-entity-dialog';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  guitar,
  json,
  page,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { useDeleteGuitar } from '../api/delete-guitar';
import { guitarDefinition } from './guitar-definition';

describe('delete guitar confirmation', () => {
  it('restores focus to the opener after button dismissal', async () => {
    const onClose = vi.fn();
    function Confirmation() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open deletion confirmation
          </button>
          {open && (
            <DeleteEntityDialog
              entity={guitarDefinition}
              record={guitar}
              useDelete={useDeleteGuitar}
              close={() => {
                onClose();
                setOpen(false);
              }}
              onDeleted={vi.fn()}
            />
          )}
        </>
      );
    }
    const user = userEvent.setup();
    renderRoute(<Confirmation />);
    const opener = screen.getByRole('button', {
      name: 'Open deletion confirmation',
    });
    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(onClose).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('blocks repeated mutation and button dismissal while pending, then refreshes actual lists on success', async () => {
    setCurrentUser(sessionUser(['Admin']));
    const pending = deferred<Response>();
    let deleted = false;
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((input, options) => {
        const url = new URL(requestUrl(input));
        if (url.pathname === '/api/guitars/7' && options?.method === 'DELETE')
          return pending.promise;
        if (
          url.pathname.replace(/\/$/, '') === '/api/guitars' &&
          (options?.method ?? 'GET') === 'GET'
        )
          return Promise.resolve(page(deleted ? [] : [guitar]));
        throw new Error(
          `Unexpected request: ${options?.method ?? 'GET'} ${url.pathname}`,
        );
      });
    const user = userEvent.setup();
    renderRoute(
      <DeleteEntityAction
        entity={guitarDefinition}
        record={guitar}
        useDelete={useDeleteGuitar}
      />,
      '/guitars/7',
      '/guitars/:id',
      [
        {
          path: '/guitars',
          element: <EntityDirectoryPage entity={guitarDefinition} />,
        },
      ],
    );
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete guitar' }));
    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Delete guitar' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Delete guitar' }));
    const deletions = fetch.mock.calls.filter(
      ([, options]) => options?.method === 'DELETE',
    );
    expect(deletions).toHaveLength(1);
    expect(requestUrl(deletions[0]?.[0])).toContain('/api/guitars/7');
    expect(screen.getByRole('dialog')).toBeVisible();
    deleted = true;
    pending.resolve(new Response(null, { status: 204 }));
    expect(await screen.findByText('No guitars found.')).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole('link', { name: 'Test guitar' }),
    ).not.toBeInTheDocument();
  });

  it('keeps actionable server failure in the open confirmation', async () => {
    setCurrentUser(sessionUser(['Admin']));
    vi.mocked(fetch).mockResolvedValue(
      json('Other entities reference this guitar', 409),
    );
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(
      <DeleteEntityDialog
        entity={guitarDefinition}
        record={guitar}
        useDelete={useDeleteGuitar}
        close={close}
        onDeleted={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Delete guitar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Other entities reference this guitar',
    );
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Delete guitar' })).toBeEnabled();
  });
});
