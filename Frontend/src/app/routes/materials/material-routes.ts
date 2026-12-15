import { createElement, type ComponentType } from 'react';
import type { RouteObject } from 'react-router';

import type { MaterialResource } from '@/features/materials/types/material';
import type { EditorMode } from '@/types/entities';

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

const editorModes = [
  ['/create', 'create'],
  ['/:id/edit', 'edit'],
  ['/:id/revisions/:revisionId/edit', 'revision'],
] as const satisfies readonly (readonly [string, EditorMode])[];

export const materialEditorRoutes: RouteObject[] = resources.flatMap(
  (resource) =>
    editorModes.map(([suffix, mode]) => ({
      path: `${resource}${suffix}`,
      lazy: async () => {
        const { default: Editor } = await import('./edit');
        return { Component: () => createElement(Editor, { resource, mode }) };
      },
    })),
);
