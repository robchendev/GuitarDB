import { createBrowserRouter } from 'react-router';
import { RequireAdmin } from '../features/auth/RequireAdmin';
import { RequireAuth } from '../features/auth/RequireAuth';
import { NotFound } from './NotFound';
import { Restricted } from './Restricted';
import { RouteError } from './RouteError';
import { Shell } from './Shell';

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        path: 'signin',
        lazy: async () => ({
          Component: (await import('../features/auth/SignInPage')).SignInPage,
        }),
      },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('../features/auth/RegisterPage'))
            .RegisterPage,
        }),
      },
      {
        element: <Shell />,
        children: [
          { index: true, element: null },
          {
            path: 'guitars',
            lazy: async () => ({
              Component: (await import('../features/catalog/GuitarDirectory'))
                .GuitarDirectory,
            }),
          },
          {
            path: 'guitars/:id',
            lazy: async () => ({
              Component: (await import('../features/catalog/GuitarDetails'))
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
                  Component: (await import('../features/users/AccountSettings'))
                    .AccountSettings,
                }),
              },
              {
                path: 'guitars/create',
                lazy: async () => ({
                  Component: (
                    await import('../features/revisions/CreateGuitar')
                  ).CreateGuitar,
                }),
              },
              {
                path: 'guitars/:id/edit',
                lazy: async () => ({
                  Component: (await import('../features/revisions/EditGuitar'))
                    .EditGuitar,
                }),
              },
              {
                path: 'guitars/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (
                    await import('../features/revisions/EditGuitarRevision')
                  ).EditGuitarRevision,
                }),
              },
            ],
          },
          {
            path: 'guitars/:id/revisions',
            lazy: async () => ({
              Component: (await import('../features/revisions/GuitarHistory'))
                .GuitarHistory,
            }),
          },
          {
            path: 'guitars/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (
                await import('../features/revisions/GuitarRevisionPage')
              ).GuitarRevisionPage,
            }),
          },
          {
            path: 'guitars/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (
                await import('../features/revisions/GuitarRevisionPage')
              ).GuitarRevisionPage,
            }),
          },
          {
            path: 'users',
            lazy: async () => ({
              Component: (await import('../features/users/UserDirectory'))
                .UserDirectory,
            }),
          },
          {
            path: 'users/:username',
            lazy: async () => ({
              Component: (await import('../features/users/UserFrame'))
                .UserFrame,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../features/users/UserProfile'))
                    .UserProfile,
                }),
              },
              {
                path: 'contributions',
                lazy: async () => ({
                  Component: (
                    await import('../features/users/UserContributions')
                  ).UserContributions,
                }),
              },
              {
                path: 'revisions',
                lazy: async () => ({
                  Component: (await import('../features/users/MyRevisions'))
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
                  Component: (await import('../features/admin/UserManager'))
                    .UserManager,
                }),
              },
              {
                path: 'guitars',
                lazy: async () => ({
                  Component: (await import('../features/admin/GuitarManager'))
                    .GuitarManager,
                }),
              },
              {
                path: 'server-error',
                lazy: async () => ({
                  Component: (await import('../features/admin/ServerError'))
                    .ServerError,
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
