import { importer, midi, model } from '@coderline/alphatab';
import { describe, expect, it, vi } from 'vitest';

import {
  addNotationPercussion,
  applyNotationTempo,
  claimNotationPlayback,
  notationResumeTick,
  releaseNotationPlayback,
} from './notation-playback';

function at<T>(values: T[], index = 0): T {
  const value = values[index];
  if (value === undefined) throw new Error(`Missing synthetic item ${index}`);
  return value;
}

function beat(staff: model.Staff, bar: number, index: number) {
  return at(at(at(staff.bars, bar).voices).beats, index);
}

function generate(score: model.Score) {
  const file = new midi.MidiFile();
  const generator = new midi.MidiFileGenerator(
    score,
    null,
    new midi.AlphaSynthMidiFileHandler(file),
  );
  generator.generate();
  return { file, lookup: generator.tickLookup };
}

function notes(file: midi.MidiFile, channel: number) {
  return file.events
    .filter(
      (event): event is midi.NoteOnEvent =>
        event instanceof midi.NoteOnEvent && event.channel === channel,
    )
    .map((event): [number, number] => [event.tick, event.noteKey]);
}

describe('notation playback', () => {
  it.each([
    { unit: 'quarter' as const, bpm: 60, opening: 100, later: 150 },
    { unit: 'dotted-quarter' as const, bpm: 80, opening: 150, later: 112.5 },
  ])(
    'normalizes native timing for $unit without changing the source or later tempo ratio',
    ({ unit, bpm, opening, later }) => {
      const source = importer.ScoreLoader.loadAlphaTex(
        '. 3.3.4 4.3 5.3 6.3 | 7.3.4 8.3 9.3 10.3',
      );
      at(source.masterBars).tempoAutomations = [
        model.Automation.buildTempoAutomation(false, 0, 145, 2),
      ];
      at(source.masterBars, 1).tempoAutomations = [
        model.Automation.buildTempoAutomation(false, 0, 90, 2),
      ];
      const original = model.JsonConverter.scoreToJson(source);
      const score = model.JsonConverter.jsObjectToScore(
        model.JsonConverter.scoreToJsObject(source),
      );
      applyNotationTempo(score, { unit, bpm });
      const tempos = generate(score).file.events.filter(
        (event): event is midi.TempoChangeEvent =>
          event instanceof midi.TempoChangeEvent,
      );
      expect(tempos.map((event) => event.tick)).toEqual([0, 3840]);
      expect(at(tempos).beatsPerMinute).toBeCloseTo(opening, 3);
      expect(at(tempos, 1).beatsPerMinute).toBeCloseTo(later, 3);
      expect(at(at(score.masterBars).tempoAutomations).isVisible).toBe(false);
      expect(at(at(score.masterBars, 1).tempoAutomations).isVisible).toBe(true);
      expect(model.JsonConverter.scoreToJson(source)).toBe(original);
    },
  );

  it('resumes at the native note onset within the current expanded repeat', () => {
    const score = importer.ScoreLoader.loadAlphaTex(
      '. 3.3.4 4.3 5.3 6.3 | 7.3.4 8.3 9.3 10.3',
    );
    at(score.masterBars).isRepeatStart = true;
    at(score.masterBars, 1).repeatCount = 2;
    score.rebuildRepeatGroups();
    const { file, lookup } = generate(score);
    const tick = notationResumeTick(
      notes(file, 0).map(([tick]) => tick - file.tickShift),
      9100,
    );
    expect(tick).toBe(8640);
    expect(notes(file, 0)).toContainEqual([tick, 59]);
    expect(lookup.getBeatStart(beat(at(at(score.tracks).staves), 0, 1))).toBe(
      960,
    );
  });

  it('keeps the sounded onset through tied beats and rests rather than resuming a silent tie destination', () => {
    const score = importer.ScoreLoader.loadAlphaTex('. 3.3.4 -.3 4.3 r');
    const { file } = generate(score);
    const starts = notes(file, 0).map(([tick]) => tick - file.tickShift);
    expect(notationResumeTick(starts, -1)).toBeNull();
    expect(notationResumeTick(starts, 1400)).toBe(0);
    expect(notationResumeTick(starts, 3400)).toBe(1920);
  });

  it('uses each staff’s native single and double simile sources and deduplicates overlapping voices through repeats', () => {
    const score = importer.ScoreLoader.loadAlphaTex(
      '. 3.3.4 4.3 5.3 6.3 | 7.3.4 8.3 9.3 10.3 | 1.3.1 | 1.3.1 | 1.3.1',
    );
    const staff = at(at(score.tracks).staves);
    beat(staff, 0, 1).text = 'O';
    const slap = at(beat(staff, 1, 2).notes);
    slap.isDead = true;
    at(beat(staff, 1, 3).notes).isDead = true;
    at(beat(staff, 1, 3).notes).isGhost = true;
    at(staff.bars, 2).simileMark = model.SimileMark.FirstOfDouble;
    at(staff.bars, 3).simileMark = model.SimileMark.SecondOfDouble;
    at(staff.bars, 4).simileMark = model.SimileMark.Simple;
    const overlapping = new model.Voice();
    at(staff.bars).addVoice(overlapping);
    for (let i = 0; i < 4; i++) {
      const beat = new model.Beat();
      beat.duration = model.Duration.Quarter;
      beat.text = i === 1 ? 'O' : '';
      overlapping.addBeat(beat);
      const note = new model.Note();
      note.string = 3;
      note.fret = 3;
      beat.addNote(note);
    }
    for (const bar of staff.bars.slice(1)) {
      const empty = new model.Voice();
      bar.addVoice(empty);
      const beat = new model.Beat();
      beat.isEmpty = true;
      empty.addBeat(beat);
    }
    // Restore through the same model path used by the viewer.
    const restored = model.JsonConverter.jsObjectToScore(
      model.JsonConverter.scoreToJsObject(score),
    );
    at(restored.masterBars).isRepeatStart = true;
    at(restored.masterBars, 4).repeatCount = 2;
    restored.rebuildRepeatGroups();
    const { file, lookup } = generate(restored);
    addNotationPercussion(file, restored, lookup, {
      wristThump: true,
      thumbSlap: true,
    });
    expect(notes(file, 9)).toEqual([
      [960, 36],
      [5760, 37],
      [8640, 36],
      [13440, 37],
      [17280, 37],
      [20160, 36],
      [24960, 37],
      [27840, 36],
      [32640, 37],
      [36480, 37],
    ]);
    const normal = notes(file, 0).map(([tick]) => tick);
    for (const [tick, key] of notes(file, 9))
      if (key === 36) expect(normal).toContain(tick);
    expect(
      file.events
        .filter(
          (event): event is midi.NoteOnEvent =>
            event instanceof midi.NoteOnEvent &&
            event.track === restored.tracks.length,
        )
        .map((event) => [event.noteKey, event.noteVelocity]),
    ).toEqual(notes(file, 9).map(([, key]) => [key, key === 36 ? 50 : 100]));
    expect(
      file.events
        .filter(
          (event): event is midi.NoteOffEvent =>
            event instanceof midi.NoteOffEvent && event.channel === 9,
        )
        .map((event) => event.tick),
    ).toEqual(notes(file, 9).map(([tick]) => tick + 120));
  });

  it('resolves simile sources independently for two staves at the same destination', () => {
    const score = importer.ScoreLoader.loadAlphaTex(
      '. 3.3.4 4.3 5.3 6.3 | 1.3.1 | 1.3.1 ' +
        '\\staff 7.3.4 8.3 9.3 10.3 | 3.3.4 4.3 5.3 6.3 | 1.3.1',
    );
    const upper = at(at(score.tracks).staves);
    const lower = at(at(score.tracks).staves, 1);
    beat(upper, 0, 1).text = 'O';
    at(upper.bars, 1).simileMark = model.SimileMark.Simple;
    at(upper.bars, 2).simileMark = model.SimileMark.Simple;
    beat(lower, 1, 2).text = 'O';
    at(lower.bars, 2).simileMark = model.SimileMark.Simple;
    const { file, lookup } = generate(score);
    addNotationPercussion(file, score, lookup, {
      wristThump: true,
      thumbSlap: true,
    });
    expect(notes(file, 9)).toEqual([
      [960, 36],
      [4800, 36],
      [5760, 36],
      [8640, 36],
      [9600, 36],
    ]);
  });

  it('keeps native swung source offsets at the destination simile occurrence', () => {
    const score = importer.ScoreLoader.loadAlphaTex(
      '. 3.3.8 4.3 5.3 6.3 7.3 8.3 9.3 10.3 | 1.3.1',
    );
    const staff = at(at(score.tracks).staves);
    beat(staff, 0, 1).text = 'O';
    at(score.masterBars).tripletFeel = model.TripletFeel.Triplet8th;
    at(staff.bars, 1).simileMark = model.SimileMark.Simple;
    const { file, lookup } = generate(score);
    addNotationPercussion(file, score, lookup, {
      wristThump: true,
      thumbSlap: true,
    });
    const native = notes(file, 0)
      .filter(([, key]) => key === 59)
      .map(([tick]) => [tick, 36]);
    expect(native).toEqual([
      [640, 36],
      [4480, 36],
    ]);
    expect(notes(file, 9)).toEqual(native);
  });

  it('does not pause another page’s score and stale releases cannot remove the current owner', () => {
    const first = { pause: vi.fn() };
    const second = { pause: vi.fn() };
    const otherPage = document.implementation.createHTMLDocument();
    type Renderer = Parameters<typeof claimNotationPlayback>[0];
    claimNotationPlayback(first as unknown as Renderer, document);
    claimNotationPlayback(second as unknown as Renderer, otherPage);
    expect(first.pause).not.toHaveBeenCalled();
    claimNotationPlayback(second as unknown as Renderer, document);
    expect(first.pause).toHaveBeenCalledOnce();
    releaseNotationPlayback(first as unknown as Renderer, document);
    claimNotationPlayback(first as unknown as Renderer, document);
    expect(second.pause).toHaveBeenCalledOnce();
    releaseNotationPlayback(first as unknown as Renderer, document);
    releaseNotationPlayback(second as unknown as Renderer, otherPage);
  });
});
