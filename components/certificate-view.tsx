"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Download,
  ListChecks,
  LoaderCircle,
  Printer,
  SquareCheck,
  Trophy,
} from "lucide-react";
import type { CourseOutline } from "@/lib/content/types";
import { getNextStep } from "@/lib/next-step";
import { cn } from "@/lib/cn";
import {
  accentFor,
  BTN_GHOST,
  BTN_PRIMARY,
  CARD,
  CHIP_DONE,
  EYEBROW,
} from "@/lib/theme";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-provider";
import { ExportProgressButton } from "./export-progress-button";
import { UnitIconView } from "./unit-icon";

type Requirements = {
  lessonIds: string[];
  projectIds: string[];
  quizIds: string[];
};

type CertificateViewProps = {
  outline: CourseOutline;
  requirements: Requirements;
};

const NAME_STORAGE_KEY = "querypath-certificate-name";

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export function CertificateView({ outline, requirements }: CertificateViewProps) {
  const { snapshot, loading, error } = useProgress();
  const [name, setName] = useState("");
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(NAME_STORAGE_KEY);
      // Syncing with browser-only storage after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setName(stored);
    } catch {
      // localStorage is optional; the certificate still prints with a placeholder name.
    }
    // Syncing the displayed date with the client clock after mount.
    setDateLabel(formatDate(new Date()));
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, value);
    } catch {
      // Ignore storage failures; the name still appears for this session.
    }
  };

  const totalLessons = requirements.lessonIds.length;
  const totalProjects = requirements.projectIds.length;
  const totalQuizzes = requirements.quizIds.length;
  const totalMilestones = totalLessons + totalProjects + totalQuizzes;

  if (loading || (!snapshot && !error)) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
        <div className={cn(CARD, "flex items-center gap-3 p-6 text-sm font-semibold text-forest-800")}>
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          Checking your progress…
        </div>
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
        <div className={cn(CARD, "p-6 text-sm text-forest-900")}>
          <p className="font-bold">We couldn&apos;t load your progress.</p>
          <p className="mt-1 text-forest-800/80">
            {error ?? "Refresh the page to try again."}
          </p>
        </div>
      </div>
    );
  }

  const lessonsDone = snapshot.completedLessonIds.filter((id) => requirements.lessonIds.includes(id)).length;
  const projectsDone = snapshot.completedProjectIds.filter((id) => requirements.projectIds.includes(id)).length;
  const quizzesPassed = snapshot.passedQuizIds.filter((id) => requirements.quizIds.includes(id)).length;
  const allDone =
    lessonsDone >= totalLessons && projectsDone >= totalProjects && quizzesPassed >= totalQuizzes;
  const overallPercent = Math.round(
    ((lessonsDone + projectsDone + quizzesPassed) / Math.max(1, totalMilestones)) * 100,
  );

  if (!allDone) {
    const next = getNextStep(outline, snapshot);
    const nextHref = next.kind === "certificate" ? "/" : next.href;
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <header className="max-w-3xl">
          <p className={cn(EYEBROW, "inline-flex items-center gap-2")}>
            <Award className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Certificate
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-forest-950 sm:text-5xl">
            Your certificate is waiting.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-forest-800/85">
            Finish every lesson, project, and quiz in the path to unlock a printable certificate of
            completion. Here&apos;s exactly where things stand.
          </p>
        </header>

        <section className={cn(CARD, "mt-6 p-6 sm:p-7")} aria-label="Overall certificate progress">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={EYEBROW}>Overall</p>
              <p className="mt-1 font-display text-4xl font-semibold leading-none tracking-tight text-forest-950">
                {overallPercent}
                <span className="ml-0.5 text-xl text-forest-700">%</span>
              </p>
              <p className="mt-1.5 text-xs font-semibold text-forest-700/80">
                {lessonsDone + projectsDone + quizzesPassed} of {totalMilestones} milestones complete
              </p>
            </div>
            <Link href={nextHref} className={BTN_PRIMARY}>
              {next.kind === "certificate" ? "Back to your path" : "Continue learning"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ProgressBar
            value={overallPercent}
            barColor="#a6d442"
            className="mt-4 h-2.5"
            label="Certificate progress"
          />
        </section>

        <section className="mt-5 grid gap-4 md:grid-cols-3" aria-label="Requirements">
          <RequirementCard
            icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            label="Lessons"
            done={lessonsDone}
            total={totalLessons}
            note="Every reading, SQL exercise, and lesson check."
          />
          <RequirementCard
            icon={<ListChecks className="h-5 w-5" aria-hidden="true" />}
            label="Projects"
            done={projectsDone}
            total={totalProjects}
            note="Guided projects plus the Harbor Goods capstone."
          />
          <RequirementCard
            icon={<SquareCheck className="h-5 w-5" aria-hidden="true" />}
            label="Quizzes"
            done={quizzesPassed}
            total={totalQuizzes}
            note="Pass each unit quiz and the cumulative final exam."
          />
        </section>

        <section className={cn(CARD, "mt-5 overflow-hidden")} aria-label="Progress by unit">
          <div className="border-b border-forest-900/10 px-5 py-4">
            <h2 className="font-display text-xl font-semibold text-forest-950">Milestones by unit</h2>
            <p className="mt-0.5 text-xs font-semibold text-forest-700/75">
              A unit is complete when its lessons, project, and quiz (if it has one) are all done.
            </p>
          </div>
          <ul className="divide-y divide-forest-900/8">
            {outline.units.map((unit) => {
              const progress = snapshot.units[unit.id];
              const theme = accentFor(unit.accent);
              const unitDone = Boolean(progress && progress.total > 0 && progress.completed >= progress.total);
              return (
                <li key={unit.id}>
                  <Link
                    href={`/units/${unit.slug}`}
                    className="flex flex-col gap-2 px-5 py-3.5 transition hover:bg-forest-900/4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                        style={{ backgroundColor: theme.soft, color: theme.strong, borderColor: theme.border }}
                      >
                        <UnitIconView icon={unit.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/70">
                          Unit {unit.number}
                        </span>
                        <span className="block truncate font-display text-base font-semibold text-forest-950">
                          {unit.title}
                        </span>
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5 pl-12 text-[11px] font-extrabold sm:pl-0">
                      <MilestonePill done={progress?.lessonsDone.length === unit.lessons.length}>
                        Lessons {progress?.lessonsDone.length ?? 0}/{unit.lessons.length}
                      </MilestonePill>
                      <MilestonePill done={progress?.projectDone}>
                        {unit.project.isCapstone ? "Capstone" : "Project"}
                      </MilestonePill>
                      {unit.quiz ? (
                        <MilestonePill done={progress?.quizPassed}>Quiz</MilestonePill>
                      ) : null}
                      {unitDone ? (
                        <span className={CHIP_DONE}>
                          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                          Unit done
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // ---- Completed: printable certificate ----
  const displayName = name.trim() || "Your Name";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/"
          className="text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/85 transition hover:text-forest-950"
        >
          ← Back to your path
        </Link>
        <span className={CHIP_DONE}>
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          All {totalMilestones} milestones complete
        </span>
      </div>

      <div className={cn(CARD, "mt-4 flex flex-col gap-4 p-5 print:hidden sm:flex-row sm:items-end sm:justify-between sm:p-6")}>
        <div className="w-full max-w-sm">
          <label
            htmlFor="certificate-name"
            className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/80"
          >
            Name on certificate
          </label>
          <input
            id="certificate-name"
            type="text"
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            maxLength={60}
            placeholder="Type your name"
            className="mt-1.5 w-full rounded-2xl border border-forest-900/15 bg-white/85 px-4 py-2.5 font-display text-xl font-semibold text-forest-950 shadow-inner placeholder:font-sans placeholder:text-sm placeholder:font-semibold placeholder:text-forest-800/40"
          />
          <p className="mt-1.5 text-xs font-semibold text-forest-700/75">
            Saved in this browser only. Print or save as PDF below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportProgressButton className={cn(BTN_GHOST, "px-4 py-2.5 text-xs")}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export progress
          </ExportProgressButton>
          <button type="button" onClick={() => window.print()} className={cn(BTN_PRIMARY, "px-5 py-2.5 text-xs")}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Printable certificate */}
      <section
        className="print-area mt-5 overflow-hidden rounded-[2.25rem] border-[3px] border-forest-900 bg-cream-50 p-2 shadow-lift"
        aria-label="Certificate of completion"
      >
        <div className="relative overflow-hidden rounded-[1.7rem] border border-gold-400/80 bg-cream-50 px-6 py-10 text-center sm:px-14 sm:py-14">
          <div className="paper-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-lime-300/40 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-gold-300/45 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            <div className="flex items-center justify-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900 font-mono text-lg font-bold text-lime-400">
                Q
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight text-forest-950">
                QueryPath
              </span>
            </div>

            <div className="mx-auto mt-7 flex h-20 w-20 items-center justify-center rounded-full bg-forest-900 text-lime-400 shadow-card ring-4 ring-gold-400/60 ring-offset-4 ring-offset-cream-50">
              <Trophy className="h-9 w-9" aria-hidden="true" />
            </div>

            <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.32em] text-[#8a6212]">
              Certificate of Completion
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-forest-950 sm:text-6xl">
              SQL for Analysts
            </h1>

            <div className="mx-auto mt-5 flex max-w-md items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-forest-900/20" />
              <span className="h-2 w-2 rotate-45 bg-gold-400" />
              <span className="h-px flex-1 bg-forest-900/20" />
            </div>

            <p className="mt-5 font-display text-lg italic text-forest-800/85">
              This certifies that
            </p>
            <p className="mx-auto mt-2 max-w-2xl break-words border-b-2 border-dashed border-gold-400/80 px-4 pb-2 font-display text-4xl font-semibold leading-tight tracking-tight text-forest-950 sm:text-5xl">
              {displayName}
            </p>

            <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-forest-800/85">
              has completed the full QueryPath{" "}
              <strong className="font-bold text-forest-950">SQL for Analysts</strong> path —{" "}
              {totalLessons} lessons, {totalProjects} projects, and {totalQuizzes} quizzes passed —
              including the {outline.totals.capstone === 1 ? "Harbor Goods Growth Strategy capstone" : "capstone"}
              {outline.units.some((unit) => unit.quiz?.title.toLowerCase().includes("final"))
                ? " and the cumulative final exam"
                : ""}
              .
            </p>

            <div className="mx-auto mt-7 grid max-w-xl grid-cols-3 gap-3">
              <CertificateStat value={totalLessons} label="Lessons" />
              <CertificateStat value={totalProjects} label="Projects" />
              <CertificateStat value={totalQuizzes} label="Quizzes" />
            </div>

            <div className="mx-auto mt-8 flex max-w-2xl flex-col items-center justify-between gap-5 border-t border-forest-900/10 pt-5 sm:flex-row sm:items-end">
              <div className="text-center sm:text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-forest-700/70">
                  Awarded
                </p>
                <p className="mt-1 font-display text-lg font-semibold text-forest-950">
                  {dateLabel || "—"}
                </p>
              </div>
              <div className="text-center">
                <p className="font-display text-2xl font-semibold italic leading-none text-forest-900">
                  QueryPath Curriculum
                </p>
                <p className="mt-1.5 border-t border-forest-900/20 pt-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-forest-700/70">
                  SQL for Analysts · Curriculum Record
                </p>
              </div>
              <div className="text-center sm:text-right">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-forest-700/70">
                  Record
                </p>
                <p className="mt-1 text-xs font-bold leading-relaxed text-forest-800/80">
                  {snapshot.overall.completed}/{snapshot.overall.total} milestones
                  <br />
                  Stored locally
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <p className="mt-4 text-center text-xs font-semibold text-forest-700/70 print:hidden">
        Tip: in the print dialog choose <strong>Landscape</strong> and enable{" "}
        <strong>Background graphics</strong> for the full design.
      </p>
    </div>
  );
}

function RequirementCard({
  icon,
  label,
  done,
  total,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  done: number;
  total: number;
  note: string;
}) {
  const complete = total > 0 && done >= total;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className={cn(CARD, "p-5", complete && "border-lime-500/50 bg-lime-200/25")}>
      <div className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-2 font-display text-lg font-semibold text-forest-950">
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl",
              complete ? "bg-forest-900 text-lime-400" : "bg-forest-900/8 text-forest-800",
            )}
          >
            {icon}
          </span>
          {label}
        </span>
        <span className="font-display text-2xl font-semibold text-forest-950 tabular-nums">
          {done}
          <span className="text-base font-normal text-forest-700/70">/{total}</span>
        </span>
      </div>
      <ProgressBar value={percent} barColor={complete ? "#a6d442" : "#55906d"} className="mt-3" />
      <p className="mt-2 text-xs leading-relaxed text-forest-800/75">{note}</p>
    </div>
  );
}

function MilestonePill({ done, children }: { done?: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide",
        done ? "bg-lime-300/80 text-forest-950" : "bg-forest-900/8 text-forest-800/75",
      )}
    >
      {done ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

function CertificateStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-forest-900/10 bg-white/65 px-3 py-3">
      <p className="font-display text-3xl font-semibold leading-none text-forest-950">{value}</p>
      <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
        {label}
      </p>
    </div>
  );
}
