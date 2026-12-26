import { stripBasePath } from "@/lib/site";
import { readFunnelStore, trackEvent, type FunnelStorage } from "./funnel";

/**
 * Phase 0 waitlist / lead capture.
 *
 * If `NEXT_PUBLIC_WAITLIST_ENDPOINT` is configured (for example a Formspree
 * or Tally JSON endpoint), submissions are POSTed there as JSON. Otherwise the
 * lead is queued in localStorage (`querypath:waitlist:v1`) and the UI says so
 * honestly. Every successful submission also records a `waitlist_submit`
 * funnel event.
 */

export const WAITLIST_STORAGE_KEY = "querypath:waitlist:v1";
export const WAITLIST_MAX_LEADS = 500;

export type WaitlistDelivery = "endpoint" | "local";
export type WaitlistMeta = Record<string, string | number | boolean>;

export type WaitlistLead = {
  email: string;
  source: string;
  role: string | null;
  goal: string | null;
  meta: WaitlistMeta;
  delivery: WaitlistDelivery;
  createdAt: string;
  path: string | null;
};

export type WaitlistStore = {
  version: 1;
  leads: WaitlistLead[];
};

function defaultStorage(): FunnelStorage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    // Browser storage can be blocked (private mode, sandboxed frames).
  }
  return null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function clip(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

function toStringOrNull(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? clip(trimmed, max) : null;
}

function sanitizeMeta(value: unknown): WaitlistMeta {
  if (!value || typeof value !== "object") return {};
  const result: WaitlistMeta = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>).slice(0, 16)) {
    if (typeof raw === "string") result[key] = clip(raw, 200);
    else if (typeof raw === "number" && Number.isFinite(raw)) result[key] = raw;
    else if (typeof raw === "boolean") result[key] = raw;
  }
  return result;
}

function parseLead(value: unknown): WaitlistLead | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.email !== "string" ||
    typeof record.source !== "string" ||
    typeof record.createdAt !== "string"
  ) {
    return null;
  }
  const delivery: WaitlistDelivery = record.delivery === "endpoint" ? "endpoint" : "local";
  return {
    email: normalizeEmail(record.email),
    source: clip(record.source, 80),
    role: toStringOrNull(record.role, 80),
    goal: toStringOrNull(record.goal, 300),
    meta: sanitizeMeta(record.meta),
    delivery,
    createdAt: record.createdAt,
    path: toStringOrNull(record.path, 200),
  };
}

export function readWaitlistLeads(
  storage: FunnelStorage | null = defaultStorage(),
): WaitlistLead[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(WAITLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return [];
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !Array.isArray(record.leads)) return [];
    return record.leads
      .map(parseLead)
      .filter((lead): lead is WaitlistLead => lead !== null)
      .slice(-WAITLIST_MAX_LEADS);
  } catch {
    return [];
  }
}

/** Saves a lead locally, replacing an earlier record for the same email. */
export function saveWaitlistLead(
  lead: WaitlistLead,
  storage: FunnelStorage | null = defaultStorage(),
): WaitlistLead[] {
  const existing = readWaitlistLeads(storage).filter((item) => item.email !== lead.email);
  const leads = [...existing, lead].slice(-WAITLIST_MAX_LEADS);
  if (storage) {
    try {
      storage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify({ version: 1, leads }));
    } catch {
      // Storage can be unavailable; the submission result is still reported.
    }
  }
  return leads;
}

export function clearWaitlistLeads(storage: FunnelStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(WAITLIST_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export type WaitlistInput = {
  email: string;
  source: string;
  role?: string | null;
  goal?: string | null;
  meta?: Record<string, string | number | boolean | null | undefined>;
};

export type SubmitWaitlistOptions = {
  endpoint?: string | null;
  storage?: FunnelStorage | null;
  fetchImpl?: typeof fetch;
  now?: Date;
  /** Set false in tests to skip the dataLayer/beacon bridge. */
  bridge?: boolean;
};

export type SubmitWaitlistResult =
  | { ok: true; delivery: WaitlistDelivery; message: string; email: string }
  | { ok: false; error: string };

const ENDPOINT_MESSAGE = "You're on the list — watch your inbox for the next step.";
const LOCAL_MESSAGE =
  "Saved in this browser. Email delivery isn't connected in this build yet.";

/**
 * Captures a waitlist email. With an endpoint configured the lead is POSTed
 * as JSON (and saved locally); without one it is stored locally only.
 */
export async function submitWaitlist(
  input: WaitlistInput,
  options: SubmitWaitlistOptions = {},
): Promise<SubmitWaitlistResult> {
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return { ok: false, error: "Enter a valid email address (for example, name@studio.com)." };
  }

  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  const now = options.now ?? new Date();
  const source = clip(input.source.trim() || "unknown", 80);
  const role = toStringOrNull(input.role, 80);
  const goal = toStringOrNull(input.goal, 300);
  const meta = sanitizeMeta(input.meta);
  const page =
    typeof window !== "undefined" ? stripBasePath(window.location.pathname) : null;

  const endpoint =
    options.endpoint === undefined
      ? (process.env.NEXT_PUBLIC_WAITLIST_ENDPOINT ?? "").trim()
      : (options.endpoint ?? "").trim();

  const firstTouch = readFunnelStore(storage).firstTouch;
  const payload = {
    email,
    source,
    role,
    goal,
    meta,
    page,
    submittedAt: now.toISOString(),
    attribution: firstTouch,
  };

  let delivery: WaitlistDelivery = "local";
  if (endpoint) {
    const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);
    if (!fetchImpl) {
      return { ok: false, error: "Couldn't send your email right now. Please try again." };
    }
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Waitlist endpoint returned ${response.status}`);
      delivery = "endpoint";
    } catch {
      return {
        ok: false,
        error: "Couldn't send your email right now. Check your connection and try again.",
      };
    }
  }

  const lead: WaitlistLead = {
    email,
    source,
    role,
    goal,
    meta,
    delivery,
    createdAt: now.toISOString(),
    path: page,
  };
  saveWaitlistLead(lead, storage);

  trackEvent(
    "waitlist_submit",
    {
      ...meta,
      source,
      delivery,
      role: role ?? "unspecified",
    },
    { storage, now, bridge: options.bridge },
  );

  return {
    ok: true,
    delivery,
    message: delivery === "endpoint" ? ENDPOINT_MESSAGE : LOCAL_MESSAGE,
    email,
  };
}
