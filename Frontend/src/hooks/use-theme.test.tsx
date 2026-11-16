import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { AppNavigation } from '@/components/layout/app-navigation';
import { renderRoute } from '@/testing/render';
import { bootTheme } from '@/testing/theme';

it.each([
  ['light', true, 'light'],
  ['dark', false, 'dark'],
  [null, true, 'dark'],
  [null, false, 'light'],
])(
  'resolves saved %s with dark system %s before React renders',
  (saved, dark, expected) => {
    if (saved) localStorage.setItem('guitardb-theme', saved);
    const { store } = bootTheme(dark);
    expect(store.getSnapshot().theme).toBe(expected);
    expect(document.documentElement).toHaveAttribute(
      'data-color-mode',
      expected,
    );
    expect(document.documentElement.style.colorScheme).toBe(expected);
    expect(document.documentElement).toHaveAttribute(
      'data-dark-theme',
      'dark_dimmed',
    );
  },
);

it('follows OS changes only until an explicit preference, and synchronizes only theme storage', () => {
  const { store, changeSystem, storageEvent } = bootTheme();
  changeSystem(true);
  expect(store.getSnapshot().theme).toBe('dark');
  store.toggle();
  expect(localStorage.getItem('guitardb-theme')).toBe('light');
  changeSystem(false);
  changeSystem(true);
  expect(store.getSnapshot().theme).toBe('light');
  storageEvent('dark', 'user');
  expect(store.getSnapshot().theme).toBe('light');
  storageEvent('dark');
  expect(store.getSnapshot().theme).toBe('dark');
  storageEvent(null);
  changeSystem(false);
  expect(store.getSnapshot().theme).toBe('light');
});

it('diagnoses malformed and unavailable storage while retaining a usable in-memory choice', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  localStorage.setItem('guitardb-theme', 'not-a-theme');
  const malformed = bootTheme(true);
  expect(malformed.store.getSnapshot().theme).toBe('dark');
  expect(malformed.store.getSnapshot().notice).toContain('invalid');
  expect(warn).toHaveBeenCalled();
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Blocked');
  });
  const blocked = bootTheme(false);
  expect(blocked.store.getSnapshot().notice).toContain('unavailable');
  blocked.store.toggle();
  blocked.changeSystem(false);
  expect(blocked.store.getSnapshot().theme).toBe('dark');
  expect(blocked.store.getSnapshot().notice).toContain('could not be saved');
});

it('toggles from the sidebar without remounting content, losing focus or altering session storage', async () => {
  const user = userEvent.setup();
  localStorage.setItem('unrelated', 'preserved');
  const { router } = renderRoute(
    <>
      <AppNavigation username={null} isAdmin={false} onSignOut={vi.fn()} />
      <input aria-label="Unsaved draft" defaultValue="Keep my input" />
    </>,
    '/guitars',
  );
  const input = screen.getByRole('textbox', { name: 'Unsaved draft' });
  await user.click(screen.getByRole('button', { name: 'Open navigation' }));
  const toggle = screen.getByRole('button', { name: 'Switch to Soft dark' });
  toggle.focus();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Switch to Light default' })).toBe(
    toggle,
  );
  expect(toggle).toHaveFocus();
  expect(document.documentElement).toHaveAttribute('data-color-mode', 'dark');
  expect(localStorage.getItem('guitardb-theme')).toBe('dark');
  expect(localStorage.getItem('unrelated')).toBe('preserved');
  expect(screen.getByRole('textbox', { name: 'Unsaved draft' })).toBe(input);
  expect(input).toHaveValue('Keep my input');
  await act(() => router.navigate('/users'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(document.documentElement).toHaveAttribute('data-color-mode', 'dark');
});
