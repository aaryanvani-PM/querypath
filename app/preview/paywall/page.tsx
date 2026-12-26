import type { Metadata } from "next";
import { outline } from "@/content";
import { PaywallPrototype } from "@/components/validation/paywall-prototype";

export const metadata: Metadata = {
  title: "Paywall preview (prototype)",
  description:
    "Prototype of the end-of-Unit-1 paywall for QueryPath's Interview Pro subscription. Preview the pricing toggle, locked units, and the mock license activation flow. No payment is taken.",
  robots: { index: false, follow: false },
};

export default function PaywallPreviewPage() {
  return <PaywallPrototype outline={outline} />;
}
