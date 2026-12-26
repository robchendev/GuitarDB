import { act, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { deferred, json, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { DocumentTitle } from './document-title';
import BrandRoute from './routes/brands/brand';

it('updates titles from asynchronously loaded records and ordinary new page headings', async () => {
  const brand = {
    id: 4,
    name: 'Workshop Brand',
    description: null,
    country: null,
    hasGuitars: false,
    websites: [],
  };
  const second = deferred<Response>();
  vi.mocked(fetch).mockImplementation((input) => {
    const path = new URL(requestUrl(input)).pathname;
    if (path === '/api/brands/4') return Promise.resolve(json(brand));
    if (path === '/api/brands/5') return second.promise;
    throw new Error(`Unexpected request: ${path}`);
  });
  const { router } = renderRoute(<p>Missing route</p>, '/brands/4', '*', [
    {
      element: (
        <main id="main-content">
          <DocumentTitle />
        </main>
      ),
      children: [
        { path: '/brands/:id', element: <BrandRoute /> },
        { path: '/new-page', element: <h1>New page</h1> },
      ],
    },
  ]);
  await waitFor(() => expect(document.title).toBe('Workshop Brand | GuitarDB'));
  await act(() => router.navigate('/brands/5'));
  expect(document.title).toBe('Loading brand... | GuitarDB');
  await act(async () => {
    second.resolve(json({ ...brand, id: 5, name: 'Another Builder' }));
    await second.promise;
  });
  await waitFor(() =>
    expect(document.title).toBe('Another Builder | GuitarDB'),
  );
  await act(() => router.navigate('/new-page'));
  expect(document.title).toBe('New page | GuitarDB');
});
