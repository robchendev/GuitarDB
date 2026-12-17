import { type AlphaTabApi, midi, model, synth } from '@coderline/alphatab';

import { type NotationOptions, type NotationTempo } from './notation-options';

const playbackOwners = new WeakMap<Document, AlphaTabApi>();
export const notationPlaybackBpm = 100;

export function applyNotationTempo(score: model.Score, tempo: NotationTempo) {
  const first = score.masterBars[0];
  if (!first) throw new Error('Notation has no measures.');
  const opening =
    first.tempoAutomations.find(
      (automation) => automation.ratioPosition === 0,
    ) ?? model.Automation.buildTempoAutomation(false, 0, tempo.bpm, 2);
  opening.value = tempo.bpm * (tempo.unit === 'dotted-quarter' ? 1.5 : 1);
  opening.isVisible = false;
  first.tempoAutomations = [
    opening,
    ...first.tempoAutomations.filter(
      (automation) => automation.ratioPosition !== 0,
    ),
  ];
  // Keep the entire native timing map and lookup within the synth's speed range.
  for (const bar of score.masterBars)
    for (const automation of bar.tempoAutomations) {
      Object.assign(automation, { displayTempo: automation.value });
      automation.value *= notationPlaybackBpm / tempo.bpm;
    }
}

export function claimNotationPlayback(renderer: AlphaTabApi, page: Document) {
  const previous = playbackOwners.get(page);
  playbackOwners.set(page, renderer);
  if (previous !== renderer) previous?.pause();
}

export function releaseNotationPlayback(renderer: AlphaTabApi, page: Document) {
  if (playbackOwners.get(page) === renderer) playbackOwners.delete(page);
}

export function notationResumeTick(
  noteStarts: readonly number[],
  tick: number,
) {
  let low = 0;
  let high = noteStarts.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((noteStarts[middle] ?? Infinity) <= tick) low = middle + 1;
    else high = middle;
  }
  return noteStarts[low - 1] ?? null;
}

function playbackBar(bar: model.Bar): model.Bar {
  // Match alphaTab 1.9's per-staff MidiFileGenerator._getPlaybackBar semantics.
  switch (bar.simileMark) {
    case model.SimileMark.Simple:
      return bar.previousBar ? playbackBar(bar.previousBar) : bar;
    case model.SimileMark.FirstOfDouble:
      return bar.previousBar?.previousBar
        ? playbackBar(bar.previousBar.previousBar)
        : bar;
    case model.SimileMark.SecondOfDouble:
      return bar.previousBar?.previousBar ?? bar;
    default:
      return bar;
  }
}

export function addNotationPercussion(
  file: midi.MidiFile,
  score: model.Score,
  lookup: midi.MidiTickLookup,
  options: NotationOptions,
) {
  if (!options.wristThump && !options.thumbSlap) return;
  const triggers = new Map<number, { beat: model.Beat; key: number }[]>();
  for (const track of score.tracks)
    for (const staff of track.staves)
      for (const bar of staff.bars)
        for (const voice of playbackBar(bar).voices) {
          if (voice.isEmpty && (!voice.bar.isEmpty || voice.index !== 0))
            continue;
          for (const beat of voice.beats) {
            const keys = [];
            if (options.wristThump && beat.text?.trim() === 'O') keys.push(36);
            if (
              options.thumbSlap &&
              beat.notes.some(
                (note) => note.isDead && !note.isGhost && !note.isPercussion,
              )
            )
              keys.push(37);
            for (const key of keys) {
              const entries = triggers.get(bar.index) ?? [];
              entries.push({ beat, key });
              triggers.set(bar.index, entries);
            }
          }
        }
  const scheduled = new Set<string>();
  const hasDrumProgram = file.events.some(
    (event) => event instanceof midi.ProgramChangeEvent && event.channel === 9,
  );
  // The native lookup expands repeats and accounts for swing and grace timing.
  for (const occurrence of lookup.masterBars)
    for (const { beat, key } of triggers.get(occurrence.masterBar.index) ??
      []) {
      const range = lookup.getRelativeBeatPlaybackRange(beat);
      if (!range) continue;
      const tick = occurrence.start + range.startTick + file.tickShift;
      const id = `${tick}:${key}`;
      if (scheduled.has(id)) continue;
      if (!scheduled.size && !hasDrumProgram)
        file.addEvent(
          new midi.ProgramChangeEvent(score.tracks.length, 0, 9, 0),
        );
      scheduled.add(id);
      file.addEvent(
        new midi.NoteOnEvent(
          score.tracks.length,
          tick,
          9,
          key,
          key === 36 ? 50 : 100,
        ),
      );
      file.addEvent(
        new midi.NoteOffEvent(
          score.tracks.length,
          tick + Math.max(1, Math.min(120, range.endTick - range.startTick)),
          9,
          key,
          0,
        ),
      );
    }
}

export function followNotationPlayback(
  renderer: AlphaTabApi,
  element: HTMLElement,
  isAdvancing: () => boolean,
  controls: HTMLElement | null,
) {
  let frame = 0;
  const follow = () => {
    frame = 0;
    if (
      playbackOwners.get(element.ownerDocument) !== renderer ||
      !isAdvancing() ||
      renderer.playerState !== synth.PlayerState.Playing
    )
      return;
    const cursor = element.querySelector<HTMLElement>('.at-cursor-beat');
    const viewport = element.parentElement;
    if (!cursor || !viewport) return;
    const bounds = cursor.getBoundingClientRect();
    const visible = viewport.getBoundingClientRect();
    const header = Number.parseFloat(
      getComputedStyle(element).getPropertyValue('--sticky-header-height'),
    );
    const top = Number.isFinite(header) ? header : 0;
    const bar = controls?.getBoundingClientRect();
    const topEdge =
      Math.max(top, bar ? Math.min(bar.bottom, top + bar.height) : top) + 12;
    const y =
      bounds.top < topEdge
        ? bounds.top - topEdge
        : bounds.bottom > innerHeight - 12
          ? Math.min(bounds.bottom - innerHeight + 12, bounds.top - topEdge)
          : 0;
    const x =
      bounds.left < visible.left + 8
        ? bounds.left - visible.left - 8
        : bounds.right > visible.right - 8
          ? bounds.right - visible.right + 8
          : 0;
    if (Math.abs(y) > 1) window.scrollBy({ top: y, behavior: 'instant' });
    if (Math.abs(x) > 1) viewport.scrollBy({ left: x, behavior: 'instant' });
  };
  const schedule = () => {
    if (
      !frame &&
      playbackOwners.get(element.ownerDocument) === renderer &&
      isAdvancing() &&
      renderer.playerState === synth.PlayerState.Playing
    )
      frame = requestAnimationFrame(follow);
  };
  const dispose = () => {
    cancelAnimationFrame(frame);
    renderer.playerPositionChanged.off(schedule);
    delete renderer.customScrollHandler;
  };
  renderer.customScrollHandler = {
    forceScrollTo: schedule,
    onBeatCursorUpdating: schedule,
    [Symbol.dispose]: dispose,
  };
  renderer.playerPositionChanged.on(schedule);
  return dispose;
}

export function notationBeatSelection(
  renderer: AlphaTabApi,
  element: HTMLElement,
  select: (beat: model.Beat) => void,
) {
  let pointer: { id: number; x: number; y: number } | null = null;
  const down = (event: PointerEvent) => {
    if (event.isPrimary && event.button === 0)
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const cancel = () => {
    pointer = null;
  };
  const move = (event: PointerEvent) => {
    if (
      pointer &&
      Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 5
    )
      cancel();
  };
  const up = (event: PointerEvent) => {
    const pressed = pointer;
    cancel();
    if (!pressed || pressed.id !== event.pointerId || event.button !== 0)
      return;
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const system = renderer.renderer.boundsLookup?.staffSystems.find(
      ({ realBounds: bounds }) => y >= bounds.y && y <= bounds.y + bounds.h,
    );
    const beats =
      system?.bars.flatMap((bar) => bar.bars.flatMap((staff) => staff.beats)) ??
      [];
    const nearest = beats.reduce<(typeof beats)[number] | undefined>(
      (closest, beat) => {
        if (!closest) return beat;
        const distance = Math.abs(beat.onNotesX - x);
        const previous = Math.abs(closest.onNotesX - x);
        return distance < previous ||
          (distance === previous &&
            Math.abs(beat.realBounds.y + beat.realBounds.h / 2 - y) <
              Math.abs(closest.realBounds.y + closest.realBounds.h / 2 - y))
          ? beat
          : closest;
      },
      undefined,
    );
    if (nearest) select(nearest.beat);
  };
  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
  element.addEventListener('pointerleave', cancel);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
    element.removeEventListener('pointerleave', cancel);
  };
}
