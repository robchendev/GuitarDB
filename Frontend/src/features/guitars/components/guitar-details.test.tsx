import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { guitar, json } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import { EntityDetails } from '@/components/entities/entity-details';

import { guitarDefinition } from './guitar-definition';

describe('guitar detail content', () => {
  it('keeps summary metadata before the description and groups all specifications and materials below it', async () => {
    vi.mocked(fetch).mockResolvedValue(
      json({
        ...guitar,
        brand: { id: 2, name: 'Catalog brand' },
        luthier: { id: 3, name: 'River Workshop' },
        country: { id: 'US', name: 'United States' },
        description: 'First paragraph\n\nSecond paragraph',
        scaleLength: 647.7,
        topMaterial: { id: 4, name: 'Spruce' },
      }),
    );
    renderRoute(
      <EntityDetails entity={guitarDefinition} />,
      '/guitars/7',
      '/guitars/:id',
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: guitar.name }),
    ).toBeVisible();
    for (const [label, value] of [
      ['ID', '7'],
      ['Name', guitar.name],
      ['Brand', 'Catalog brand (#2)'],
      ['Luthier', 'River Workshop (#3)'],
      ['Made in', 'United States (#US)'],
    ] as const) {
      const term = screen.getByText(label, { selector: 'dt' });
      expect(term.nextElementSibling?.tagName).toBe('DD');
      expect(term.nextElementSibling).toHaveTextContent(value);
    }
    const description = screen.getByRole('heading', {
      level: 2,
      name: 'Description',
    });
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((node) => node.textContent),
    ).toEqual(['Description', 'Specifications', 'Materials']);
    const summary = description.parentElement?.previousElementSibling;
    expect(
      Array.from(
        summary?.querySelectorAll('dt') ?? [],
        (node) => node.textContent,
      ),
    ).toEqual(['ID', 'Name', 'Brand', 'Luthier', 'Made in']);
    const specifications = screen.getByRole('heading', {
      name: 'Specifications',
    }).nextElementSibling;
    const materials = screen.getByRole('heading', {
      name: 'Materials',
    }).nextElementSibling;
    expect(specifications?.tagName).toBe('DL');
    expect(specifications?.querySelectorAll('dt')).toHaveLength(8);
    expect(specifications).toContainElement(
      screen.getByText('Scale length (mm)', { selector: 'dt' }),
    );
    expect(specifications).toHaveTextContent('647.7');
    expect(materials?.tagName).toBe('DL');
    expect(materials?.querySelectorAll('dt')).toHaveLength(22);
    expect(materials).toHaveTextContent('Spruce (#4)');
    expect(
      screen.getByRole('link', { name: 'Catalog brand (#2)' }),
    ).toHaveAttribute('href', '/brands/2');
    expect(description.parentElement?.querySelectorAll('p')).toHaveLength(2);
    expect(screen.getByText('First paragraph')).toBeVisible();
    expect(screen.getByText('Second paragraph')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/guitars/7/edit',
    );
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
      'href',
      '/guitars/7/revisions',
    );
  });

  it.each([null, ' \n\t'])(
    'shows explicit empty values instead of ambiguous blank metadata: %s',
    async (description) => {
      vi.mocked(fetch).mockResolvedValue(json({ ...guitar, description }));
      renderRoute(
        <EntityDetails entity={guitarDefinition} />,
        '/guitars/7',
        '/guitars/:id',
      );
      await screen.findByRole('heading', { level: 1, name: guitar.name });
      expect(
        screen.getByText('Luthier', { selector: 'dt' }).nextElementSibling,
      ).toHaveTextContent('\u2014');
      expect(
        screen.getByText('Made in', { selector: 'dt' }).nextElementSibling,
      ).toHaveTextContent('\u2014');
      expect(
        screen.getByRole('heading', { name: 'Description' }).nextElementSibling,
      ).toHaveTextContent('\u2014');
    },
  );
});
