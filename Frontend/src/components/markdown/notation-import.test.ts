import { exporter, importer, model } from '@coderline/alphatab';
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import {
  importNotation,
  parseNotationSource,
  notationOpeningBpm,
} from './notation-import';
import { parseNotationFence } from './notation-options';
import { tutorialNotation, inspectTutorialNotation } from './notation-markdown';

function file(bytes: Uint8Array, name: string) {
  const source = new File([], name);
  Object.defineProperties(source, {
    size: { value: bytes.byteLength },
    arrayBuffer: { value: () => Promise.resolve(bytes.slice().buffer) },
  });
  return source;
}

describe('local notation import', () => {
  it('rejects invalid fences and native source before publication, and accepts repaired notation', async () => {
    for (const [body, expected] of [
      ['Ordinary tutorial prose.', null],
      ['```tab\nid: missing\n```', 'Invalid tab'],
      ['```tab\n---\n. 3.3.4 | \\unknown\n```', 'Invalid tab'],
      ['```tab\n---\n\\ro 0.6.1 | \\rc 100000000 0.6.1\n```', 'Invalid tab'],
      [
        '```tab\n---\n\\ro 0.6.1 | \\ro 0.6.1 | \\rc 200 0.6.1 | \\rc 200 0.6.1\n```',
        'Invalid tab',
      ],
      [
        '```tab\n---\n\\ro 0.6.64 *256 | \\rc 100 0.6.64 *256\n```',
        'Invalid tab',
      ],
      ['```tab\n---\n\\ro 0.6.1 | \\rc 2 0.6.1\n```', null],
      ['```tab\n---\n. 3.3.4 4.3.4\n```', null],
    ] as const) {
      const result = await inspectTutorialNotation(tutorialNotation(body));
      expect(result.error).toBe(expected);
    }
    const body =
      '\uFEFF😀 Intro\r\n\r\n```tab\r\n---\r\n\\title "😀" . 3.3.4 | \\unknown\r\n```\r\n\r\n```tab\n---\n. 4.3.4\n```';
    const result = await inspectTutorialNotation(tutorialNotation(body));
    expect(result.error).toBe('Invalid tab');
    expect(result.diagnostics).toHaveLength(1);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.message).toContain('unknown');
    expect(diagnostic && body.slice(diagnostic.start, diagnostic.end)).toBe(
      '\\unknown',
    );
  });

  it('imports MXL root files without an extension and restores original standard staff roles and line counts', async () => {
    const xml = `<score-partwise version="4.0">
      <part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list>
      <part id="P1"><measure number="1"><attributes><divisions>1</divisions>
        <clef><sign>G</sign><line>2</line></clef>
        <staff-details><staff-lines>5</staff-lines>
          <staff-tuning line="6"><tuning-step>E</tuning-step><tuning-octave>2</tuning-octave></staff-tuning>
        </staff-details></attributes>
        <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>
      </measure></part></score-partwise>`;
    const archive = zipSync({
      'META-INF/container.xml': new Uint8Array(
        strToU8(
          '<c:container xmlns:c="urn:musicxml"><c:rootfiles><c:rootfile full-path="score"/></c:rootfiles></c:container>',
        ),
      ),
      score: new Uint8Array(strToU8(xml)),
    });
    const result = await importNotation(file(archive, 'synthetic.mxl'));
    const restored = await parseNotationSource(result);
    const staff = restored.tracks[0]?.staves[0];
    expect(staff?.showStandardNotation).toBe(true);
    expect(staff?.showTablature).toBe(false);
    expect(staff?.standardNotationLineCount).toBe(5);
    expect(staff?.bars[0]?.voices[0]?.beats[0]?.notes[0]?.realValue).toBe(60);
  });

  it('strips score-wide instructions and cover data but preserves section text, lyrics and beat directions without network writes', async () => {
    const score = importer.ScoreLoader.loadAlphaTex('0.1.4 2.1.4');
    score.title = 'Cover title';
    score.instructions = 'File instructions';
    score.notices = 'File notices';
    const first = score.masterBars[0];
    const beat = score.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats[0];
    if (!first || !beat) throw new Error('Synthetic score was not created.');
    first.section = new model.Section();
    first.section.text = 'Keep section';
    beat.text = 'O X keep direction';
    beat.lyrics = ['Keep lyric'];
    const bytes = new exporter.Gp7Exporter().export(score);
    const result = await importNotation(file(bytes, 'synthetic.gp'));
    const restored = await parseNotationSource(result);
    expect(restored.title).toBe('');
    expect(restored.instructions).toBe('');
    expect(restored.notices).toBe('');
    expect(restored.masterBars[0]?.section?.text).toBe('Keep section');
    const restoredBeat =
      restored.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats[0];
    expect(restoredBeat?.text).toBe('O X keep direction');
    expect(restoredBeat?.lyrics).toEqual(['Keep lyric']);
    expect(fetch).not.toHaveBeenCalled();
    first.isRepeatStart = true;
    first.repeatCount = 100000000;
    score.rebuildRepeatGroups();
    await expect(
      importNotation(
        file(new exporter.Gp7Exporter().export(score), 'repeat.gp'),
      ),
    ).rejects.toThrow('The score exceeds the supported notation complexity.');
  });
});

it.each([
  ['```tab\n---\n. 3.3.4\n```', 0],
  ['```tab\r\n---\r\n. 3.3.4\r\n```', 0],
  ['```tab\n---\n\\tempo 80 . 3.3.4\n```', 0],
] as const)(
  'uses recognized CommonMark fences for prose length: %s',
  (body, expected) => {
    expect(tutorialNotation(body).proseLength).toBe(expected);
  },
);

it.each([
  ['. 3.3.4', 60],
  ['\\tempo 20 . 3.3.4', 20],
  ['\\tempo (120 hide) . 3.3.4', 120],
  ['\\tempo 600 "Fast" . 3.3.4', 600],
  ['. 3.3.4{tempo 80} 4.3.4', 80],
  ['\\ts 6 8 . 3.3.8 4.3 5.3 | \\tempo 90 6.3.8', 60],
])(
  'uses native opening tempo without changing source: %s',
  async (source, bpm) => {
    const body = `\`\`\`tab\n---\n${source}\n\`\`\``;
    const parsed = parseNotationFence(body);
    expect(parsed?.source).toBe(source);
    expect(notationOpeningBpm(await parseNotationSource(source))).toBe(bpm);
  },
);

it.each(['\\tempo 19', '\\tempo (601 hide)'])(
  'blocks unsupported starting BPM: %s',
  async (tempo) => {
    await expect(parseNotationSource(`${tempo} . 3.3.4`)).rejects.toThrow(
      'Invalid alphaTex (see help TODO)',
    );
  },
);

it.each([
  '```Tab\n---\n. 3.3.4\n```',
  '```tab extra\n---\n. 3.3.4\n```',
  '````tab\n---\n. 3.3.4\n````',
  '```tab\n\n---\n. 3.3.4\n```',
  '```tab\nid: 11111111-1111-1111-1111-111111111111\n---\n. 3.3.4\n```',
  '```tab\n ---\n. 3.3.4\n```',
  '```tab\ntempo: quarter = 60\n---\n. 3.3.4\n```',
])('keeps invalid wrappers in prose and reports the error: %s', (body) => {
  expect(tutorialNotation(body)).toMatchObject({
    proseLength: body.length,
    error: 'Invalid tab',
  });
});

it('preserves source CRLF and whitespace while enforcing independent source budgets', () => {
  const source = '  . 3.3.4\r\n  4.3.4\r\n\r\n';
  expect(
    parseNotationFence(`\`\`\`tab\r\n---\r\n${source}\r\n\`\`\``)?.source,
  ).toBe(source);
  const body = `\uFEFFIntro.\r\n\r\n\`\`\`tab\r\n---\r\n${source}\r\n\`\`\``;
  expect(tutorialNotation(body)).toMatchObject({
    sources: [{ source, start: body.indexOf(source) }],
    proseLength: body.indexOf('```tab'),
    error: null,
  });
  const block = `\`\`\`tab\n---\n${'. 3.3.4'.padEnd(2_500)}\n\`\`\``;
  expect(tutorialNotation(block)).toMatchObject({
    proseLength: 0,
    error: null,
  });
  const aggregate = Array(4).fill(block).join('\n\n');
  expect(tutorialNotation(aggregate)).toMatchObject({
    proseLength: 6,
    error: null,
  });
  const tooLarge = aggregate.replace('. 3.3.4', '.  3.3.4');
  expect(tutorialNotation(tooLarge)).toMatchObject({
    proseLength: 6,
    error: 'Notation source exceeds 10000 characters.',
  });
});
