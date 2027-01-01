import { useEffect } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { RequireAdmin } from '@/components/auth/require-admin';
import { RequireAuth } from '@/components/auth/require-auth';
import { RequireModerator } from '@/components/auth/require-moderator';
import { editorAuthRouteId } from '@/config/paths';
import {
  getServerDiagnostic,
  subscribeServerDiagnostics,
} from '@/stores/server-diagnostics';

import { materialReadRoutes } from './routes/materials/material-routes';
import RouteError from './routes/error';
import NotFound from './routes/not-found';
import Shell from './routes/root';
import { DocumentTitle } from './document-title';

const routes = [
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
        path: 'forgot-password',
        lazy: async () => ({
          Component: (await import('./routes/auth/forgot-password')).default,
        }),
      },
      {
        path: 'reset-password',
        lazy: async () => ({
          Component: (await import('./routes/auth/reset-password')).default,
        }),
      },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('./routes/auth/register')).default,
        }),
      },
      {
        path: 'signout',
        action: () => true,
        lazy: async () => ({
          Component: (await import('./routes/sign-out')).default,
        }),
      },
      {
        element: <Shell />,
        children: [
          {
            path: 'third-party-licenses',
            lazy: async () => ({
              Component: (await import('./routes/third-party-licenses'))
                .default,
            }),
          },
          {
            index: true,
            lazy: async () => ({
              Component: (await import('./routes/home')).default,
            }),
          },
          {
            path: 'tutorials',
            lazy: async () => ({
              Component: (await import('./routes/tutorials/tutorials')).default,
            }),
          },
          {
            path: 'tutorials/:id',
            lazy: async () => ({
              Component: (await import('./routes/tutorials/tutorial')).default,
            }),
          },
          {
            path: 'tutorials/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/tutorials/history')).default,
            }),
          },
          {
            path: 'tutorials/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (await import('./routes/tutorials/revision')).default,
            }),
          },
          {
            path: 'tutorials/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (await import('./routes/tutorials/revision')).default,
            }),
          },
          {
            path: 'forums',
            lazy: async () => ({
              Component: (await import('./routes/forums/index')).default,
            }),
          },
          {
            path: 'forums/new',
            lazy: async () => ({
              Component: (await import('./routes/forums/new')).default,
            }),
          },
          {
            path: 'forums/threads/:id',
            lazy: async () => ({
              Component: (await import('./routes/forums/thread')).default,
            }),
          },
          {
            path: 'recent-changes',
            lazy: async () => ({
              Component: (await import('./routes/recent-changes')).default,
            }),
          },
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
            path: 'guitars/:id/sound-profiles',
            lazy: async () => ({
              Component: (await import('./routes/guitars/votes')).default,
            }),
          },
          {
            path: 'guitars/:id/reviews',
            lazy: async () => ({
              Component: (await import('./routes/guitars/reviews')).default,
            }),
          },
          {
            path: 'guitars/:id/reviews/:userId',
            lazy: async () => ({
              Component: (await import('./routes/guitars/review')).default,
            }),
          },
          {
            path: 'brands',
            lazy: async () => ({
              Component: (await import('./routes/brands/brands')).default,
            }),
          },
          {
            path: 'brands/:id',
            lazy: async () => ({
              Component: (await import('./routes/brands/brand')).default,
            }),
          },
          {
            path: 'luthiers',
            lazy: async () => ({
              Component: (await import('./routes/luthiers/luthiers')).default,
            }),
          },
          {
            path: 'luthiers/:id',
            lazy: async () => ({
              Component: (await import('./routes/luthiers/luthier')).default,
            }),
          },
          ...materialReadRoutes,
          {
            path: 'tuner-machine-heads',
            lazy: async () => ({
              Component: (
                await import('./routes/tuner-machine-heads/tuner-machine-heads')
              ).default,
            }),
          },
          {
            path: 'tuner-machine-heads/:id',
            lazy: async () => ({
              Component: (
                await import('./routes/tuner-machine-heads/tuner-machine-head')
              ).default,
            }),
          },
          {
            path: 'tuner-machine-heads/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/tuner-machine-heads/history'))
                .default,
            }),
          },
          {
            path: 'tuner-machine-heads/:id/revisions/:revisionId1/:revisionId2?',
            lazy: async () => ({
              Component: (await import('./routes/tuner-machine-heads/revision'))
                .default,
            }),
          },
          {
            path: 'pickups',
            lazy: async () => ({
              Component: (await import('./routes/pickups/pickups')).default,
            }),
          },
          {
            path: 'pickups/:id',
            lazy: async () => ({
              Component: (await import('./routes/pickups/pickup')).default,
            }),
          },
          {
            path: 'pickups/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/pickups/history')).default,
            }),
          },
          {
            path: 'pickups/:id/revisions/:revisionId1/:revisionId2?',
            lazy: async () => ({
              Component: (await import('./routes/pickups/revision')).default,
            }),
          },
          {
            path: 'string-sets',
            lazy: async () => ({
              Component: (await import('./routes/string-sets/string-sets'))
                .default,
            }),
          },
          {
            path: 'string-sets/:id',
            lazy: async () => ({
              Component: (await import('./routes/string-sets/string-set'))
                .default,
            }),
          },
          {
            path: 'string-sets/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/string-sets/history')).default,
            }),
          },
          {
            path: 'string-sets/:id/revisions/:revisionId1/:revisionId2?',
            lazy: async () => ({
              Component: (await import('./routes/string-sets/revision'))
                .default,
            }),
          },
          {
            element: <RequireAuth />,
            children: [
              {
                path: 'notifications',
                lazy: async () => ({
                  Component: (await import('./routes/notifications')).default,
                }),
              },
              {
                path: 'drafts',
                lazy: async () => ({
                  Component: (await import('./routes/drafts')).default,
                }),
              },
              {
                path: 'settings/guitarist-link',
                lazy: async () => ({
                  Component: (await import('./routes/users/guitarist-link'))
                    .default,
                }),
              },
              {
                path: 'settings',
                lazy: async () => ({
                  Component: (await import('./routes/users/settings')).default,
                }),
              },
            ],
          },
          {
            id: editorAuthRouteId,
            element: <RequireAuth keepEditorOpen />,
            children: [
              {
                path: 'tutorials/create',
                lazy: async () => ({
                  Component: (await import('./routes/tutorials/create'))
                    .default,
                }),
              },
              {
                path: 'tutorials/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/tutorials/edit')).default,
                }),
              },
              {
                path: 'tutorials/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./routes/tutorials/edit-revision'))
                    .default,
                }),
              },
              {
                path: 'pickups/create',
                lazy: async () => ({
                  Component: (await import('./routes/pickups/create')).default,
                }),
              },
              {
                path: 'pickups/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/pickups/edit')).default,
                }),
              },
              {
                path: 'pickups/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./routes/pickups/edit-revision'))
                    .default,
                }),
              },
              {
                path: 'string-sets/create',
                lazy: async () => ({
                  Component: (await import('./routes/string-sets/create'))
                    .default,
                }),
              },
              {
                path: 'tuner-machine-heads/create',
                lazy: async () => ({
                  Component: (
                    await import('./routes/tuner-machine-heads/create')
                  ).default,
                }),
              },
              {
                path: 'tuner-machine-heads/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/tuner-machine-heads/edit'))
                    .default,
                }),
              },
              {
                path: 'tuner-machine-heads/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (
                    await import('./routes/tuner-machine-heads/edit-revision')
                  ).default,
                }),
              },
              {
                path: 'string-sets/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/string-sets/edit'))
                    .default,
                }),
              },
              {
                path: 'string-sets/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (
                    await import('./routes/string-sets/edit-revision')
                  ).default,
                }),
              },
              {
                path: 'guitarists/create',
                lazy: async () => ({
                  Component: (await import('./routes/guitarists/create'))
                    .default,
                }),
              },
              {
                path: 'guitarists/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/guitarists/edit')).default,
                }),
              },
              {
                path: 'guitarists/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./routes/guitarists/edit-revision'))
                    .default,
                }),
              },
              {
                path: 'luthiers/create',
                lazy: async () => ({
                  Component: (await import('./routes/luthiers/create')).default,
                }),
              },
              {
                path: 'luthiers/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/luthiers/edit')).default,
                }),
              },
              {
                path: 'luthiers/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./routes/luthiers/edit-revision'))
                    .default,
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
              {
                path: 'brands/create',
                lazy: async () => ({
                  Component: (await import('./routes/brands/create')).default,
                }),
              },
              {
                path: 'brands/:id/edit',
                lazy: async () => ({
                  Component: (await import('./routes/brands/edit')).default,
                }),
              },
              {
                path: 'brands/:id/revisions/:revisionId/edit',
                lazy: async () => ({
                  Component: (await import('./routes/brands/edit-revision'))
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
            path: 'brands/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/brands/history')).default,
            }),
          },
          {
            path: 'brands/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (await import('./routes/brands/revision')).default,
            }),
          },
          {
            path: 'brands/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (await import('./routes/brands/revision')).default,
            }),
          },
          {
            path: 'luthiers/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/luthiers/history')).default,
            }),
          },
          {
            path: 'luthiers/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (await import('./routes/luthiers/revision')).default,
            }),
          },
          {
            path: 'luthiers/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (await import('./routes/luthiers/revision')).default,
            }),
          },
          {
            path: 'users',
            lazy: async () => ({
              Component: (await import('./routes/users/users')).default,
            }),
          },
          {
            path: 'guitarists',
            lazy: async () => ({
              Component: (await import('./routes/guitarists/guitarists'))
                .default,
            }),
          },
          {
            path: 'guitarists/:id',
            lazy: async () => ({
              Component: (await import('./routes/guitarists/guitarist'))
                .default,
            }),
          },
          {
            path: 'guitarists/:id/revisions',
            lazy: async () => ({
              Component: (await import('./routes/guitarists/history')).default,
            }),
          },
          {
            path: 'guitarists/:id/revisions/:revisionId1',
            lazy: async () => ({
              Component: (await import('./routes/guitarists/revision')).default,
            }),
          },
          {
            path: 'guitarists/:id/revisions/:revisionId1/:revisionId2',
            lazy: async () => ({
              Component: (await import('./routes/guitarists/revision')).default,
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
              ...(
                ['sound-profile-votes', 'forum-posts', 'reviews'] as const
              ).map((path) => ({
                path,
                lazy: async () => {
                  const { default: ActivityRoute } = await import(
                    './routes/users/activity'
                  );
                  return { Component: () => <ActivityRoute kind={path} /> };
                },
              })),
              {
                path: 'revisions',
                lazy: async () => ({
                  Component: (await import('./routes/users/revisions')).default,
                }),
              },
            ],
          },
          {
            path: 'moderation',
            element: <RequireModerator />,
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('./routes/moderation/controls'))
                    .default,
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
                path: 'tutorial-tags',
                lazy: async () => ({
                  Component: (await import('./routes/admin/tutorial-tags'))
                    .default,
                }),
              },
              {
                path: 'guitar-body-shapes',
                lazy: async () => ({
                  Component: (await import('./routes/admin/guitar-body-shapes'))
                    .default,
                }),
              },
              {
                path: 'guitar-bracing-types',
                lazy: async () => ({
                  Component: (
                    await import('./routes/admin/guitar-bracing-types')
                  ).default,
                }),
              },
              {
                path: 'materials',
                lazy: async () => ({
                  Component: (await import('./routes/admin/materials')).default,
                }),
              },
              {
                path: 'material-construction-grades',
                lazy: async () => ({
                  Component: (
                    await import('./routes/admin/material-construction-grades')
                  ).default,
                }),
              },
              {
                path: 'verifications',
                lazy: async () => ({
                  Component: (await import('./routes/admin/verifications'))
                    .default,
                }),
              },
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
                path: 'brands',
                lazy: async () => ({
                  Component: (await import('./routes/admin/brands')).default,
                }),
              },
              {
                path: 'luthiers',
                lazy: async () => ({
                  Component: (await import('./routes/admin/luthiers')).default,
                }),
              },
              {
                path: 'guitarists',
                lazy: async () => ({
                  Component: (await import('./routes/admin/guitarists'))
                    .default,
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
];

const router = createBrowserRouter([
  {
    Component: DocumentTitle,
    HydrateFallback: DocumentTitle,
    children: routes,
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
