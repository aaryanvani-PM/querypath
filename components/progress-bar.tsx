import { cn } from "@/lib/cn";

type ProgressBarProps = {
  value: number;
  className?: string;
  barColor?: string;
  label?: string;
};

/** A slim rounded progress meter. `value` is a 0–100 percentage. */
export function ProgressBar({ value, className, barColor = "#275c40", label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label ?? "Progress"}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-forest-900/10", className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${clamped}%`, backgroundColor: barColor }}
      />
    </div>
  );
}
