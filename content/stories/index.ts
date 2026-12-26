import type { StoryWorld } from "@/lib/story/types";
import { aiReviewStudioStory } from "./ai-review-studio";
import { harborCafesStory } from "./harbor-cafes";
import {
  harborGoodsCapstoneStory,
  harborGoodsFulfillmentStory,
  harborGoodsGrowthStory,
  harborGoodsPulseStory,
} from "./harbor-goods";
import { sqlInterviewRoomStory } from "./interview-room";
import { readwellBookstoreStory } from "./readwell-bookstore";
import { riverbendLibraryStory } from "./riverbend-library";

/** Story worlds, one for every guided project and capstone in the course. */
export const storyWorlds: StoryWorld[] = [
  readwellBookstoreStory,
  harborCafesStory,
  harborGoodsPulseStory,
  harborGoodsFulfillmentStory,
  aiReviewStudioStory,
  riverbendLibraryStory,
  harborGoodsGrowthStory,
  sqlInterviewRoomStory,
  harborGoodsCapstoneStory,
];

export function getStoryForProject(projectId: string): StoryWorld | null {
  return storyWorlds.find((world) => world.projectId === projectId) ?? null;
}

export function getStoryById(storyId: string): StoryWorld | null {
  return storyWorlds.find((world) => world.id === storyId) ?? null;
}
