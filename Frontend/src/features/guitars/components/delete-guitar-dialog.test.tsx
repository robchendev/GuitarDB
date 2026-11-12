import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  guitar,
  json,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { DeleteGuitarDialog } from './delete-guitar-dialog';

describe('delete guitar confirmation', () => {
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
    queryClient.setQueryData(['guitars', 'list'], [guitar]);
    queryClient.setQueryData(['revisions', 'user', 1], []);
    const pending = deferred<Response>();
    const fetch = vi.mocked(globalThis.fetch).mockReturnValue(pending.promise);
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(<DeleteGuitarDialog guitar={guitar} close={close} />);
    await user.click(screen.getByRole('button', { name: 'Delete guitar' }));
    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Delete guitar' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Delete guitar' }));
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]?.[1]?.method).toBe('DELETE');
    expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain('/api/guitars/7');
    expect(close).not.toHaveBeenCalled();
    pending.resolve(new Response(null, { status: 204 }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(queryClient.getQueryState(['guitars', 'list'])?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(['revisions', 'user', 1])?.isInvalidated,
    ).toBe(true);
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
