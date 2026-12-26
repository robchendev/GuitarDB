import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WebsiteLinks } from './website-links';
import { websitesField } from './websites-field';

describe('WebsiteLinks', () => {
  it('renders ordered clickable external links with safe attributes', () => {
    render(
      <WebsiteLinks
        websites={['https://primary.example.test', 'https://twitch.tv/maker']}
      />,
    );
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'https://primary.example.test',
      'https://twitch.tv/maker',
    ]);
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('renders invalid stored URLs as plain text fallback', () => {
    render(<WebsiteLinks websites={['javascript:alert(1)']} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('javascript:alert(1) (invalid URL)')).toBeVisible();
  });

  it('returns empty output when there are no websites', () => {
    const { container } = render(<WebsiteLinks websites={[]} />);
    expect(container).toBeEmptyDOMElement();
    const field = websitesField<{ websites: string[] }>('Websites');
    expect(field.value({ websites: [] })).toBeNull();
  });

  it('marks removed items on before side and added items on after side', () => {
    const before = [
      'https://kept.example.test',
      'https://removed.example.test',
    ];
    const after = ['https://kept.example.test', 'https://added.example.test'];

    const { rerender } = render(
      <WebsiteLinks
        websites={before}
        comparison={{ websites: after, side: 'before' }}
      />,
    );
    expect(
      screen.getByRole('link', { name: 'https://removed.example.test' })
        .parentElement,
    ).toHaveAttribute('data-change', 'removed');
    expect(
      screen.getByRole('link', { name: 'https://kept.example.test' })
        .parentElement,
    ).not.toHaveAttribute('data-change');

    rerender(
      <WebsiteLinks
        websites={after}
        comparison={{ websites: before, side: 'after' }}
      />,
    );
    expect(
      screen.getByRole('link', { name: 'https://added.example.test' })
        .parentElement,
    ).toHaveAttribute('data-change', 'added');
    expect(
      screen.getByRole('link', { name: 'https://kept.example.test' })
        .parentElement,
    ).not.toHaveAttribute('data-change');
  });
});
