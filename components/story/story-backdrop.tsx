import type { ComponentType } from "react";
import type { StoryBackdropId } from "@/lib/story/types";
import { BookstoreBackdrop } from "./backdrops/bookstore";
import { CafeCounterBackdrop } from "./backdrops/cafe-counter";
import { CafeStreetBackdrop } from "./backdrops/cafe-street";
import { CafeTerraceBackdrop } from "./backdrops/cafe-terrace";
import { CafeWaterfrontBackdrop } from "./backdrops/cafe-waterfront";
import { InterviewRoomBackdrop } from "./backdrops/interview-room";
import { LibraryBackdrop } from "./backdrops/library";
import { WarehouseOfficeBackdrop } from "./backdrops/warehouse-office";

type BackdropComponent = ComponentType<{ label: string }>;

const BACKDROPS: Record<StoryBackdropId, BackdropComponent> = {
  "cafe-street": CafeStreetBackdrop,
  "cafe-counter": CafeCounterBackdrop,
  "cafe-waterfront": CafeWaterfrontBackdrop,
  "cafe-terrace": CafeTerraceBackdrop,
  bookstore: BookstoreBackdrop,
  "warehouse-office": WarehouseOfficeBackdrop,
  library: LibraryBackdrop,
  "interview-room": InterviewRoomBackdrop,
};

type StoryBackdropProps = {
  backdropId: StoryBackdropId;
  label: string;
};

/** Renders the original illustrated backdrop for a story scene. */
export function StoryBackdrop({ backdropId, label }: StoryBackdropProps) {
  const Backdrop = BACKDROPS[backdropId];
  if (!Backdrop) {
    return (
      <div
        className="absolute inset-0 bg-gradient-to-br from-forest-100 via-cream-100 to-gold-300/45"
        aria-hidden="true"
      />
    );
  }
  return <Backdrop label={label} />;
}
