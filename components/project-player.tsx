"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  ListChecks,
  SquareCheck,
  Trophy,
} from "lucide-react";
import type { Project, UnitAccent } from "@/lib/content/types";
import { cn } from "@/lib/cn";
import {
  accentFor,
  BTN_GHOST,
  BTN_PRIMARY,
  CARD,
  CHIP,
  CHIP_DONE,
  EYEBROW,
} from "@/lib/theme";
import { projectDraftKey } from "@/lib/draft-store";
import { getStoryForProject } from "@/content/stories";
import { Markdown } from "./markdown";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-provider";
import { CaseSolvedCard } from "./story/case-solved-card";
import { StoryStage } from "./story/story-stage";
import { Workbench, type SchemaFocusRequest } from "./workbench";

type ProjectPlayerProps = {
  project: Project;
  unit: { slug: string; number: number; title: string; accent: UnitAccent };
  quiz: { slug: string; title: string } | null;
};

export function ProjectPlayer({ project, unit, quiz }: ProjectPlayerProps) {
  const { snapshot } = useProgress();
  const theme = accentFor(project.isCapstone ? "gold" : unit.accent);

  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [storyHidden, setStoryHidden] = useState(false);
  const [schemaFocus, setSchemaFocus] = useState<SchemaFocusRequest | null>(null);

  useEffect(() => {
    // Apply the `?task=` query string after mount (including on static exports)
    // and keep it in sync when the learner navigates with browser history.
    const readTaskFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const task = params.get("task");
      setActiveTaskId(task && project.tasks.some((item) => item.id === task) ? task : null);
    };
    readTaskFromUrl();
    window.addEventListener("popstate", readTaskFromUrl);
    return () => window.removeEventListener("popstate", readTaskFromUrl);
  }, [project.tasks]);

  const completedIds = new Set(snapshot?.projects[project.id] ?? []);
  const completedCount = project.tasks.filter((task) => completedIds.has(task.id)).length;
  const totalTasks = project.tasks.length;
  const allDone = totalTasks > 0 && completedCount === totalTasks;
  const percent = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const taskIndex = project.tasks.findIndex((task) => task.id === activeTaskId);
  const activeTask = taskIndex >= 0 ? project.tasks[taskIndex] : null;
  const nextTask = taskIndex >= 0 ? project.tasks[taskIndex + 1] ?? null : null;

  const firstIncomplete = project.tasks.find((task) => !completedIds.has(task.id)) ?? null;
  const firstIncompleteIndex = firstIncomplete
    ? project.tasks.findIndex((task) => task.id === firstIncomplete.id)
    : -1;

  // Story layer (optional per project): intro on the overview, one scene per
  // task, and a closing scene once every task is complete.
  const story = getStoryForProject(project.id);
  const storyBeatId = story
    ? activeTask
      ? activeTask.id
      : allDone && story.beats.outro
        ? "outro"
        : "intro"
    : null;
  const storyBeat = story && storyBeatId ? story.beats[storyBeatId] ?? null : null;
  const storySceneIndex = story && storyBeat ? story.order.indexOf(storyBeat.id) : -1;

  const handleSelectCue = useCallback((table: string, column?: string) => {
    setSchemaFocus((current) => ({
      table,
      column,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }, []);

  const selectTask = useCallback(
    (taskId: string | null) => {
      setActiveTaskId(taskId);
      setSchemaFocus(null);
      // Keep the current pathname (including any deployment base path) and update only the query.
      const pathname = window.location.pathname;
      const url = taskId ? `${pathname}?task=${encodeURIComponent(taskId)}` : pathname;
      window.history.replaceState(null, "", url);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [],
  );

  const quizIsFinal = Boolean(quiz?.title.toLowerCase().includes("final"));
  const quizCta = quiz
    ? quizIsFinal
      ? "Take the final exam"
      : "Take the unit quiz"
    : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb">
        <Link
          href={`/units/${unit.slug}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-xs font-extrabold uppercase tracking-[0.14em] text-forest-700/85 transition hover:text-forest-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Unit {unit.number} · {unit.title}
        </Link>
      </nav>

      {/* Header */}
      <header
        className={cn(
          CARD,
          "relative mt-4 overflow-hidden p-6 sm:p-8",
          project.isCapstone && "border-gold-400/70 bg-gradient-to-br from-cream-50 via-cream-50 to-gold-300/25",
        )}
      >
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-60 blur-3xl"
          style={{ backgroundColor: theme.soft }}
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide",
                project.isCapstone
                  ? "border-gold-400/70 bg-gold-300/45 text-[#5c3c08]"
                  : "border-forest-900/10 bg-forest-100 text-forest-800",
              )}
            >
              {project.isCapstone ? (
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {project.isCapstone ? "Capstone project" : "Guided project"}
            </span>
            <span className={CHIP}>{project.difficulty}</span>
            <span className={CHIP}>
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {project.minutes} min
            </span>
            <span className={CHIP}>
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              {totalTasks} tasks
            </span>
            {allDone ? (
              <span className={CHIP_DONE}>
                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                Complete
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 max-w-3xl font-display text-3xl font-semibold leading-[1.06] tracking-tight text-forest-950 sm:text-[2.6rem]">
            {project.title}
          </h1>
          <p className="mt-2.5 max-w-3xl text-[15px] leading-relaxed text-forest-800/85">
            {project.summary}
          </p>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {project.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full border border-forest-900/10 bg-white/65 px-2.5 py-1 text-[11px] font-bold text-forest-800"
              >
                {skill}
              </span>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-4">
            <ProgressBar
              value={percent}
              barColor={theme.base}
              className="max-w-md flex-1"
              label="Project progress"
            />
            <span className="shrink-0 text-xs font-extrabold text-forest-800 tabular-nums">
              {completedCount}/{totalTasks} tasks · {percent}%
            </span>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
        {/* Task rail */}
        <div className={cn(CARD, "min-w-0 p-3 lg:sticky lg:top-24")}>
          <p className="px-2 pb-2 pt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-700/75">
            Project steps
          </p>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => selectTask(null)}
              aria-current={activeTaskId === null ? "step" : undefined}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm font-bold transition",
                activeTaskId === null
                  ? "bg-forest-900 text-cream-50 shadow-card"
                  : "text-forest-900 hover:bg-forest-900/6",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                  activeTaskId === null ? "bg-lime-400 text-forest-950" : "bg-forest-900/8 text-forest-800",
                )}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              Overview &amp; brief
            </button>

            {project.tasks.map((task, index) => {
              const active = activeTaskId === task.id;
              const done = completedIds.has(task.id);
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => selectTask(task.id)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-2xl px-3 py-2.5 text-left transition",
                    active
                      ? "shadow-card"
                      : done
                        ? "bg-lime-200/35 hover:bg-lime-200/55"
                        : "hover:bg-forest-900/6",
                  )}
                  style={
                    active
                      ? { backgroundColor: theme.soft, color: theme.ink, boxShadow: `inset 0 0 0 1px ${theme.border}` }
                      : undefined
                  }
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold",
                      done
                        ? "bg-forest-700 text-lime-300"
                        : active
                          ? "bg-white/70 text-forest-950"
                          : "bg-forest-900/8 text-forest-800",
                    )}
                  >
                    {done ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-sm font-bold leading-snug",
                        active ? "" : "text-forest-950",
                      )}
                    >
                      {task.title}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block text-[10px] font-extrabold uppercase tracking-[0.12em]",
                        active ? "opacity-70" : "text-forest-700/65",
                      )}
                    >
                      Task {index + 1} · {done ? "Passed" : "SQL"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main panel */}
        <div className="min-w-0">
          {story && storyBeat ? (
            <StoryStage
              key={storyBeat.id}
              world={story}
              beat={storyBeat}
              sceneNumber={storySceneIndex >= 0 ? storySceneIndex + 1 : 1}
              sceneCount={story.order.length}
              solved={activeTask ? completedIds.has(activeTask.id) : false}
              hidden={storyHidden}
              onToggleHidden={() => setStoryHidden((hidden) => !hidden)}
              onSelectCue={activeTask ? handleSelectCue : undefined}
            />
          ) : null}
          {activeTask ? (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] xl:items-start">
              <article
                className={cn(
                  CARD,
                  "scroll-slim p-5 sm:p-6 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7.5rem)] xl:overflow-y-auto",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em]"
                    style={{ backgroundColor: theme.soft, color: theme.strong }}
                  >
                    Task {taskIndex + 1} of {totalTasks}
                  </span>
                  {project.isCapstone ? (
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#8a6212]">
                      Capstone deliverable
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-forest-950">
                  {activeTask.title}
                </h2>
                <Markdown className="mt-3">{activeTask.instructions}</Markdown>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/10 pt-4">
                  <button
                    type="button"
                    onClick={() => selectTask(taskIndex > 0 ? project.tasks[taskIndex - 1].id : null)}
                    className={cn(BTN_GHOST, "px-4 py-2 text-xs")}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    {taskIndex > 0 ? "Previous task" : "Overview"}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTask(nextTask ? nextTask.id : null)}
                    className={cn(BTN_GHOST, "px-4 py-2 text-xs")}
                  >
                    {nextTask ? "Next task" : "Back to overview"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>

              <Workbench
                key={activeTask.id}
                step={activeTask}
                itemType="project"
                itemId={project.id}
                completed={completedIds.has(activeTask.id)}
                draftKey={projectDraftKey(project.id, activeTask.id)}
                onNext={() => selectTask(nextTask ? nextTask.id : null)}
                nextLabel={nextTask ? "Next task" : "Back to overview"}
                schemaFocus={schemaFocus}
              />
            </div>
          ) : (
            <article className={cn(CARD, "p-6 sm:p-8")}>
              <p className={EYEBROW}>Project brief</p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-forest-950">
                Overview
              </h2>
              <Markdown className="mt-4">{project.overview}</Markdown>

              <div className="mt-7 rounded-2xl border border-forest-900/10 bg-white/70 p-5">
                {allDone ? (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                          project.isCapstone
                            ? "bg-gold-400/35 text-[#6b4a0d]"
                            : "bg-lime-300 text-forest-950",
                        )}
                      >
                        {project.isCapstone ? (
                          <Trophy className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                        )}
                      </span>
                      <div>
                        <p className="font-display text-xl font-semibold leading-tight text-forest-950">
                          {project.isCapstone ? "Capstone complete!" : "Project complete!"}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-forest-800/80">
                          {project.isCapstone
                            ? `All ${totalTasks} deliverables passed. ${quiz ? "One milestone left: pass the final exam to earn your certificate." : "Review your results anytime."}`
                            : `All ${totalTasks} tasks passed. ${quiz ? "Next, check what stuck with the unit quiz." : "Nice work — continue to the next unit when you're ready."}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {quiz ? (
                        <Link href={`/quizzes/${quiz.slug}`} className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}>
                          <SquareCheck className="h-4 w-4" aria-hidden="true" />
                          {quizCta}
                        </Link>
                      ) : (
                        <Link href={`/units/${unit.slug}`} className={cn(BTN_PRIMARY, "px-4 py-2.5 text-xs")}>
                          Back to unit
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-display text-xl font-semibold leading-tight text-forest-950">
                        {completedCount > 0 ? "Pick up where you left off" : "Ready to start?"}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-forest-800/80">
                        {completedCount > 0
                          ? `${completedCount} of ${totalTasks} tasks passed. Every task runs against a fresh copy of the project dataset.`
                          : `Each task runs against a fresh copy of the dataset and is graded by comparing your result with a reference solution.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTask(firstIncomplete?.id ?? project.tasks[0]?.id ?? null)}
                      className={cn(BTN_PRIMARY, "shrink-0 px-4 py-2.5 text-xs")}
                    >
                      {completedCount > 0 ? `Continue Task ${firstIncompleteIndex + 1}` : "Start Task 1"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
              {allDone ? (
                <CaseSolvedCard
                  projectTitle={project.title}
                  unitNumber={unit.number}
                  unitTitle={unit.title}
                  taskCount={totalTasks}
                  skills={project.skills}
                  roleLabel={story?.roleLabel}
                  isCapstone={project.isCapstone}
                />
              ) : null}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
