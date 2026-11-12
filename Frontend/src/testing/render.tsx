import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter } from 'react-router';
import type { RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { queryClient } from '@/lib/react-query';

export function renderRoute(
  element: ReactElement,
  path = '/',
  route = '*',
  extraRoutes: RouteObject[] = [],
) {
  const router = createMemoryRouter(
    [{ path: route, element }, ...extraRoutes],
    { initialEntries: [path] },
  );
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...result, router };
}
