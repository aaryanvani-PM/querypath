"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Database,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  HelpCircle,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Table2,
  UserRound,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { StoryBeat, StoryCameraFocus, StoryWorld } from "@/lib/story/types";
import {
  autoAdvanceDelayMs,
  getStoryBackdrop,
  getStoryCharacter,
  isFirstLine,
  isLastLine,
  nextLineIndex,
  previousLineIndex,
  resolveCharacterMood,
  resolveSpeaker,
  speakingCharacterId,
} from "@/lib/story/player";
import {
  getStoryAudio,
  isSpeechSupported,
  playVoiceClip,
  speakLine,
  stopSpeaking,
} from "@/lib/story/audio";
import { writeStoryPrefs, type StoryPlaybackRate } from "@/lib/story/prefs";
import { cn } from "@/lib/cn";
import { withBasePath } from "@/lib/site";
import { StoryDataBoard, hasRegisteredDataBoard } from "./boards";
import { MangaFx } from "./manga-fx";
import { StoryBackdrop } from "./story-backdrop";
import { StoryCharacter } from "./story-character";

type StoryStageProps = {
  world: StoryWorld;
  beat: StoryBeat;
  sceneNumber: number;
  sceneCount: number;
  /** True once the active task is passed; reveals the optional "after" beat. */
  solved?: boolean;
  hidden?: boolean;
  onToggleHidden?: () => void;
  /** Optional handler to jump to a table/column inside the workbench Schema explorer. */
  onSelectCue?: (table: string, column?: string) => void;
};

const CTRL_BTN =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border-2 border-forest-950/15 bg-white px-3 text-[11.5px] font-extrabold text-forest-950 transition hover:border-forest-950/40 hover:bg-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-40";
const CTRL_PRIMARY =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border-2 border-forest-950 bg-forest-900 px-3.5 text-[11.5px] font-extrabold text-cream-50 shadow-[2px_2px_0_#163827] transition hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-40";

function cameraClassFor(camera: StoryCameraFocus | undefined, side: "left" | "right" | "center" | "wide"): string {
  const focus = camera ?? (side === "left" ? "left" : side === "right" ? "right" : "wide");
  switch (focus) {
    case "left":
      return "manga-cam manga-cam-left";
    case "right":
      return "manga-cam manga-cam-right";
    case "closeup":
      return "manga-cam manga-cam-closeup";
    case "wide":
    default:
      return "manga-cam manga-cam-wide";
  }
}

/**
 * Interactive manga-panel story stage:
 * - Full-bleed illustrated scene with dynamic camera pans onto the active speaker
 * - Animated atmospheric VFX (steam, motes, shimmer, bokeh, comic SFX, confetti)
 * - Speech bubbles & narrator captions anchored directly INSIDE the artwork
 * - Local Web Audio ambient soundscapes + distinct SpeechSynthesis character voices
 * - Collapsible "Try the data" live SQLite simulation drawer directly underneath
 */
export function StoryStage({
  world,
  beat,
  sceneNumber,
  sceneCount,
  solved = false,
  hidden = false,
  onToggleHidden,
  onSelectCue,
}: StoryStageProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showData, setShowData] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [ambienceOn, setAmbienceOn] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<StoryPlaybackRate>(1);
  const [speakingNow, setSpeakingNow] = useState(false);
  const [showClarify, setShowClarify] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [clarifyChoice, setClarifyChoice] = useState<number | null>(null);
  const prevSolvedRef = useRef(solved);

  const hasNeuralAudio = beat.lines.some((entry) => Boolean(entry.audio));
  const hasClarify = Boolean(beat.clarify);
  const clarifySpeaker = beat.clarify ? getStoryCharacter(world, beat.clarify.speaker) : null;
  const selectedClarify =
    beat.clarify && clarifyChoice !== null ? beat.clarify.options[clarifyChoice] ?? null : null;

  const total = beat.lines.length;
  const safeIndex = Math.min(lineIndex, Math.max(total - 1, 0));
  const line = beat.lines[safeIndex];
  const last = isLastLine(safeIndex, total);
  const first = isFirstLine(safeIndex);
  const isPlaying = playing && !last;

  const speaker = resolveSpeaker(line, world);
  const activeCharacterId = speakingCharacterId(beat, line);
  const activeCharacter = activeCharacterId ? getStoryCharacter(world, activeCharacterId) : null;
  const backdrop = getStoryBackdrop(world, beat.backdrop);
  const sceneAlt = beat.sceneAlt ?? backdrop?.alt ?? `${beat.title} scene`;
  const showAfter = solved && Boolean(beat.after && beat.after.length > 0);
  const hasDataBoard = Boolean(beat.dataBoard) && hasRegisteredDataBoard(world.id);
  const activeSceneImage = line.image ?? beat.sceneImage;
  const hasIllustratedScene = Boolean(activeSceneImage);
  const delayMs = Math.round(autoAdvanceDelayMs(line.text) / playbackRate);

  // Preload next line's panel cut and neural voice clip for instant transitions.
  useEffect(() => {
    const next = beat.lines[safeIndex + 1];
    if (!next || typeof window === "undefined") return;
    if (next.image) {
      const img = new window.Image();
      img.src = withBasePath(next.image);
    }
    if (next.audio) {
      const audio = new window.Audio();
      audio.preload = "metadata";
      audio.src = withBasePath(next.audio);
    }
  }, [beat.lines, safeIndex]);

  // Determine which half of the artwork the current speaker occupies.
  const speakerSide: "left" | "right" | "center" | "wide" = (() => {
    if (line.speaker === "narrator") return "wide";
    if (line.speaker === "you") return "center";
    if (line.camera === "left") return "left";
    if (line.camera === "right") return "right";
    const idx = activeCharacterId ? beat.cast.indexOf(activeCharacterId) : -1;
    if (idx === 0) return "left";
    if (idx === 1) return "right";
    return "center";
  })();

  // Start/update/stop ambient soundscape based on Audio toggle + active backdrop.
  useEffect(() => {
    const audio = getStoryAudio();
    if (audioOn && ambienceOn && !hidden) {
      audio.startAmbient(beat.backdrop);
    } else {
      audio.stopAmbient();
    }
    return () => {
      audio.stopAmbient();
    };
  }, [audioOn, ambienceOn, beat.backdrop, hidden]);

  // Play celebratory stamp fanfare when a task transitions to solved while audio is enabled.
  useEffect(() => {
    if (solved && !prevSolvedRef.current && audioOn) {
      getStoryAudio().playVerifiedStamp();
    }
    prevSolvedRef.current = solved;
  }, [solved, audioOn]);

  // Speak active line + auto-advance when Play or Audio Mode is running.
  useEffect(() => {
    if (hidden) {
      stopSpeaking();
      return;
    }

    const hasClip = Boolean(line.audio);
    const useVoice = audioOn && voiceOn && (hasClip || isSpeechSupported());

    if (useVoice && (playing || safeIndex > 0)) {
      let cancelled = false;
      const onVoiceDone = () => {
        if (cancelled) return;
        setSpeakingNow(false);
        if (playing && !last) {
          const pause = window.setTimeout(() => {
            if (cancelled) return;
            const next = nextLineIndex(safeIndex, total);
            setLineIndex(next);
            if (isLastLine(next, total)) setPlaying(false);
          }, 320);
          cleanupTimers.push(pause);
        } else if (playing && last) {
          setPlaying(false);
        }
      };
      const startTimer = window.setTimeout(() => {
        if (cancelled) return;
        setSpeakingNow(true);
        if (line.audio) {
          playVoiceClip(withBasePath(line.audio), onVoiceDone, playbackRate);
        } else {
          speakLine(line.speaker, line.text, onVoiceDone, playbackRate);
        }
      }, 60);
      const cleanupTimers: number[] = [startTimer];
      return () => {
        cancelled = true;
        cleanupTimers.forEach((id) => window.clearTimeout(id));
        stopSpeaking();
        setSpeakingNow(false);
      };
    }

    if (!playing || last) return;
    const timer = window.setTimeout(() => {
      const next = nextLineIndex(safeIndex, total);
      setLineIndex(next);
      if (isLastLine(next, total)) setPlaying(false);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [audioOn, voiceOn, playbackRate, playing, hidden, last, safeIndex, total, line.audio, line.speaker, line.text, delayMs]);

  const popIfAudio = () => {
    if (audioOn) getStoryAudio().playBubblePop();
  };

  const goNext = () => {
    stopSpeaking();
    setPlaying(false);
    if (!last) {
      popIfAudio();
      setLineIndex((index) => nextLineIndex(index, total));
    }
  };

  const goBack = () => {
    stopSpeaking();
    setPlaying(false);
    if (!first) {
      popIfAudio();
      setLineIndex((index) => previousLineIndex(index));
    }
  };

  const goToLine = (index: number) => {
    stopSpeaking();
    setPlaying(false);
    popIfAudio();
    setLineIndex(Math.min(Math.max(index, 0), Math.max(total - 1, 0)));
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    popIfAudio();
    if (last) setLineIndex(0);
    setPlaying(true);
  };

  const startListenMode = () => {
    setAudioOn(true);
    setAmbienceOn(true);
    setVoiceOn(true);
    getStoryAudio().playBubblePop();
    getStoryAudio().startAmbient(beat.backdrop);
    if (last) setLineIndex(0);
    setPlaying(true);
    if (line.audio) {
      setSpeakingNow(true);
      playVoiceClip(withBasePath(line.audio), () => setSpeakingNow(false), playbackRate);
    } else if (isSpeechSupported()) {
      setSpeakingNow(true);
      speakLine(line.speaker, line.text, () => setSpeakingNow(false), playbackRate);
    }
  };

  const replayLine = () => {
    setAudioOn(true);
    setVoiceOn(true);
    if (line.audio) {
      setSpeakingNow(true);
      playVoiceClip(withBasePath(line.audio), () => setSpeakingNow(false), playbackRate);
    } else if (isSpeechSupported()) {
      setSpeakingNow(true);
      speakLine(line.speaker, line.text, () => setSpeakingNow(false), playbackRate);
    }
  };

  const cycleRate = () => {
    const next: StoryPlaybackRate = playbackRate === 1 ? 1.25 : playbackRate === 1.25 ? 0.9 : 1;
    setPlaybackRate(next);
    writeStoryPrefs({ playbackRate: next });
  };

  const toggleAudioMode = () => {
    const next = !audioOn;
    setAudioOn(next);
    if (next) {
      // Unlock Web Audio + kick off ambient soundscape + read current line aloud!
      getStoryAudio().playBubblePop();
      if (ambienceOn) getStoryAudio().startAmbient(beat.backdrop);
      if (voiceOn && (line.audio || isSpeechSupported())) {
        setSpeakingNow(true);
        if (line.audio) {
          playVoiceClip(withBasePath(line.audio), () => setSpeakingNow(false), playbackRate);
        } else {
          speakLine(line.speaker, line.text, () => setSpeakingNow(false), playbackRate);
        }
      }
    } else {
      stopSpeaking();
      setSpeakingNow(false);
      getStoryAudio().stopAmbient();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }
    if (event.key === "ArrowRight" && !last) {
      event.preventDefault();
      goNext();
    } else if (event.key === "ArrowLeft" && !first) {
      event.preventDefault();
      goBack();
    } else if (
      event.key === " " &&
      !(event.target instanceof HTMLButtonElement) &&
      !(event.target instanceof HTMLAnchorElement) &&
      total > 1
    ) {
      event.preventDefault();
      togglePlay();
    }
  };

  if (hidden) {
    return (
      <section
        aria-label={`Story scene ${sceneNumber}: ${beat.title} (hidden)`}
        data-testid="story-stage-collapsed"
        className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-forest-950/20 bg-cream-50/90 px-4 py-2.5 shadow-card sm:px-5"
      >
        <p className="flex min-w-0 items-center gap-2 text-xs font-bold text-forest-800">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Story hidden · Scene {sceneNumber} of {sceneCount}: {beat.title}
          </span>
        </p>
        {onToggleHidden ? (
          <button type="button" onClick={onToggleHidden} className={CTRL_BTN}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Show story
          </button>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-label={`Story scene ${sceneNumber}: ${beat.title}`}
      data-testid="story-stage"
      data-beat={beat.id}
      data-solved={solved ? "true" : "false"}
      onKeyDown={handleKeyDown}
      className="mb-5 overflow-hidden rounded-3xl border-2 border-forest-950 bg-cream-50 shadow-[5px_5px_0_#163827]"
    >
      {/* Top manga masthead */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-forest-950 bg-[#f6ebd4] px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-forest-950 bg-forest-950 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-lime-300">
            Scene {sceneNumber}/{sceneCount}
          </span>
          <h2 className="truncate font-display text-base font-semibold leading-tight tracking-tight text-forest-950 sm:text-lg">
            {beat.title}
          </h2>
        </div>
        <p className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-forest-950/20 bg-white/90 px-2.5 py-0.5 text-[10.5px] font-bold text-forest-900">
          <UserRound className="h-3 w-3 shrink-0 text-forest-700" aria-hidden="true" />
          <span className="truncate">You · {world.roleLabel}</span>
        </p>
      </div>

      {/* Main full-bleed interactive manga panel */}
      <div
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          if (!last) goNext();
        }}
        className={cn(
          "relative aspect-[16/9] min-h-[360px] w-full overflow-hidden bg-forest-950 sm:min-h-[350px] lg:max-h-[430px]",
          !last && "cursor-pointer",
        )}
      >
        {hasIllustratedScene ? (
          <div key={activeSceneImage} className="story-scene-enter absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(activeSceneImage!)}
              alt={sceneAlt}
              data-testid="story-scene-image"
              className={cn(
                "h-full w-full object-cover object-center",
                cameraClassFor(line.camera, speakerSide),
              )}
            />
          </div>
        ) : (
          <>
            <StoryBackdrop backdropId={beat.backdrop} label={sceneAlt} />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-around gap-2 px-4 sm:px-8">
              {beat.cast.map((characterId) => {
                const character = getStoryCharacter(world, characterId);
                if (!character) return null;
                const speaking = activeCharacterId === characterId;
                return (
                  <StoryCharacter
                    key={character.id}
                    character={character}
                    speaking={speaking}
                    solved={showAfter}
                    mood={resolveCharacterMood(beat, characterId, line, solved)}
                    className="w-[38%] max-w-[180px]"
                  />
                );
              })}
            </div>
          </>
        )}

        {/* Animated atmospheric particles, steam, shimmer, bokeh, speed flash, SFX & confetti */}
        <MangaFx
          backdrop={beat.backdrop}
          sfx={line.sfx}
          solved={solved}
          triggerKey={`${beat.id}-${safeIndex}`}
        />

        {/* Soft top & bottom gradient scrims so manga bubbles always read at AAA contrast */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-forest-950/60 via-forest-950/15 to-transparent"
          aria-hidden="true"
        />

        {/* Prominent discovery CTA so visitors don't miss the neural voice acting */}
        {!audioOn && hasNeuralAudio ? (
          <button
            type="button"
            onClick={startListenMode}
            data-testid="story-listen-cta"
            className="absolute right-3 top-3 z-30 inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-forest-950 bg-lime-300 px-3.5 text-[11px] font-black text-forest-950 shadow-[3px_3px_0_#163827] transition hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4 sm:top-4"
          >
            <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
            Listen with voices
          </button>
        ) : null}

        {/* Verified print stamp when solved */}
        {solved ? (
          <div
            className="story-stamp-in pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-forest-950 bg-lime-300 px-3 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-forest-950 shadow-[3px_3px_0_#163827]"
            aria-hidden="true"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
            Verified for print
          </div>
        ) : null}

        {/* Audio-live indicator chip when soundscape is active */}
        {audioOn ? (
          <span
            className="pointer-events-none absolute left-3 bottom-3 hidden items-center gap-1.5 rounded-full border border-white/25 bg-forest-950/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-lime-300 backdrop-blur-sm md:inline-flex"
            aria-hidden="true"
          >
            <span className="flex h-3 items-end gap-[2px]">
              <span className="manga-eq-bar h-3 w-[2.5px] rounded-full bg-lime-300" />
              <span className="manga-eq-bar manga-eq-bar-2 h-2 w-[2.5px] rounded-full bg-lime-300" />
              <span className="manga-eq-bar manga-eq-bar-3 h-2.5 w-[2.5px] rounded-full bg-lime-300" />
            </span>
            {beat.backdrop.replace("cafe-", "")} ambience{speakingNow ? " · speaking" : ""}
          </span>
        ) : null}

        {/* ON-IMAGE MANGA DIALOGUE / NARRATOR CAPTION */}
        <div
          className={cn(
            "absolute inset-x-3 z-20 flex sm:inset-x-5",
            line.speaker === "narrator"
              ? "top-3 justify-center sm:top-4"
              : speakerSide === "left"
                ? "bottom-3 justify-start sm:bottom-4"
                : speakerSide === "right"
                  ? "bottom-3 justify-end sm:bottom-4"
                  : "bottom-3 justify-center sm:bottom-4",
          )}
          aria-live="polite"
          aria-atomic="true"
        >
          <div
            key={`${beat.id}-${safeIndex}`}
            data-testid="story-line"
            data-speaker={speaker.id}
            className={cn(
              "manga-bubble-pop relative max-w-[92%] overflow-visible border-2 border-forest-950 shadow-[4px_4px_0_#163827] sm:max-w-[74%] lg:max-w-[60%]",
              line.speaker === "narrator"
                ? "rounded-xl bg-[#fbf3df]/96 px-4 py-2.5"
                : line.speaker === "you"
                  ? "rounded-2xl bg-[#eaf6ed]/97 px-4 py-3"
                  : "rounded-3xl bg-white/97 px-4 py-3",
            )}
          >
            {/* Comic pointer tail pointing UP toward the speaking character */}
            {line.speaker !== "narrator" && line.speaker !== "you" ? (
              <span
                className={cn(
                  "pointer-events-none absolute -top-[10px] h-4 w-4 rotate-45 border-l-2 border-t-2 border-forest-950 bg-white",
                  speakerSide === "left" ? "left-10" : "right-10",
                )}
                aria-hidden="true"
              />
            ) : null}

            {/* Auto-play progress bar across top of active bubble */}
            {isPlaying && !(audioOn && voiceOn && isSpeechSupported()) ? (
              <span
                key={`progress-${safeIndex}`}
                className="story-autoplay-bar pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-full"
                style={{
                  backgroundColor: speaker.color,
                  animationDuration: `${delayMs}ms`,
                }}
                aria-hidden="true"
              />
            ) : null}

            <div className="flex items-start gap-2.5">
              {activeCharacter?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={withBasePath(activeCharacter.avatar)}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-full border-2 border-forest-950 object-cover object-top sm:h-11 sm:w-11"
                />
              ) : line.speaker === "you" ? (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-forest-950 bg-forest-900 text-lime-300">
                  <UserRound className="h-5 w-5" aria-hidden="true" />
                </span>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span
                    className="text-xs font-black uppercase tracking-[0.06em] sm:text-[13px]"
                    style={{ color: speaker.color }}
                    data-testid="story-speaker"
                  >
                    {speaker.name}
                  </span>
                  {speaker.role ? (
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-forest-700">
                      {speaker.role}
                    </span>
                  ) : null}
                </div>
                <p
                  className={cn(
                    "mt-0.5 text-[13.5px] font-medium leading-snug text-forest-950 sm:text-[15px]",
                    line.speaker === "narrator" && "italic text-forest-900",
                  )}
                >
                  {line.text}
                </p>
              </div>
            </div>

            {!last ? (
              <span
                className="pointer-events-none absolute -bottom-2.5 right-3 rounded-full border border-forest-950 bg-[#fff5c7] px-1.5 py-px text-[9px] font-black uppercase tracking-wider text-forest-950"
                aria-hidden="true"
              >
                Tap ▸
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Unified comic control rail directly under the artwork */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-forest-950 bg-[#f6ebd4] px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={goBack} disabled={first} className={CTRL_BTN}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
          <button type="button" onClick={goNext} disabled={last} className={CTRL_PRIMARY}>
            {last ? "End of scene" : "Next"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={togglePlay} disabled={total < 2} className={CTRL_BTN}>
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isPlaying ? "Pause" : "Play"}
          </button>

          {/* Line dots */}
          <div className="ml-1 flex items-center gap-0.5" role="group" aria-label="Jump to line">
            {beat.lines.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goToLine(index)}
                aria-label={`Go to line ${index + 1}`}
                aria-current={index === safeIndex ? "step" : undefined}
                className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-full"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-all",
                    index === safeIndex
                      ? "w-4 bg-forest-950"
                      : index < safeIndex
                        ? "w-1.5 bg-forest-700"
                        : "w-1.5 bg-forest-950/20 hover:bg-forest-950/45",
                  )}
                />
              </button>
            ))}
          </div>
          <span
            className="text-[11px] font-bold text-forest-800"
            data-testid="story-line-count"
          >
            Line {safeIndex + 1} of {total}
          </span>
        </div>

        {/* Right rail: Audio Mode + Try the Data + Hide */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAudioMode}
            aria-pressed={audioOn}
            data-testid="story-audio-toggle"
            className={cn(
              CTRL_BTN,
              audioOn
                ? "border-forest-950 bg-lime-300 text-forest-950 shadow-[2px_2px_0_#163827]"
                : "",
            )}
          >
            {audioOn ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {audioOn ? "Audio on" : "Audio"}
          </button>

          {audioOn ? (
            <>
              <button
                type="button"
                onClick={replayLine}
                title="Replay this line"
                aria-label="Replay line"
                className={cn(CTRL_BTN, "px-2.5 text-[10.5px]")}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={cycleRate}
                title="Change voice speed"
                className={cn(CTRL_BTN, "px-2.5 font-mono text-[10.5px] tabular-nums")}
              >
                {playbackRate}×
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOn;
                  setVoiceOn(next);
                  writeStoryPrefs({ voiceOn: next });
                }}
                aria-pressed={voiceOn}
                title="Toggle character voice narration"
                className={cn(CTRL_BTN, "px-2.5 text-[10.5px]", !voiceOn && "opacity-55")}
              >
                <MessageSquare className="h-3 w-3" aria-hidden="true" />
                Voice
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !ambienceOn;
                  setAmbienceOn(next);
                  writeStoryPrefs({ ambienceOn: next });
                }}
                aria-pressed={ambienceOn}
                title="Toggle ambient background audio"
                className={cn(CTRL_BTN, "px-2.5 text-[10.5px]", !ambienceOn && "opacity-55")}
              >
                <Headphones className="h-3 w-3" aria-hidden="true" />
                BG SFX
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={() => setShowTranscript((open) => !open)}
            aria-expanded={showTranscript}
            title="Show full scene transcript"
            className={cn(
              CTRL_BTN,
              "px-2.5 text-[10.5px]",
              showTranscript &&
                "border-forest-950 bg-forest-900 text-cream-50 hover:border-forest-950 hover:bg-forest-800",
            )}
          >
            <FileText className="h-3 w-3" aria-hidden="true" />
            Script
          </button>

          {hasClarify ? (
            <button
              type="button"
              onClick={() => setShowClarify((open) => !open)}
              aria-expanded={showClarify}
              data-testid="story-clarify-toggle"
              className={cn(
                CTRL_BTN,
                showClarify
                  ? "border-forest-950 bg-[#f4dc9c] text-forest-950 hover:bg-[#ecd084]"
                  : selectedClarify?.correct
                    ? "border-forest-950 bg-lime-200/80 text-forest-950 hover:bg-lime-200"
                    : "border-forest-950/30 bg-[#fff9e8] hover:bg-[#f6ebd4]",
              )}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {selectedClarify?.correct ? "Clarified" : "Ask first"}
            </button>
          ) : null}

          {hasDataBoard ? (
            <button
              type="button"
              onClick={() => setShowData((open) => !open)}
              aria-expanded={showData}
              data-testid="story-data-toggle"
              className={cn(
                CTRL_BTN,
                showData
                  ? "border-forest-950 bg-forest-900 text-lime-300 hover:border-forest-950 hover:bg-forest-800"
                  : "border-forest-950/30 bg-[#fff9e8] hover:bg-[#f6ebd4]",
              )}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              {showData ? "Hide data" : "Try the data"}
            </button>
          ) : null}

          {onToggleHidden ? (
            <button
              type="button"
              onClick={onToggleHidden}
              className="inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold text-forest-800 transition hover:bg-forest-950/8"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Hide story
            </button>
          ) : null}
        </div>
      </div>

      {/* Expandable interactive live-data board + Data Cue pills + Post-solve reactions */}
      <div className="space-y-3 bg-cream-50 px-4 py-3 sm:px-5">
        {beat.cue ? (
          <div className="flex flex-wrap items-center gap-1.5" data-testid="story-cue">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest-700">
              <Database className="h-3 w-3" aria-hidden="true" />
              Data cue
            </span>
            {onSelectCue ? (
              <button
                type="button"
                onClick={() => onSelectCue(beat.cue!.table)}
                title={`Open ${beat.cue.table} in Schema explorer`}
                className="inline-flex min-h-7 items-center rounded-md bg-forest-900 px-2 py-0.5 transition hover:bg-forest-800"
              >
                <code className="font-mono text-[11px] font-bold text-cream-50">
                  {beat.cue.table}
                </code>
              </button>
            ) : (
              <code className="rounded-md bg-forest-900 px-2 py-0.5 font-mono text-[11px] font-bold text-cream-50">
                {beat.cue.table}
              </code>
            )}
            {beat.cue.columns.map((column) =>
              onSelectCue ? (
                <button
                  key={column}
                  type="button"
                  onClick={() => onSelectCue(beat.cue!.table, column)}
                  title={`Inspect ${beat.cue!.table}.${column} in Schema explorer`}
                  className="inline-flex min-h-7 items-center rounded-md border border-forest-900/15 bg-white px-2 py-0.5 transition hover:border-forest-700/45 hover:bg-gold-300/20"
                >
                  <code className="font-mono text-[11px] font-semibold text-forest-800">
                    {column}
                  </code>
                </button>
              ) : (
                <code
                  key={column}
                  className="rounded-md border border-forest-900/10 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-forest-800"
                >
                  {column}
                </code>
              ),
            )}
            {onSelectCue ? (
              <span className="text-[10px] font-semibold text-forest-700/75">
                Tap pill to inspect column
              </span>
            ) : null}
          </div>
        ) : null}

        {showClarify && beat.clarify ? (
          <div
            className="rounded-2xl border-2 border-forest-950/20 bg-[#fff8e4] p-3.5"
            data-testid="story-clarify-panel"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-forest-900">
              <HelpCircle className="h-3.5 w-3.5 text-[#855d0f]" aria-hidden="true" />
              Analyst judgment · Ask before querying
            </p>
            <p className="mt-1 text-xs font-bold text-forest-950">{beat.clarify.prompt}</p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {beat.clarify.options.map((option, index) => {
                const picked = clarifyChoice === index;
                return (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => {
                      setClarifyChoice(index);
                      if (audioOn) {
                        if (option.correct) getStoryAudio().playVerifiedStamp();
                        else getStoryAudio().playBubblePop();
                      }
                    }}
                    className={cn(
                      "min-h-10 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700",
                      picked
                        ? option.correct
                          ? "border-forest-950 bg-lime-200/85 text-forest-950 shadow-[2px_2px_0_#163827]"
                          : "border-coral-500 bg-coral-300/25 text-forest-950"
                        : "border-forest-950/15 bg-white text-forest-900 hover:border-forest-950/40",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {selectedClarify ? (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-forest-950/15 bg-white p-2.5">
                {clarifySpeaker?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={withBasePath(clarifySpeaker.avatar)}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-full border border-forest-950 object-cover object-top"
                  />
                ) : null}
                <p className="text-xs leading-relaxed text-forest-950">
                  <span className="font-extrabold text-forest-950">
                    {clarifySpeaker?.name ?? "Stakeholder"}:{" "}
                  </span>
                  {selectedClarify.reply}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {beat.postgresTip ? (
          <p className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#1f6a8f]/25 bg-[#e4f3fb]/65 px-3 py-1.5 text-[11px] font-semibold text-[#0d3247]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1f6a8f]" aria-hidden="true" />
            <span className="font-black uppercase tracking-[0.1em] text-[#1f6a8f]">Postgres:</span>
            <span>{beat.postgresTip}</span>
          </p>
        ) : null}

        {showTranscript ? (
          <div
            className="rounded-2xl border-2 border-forest-950/15 bg-white p-3"
            data-testid="story-transcript"
          >
            <p className="mb-2 text-[10px] font-black uppercase tracking-[0.14em] text-forest-700">
              Full scene script (click any line to jump)
            </p>
            <ol className="space-y-1.5">
              {beat.lines.map((entry, idx) => {
                const entrySpeaker = resolveSpeaker(entry, world);
                const entryChar = getStoryCharacter(world, entry.speaker);
                const active = idx === safeIndex;
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => goToLine(idx)}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition",
                        active ? "bg-lime-200/55 font-bold text-forest-950" : "hover:bg-cream-100",
                      )}
                    >
                      {entryChar?.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={withBasePath(entryChar.avatar)}
                          alt=""
                          className="mt-0.5 h-6 w-6 shrink-0 rounded-full border border-forest-950 object-cover object-top"
                        />
                      ) : (
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-900/10 font-mono text-[10px] font-bold text-forest-800">
                          {idx + 1}
                        </span>
                      )}
                      <span className="min-w-0 leading-relaxed">
                        <span className="font-extrabold" style={{ color: entrySpeaker.color }}>
                          {entrySpeaker.name}:{" "}
                        </span>
                        {entry.text}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}

        {showData && hasDataBoard ? (
          <div className="rounded-2xl border-2 border-forest-950/15 bg-[#fffcf4] p-3.5">
            <StoryDataBoard worldId={world.id} beatId={beat.dataBoard ?? beat.id} solved={solved} />
          </div>
        ) : null}

        {showAfter && beat.after ? (
          <div
            className="rounded-2xl border-2 border-forest-950 bg-lime-200/70 p-3 shadow-[3px_3px_0_#163827]"
            data-testid="story-after"
          >
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-forest-900">
              After your query
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {beat.after.map((afterLine, index) => {
                const afterSpeaker = resolveSpeaker(afterLine, world);
                const afterChar = getStoryCharacter(world, afterLine.speaker);
                return (
                  <div
                    key={index}
                    className="flex items-start gap-2 rounded-xl border border-forest-950/15 bg-white/90 p-2"
                  >
                    {afterChar?.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={withBasePath(afterChar.avatar)}
                        alt=""
                        className="h-8 w-8 shrink-0 rounded-full border border-forest-950 object-cover object-top"
                      />
                    ) : null}
                    <p className="text-xs leading-relaxed text-forest-950">
                      <span
                        className="font-extrabold"
                        style={{ color: afterSpeaker.color }}
                      >
                        {afterSpeaker.name}:{" "}
                      </span>
                      {afterLine.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
