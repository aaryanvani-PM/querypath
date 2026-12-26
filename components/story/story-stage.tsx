"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Database,
  Eye,
  EyeOff,
  Pause,
  Play,
  UserRound,
} from "lucide-react";
import type { StoryBeat, StoryWorld } from "@/lib/story/types";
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
import { cn } from "@/lib/cn";
import { CARD } from "@/lib/theme";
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

const STAGE_BTN =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-40";
const STAGE_BTN_PRIMARY = cn(STAGE_BTN, "bg-forest-900 text-cream-50 hover:bg-forest-800");
const STAGE_BTN_GHOST = cn(
  STAGE_BTN,
  "border border-forest-900/15 bg-white/70 text-forest-900 hover:border-forest-900/30 hover:bg-white",
);
const STAGE_BTN_QUIET = cn(STAGE_BTN, "text-forest-800 hover:bg-forest-900/8");

/**
 * Inline illustrated story scene for a guided-project task. Rendered above the
 * task brief and workbench (never as a blocking modal), so the SQL editor is
 * always available while the scene plays.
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

  const total = beat.lines.length;
  const safeIndex = Math.min(lineIndex, Math.max(total - 1, 0));
  const line = beat.lines[safeIndex];
  const last = isLastLine(safeIndex, total);
  const first = isFirstLine(safeIndex);
  const isPlaying = playing && !last;

  useEffect(() => {
    if (!playing || last) return;
    const current = beat.lines[lineIndex];
    if (!current) return;
    const timer = window.setTimeout(() => {
      const next = nextLineIndex(lineIndex, total);
      setLineIndex(next);
      if (isLastLine(next, total)) setPlaying(false);
    }, autoAdvanceDelayMs(current.text));
    return () => window.clearTimeout(timer);
  }, [playing, last, lineIndex, total, beat.lines]);

  const speaker = resolveSpeaker(line, world);
  const activeCharacterId = speakingCharacterId(beat, line);
  const backdrop = getStoryBackdrop(world, beat.backdrop);
  const backdropAlt = backdrop?.alt ?? `${beat.title} scene`;
  const showAfter = solved && Boolean(beat.after && beat.after.length > 0);
  const hasMultipleCast = beat.cast.length > 1;

  const goNext = () => {
    setPlaying(false);
    setLineIndex((index) => nextLineIndex(index, total));
  };

  const goBack = () => {
    setPlaying(false);
    setLineIndex((index) => previousLineIndex(index));
  };

  const togglePlay = () => {
    if (isPlaying) {
      setPlaying(false);
      return;
    }
    if (last) setLineIndex(0);
    setPlaying(true);
  };

  if (hidden) {
    return (
      <section
        aria-label={`Story scene ${sceneNumber}: ${beat.title} (hidden)`}
        data-testid="story-stage-collapsed"
        className={cn(
          CARD,
          "mb-5 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5",
        )}
      >
        <p className="flex min-w-0 items-center gap-2 text-xs font-bold text-forest-800">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Story hidden · Scene {sceneNumber} of {sceneCount}: {beat.title}
          </span>
        </p>
        {onToggleHidden ? (
          <button type="button" onClick={onToggleHidden} className={STAGE_BTN_GHOST}>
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
      className={cn(CARD, "mb-5 overflow-hidden")}
    >
      <div className="grid md:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
        {/* Illustration */}
        <div className="relative min-h-[210px] overflow-hidden bg-forest-100 sm:min-h-[250px] md:min-h-[330px]">
          <StoryBackdrop backdropId={beat.backdrop} label={backdropAlt} />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-950/55 via-forest-950/5 to-transparent"
            aria-hidden="true"
          />
          <p className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] items-start gap-1.5 rounded-2xl bg-forest-950/90 px-3 py-1.5 text-[11px] font-bold leading-snug text-cream-50">
            <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>You · {world.roleLabel}</span>
          </p>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-around gap-2 px-4 sm:px-8 md:px-5">
            {beat.cast.map((characterId) => {
              const character = getStoryCharacter(world, characterId);
              if (!character) return null;
              const speaking = activeCharacterId === characterId;
              return (
                <StoryCharacter
                  key={character.id}
                  character={character}
                  speaking={speaking}
                  mood={resolveCharacterMood(beat, characterId, line, solved)}
                  className={cn(
                    "max-w-[170px] drop-shadow-[0_10px_18px_rgba(8,26,18,0.35)]",
                    hasMultipleCast ? "w-[40%] sm:w-[34%]" : "w-[46%] sm:w-[36%]",
                  )}
                />
              );
            })}
          </div>
        </div>

        {/* Dialogue */}
        <div className="flex min-w-0 flex-col p-4 sm:p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700">
            Story scene {sceneNumber} of {sceneCount}
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold leading-tight tracking-tight text-forest-950 sm:text-2xl">
            {beat.title}
          </h2>
          {beat.id === "intro" ? (
            <p className="mt-2 text-xs leading-relaxed text-forest-800">{world.premise}</p>
          ) : null}

          <div className="mt-3.5 flex items-center gap-2">
            <span className="flex items-center gap-1" aria-hidden="true">
              {beat.lines.map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    index === safeIndex
                      ? "w-5 bg-forest-700"
                      : index < safeIndex
                        ? "w-1.5 bg-forest-500"
                        : "w-1.5 bg-forest-900/15",
                  )}
                />
              ))}
            </span>
            <span
              className="text-[11px] font-bold text-forest-700"
              data-testid="story-line-count"
            >
              Line {safeIndex + 1} of {total}
            </span>
          </div>

          <div className="mt-2.5 flex-1" aria-live="polite" aria-atomic="true">
            <div
              key={safeIndex}
              className="story-line-enter"
              data-testid="story-line"
              data-speaker={speaker.id}
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: speaker.color }}
                    aria-hidden="true"
                  />
                  <span
                    className="text-sm font-extrabold"
                    style={{ color: speaker.color }}
                    data-testid="story-speaker"
                  >
                    {speaker.name}
                  </span>
                </span>
                {speaker.role ? (
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-forest-700">
                    {speaker.role}
                  </span>
                ) : null}
              </div>
              <p
                className={cn(
                  "mt-1 text-[15px] leading-relaxed text-forest-950",
                  speaker.kind === "narrator" && "italic text-forest-800",
                )}
              >
                {line.text}
              </p>
            </div>
          </div>

          {beat.cue ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5" data-testid="story-cue">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest-700">
                <Database className="h-3 w-3" aria-hidden="true" />
                Data cue
              </span>
              {onSelectCue ? (
                <button
                  type="button"
                  onClick={() => onSelectCue(beat.cue!.table)}
                  title={`Open ${beat.cue.table} in Schema explorer`}
                  className="inline-flex min-h-7 items-center rounded-md bg-forest-900 px-2 py-0.5 transition hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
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
                    className="inline-flex min-h-7 items-center rounded-md border border-forest-900/15 bg-white px-2 py-0.5 transition hover:border-forest-700/45 hover:bg-gold-300/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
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
            </div>
          ) : null}

          {showAfter && beat.after ? (
            <div
              className="mt-3 rounded-2xl border border-lime-500/45 bg-lime-200/40 p-3"
              data-testid="story-after"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest-800">
                After your query
              </p>
              <div className="mt-1.5 space-y-1.5">
                {beat.after.map((afterLine, index) => {
                  const afterSpeaker = resolveSpeaker(afterLine, world);
                  return (
                    <p key={index} className="text-xs leading-relaxed text-forest-950">
                      <span
                        className="font-extrabold"
                        style={{ color: afterSpeaker.color }}
                      >
                        {afterSpeaker.name}:{" "}
                      </span>
                      {afterLine.text}
                    </p>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={goBack} disabled={first} className={STAGE_BTN_GHOST}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={last}
              className={STAGE_BTN_PRIMARY}
            >
              {last ? "End of scene" : "Next"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              disabled={total < 2}
              className={STAGE_BTN_GHOST}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isPlaying ? "Pause" : "Play"}
            </button>
            {onToggleHidden ? (
              <button
                type="button"
                onClick={onToggleHidden}
                className={cn(STAGE_BTN_QUIET, "ml-auto")}
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Hide story
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
