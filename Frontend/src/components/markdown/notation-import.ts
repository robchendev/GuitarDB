import type { model } from '@coderline/alphatab';
import { unzipSync } from 'fflate';

import { maxNotationSourceLength } from './notation-options';

const maxUpload = 8 * 1024 * 1024;
const maxExpanded = 32 * 1024 * 1024;

export type NotationDiagnostic = {
  start: number;
  end: number;
  message: string;
};

export class NotationParseError extends Error {
  constructor(readonly diagnostics: NotationDiagnostic[]) {
    super('Invalid alphaTex (see help TODO)');
  }
}

export function notationOpeningBpm(score: model.Score) {
  return (
    score.masterBars[0]?.tempoAutomations
      .filter((automation) => automation.ratioPosition === 0)
      .at(-1)?.value ?? 60
  );
}

function xmlDocument(bytes: Uint8Array) {
  const document = new DOMParser().parseFromString(
    new TextDecoder().decode(bytes),
    'application/xml',
  );
  if (document.querySelector('parsererror'))
    throw new Error('The MusicXML score could not be read.');
  return document;
}

function children(element: Element, name: string) {
  return [...element.children].filter((child) => child.localName === name);
}

function number(value: string) {
  const result = Number(value);
  if (!/^\d+$/.test(value) || result < 1 || result > 16)
    throw new Error('The MusicXML staff numbering is not supported.');
  return result;
}

function adaptMusicXml(data: Uint8Array) {
  const document = xmlDocument(data);
  const root = document.documentElement;
  if (root.localName !== 'score-partwise')
    throw new Error('Only partwise MusicXML scores are currently supported.');
  const roles = children(root, 'part-list')
    .flatMap((list) => children(list, 'score-part'))
    .map((entry) => {
      const part = children(root, 'part').find(
        (candidate) =>
          candidate.getAttribute('id') === entry.getAttribute('id'),
      );
      if (!part) throw new Error('A MusicXML part is missing.');
      const attributes = children(part, 'measure').flatMap((measure) =>
        children(measure, 'attributes'),
      );
      const count = Math.max(
        1,
        ...attributes.flatMap((attribute) =>
          children(attribute, 'staves').map((staff) =>
            number(staff.textContent),
          ),
        ),
      );
      return Array.from({ length: count }, (_, index) => {
        const clefs = attributes.flatMap((attribute) =>
          children(attribute, 'clef').filter(
            (clef) => number(clef.getAttribute('number') ?? '1') === index + 1,
          ),
        );
        const signs = new Set(
          clefs.map(
            (clef) =>
              children(clef, 'sign')[0]?.textContent.toUpperCase() === 'TAB',
          ),
        );
        if (signs.size > 1)
          throw new Error('Changing MusicXML staff roles is not supported.');
        const tab = signs.has(true);
        const details = attributes.flatMap((attribute) =>
          children(attribute, 'staff-details').filter(
            (detail) =>
              number(detail.getAttribute('number') ?? '1') === index + 1,
          ),
        );
        const lineCounts = new Set(
          details.flatMap((detail) =>
            children(detail, 'staff-lines').map((lines) =>
              number(lines.textContent),
            ),
          ),
        );
        if (lineCounts.size > 1)
          throw new Error(
            'Changing MusicXML staff line counts is not supported.',
          );
        const lines = [...lineCounts][0] ?? (tab ? 6 : 5);
        for (const detail of details) {
          const tuning = children(detail, 'staff-tuning');
          if (!tuning.length) continue;
          const strings = Math.max(
            ...tuning.map((string) =>
              number(string.getAttribute('line') ?? '0'),
            ),
          );
          children(detail, 'staff-lines').forEach((line) => line.remove());
          const staffLines = document.createElementNS(
            detail.namespaceURI,
            'staff-lines',
          );
          staffLines.textContent = String(Math.max(lines, strings));
          detail.prepend(staffLines);
        }
        return { tab, lines };
      });
    });
  return {
    data: new TextEncoder().encode(
      new XMLSerializer().serializeToString(document),
    ),
    restore(score: model.Score) {
      if (
        score.tracks.length !== roles.length ||
        score.tracks.some(
          (track, index) => track.staves.length !== roles[index]?.length,
        )
      )
        throw new Error('The MusicXML staff structure could not be preserved.');
      score.tracks.forEach((track, trackIndex) =>
        track.staves.forEach((staff, staffIndex) => {
          const role = roles[trackIndex]?.[staffIndex];
          if (!role || (role.tab && staff.tuning.length === 0))
            throw new Error('MusicXML TAB staves must specify string tuning.');
          staff.showTablature = role.tab;
          staff.showStandardNotation = !role.tab;
          staff.standardNotationLineCount = role.lines;
        }),
      );
    },
  };
}

export async function importNotation(file: File) {
  if (file.size === 0 || file.size > maxUpload)
    throw new Error('Notation files must be between 1 byte and 8 MiB.');
  if (!/\.(?:gp|gp3|gp4|gp5|gpx|xml|musicxml|mxl)$/i.test(file.name))
    throw new Error('Choose a Guitar Pro or MusicXML file.');
  let data = new Uint8Array(await file.arrayBuffer());
  const xml = /\.(?:xml|musicxml|mxl)$/i.test(file.name);
  const signature = new TextDecoder().decode(data.subarray(0, 20));
  if (
    !xml &&
    !signature.startsWith('PK') &&
    !signature.startsWith('BCFZ') &&
    !signature.startsWith('BCFS') &&
    !signature.slice(1).startsWith('FICHIER GUITAR PRO')
  )
    throw new Error('The file is not a supported Guitar Pro score.');
  if (data[0] === 0x50 && data[1] === 0x4b) {
    let entries = 0;
    let expanded = 0;
    let gpif = false;
    const archive = unzipSync(data, {
      filter: (entry) => {
        if (++entries > 128 || (expanded += entry.originalSize) > maxExpanded)
          throw new Error(
            'The notation archive exceeds the supported expansion limit.',
          );
        if (entry.name === 'Content/score.gpif') gpif = true;
        if (
          entry.name === 'META-INF/container.xml' &&
          entry.originalSize > maxUpload
        )
          throw new Error('The MusicXML container exceeds 8 MiB.');
        return xml && entry.name === 'META-INF/container.xml';
      },
    });
    if (xml) {
      const container = archive['META-INF/container.xml'];
      const path = container
        ? xmlDocument(container)
            .getElementsByTagNameNS('*', 'rootfile')[0]
            ?.getAttribute('full-path')
        : null;
      const score = path
        ? unzipSync(data, {
            filter: (entry) => {
              if (entry.name !== path) return false;
              if (entry.originalSize > maxUpload)
                throw new Error('The notation XML exceeds 8 MiB.');
              return true;
            },
          })[path]
        : undefined;
      if (!score || score.byteLength > maxUpload)
        throw new Error('The MusicXML archive has no supported score.');
      data = new Uint8Array(score);
    } else if (!gpif)
      throw new Error('The archive is not a supported Guitar Pro score.');
  }
  const adapter = xml ? adaptMusicXml(data) : null;
  const { importer, exporter, midi, Settings, LogLevel } = await import(
    '@coderline/alphatab'
  );
  const settings = new Settings();
  settings.core.logLevel = LogLevel.None;
  settings.importer.maxDecodingBufferSize = maxExpanded;
  settings.importer.mergePartGroupsInMusicXml = false;
  const score = importer.ScoreLoader.loadScoreFromBytes(
    adapter?.data ?? data,
    settings,
  );
  adapter?.restore(score);
  score.backingTrack = undefined;
  score.title = score.subTitle = score.artist = score.album = '';
  score.words = score.music = score.copyright = score.tab = '';
  score.instructions = score.notices = '';
  score.style?.headerAndFooter.clear();
  validateNotation(score);
  midi.MidiFileGenerator.generateSyncPoints(score);
  const source = new exporter.AlphaTexExporter().exportToString(
    score,
    settings,
  );
  await parseNotationSource(source);
  return source;
}

function validateNotation(score: model.Score) {
  const staves = score.tracks.flatMap((track) => track.staves);
  const beats = staves.flatMap((staff) =>
    staff.bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats)),
  );
  const notes = beats.reduce((total, beat) => total + beat.notes.length, 0);
  if (
    !score.masterBars.length ||
    score.masterBars.length > 1024 ||
    !staves.length ||
    staves.length > 16 ||
    beats.length > 16384 ||
    notes > 20000
  )
    throw new Error('The score exceeds the supported notation complexity.');
}

export async function parseNotationSource(source: string) {
  if (!source.trim() || source.length > maxNotationSourceLength)
    throw new Error('Notation source must contain 1 to 32768 characters.');
  const { importer, midi, Settings, LogLevel } = await import(
    '@coderline/alphatab'
  );
  const settings = new Settings();
  settings.core.logLevel = LogLevel.None;
  // A native default lets explicit opening declarations, including hidden ones, take precedence.
  const prefix = '\\tempo 60\n';
  const parser = new importer.alphaTex.AlphaTexParser(prefix + source);
  const reader = new importer.AlphaTexImporter();
  reader.initFromString(prefix + source, settings);
  let score: model.Score;
  try {
    const tree = parser.read();
    let beatCount = 0;
    let noteCount = 0;
    for (const bar of tree.bars)
      for (const beat of bar.beats) {
        const repeat = beat.beatMultiplierValue?.value ?? 1;
        beatCount += repeat;
        noteCount += repeat * (beat.notes?.notes.length ?? 0);
        if (
          !Number.isInteger(repeat) ||
          repeat < 1 ||
          beatCount > 16384 ||
          noteCount > 20000
        )
          throw new Error(
            'The score exceeds the supported notation complexity.',
          );
      }
    score = reader.readScore();
  } catch (error) {
    if (
      !(error instanceof importer.UnsupportedFormatError) &&
      !(error instanceof importer.AlphaTexErrorWithDiagnostics) &&
      !parser.lexer.lexerDiagnostics.hasErrors &&
      !parser.parserDiagnostics.hasErrors
    )
      throw error;
    const offsets = [0];
    for (const point of source)
      offsets.push((offsets.at(-1) ?? 0) + point.length);
    const diagnostics = new Map<string, NotationDiagnostic>();
    for (const diagnostic of [
      ...reader.lexerDiagnostics.items,
      ...reader.parserDiagnostics.items,
      ...reader.semanticDiagnostics.items,
      ...parser.lexer.lexerDiagnostics.items,
      ...parser.parserDiagnostics.items,
    ]) {
      const start = diagnostic.start
        ? offsets[diagnostic.start.offset - prefix.length]
        : undefined;
      const end = diagnostic.end
        ? offsets[diagnostic.end.offset - prefix.length]
        : undefined;
      if (
        diagnostic.severity ===
          importer.alphaTex.AlphaTexDiagnosticsSeverity.Error &&
        start !== undefined &&
        end !== undefined &&
        start <= end
      )
        diagnostics.set(`${start}:${end}:${diagnostic.message}`, {
          start,
          end,
          message: diagnostic.message,
        });
    }
    throw new NotationParseError([...diagnostics.values()]);
  }
  validateNotation(score);
  midi.MidiFileGenerator.generateSyncPoints(score);
  const bpm = notationOpeningBpm(score);
  if (!Number.isFinite(bpm) || bpm < 20 || bpm > 600)
    throw new NotationParseError([]);
  score.backingTrack = undefined;
  return score;
}
