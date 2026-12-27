"use client";

import { useState } from "react";
import { Award, Check, Copy, Download, Printer } from "lucide-react";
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

  const handleDownloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm dark-forest editorial background
    ctx.fillStyle = "#0e291d";
    ctx.fillRect(0, 0, 1200, 630);
    ctx.fillStyle = "rgba(182, 232, 82, 0.14)";
    ctx.beginPath();
    ctx.arc(1060, 110, 260, 0, Math.PI * 2);
    ctx.fill();

    // Border frame
    ctx.strokeStyle = "rgba(213, 245, 138, 0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1128, 558);

    // Eyebrow
    ctx.fillStyle = "#d5f58a";
    ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      isCapstone ? "QUERYPATH · CAPSTONE CASE SOLVED" : "QUERYPATH · CASE SOLVED",
      80,
      125,
    );

    // Project title
    ctx.fillStyle = "#fdfbf5";
    ctx.font = "bold 62px Georgia, serif";
    ctx.fillText(projectTitle.slice(0, 34), 80, 225);

    // Role / unit subtitle
    ctx.fillStyle = "#e6efe8";
    ctx.font = "600 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      roleLabel
        ? `Played as: ${roleLabel}`
        : `Unit ${unitNumber} · ${unitTitle}`,
      80,
      290,
    );

    ctx.fillStyle = "#b8d6c1";
    ctx.font = "500 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `${taskCount}/${taskCount} graded SQL tasks passed · Unit ${unitNumber}: ${unitTitle}`,
      80,
      340,
    );

    // Skill pills
    let x = 80;
    const y = 435;
    ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
    for (const skill of skills.slice(0, 5)) {
      const w = ctx.measureText(skill).width + 38;
      if (x + w > 1100) break;
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(x, y - 28, w, 44);
      ctx.strokeStyle = "rgba(213, 245, 138, 0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y - 28, w, 44);
      ctx.fillStyle = "#fdfbf5";
      ctx.fillText(skill, x + 19, y);
      x += w + 14;
    }

    // Footer stamp
    ctx.fillStyle = "#d5f58a";
    ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
    ctx.fillText("QueryPath · Verified in SQLite", 80, 535);

    const slug = projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const anchor = document.createElement("a");
    anchor.href = canvas.toDataURL("image/png");
    anchor.download = `querypath-${slug || "case-solved"}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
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
            onClick={handleDownloadPng}
            className={cn(BTN_GHOST, "min-h-10 border-cream-50/25 bg-cream-50/10 px-4 py-2 text-xs text-cream-50 hover:bg-cream-50/20")}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save PNG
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
