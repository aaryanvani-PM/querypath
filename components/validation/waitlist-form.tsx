"use client";

import { useState, type FormEvent } from "react";
import { Check, Mail, Send } from "lucide-react";
import { cn } from "@/lib/cn";
import { BTN_PRIMARY } from "@/lib/theme";
import { refreshValidationStore } from "@/lib/validation/store";
import { submitWaitlist, type WaitlistMeta } from "@/lib/validation/waitlist";

type WaitlistFormProps = {
  /** Funnel source label stored with the lead (for example "landing"). */
  source: string;
  /** Extra non-sensitive context (plan, score, weak areas) stored with the lead. */
  meta?: Record<string, string | number | boolean | undefined | null>;
  /** Stable id prefix so inputs/errors have predictable ids. */
  idPrefix: string;
  buttonLabel?: string;
  inputLabel?: string;
  placeholder?: string;
  note?: string;
  className?: string;
};

type FormState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "error"; message: string }
  | { kind: "success"; message: string; delivery: "endpoint" | "local"; email: string };

/**
 * Email capture for Phase 0. Posts to `NEXT_PUBLIC_WAITLIST_ENDPOINT` when
 * configured; otherwise saves the lead locally in this browser and says so.
 */
export function WaitlistForm({
  source,
  meta,
  idPrefix,
  buttonLabel = "Join the waitlist",
  inputLabel = "Email address",
  placeholder = "you@example.com",
  note = "No spam. Unsubscribe at any time. This preview never charges you.",
  className,
}: WaitlistFormProps) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<FormState>({ kind: "idle" });

  const inputId = `${idPrefix}-email`;
  const noteId = `${idPrefix}-note`;
  const errorId = `${idPrefix}-error`;
  const busy = state.kind === "submitting";
  const errorMessage = state.kind === "error" ? state.message : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setState({ kind: "submitting" });
    const result = await submitWaitlist({
      email,
      source,
      meta: meta as WaitlistMeta | undefined,
    });
    refreshValidationStore();
    if (!result.ok) {
      setState({ kind: "error", message: result.error });
      return;
    }
    setState({
      kind: "success",
      message: result.message,
      delivery: result.delivery,
      email: result.email,
    });
  };

  if (state.kind === "success") {
    return (
      <div
        className={cn(
          "rounded-2xl border border-lime-500/50 bg-lime-200/50 p-4",
          className,
        )}
        data-testid={`${idPrefix}-success`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-900 text-lime-400">
            <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p role="status" className="text-sm font-extrabold leading-snug text-forest-950">
              {state.message}
            </p>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-forest-800">
              {state.delivery === "endpoint"
                ? `We'll write to ${state.email} when there's news about Interview Pro.`
                : `Lead saved on this device for ${state.email}. Funnel snapshot exports include it.`}
            </p>
            <button
              type="button"
              onClick={() => {
                setEmail("");
                setState({ kind: "idle" });
              }}
              className="mt-2 inline-flex min-h-11 items-center rounded-full border border-forest-900/20 bg-white px-4 text-xs font-bold text-forest-900 transition hover:border-forest-900/40 hover:bg-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
            >
              Use a different email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("w-full", className)}>
      <label
        htmlFor={inputId}
        className="block text-xs font-extrabold uppercase tracking-[0.14em] text-forest-800"
      >
        {inputLabel}
      </label>
      <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Mail
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/65"
            aria-hidden="true"
          />
          <input
            id={inputId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={placeholder}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (state.kind === "error") setState({ kind: "idle" });
            }}
            disabled={busy}
            aria-invalid={errorMessage ? true : undefined}
            aria-describedby={errorMessage ? errorId : noteId}
            className={cn(
              "min-h-12 w-full rounded-full border bg-white py-2.5 pl-11 pr-4 text-base text-forest-950 shadow-sm transition placeholder:text-forest-700/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-60 sm:text-sm",
              errorMessage ? "border-[#b23a2a]" : "border-forest-900/15",
            )}
          />
        </div>
        <button type="submit" disabled={busy} className={cn(BTN_PRIMARY, "min-h-12 shrink-0 px-5")}>
          {busy ? (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-cream-50/40 border-t-cream-50"
              aria-hidden="true"
            />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          {busy ? "Sending…" : buttonLabel}
        </button>
      </div>
      {errorMessage ? (
        <p id={errorId} role="alert" className="mt-2 text-xs font-bold text-[#9f2d20]">
          {errorMessage}
        </p>
      ) : (
        <p id={noteId} className="mt-2 text-xs font-semibold leading-relaxed text-forest-700/85">
          {note}
        </p>
      )}
    </form>
  );
}
