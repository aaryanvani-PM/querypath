import type { Metadata } from "next";
import { FunnelSnapshot } from "@/components/validation/funnel-snapshot";

export const metadata: Metadata = {
  title: "Phase 0 funnel snapshot (organizer tool)",
  description:
    "Organizer view of the QueryPath Phase 0 validation funnel: locally recorded landing views, readiness-check starts and completions, waitlist emails, paywall preview activity, and JSON export.",
  robots: { index: false, follow: false },
};

export default function FunnelPreviewPage() {
  return <FunnelSnapshot />;
}
