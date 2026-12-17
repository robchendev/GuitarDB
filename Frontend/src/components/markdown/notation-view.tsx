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
  exporter,
  midi,
  model,
  synth,
} from '@coderline/alphatab';
import fontUrl from '@coderline/alphatab/font/Bravura.woff2?url';
import { useEffect, useRef, useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import { useTheme } from '@/hooks/use-theme';

import type { NotationOptions } from './notation-options';
import { NotationError } from './notation-error';
import { notationOpeningBpm } from './notation-import';
import { notationStaffRoles } from './notation-staves';
import { getNotationSoundFont } from './notation-soundfont';
import { deferNotationResize } from './notation-resize';
import {
  addNotationPercussion,
  applyNotationTempo,
  claimNotationPlayback,
  followNotationPlayback,
  notationBeatSelection,
  notationResumeTick,
  notationPlaybackBpm,
  releaseNotationPlayback,
} from './notation-playback';
import styles from './notation-view.module.css';

function disablePlayer(renderer: AlphaTabApi) {
  renderer.stop();
  renderer.settings.player.playerMode = PlayerMode.Disabled;
  renderer.updateSettings();
}

function applyNotationInk(renderer: AlphaTabApi, element: HTMLElement) {
  const ink = model.Color.fromJson(getComputedStyle(element).color);
  if (!ink) throw new Error('Notation color is unavailable.');
  Object.assign(renderer.settings.display.resources, {
    mainGlyphColor: ink,
    secondaryGlyphColor: ink,
    staffLineColor: ink,
    barSeparatorColor: ink,
    barNumberColor: ink,
    scoreInfoColor: ink,
  });
}

export function NotationView({
  notation,
  options,
  allowDownload = false,
}: {
  notation: model.Score;
  options: NotationOptions;
  allowDownload?: boolean;
}) {
  const { theme } = useTheme();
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
  const changeDisplay = useRef<
    ((standard: boolean, tab: boolean) => void) | null
  >(null);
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
  const [downloadError, setDownloadError] = useState('');
  const tempo = notationOpeningBpm(notation);
  const [tempoInput, setTempoInput] = useState({
    notation,
    value: String(tempo),
    bpm: tempo,
  });
  if (tempoInput.notation !== notation)
    setTempoInput({
      notation,
      value: String(tempo),
      bpm: tempo,
    });
  const currentTempo = useRef(tempoInput.bpm);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let active = true;
    let midiLoaded = false;
    let starting = false;
    let resumeTick: number | null = null;
    let noteStarts: number[] = [];
    let pendingSoundFont: { bytes: Uint8Array; request: number } | undefined;
    selectedBeat.current = null;
    advancing.current = false;
    setCursorVisible(false);
    setPlaybackAdvancing(false);
    const score = model.JsonConverter.jsObjectToScore(
      model.JsonConverter.scoreToJsObject(notation),
    );
    applyNotationTempo(score);
    score.stylesheet.scoreConfig.barNumber = model.BarNumberDisplay.AllBars;
    score.stylesheet.tabConfig.barNumber = model.BarNumberDisplay.AllBars;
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
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const renderer = new AlphaTabApi(element, {
      core: {
        useWorkers: false,
        logLevel: LogLevel.None,
        smuflFontSources: new Map([[FontFileFormat.Woff2, fontUrl]]),
      },
      display: {
        padding: [8, 8, 8, 8],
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
    Object.assign(renderer.settings.player, {
      useDeadNotePercussion: options.thumbSlap,
    });
    const stopResizing = deferNotationResize(renderer, element);
    changeDisplay.current = (standard, tab) => {
      for (const role of roles) {
        role.staff.showStandardNotation =
          (standard || !hasTab) && role.standard;
        role.staff.showTablature = (tab || !hasStandard) && role.tab;
      }
      renderer.render();
    };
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
      renderer.playbackSpeed = currentTempo.current / notationPlaybackBpm;
      startTick.current = selectedTick() ?? resumeTick ?? renderer.tickPosition;
      renderer.tickPosition = startTick.current;
      selectedBeat.current = null;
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
      renderer.playbackSpeed = currentTempo.current / notationPlaybackBpm;
      seekSelected();
    });
    renderer.playerPositionChanged.on((event) => {
      if (
        active &&
        !event.isSeek &&
        renderer.playerState === synth.PlayerState.Playing &&
        event.currentTick > startTick.current
      ) {
        const tick = notationResumeTick(noteStarts, event.currentTick);
        if (tick !== null) resumeTick = tick;
        selectedBeat.current = null;
        if (!advancing.current) {
          claimNotationPlayback(renderer, element.ownerDocument);
          advancing.current = true;
          updateCursorMotion();
          playRequested.current = false;
          clearTimeout(playbackTimer.current);
          setLoadingAudio(false);
          setCursorVisible(true);
          setPlaybackAdvancing(true);
        }
      }
    });
    renderer.playerFinished.on(() => {
      if (active) {
        selectedBeat.current = null;
        resumeTick = null;
      }
    });
    renderer.midiLoad.on((file) => {
      const lookup = renderer.tickCache;
      if (!lookup) throw new Error('Playback timing is unavailable.');
      addNotationPercussion(file, score, lookup, {
        wristThump: options.wristThump,
        thumbSlap: options.thumbSlap,
      });
      noteStarts = file.events.flatMap((event) =>
        event instanceof midi.NoteOnEvent && event.noteVelocity > 0
          ? [event.tick - file.tickShift]
          : [],
      );
    });
    api.current = renderer;
    applyNotationInk(renderer, element);
    playRequested.current = false;
    setPlaying(false);
    setLoadingAudio(false);
    setAudioError('');
    setDownloadError('');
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
    renderer.settings.notation.elements.set(NotationElement.BarNumber, true);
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
        releaseNotationPlayback(renderer, element.ownerDocument);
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
      changeDisplay.current = null;
      releaseNotationPlayback(renderer, element.ownerDocument);
      startPlayback.current = null;
      loadSoundFont.current = null;
      pendingSoundFont = undefined;
      stopWaitingForPlayer?.();
      playRequested.current = false;
      clearTimeout(playbackTimer.current);
      stopFollowing();
      stopSelecting();
      reducedMotion.removeEventListener('change', updateCursorMotion);
      stopResizing();
      renderer.stop();
      renderer.destroy();
    };
  }, [notation, options.wristThump, options.thumbSlap]);

  useEffect(() => {
    const renderer = api.current;
    const element = container.current;
    if (!renderer || !element) return;
    applyNotationInk(renderer, element);
    renderer.updateSettings();
    renderer.render();
  }, [theme]);

  useEffect(() => {
    currentTempo.current = tempoInput.bpm;
    if (api.current)
      api.current.playbackSpeed = tempoInput.bpm / notationPlaybackBpm;
  }, [tempoInput.bpm]);

  useEffect(() => {
    changeDisplay.current?.(standard, tab);
  }, [notation, standard, tab, options.wristThump, options.thumbSlap]);

  function download() {
    setDownloadError('');
    let url: string | undefined;
    let link: HTMLAnchorElement | undefined;
    try {
      const score = model.JsonConverter.jsObjectToScore(
        model.JsonConverter.scoreToJsObject(notation),
      );
      const bytes = new exporter.Gp7Exporter().export(score);
      url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' }),
      );
      link = document.createElement('a');
      link.href = url;
      link.download = 'notation.gp';
      document.body.append(link);
      link.click();
    } catch {
      setDownloadError('The Guitar Pro file could not be downloaded.');
    } finally {
      link?.remove();
      // The browser must consume the click before the URL is released.
      if (url) {
        const downloadUrl = url;
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      }
    }
  }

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
        <label className={styles.tempo}>
          <span aria-hidden="true">{'\u2669 ='}</span>
          <input
            type="number"
            aria-label="Quarter BPM"
            min={20}
            max={600}
            step={1}
            value={tempoInput.value}
            onChange={(event) => {
              const value = event.currentTarget.value;
              const bpm = event.currentTarget.valueAsNumber;
              setTempoInput({
                ...tempoInput,
                value,
                bpm:
                  Number.isInteger(bpm) && bpm >= 20 && bpm <= 600
                    ? bpm
                    : tempoInput.bpm,
              });
            }}
            onBlur={() =>
              setTempoInput({ ...tempoInput, value: String(tempoInput.bpm) })
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                setTempoInput({ ...tempoInput, value: String(tempoInput.bpm) });
              }
            }}
          />
        </label>
        {allowDownload && (
          <button
            type="button"
            className={actions.secondary}
            onClick={download}
          >
            Download .gp
          </button>
        )}
      </div>
      {error && <NotationError />}
      {audioError && <p role="alert">{audioError}</p>}
      {downloadError && <p role="alert">{downloadError}</p>}
      {rendering && !error && <p role="status">Rendering notation...</p>}
      <div
        className={styles.viewport}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Notation needs keyboard scrolling.
        tabIndex={0}
        aria-label="Notation"
        aria-description={`Quarter = ${tempoInput.bpm}`}
        aria-busy={rendering}
      >
        <div ref={container} />
      </div>
    </figure>
  );
}
