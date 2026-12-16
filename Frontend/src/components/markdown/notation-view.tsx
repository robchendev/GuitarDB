import {
  AlphaTabApi,
  FontFileFormat,
  LayoutMode,
  LogLevel,
  NotationElement,
  PlayerMode,
  ScrollMode,
  StaveProfile,
  SystemsLayoutMode,
  model,
  synth,
} from '@coderline/alphatab';
import fontUrl from '@coderline/alphatab/font/Bravura.woff2?url';
import { useEffect, useRef, useState } from 'react';

import actions from '@/components/ui/actions.module.css';

import type { Notation } from './notation-api';
import type { NotationOptions } from './notation-options';
import {
  addNotationPercussion,
  followNotationPlayback,
} from './notation-playback';
import styles from './notation-view.module.css';

function disablePlayer(renderer: AlphaTabApi) {
  renderer.stop();
  renderer.settings.player.playerMode = PlayerMode.Disabled;
  renderer.updateSettings();
}

export function NotationView({
  notation,
  options,
  onOptionsChange,
}: {
  notation: Notation;
  options: NotationOptions;
  onOptionsChange?: ((options: NotationOptions) => void) | undefined;
}) {
  const container = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const playRequested = useRef(false);
  const playbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [standard, setStandard] = useState(true);
  const [tab, setTab] = useState(true);
  const [available, setAvailable] = useState({ standard: true, tab: true });
  const [error, setError] = useState('');
  const [rendering, setRendering] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let active = true;
    const score = model.JsonConverter.jsObjectToScore(notation.score);
    if (!options.header) {
      score.style ??= new model.ScoreStyle();
      score.style.headerAndFooter.set(
        model.ScoreSubElement.Transcriber,
        new model.HeaderFooterStyle('', false),
      );
    }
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
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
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
        playerMode: PlayerMode.Disabled,
        enableCursor: options.playback,
        enableAnimatedBeatCursor: !reducedMotion.matches,
        enableUserInteraction: false,
        scrollMode: ScrollMode.Off,
      },
    });
    const updateCursorMotion = () => {
      renderer.settings.player.enableAnimatedBeatCursor =
        !reducedMotion.matches;
      renderer.updateSettings();
    };
    reducedMotion.addEventListener('change', updateCursorMotion);
    const stopFollowing = followNotationPlayback(renderer, element);
    renderer.midiLoad.on((file) => {
      if (!options.wristThump && !options.thumbSlap) return;
      const lookup = renderer.tickCache;
      if (!lookup) throw new Error('Playback timing is unavailable.');
      addNotationPercussion(file, score, lookup, {
        playback: options.playback,
        wristThump: options.wristThump,
        thumbSlap: options.thumbSlap,
      });
    });
    api.current = renderer;
    playRequested.current = false;
    setPlaying(false);
    setLoadingAudio(false);
    setAudioError('');
    for (const element of [
      NotationElement.ScoreTitle,
      NotationElement.ScoreSubTitle,
      NotationElement.ScoreArtist,
      NotationElement.ScoreAlbum,
      NotationElement.ScoreWords,
      NotationElement.ScoreMusic,
      NotationElement.ScoreWordsAndMusic,
      NotationElement.ScoreCopyright,
      NotationElement.GuitarTuning,
      NotationElement.ChordDiagrams,
    ])
      renderer.settings.notation.elements.set(element, options.header);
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
    renderer.postRenderFinished.on(() => {
      if (active) setRendering(false);
    });
    renderer.error.on(() => {
      if (active) {
        if (playRequested.current) {
          disablePlayer(renderer);
          setAudioError('Playback audio could not be loaded.');
        } else setError('The notation could not be rendered or played.');
        setRendering(false);
        playRequested.current = false;
        clearTimeout(playbackTimer.current);
        setLoadingAudio(false);
      }
    });
    renderer.playerReady.on(() => {
      if (!active || !playRequested.current) return;
      clearTimeout(playbackTimer.current);
      playRequested.current = false;
      setLoadingAudio(false);
      if (!renderer.play()) setAudioError('Playback could not start.');
    });
    renderer.playerStateChanged.on((event) => {
      if (active) setPlaying(event.state === synth.PlayerState.Playing);
    });
    renderer.renderScore(
      score,
      score.tracks.map((track) => track.index),
    );
    return () => {
      active = false;
      api.current = null;
      playRequested.current = false;
      clearTimeout(playbackTimer.current);
      stopFollowing();
      reducedMotion.removeEventListener('change', updateCursorMotion);
      renderer.stop();
      renderer.destroy();
    };
  }, [
    notation,
    standard,
    tab,
    options.header,
    options.playback,
    options.wristThump,
    options.thumbSlap,
  ]);

  async function togglePlayback() {
    const renderer = api.current;
    if (!renderer || !options.playback || playRequested.current) return;
    setAudioError('');
    if (playing) {
      renderer.pause();
      return;
    }
    if (renderer.isReadyForPlayback) {
      if (!renderer.play()) setAudioError('Playback could not start.');
      return;
    }
    try {
      playRequested.current = true;
      setLoadingAudio(true);
      playbackTimer.current = setTimeout(() => {
        playRequested.current = false;
        disablePlayer(renderer);
        setLoadingAudio(false);
        setAudioError('Playback could not start.');
      }, 15000);
      renderer.settings.player.soundFont = null;
      renderer.settings.player.playerMode = PlayerMode.EnabledSynthesizer;
      renderer.updateSettings();
      if (!renderer.player) throw new Error('Playback is unavailable.');
      renderer.player.output.activate();
      const { default: soundFontUrl } = await import(
        '@coderline/alphatab/soundfont/sonivox.sf3?url'
      );
      if (api.current !== renderer || !playRequested.current) return;
      renderer.settings.player.soundFont = soundFontUrl;
      if (renderer.player.isReady && !renderer.loadSoundFont(soundFontUrl))
        throw new Error('Playback audio is unavailable.');
    } catch {
      if (api.current !== renderer) return;
      playRequested.current = false;
      clearTimeout(playbackTimer.current);
      disablePlayer(renderer);
      setLoadingAudio(false);
      setAudioError('Playback could not start.');
    }
  }

  return (
    <figure className={styles.notation} data-playing={playing || undefined}>
      <div className={styles.controls}>
        {options.playback && (
          <button
            type="button"
            className={actions.secondary}
            disabled={rendering || loadingAudio || !!error}
            onClick={() => void togglePlayback()}
          >
            {loadingAudio ? 'Loading audio...' : playing ? 'Pause' : 'Play'}
          </button>
        )}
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
        {onOptionsChange && (
          <>
            <label>
              <input
                type="checkbox"
                checked={options.playback}
                onChange={(event) =>
                  onOptionsChange({
                    ...options,
                    playback: event.currentTarget.checked,
                  })
                }
              />
              Playback
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.header}
                onChange={(event) =>
                  onOptionsChange({
                    ...options,
                    header: event.currentTarget.checked,
                  })
                }
              />
              Score header
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.wristThump}
                disabled={!options.playback}
                onChange={(event) =>
                  onOptionsChange({
                    ...options,
                    wristThump: event.currentTarget.checked,
                  })
                }
              />
              Wrist thump sound
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.thumbSlap}
                disabled={!options.playback}
                onChange={(event) =>
                  onOptionsChange({
                    ...options,
                    thumbSlap: event.currentTarget.checked,
                  })
                }
              />
              Thumb slap sound
            </label>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {audioError && <p role="alert">{audioError}</p>}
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
