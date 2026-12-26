import { describe, expect, it } from "vitest";
import {
  FUNNEL_EVENT_NAMES,
  FUNNEL_MAX_EVENTS,
  FUNNEL_STORAGE_KEY,
  buildAttribution,
  clearFunnelData,
  readFunnelStore,
  summarizeFunnel,
  trackEvent,
  weekStartIso,
  type FunnelStorage,
} from "../lib/validation/funnel";
import {
  WAITLIST_STORAGE_KEY,
  clearWaitlistLeads,
  isValidEmail,
  normalizeEmail,
  readWaitlistLeads,
  submitWaitlist,
} from "../lib/validation/waitlist";
import {
  PAYWALL_PREVIEW_STORAGE_KEY,
  PREVIEW_LICENSE_EXAMPLE,
  activatePreviewLicense,
  getPreviewLicenseServerSnapshot,
  getPreviewLicenseSnapshot,
  parseStoredPreviewLicense,
  resetPreviewLicense,
  resetPreviewLicenseCache,
  validatePreviewLicenseKey,
  subscribePreviewLicense,
} from "../lib/validation/preview-license";
import {
  PRICING,
  formatUsd,
  perMonthLabel,
  priceLabel,
} from "../lib/validation/pricing";
import { buildValidationExport } from "../lib/validation/report";

function memoryStorage(initial: Record<string, string> = {}): FunnelStorage & {
  dump: Record<string, string>;
} {
  const dump: Record<string, string> = { ...initial };
  return {
    dump,
    getItem: (key) => (key in dump ? dump[key] : null),
    setItem: (key, value) => {
      dump[key] = value;
    },
    removeItem: (key) => {
      delete dump[key];
    },
  };
}

const CONTEXT = {
  search: "",
  referrer: "",
  pathname: "/start",
  origin: "https://aaryanvani-pm.github.io",
};

describe("first-touch attribution", () => {
  it("prefers UTM parameters over referrer and direct", () => {
    const attribution = buildAttribution({
      ...CONTEXT,
      search:
        "?utm_source=linkedin&utm_medium=social&utm_campaign=launch&utm_content=post1&utm_term=sql",
      referrer: "https://www.google.com/search?q=sql",
    });
    expect(attribution).toEqual({
      source: "linkedin",
      medium: "social",
      campaign: "launch",
      content: "post1",
      term: "sql",
      referrer: "https://www.google.com/search?q=sql",
      landingPath: "/start",
    });
  });

  it("uses an external referrer hostname without the www prefix", () => {
    const attribution = buildAttribution({
      ...CONTEXT,
      referrer: "https://www.reddit.com/r/SQL/comments/abc",
    });
    expect(attribution.source).toBe("reddit.com");
    expect(attribution.medium).toBeNull();
    expect(attribution.referrer).toBe("https://www.reddit.com/r/SQL/comments/abc");
  });

  it("ignores same-host and malformed referrers and falls back to direct", () => {
    expect(
      buildAttribution({
        ...CONTEXT,
        referrer: "https://aaryanvani-pm.github.io/querypath/",
      }).source,
    ).toBe("direct");
    expect(buildAttribution({ ...CONTEXT, referrer: "not a url" }).source).toBe("direct");
    expect(
      buildAttribution({ ...CONTEXT, referrer: "javascript:alert(1)" }).source,
    ).toBe("direct");
    expect(buildAttribution({ ...CONTEXT, pathname: "" }).landingPath).toBe("/");
  });
});

describe("funnel event tracking", () => {
  it("exposes all thirteen Phase 0 events", () => {
    expect(FUNNEL_EVENT_NAMES).toHaveLength(13);
  });

  it("stores events with first-touch attribution preserved across visits", () => {
    const storage = memoryStorage();
    const first = trackEvent(
      "landing_view",
      {},
      {
        storage,
        bridge: false,
        now: new Date("2026-12-21T09:00:00.000Z"),
        context: {
          ...CONTEXT,
          search: "?utm_source=newsletter&utm_medium=email",
        },
      },
    );
    const second = trackEvent(
      "start_cta_click",
      { location: "hero" },
      {
        storage,
        bridge: false,
        now: new Date("2026-12-22T09:00:00.000Z"),
        context: {
          ...CONTEXT,
          pathname: "/interview/check",
          search: "?utm_source=other",
          referrer: "https://example.com/",
        },
      },
    );
    const third = trackEvent(
      "waitlist_submit",
      { source: "landing", email: "a@b.co" },
      {
        storage,
        bridge: false,
        now: new Date("2026-12-28T00:00:00.000Z"),
        context: { ...CONTEXT, pathname: "/start" },
      },
    );

    expect(first?.attribution?.source).toBe("newsletter");
    expect(second?.attribution?.source).toBe("newsletter");
    expect(second?.path).toBe("/interview/check");
    expect(third?.attribution?.source).toBe("newsletter");
    expect(first?.props).toEqual({});
    expect(JSON.parse(storage.dump[FUNNEL_STORAGE_KEY])).toMatchObject({
      version: 1,
      firstTouch: { source: "newsletter", medium: "email" },
    });
  });

  it("sanitizes props and reads only valid stored events", () => {
    const storage = memoryStorage();
    trackEvent(
      "plan_toggle",
      {
        page: "landing",
        count: 2,
        preview: true,
        empty: null,
        badObject: { nested: true } as unknown as string,
        long: "x".repeat(500),
      },
      { storage, bridge: false, now: new Date("2026-12-26T10:00:00.000Z"), context: CONTEXT },
    );
    const [event] = readFunnelStore(storage).events;
    expect(event.props).toEqual({
      page: "landing",
      count: 2,
      preview: true,
      empty: null,
      long: "x".repeat(200),
    });

    const corrupt = readFunnelStore(
      memoryStorage({ [FUNNEL_STORAGE_KEY]: JSON.stringify({ version: 1, events: [{ name: "nope" }, null] }) }),
    );
    expect(corrupt.events).toEqual([]);
    expect(readFunnelStore(memoryStorage({ [FUNNEL_STORAGE_KEY]: "oops" })).events).toEqual([]);
    expect(readFunnelStore(null).events).toEqual([]);
  });

  it("keeps at most the configured number of events and clears storage", () => {
    const storage = memoryStorage();
    const raw = {
      version: 1,
      firstTouch: null,
      events: Array.from({ length: FUNNEL_MAX_EVENTS + 5 }, (_, index) => ({
        id: `evt-${index}`,
        name: "landing_view",
        props: {},
        path: "/start",
        at: "2026-12-26T10:00:00.000Z",
        attribution: null,
      })),
    };
    storage.dump[FUNNEL_STORAGE_KEY] = JSON.stringify(raw);
    expect(readFunnelStore(storage).events).toHaveLength(FUNNEL_MAX_EVENTS);
    clearFunnelData(storage);
    expect(storage.dump[FUNNEL_STORAGE_KEY]).toBeUndefined();
  });
});

describe("funnel summary", () => {
  it("computes stage counts, conversion rates, sources, and UTC weeks", () => {
    const storage = memoryStorage();
    const context = { ...CONTEXT, search: "?utm_source=newsletter" };
    const add = (
      name: (typeof FUNNEL_EVENT_NAMES)[number],
      at: string,
      props: Record<string, string | number | boolean> = {},
      ctx = context,
    ) => {
      trackEvent(name, props, { storage, bridge: false, now: new Date(at), context: ctx });
    };

    add("landing_view", "2026-12-21T00:00:00.000Z");
    add("landing_view", "2026-12-27T23:59:59.000Z");
    add("start_cta_click", "2026-12-21T00:01:00.000Z", { location: "hero" });
    add("sampler_start", "2026-12-21T00:02:00.000Z");
    add("sampler_start", "2026-12-26T10:02:00.000Z");
    add("sampler_complete", "2026-12-26T10:10:00.000Z", { score: 3, total: 3 });
    add("waitlist_submit", "2026-12-26T10:11:00.000Z", { source: "readiness-check" });
    add("waitlist_submit", "2026-12-26T10:12:00.000Z", { source: "landing" });
    add(
      "landing_view",
      "2026-12-28T00:00:00.000Z",
      {},
      { ...CONTEXT, search: "", pathname: "/start", referrer: "https://www.reddit.com/r/SQL" },
    );
    add("founding_cta_click", "2026-12-28T00:01:00.000Z", { location: "landing-pricing" },
      { ...CONTEXT, search: "", pathname: "/start", referrer: "https://www.reddit.com/r/SQL" });

    const events = readFunnelStore(storage).events;
    const summary = summarizeFunnel(events);

    expect(summary.totalEvents).toBe(10);
    expect(summary.funnel).toEqual({
      landingViews: 3,
      startClicks: 1,
      samplerStarts: 2,
      samplerCompletes: 1,
      waitlistSubmits: 2,
      foundingClicks: 1,
      paywallViews: 0,
      checkoutClicks: 0,
    });
    expect(summary.rates.startRate).toBeCloseTo(2 / 3);
    expect(summary.rates.completionRate).toBeCloseTo(0.5);
    expect(summary.rates.waitlistRate).toBeCloseTo(2 / 3);
    expect(summary.rates.foundingClickRate).toBeCloseTo(1 / 3);
    expect(summary.counts.sampler_question_graded).toBe(0);

    // First-touch attribution sticks to the first source in this browser.
    expect(summary.sources).toHaveLength(1);
    expect(summary.sources[0]).toMatchObject({
      source: "newsletter",
      events: 10,
      landingViews: 3,
      startClicks: 1,
      samplerStarts: 2,
      samplerCompletes: 1,
      waitlistSubmits: 2,
      foundingClicks: 1,
    });

    expect(summary.weekly.map((row) => row.weekStart)).toEqual(["2026-12-21", "2026-12-28"]);
    expect(summary.weekly[0]).toMatchObject({
      events: 8,
      landingViews: 2,
      samplerStarts: 2,
      samplerCompletes: 1,
      waitlistSubmits: 2,
    });
    expect(summary.weekly[1]).toMatchObject({ events: 2, landingViews: 1, foundingClicks: 1 });

    // A different browser (fresh storage) attributes to the referrer hostname.
    const referredStorage = memoryStorage();
    trackEvent(
      "landing_view",
      {},
      {
        storage: referredStorage,
        bridge: false,
        now: new Date("2026-12-28T00:00:00.000Z"),
        context: { ...CONTEXT, referrer: "https://www.reddit.com/r/SQL" },
      },
    );
    const referred = summarizeFunnel(readFunnelStore(referredStorage).events);
    expect(referred.sources.map((row) => row.source)).toEqual(["reddit.com"]);
  });

  it("returns null rates and empty groups for no events", () => {
    const summary = summarizeFunnel([]);
    expect(summary.totalEvents).toBe(0);
    expect(summary.rates).toEqual({
      startRate: null,
      completionRate: null,
      waitlistRate: null,
      foundingClickRate: null,
    });
    expect(summary.sources).toEqual([]);
    expect(summary.weekly).toEqual([]);
  });

  it("buckets UTC weeks starting on Monday across year boundaries", () => {
    expect(weekStartIso("2026-12-21T00:00:00.000Z")).toBe("2026-12-21");
    expect(weekStartIso("2026-12-27T23:59:59.000Z")).toBe("2026-12-21");
    expect(weekStartIso("2026-12-28T00:00:00.000Z")).toBe("2026-12-28");
    expect(weekStartIso("2027-01-01T12:00:00.000Z")).toBe("2026-12-28");
    expect(weekStartIso("2026-12-26T12:00:00.000Z")).toBe("2026-12-21");
    expect(weekStartIso("not-a-date")).toBe("");
  });
});

describe("waitlist capture", () => {
  it("validates and normalizes emails", () => {
    expect(normalizeEmail("  Person@Example.COM ")).toBe("person@example.com");
    expect(isValidEmail("person@example.com")).toBe(true);
    expect(isValidEmail(" PERSON@EXAMPLE.COM ")).toBe(true);
    expect(isValidEmail("nope")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a b@c.co")).toBe(false);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail(`${"a".repeat(250)}@b.co`)).toBe(false);
  });

  it("saves locally when no endpoint is configured and records a waitlist_submit event", async () => {
    const storage = memoryStorage();
    const result = await submitWaitlist(
      {
        email: "Reader@Example.com ",
        source: "landing",
        meta: { pricing: "annual", interest: "founding" },
      },
      {
        storage,
        endpoint: "",
        bridge: false,
        now: new Date("2026-12-26T12:00:00.000Z"),
      },
    );
    expect(result).toEqual({
      ok: true,
      delivery: "local",
      message: "Saved in this browser. Email delivery isn't connected in this build yet.",
      email: "reader@example.com",
    });
    const leads = readWaitlistLeads(storage);
    expect(leads).toHaveLength(1);
    expect(leads[0]).toMatchObject({
      email: "reader@example.com",
      source: "landing",
      delivery: "local",
      meta: { pricing: "annual", interest: "founding" },
      createdAt: "2026-12-26T12:00:00.000Z",
    });
    const funnel = readFunnelStore(storage);
    expect(funnel.events.map((event) => event.name)).toEqual(["waitlist_submit"]);
    expect(funnel.events[0].props).toMatchObject({
      source: "landing",
      delivery: "local",
      pricing: "annual",
    });
  });

  it("rejects invalid emails without storing anything", async () => {
    const storage = memoryStorage();
    const result = await submitWaitlist(
      { email: "not-an-email", source: "landing" },
      { storage, endpoint: "", bridge: false },
    );
    expect(result.ok).toBe(false);
    expect(readWaitlistLeads(storage)).toEqual([]);
    expect(readFunnelStore(storage).events).toEqual([]);
  });

  it("dedupes leads by email and keeps the newest record", async () => {
    const storage = memoryStorage();
    await submitWaitlist(
      { email: "one@example.com", source: "landing" },
      { storage, endpoint: "", bridge: false, now: new Date("2026-12-26T12:00:00.000Z") },
    );
    await submitWaitlist(
      { email: "two@example.com", source: "paywall" },
      { storage, endpoint: "", bridge: false, now: new Date("2026-12-26T12:01:00.000Z") },
    );
    const updated = await submitWaitlist(
      { email: "ONE@example.com", source: "readiness-check", meta: { score: 2 } },
      { storage, endpoint: "", bridge: false, now: new Date("2026-12-26T12:02:00.000Z") },
    );
    expect(updated.ok).toBe(true);
    const leads = readWaitlistLeads(storage);
    expect(leads).toHaveLength(2);
    expect(leads.find((lead) => lead.email === "one@example.com")?.source).toBe(
      "readiness-check",
    );
    clearWaitlistLeads(storage);
    expect(readWaitlistLeads(storage)).toEqual([]);
  });

  it("posts to the configured endpoint and reports endpoint delivery", async () => {
    const storage = memoryStorage();
    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const result = await submitWaitlist(
      {
        email: "founder@example.com",
        source: "paywall",
        role: "Analyst",
        goal: "Interview prep",
        meta: { plan: "annual" },
      },
      {
        storage,
        endpoint: "https://example.test/waitlist",
        fetchImpl: fakeFetch,
        bridge: false,
        now: new Date("2026-12-26T12:00:00.000Z"),
      },
    );
    expect(result).toMatchObject({
      ok: true,
      delivery: "endpoint",
      message: "You're on the list — watch your inbox for the next step.",
      email: "founder@example.com",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://example.test/waitlist");
    expect(calls[0].init?.method).toBe("POST");
    const body = JSON.parse(String(calls[0].init?.body));
    expect(body).toMatchObject({
      email: "founder@example.com",
      source: "paywall",
      role: "Analyst",
      goal: "Interview prep",
      meta: { plan: "annual" },
      submittedAt: "2026-12-26T12:00:00.000Z",
    });
    expect(readWaitlistLeads(storage)[0].delivery).toBe("endpoint");
  });

  it("returns an error and saves nothing when the endpoint fails", async () => {
    const storage = memoryStorage();
    const failingFetch = (async () => new Response("nope", { status: 500 })) as typeof fetch;
    const result = await submitWaitlist(
      { email: "founder@example.com", source: "landing" },
      { storage, endpoint: "https://example.test/waitlist", fetchImpl: failingFetch, bridge: false },
    );
    expect(result).toEqual({
      ok: false,
      error: "Couldn't send your email right now. Check your connection and try again.",
    });
    expect(readWaitlistLeads(storage)).toEqual([]);
    expect(readFunnelStore(storage).events).toEqual([]);

    const throwingFetch = (async () => {
      throw new Error("offline");
    }) as typeof fetch;
    const offline = await submitWaitlist(
      { email: "founder@example.com", source: "landing" },
      { storage, endpoint: "https://example.test/waitlist", fetchImpl: throwingFetch, bridge: false },
    );
    expect(offline.ok).toBe(false);
  });
});

describe("pricing helpers", () => {
  it("exposes the pricing hypothesis and formats labels", () => {
    expect(PRICING.monthly).toBe(14.99);
    expect(PRICING.annual).toBe(99);
    expect(PRICING.foundingAnnual).toBe(79);
    expect(PRICING.foundingSeats).toBe(50);
    expect(PRICING.annualMonthlyEquivalent).toBe(8.25);
    expect(PRICING.annualSavingsPercent).toBe(45);
    expect(formatUsd(14.99)).toBe("$14.99");
    expect(formatUsd(99)).toBe("$99");
    expect(formatUsd(8.25)).toBe("$8.25");
    expect(priceLabel("monthly")).toBe("$14.99/month");
    expect(priceLabel("annual")).toBe("$99/year");
    expect(perMonthLabel("monthly")).toBe("Billed monthly. Cancel anytime.");
    expect(perMonthLabel("annual")).toBe("That's $8.25/month — save 45% vs monthly.");
  });
});

describe("preview license", () => {
  it("validates and normalizes preview license keys", () => {
    expect(validatePreviewLicenseKey(`  ${PREVIEW_LICENSE_EXAMPLE.toLowerCase()} `)).toEqual({
      ok: true,
      key: "QP-DEMO-2026",
    });
    expect(validatePreviewLicenseKey("").ok).toBe(false);
    expect(validatePreviewLicenseKey("short").ok).toBe(false);
    expect(validatePreviewLicenseKey("bad key!").ok).toBe(false);
  });

  it("parses only well-formed stored licenses", () => {
    expect(parseStoredPreviewLicense(null)).toBeNull();
    expect(parseStoredPreviewLicense("not json")).toBeNull();
    expect(parseStoredPreviewLicense(JSON.stringify({ version: 2, license: {} }))).toBeNull();
    expect(
      parseStoredPreviewLicense(
        JSON.stringify({ version: 1, license: { key: "QP-DEMO-2026", activatedAt: "2026-12-26T00:00:00.000Z" } }),
      ),
    ).toEqual({ key: "QP-DEMO-2026", activatedAt: "2026-12-26T00:00:00.000Z" });
  });

  it("activates and resets the preview license through the external store", () => {
    resetPreviewLicenseCache();
    resetPreviewLicense();
    expect(getPreviewLicenseServerSnapshot()).toBeNull();
    expect(getPreviewLicenseSnapshot()).toBeNull();

    let notified = 0;
    const unsubscribe = subscribePreviewLicense(() => {
      notified += 1;
    });

    const failed = activatePreviewLicense("nope");
    expect(failed.ok).toBe(false);
    expect(getPreviewLicenseSnapshot()).toBeNull();

    const activated = activatePreviewLicense(PREVIEW_LICENSE_EXAMPLE);
    expect(activated.ok).toBe(true);
    expect(getPreviewLicenseSnapshot()?.key).toBe("QP-DEMO-2026");
    expect(notified).toBeGreaterThanOrEqual(1);

    resetPreviewLicense();
    expect(getPreviewLicenseSnapshot()).toBeNull();
    unsubscribe();
    resetPreviewLicenseCache();
  });

  it("ignores storage failures when reading or writing", () => {
    // In the node test environment there is no window/localStorage; the store
    // still works in memory and the storage key constant stays stable.
    expect(PAYWALL_PREVIEW_STORAGE_KEY).toBe("querypath:paywall-preview:v1");
    resetPreviewLicenseCache();
    const activated = activatePreviewLicense("QP-TEAM-2026");
    expect(activated.ok).toBe(true);
    expect(getPreviewLicenseSnapshot()?.key).toBe("QP-TEAM-2026");
    resetPreviewLicense();
    resetPreviewLicenseCache();
  });
});

describe("validation export", () => {
  it("builds a self-contained snapshot with summary, leads, and events", async () => {
    const storage = memoryStorage();
    trackEvent(
      "landing_view",
      {},
      {
        storage,
        bridge: false,
        now: new Date("2026-12-26T10:00:00.000Z"),
        context: { ...CONTEXT, search: "?utm_source=newsletter" },
      },
    );
    await submitWaitlist(
      { email: "founder@example.com", source: "landing" },
      { storage, endpoint: "", bridge: false, now: new Date("2026-12-26T10:01:00.000Z") },
    );
    const events = readFunnelStore(storage).events;
    const leads = readWaitlistLeads(storage);
    const snapshot = buildValidationExport(events, leads, new Date("2026-12-26T11:00:00.000Z"));
    expect(snapshot).toMatchObject({
      app: "QueryPath",
      version: 1,
      kind: "phase0-validation",
      exportedAt: "2026-12-26T11:00:00.000Z",
    });
    expect(snapshot.summary.totalEvents).toBe(2);
    expect(snapshot.summary.funnel.landingViews).toBe(1);
    expect(snapshot.summary.funnel.waitlistSubmits).toBe(1);
    expect(snapshot.summary.sources[0].source).toBe("newsletter");
    expect(snapshot.waitlistLeads).toHaveLength(1);
    expect(snapshot.waitlistLeads[0].email).toBe("founder@example.com");
    expect(snapshot.events.map((event) => event.name)).toEqual([
      "landing_view",
      "waitlist_submit",
    ]);
    // Copies are independent of the inputs.
    snapshot.waitlistLeads[0].email = "mutated@example.com";
    expect(leads[0].email).toBe("founder@example.com");
  });
});
