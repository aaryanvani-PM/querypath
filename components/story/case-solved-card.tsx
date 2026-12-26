"use client";

import { useState } from "react";
import { Award, Check, Copy, Printer } from "lucide-react";
import { cn } from "@/lib/cn";
import { BTN_GHOST, BTN_LIME } from "@/lib/theme";

type CaseSolvedCardProps = {
  projectTitle: string;
  unitNumber: number;
  unitTitle: string;
  taskCount: number;
  skills: string[];
  roleLabel?: string;
  isCapstone?: boolean;
};

/**
 * Shareable portfolio card shown when a learner completes every task in a
 * guided project or the capstone.
 */
export function CaseSolvedCard({
  projectTitle,
  unitNumber,
  unitTitle,
  taskCount,
  skills,
  roleLabel,
  isCapstone = false,
}: CaseSolvedCardProps) {
  const [copied, setCopied] = useState(false);

  const shareText = [
    `Case solved in SQL: ${projectTitle}${isCapstone ? " (Capstone)" : ""}`,
    roleLabel ? `Role: ${roleLabel}` : null,
    `Completed ${taskCount}/${taskCount} graded tasks in Unit ${unitNumber} — ${unitTitle} on QueryPath.`,
    skills.length > 0 ? `Skills: ${skills.slice(0, 5).join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable — keep silent so UI never crashes.
    }
  };

  return (
    <div
      className="mt-5 rounded-3xl border border-forest-900/15 bg-forest-950 p-5 text-cream-50 shadow-card print:border-forest-900 print:bg-white print:text-forest-950 sm:p-6"
      data-testid="case-solved-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-lime-300 print:text-forest-800">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {isCapstone ? "Capstone Case Solved" : "Case Solved · Portfolio Card"}
          </p>
          <h3 className="mt-1.5 font-display text-2xl font-semibold leading-tight tracking-tight">
            {projectTitle}
          </h3>
          {roleLabel ? (
            <p className="mt-1 text-xs font-semibold text-cream-100/80 print:text-forest-700">
              Played as: {roleLabel} · Unit {unitNumber} ({unitTitle})
            </p>
          ) : (
            <p className="mt-1 text-xs font-semibold text-cream-100/80 print:text-forest-700">
              Unit {unitNumber} · {unitTitle} · {taskCount}/{taskCount} graded SQL tasks passed
            </p>
          )}
          {skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {skills.slice(0, 6).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-cream-50/20 bg-cream-50/10 px-2.5 py-0.5 text-[10.5px] font-bold text-cream-50 print:border-forest-900/20 print:bg-cream-100 print:text-forest-900"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className={cn(BTN_LIME, "min-h-10 px-4 py-2 text-xs")}
          >
            {copied ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? "Copied summary!" : "Copy for LinkedIn / X"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={cn(BTN_GHOST, "min-h-10 border-cream-50/25 bg-cream-50/10 px-4 py-2 text-xs text-cream-50 hover:bg-cream-50/20")}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print card
          </button>
        </div>
      </div>
    </div>
  );
}
