import type { KeyboardEvent } from "react";

const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);
const PREV_KEYS = new Set(["ArrowUp", "ArrowLeft"]);

function moveIndex(key: string, current: number, length: number): number {
  if (length === 0) return -1;
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  if (NEXT_KEYS.has(key)) return current < 0 ? 0 : (current + 1) % length;
  if (PREV_KEYS.has(key)) return current < 0 ? length - 1 : (current - 1 + length) % length;
  return current;
}

/**
 * Arrow-key navigation for button-based radiogroups: moves focus to the next
 * enabled radio and activates it, matching native radio-group expectations.
 */
export function handleRadioKeyDown(event: KeyboardEvent<HTMLElement>) {
  if (
    !NEXT_KEYS.has(event.key) &&
    !PREV_KEYS.has(event.key) &&
    event.key !== "Home" &&
    event.key !== "End"
  ) {
    return;
  }
  const radios = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'),
  );
  if (radios.length === 0) return;
  const current = radios.indexOf(document.activeElement as HTMLButtonElement);
  const next = moveIndex(event.key, current, radios.length);
  if (next < 0) return;
  event.preventDefault();
  radios[next].focus();
  radios[next].click();
}

/**
 * Arrow-key navigation for tablists: moves focus and activates the target tab
 * so the corresponding panel switches immediately.
 */
export function handleTabKeyDown(event: KeyboardEvent<HTMLElement>) {
  if (
    !NEXT_KEYS.has(event.key) &&
    !PREV_KEYS.has(event.key) &&
    event.key !== "Home" &&
    event.key !== "End"
  ) {
    return;
  }
  const tabs = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'),
  );
  if (tabs.length === 0) return;
  const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
  const next = moveIndex(event.key, current, tabs.length);
  if (next < 0) return;
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
}
