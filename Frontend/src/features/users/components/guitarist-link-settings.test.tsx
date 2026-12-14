import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { json, requestBody, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { GuitaristLinkSettings } from './guitarist-link-settings';

it('saves an explicit identity-display opt-in without changing the assigned Guitarist', async () => {
  setCurrentUser(sessionUser());
  let showUsername = false;
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((_input, options) => {
      if (options?.method === 'PUT') {
        expect(requestBody(options)).toEqual({
          action: 'visibility',
          showUsername: true,
        });
        showUsername = true;
        return Promise.resolve(json(1));
      }
      return Promise.resolve(
        json({ link: { guitaristId: 9, name: 'Linked artist', showUsername } }),
      );
    });
  const user = userEvent.setup();
  renderRoute(<GuitaristLinkSettings />, '/settings');
  const toggle = await screen.findByRole('checkbox', {
    name: "Show my username on this Guitarist's page",
  });
  expect(toggle).not.toBeChecked();
  await user.click(toggle);
  await waitFor(() => expect(toggle).toBeChecked());
  expect(screen.getByRole('link', { name: 'Linked artist' })).toHaveAttribute(
    'href',
    '/guitarists/9',
  );
  expect(
    fetch.mock.calls.filter(([, options]) => options?.method === 'PUT'),
  ).toHaveLength(1);
});
