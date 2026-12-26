import { stripBasePath } from "@/lib/site";

/**
 * Phase 0 funnel measurement: privacy-first, local-first event tracking.
 *
 * Events are stored in localStorage (`querypath:funnel:v1`) so the static
 * GitHub Pages build needs no backend. When `NEXT_PUBLIC_ANALYTICS_ENDPOINT`
 * is configured, events are also beamed there (and pushed to `window.dataLayer`
 * for GTM/Plausible-style tag setups). First-touch UTM attribution is captured
 * once per browser and attached to every event.
 */

export const FUNNEL_STORAGE_KEY = "querypath:funnel:v1";
export const FUNNEL_MAX_EVENTS = 2000;

export const FUNNEL_EVENT_NAMES = [
  "landing_view",
  "start_cta_click",
  "sampler_start",
  "sampler_question_graded",
  "sampler_complete",
  "waitlist_submit",
  "founding_cta_click",
  "paywall_view",
  "plan_toggle",
  "checkout_click",
  "locked_card_click",
  "mock_license_activate",
  "mock_license_reset",
] as const;

export type FunnelEventName = (typeof FUNNEL_EVENT_NAMES)[number];

const EVENT_NAME_SET = new Set<string>(FUNNEL_EVENT_NAMES);

export type FunnelPropValue = string | number | boolean | null;
export type FunnelProps = Record<string, FunnelPropValue>;

export type FunnelStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type Attribution = {
  /** utm_source, external referrer hostname, or "direct". */
  source: string;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  term: string | null;
  /** Full external referrer URL when the visit came from another site. */
  referrer: string | null;
  landingPath: string;
};

export type FunnelEvent = {
  id: string;
  name: FunnelEventName;
  props: FunnelProps;
  path: string;
  at: string;
  attribution: Attribution | null;
};

export type FunnelStore = {
  version: 1;
  firstTouch: Attribution | null;
  events: FunnelEvent[];
};

export type PageContext = {
  search: string;
  referrer: string;
  pathname: string;
  origin?: string;
};

function defaultStorage(): FunnelStorage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    // Browser storage can be blocked (private mode, sandboxed frames).
  }
  return null;
}

function emptyStore(): FunnelStore {
  return { version: 1, firstTouch: null, events: [] };
}

function clip(value: string, max = 200): string {
  return value.length > max ? value.slice(0, max) : value;
}

function toStringOrNull(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? clip(trimmed, max) : null;
}

function parseAttribution(value: unknown): Attribution | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const source = toStringOrNull(record.source, 120);
  const landingPath = toStringOrNull(record.landingPath, 200);
  if (!source || !landingPath) return null;
  return {
    source,
    medium: toStringOrNull(record.medium, 120),
    campaign: toStringOrNull(record.campaign, 120),
    content: toStringOrNull(record.content, 120),
    term: toStringOrNull(record.term, 120),
    referrer: toStringOrNull(record.referrer, 400),
    landingPath,
  };
}

function parseProps(value: unknown): FunnelProps {
  if (!value || typeof value !== "object") return {};
  const result: FunnelProps = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>).slice(0, 24)) {
    if (typeof raw === "string") result[key] = clip(raw, 200);
    else if (typeof raw === "number" && Number.isFinite(raw)) result[key] = raw;
    else if (typeof raw === "boolean" || raw === null) result[key] = raw;
  }
  return result;
}

function parseEvent(value: unknown): FunnelEvent | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    !EVENT_NAME_SET.has(record.name) ||
    typeof record.at !== "string"
  ) {
    return null;
  }
  return {
    id: record.id,
    name: record.name as FunnelEventName,
    props: parseProps(record.props),
    path: typeof record.path === "string" ? record.path : "/",
    at: record.at,
    attribution: parseAttribution(record.attribution),
  };
}

export function readFunnelStore(storage: FunnelStorage | null = defaultStorage()): FunnelStore {
  if (!storage) return emptyStore();
  try {
    const raw = storage.getItem(FUNNEL_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return emptyStore();
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !Array.isArray(record.events)) return emptyStore();
    const events = record.events
      .map(parseEvent)
      .filter((event): event is FunnelEvent => event !== null)
      .slice(-FUNNEL_MAX_EVENTS);
    return {
      version: 1,
      firstTouch: parseAttribution(record.firstTouch),
      events,
    };
  } catch {
    return emptyStore();
  }
}

function writeFunnelStore(store: FunnelStore, storage: FunnelStorage | null): void {
  if (!storage) return;
  try {
    storage.setItem(FUNNEL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Tracking must never break the page when storage is unavailable or full.
  }
}

function currentContext(): PageContext | null {
  if (typeof window === "undefined") return null;
  return {
    search: window.location.search,
    referrer: document.referrer,
    pathname: stripBasePath(window.location.pathname),
    origin: window.location.origin,
  };
}

/**
 * Builds a first-touch attribution record from a page URL and referrer.
 * UTM parameters win; otherwise an external referrer hostname is the source;
 * otherwise the visit is "direct".
 */
export function buildAttribution(input: PageContext): Attribution {
  const params = new URLSearchParams(input.search);
  const utm = (key: string) => toStringOrNull(params.get(key), 120);

  let referrer: string | null = null;
  let referrerSource: string | null = null;
  if (input.referrer) {
    try {
      const parsed = new URL(input.referrer);
      const here = input.origin ? new URL(input.origin) : null;
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.hostname &&
        (!here || parsed.hostname !== here.hostname)
      ) {
        referrer = clip(parsed.href, 400);
        referrerSource = parsed.hostname.replace(/^www\./, "");
      }
    } catch {
      // A malformed referrer is ignored rather than failing the event.
    }
  }

  return {
    source: utm("utm_source") ?? referrerSource ?? "direct",
    medium: utm("utm_medium"),
    campaign: utm("utm_campaign"),
    content: utm("utm_content"),
    term: utm("utm_term"),
    referrer,
    landingPath: input.pathname || "/",
  };
}

function createEventId(now: Date): string {
  return `evt-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function bridgeEvent(event: FunnelEvent): void {
  if (typeof window === "undefined") return;
  try {
    const scope = window as unknown as { dataLayer?: unknown[] };
    if (!Array.isArray(scope.dataLayer)) scope.dataLayer = [];
    scope.dataLayer.push({ event: event.name, ...event.props });
  } catch {
    // Ignore tag-manager bridge failures.
  }

  const endpoint = (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT ?? "").trim();
  if (!endpoint) return;
  try {
    const body = JSON.stringify(event);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
    } else if (typeof fetch === "function") {
      void fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {
        // Analytics failures are intentionally silent.
      });
    }
  } catch {
    // Analytics failures are intentionally silent.
  }
}

export type TrackEventOptions = {
  storage?: FunnelStorage | null;
  now?: Date;
  context?: PageContext | null;
  /** Set false in unit tests to skip the dataLayer/beacon bridge. */
  bridge?: boolean;
};

/**
 * Records a funnel event locally (and bridges it to analytics when
 * configured). Never throws — tracking must not interrupt the experience.
 */
export function trackEvent(
  name: FunnelEventName,
  props: FunnelProps = {},
  options: TrackEventOptions = {},
): FunnelEvent | null {
  const now = options.now ?? new Date();
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  const context = options.context === undefined ? currentContext() : options.context;
  const event: FunnelEvent = {
    id: createEventId(now),
    name,
    props: parseProps(props),
    path: context?.pathname ?? "/",
    at: now.toISOString(),
    attribution: null,
  };

  try {
    const store = readFunnelStore(storage);
    const firstTouch = store.firstTouch ?? (context ? buildAttribution(context) : null);
    event.attribution = firstTouch;
    const events = [...store.events, event].slice(-FUNNEL_MAX_EVENTS);
    writeFunnelStore({ version: 1, firstTouch, events }, storage);
  } catch {
    // Keep the in-memory event so the caller can still inspect it.
  }

  if (options.bridge !== false) bridgeEvent(event);
  return event;
}

export function clearFunnelData(storage: FunnelStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(FUNNEL_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export type FunnelStageCounts = {
  landingViews: number;
  startClicks: number;
  samplerStarts: number;
  samplerCompletes: number;
  waitlistSubmits: number;
  foundingClicks: number;
  paywallViews: number;
  checkoutClicks: number;
};

export type FunnelRates = {
  /** Sampler starts ÷ landing views. */
  startRate: number | null;
  /** Sampler completions ÷ sampler starts. */
  completionRate: number | null;
  /** Waitlist submits ÷ landing views. */
  waitlistRate: number | null;
  /** Founding CTA clicks ÷ landing views. */
  foundingClickRate: number | null;
};

export type FunnelSourceRow = FunnelStageCounts & {
  source: string;
  events: number;
};

export type FunnelWeekRow = FunnelStageCounts & {
  weekStart: string;
  events: number;
};

export type FunnelSummary = {
  totalEvents: number;
  counts: Record<FunnelEventName, number>;
  funnel: FunnelStageCounts;
  rates: FunnelRates;
  sources: FunnelSourceRow[];
  weekly: FunnelWeekRow[];
};

function emptyCounts(): Record<FunnelEventName, number> {
  const counts = {} as Record<FunnelEventName, number>;
  for (const name of FUNNEL_EVENT_NAMES) counts[name] = 0;
  return counts;
}

function emptyStages(): FunnelStageCounts {
  return {
    landingViews: 0,
    startClicks: 0,
    samplerStarts: 0,
    samplerCompletes: 0,
    waitlistSubmits: 0,
    foundingClicks: 0,
    paywallViews: 0,
    checkoutClicks: 0,
  };
}

function addToStages(stages: FunnelStageCounts, name: FunnelEventName): void {
  switch (name) {
    case "landing_view":
      stages.landingViews += 1;
      break;
    case "start_cta_click":
      stages.startClicks += 1;
      break;
    case "sampler_start":
      stages.samplerStarts += 1;
      break;
    case "sampler_complete":
      stages.samplerCompletes += 1;
      break;
    case "waitlist_submit":
      stages.waitlistSubmits += 1;
      break;
    case "founding_cta_click":
      stages.foundingClicks += 1;
      break;
    case "paywall_view":
      stages.paywallViews += 1;
      break;
    case "checkout_click":
      stages.checkoutClicks += 1;
      break;
    default:
      break;
  }
}

/** UTC Monday (YYYY-MM-DD) for the week containing a timestamp. */
export function weekStartIso(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const day = date.getUTCDay();
  const offset = day === 0 ? 6 : day - 1;
  const monday = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - offset);
  return new Date(monday).toISOString().slice(0, 10);
}

function rate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return numerator / denominator;
}

/** Aggregates raw funnel events into counts, conversion rates, sources, and weekly buckets. */
export function summarizeFunnel(events: readonly FunnelEvent[]): FunnelSummary {
  const counts = emptyCounts();
  const stages = emptyStages();
  const sourceMap = new Map<string, FunnelSourceRow>();
  const weekMap = new Map<string, FunnelWeekRow>();

  for (const event of events) {
    counts[event.name] += 1;
    addToStages(stages, event.name);

    const source = event.attribution?.source ?? "unknown";
    let sourceRow = sourceMap.get(source);
    if (!sourceRow) {
      sourceRow = { source, events: 0, ...emptyStages() };
      sourceMap.set(source, sourceRow);
    }
    sourceRow.events += 1;
    addToStages(sourceRow, event.name);

    const weekStart = weekStartIso(event.at);
    if (weekStart) {
      let weekRow = weekMap.get(weekStart);
      if (!weekRow) {
        weekRow = { weekStart, events: 0, ...emptyStages() };
        weekMap.set(weekStart, weekRow);
      }
      weekRow.events += 1;
      addToStages(weekRow, event.name);
    }
  }

  return {
    totalEvents: events.length,
    counts,
    funnel: stages,
    rates: {
      startRate: rate(stages.samplerStarts, stages.landingViews),
      completionRate: rate(stages.samplerCompletes, stages.samplerStarts),
      waitlistRate: rate(stages.waitlistSubmits, stages.landingViews),
      foundingClickRate: rate(stages.foundingClicks, stages.landingViews),
    },
    sources: [...sourceMap.values()].sort(
      (a, b) => b.events - a.events || a.source.localeCompare(b.source),
    ),
    weekly: [...weekMap.values()].sort((a, b) => a.weekStart.localeCompare(b.weekStart)),
  };
}
