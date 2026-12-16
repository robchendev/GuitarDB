import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MarkdownBody } from './markdown-body';
import { youtubeVideoId } from './youtube';

describe('MarkdownBody', () => {
  it('renders text on both sides of captioned inline video blocks', () => {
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
    rerender(<MarkdownBody body={`${body}\n\nMore practice.`} />);
    expect(screen.getByTitle('Practice slowly')).toBe(player);
  });

  it('keeps ordinary code fences as code and supports captionless video', () => {
    render(
      <MarkdownBody
        body={
          '```text\nExample\n```\n\n```youtube\nhttps://www.youtube.com/watch?v=abcdefghijk\n```'
        }
      />,
    );
    expect(screen.getByText('Example')).toHaveProperty('tagName', 'CODE');
    expect(screen.getByTitle('YouTube video')).toBeInTheDocument();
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
