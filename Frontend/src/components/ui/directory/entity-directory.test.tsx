import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import meta from './entity-directory.stories';

it('keeps the loading preview on five rows when links report their destination', async () => {
  const user = userEvent.setup();
  render(meta.render({ ...meta.args, state: 'loading' }));
  const table = screen.getByRole('table');
  const expectUnchangedDirectory = () => {
    expect(within(table).getAllByRole('link')).toHaveLength(5);
    expect(screen.getByText('1-5 of 12')).toBeVisible();
    expect(screen.getByText('/guitars?p=1&s=5')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Loading guitars');
    expect(fetch).not.toHaveBeenCalled();
  };
  expectUnchangedDirectory();
  await user.click(screen.getByRole('link', { name: 'Stage Acoustic' }));
  expect(screen.getByText(/Link preview \(no navigation\):/)).toHaveTextContent(
    '/guitars/24',
  );
  expectUnchangedDirectory();
  await user.tab();
  expect(screen.getByRole('link', { name: 'Archtop Acoustic' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(screen.getByText(/Link preview \(no navigation\):/)).toHaveTextContent(
    '/guitars/23',
  );
  expectUnchangedDirectory();
  await user.click(screen.getByRole('button', { name: 'Add Guitar' }));
  expect(screen.getByText(/Link preview \(no navigation\):/)).toHaveTextContent(
    '/guitars/create',
  );
  expectUnchangedDirectory();
});
