import { createBrowserRouter } from 'react-router';
import { NotFound } from './components/feedback';
import { LegacyPage } from './components/legacy-link';
import {
  RequireAdmin,
  RequireAuth,
  Restricted,
  RouteError,
} from './components/route-pages';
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
                path: 'settings',
                lazy: async () => ({
                  Component: (await import('./features/users/account-settings'))
                    .AccountSettings,
                }),
              },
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
          {
            path: 'users',
            lazy: async () => ({
              Component: (await import('./features/users/user-pages'))
                .UserDirectory,
            }),
          },
          {
            path: 'users/:username',
            lazy: async () => ({
              Component: (await import('./features/users/user-pages'))
                .UserFrame,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('./features/users/user-pages'))
                    .UserProfile,
                }),
              },
              {
                path: 'contributions',
                lazy: async () => ({
                  Component: (await import('./features/users/user-pages'))
                    .UserContributions,
                }),
              },
              {
                path: 'revisions',
                lazy: async () => ({
                  Component: (await import('./features/users/user-pages'))
                    .MyRevisions,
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
                  Component: (await import('./features/admin/admin-pages'))
                    .UserManager,
                }),
              },
              {
                path: 'guitars',
                lazy: async () => ({
                  Component: (await import('./features/admin/admin-pages'))
                    .GuitarManager,
                }),
              },
              {
                path: 'server-error',
                lazy: async () => ({
                  Component: (await import('./features/admin/admin-pages'))
                    .ServerError,
                }),
              },
              { path: '*', element: <NotFound /> },
            ],
          },
          ...['sandbox', 'lorem-ipsum'].map((path) => ({
            path,
            element: <LegacyPage />,
          })),
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
