import type {
  StoryBackdrop,
  StoryBeat,
  StoryCharacter,
  StoryLine,
  StoryMood,
  StoryWorld,
} from "./types";

export type SpeakerKind = "character" | "you" | "narrator";

export type ResolvedSpeaker = {
  id: string;
  name: string;
  role: string | null;
  kind: SpeakerKind;
  color: string;
  soft: string;
  ink: string;
};

const YOU_SPEAKER: Omit<ResolvedSpeaker, "role"> = {
  id: "you",
  name: "You",
  kind: "you",
  color: "#163827",
  soft: "#eef5ef",
  ink: "#10291d",
};

const NARRATOR_SPEAKER: ResolvedSpeaker = {
  id: "narrator",
  name: "Narrator",
  role: null,
  kind: "narrator",
  color: "#2f5942",
  soft: "#f8f3e6",
  ink: "#24352b",
};

export const STORY_MOODS: StoryMood[] = [
  "neutral",
  "happy",
  "curious",
  "thinking",
  "surprised",
  "determined",
];

export function getStoryCharacter(
  world: StoryWorld,
  characterId: string,
): StoryCharacter | null {
  return world.cast.find((character) => character.id === characterId) ?? null;
}

export function getStoryBackdrop(world: StoryWorld, backdropId: string): StoryBackdrop | null {
  return world.backdrops.find((backdrop) => backdrop.id === backdropId) ?? null;
}

/** Resolves the nameplate shown for a line. Unknown speakers fall back safely. */
export function resolveSpeaker(line: StoryLine, world: StoryWorld): ResolvedSpeaker {
  if (line.speaker === "you") {
    return { ...YOU_SPEAKER, role: world.roleLabel };
  }
  if (line.speaker === "narrator") {
    return NARRATOR_SPEAKER;
  }
  const character = getStoryCharacter(world, line.speaker);
  if (!character) {
    return {
      ...NARRATOR_SPEAKER,
      id: line.speaker,
      name: line.speaker,
    };
  }
  return {
    id: character.id,
    name: character.name,
    role: character.role,
    kind: "character",
    color: character.tone.strong,
    soft: character.tone.soft,
    ink: character.tone.ink,
  };
}

/**
 * The on-stage character who should animate as speaking for this line.
 * Returns null for the narrator, the learner, or a speaker who is off-stage.
 */
export function speakingCharacterId(beat: StoryBeat, line: StoryLine): string | null {
  if (line.speaker === "you" || line.speaker === "narrator") return null;
  return beat.cast.includes(line.speaker) ? line.speaker : null;
}

export function storyLineTotal(beat: StoryBeat): number {
  return beat.lines.length;
}

export function isFirstLine(index: number): boolean {
  return index <= 0;
}

export function isLastLine(index: number, total: number): boolean {
  return total <= 0 || index >= total - 1;
}

export function nextLineIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(index, 0) + 1, total - 1);
}

export function previousLineIndex(index: number): number {
  return Math.max(index - 1, 0);
}

/** Reading-time delay used by the optional auto-play control. */
export function autoAdvanceDelayMs(text: string): number {
  return Math.min(7000, Math.max(2800, 2200 + text.length * 28));
}

/**
 * Facial mood shown for an on-stage character. When a task is solved and has
 * post-solve reaction lines, characters react using their reaction mood
 * (falling back to "happy") instead of staying neutral or tense.
 */
export function resolveCharacterMood(
  beat: StoryBeat,
  characterId: string,
  activeLine: StoryLine,
  solved: boolean,
): StoryMood {
  const speaking = speakingCharacterId(beat, activeLine) === characterId;
  if (solved && beat.after && beat.after.length > 0) {
    const reaction = beat.after.find((line) => line.speaker === characterId);
    if (reaction) return reaction.mood ?? "happy";
    return speaking ? (activeLine.mood ?? "happy") : "happy";
  }
  return speaking ? (activeLine.mood ?? "neutral") : "neutral";
}

/** 1-based position of a beat in the world's scene order, or 0 when unknown. */
export function scenePosition(world: StoryWorld, beatId: string): number {
  const index = world.order.indexOf(beatId);
  return index >= 0 ? index + 1 : 0;
}
