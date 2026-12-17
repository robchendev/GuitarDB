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

import { deferred } from '@/testing/fixtures';

import { MarkdownEditor } from './markdown-editor';
import { importNotation } from './notation-import';

vi.mock('./notation-import', () => ({ importNotation: vi.fn() }));

const score = '. 3.3.4';
const picker = 'Tab file (.gp, .gpx, .gp5, .gp4, .gp3, .xml, .musicxml, .mxl)';

beforeEach(() => {
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    value: vi.fn((_command: string, _showUi: boolean, text: string) => {
      const input = document.activeElement;
      if (!(input instanceof HTMLTextAreaElement)) return false;
      input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
      fireEvent.input(input, { inputType: 'insertText', data: text });
      return true;
    }),
  });
});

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

it('imports locally at the retained selection without losing edits made during import', async () => {
  const user = userEvent.setup();
  const { promise, resolve } = deferred<typeof score>();
  vi.mocked(importNotation).mockReturnValueOnce(promise);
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
  await waitFor(() =>
    expect(body.value).toBe(
      'New Before. \n\n```tab\n---\n. 3.3.4\n```\n\n After. closing',
    ),
  );
  expect(body).toHaveFocus();
  expect(importNotation).toHaveBeenCalledTimes(1);
});

it('preserves the body on rejected drops and import errors, then inserts a corrected drop at the selection', async () => {
  vi.mocked(importNotation)
    .mockRejectedValueOnce(new Error('Choose a Guitar Pro or MusicXML file.'))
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
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Choose a Guitar Pro or MusicXML file.',
  );
  expect(body).toHaveValue('Before.After.');
  expect(importNotation).toHaveBeenCalledTimes(1);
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
  await waitFor(() =>
    expect(body.value).toBe('Before.\n\n```tab\n---\n. 3.3.4\n```\n\nAfter.'),
  );
  expect(importNotation).toHaveBeenCalledTimes(3);
});
