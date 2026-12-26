"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCheck,
  CircleHelp,
  Code2,
  Copy,
  Info,
  Lightbulb,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import type {
  Callout,
  ChoiceStep,
  Lesson,
  ReadStep,
  UnitAccent,
} from "@/lib/content/types";
import { cn } from "@/lib/cn";
import { handleRadioKeyDown } from "@/lib/a11y";
import { lessonDraftKey, practiceDraftKey } from "@/lib/draft-store";
import { getPracticeExample, getPracticeSetups } from "@/lib/practice";
import { accentFor, BTN_GHOST, BTN_PRIMARY, CARD, CHIP, EYEBROW } from "@/lib/theme";
import { Markdown, InlineMarkdown } from "./markdown";
import { NotesPanel } from "./notes-panel";
import { PracticeWorkbench } from "./practice-workbench";
import { useProgress } from "./progress-provider";
import { Workbench } from "./workbench";

type UnitMeta = {
  slug: string;
  title: string;
  number: number;
  accent: UnitAccent;
};

type LessonPlayerProps = {
  lesson: Lesson;
  unit: UnitMeta;
  nextHref: string;
  nextCtaLabel: string;
};

const WORKSPACE_GRID =
  "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:items-start";
const STICKY_TUTORIAL =
  "scroll-slim lg:sticky lg:top-24 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto";

const CALLOUT_STYLES: Record<
  Callout["tone"],
  { box: string; iconWrap: string; icon: typeof Lightbulb }
> = {
  tip: {
    box: "border-lime-500/50 bg-lime-200/40",
    iconWrap: "bg-forest-900 text-lime-400",
    icon: Lightbulb,
  },
  note: {
    box: "border-sky-400/55 bg-sky-300/20",
    iconWrap: "bg-sky-400/30 text-forest-900",
    icon: Info,
  },
  warning: {
    box: "border-coral-400/60 bg-coral-300/20",
    iconWrap: "bg-coral-500/20 text-coral-500",
    icon: TriangleAlert,
  },
};

export function LessonPlayer({ lesson, unit, nextHref, nextCtaLabel }: LessonPlayerProps) {
  const router = useRouter();
  const { snapshot, completeStep } = useProgress();
  const theme = accentFor(unit.accent);

  const [stepIndex, setStepIndex] = useState(0);
  const [extraCompleted, setExtraCompleted] = useState<string[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingRead, setSavingRead] = useState(false);
  const touchedRef = useRef(false);

  const totalSteps = lesson.steps.length;
  const step = lesson.steps[Math.min(stepIndex, totalSteps - 1)];
  const isLast = stepIndex === totalSteps - 1;
  const practiceSetups = useMemo(() => getPracticeSetups(lesson, stepIndex), [lesson, stepIndex]);
  const practiceExample = step.kind === "read" ? getPracticeExample(step) : null;

  const completedSet = useMemo(
    () => new Set<string>([...(snapshot?.lessons[lesson.id] ?? []), ...extraCompleted]),
    [snapshot, lesson.id, extraCompleted],
  );
  const completedCount = lesson.steps.filter((item) => completedSet.has(item.id)).length;

  // On the first progress load, resume at the first unfinished step.
  useEffect(() => {
    if (!snapshot || touchedRef.current) return;
    touchedRef.current = true;
    const done = new Set(snapshot.lessons[lesson.id] ?? []);
    const firstIncomplete = lesson.steps.findIndex((item) => !done.has(item.id));
    // One-time resume after the initial progress fetch resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (firstIncomplete > 0) setStepIndex(firstIncomplete);
  }, [lesson.id, lesson.steps, snapshot]);

  const markDone = useCallback(
    async (stepId: string): Promise<boolean> => {
      setExtraCompleted((previous) =>
        previous.includes(stepId) ? previous : [...previous, stepId],
      );
      setSaveError(null);
      const result = await completeStep("lesson", lesson.id, stepId);
      if (result.error) {
        setExtraCompleted((previous) => previous.filter((id) => id !== stepId));
        setSaveError(result.error);
        return false;
      }
      return true;
    },
    [completeStep, lesson.id],
  );

  const goTo = useCallback(
    (index: number) => {
      touchedRef.current = true;
      setStepIndex(Math.max(0, Math.min(totalSteps - 1, index)));
      setSaveError(null);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [totalSteps],
  );

  const goNext = useCallback(() => {
    touchedRef.current = true;
    if (isLast) {
      router.push(nextHref);
      return;
    }
    goTo(stepIndex + 1);
  }, [goTo, isLast, nextHref, router, stepIndex]);

  const handleReadContinue = useCallback(async () => {
    touchedRef.current = true;
    if (!completedSet.has(step.id)) {
      setSavingRead(true);
      const ok = await markDone(step.id);
      setSavingRead(false);
      if (!ok) return;
    }
    goNext();
  }, [completedSet, goNext, markDone, step.id]);

  const nextLabelForStep = isLast ? nextCtaLabel : "Next step";

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <header className="space-y-4">
          <Link
            href={`/units/${unit.slug}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/85 transition hover:text-forest-950"
          >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Unit {unit.number} · {unit.title}
        </Link>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className={EYEBROW} style={{ color: theme.strong }}>
              Lesson {lesson.number}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-forest-950 sm:text-[2.5rem]">
              {lesson.title}
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-forest-800/85">
              {lesson.summary}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={CHIP}>{lesson.minutes} min</span>
            <span className={CHIP}>{totalSteps} steps</span>
            <span className={cn(CHIP, completedCount === totalSteps && "border-lime-500/50 bg-lime-200/60")}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {completedCount}/{totalSteps} done
            </span>
          </div>
        </div>

        <details className="group rounded-2xl border border-forest-900/10 bg-cream-50/70 px-4 py-3">
          <summary className="flex min-h-7 cursor-pointer list-none items-center text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/85 transition hover:text-forest-950">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-base leading-none transition group-open:rotate-90">›</span>
              What you&apos;ll practice
            </span>
          </summary>
          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {lesson.objectives.map((objective) => (
              <li key={objective} className="flex items-start gap-2 text-sm leading-snug text-forest-900">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: theme.base }}
                  aria-hidden="true"
                />
                {objective}
              </li>
            ))}
          </ul>
        </details>

        <nav aria-label="Lesson steps" className="scroll-slim -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
          {lesson.steps.map((item, index) => {
            const active = index === stepIndex;
            const done = completedSet.has(item.id);
            const Icon = item.kind === "sql" ? Code2 : item.kind === "choice" ? CircleHelp : BookOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTo(index)}
                aria-current={active ? "step" : undefined}
                title={item.title}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                  active
                    ? "border-forest-900 bg-forest-900 text-cream-50 shadow-card"
                    : done
                      ? "border-lime-500/40 bg-lime-200/50 text-forest-900 hover:bg-lime-200/80"
                      : "border-forest-900/12 bg-cream-50/80 text-forest-800 hover:border-forest-900/25 hover:bg-white",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold",
                    active
                      ? "bg-lime-400 text-forest-950"
                      : done
                        ? "bg-forest-700 text-lime-300"
                        : "bg-forest-900/8 text-forest-800",
                  )}
                >
                  {done && !active ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> : index + 1}
                </span>
                <span className="max-w-[150px] truncate">{item.title}</span>
                <Icon className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
              </button>
            );
          })}
        </nav>
      </header>

      <div className="mt-6">
        {step.kind === "read" ? (
          <div className={WORKSPACE_GRID}>
            <ReadStepView
              key={`read-${step.id}`}
              step={step}
              index={stepIndex}
              total={totalSteps}
              completed={completedSet.has(step.id)}
              theme={theme}
              isLast={isLast}
              nextCtaLabel={nextCtaLabel}
              saving={savingRead}
              onContinue={() => void handleReadContinue()}
            />
            <PracticeWorkbench
              key={`practice-${step.id}`}
              setups={practiceSetups}
              starterSql={practiceExample}
              draftKey={practiceDraftKey(lesson.id, step.id)}
            />
          </div>
        ) : null}

        {step.kind === "sql" ? (
          <div className={WORKSPACE_GRID}>
            <article className={cn(CARD, STICKY_TUTORIAL, "min-w-0 p-5 sm:p-6")}>
              <div className="flex items-center gap-2">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{ backgroundColor: theme.soft, color: theme.strong }}
                >
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className={EYEBROW}>
                  Step {stepIndex + 1} of {totalSteps} · SQL exercise
                </p>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950">
                {step.title}
              </h2>
              <Markdown className="mt-3">{step.instructions}</Markdown>
            </article>
            <Workbench
              key={step.id}
              step={step}
              itemType="lesson"
              itemId={lesson.id}
              completed={completedSet.has(step.id)}
              draftKey={lessonDraftKey(lesson.id, step.id)}
              onNext={goNext}
              nextLabel={nextLabelForStep}
            />
          </div>
        ) : null}

        {step.kind === "choice" ? (
          <div className={WORKSPACE_GRID}>
            <ChoiceStepView
              key={`choice-${step.id}`}
              step={step}
              index={stepIndex}
              total={totalSteps}
              completed={completedSet.has(step.id)}
              themeSoft={theme.soft}
              themeStrong={theme.strong}
              isLast={isLast}
              nextCtaLabel={nextCtaLabel}
              onCorrect={markDone}
              onNext={goNext}
            />
            <PracticeWorkbench
              key={`practice-${step.id}`}
              setups={practiceSetups}
              starterSql={practiceExample}
              draftKey={practiceDraftKey(lesson.id, step.id)}
            />
          </div>
        ) : null}
      </div>

      {saveError ? (
        <p className="mt-4 rounded-2xl border border-coral-400/50 bg-coral-300/20 px-4 py-3 text-sm font-semibold text-forest-950">
          {saveError}
        </p>
      ) : null}

      {step.kind !== "read" ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goTo(stepIndex - 1)}
            disabled={stepIndex === 0}
            className={BTN_GHOST}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous step
          </button>
          {completedSet.has(step.id) ? (
            <button type="button" onClick={goNext} className={BTN_PRIMARY}>
              {nextLabelForStep}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="hidden text-xs font-semibold text-forest-700/70 sm:inline">
              Complete this step to move on — or jump ahead using the step list above.
            </span>
          )}
        </div>
      ) : null}

      <NotesPanel lessonId={lesson.id} />
    </div>
  );
}

type ReadStepViewProps = {
  step: ReadStep;
  index: number;
  total: number;
  completed: boolean;
  theme: ReturnType<typeof accentFor>;
  isLast: boolean;
  nextCtaLabel: string;
  saving: boolean;
  onContinue: () => void;
};

function ReadStepView({
  step,
  index,
  total,
  completed,
  theme,
  isLast,
  nextCtaLabel,
  saving,
  onContinue,
}: ReadStepViewProps) {
  return (
    <article className={cn(CARD, STICKY_TUTORIAL, "min-w-0 p-5 sm:p-6")}>
      <div className="flex items-center gap-2">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-xl"
          style={{ backgroundColor: theme.soft, color: theme.strong }}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className={EYEBROW}>
          Step {index + 1} of {total} · Reading
        </p>
      </div>
      <h2 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950 sm:text-[1.7rem]">
        {step.title}
      </h2>
      <Markdown className="mt-4">{step.body}</Markdown>

      {step.callout ? <CalloutBox callout={step.callout} /> : null}
      {step.example ? <ExampleBlock step={step} /> : null}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-forest-900/10 pt-5">
        <p className="max-w-xs text-xs font-semibold leading-relaxed text-forest-700/75">
          {completed
            ? "You've completed this reading."
            : "Finished reading? Mark it complete to keep your progress accurate."}
        </p>
        <button type="button" onClick={onContinue} disabled={saving} className={BTN_PRIMARY}>
          {saving ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          {completed
            ? isLast
              ? nextCtaLabel
              : "Next step"
            : isLast
              ? nextCtaLabel
              : "Complete & continue"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

function CalloutBox({ callout }: { callout: Callout }) {
  const style = CALLOUT_STYLES[callout.tone];
  const Icon = style.icon;
  return (
    <div className={cn("mt-6 flex items-start gap-3 rounded-2xl border px-4 py-3.5", style.box)}>
      <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", style.iconWrap)}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold text-forest-950">{callout.title}</p>
        <Markdown compact className="mt-1 text-forest-900">
          {callout.body}
        </Markdown>
      </div>
    </div>
  );
}

function ExampleBlock({ step }: { step: ReadStep }) {
  const example = step.example;
  const [copied, setCopied] = useState(false);

  if (!example) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(example.sql);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard access is optional; the SQL stays selectable in the block.
    }
  };

  return (
    <figure className="mt-6 overflow-hidden rounded-2xl border border-forest-900/30 bg-forest-950 shadow-card">
      <figcaption className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-2.5">
        <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-cream-100/65">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-coral-400/80" />
            <span className="h-2 w-2 rounded-full bg-gold-400/80" />
            <span className="h-2 w-2 rounded-full bg-lime-400/80" />
          </span>
          {example.title ?? "Example query"}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-bold text-cream-100/85 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <CheckCheck className="h-3.5 w-3.5 text-lime-400" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre className="scroll-slim overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-relaxed text-[#e8f2ec]">
        <code>{example.sql}</code>
      </pre>
      {example.caption ? (
        <div className="border-t border-white/8 bg-white/4 px-4 py-3">
          <Markdown compact className="prose-dark">
            {example.caption}
          </Markdown>
        </div>
      ) : null}
    </figure>
  );
}

type ChoiceStepViewProps = {
  step: ChoiceStep;
  index: number;
  total: number;
  completed: boolean;
  themeSoft: string;
  themeStrong: string;
  isLast: boolean;
  nextCtaLabel: string;
  onCorrect: (stepId: string) => Promise<boolean>;
  onNext: () => void;
};

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function ChoiceStepView({
  step,
  index,
  total,
  completed,
  themeSoft,
  themeStrong,
  isLast,
  nextCtaLabel,
  onCorrect,
  onNext,
}: ChoiceStepViewProps) {
  const [selectedChoice, setSelectedChoice] = useState<number | null>(
    completed ? step.correctIndex : null,
  );
  const [attemptResult, setAttemptResult] = useState<"wrong" | "correct" | null>(
    completed ? "correct" : null,
  );
  const [busy, setBusy] = useState(false);

  // Derive from saved progress so a step finished earlier shows as correct immediately.
  const result = completed ? "correct" : attemptResult;
  const selected = result === "correct" ? step.correctIndex : selectedChoice;

  const choose = (optionIndex: number) => {
    if (result === "correct") return;
    setSelectedChoice(optionIndex);
    setAttemptResult(null);
  };

  const submit = async () => {
    if (selected === null || busy || result === "correct") return;
    if (selected === step.correctIndex) {
      setAttemptResult("correct");
      setBusy(true);
      await onCorrect(step.id);
      setBusy(false);
      return;
    }
    setAttemptResult("wrong");
  };

  return (
    <article className={cn(CARD, STICKY_TUTORIAL, "min-w-0 p-5 sm:p-6")}>
      <div className="flex items-center gap-2">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-xl"
          style={{ backgroundColor: themeSoft, color: themeStrong }}
        >
          <CircleHelp className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className={EYEBROW}>
          Step {index + 1} of {total} · Check your understanding
        </p>
      </div>
      <h2 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950">
        {step.title}
      </h2>
      <Markdown className="mt-3 text-[17px]">{step.question}</Markdown>

      <div
        className="mt-5 space-y-2.5"
        role="radiogroup"
        aria-label="Answer options"
        onKeyDown={handleRadioKeyDown}
      >
        {step.options.map((option, optionIndex) => {
          const isSelected = selected === optionIndex;
          const isCorrectOption = result === "correct" && optionIndex === step.correctIndex;
          const isWrongSelection = result === "wrong" && isSelected;
          const dimmed = result === "correct" && optionIndex !== step.correctIndex;
          const tabIndex = isSelected || (selected === null && optionIndex === 0) ? 0 : -1;
          return (
            <button
              key={optionIndex}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={tabIndex}
              onClick={() => choose(optionIndex)}
              disabled={result === "correct"}
              className={cn(
                "flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold leading-relaxed transition",
                isCorrectOption
                  ? "border-forest-700 bg-lime-200/60 text-forest-950 shadow-card"
                  : isWrongSelection
                    ? "border-coral-500 bg-coral-300/25 text-forest-950"
                    : isSelected
                      ? "border-forest-700 bg-white text-forest-950 shadow-card"
                      : "border-forest-900/12 bg-cream-50/80 text-forest-900 hover:border-forest-900/30 hover:bg-white",
                dimmed && "opacity-55",
                result === "correct" && "cursor-default",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold",
                  isCorrectOption
                    ? "bg-forest-800 text-lime-300"
                    : isWrongSelection
                      ? "bg-coral-500 text-white"
                      : isSelected
                        ? "bg-forest-900 text-cream-50"
                        : "bg-forest-900/8 text-forest-800",
                )}
              >
                {isCorrectOption ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                ) : (
                  OPTION_LETTERS[optionIndex] ?? optionIndex + 1
                )}
              </span>
              <span className="flex-1">
                <InlineMarkdown>{option}</InlineMarkdown>
              </span>
            </button>
          );
        })}
      </div>

      {result === "wrong" ? (
        <div className="animate-pop mt-5 flex items-start gap-3 rounded-2xl border border-coral-400/50 bg-coral-300/20 px-4 py-3.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coral-500/20 text-coral-500">
            <TriangleAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-forest-950">Not quite — give it another go.</p>
            {step.hint ? (
              <p className="mt-1 flex items-start gap-1.5 text-sm leading-relaxed text-forest-900">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#a77717]" aria-hidden="true" />
                <InlineMarkdown>{step.hint}</InlineMarkdown>
              </p>
            ) : (
              <p className="mt-1 text-sm leading-relaxed text-forest-900">
                Re-read the question and eliminate the options that break a SQL rule.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {result === "correct" ? (
        <div className="animate-pop mt-5 rounded-2xl border border-lime-500/50 bg-lime-200/45 p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-900 text-lime-400">
              <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-semibold leading-tight text-forest-950">
                Correct!
              </p>
              <Markdown compact className="mt-1 text-forest-900">
                {step.explanation}
              </Markdown>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-forest-900/10 pt-5">
        {result === "correct" ? (
          <button type="button" onClick={onNext} className={BTN_PRIMARY}>
            {isLast ? nextCtaLabel : "Next step"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void submit()}
            disabled={selected === null || busy}
            className={BTN_PRIMARY}
          >
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {busy ? "Saving…" : "Submit answer"}
          </button>
        )}
      </div>
    </article>
  );
}
