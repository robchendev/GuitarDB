import { expect, it } from 'vitest';

import type { LocalNotation } from '@/components/markdown/notation-local';
import { tutorialInputSchema } from '../types/tutorial';

import { tutorialSaveOptions } from './tutorial-save-options';

const id = '11111111-1111-1111-1111-111111111111';
const fence = `\`\`\`tab\nid: ${id}\n\`\`\``;
const controller = new AbortController();
const progress = () => {};
const local: LocalNotation = {
  file: new File(['synthetic'], 'synthetic.musicxml'),
  notation: {
    version: 1,
    engine: 'alphatab-1.9.0',
    score: { masterbars: [{}], tracks: [{}] },
  },
};

it('sends only referenced unsaved original files with revision data, retaining them for retry', () => {
  const imports = new Map([
    [id, local],
    ['22222222-2222-2222-2222-222222222222', local],
  ]);
  const input = {
    body: `${fence}\n\n${fence}`,
    rowVersion: 42,
    comment: 'Keep exact body.',
  };
  const first = tutorialSaveOptions(
    input,
    imports,
    progress,
    controller.signal,
  );
  expect(first.ids).toEqual([id]);
  const form = first.options.body;
  expect(form).toBeInstanceOf(FormData);
  if (!(form instanceof FormData)) throw new Error('Missing multipart form.');
  expect(form.get('input')).toBe(JSON.stringify(input));
  expect(form.get(id)).toBe(local.file);
  expect([...form.keys()]).toEqual(['input', id]);
  expect(
    tutorialSaveOptions(input, imports, progress, controller.signal).ids,
  ).toEqual([id]);
  expect(local.saved).toBeUndefined();
  const saved = new Map([[id, { ...local, saved: true }]]);
  expect(
    tutorialSaveOptions(input, saved, progress, controller.signal).options.body,
  ).toBe(JSON.stringify(input));
});

it('accepts 100000 prose characters plus valid fences and enforces the raw budget independently', () => {
  const input = {
    name: 'Tutorial',
    body: 'a'.repeat(99_998) + '\n\n' + fence,
    tagIds: [],
    comment: 'Summary',
  };
  expect(tutorialInputSchema.safeParse(input).success).toBe(true);
  expect(
    tutorialInputSchema.safeParse({ ...input, body: 'a' + input.body }).success,
  ).toBe(false);
  expect(
    tutorialInputSchema.safeParse({
      ...input,
      body: input.body.replace('tab\n', 'text\n'),
    }).success,
  ).toBe(false);
  const padding = ' '.repeat(120_000 - input.body.length);
  const boundary = input.body.replace('id:', padding + 'id:');
  expect(
    tutorialInputSchema.safeParse({ ...input, body: boundary }).success,
  ).toBe(true);
  expect(
    tutorialInputSchema.safeParse({
      ...input,
      body: boundary.replace('id:', ' id:'),
    }).success,
  ).toBe(false);
});
