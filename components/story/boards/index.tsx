"use client";

import type { ComponentType } from "react";
import { CafeDataBoard } from "../cafe-data-board";

export type DataBoardProps = {
  beatId: string;
  solved?: boolean;
};

const DATA_BOARD_REGISTRY: Record<string, ComponentType<DataBoardProps>> = {
  "harbor-cafes": CafeDataBoard,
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
