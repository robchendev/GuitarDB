import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import type { Country } from '@/lib/catalog/get-countries';
import { deferred, json } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { CountrySelect } from './country-select';

const us = { id: 'US', name: 'United States' };
const china = { id: 'CN', name: 'China' };

function CountryField({
  label,
  initial = null,
}: {
  label: string;
  initial?: Country | null;
}) {
  const [value, setValue] = useState<string | null>(initial?.id ?? null);
  return (
    <>
      <CountrySelect
        label={label}
        value={value}
        selectedCountry={initial}
        onChange={setValue}
      />
      <output aria-label="Country ID">{value ?? 'None'}</output>
    </>
  );
}

it.each(['Country', 'Made in'])(
  '%s uses the shared dropdown, filters the cached countries and emits IDs or null',
  async (label) => {
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockResolvedValue(json([us, china]));
    const user = userEvent.setup();
    renderRoute(<CountryField label={label} initial={us} />);
    const country = await screen.findByRole('combobox', { name: label });
    await waitFor(() => expect(country).toBeEnabled());
    await user.click(country);
    expect(await screen.findByRole('option', { name: 'China' })).toBeVisible();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    await user.type(country, 'China');
    expect(screen.getByRole('option', { name: 'China' })).toBeVisible();
    expect(
      screen.queryByRole('option', { name: 'United States' }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('US');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('CN');
    await user.type(country, 'No matching country');
    expect(await screen.findByText('No countries found.')).toBeVisible();
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('CN');
    expect(fetch).toHaveBeenCalledOnce();
    await user.clear(country);
    await user.keyboard('{Escape}');
    await user.keyboard('{Backspace}');
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('None');
    await user.click(country);
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(fetch).toHaveBeenCalledOnce();
  },
);

it('preserves the loaded Country through lookup loading, failure and retry even if it is absent from the returned list', async () => {
  const pending = deferred<Response>();
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(json([china]));
  const user = userEvent.setup();
  renderRoute(<CountryField label="Made in" initial={us} />);
  const country = screen.getByLabelText('Made in', { selector: 'input' });
  expect(country).toBeDisabled();
  expect(screen.getByText('United States')).toBeVisible();
  await act(async () => {
    pending.resolve(json('Unavailable', 503));
    await pending.promise;
  });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong on the server.',
  );
  expect(screen.getByLabelText('Country ID')).toHaveTextContent('US');
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(country).toBeEnabled());
  await user.click(country);
  expect(
    await screen.findByRole('option', { name: 'United States' }),
  ).toBeVisible();
  await user.click(screen.getByRole('option', { name: 'China' }));
  expect(screen.getByLabelText('Country ID')).toHaveTextContent('CN');
  expect(fetch).toHaveBeenCalledTimes(2);
});
