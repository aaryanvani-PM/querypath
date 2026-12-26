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
  /** Optional illustrated portrait image path (relative to public/). */
  avatar?: string;
};

export type StoryCameraFocus = "wide" | "left" | "right" | "closeup";

export type StoryLine = {
  /** A character id, "you" for the learner's role, or "narrator". */
  speaker: string;
  text: string;
  mood?: StoryMood;
  /** Optional manga camera framing focusing the illustration on the speaker. */
  camera?: StoryCameraFocus;
  /** Optional per-line panel image override (relative to public/) for real multi-frame manga cuts. */
  image?: string;
  /** Optional pre-generated neural voice clip path (relative to public/) — replaces robotic SpeechSynthesis. */
  audio?: string;
  /** Optional short comic sound effect displayed inside the panel (e.g. "CLINK!"). */
  sfx?: string;
};

/** Illustrated backdrops available to story scenes (see components/story/backdrops). */
export const STORY_BACKDROP_IDS = [
  "cafe-street",
  "cafe-counter",
  "cafe-waterfront",
  "cafe-terrace",
  "bookstore",
  "warehouse-office",
  "library",
  "interview-room",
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

export type StoryClarifyOption = {
  label: string;
  /** Marks the strongest stakeholder question or data assumption to check first. */
  correct?: boolean;
  /** In-character answer revealing why this assumption matters in the SQL query. */
  reply: string;
};

export type StoryClarify = {
  prompt: string;
  /** Character id who answers your clarifying question. */
  speaker: string;
  options: StoryClarifyOption[];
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
  /** Optional bespoke illustrated scene image path (relative to public/). */
  sceneImage?: string;
  /** Optional looping MP4/WebM clip path (relative to public/) for future animated scenes. */
  videoClip?: string;
  /** Optional alt description for `sceneImage`. */
  sceneAlt?: string;
  /** Optional interactive data-board visualization id matched to this beat. */
  dataBoard?: string;
  /** Optional stakeholder clarifying-question exercise teaching analyst judgment. */
  clarify?: StoryClarify;
  /** Optional 1-line PostgreSQL dialect note for interview buyers. */
  postgresTip?: string;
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
