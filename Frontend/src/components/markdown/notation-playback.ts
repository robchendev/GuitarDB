import { type AlphaTabApi, midi, type model, synth } from '@coderline/alphatab';

import type { NotationOptions } from './notation-options';

export function addNotationPercussion(
  file: midi.MidiFile,
  score: model.Score,
  lookup: midi.MidiTickLookup,
  options: Pick<NotationOptions, 'playback' | 'wristThump' | 'thumbSlap'>,
) {
  if (!options.playback || (!options.wristThump && !options.thumbSlap)) return;
  const triggers = new Map<number, { beat: model.Beat; key: number }[]>();
  for (const track of score.tracks)
    for (const staff of track.staves)
      for (const bar of staff.bars)
        for (const voice of bar.voices)
          for (const beat of voice.beats) {
            const keys = [];
            if (options.wristThump && beat.text?.trim() === 'O') keys.push(36);
            if (
              options.thumbSlap &&
              beat.notes.some((note) => note.isDead && !note.isGhost)
            )
              keys.push(37);
            for (const key of keys) {
              const entries = triggers.get(bar.index) ?? [];
              entries.push({ beat, key });
              triggers.set(bar.index, entries);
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
        new midi.NoteOnEvent(score.tracks.length, tick, 9, key, 100),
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
    if (!isAdvancing() || renderer.playerState !== synth.PlayerState.Playing)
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
