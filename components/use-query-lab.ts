"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { buildExperiments, type QueryExperiment } from "@/lib/sql/experiments";
import { inspectQuery, type QueryInspection } from "@/lib/sql/inspect";
import { runSql } from "@/lib/sql/client";
import {
  getStageGroups,
  parseQuery,
  summarizeQuery,
  type StageGroup,
  type StageKey,
} from "@/lib/sql/query-plan";

const INSPECT_DEBOUNCE_MS = 450;

type InspectionState = {
  code: string;
  setupSql: string;
  inspection: QueryInspection;
};

type FocusState = {
  key: StageKey;
  code: string;
};

/**
 * Live query understanding for the cockpit: parses the editor SQL into clause
 * stages, describes it in plain English, computes row counts per stage via the
 * local SQL worker (debounced), and exposes "what if?" experiments plus a
 * focused-stage highlight range for the editor.
 */
export function useQueryLab({
  setupSql,
  code,
  enabled = true,
}: {
  setupSql: string | null;
  code: string;
  enabled?: boolean;
}) {
  const parsed = useMemo(() => parseQuery(code), [code]);
  const stageGroups = useMemo(() => getStageGroups(parsed), [parsed]);
  const summary = useMemo(() => summarizeQuery(parsed), [parsed]);
  const experiments = useMemo<QueryExperiment[]>(() => buildExperiments(code), [code]);

  const [inspectionState, setInspectionState] = useState<InspectionState | null>(null);
  const [focusState, setFocusState] = useState<FocusState | null>(null);
  const [inspectRound, setInspectRound] = useState(0);

  useEffect(() => {
    if (!enabled || !setupSql || !parsed.canInspect || code.trim().length === 0) return;
    let active = true;
    const timer = window.setTimeout(() => {
      inspectQuery(code, (sql) => runSql(setupSql, sql, 1))
        .then((inspection) => {
          if (!active) return;
          setInspectionState({ code, setupSql, inspection });
        })
        .catch(() => {
          // A count that cannot run simply leaves the badges empty.
        });
    }, INSPECT_DEBOUNCE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [code, enabled, inspectRound, parsed.canInspect, setupSql]);

  const inspection =
    inspectionState &&
    inspectionState.code === code &&
    inspectionState.setupSql === setupSql
      ? inspectionState.inspection
      : null;

  const inspecting =
    enabled &&
    Boolean(setupSql) &&
    parsed.canInspect &&
    code.trim().length > 0 &&
    inspection === null;

  const activeStageKey = focusState && focusState.code === code ? focusState.key : null;

  const focusStage = useCallback(
    (key: StageKey | null) => {
      setFocusState(key ? { key, code } : null);
    },
    [code],
  );

  const activeGroup: StageGroup | null = useMemo(() => {
    if (!activeStageKey) return null;
    return stageGroups.find((group) => group.key === activeStageKey) ?? null;
  }, [activeStageKey, stageGroups]);

  const highlightRange = useMemo(() => {
    if (!activeGroup) return null;
    return { from: activeGroup.start, to: activeGroup.end };
  }, [activeGroup]);

  const refresh = useCallback(() => setInspectRound((round) => round + 1), []);

  return {
    parsed,
    stageGroups,
    summary,
    experiments,
    inspection,
    inspecting,
    activeStageKey,
    activeGroup,
    highlightRange,
    focusStage,
    refresh,
  };
}

export type QueryLab = ReturnType<typeof useQueryLab>;
