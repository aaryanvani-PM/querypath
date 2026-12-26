"use client";

import { handleRadioKeyDown } from "@/lib/a11y";
import { cn } from "@/lib/cn";
import { PRICING, type BillingPeriod } from "@/lib/validation/pricing";

type BillingToggleProps = {
  value: BillingPeriod;
  onChange: (next: BillingPeriod) => void;
  /** Called only when the selection actually changes (for funnel analytics). */
  onTrack?: (next: BillingPeriod) => void;
  label?: string;
  className?: string;
};

const PERIODS: Array<{ value: BillingPeriod; label: string }> = [
  { value: "monthly", label: "Monthly" },
  { value: "annual", label: "Annual" },
];

/** Button-based radiogroup for monthly/annual pricing with arrow-key support. */
export function BillingToggle({
  value,
  onChange,
  onTrack,
  label = "Billing period",
  className,
}: BillingToggleProps) {
  const choose = (next: BillingPeriod) => {
    if (next === value) return;
    onChange(next);
    onTrack?.(next);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={handleRadioKeyDown}
      className={cn(
        "inline-flex items-center rounded-full border border-forest-900/12 bg-cream-100/80 p-1",
        className,
      )}
    >
      {PERIODS.map((period) => {
        const selected = value === period.value;
        return (
          <button
            key={period.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => choose(period.value)}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700",
              selected
                ? "bg-forest-900 text-cream-50 shadow-card"
                : "text-forest-800 hover:bg-forest-900/8",
            )}
          >
            {period.label}
            {period.value === "annual" ? (
              <span
                aria-hidden="true"
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide",
                  selected ? "bg-lime-400 text-forest-950" : "bg-lime-200 text-forest-900",
                )}
              >
                Save {PRICING.annualSavingsPercent}%
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
