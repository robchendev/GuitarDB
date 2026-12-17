import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';

import { MarkdownEditor } from './markdown-editor';
import { uploadNotation } from './notation-api';

vi.mock('./notation-api', () => ({ uploadNotation: vi.fn() }));
beforeEach(() => vi.clearAllMocks());

const score = {
  id: '00000000-0000-4000-8000-000000000001',
  formatVersion: 1 as const,
  barCount: 1,
  noteCount: 1,
  trackCount: 1,
};
const picker = 'Tab file (.gp, .gp3, .gp4, .gp5, .gpx, .xml, .musicxml, .mxl)';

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
  await user.click(screen.getByRole('tab', { name: 'Editor' }));
  expect(body).toHaveValue('Intro text.\n\nClosing text.');
});

it('inserts the uploaded Tab at the retained selection without losing edits made during import', async () => {
  const user = userEvent.setup();
  let resolve!: (value: typeof score) => void;
  vi.mocked(uploadNotation).mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  render(<Editor initial="Before. selected After." />);
  const body = screen.getByRole<HTMLTextAreaElement>('textbox', {
    name: 'Body (markdown supported)',
  });
  body.focus();
  body.setSelectionRange(8, 16);
  await user.upload(
    screen.getByLabelText(picker),
    new File(['score'], 'score.gp'),
  );
  expect(screen.getByRole('status')).toHaveTextContent('Importing notation...');
  fireEvent.change(body, { target: { value: 'New Before. selected After.' } });
  fireEvent.change(body, {
    target: { value: 'New Before. selected After. closing' },
  });
  await act(async () => {
    resolve(score);
    await Promise.resolve();
  });
  expect(body).toHaveValue(
    `New Before. \n\n\`\`\`tab\nid: ${score.id}\nwrist-thump: disabled\nthumb-slap: disabled\n\`\`\`\n\n After. closing`,
  );
  expect(body).toHaveFocus();
  expect(uploadNotation).toHaveBeenCalledTimes(1);
});

it('preserves the body on rejected drops and import errors, then inserts a corrected drop at the selection', async () => {
  vi.mocked(uploadNotation)
    .mockRejectedValueOnce(new Error('Import rejected.'))
    .mockResolvedValueOnce(score);
  render(<Editor initial="Before.After." />);
  const body = screen.getByRole<HTMLTextAreaElement>('textbox', {
    name: 'Body (markdown supported)',
  });
  body.setSelectionRange(7, 7);
  fireEvent.drop(body, {
    dataTransfer: { types: ['Files'], files: [new File(['bad'], 'score.exe')] },
  });
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Choose a Guitar Pro or MusicXML file.',
  );
  expect(body).toHaveValue('Before.After.');
  expect(uploadNotation).not.toHaveBeenCalled();
  fireEvent.drop(body, {
    dataTransfer: { types: ['Files'], files: [new File(['bad'], 'score.gp')] },
  });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Import rejected.',
  );
  expect(body).toHaveValue('Before.After.');
  fireEvent.drop(body, {
    dataTransfer: {
      types: ['Files'],
      files: [new File(['score'], 'score.musicxml')],
    },
  });
  await waitFor(() => expect(body.value).toContain(score.id));
  expect(body.value).toBe(
    `Before.\n\n\`\`\`tab\nid: ${score.id}\nwrist-thump: disabled\nthumb-slap: disabled\n\`\`\`\n\nAfter.`,
  );
  expect(uploadNotation).toHaveBeenCalledTimes(2);
});
