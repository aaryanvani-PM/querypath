/** Planned subscription pricing used by the Phase 0 landing page and paywall prototype. */
const MONTHLY = 14.99;
const ANNUAL = 99;
const FOUNDING_ANNUAL = 79;

export type BillingPeriod = "monthly" | "annual";

export const PRICING = {
  monthly: MONTHLY,
  annual: ANNUAL,
  foundingAnnual: FOUNDING_ANNUAL,
  foundingSeats: 50,
  annualMonthlyEquivalent: Math.round((ANNUAL / 12) * 100) / 100,
  annualSavingsPercent: Math.round((1 - ANNUAL / (MONTHLY * 12)) * 100),
  currency: "USD",
} as const;

/** "$14.99", "$99", "$8.25" — whole dollar amounts drop the cents. */
export function formatUsd(value: number): string {
  return `$${Number.isInteger(value) ? String(value) : value.toFixed(2)}`;
}

export function priceLabel(billing: BillingPeriod): string {
  return billing === "monthly"
    ? `${formatUsd(PRICING.monthly)}/month`
    : `${formatUsd(PRICING.annual)}/year`;
}

export function perMonthLabel(billing: BillingPeriod): string {
  return billing === "monthly"
    ? "Billed monthly. Cancel anytime."
    : `That's ${formatUsd(PRICING.annualMonthlyEquivalent)}/month — save ${PRICING.annualSavingsPercent}% vs monthly.`;
}
