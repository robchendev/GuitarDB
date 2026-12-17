import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MarkdownBody } from './markdown-body';
import { youtubeVideoId } from './youtube';

vi.mock('./notation-block', () => ({
  NotationBlock: ({ id, options }: { id: string; options: unknown }) => (
    <figure aria-label={`Notation ${id}`}>{JSON.stringify(options)}</figure>
  ),
}));

describe('MarkdownBody', () => {
  it('keeps ID fences routed through the lazy notation renderer with their options', async () => {
    const id = '11111111-1111-1111-1111-111111111111';
    render(
      <MarkdownBody
        body={`Before notation.\n\n\`\`\`Tab\nid: ${id}\nwrist-thump: enabled\nthumb-slap: disabled\n\`\`\`\n\nAfter notation.`}
      />,
    );
    expect(
      await screen.findByRole('figure', { name: `Notation ${id}` }),
    ).toHaveTextContent('{"wristThump":true,"thumbSlap":false}');
    expect(screen.getByText('Before notation.')).toBeInTheDocument();
    expect(screen.getByText('After notation.')).toBeInTheDocument();
  });

  it('recognizes mixed-case legacy video fences', () => {
    render(
      <MarkdownBody
        body={
          '```YouTube\nhttps://www.youtube.com/watch?v=abcdefghijk\nPractice slowly\n```'
        }
      />,
    );
    expect(screen.getByTitle('Practice slowly')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
    expect(screen.getByText('Practice slowly')).toHaveProperty(
      'tagName',
      'FIGCAPTION',
    );
  });

  it('renders captioned video, formatted text and HTTPS images', () => {
    const body =
      'Before **practice**.\n\n```youtube\nhttps://youtu.be/abcdefghijk\nPractice slowly\n```\n\nAfter practice.\n\n![Fingering](https://example.com/fingering.png)';
    const { rerender } = render(<MarkdownBody body={body} />);
    const player = screen.getByTitle('Practice slowly');
    expect(screen.getByText('practice')).toHaveProperty('tagName', 'STRONG');
    expect(screen.getByTitle('Practice slowly')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
    expect(screen.getByText('Practice slowly')).toHaveProperty(
      'tagName',
      'FIGCAPTION',
    );
    expect(screen.getByText('After practice.')).toBeInTheDocument();
    expect(screen.getByAltText('Fingering')).toHaveAttribute(
      'src',
      'https://example.com/fingering.png',
    );
    expect(screen.getByText('Fingering')).toHaveProperty(
      'tagName',
      'FIGCAPTION',
    );
    rerender(<MarkdownBody body={`${body}\n\nMore practice.`} />);
    expect(screen.getByTitle('Practice slowly')).toBe(player);
  });

  it('embeds standalone YouTube links while preserving inline media, ordinary links and escaped code', () => {
    const { container } = render(
      <MarkdownBody
        body={
          '```text\nExample\n```\n\nhttps://youtu.be/abcdefghijk\n\n<https://youtu.be/abcdefghijk>\n\n[Practice](https://youtu.be/abcdefghijk)\n\nSee [this video](https://youtu.be/abcdefghijk) during practice.\n\nInline ![Hand](https://example.com/hand.png) photo.\n\n[Ordinary](https://example.com/video)\n\n![Unsafe](http://example.com/unsafe.png)\n\n<script>alert(1)</script>'
        }
      />,
    );
    expect(screen.getByText('Example')).toHaveProperty('tagName', 'CODE');
    expect(screen.getAllByTitle('YouTube video')).toHaveLength(2);
    expect(screen.getByTitle('Practice')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
    expect(screen.getByText('Practice')).toHaveProperty(
      'tagName',
      'FIGCAPTION',
    );
    expect(screen.getByRole('link', { name: 'this video' })).toHaveAttribute(
      'href',
      'https://youtu.be/abcdefghijk',
    );
    expect(screen.getByRole('link', { name: 'Ordinary' })).toHaveAttribute(
      'href',
      'https://example.com/video',
    );
    expect(screen.getByAltText('Hand').parentElement).toHaveProperty(
      'tagName',
      'P',
    );
    expect(container.querySelector('p figure')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(screen.queryByAltText('Unsafe')).toBeNull();
    expect(youtubeVideoId('https://www.youtube.com/shorts/abcdefghijk')).toBe(
      'abcdefghijk',
    );
    expect(
      youtubeVideoId('https://example.com/watch?v=abcdefghijk'),
    ).toBeNull();
    expect(youtubeVideoId('http://youtu.be/abcdefghijk')).toBeNull();
    expect(youtubeVideoId('https://youtu.be/short')).toBeNull();
  });
});
