import { summarizeFunnel, type FunnelEvent, type FunnelSummary } from "./funnel";
import type { WaitlistLead } from "./waitlist";

export const VALIDATION_EXPORT_KIND = "phase0-validation";

export type ValidationExport = {
  app: "QueryPath";
  version: 1;
  kind: typeof VALIDATION_EXPORT_KIND;
  exportedAt: string;
  summary: FunnelSummary;
  waitlistLeads: WaitlistLead[];
  events: FunnelEvent[];
};

/** Snapshot downloaded from `/preview/funnel` (local events + waitlist leads + summary). */
export function buildValidationExport(
  events: readonly FunnelEvent[],
  leads: readonly WaitlistLead[],
  now: Date = new Date(),
): ValidationExport {
  return {
    app: "QueryPath",
    version: 1,
    kind: VALIDATION_EXPORT_KIND,
    exportedAt: now.toISOString(),
    summary: summarizeFunnel(events),
    waitlistLeads: leads.map((lead) => ({ ...lead, meta: { ...lead.meta } })),
    events: events.map((event) => ({
      ...event,
      props: { ...event.props },
      attribution: event.attribution ? { ...event.attribution } : null,
    })),
  };
}
