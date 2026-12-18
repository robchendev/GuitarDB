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
import { NotationSource } from './notation-source';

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
      error={undefined}
      maxLength={100_000}
    />
  );
}

it('preserves typed multiline Markdown while editing the body', async () => {
  const user = userEvent.setup();
  const { container, rerender } = render(<Editor />);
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
  const notation =
    '\uFEFFIntro. 🎸\r\n\r\n```tab\r\nwrist-thump: enabled\r\nstretch-force: 0.75\r\n---\r\n\\title "Étude 🎸" . 0.6.4\r\n```';
  rerender(
    <NotationSource
      value={notation}
      textarea={{ current: null }}
      diagnostics={[]}
    >
      {null}
    </NotationSource>,
  );
  await waitFor(() =>
    expect(
      [...container.querySelectorAll('pre span')].map(
        (token) => token.textContent,
      ),
    ).toEqual(
      expect.arrayContaining([
        'wrist-thump',
        'stretch-force',
        '\\title',
        '"Étude 🎸"',
        '0',
      ]),
    ),
  );
  expect(container.querySelector('pre')?.textContent).toBe(notation);
});

it('imports locally at the retained selection without losing edits made during import', async () => {
  const user = userEvent.setup();
  const { promise, resolve } = deferred<typeof score>();
  vi.mocked(importNotation).mockReturnValueOnce(promise);
  render(
    <Editor initial={'First.\r\n\r\nKeep this.\r\n\r\nOther words.\r\n'} />,
  );
  const body = screen.getByRole<HTMLTextAreaElement>('textbox', {
    name: 'Body (markdown supported)',
  });
  body.focus();
  body.setSelectionRange(13, 17);
  await user.upload(
    screen.getByLabelText(picker),
    new File(['score'], 'score.gp'),
  );
  expect(screen.getByRole('status')).toHaveTextContent('Importing notation...');
  fireEvent.change(body, {
    target: { value: 'First.\n\nKeep this.\n\nOther sentences.\n' },
  });
  fireEvent.change(body, {
    target: { value: 'New First.\n\nKeep this.\n\nOther sentences.\n' },
  });
  await act(async () => {
    resolve(score);
    await Promise.resolve();
  });
  await waitFor(() =>
    expect(body.value).toBe(
      'New First.\n\nKeep \n\n```tab\n---\n. 3.3.4\n```\n\n.\n\nOther sentences.\n',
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
