import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  json,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import type { AdminUser } from '../types/roles';

import { RoleDialog } from './role-dialog';

const target: AdminUser = {
  id: 2,
  username: 'Target',
  concurrencyStamp: 'opened-stamp',
  roles: ['Moderator'],
};

function DismissibleDialog() {
  const [open, setOpen] = useState(true);
  return open ? (
    <RoleDialog member={target} close={() => setOpen(false)} />
  ) : (
    <p>Dialog closed</p>
  );
}

describe('role editing', () => {
  it('keeps the current administrator role selected and prevents self-demotion', () => {
    setCurrentUser(sessionUser(['Admin']));
    renderRoute(
      <RoleDialog
        member={{
          id: 1,
          username: 'Author',
          concurrencyStamp: 'self-stamp',
          roles: ['Admin'],
        }}
        close={vi.fn()}
      />,
    );
    const admin = screen.getByRole('checkbox', { name: 'Admin' });
    expect(admin).toBeChecked();
    expect(admin).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Moderator' })).toBeEnabled();
  });

  it.each([
    { ...target, roles: ['Owner'] },
    { ...target, username: null },
  ])('does not silently submit unsupported user data: $username', (member) => {
    setCurrentUser(sessionUser(['Admin']));
    renderRoute(<RoleDialog member={member} close={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
    if (member.roles.includes('Owner'))
      expect(
        screen.getByText(
          'Error: This user has unsupported roles. Reload before editing.',
        ),
      ).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('closes without submitting when the user cancels', async () => {
    setCurrentUser(sessionUser(['Admin']));
    const user = userEvent.setup();
    renderRoute(<DismissibleDialog />);
    expect(
      screen.getByRole('heading', { name: 'Edit roles for Target' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('Dialog closed')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['clear roles', false, 'Empty', []],
    ['select Admin', true, 'Admin', ['Admin']],
  ] as const)(
    'uses the server role contract to %s and blocks repeat submissions',
    async (_, admin, parameter, result) => {
      setCurrentUser(sessionUser(['Admin']));
      const user = userEvent.setup();
      const pending = deferred<Response>();
      vi.mocked(fetch).mockReturnValue(pending.promise);
      renderRoute(<DismissibleDialog />);
      await user.click(screen.getByRole('checkbox', { name: 'Moderator' }));
      if (admin)
        await user.click(screen.getByRole('checkbox', { name: 'Admin' }));
      const submit = screen.getByRole('button', { name: 'Submit' });
      await user.click(submit);
      expect(submit).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
      await user.click(submit);
      expect(fetch).toHaveBeenCalledTimes(1);
      const request = vi.mocked(fetch).mock.calls[0];
      const url = new URL(requestUrl(request?.[0]));
      expect(url.pathname).toBe('/api/admin/edit-roles/Target');
      expect(url.searchParams.get('roles')).toBe(parameter);
      expect(request?.[1]?.method).toBe('POST');
      expect(requestBody(request?.[1])).toEqual({
        userId: target.id,
        concurrencyStamp: target.concurrencyStamp,
      });
      pending.resolve(json(result));
      expect(await screen.findByText('Dialog closed')).toBeVisible();
    },
  );

  it('keeps a failed edit open with its selections and permits retry', async () => {
    setCurrentUser(sessionUser(['Admin']));
    vi.mocked(fetch)
      .mockResolvedValueOnce(json('Failed to add to roles', 400))
      .mockResolvedValueOnce(json(['Admin', 'Moderator']));
    const user = userEvent.setup();
    renderRoute(<DismissibleDialog />);
    await user.click(screen.getByRole('checkbox', { name: 'Admin' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(
      await screen.findByText('Error: Failed to add to roles'),
    ).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Admin' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Moderator' })).toBeChecked();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Dialog closed')).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
