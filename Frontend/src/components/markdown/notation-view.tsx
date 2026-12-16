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
import { Z_INDEX_RECORD } from '@/config/z-index-record';

import type { Notation } from './notation-api';
import type { NotationOptions } from './notation-options';
import { NotationOptionsControls } from './notation-options-controls';
import { notationStaffRoles } from './notation-staves';
import { getNotationSoundFont } from './notation-soundfont';
import {
  addNotationPercussion,
  followNotationPlayback,
  notationBeatSelection,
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
  const controls = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const playRequested = useRef(false);
  const startPlayback = useRef<(() => void) | null>(null);
  const loadSoundFont = useRef<((bytes: Uint8Array) => void) | null>(null);
  const soundFontRequest = useRef(0);
  const selectedBeat = useRef<model.Beat | null>(null);
  const advancing = useRef(false);
  const startTick = useRef(0);
  const playbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [visibility, setVisibility] = useState({
    notation,
    standard: true,
    tab: true,
  });
  if (visibility.notation !== notation)
    setVisibility({
      notation,
      standard: true,
      tab: true,
    });
  const { standard, tab } = visibility;
  const [available, setAvailable] = useState({ standard: true, tab: true });
  const [error, setError] = useState('');
  const [rendering, setRendering] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [playbackAdvancing, setPlaybackAdvancing] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let active = true;
    let midiLoaded = false;
    let starting = false;
    let pendingSoundFont: { bytes: Uint8Array; request: number } | undefined;
    selectedBeat.current = null;
    advancing.current = false;
    setCursorVisible(false);
    setPlaybackAdvancing(false);
    const score = model.JsonConverter.jsObjectToScore(notation.score);
    score.style ??= new model.ScoreStyle();
    for (const element of [
      model.ScoreSubElement.Title,
      model.ScoreSubElement.SubTitle,
      model.ScoreSubElement.Artist,
      model.ScoreSubElement.Album,
      model.ScoreSubElement.Words,
      model.ScoreSubElement.Music,
      model.ScoreSubElement.WordsAndMusic,
      model.ScoreSubElement.Transcriber,
      model.ScoreSubElement.Copyright,
      model.ScoreSubElement.CopyrightSecondLine,
    ])
      score.style.headerAndFooter.set(
        element,
        new model.HeaderFooterStyle('', false),
      );
    const roles = notationStaffRoles(score.tracks);
    const hasStandard = roles.some((role) => role.standard);
    const hasTab = roles.some((role) => role.tab);
    setAvailable({ standard: hasStandard, tab: hasTab });
    for (const role of roles) {
      role.staff.showStandardNotation = (standard || !hasTab) && role.standard;
      role.staff.showTablature = (tab || !hasStandard) && role.tab;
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
        enableCursor: true,
        enableAnimatedBeatCursor: false,
        enableUserInteraction: false,
        scrollMode: ScrollMode.Off,
      },
    });
    const applySoundFont = () => {
      if (
        !active ||
        !pendingSoundFont ||
        pendingSoundFont.request !== soundFontRequest.current ||
        !playRequested.current ||
        !renderer.player?.isReady
      )
        return;
      const { bytes } = pendingSoundFont;
      pendingSoundFont = undefined;
      if (!renderer.loadSoundFont(bytes)) {
        playRequested.current = false;
        clearTimeout(playbackTimer.current);
        disablePlayer(renderer);
        setLoadingAudio(false);
        setAudioError('Playback audio could not be loaded.');
      }
    };
    let stopWaitingForPlayer: (() => void) | undefined;
    loadSoundFont.current = (bytes) => {
      pendingSoundFont = { bytes, request: soundFontRequest.current };
      stopWaitingForPlayer?.();
      stopWaitingForPlayer = renderer.player?.ready.on(applySoundFont);
      applySoundFont();
    };
    const updateCursorMotion = () => {
      const animate = advancing.current && !reducedMotion.matches;
      if (renderer.settings.player.enableAnimatedBeatCursor === animate) return;
      renderer.settings.player.enableAnimatedBeatCursor = animate;
      renderer.updateSettings();
    };
    reducedMotion.addEventListener('change', updateCursorMotion);
    const stopFollowing = followNotationPlayback(
      renderer,
      element,
      () => advancing.current,
      controls.current,
    );
    const selectedTick = () => {
      const beat = selectedBeat.current;
      const lookup = renderer.tickCache;
      return beat && lookup
        ? lookup.getMasterBarStart(beat.voice.bar.masterBar) +
            (lookup.getRelativeBeatPlaybackRange(beat)?.startTick ??
              beat.playbackStart)
        : null;
    };
    const seekSelected = () => {
      const tick = selectedTick();
      if (tick === null || !midiLoaded) return;
      if (!advancing.current) startTick.current = tick;
      renderer.tickPosition = tick;
      renderer.uiFacade.beginInvoke(() =>
        renderer.uiFacade.beginInvoke(() => {
          if (active) setCursorVisible(true);
        }),
      );
    };
    const stopSelecting = notationBeatSelection(renderer, element, (beat) => {
      selectedBeat.current = beat;
      if (renderer.settings.player.playerMode === PlayerMode.Disabled) {
        midiLoaded = false;
        renderer.settings.player.soundFont = null;
        renderer.settings.player.playerMode = PlayerMode.EnabledSynthesizer;
        renderer.updateSettings();
      }
      seekSelected();
    });
    startPlayback.current = () => {
      if (starting) return;
      starting = true;
      startTick.current = selectedTick() ?? renderer.tickPosition;
      seekSelected();
      renderer.player?.output.activate();
      // Let native paused-seek cursor updates finish before starting its clock.
      renderer.uiFacade.beginInvoke(() =>
        renderer.uiFacade.beginInvoke(() => {
          if (!active || !playRequested.current) return;
          if (!renderer.play()) {
            starting = false;
            playRequested.current = false;
            clearTimeout(playbackTimer.current);
            setLoadingAudio(false);
            setAudioError('Playback could not start.');
          }
        }),
      );
    };
    renderer.midiLoaded.on(() => {
      midiLoaded = true;
      seekSelected();
    });
    renderer.playerPositionChanged.on((event) => {
      if (
        active &&
        !event.isSeek &&
        renderer.playerState === synth.PlayerState.Playing &&
        event.currentTick > startTick.current &&
        !advancing.current
      ) {
        advancing.current = true;
        updateCursorMotion();
        playRequested.current = false;
        clearTimeout(playbackTimer.current);
        setLoadingAudio(false);
        setCursorVisible(true);
        setPlaybackAdvancing(true);
      }
    });
    renderer.playedBeatChanged.on((beat) => {
      if (active && advancing.current) selectedBeat.current = beat;
    });
    renderer.playerFinished.on(() => {
      if (active) selectedBeat.current = null;
    });
    renderer.midiLoad.on((file) => {
      if (!options.wristThump && !options.thumbSlap) return;
      const lookup = renderer.tickCache;
      if (!lookup) throw new Error('Playback timing is unavailable.');
      addNotationPercussion(file, score, lookup, {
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
      renderer.settings.notation.elements.set(element, false);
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
      startPlayback.current?.();
    });
    renderer.playerStateChanged.on((event) => {
      if (!active) return;
      const running = event.state === synth.PlayerState.Playing;
      setPlaying(running);
      if (!running) {
        starting = false;
        advancing.current = false;
        updateCursorMotion();
        setPlaybackAdvancing(false);
      }
    });
    renderer.renderScore(
      score,
      score.tracks.map((track) => track.index),
    );
    return () => {
      active = false;
      api.current = null;
      startPlayback.current = null;
      loadSoundFont.current = null;
      pendingSoundFont = undefined;
      stopWaitingForPlayer?.();
      playRequested.current = false;
      clearTimeout(playbackTimer.current);
      stopFollowing();
      stopSelecting();
      reducedMotion.removeEventListener('change', updateCursorMotion);
      renderer.stop();
      renderer.destroy();
    };
  }, [notation, standard, tab, options.wristThump, options.thumbSlap]);

  async function togglePlayback() {
    const renderer = api.current;
    if (!renderer || playRequested.current) return;
    setAudioError('');
    if (playing) {
      renderer.pause();
      return;
    }
    if (renderer.isReadyForPlayback) {
      playRequested.current = true;
      startPlayback.current?.();
      return;
    }
    const request = ++soundFontRequest.current;
    try {
      playRequested.current = true;
      setLoadingAudio(true);
      playbackTimer.current = setTimeout(() => {
        if (api.current !== renderer || request !== soundFontRequest.current)
          return;
        soundFontRequest.current++;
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
      const bytes = await getNotationSoundFont();
      if (
        api.current !== renderer ||
        request !== soundFontRequest.current ||
        !playRequested.current
      )
        return;
      loadSoundFont.current?.(bytes);
    } catch {
      if (api.current !== renderer || request !== soundFontRequest.current)
        return;
      playRequested.current = false;
      clearTimeout(playbackTimer.current);
      disablePlayer(renderer);
      setLoadingAudio(false);
      setAudioError('Playback could not start.');
    }
  }

  const playbackLabel = loadingAudio
    ? 'Loading SoundFont'
    : playing
      ? 'Pause'
      : 'Play';
  const showStandard = available.standard && (standard || !available.tab);
  const showTab = available.tab && (tab || !available.standard);
  return (
    <figure
      className={styles.notation}
      data-playback
      data-playing={playbackAdvancing || undefined}
      data-cursor-visible={cursorVisible || undefined}
    >
      <div
        ref={controls}
        className={styles.controls}
        style={{ zIndex: Z_INDEX_RECORD.navigation }}
      >
        <button
          type="button"
          className={actions.secondary}
          disabled={rendering || loadingAudio || !!error}
          aria-label={playbackLabel}
          onClick={() => void togglePlayback()}
        >
          <span role="status">{playbackLabel}</span>
        </button>
        <label>
          <input
            type="checkbox"
            checked={showStandard}
            disabled={!available.standard || (showStandard && !showTab)}
            onChange={(event) =>
              setVisibility({
                ...visibility,
                standard: event.currentTarget.checked,
              })
            }
          />
          Standard notation
        </label>
        <label>
          <input
            type="checkbox"
            checked={showTab}
            disabled={!available.tab || (showTab && !showStandard)}
            onChange={(event) =>
              setVisibility({ ...visibility, tab: event.currentTarget.checked })
            }
          />
          TAB
        </label>
        {onOptionsChange && (
          <NotationOptionsControls
            options={options}
            onChange={onOptionsChange}
          />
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
