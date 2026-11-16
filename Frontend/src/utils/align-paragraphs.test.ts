import { describe, expect, it } from 'vitest';

import { alignParagraphs } from './align-paragraphs';

describe('paragraph comparison alignment', () => {
  it.each([
    [
      'first\nlast',
      'first\ninserted\nlast',
      [
        ['first', 'first'],
        ['', 'inserted'],
        ['last', 'last'],
      ],
    ],
    [
      'first\nremoved\nlast',
      'first\nlast',
      [
        ['first', 'first'],
        ['removed', ''],
        ['last', 'last'],
      ],
    ],
    [
      'first\nold\nlast',
      'first\nnew\nextra\nlast',
      [
        ['first', 'first'],
        ['old', 'new'],
        ['', 'extra'],
        ['last', 'last'],
      ],
    ],
    [
      'same\r\nparagraph',
      'same\nparagraph',
      [
        ['same', 'same'],
        ['paragraph', 'paragraph'],
      ],
    ],
    [
      'unchanged\n\nparagraph',
      'unchanged\n\nparagraph',
      [
        ['unchanged', 'unchanged'],
        ['', ''],
        ['paragraph', 'paragraph'],
      ],
    ],
    ['', 'added', [['', 'added']]],
    ['removed', '', [['removed', '']]],
  ])(
    'aligns meaningful insertions, deletions and replacements %#',
    (before, after, expected) => {
      expect(alignParagraphs(before, after)).toEqual(expected);
    },
  );
});
