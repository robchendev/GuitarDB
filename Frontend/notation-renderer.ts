import { readFileSync } from 'node:fs';

import type { Plugin } from 'vite';

import { notationSourceArchive } from './notation-source.ts';

const replacements: readonly (readonly [string, string])[] = [
  [
    `\t_resolveShowAttribution() {
\t\treturn this.renderer.score.masterBars.length > ScoreLayout._attributionFreeBarCount || this.renderer.tracks.length > ScoreLayout._attributionFreeTrackCount;
\t}`,
    `\t_resolveShowAttribution() {
\t\treturn true;
\t}`,
  ],
  [
    'class TabBrushGlyph extends Glyph {',
    `function brushBeats(beat) {
\treturn beat.voice.bar.voices.flatMap(voice => voice.beats.filter(other =>
\t\t!other.isRest && other.displayStart === beat.displayStart &&
\t\tother.graceType === beat.graceType &&
\t\t(beat.graceType === 0 || other.graceIndex === beat.graceIndex &&
\t\t\tother.graceGroup.beats.length === beat.graceGroup.beats.length)));
}
function brushAttackNotes(beat) {
\treturn brushBeats(beat).filter(other => other !== beat).flatMap(other =>
\t\tother.notes.filter(note => note.isVisible && !note.isTieDestination));
}
function isBrushOwner(beat) {
\treturn !brushBeats(beat).some(other =>
\t\tother.voice.index < beat.voice.index && other.brushType === beat.brushType);
}
class TabBrushGlyph extends Glyph {`,
  ],
  [
    `\t\tconst startY = cy + this.x + tabBarRenderer.getNoteY(this._beat.maxStringNote, 1);
\t\tconst endY = cy + this.y + tabBarRenderer.getNoteY(this._beat.minStringNote, 3);`,
    `\t\tconst notes = brushAttackNotes(this._beat);
\t\tconst startY = cy + this.y + Math.min(tabBarRenderer.getNoteY(this._beat.maxStringNote, 1),
\t\t\t...notes.map(note => tabBarRenderer.getNoteY(note, 1)));
\t\tconst endY = cy + this.y + Math.max(tabBarRenderer.getNoteY(this._beat.minStringNote, 3),
\t\t\t...notes.map(note => tabBarRenderer.getNoteY(note, 3)));`,
  ],
  [
    `\t\t\tconst startY = cy + this.y + (scoreBarRenderer.getNoteY(this._beat.maxNote, 3) - lineSize);
\t\t\tconst endY = cy + this.y + scoreBarRenderer.getNoteY(this._beat.minNote, 1) + lineSize;`,
    `\t\t\tconst notes = brushAttackNotes(this._beat);
\t\t\tconst startY = cy + this.y + Math.min(scoreBarRenderer.getNoteY(this._beat.maxNote, 3),
\t\t\t\t...notes.map(note => scoreBarRenderer.getNoteY(note, 3))) - lineSize;
\t\t\tconst endY = cy + this.y + Math.max(scoreBarRenderer.getNoteY(this._beat.minNote, 1),
\t\t\t\t...notes.map(note => scoreBarRenderer.getNoteY(note, 1))) + lineSize;`,
  ],
  [
    'if (this.container.beat.brushType !== 0 && !this.container.beat.isRest) {',
    'if (this.container.beat.brushType !== 0 && !this.container.beat.isRest && isBrushOwner(this.container.beat)) {',
  ],
  [
    'if (this.container.beat.brushType !== 0) {\n\t\t\tthis.placeEffect(new ScoreBrushGlyph',
    'if (this.container.beat.brushType !== 0 && isBrushOwner(this.container.beat)) {\n\t\t\tthis.placeEffect(new ScoreBrushGlyph',
  ],
  [
    `\t_getBrushInfo(beat) {
\t\tconst brushInfo = new Int32Array(beat.voice.bar.staff.tuning.length);
\t\tif (beat.brushType) {
\t\t\tlet stringUsed = 0;
\t\t\tlet stringCount = 0;
\t\t\tfor (const n of beat.notes) {
\t\t\t\tif (n.isTieDestination) continue;
\t\t\t\tstringUsed |= 1 << n.string - 1;
\t\t\t\tstringCount++;
\t\t\t}
\t\t\tthis._fillBrushInfo(beat, brushInfo, beat.brushType === 4 || beat.brushType === 2, stringUsed, stringCount, beat.brushDuration);
\t\t}
\t\treturn brushInfo;
\t}`,
    `\t_getBrushInfo(beat) {
\t\tconst brushInfo = new Int32Array(beat.voice.bar.staff.tuning.length);
\t\tconst brushBeat = brushBeats(beat).find(other =>
\t\t\tother.brushType !== 0 && (beat.brushType === 0 || other.brushType === beat.brushType));
\t\tif (brushBeat) {
\t\t\tlet stringUsed = 0;
\t\t\tlet stringCount = 0;
\t\t\tfor (const n of brushBeat.notes.concat(brushAttackNotes(brushBeat))) {
\t\t\t\tif (n.isTieDestination || (stringUsed & 1 << n.string - 1) !== 0) continue;
\t\t\t\tstringUsed |= 1 << n.string - 1;
\t\t\t\tstringCount++;
\t\t\t}
\t\t\tthis._fillBrushInfo(beat, brushInfo, brushBeat.brushType === 4 || brushBeat.brushType === 2, stringUsed, stringCount, brushBeat.brushDuration);
\t\t}
\t\treturn brushInfo;
\t}`,
  ],
  [
    '\t\tconst barOccurence = /* @__PURE__ */ new Map();\n\t\twhile (!controller.finished) {',
    `\t\tconst barOccurence = /* @__PURE__ */ new Map();
\t\tconst playbackWork = score.masterBars.map((_, index) => {
\t\t\tconst beats = score.tracks.flatMap(track => track.staves.flatMap(staff =>
\t\t\t\tMidiFileGenerator.prototype._getPlaybackBar.call(MidiFileGenerator.prototype, staff.bars[index]).voices
\t\t\t\t\t.filter(voice => !voice.isEmpty || voice.bar.isEmpty && voice.index === 0)
\t\t\t\t\t.flatMap(voice => voice.beats)));
\t\t\treturn [beats.length, beats.reduce((total, beat) => total + beat.notes.length, 0)];
\t\t});
\t\tlet visits = 0, playedBeats = 0, playedNotes = 0;
\t\twhile (!controller.finished) {
\t\t\tif (++visits > 16384) throw new Error('The score exceeds the supported notation complexity.');`,
  ],
  [
    '\t\t\tcontroller.processCurrent();\n\t\t\tif (controller.shouldPlay) {',
    `\t\t\tcontroller.processCurrent();
\t\t\tif (controller.shouldPlay) {
\t\t\t\tplayedBeats += playbackWork[index][0];
\t\t\t\tplayedNotes += playbackWork[index][1];
\t\t\t\tif (playedBeats > 16384 || playedNotes > 20000)
\t\t\t\t\tthrow new Error('The score exceeds the supported notation complexity.');`,
  ],
  [
    'const valuePostfix = ` = ${automation.value.toString()}`;',
    'const valuePostfix = ` = ${(automation.displayTempo ?? automation.value).toString()}`;',
  ],
  [
    'return beat.voice.bar.staff.index === 0 && beat.voice.index === 0 && beat.index === 0 && beat.voice.bar.masterBar.tempoAutomations.some((t) => t.isVisible);',
    `return beat.voice.bar.staff === beat.voice.bar.staff.track.staves.find(staff =>
\t\t\tstaff.showStandardNotation || staff.showTablature || staff.showSlash || staff.showNumbered) &&
\t\t\tbeat.voice.index === 0 && beat.index === 0 && beat.voice.bar.masterBar.tempoAutomations.some((t) => t.isVisible);`,
  ],
  [
    '\t_generateNote(note, beatStart, beatDuration, tempoOnBeatStart, brushInfo, rasgueadoInfo) {',
    `\t_generateNote(note, beatStart, beatDuration, tempoOnBeatStart, brushInfo, rasgueadoInfo) {
\t\tif (this._settings.player.useDeadNotePercussion && note.isDead && !note.isGhost && !note.isPercussion) return;`,
  ],
  [
    'var textEffectInfo = {',
    `class BeatTextGlyph extends TextGlyph {
\tdoLayout() {
\t\tsuper.doLayout();
\t\tconst advance = Math.max(this.font.size * 1.5, ...this._lineHeights);
\t\tthis._lineHeights = this._lines.map(() => advance);
\t\tthis.height = advance * this._lines.length + this.font.size * 0.5;
\t\tthis.width += this.font.size * 0.5;
\t}
}
var textEffectInfo = {`,
  ],
  [
    `\teffectId: "EffectText",
\tnotationElement: 34,
\thideOnMultiTrack: false,
\tsizingMode: 1,
\toverlayRodPolicy: 1,
\tshouldCreateGlyph: (_renderer, beat) => {
\t\treturn !!beat.text;
\t},
\tcreateNewGlyph: (renderer, beat) => {
\t\treturn new TextGlyph(0, 0, beat.text, renderer.resources.elementFonts.get(34), 0);
\t},`,
    `\teffectId: "EffectText",
\tnotationElement: 34,
\thideOnMultiTrack: false,
\tsizingMode: 1,
\toverlayRodPolicy: 1,
\tcontributesToBeatSpacing: true,
\tshouldCreateGlyph: (_renderer, beat) => {
\t\tif (!beat.text) return false;
\t\treturn !beat.voice.bar.voices.some(voice =>
\t\t\tvoice.index < beat.voice.index && voice.beats.some(other =>
\t\t\t\tother.displayStart === beat.displayStart &&
\t\t\t\tother.graceType === beat.graceType && other.text === beat.text));
\t},
\tcreateNewGlyph: (renderer, beat) => {
\t\treturn new BeatTextGlyph(0, 0, beat.text, renderer.resources.elementFonts.get(34), 0);
\t},`,
  ],
  [
    'this._noteString = n.isDead ? "x" : fret.toString();',
    'this._noteString = n.isDead ? "X" : fret.toString();',
  ],
  [
    '\t_trillNoteStringWidth = 0;\n\tisEmpty = false;',
    '\t_trillNoteStringWidth = 0;\n\tfretWidth = 0;\n\tisEmpty = false;',
  ],
  [
    '\t\t\tthis.noteStringWidth = textMeasures.measureText(canvas, this._noteString + (hasTrill ? " " : "")).width;',
    `\t\t\tthis.noteStringWidth = textMeasures.measureText(canvas, this._noteString + (hasTrill ? " " : "")).width;
\t\t\tthis.fretWidth = hasTrill ? textMeasures.measureText(canvas, this._noteString).width : this.noteStringWidth;`,
  ],
  [
    '\tnoteStringWidth = 0;\n\t/**\n\t* The note glyphs in the order they were added.',
    '\tnoteStringWidth = 0;\n\t_alignFrets = false;\n\t/**\n\t* The note glyphs in the order they were added.',
  ],
  [
    `\t\t\t\t\tpos += n.noteStringWidth / 2;
\t\t\t\t\tbreak;
\t\t\t\tcase 2: pos += this.width;`,
    `\t\t\t\t\tpos += (this._alignFrets ? n.fretWidth : n.noteStringWidth) / 2;
\t\t\t\t\tbreak;
\t\t\t\tcase 2: pos += this._alignFrets ? n.width : this.width;`,
  ],
  [
    '\t\t\tthis.noteStringWidth = noteStringWidth;',
    `\t\t\tthis.noteStringWidth = noteStringWidth;
\t\t\tthis._alignFrets = this._notes.some(g =>
\t\t\t\t!g.isEmpty && g.note.isStringed && !g.note.isDead && g._trillNoteString?.startsWith("<"));
\t\t\tif (this._alignFrets) {
\t\t\t\tfor (const g of this._notes) {
\t\t\t\t\tg.x = (noteStringWidth - g.fretWidth) / 2;
\t\t\t\t\tw = Math.max(w, g.x + g.width);
\t\t\t\t}
\t\t\t}`,
  ],
  [
    '\t\t\t\tg.paintCentered(cx, cy, canvas, w);',
    '\t\t\t\tg.paintCentered(cx, cy, canvas, this._alignFrets ? g.width : w);',
  ],
  [
    '\t\tif (bottomGap < 0) return 4;',
    `\t\tif (bottomGap < 0) {
\t\t\tconst mainHeads = mainGroup.correctNotes.concat(mainGroup.displacedNotes ?? []);
\t\t\tconst otherHeads = thisGroup.correctNotes.concat(thisGroup.displacedNotes ?? []);
\t\t\treturn mainHeads.some(a => otherHeads.some(b =>
\t\t\t\tMath.abs(a.steps - b.steps) <= 1 || Math.abs(a.y - b.y) < (a.height + b.height) / 2)) ? 4 : 0;
\t\t}`,
  ],
  [
    '\t\tthis.onTimeX = noteGroup.correctNotesMinX + noteGroup.correctNotesWidth / 2;',
    `\t\tthis.onTimeX = noteGroup.correctNotesMinX + noteGroup.correctNotesWidth / 2;
\t\tconst info = this._noteHeadInfo;
\t\tif (info?._isFinished && this.beat?.graceType === 0 && !noteGroup.displacedNotes &&
\t\t\t!info.upGroup?.multiVoiceShiftX && !info.downGroup?.multiVoiceShiftX &&
\t\t\tnoteGroup.correctNotes.some(g => g instanceof DiamondNoteHeadGlyph)) {
\t\t\tconst ordinary = noteGroup.correctNotes.filter(g =>
\t\t\t\tg instanceof NoteHeadGlyph && [57506, 57507, 57508].includes(g.symbol));
\t\t\tif (ordinary.length > 0) {
\t\t\t\tconst center = ordinary[0].x + ordinary[0].width / 2;
\t\t\t\tif (ordinary.every(g => Math.abs(g.x + g.width / 2 - center) < 0.01)) this.onTimeX = center;
\t\t\t}
\t\t}`,
  ],
  [
    `class DeadNoteHeadGlyph extends NoteHeadGlyphBase {
\tconstructor(x, y, isGrace) {
\t\tsuper(x, y, isGrace, 57514);
\t}
}`,
    `class DeadNoteHeadGlyph extends NoteHeadGlyphBase {
\tconstructor(x, y, isGrace) {
\t\tsuper(x, y, isGrace, 57514);
\t}
\tpaint(cx, cy, canvas) {
\t\tif (this.width === 0 && this.height === 0) return;
\t\tconst color = canvas.color;
\t\tconst lineWidth = canvas.lineWidth;
\t\tconst thickness = this.renderer.smuflMetrics.stemThickness * this.glyphScale;
\t\tif (this.centerOnStem) this.center = true;
\t\tconst x = cx + this.x + this.offsetX - (this.center ? this.width / 2 : 0);
\t\tconst y = cy + this.y + this.offsetY;
\t\tconst left = x + thickness / 2;
\t\tconst right = x + this.width - thickness / 2;
\t\tconst top = y - this.height / 2 + thickness / 2;
\t\tconst bottom = y + this.height / 2 - thickness / 2;
\t\ttry {
\t\t\tcanvas.color = this.colorOverride ?? color;
\t\t\tcanvas.lineWidth = thickness;
\t\t\tcanvas.beginPath();
\t\t\tcanvas.moveTo(left, top);
\t\t\tcanvas.lineTo(right, bottom);
\t\t\tcanvas.moveTo(left, bottom);
\t\t\tcanvas.lineTo(right, top);
\t\t\tcanvas.stroke();
\t\t} finally {
\t\t\tcanvas.color = color;
\t\t\tcanvas.lineWidth = lineWidth;
\t\t}
\t}
}`,
  ],
  [
    '\t\tthis._scaleToWidth(system, shouldJustify ? this._maxWidth : system.width);',
    `\t\tlet width = shouldJustify ? this._maxWidth : system.width;
\t\tif (!this.shouldApplyBarScale) {
\t\t\tconst minimumShare = Math.max(0, ...system.masterBarsRenderers.flatMap(group =>
\t\t\t\tgroup.renderers.map(renderer => group.maxContentWidth > 0
\t\t\t\t\t? (renderer.fixedOverhead + renderer.layoutingInfo.minVoiceWidth - group.maxFixedOverhead) / group.maxContentWidth
\t\t\t\t\t: 0)));
\t\t\twidth = Math.max(width, system.accoladeWidth + system.totalFixedOverhead + minimumShare * system.totalContentWidth);
\t\t}
\t\tthis._scaleToWidth(system, width);`,
  ],
  [
    '\t\targs.width = this.scaledWidth;\n\t\targs.height = height;\n\t\targs.firstMasterBarIndex = system.firstBarIndex;',
    `\t\targs.width = Math.max(this.scaledWidth, system.x + system.width + this.pagePadding[2]);
\t\targs.totalWidth = args.width;
\t\targs.height = height;
\t\targs.firstMasterBarIndex = system.firstBarIndex;`,
  ],
  [
    '\t\te.totalWidth = this.layout.width;\n\t\te.renderResult = this.canvas.onRenderFinished();',
    `\t\te.totalWidth = this.layout.width;
\t\tconst systems = this.layout._systems ?? [];
\t\tconst padding = this.layout.pagePadding ?? [0, 0, 0, 0];
\t\te.totalWidth = Math.max(e.totalWidth, ...systems.map(system =>
\t\t\t(system.x + system.width + padding[2]) * this.settings.display.scale));
\t\te.renderResult = this.canvas.onRenderFinished();`,
  ],
];

function patch(source: string) {
  for (const [before, after] of replacements) {
    if (source.split(before).length !== 2)
      throw new Error('The pinned alphaTab renderer patch no longer matches.');
    source = source.replace(before, after);
  }
  return source;
}

function patchEntry(source: string) {
  const before = 'new URL("./alphaTab.worklet.mjs", import.meta.url)';
  if (source.split(before).length !== 2)
    throw new Error('The pinned alphaTab worklet entry no longer matches.');
  // The unbundled worklet imports core relatively, so it cannot be inlined as a data URL.
  return `import workletUrl from '@coderline/alphatab/worklet?worker&url';\n${source.replace(before, 'workletUrl')}`;
}

export function notationRenderer(): Plugin {
  let sourceUrl = '';
  const sourceNotice = (): Plugin => ({
    name: 'notation-source-notice',
    outputOptions(options) {
      options.comments = { legal: true };
    },
    renderChunk: {
      order: 'post',
      handler(code, chunk) {
        if (chunk.moduleIds.some((id) => id.includes('/@coderline/alphatab/')))
          return {
            code: `/*! alphaTab 1.9.0 modified source: ${sourceUrl} */\n${code}`,
            map: null,
          };
      },
    },
  });
  const packageRoot = new URL(
    './node_modules/@coderline/alphatab/',
    import.meta.url,
  );
  const core = readFileSync(
    new URL('dist/alphaTab.core.mjs', packageRoot),
    'utf8',
  );
  const notice = core.match(/^\/\*![\s\S]*?\*\//)?.[0];
  if (!notice)
    throw new Error('The pinned alphaTab copyright notice is missing.');
  const files = new Map<string, string | Uint8Array>([
    [
      'alphaTab.mjs',
      patchEntry(
        readFileSync(new URL('dist/alphaTab.mjs', packageRoot), 'utf8'),
      ),
    ],
    ['alphaTab.core.mjs', patch(core)],
    [
      'alphaTab.worker.mjs',
      readFileSync(new URL('dist/alphaTab.worker.mjs', packageRoot), 'utf8'),
    ],
    [
      'alphaTab.worklet.mjs',
      readFileSync(new URL('dist/alphaTab.worklet.mjs', packageRoot), 'utf8'),
    ],
    ['MPL-2.0.txt', readFileSync(new URL('LICENSE', packageRoot), 'utf8')],
    [
      'Bravura-OFL.txt',
      readFileSync(new URL('dist/font/Bravura-OFL.txt', packageRoot), 'utf8'),
    ],
    [
      'Sonivox-NOTICE.txt',
      readFileSync(new URL('dist/soundfont/LICENSE', packageRoot), 'utf8'),
    ],
    [
      'Apache-2.0.txt',
      readFileSync(
        new URL('./node_modules/typescript/LICENSE.txt', import.meta.url),
        'utf8',
      ),
    ],
    ['alphaTab-NOTICE.txt', notice],
  ]);
  files.set('alphaTab-1.9.0-source.tgz', notationSourceArchive(files));
  for (const name of files.keys())
    if (name.endsWith('.mjs')) files.delete(name);
  return {
    ...sourceNotice(),
    name: 'notation-renderer',
    enforce: 'pre',
    config: () => ({ worker: { plugins: () => [sourceNotice()] } }),
    configResolved(config) {
      const base =
        config.base === './' || config.base === '' ? '../' : config.base;
      sourceUrl = `${base}notation-source/alphaTab-1.9.0-source.tgz`;
    },
    transform(source, id) {
      if (id.split('?')[0]?.endsWith('/alphaTab.core.mjs'))
        return { code: patch(source), map: null };
      if (id.split('?')[0]?.endsWith('/alphaTab.mjs'))
        return { code: patchEntry(source), map: null };
    },
    configureServer(server) {
      server.middlewares.use('/notation-source/', (request, response, next) => {
        const source = files.get(request.url?.slice(1) ?? '');
        if (source === undefined) return next();
        response.setHeader(
          'Content-Type',
          request.url?.endsWith('.tgz')
            ? 'application/gzip'
            : 'text/plain; charset=utf-8',
        );
        response.end(source);
      });
    },
    generateBundle() {
      for (const [name, source] of files)
        this.emitFile({
          type: 'asset',
          fileName: `notation-source/${name}`,
          source,
        });
    },
  };
}
