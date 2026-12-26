"use client";

import type { ComponentType } from "react";
import { CafeDataBoard } from "../cafe-data-board";
import { AiReviewDataBoard } from "./ai-review-board";
import { BookstoreDataBoard } from "./bookstore-board";
import { HarborGoodsDataBoard } from "./harbor-goods-board";
import { InterviewRoomDataBoard } from "./interview-room-board";
import { LibraryDataBoard } from "./library-board";

export type DataBoardProps = {
  beatId: string;
  solved?: boolean;
};

const PulseBoard: ComponentType<DataBoardProps> = ({ beatId }) => (
  <HarborGoodsDataBoard mode="pulse" beatId={beatId} />
);
const FulfillmentBoard: ComponentType<DataBoardProps> = ({ beatId }) => (
  <HarborGoodsDataBoard mode="fulfillment" beatId={beatId} />
);
const GrowthBoard: ComponentType<DataBoardProps> = ({ beatId }) => (
  <HarborGoodsDataBoard mode="growth" beatId={beatId} />
);
const CapstoneBoard: ComponentType<DataBoardProps> = ({ beatId }) => (
  <HarborGoodsDataBoard mode="capstone" beatId={beatId} />
);

const DATA_BOARD_REGISTRY: Record<string, ComponentType<DataBoardProps>> = {
  "readwell-bookstore": BookstoreDataBoard,
  "harbor-cafes": CafeDataBoard,
  "harbor-goods-pulse": PulseBoard,
  "harbor-goods-fulfillment": FulfillmentBoard,
  "ai-review-studio": AiReviewDataBoard,
  "riverbend-library": LibraryDataBoard,
  "harbor-goods-growth": GrowthBoard,
  "sql-interview-room": InterviewRoomDataBoard,
  "harbor-goods-capstone": CapstoneBoard,
};

/**
 * Pluggable interactive data-board renderer keyed by story world ID.
 * Each dataset world registers its own live-SQLite visual board here.
 */
export function StoryDataBoard({
  worldId,
  beatId,
  solved = false,
}: {
  worldId: string;
  beatId: string;
  solved?: boolean;
}) {
  const Board = DATA_BOARD_REGISTRY[worldId];
  if (!Board) return null;
  return <Board beatId={beatId} solved={solved} />;
}

export function hasRegisteredDataBoard(worldId: string): boolean {
  return Boolean(DATA_BOARD_REGISTRY[worldId]);
}
