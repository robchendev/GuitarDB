import { act, screen, waitFor } from '@testing-library/react';
import { Outlet } from 'react-router';
import { expect, it, vi } from 'vitest';

import { deferred, json, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { DocumentTitle } from './document-title';
import BrandRoute from './routes/brands/brand';
import RouteError from './routes/error';

it('uses asynchronously loaded record headings and clears them for loading, missing and failed records', async () => {
  const first = deferred<Response>();
  const second = deferred<Response>();
  vi.mocked(fetch).mockImplementation((input) => {
    const path = new URL(requestUrl(input)).pathname;
    if (path === '/api/brands/4') return first.promise;
    if (path === '/api/brands/5') return second.promise;
    if (path === '/api/brands/6') return Promise.resolve(json('Missing', 404));
    if (path === '/api/brands/7') return Promise.resolve(json('Failed', 400));
    throw new Error(`Unexpected request: ${path}`);
  });
  const { router } = renderRoute(<p>Missing route</p>, '/brands/4', '*', [
    {
      element: <DocumentTitle />,
      children: [
        {
          element: (
            <main id="main-content">
              <Outlet />
            </main>
          ),
          children: [{ path: '/brands/:id', element: <BrandRoute /> }],
        },
      ],
    },
  ]);
  expect(document.title).toBe('Loading brand... | GuitarDB');
  await act(async () => {
    first.resolve(
      json({
        id: 4,
        name: 'Workshop Brand',
        description: null,
        country: null,
        hasGuitars: false,
      }),
    );
    await first.promise;
  });
  await waitFor(() => expect(document.title).toBe('Workshop Brand | GuitarDB'));
  await act(() => router.navigate('/brands/5'));
  expect(document.title).toBe('Loading brand... | GuitarDB');
  await act(async () => {
    second.resolve(
      json({
        id: 5,
        name: 'Another Builder',
        description: null,
        country: null,
        hasGuitars: false,
      }),
    );
    await second.promise;
  });
  await waitFor(() =>
    expect(document.title).toBe('Another Builder | GuitarDB'),
  );
  await act(() => router.navigate('/brands/6'));
  await waitFor(() =>
    expect(document.title).toBe('Brand Not Found | GuitarDB'),
  );
  await act(() => router.navigate('/brands/7'));
  await waitFor(() => expect(document.title).toBe('Error | GuitarDB'));
  expect(document.head.querySelectorAll('title')).toHaveLength(1);
});

it('automatically follows new page headings, replacements and route errors without observing editor churn', async () => {
  let notifications = 0;
  const NativeObserver = MutationObserver;
  vi.stubGlobal(
    'MutationObserver',
    class extends NativeObserver {
      constructor(callback: MutationCallback) {
        super((records, observer) => {
          notifications++;
          callback(records, observer);
        });
      }
    },
  );
  const { router } = renderRoute(<p>Missing route</p>, '/new-page', '*', [
    {
      element: <DocumentTitle />,
      children: [
        {
          errorElement: <RouteError />,
          children: [
            {
              path: '/new-page',
              element: (
                <>
                  <header>
                    <h1>GuitarDB branding</h1>
                  </header>
                  <main id="main-content">
                    <header>
                      <h2>New page</h2>
                    </header>
                    <section aria-label="Editor rendering">
                      <div />
                    </section>
                  </main>
                </>
              ),
            },
            {
              path: '/failed-page',
              loader: () => {
                throw new Error('Page failed');
              },
            },
          ],
        },
      ],
    },
  ]);
  expect(document.title).toBe('New page | GuitarDB');
  const before = notifications;
  await act(async () => {
    screen
      .getByRole('region', { name: 'Editor rendering' })
      .firstElementChild?.append(document.createElement('svg'));
    await Promise.resolve();
  });
  expect(notifications).toBe(before);
  expect(document.title).toBe('New page | GuitarDB');
  await act(async () => {
    screen.getByRole('heading', { name: 'New page' }).firstChild!.textContent =
      'Loaded page';
    await Promise.resolve();
  });
  expect(document.title).toBe('Loaded page | GuitarDB');
  await act(async () => {
    const heading = document.createElement('h1');
    heading.textContent = 'Replacement heading';
    screen.getByRole('heading', { name: 'Loaded page' }).replaceWith(heading);
    await Promise.resolve();
  });
  expect(document.title).toBe('Replacement heading | GuitarDB');
  await act(() => router.navigate('/failed-page'));
  expect(
    await screen.findByRole('heading', { name: 'Unable to display this page' }),
  ).toBeVisible();
  expect(document.title).toBe('Unable to display this page | GuitarDB');
  expect(document.head.querySelectorAll('title')).toHaveLength(1);
});
