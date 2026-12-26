/**
 * Story scenes: short character-driven openings for guided project tasks.
 * Content lives in `content/stories`; rendering lives in `components/story`.
 */

export type StoryMood =
  | "neutral"
  | "happy"
  | "curious"
  | "thinking"
  | "surprised"
  | "determined";

export type StoryHairStyle = "bun" | "curls" | "crop" | "sweep";

export type StoryDetail =
  | "glasses"
  | "apron"
  | "headphones"
  | "turtleneck"
  | "lapels"
  | "earrings";

/** Visual configuration for the shared SVG character rig. */
export type StoryLook = {
  skin: string;
  hair: string;
  hairStyle: StoryHairStyle;
  top: string;
  accent: string;
  details: StoryDetail[];
};

/** Accessible nameplate colors for a character (all pass AA on cream). */
export type StoryTone = {
  strong: string;
  soft: string;
  ink: string;
};

export type StoryCharacter = {
  id: string;
  name: string;
  role: string;
  tone: StoryTone;
  look: StoryLook;
};

export type StoryLine = {
  /** A character id, "you" for the learner's role, or "narrator". */
  speaker: string;
  text: string;
  mood?: StoryMood;
};

/** Illustrated backdrops available to story scenes (see components/story/backdrops). */
export const STORY_BACKDROP_IDS = [
  "cafe-street",
  "cafe-counter",
  "cafe-waterfront",
  "cafe-terrace",
] as const;

export type StoryBackdropId = (typeof STORY_BACKDROP_IDS)[number];

export type StoryCue = {
  table: string;
  columns: string[];
};

export type StoryFactCheck = {
  /** Expected row count returned by the task's reference solution. */
  rowCount?: number;
  /** Result cell values that must appear in the task's reference output. */
  includes?: string[];
};

export type StoryBackdrop = {
  id: StoryBackdropId;
  /** Description of the illustration for screen readers. */
  alt: string;
};

export type StoryBeat = {
  /** "intro", a task id, or "outro". */
  id: string;
  title: string;
  backdrop: StoryBackdropId;
  /** Character ids shown on stage (left to right, 1–2). */
  cast: string[];
  cue?: StoryCue;
  /** Optional automated assertions pinning numeric/name claims in `after`. */
  expect?: StoryFactCheck;
  lines: StoryLine[];
  /** Optional reaction lines revealed once the task is passed. */
  after?: StoryLine[];
};

export type StoryWorld = {
  id: string;
  projectId: string;
  title: string;
  /** Who the learner plays, for example "Owner-strategist, Harbor Café Circle". */
  roleLabel: string;
  premise: string;
  cast: StoryCharacter[];
  backdrops: StoryBackdrop[];
  /** Scene order: "intro", every project task id, then optional "outro". */
  order: string[];
  beats: Record<string, StoryBeat>;
};
