import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { guitar, json } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import { EntityDetails } from '@/components/entities/entity-details';

import { FingerboardRadiusType, GuitarType } from '../types/specifications';

import { guitarDefinition } from './guitar-definition';

describe('guitar detail content', () => {
  it('shows applicable solid-body specifications and their unknown values', async () => {
    vi.mocked(fetch).mockResolvedValue(
      json({
        ...guitar,
        guitarType: GuitarType.SolidBodyElectric,
        bodyMaterial: { id: 2, name: 'Mahogany' },
        fingerboardRadiusType: FingerboardRadiusType.Compound,
      }),
    );
    renderRoute(
      <EntityDetails entity={guitarDefinition} />,
      '/guitars/7',
      '/guitars/:id',
    );
    await screen.findByRole('heading', { level: 1, name: guitar.name });
    expect(
      screen.getByText('Body material', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('Mahogany');
    expect(
      screen.getByText('Bridge material', { selector: 'dt' })
        .nextElementSibling,
    ).toHaveTextContent('\u2014');
    for (const label of [
      'Fingerboard radius (mm)',
      'Fingerboard end radius (mm)',
    ])
      expect(
        screen.getByText(label, { selector: 'dt' }).nextElementSibling,
      ).toHaveTextContent('\u2014');
    for (const label of [
      'Body construction',
      'Bracing',
      'Top material',
      'Top construction / grade',
      'Back material',
      'Back construction / grade',
      'Sides material',
      'Sides construction / grade',
      'Bridge pin material',
    ])
      expect(screen.queryByText(label, { selector: 'dt' })).toBeNull();
  });

  it.each([
    { radiusType: FingerboardRadiusType.Flat, radius: null },
    { radiusType: FingerboardRadiusType.Constant, radius: 241 },
  ])(
    'shows measurements that apply to the radius classification ($radiusType)',
    async ({ radiusType, radius }) => {
      vi.mocked(fetch).mockResolvedValue(
        json({
          ...guitar,
          fingerboardRadiusType: radiusType,
          fingerboardRadiusMm: radius,
        }),
      );
      renderRoute(
        <EntityDetails entity={guitarDefinition} />,
        '/guitars/7',
        '/guitars/:id',
      );
      await screen.findByRole('heading', { level: 1, name: guitar.name });
      const startingRadius = screen.queryByText('Fingerboard radius (mm)', {
        selector: 'dt',
      });
      if (radius !== null)
        expect(startingRadius?.nextElementSibling).toHaveTextContent(
          String(radius),
        );
      else expect(startingRadius).toBeNull();
      expect(
        screen.queryByText('Fingerboard end radius (mm)', { selector: 'dt' }),
      ).toBeNull();
    },
  );

  it('associates the existing metadata with its labels and preserves description paragraphs', async () => {
    vi.mocked(fetch).mockResolvedValue(
      json({
        ...guitar,
        brand: { id: 2, name: 'Example brand' },
        luthier: { id: 3, name: 'River Workshop' },
        country: { id: 'US', name: 'United States' },
        description: 'First paragraph\n\nSecond paragraph',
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
      ['Brand', 'Example brand (#2)'],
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
      screen.getByRole('link', { name: 'Example brand (#2)' }),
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
