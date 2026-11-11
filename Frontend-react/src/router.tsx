import { createBrowserRouter } from 'react-router';
import { NotFound } from './components/feedback';
import { LegacyPage } from './components/legacy-link';
import { RequireAuth, Restricted, RouteError } from './components/route-pages';
import { Shell } from './components/shell';

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        path: 'signin',
        lazy: async () => ({
          Component: (await import('./features/auth/auth-page')).SignInPage,
        }),
      },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('./features/auth/auth-page')).RegisterPage,
        }),
      },
      {
        element: <Shell />,
        children: [
          { index: true, element: null },
          {
            path: 'guitars',
            lazy: async () => ({
              Component: (await import('./features/catalog/catalog-pages'))
                .GuitarDirectory,
            }),
          },
          {
            path: 'guitars/:id',
            lazy: async () => ({
              Component: (await import('./features/catalog/catalog-pages'))
                .GuitarDetails,
            }),
          },
          {
            element: <RequireAuth />,
            children: [
              { path: 'restricted', element: <Restricted /> },
              {
                path: 'guitars/create',
                lazy: async () => ({
                  Component: (await import('./features/revisions/guitar-form'))
                    .CreateGuitar,
                }),
              },
              {
                path: 'guitars/:id/edit',
                lazy: async () => ({
                  Component: (await import('./features/revisions/guitar-form'))
                    .EditGuitar,
                }),
              },
              {
                path: 'guitars/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./features/revisions/guitar-form'))
                    .EditGuitarRevision,
                }),
              },
            ],
          },
          {
            path: 'guitars/:id/revisions',
            lazy: async () => ({
              Component: (await import('./features/revisions/revision-pages'))
                .GuitarHistory,
            }),
          },
          {
            path: 'guitars/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (await import('./features/revisions/revision-pages'))
                .GuitarRevisionPage,
            }),
          },
          {
            path: 'guitars/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (await import('./features/revisions/revision-pages'))
                .GuitarRevisionPage,
            }),
          },
          ...[
            'users',
            'users/:username',
            'users/:username/revisions',
            'users/:username/contributions',
            'settings',
            'admin/users',
            'admin/guitars',
            'admin/server-error',
            'sandbox',
            'lorem-ipsum',
          ].map((path) => ({ path, element: <LegacyPage /> })),
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
