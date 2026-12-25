import type {
  ChoiceStep,
  ReadStep,
  SqlStep,
} from "./types";

type SqlConfig = {
  setup: string;
  starter: string;
  solution: string;
  check?: string;
  hints: string[];
  explanation: string;
  orderMatters?: boolean;
  compareColumns?: boolean;
  tolerance?: number;
};

export function readStep(
  id: string,
  title: string,
  body: string,
  extra: Pick<ReadStep, "callout" | "example"> = {},
): ReadStep {
  return { kind: "read", id, title, body, ...extra };
}

export function sqlStep(
  id: string,
  title: string,
  instructions: string,
  config: SqlConfig,
): SqlStep {
  return {
    kind: "sql",
    id,
    title,
    instructions,
    setupSql: config.setup,
    starterSql: config.starter,
    solutionSql: config.solution,
    checkSql: config.check,
    orderMatters: config.orderMatters,
    compareColumns: config.compareColumns,
    numericTolerance: config.tolerance,
    hints: config.hints,
    explanation: config.explanation,
  };
}

export function choiceStep(
  id: string,
  title: string,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  hint?: string,
): ChoiceStep {
  return {
    kind: "choice",
    id,
    title,
    question,
    options,
    correctIndex,
    explanation,
    hint,
  };
}

export function dedent(strings: TemplateStringsArray, ...values: unknown[]): string {
  const raw = strings.reduce((result, string, index) => {
    return result + string + (index < values.length ? String(values[index]) : "");
  }, "");
  const lines = raw.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  const indents = lines
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^(\s*)/)?.[1].length ?? 0);
  const minIndent = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(minIndent)).join("\n");
}
