import { useEffect } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { RequireAdmin } from '@/components/auth/require-admin';
import { RequireAuth } from '@/components/auth/require-auth';
import {
  getServerDiagnostic,
  subscribeServerDiagnostics,
} from '@/stores/server-diagnostics';

import RouteError from './routes/error';
import NotFound from './routes/not-found';
import Restricted from './routes/restricted';
import Shell from './routes/root';

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        path: 'signin',
        lazy: async () => ({
          Component: (await import('./routes/auth/login')).default,
        }),
      },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('./routes/auth/register')).default,
        }),
      },
      {
        element: <Shell />,
        children: [
          { index: true, element: null },
          {
            path: 'guitars',
            lazy: async () => ({
              Component: (await import('./routes/guitars/guitars')).default,
            }),
          },
          {
            path: 'guitars/:id',
            lazy: async () => ({
              Component: (await import('./routes/guitars/guitar')).default,
            }),
          },
          {
            element: <RequireAuth />,
            children: [
              { path: 'restricted', element: <Restricted /> },
              {
                path: 'settings',
                lazy: async () => ({
                  Component: (await import('./routes/users/settings')).default,
                }),
              },
              {
                path: 'guitars/create',
                lazy: async () => ({
                  Component: (await import('./routes/guitars/create')).default,
                }),
              },
              {
                path: 'guitars/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/guitars/edit')).default,
                }),
              },
              {
                path: 'guitars/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./routes/guitars/edit-revision'))
                    .default,
                }),
              },
            ],
          },
          {
            path: 'guitars/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/guitars/history')).default,
            }),
          },
          {
            path: 'guitars/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (await import('./routes/guitars/revision')).default,
            }),
          },
          {
            path: 'guitars/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (await import('./routes/guitars/revision')).default,
            }),
          },
          {
            path: 'users',
            lazy: async () => ({
              Component: (await import('./routes/users/users')).default,
            }),
          },
          {
            path: 'users/:username',
            lazy: async () => ({
              Component: (await import('./routes/users/frame')).default,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('./routes/users/profile')).default,
                }),
              },
              {
                path: 'contributions',
                lazy: async () => ({
                  Component: (await import('./routes/users/contributions'))
                    .default,
                }),
              },
              {
                path: 'revisions',
                lazy: async () => ({
                  Component: (await import('./routes/users/revisions')).default,
                }),
              },
            ],
          },
          {
            path: 'admin',
            element: <RequireAdmin />,
            children: [
              { index: true, element: null },
              {
                path: 'users',
                lazy: async () => ({
                  Component: (await import('./routes/admin/users')).default,
                }),
              },
              {
                path: 'guitars',
                lazy: async () => ({
                  Component: (await import('./routes/admin/guitars')).default,
                }),
              },
              {
                path: 'server-error',
                lazy: async () => ({
                  Component: (await import('./routes/admin/server-error'))
                    .default,
                }),
              },
              { path: '*', element: <NotFound /> },
            ],
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

export function AppRouter() {
  useEffect(
    () =>
      subscribeServerDiagnostics(() => {
        if (getServerDiagnostic()) void router.navigate('/admin/server-error');
      }),
    [],
  );
  return <RouterProvider router={router} />;
}
