/**
 * Client-side external store for readiness-check attempts.
 *
 * `components/interview/sampler-check.tsx` subscribes with
 * `useSyncExternalStore` so saved attempts hydrate without a setState-in-effect
 * and update immediately after an attempt is persisted.
 */
import {
  SAMPLER_STORAGE_KEY,
  clearSamplerStore,
  readSamplerStore,
  saveSamplerAttempt,
  type SamplerAttempt,
} from "./sampler";

const listeners = new Set<() => void>();
let cache: SamplerAttempt[] | undefined;
let storageBound = false;

function emit(): void {
  for (const listener of Array.from(listeners)) listener();
}

function bindStorageListener(): void {
  if (storageBound || typeof window === "undefined") return;
  storageBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== SAMPLER_STORAGE_KEY) return;
    cache = undefined;
    emit();
  });
}

function readAttempts(): SamplerAttempt[] {
  if (cache === undefined) cache = readSamplerStore().attempts;
  return cache;
}

export function subscribeSamplerAttempts(listener: () => void): () => void {
  listeners.add(listener);
  bindStorageListener();
  return () => {
    listeners.delete(listener);
  };
}

/** Stable client snapshot; null on the server and during hydration. */
export function getSamplerAttemptsSnapshot(): SamplerAttempt[] {
  bindStorageListener();
  return readAttempts();
}

export function getSamplerAttemptsServerSnapshot(): SamplerAttempt[] | null {
  return null;
}

/** Saves an attempt locally and notifies subscribers. Returns the updated list. */
export function persistSamplerAttempt(attempt: SamplerAttempt): SamplerAttempt[] {
  const store = saveSamplerAttempt(attempt);
  cache = store.attempts;
  emit();
  return cache;
}

export function clearSamplerAttempts(): void {
  clearSamplerStore();
  cache = [];
  emit();
}

/** Test helper: forgets cached reads so a fresh storage stub is honored. */
export function resetSamplerStoreCache(): void {
  cache = undefined;
}
