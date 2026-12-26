/**
 * Client-side external store for Phase 0 funnel events and waitlist leads.
 *
 * Pages subscribe with `useSyncExternalStore` (server snapshot = empty list)
 * and write through `trackFunnelEvent`, so the organizer funnel view stays in
 * sync during client-side navigation without any backend.
 */
import {
  FUNNEL_STORAGE_KEY,
  clearFunnelData,
  readFunnelStore,
  trackEvent,
  type FunnelEvent,
  type FunnelEventName,
  type FunnelProps,
  type TrackEventOptions,
} from "./funnel";
import {
  WAITLIST_STORAGE_KEY,
  clearWaitlistLeads,
  readWaitlistLeads,
  type WaitlistLead,
} from "./waitlist";

const EMPTY_EVENTS: FunnelEvent[] = [];
const EMPTY_LEADS: WaitlistLead[] = [];

const listeners = new Set<() => void>();
let eventsCache: FunnelEvent[] | undefined;
let leadsCache: WaitlistLead[] | undefined;
let storageBound = false;

function emit(): void {
  for (const listener of Array.from(listeners)) listener();
}

function bindStorageListener(): void {
  if (storageBound || typeof window === "undefined") return;
  storageBound = true;
  window.addEventListener("storage", (event) => {
    if (
      event.key !== null &&
      event.key !== FUNNEL_STORAGE_KEY &&
      event.key !== WAITLIST_STORAGE_KEY
    ) {
      return;
    }
    invalidateValidationStore();
  });
}

export function subscribeValidationStore(listener: () => void): () => void {
  listeners.add(listener);
  bindStorageListener();
  return () => {
    listeners.delete(listener);
  };
}

/** Stable snapshot of stored funnel events; empty until hydrated in the browser. */
export function getFunnelEventsSnapshot(): FunnelEvent[] {
  bindStorageListener();
  if (eventsCache === undefined) eventsCache = readFunnelStore().events;
  return eventsCache;
}

/** Stable snapshot of stored waitlist leads; empty until hydrated in the browser. */
export function getWaitlistLeadsSnapshot(): WaitlistLead[] {
  bindStorageListener();
  if (leadsCache === undefined) leadsCache = readWaitlistLeads();
  return leadsCache;
}

export function getEmptyEventsSnapshot(): FunnelEvent[] {
  return EMPTY_EVENTS;
}

export function getEmptyLeadsSnapshot(): WaitlistLead[] {
  return EMPTY_LEADS;
}

/** Forgets cached reads and notifies subscribers (use after external storage writes). */
export function invalidateValidationStore(): void {
  eventsCache = undefined;
  leadsCache = undefined;
  emit();
}

/** Records a funnel event and keeps subscribers in sync. */
export function trackFunnelEvent(
  name: FunnelEventName,
  props: FunnelProps = {},
  options: TrackEventOptions = {},
): FunnelEvent | null {
  const event = trackEvent(name, props, options);
  if (options.storage === undefined) invalidateValidationStore();
  return event;
}

/** Clears local funnel events and waitlist leads (organizer reset). */
export function clearLocalValidationData(): void {
  clearFunnelData();
  clearWaitlistLeads();
  invalidateValidationStore();
}

/** Re-reads storage and notifies subscribers (for example after a waitlist submit). */
export function refreshValidationStore(): void {
  invalidateValidationStore();
}
