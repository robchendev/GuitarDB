import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter } from 'react-router';
import type { RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { queryClient } from '@/lib/react-query';
import { getSession } from '@/stores/session';

export function renderRoute(
  element: ReactElement,
  path = '/',
  route = '*',
  extraRoutes: RouteObject[] = [],
) {
  const { user, roles } = getSession();
  if (
    user &&
    !queryClient.getQueryData(['contribution-permissions', user.id])
  ) {
    queryClient.setQueryData(['contribution-permissions', user.id], {
      canEdit: true,
      canVote: true,
      canReview: true,
      editingPaused: false,
      reviewsPaused: false,
      isModerator: roles.includes('Moderator') || roles.includes('Admin'),
    });
  }
  const entity = /^\/(guitars|brands|luthiers|guitarists)\/([1-9]\d*)/.exec(
    path,
  );
  for (const type of ['Guitar', 'Brand', 'Luthier', 'Guitarist']) {
    const key = ['entity-lock', type, entity ? Number(entity[2]) : 7];
    if (!queryClient.getQueryData(key))
      queryClient.setQueryData(key, { isLocked: false, rowVersion: 1 });
  }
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
