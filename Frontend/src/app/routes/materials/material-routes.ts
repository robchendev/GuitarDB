import { createElement, type ComponentType } from 'react';
import type { RouteObject } from 'react-router';

import type { MaterialResource } from '@/features/materials/types/material';

const resources: MaterialResource[] = [
  'materials',
  'material-construction-grades',
];

function route(
  suffix: string,
  page: () => Promise<{
    default: ComponentType<{ resource: MaterialResource }>;
  }>,
): RouteObject[] {
  return resources.map((resource) => ({
    path: `${resource}${suffix}`,
    lazy: async () => {
      const { default: Component } = await page();
      return { Component: () => createElement(Component, { resource }) };
    },
  }));
}

export const materialReadRoutes = [
  ...route('', () => import('./materials')),
  ...route('/:id', () => import('./material')),
  ...route('/:id/revisions', () => import('./history')),
  ...route(
    '/:id/revisions/:revisionId1/:revisionId2?',
    () => import('./revision'),
  ),
];

export const materialEditorRoutes = [
  ...route('/create', () => import('./create')),
  ...route('/:id/edit', () => import('./edit')),
  ...route('/:id/revisions/:revisionId/edit', () => import('./edit-revision')),
];
