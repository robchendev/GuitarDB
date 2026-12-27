import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { guitar, json, page, requestUrl, revision } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import { EntityHistory } from '@/components/entities/entity-history';
import { guitarDefinition } from './guitar-definition';

describe('public guitar history', () => {
  it('requests committed history, consumes the entity-name header and links parent comparisons', async () => {
    const response = page([
      { ...revision, parentRevisionId: 10, version: 2, status: 'Committed' },
    ]);
    response.headers.set('Guitar-Name', 'Named "guitar"');
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        requestUrl(input).endsWith('/guitars/7')
          ? json(guitar)
          : response.clone(),
      ),
    );
    renderRoute(
      <EntityHistory entity={guitarDefinition} />,
      '/guitars/7/revisions',
      '/guitars/:id/revisions',
    );
    expect(
      await screen.findByRole('heading', {
        name: 'Revision History | Named "guitar"',
      }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'r11' })).toHaveAttribute(
      'href',
      '/guitars/7/revisions/11/10',
    );
    const history = vi
      .mocked(fetch)
      .mock.calls.find(([input]) => requestUrl(input).includes('/revisions?'));
    expect(requestUrl(history?.[0])).toContain('page=1&pageSize=20');
  });

  it('reports a missing entity-name header rather than presenting unnamed history as success', async () => {
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        requestUrl(input).endsWith('/guitars/7') ? json(guitar) : page([]),
      ),
    );
    renderRoute(
      <EntityHistory entity={guitarDefinition} />,
      '/guitars/7/revisions',
      '/guitars/:id/revisions',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'did not return the guitar name',
    );
  });

  it('surfaces server failures without rendering history', async () => {
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        requestUrl(input).endsWith('/guitars/7')
          ? json(guitar)
          : json('Guitar ID does not exist', 400),
      ),
    );
    renderRoute(
      <EntityHistory entity={guitarDefinition} />,
      '/guitars/7/revisions',
      '/guitars/:id/revisions',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Guitar ID does not exist',
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
