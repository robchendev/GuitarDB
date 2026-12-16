import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { MarkdownEditor } from './markdown-editor';

function Editor({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <MarkdownEditor
      value={value}
      onChange={setValue}
      onBlur={() => {}}
      name="body"
      inputRef={() => {}}
      maxLength={100_000}
    />
  );
}

it('preserves typed multiline Markdown while editing the body', async () => {
  const user = userEvent.setup();
  render(<Editor />);
  const body = screen.getByRole('textbox', {
    name: 'Body (markdown supported)',
  });
  await user.type(body, 'Intro text.{Enter}{Enter}Closing text.');
  expect(body).toHaveValue('Intro text.\n\nClosing text.');
  await user.click(screen.getByText('Preview'));
  expect(screen.getByText('Intro text.')).toBeVisible();
  expect(screen.getByText('Closing text.')).toBeVisible();
});

it('inserts captioned video and an image at the body selection while preserving surrounding Markdown', async () => {
  const user = userEvent.setup();
  render(<Editor initial="Before. selected After." />);
  const body = screen.getByRole<HTMLTextAreaElement>('textbox', {
    name: 'Body (markdown supported)',
  });
  body.focus();
  body.setSelectionRange(8, 16);
  await user.click(screen.getByText('Insert media'));
  await user.type(
    screen.getByRole('textbox', { name: 'YouTube URL' }),
    'https://youtu.be/abcdefghijk',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Caption' }),
    'Right hand',
  );
  await user.click(screen.getByRole('button', { name: 'Insert video' }));
  expect(body).toHaveValue(
    'Before. \n\n```youtube\nhttps://www.youtube.com/watch?v=abcdefghijk\nRight hand\n```\n\n After.',
  );
  expect(body).toHaveFocus();
  const videoEnd = body.selectionStart;

  await user.type(
    screen.getByRole('textbox', { name: 'Image URL' }),
    'https://example.com/fingering.png',
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Alternative text' }), {
    target: { value: 'Fingering [example]' },
  });
  await user.click(screen.getByRole('button', { name: 'Insert image' }));
  expect(body.value.slice(0, videoEnd)).toContain('Right hand\n```\n\n');
  expect(body.value).toContain(
    '![Fingering \\[example\\]](<https://example.com/fingering.png>)',
  );
  expect(body.value).toMatch(/^Before\. [\s\S]* After\.$/);
  await user.click(screen.getByText('Preview'));
  expect(screen.getByTitle('Right hand')).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/abcdefghijk',
  );
  expect(screen.getByAltText('Fingering [example]')).toHaveAttribute(
    'src',
    'https://example.com/fingering.png',
  );
  expect(screen.getByText('After.')).toBeVisible();
});

it('shows invalid media fields without changing the body, then accepts corrected inputs', async () => {
  const user = userEvent.setup();
  render(<Editor initial="Keep this text." />);
  await user.click(screen.getByText('Insert media'));
  await user.type(
    screen.getByRole('textbox', { name: 'YouTube URL' }),
    'https://example.com/video',
  );
  await user.click(screen.getByRole('button', { name: 'Insert video' }));
  expect(screen.getByText('Invalid YouTube URL.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Insert image' }));
  expect(screen.getByText('Invalid HTTPS image URL.')).toBeVisible();
  expect(screen.getByText('Alternative text is required.')).toBeVisible();
  expect(
    screen.getByRole('textbox', { name: 'Body (markdown supported)' }),
  ).toHaveValue('Keep this text.');
  fireEvent.change(screen.getByRole('textbox', { name: 'Image URL' }), {
    target: { value: 'https://example.com/diagram.png' },
  });
  await user.type(
    screen.getByRole('textbox', { name: 'Alternative text' }),
    'Chord diagram',
  );
  await user.click(screen.getByRole('button', { name: 'Insert image' }));
  await user.click(screen.getByText('Preview'));
  expect(screen.getByAltText('Chord diagram')).toBeVisible();
  expect(screen.getByText('Keep this text.')).toBeVisible();
});
