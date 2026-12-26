/**
 * Lightweight client-side preferences for the story stage (separate from
 * progress storage `querypath:data:v1` so resetting progress never breaks UX
 * settings and UX settings never pollute exported progress records).
 */

export const STORY_PREFS_KEY = "querypath:story-prefs:v1";

export type StoryPlaybackRate = 0.9 | 1 | 1.25;

export type StoryPrefs = {
  hidden: boolean;
  voiceOn: boolean;
  ambienceOn: boolean;
  playbackRate: StoryPlaybackRate;
};

export const DEFAULT_STORY_PREFS: StoryPrefs = {
  hidden: false,
  voiceOn: true,
  ambienceOn: true,
  playbackRate: 1,
};

function isRate(value: unknown): value is StoryPlaybackRate {
  return value === 0.9 || value === 1 || value === 1.25;
}

export function readStoryPrefs(): StoryPrefs {
  try {
    if (typeof window === "undefined" || !window.localStorage) return DEFAULT_STORY_PREFS;
    const raw = window.localStorage.getItem(STORY_PREFS_KEY);
    if (!raw) return DEFAULT_STORY_PREFS;
    const parsed = JSON.parse(raw) as Partial<StoryPrefs> | null;
    if (!parsed || typeof parsed !== "object") return DEFAULT_STORY_PREFS;
    return {
      hidden: typeof parsed.hidden === "boolean" ? parsed.hidden : false,
      voiceOn: typeof parsed.voiceOn === "boolean" ? parsed.voiceOn : true,
      ambienceOn: typeof parsed.ambienceOn === "boolean" ? parsed.ambienceOn : true,
      playbackRate: isRate(parsed.playbackRate) ? parsed.playbackRate : 1,
    };
  } catch {
    return DEFAULT_STORY_PREFS;
  }
}

export function writeStoryPrefs(patch: Partial<StoryPrefs>): StoryPrefs {
  const next: StoryPrefs = { ...readStoryPrefs(), ...patch };
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORY_PREFS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore blocked/full storage.
  }
  return next;
}
