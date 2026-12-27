"use client";

import { AlertTriangle, ChevronRight, FlaskConical, Info, LoaderCircle, ScanSearch, X } from "lucide-react";
import type { QueryExperiment } from "@/lib/sql/experiments";
import { formatStageBadge, type StageCount } from "@/lib/sql/inspect";
import { analyzeQueryInsights, computeJoinFanOut } from "@/lib/sql/query-insights";
import type { StageGroup, StageKey } from "@/lib/sql/query-plan";
import { cn } from "@/lib/cn";
import type { QueryLab } from "./use-query-lab";

type QueryLensProps = {
  lab: QueryLab;
  /** Runs an experiment without changing the editor SQL. */
  onRunExperiment?: (experiment: QueryExperiment) => void;
  /** Experiment currently previewed in the results panel. */
  activeExperimentId?: string | null;
  onUseExperiment?: (experiment: QueryExperiment) => void;
  className?: string;
};

function countForStage(stages: StageCount[] | undefined, key: StageKey): StageCount | null {
  if (!stages) return null;
  return stages.find((stage) => stage.key === key) ?? null;
}

function stageCountNote(stage: StageCount | null): string | null {
  if (!stage) return null;
  if (stage.count === null) return stage.note ?? null;
  return stage.note ?? null;
}

/**
 * The Query Lens is the strip under the SQL editor: a plain-English summary,
 * a pipeline of the query's stages with live row counts, an explanation for
 * the focused clause, and optional "what if?" experiments.
 */
export function QueryLens({
  lab,
  onRunExperiment,
  activeExperimentId = null,
  onUseExperiment,
  className,
}: QueryLensProps) {
  const {
    parsed,
    stageGroups,
    summary,
    experiments,
    inspection,
    inspecting,
    activeStageKey,
    activeGroup,
    focusStage,
  } = lab;

  const showExperiments = Boolean(onRunExperiment) && experiments.length > 0;
  const hasPipeline = stageGroups.length > 0;
  const activeExperiment =
    experiments.find((experiment) => experiment.id === activeExperimentId) ?? null;

  const insights = analyzeQueryInsights(parsed);
  const fromCount = countForStage(inspection?.stages, "from")?.count;
  const joinCount = countForStage(inspection?.stages, "join")?.count;
  const fanOut = computeJoinFanOut(fromCount, joinCount);
  const hasInsightPills =
    insights.ctes.length > 0 || insights.windows.length > 0 || Boolean(insights.setOperator);

  return (
    <section
      aria-label="Query Lens"
      className={cn("border-t border-white/8 bg-white/[0.03] px-3 py-2.5 sm:px-4", className)}
    >
      <div className="flex flex-wrap items-start gap-x-2 gap-y-1.5">
        <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-cream-100/65">
          <ScanSearch className="h-3 w-3 text-lime-300/80" aria-hidden="true" />
          Query Lens
          {inspecting && hasPipeline ? (
            <LoaderCircle
              className="h-3 w-3 animate-spin text-cream-100/40"
              aria-label="Counting rows"
            />
          ) : null}
        </span>
        <p
          className="min-w-0 flex-1 basis-[16rem] text-[11.5px] font-semibold leading-relaxed text-cream-100/80"
          data-testid="query-summary"
        >
          {summary}
        </p>
      </div>

      {hasPipeline ? (
        <ol
          className="scroll-slim mt-2 flex items-center gap-0.5 overflow-x-auto pb-1"
          aria-label="Query stages in evaluation order"
        >
          {stageGroups.map((group, index) => {
            const stage = countForStage(inspection?.stages, group.key);
            const badge = stage ? formatStageBadge(stage) : null;
            const focused = activeStageKey === group.key;
            return (
              <li key={group.key} className="flex shrink-0 items-center gap-0.5">
                {index > 0 ? (
                  <ChevronRight className="h-3 w-3 shrink-0 text-cream-100/20" aria-hidden="true" />
                ) : null}
                <button
                  type="button"
                  onClick={() => focusStage(focused ? null : group.key)}
                  aria-pressed={focused}
                  title={group.role}
                  data-stage={group.key}
                  className={cn(
                    "inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400",
                    focused
                      ? "border-lime-300 bg-lime-400/25 text-lime-200 ring-2 ring-lime-400/50"
                      : "border-lime-400/35 bg-lime-400/15 text-lime-300 hover:bg-lime-400/25",
                  )}
                >
                  {group.label}
                  {group.occurrences > 1 ? (
                    <span className="text-lime-200/70">×{group.occurrences}</span>
                  ) : null}
                  {badge ? (
                    <span
                      className="rounded-full bg-forest-950/45 px-1.5 py-px text-[9.5px] font-extrabold tabular-nums text-lime-100"
                      data-testid={`stage-count-${group.key}`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      ) : parsed.kind === "empty" ? (
        <p className="mt-1.5 text-[11px] font-semibold text-cream-100/65">
          Write a SELECT statement to see its clause pipeline and row counts.
        </p>
      ) : null}

      {hasInsightPills ? (
        <div
          className="mt-2 flex flex-wrap items-center gap-1.5"
          data-testid="query-insights-strip"
        >
          {insights.ctes.map((cte) => (
            <span
              key={cte.name}
              className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 bg-sky-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200"
            >
              {cte.recursive ? "RECURSIVE CTE" : "CTE"}: {cte.name}
            </span>
          ))}
          {insights.windows.map((win, idx) => (
            <span
              key={`${win.fn}-${idx}`}
              className="inline-flex items-center gap-1 rounded-full border border-purple-300/35 bg-purple-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-200"
            >
              WIN: {win.fn}
              {win.hasPartitionBy ? " · PARTITION" : ""}
              {win.hasOrderBy ? " · ORDER" : ""}
              {win.hasFrame ? " · FRAME" : ""}
            </span>
          ))}
          {insights.setOperator ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/35 bg-teal-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-200">
              SET: {insights.setOperator}
            </span>
          ) : null}
        </div>
      ) : null}

      {fanOut ? (
        <div
          className="mt-2 flex items-start gap-2 rounded-xl border border-gold-400/45 bg-gold-400/15 px-3 py-2 text-[11px] leading-relaxed text-gold-100"
          data-testid="join-fanout-warning"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden="true" />
          <span>
            <strong className="font-extrabold text-gold-200">
              Join fan-out (×{fanOut.ratio.toFixed(1)}):
            </strong>{" "}
            rows grew from <strong>{fanOut.fromCount}</strong> →{" "}
            <strong>{fanOut.joinCount}</strong> after JOIN. Double-check{" "}
            <code className="font-mono">SUM()</code> / <code className="font-mono">COUNT(*)</code>{" "}
            — use <code className="font-mono">COUNT(DISTINCT ...)</code> or pre-aggregate in a CTE.
          </span>
        </div>
      ) : null}

      {insights.warnings.length > 0 ? (
        <div className="mt-2 space-y-1" data-testid="query-warnings">
          {insights.warnings.map((warning) => (
            <p
              key={warning.id}
              className={cn(
                "flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed",
                warning.severity === "amber"
                  ? "border border-gold-400/35 bg-gold-400/10 text-gold-100"
                  : "border border-white/10 bg-white/[0.04] text-cream-100/80",
              )}
            >
              {warning.severity === "amber" ? (
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-gold-300" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 h-3 w-3 shrink-0 text-lime-300/80" aria-hidden="true" />
              )}
              <span>
                <strong className="font-bold">{warning.title}:</strong> {warning.detail}
              </span>
            </p>
          ))}
        </div>
      ) : null}

      {activeGroup ? (
        <StageDetail group={activeGroup} stage={countForStage(inspection?.stages, activeGroup.key)} onClose={() => focusStage(null)} />
      ) : (
        <p className="mt-1 text-[11px] font-semibold leading-relaxed text-cream-100/55">
          {parsed.unsupportedReason ??
            (hasPipeline
              ? "Tap a stage to see what it does and highlight it in the query."
              : "Stage row counts and experiments appear once the query has a SELECT clause.")}
        </p>
      )}

      {showExperiments ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/8 pt-2">
          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-cream-100/65">
            <FlaskConical className="h-3 w-3 text-gold-400/90" aria-hidden="true" />
            What if?
          </span>
          {experiments.map((experiment) => {
            const active = activeExperiment?.id === experiment.id;
            return (
              <span key={experiment.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onRunExperiment?.(experiment)}
                  aria-pressed={active}
                  title={experiment.description}
                  className={cn(
                    "inline-flex min-h-7 items-center rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400",
                    active
                      ? "border-gold-400 bg-gold-400/25 text-gold-200"
                      : "border-white/15 bg-white/5 text-cream-100/80 hover:border-gold-400/50 hover:text-cream-50",
                  )}
                >
                  {experiment.label}
                </button>
                {active && onUseExperiment ? (
                  <button
                    type="button"
                    onClick={() => onUseExperiment(experiment)}
                    className="inline-flex min-h-7 items-center rounded-full bg-lime-400 px-2.5 py-1 text-[10.5px] font-extrabold text-forest-950 transition hover:bg-lime-300"
                  >
                    Use this query
                  </button>
                ) : null}
              </span>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

function StageDetail({
  group,
  stage,
  onClose,
}: {
  group: StageGroup;
  stage: StageCount | null;
  onClose: () => void;
}) {
  const note = stageCountNote(stage);
  return (
    <div className="animate-pop mt-2 rounded-xl border border-white/10 bg-forest-950/50 px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] leading-relaxed text-cream-100/85">
            <span className="font-mono font-bold text-lime-300">{group.label}</span>{" "}
            {group.role.charAt(0).toLowerCase() + group.role.slice(1)}
            {stage && stage.count !== null && stage.unit ? (
              <span className="font-bold text-cream-50">
                {" "}
                Here: {stage.count} {stage.unit}.
              </span>
            ) : null}
            {note ? <span className="text-cream-100/55"> {note}.</span> : null}
          </p>
          <code className="scroll-slim mt-1.5 block overflow-x-auto whitespace-pre rounded-lg bg-white/5 px-2 py-1.5 font-mono text-[11px] leading-relaxed text-lime-100/90">
            {group.text}
          </code>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Clear stage highlight"
          className="rounded-full p-1 text-cream-100/50 transition hover:bg-white/10 hover:text-cream-50"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
