import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { deferred, json, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { CountrySelect } from './country-select';

const us = { id: 'US', name: 'United States' };
const china = { id: 'CN', name: 'China' };

function CountryField({ label }: { label: string }) {
  const [value, setValue] = useState<string | null>(us.id);
  return (
    <>
      <CountrySelect
        label={label}
        value={value}
        selectedCountry={us}
        onChange={setValue}
      />
      <output aria-label="Country ID">{value ?? 'None'}</output>
    </>
  );
}

it.each([
  { label: 'Country', search: 'China', parameter: 'name' },
  { label: 'Made in', search: '#CN', parameter: 'id' },
])(
  '$label queries on Enter by $parameter and emits the selected ID or null',
  async ({ label, search, parameter }) => {
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockResolvedValueOnce(json([china]))
      .mockResolvedValueOnce(json([]));
    const user = userEvent.setup();
    renderRoute(<CountryField label={label} />);
    const country = screen.getByRole('combobox', { name: label });
    expect(country).toBeEnabled();
    expect(screen.getByText('United States (#US)')).toBeVisible();
    await user.click(country);
    await user.type(country, search);
    expect(fetch).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    await user.click(
      await screen.findByRole('option', { name: 'China (#CN)' }),
    );
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('CN');
    expect(
      new URL(requestUrl(fetch.mock.calls[0]?.[0])).searchParams.get(parameter),
    ).toBe(search.replace('#', ''));
    await user.type(country, 'No matching country');
    expect(fetch).toHaveBeenCalledOnce();
    await user.keyboard('{Enter}');
    expect(await screen.findByText('No countries found.')).toBeVisible();
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('CN');
    await user.clear(country);
    await user.keyboard('{Escape}{Backspace}');
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('None');
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

it('preserves the loaded country during a failed search and retries the same query on Enter', async () => {
  const pending = deferred<Response>();
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(json([china]));
  const user = userEvent.setup();
  renderRoute(<CountryField label="Made in" />);
  const country = screen.getByRole('combobox', { name: 'Made in' });
  await user.type(country, 'China');
  await user.keyboard('{Enter}');
  expect(country).toBeEnabled();
  expect(screen.getByLabelText('Country ID')).toHaveTextContent('US');
  await act(async () => {
    pending.resolve(json('Unavailable', 503));
    await pending.promise;
  });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong on the server.',
  );
  expect(screen.getByLabelText('Country ID')).toHaveTextContent('US');
  await user.keyboard('{Enter}');
  await user.click(await screen.findByRole('option', { name: 'China (#CN)' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Country ID')).toHaveTextContent('CN'),
  );
  expect(fetch).toHaveBeenCalledTimes(2);
});
