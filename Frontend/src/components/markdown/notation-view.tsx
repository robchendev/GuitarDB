import {
  AlphaTabApi,
  FontFileFormat,
  LayoutMode,
  LogLevel,
  NotationElement,
  StaveProfile,
  SystemsLayoutMode,
  model,
} from '@coderline/alphatab';
import fontUrl from '@coderline/alphatab/font/Bravura.woff2?url';
import { useEffect, useRef, useState } from 'react';

import type { Notation } from './notation-api';
import styles from './notation-view.module.css';

export function NotationView({ notation }: { notation: Notation }) {
  const container = useRef<HTMLDivElement>(null);
  const [standard, setStandard] = useState(true);
  const [tab, setTab] = useState(true);
  const [available, setAvailable] = useState({ standard: true, tab: true });
  const [error, setError] = useState('');
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let active = true;
    let frame = 0;
    let minimumWidth = 640;
    element.style.minWidth = `${minimumWidth}px`;
    const score = model.JsonConverter.jsObjectToScore(notation.score);
    const roles = score.tracks.flatMap((track) => {
      const paired =
        track.staves.some(
          (staff) => staff.showTablature && !staff.showStandardNotation,
        ) &&
        track.staves.some(
          (staff) => staff.showStandardNotation && !staff.showTablature,
        );
      return track.staves.map((staff) => ({
        staff,
        standard: paired ? staff.showStandardNotation : true,
        tab: paired
          ? staff.showTablature
          : staff.tuning.length > 0 && !staff.isPercussion,
      }));
    });
    const hasStandard = roles.some((role) => role.standard);
    const hasTab = roles.some((role) => role.tab);
    setAvailable({ standard: hasStandard, tab: hasTab });
    for (const role of roles) {
      role.staff.showStandardNotation = standard && role.standard;
      role.staff.showTablature = tab && role.tab;
    }
    const renderer = new AlphaTabApi(element, {
      core: {
        useWorkers: false,
        logLevel: LogLevel.None,
        smuflFontSources: new Map([[FontFileFormat.Woff2, fontUrl]]),
      },
      display: {
        layoutMode: LayoutMode.Page,
        staveProfile: StaveProfile.Default,
        systemsLayoutMode: SystemsLayoutMode.Automatic,
      },
      player: {
        enablePlayer: false,
        enableCursor: false,
        enableUserInteraction: false,
      },
    });
    renderer.settings.display.resources.elementFonts.set(
      NotationElement.EffectText,
      model.Font.withFamilyList(['Arial', 'sans-serif'], 12),
    );
    renderer.updateSettings();
    setError('');
    setRendering(true);
    renderer.renderStarted.on(() => {
      if (active) setRendering(true);
    });
    renderer.renderFinished.on((result) => {
      if (!active) return;
      if (
        !('minimumReadableWidth' in result) ||
        typeof result.minimumReadableWidth !== 'number' ||
        !Number.isFinite(result.minimumReadableWidth)
      ) {
        setError('The notation renderer is incompatible.');
        return;
      }
      const next = Math.max(
        minimumWidth,
        Math.ceil(result.minimumReadableWidth),
      );
      if (next > minimumWidth) {
        minimumWidth = next;
        const before = element.clientWidth;
        element.style.minWidth = `${next}px`;
        if (element.clientWidth !== before)
          frame = requestAnimationFrame(() => {
            if (active) renderer.render();
          });
      }
    });
    renderer.postRenderFinished.on(() => {
      if (active) setRendering(false);
    });
    renderer.error.on(() => {
      if (active) {
        setError('The notation could not be rendered.');
        setRendering(false);
      }
    });
    renderer.renderScore(
      score,
      score.tracks.map((track) => track.index),
    );
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      renderer.destroy();
    };
  }, [notation, standard, tab]);

  return (
    <figure className={styles.notation}>
      <div className={styles.controls}>
        <label>
          <input
            type="checkbox"
            checked={standard && available.standard}
            disabled={
              !available.standard || (standard && !(tab && available.tab))
            }
            onChange={(event) => setStandard(event.currentTarget.checked)}
          />
          Standard notation
        </label>
        <label>
          <input
            type="checkbox"
            checked={tab && available.tab}
            disabled={
              !available.tab || (tab && !(standard && available.standard))
            }
            onChange={(event) => setTab(event.currentTarget.checked)}
          />
          TAB
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {rendering && !error && <p role="status">Rendering notation...</p>}
      <div
        className={styles.viewport}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Notation needs keyboard scrolling.
        tabIndex={0}
        aria-label="Notation"
        aria-busy={rendering}
      >
        <div ref={container} />
      </div>
      <a
        className={styles.source}
        href={`${import.meta.env.BASE_URL}notation-source/alphaTab.core.mjs`}
      >
        Renderer source
      </a>
    </figure>
  );
}
