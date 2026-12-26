import type { StoryWorld } from "@/lib/story/types";
import { harborCafesStory } from "./harbor-cafes";

/** Story worlds, one per guided project that has scenes (currently the pilot). */
export const storyWorlds: StoryWorld[] = [harborCafesStory];

export function getStoryForProject(projectId: string): StoryWorld | null {
  return storyWorlds.find((world) => world.projectId === projectId) ?? null;
}

export function getStoryById(storyId: string): StoryWorld | null {
  return storyWorlds.find((world) => world.id === storyId) ?? null;
}
