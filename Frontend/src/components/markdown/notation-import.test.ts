import { exporter, importer, model } from '@coderline/alphatab';
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it, vi } from 'vitest';

import { importNotation } from './notation-import';
import { tutorialProseLength } from './notation-references';

function file(bytes: Uint8Array, name: string) {
  const source = new File([], name);
  Object.defineProperties(source, {
    size: { value: bytes.byteLength },
    arrayBuffer: { value: () => Promise.resolve(bytes.slice().buffer) },
  });
  return source;
}

describe('local notation import', () => {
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
    const restored = model.JsonConverter.jsObjectToScore(result.score);
    const staff = restored.tracks[0]?.staves[0];
    expect(staff?.showStandardNotation).toBe(true);
    expect(staff?.showTablature).toBe(false);
    expect(staff?.standardNotationLineCount).toBe(5);
    expect(staff?.tuning).toHaveLength(6);
  });

  it('strips score-wide instructions and cover data but preserves section text, lyrics and beat directions without network writes', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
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
    const restored = model.JsonConverter.jsObjectToScore(result.score);
    expect(restored.title).toBe('');
    expect(restored.instructions).toBe('');
    expect(restored.notices).toBe('');
    expect(restored.masterBars[0]?.section?.text).toBe('Keep section');
    const restoredBeat =
      restored.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats[0];
    expect(restoredBeat?.text).toBe('O X keep direction');
    expect(restoredBeat?.lyrics).toEqual(['Keep lyric']);
    expect(fetch).not.toHaveBeenCalled();
  });
});

it.each([
  ['```tab\nid: 11111111-1111-1111-1111-111111111111\n```', 0],
  ['```Tab\r\nid: 11111111-1111-1111-1111-111111111111\r\n```', 0],
  ['> ```tab\n> id: 11111111-1111-1111-1111-111111111111\n> ```', 2],
  ['```tab\nid: not-an-id\n```', 24],
] as const)(
  'uses recognized CommonMark fences for prose length: %s',
  (body, expected) => {
    expect(tutorialProseLength(body)).toBe(expected);
  },
);
