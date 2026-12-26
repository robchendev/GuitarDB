import { describe, expect, it } from 'vitest';

import { safeRedirect } from './paths';

describe('post-authentication destinations', () => {
  it.each([
    '/guitars',
    '/guitars/7',
    '/guitars/7/edit',
    '/guitars/7/sound-profiles',
    '/guitars/7/sound-profiles?p=2',
    '/guitars/7/reviews?p=2',
    '/guitars/7/reviews?write=1',
    '/guitars/7/reviews/2',
    '/guitars/new/revisions/11/edit',
    '/brands/1',
    '/brands',
    '/brands/create',
    '/brands/1/edit?mode=content#description',
    '/brands/1/revisions',
    '/brands/1/revisions/11/10',
    '/brands/new/revisions/11/edit',
    '/luthiers/1',
    '/luthiers',
    '/luthiers/create',
    '/luthiers/1/edit?mode=content#description',
    '/luthiers/1/revisions',
    '/luthiers/1/revisions/11/10',
    '/luthiers/new/revisions/11/edit',
    '/users/Author/revisions?status=Pending#history',
    '/settings',
    '/moderation',
    '/admin/material-construction-grades',
    '/tuner-machine-heads/1/edit',
    '/admin/users',
  ])('retains the supported application destination %s', (path) => {
    expect(safeRedirect(path)).toBe(path);
  });

  it.each([
    null,
    '//example.com',
    'https://example.com',
    '/\\example.com',
    '/guitars/0',
    '/guitars/7/unknown',
    '/guitars/0/reviews',
    '/guitars/7/reviews/0',
    '/guitars/new/sound-profiles',
    '/luthiers/0',
    '/restricted',
    '/signin',
    '/not-a-route',
    '/material-construction-grades/1/edit',
    '/guitars\r\n',
  ])('rejects unsafe or nonexistent destination %s', (path) => {
    expect(safeRedirect(path)).toBe('/');
  });
});
