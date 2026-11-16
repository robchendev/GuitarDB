import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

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

import { DeleteGuitarDialog } from './delete-guitar-dialog';
import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { guitarDefinition } from './guitar-definition';

describe('delete guitar confirmation', () => {
  it('restores focus to the opener after button dismissal', async () => {
    function Confirmation() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open deletion confirmation
          </button>
          {open && (
            <DeleteGuitarDialog guitar={guitar} close={() => setOpen(false)} />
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
    expect(fetch).not.toHaveBeenCalled();
  });

  it('closing the confirmation never deletes', async () => {
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(<DeleteGuitarDialog guitar={guitar} close={close} />);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(close).toHaveBeenCalledOnce();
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
      <EntityDirectoryPage
        entity={guitarDefinition}
        management={{
          dialog: (record, close) => (
            <DeleteGuitarDialog guitar={record} close={close} />
          ),
        }}
      />,
      '/admin/guitars',
      '/admin/guitars',
    );
    expect(
      await screen.findByRole('link', { name: 'Test guitar' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Delete Test guitar' }),
    );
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
    expect(
      await screen.findByText('No guitars found for your search!'),
    ).toBeVisible();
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
    renderRoute(<DeleteGuitarDialog guitar={guitar} close={close} />);
    await user.click(screen.getByRole('button', { name: 'Delete guitar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Other entities reference this guitar',
    );
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Delete guitar' })).toBeEnabled();
  });
});
