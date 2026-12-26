import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { json, requestUrl, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { MaterialDetails } from './material-details';

it.each([
  ['materials', false],
  ['materials', true],
  ['material-construction-grades', false],
  ['material-construction-grades', true],
] as const)(
  'reads %s reference details with administrator access %s',
  async (resource, admin) => {
    setCurrentUser(sessionUser(admin ? ['Admin'] : []));
    const lookup = {
      id: 42,
      name: 'Current definition',
      description: 'Current content\n\nSecond paragraph',
    };
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(lookup));
    const label =
      resource === 'materials' ? 'Materials' : 'Construction / Grade';
    const user = userEvent.setup();
    const { router } = renderRoute(
      <MaterialDetails resource={resource} />,
      `/${resource}/42`,
      `/${resource}/:id`,
      [{ path: `/admin/${resource}`, element: <h1>Definition manager</h1> }],
    );
    expect(
      await screen.findByRole('heading', { name: lookup.name }),
    ).toBeVisible();
    expect(screen.getByText('Current content')).toBeVisible();
    expect(screen.getByText('Second paragraph')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'History' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Delete/ })).toBeNull();
    expect(
      fetch.mock.calls.map(([input]) => new URL(requestUrl(input)).pathname),
    ).toEqual([`/api/${resource}/42`]);
    if (admin) {
      await user.click(screen.getByRole('link', { name: label }));
      expect(
        await screen.findByRole('heading', { name: 'Definition manager' }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe(`/admin/${resource}`);
    } else {
      expect(screen.queryByRole('link', { name: label })).toBeNull();
    }
  },
);

it('reports a missing material without exposing a directory or revision link', async () => {
  vi.mocked(fetch).mockResolvedValue(json('Not found', 404));
  renderRoute(
    <MaterialDetails resource="materials" />,
    '/materials/42',
    '/materials/:id',
  );
  expect(
    await screen.findByRole('heading', { name: 'Material Not Found' }),
  ).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});
