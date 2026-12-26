import type { ProgressSnapshot } from "./progress";
import type { ProgressNoteRecord } from "./progress-record";
import type { QuizAttemptOutcome } from "./quiz";
import { IS_STATIC_MODE, withBasePath } from "./site";

/**
 * Client-side persistence facade. In the default server mode every call talks
 * to the local Next.js API routes (backed by SQLite). In the static GitHub
 * Pages build the same operations run against browser storage instead.
 */

type CompleteStepInput = {
  itemType: "lesson" | "project";
  itemId: string;
  stepId: string;
};

async function browserStore() {
  return import("./browser-store");
}

async function readJson<T>(response: Response, fallbackMessage: string): Promise<T> {
  if (!response.ok) throw new Error(fallbackMessage);
  return (await response.json()) as T;
}

export async function loadProgressSnapshot(): Promise<ProgressSnapshot> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).getBrowserProgress();
  }
  try {
    const response = await fetch(withBasePath("/api/progress"), { cache: "no-store" });
    return await readJson<ProgressSnapshot>(response, "Could not load your progress.");
  } catch (cause) {
    if (cause instanceof Error && cause.message === "Could not load your progress.") throw cause;
    throw new Error("Could not load your progress.");
  }
}

export async function saveProgressStep(input: CompleteStepInput): Promise<ProgressSnapshot> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).markBrowserStepComplete(
      input.itemType,
      input.itemId,
      input.stepId,
    );
  }
  let response: Response;
  try {
    response = await fetch(withBasePath("/api/progress/steps"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Your result was correct, but progress could not be saved.");
  }
  return readJson<ProgressSnapshot>(
    response,
    "Your result was correct, but progress could not be saved.",
  );
}

export async function resetProgressData(): Promise<ProgressSnapshot> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).resetBrowserProgress();
  }
  let response: Response;
  try {
    response = await fetch(withBasePath("/api/progress/reset"), { method: "POST" });
  } catch {
    throw new Error("Progress could not be reset.");
  }
  return readJson<ProgressSnapshot>(response, "Progress could not be reset.");
}

export async function loadNote(lessonId: string): Promise<ProgressNoteRecord | null> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).getBrowserNote(lessonId);
  }
  let response: Response;
  try {
    response = await fetch(
      withBasePath(`/api/notes?lessonId=${encodeURIComponent(lessonId)}`),
      { cache: "no-store" },
    );
  } catch {
    throw new Error("Could not load your note.");
  }
  const data = await readJson<{ note: ProgressNoteRecord | null }>(
    response,
    "Could not load your note.",
  );
  return data.note;
}

export async function saveNoteRequest(
  lessonId: string,
  body: string,
): Promise<ProgressNoteRecord | null> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).saveBrowserNote(lessonId, body);
  }
  let response: Response;
  try {
    response = await fetch(withBasePath("/api/notes"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, body }),
    });
  } catch {
    throw new Error("Your note could not be saved.");
  }
  const data = await readJson<{ note: ProgressNoteRecord | null }>(
    response,
    "Your note could not be saved.",
  );
  return data.note;
}

export async function submitQuizAttempt(
  slug: string,
  answers: Record<string, number>,
): Promise<QuizAttemptOutcome> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).submitBrowserQuizAttempt(slug, answers);
  }
  let response: Response;
  try {
    response = await fetch(withBasePath(`/api/quizzes/${slug}/attempts`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
  } catch {
    throw new Error("Your quiz could not be submitted. Check your connection and try again.");
  }
  return readJson<QuizAttemptOutcome>(
    response,
    "Your quiz could not be submitted. Check your connection and try again.",
  );
}

/** URL of the server-mode progress export endpoint. */
export function exportProgressUrl(): string {
  return withBasePath("/api/progress/export?download=1");
}

/** Triggers a browser download of the local progress record (static mode). */
export async function downloadProgressExport(): Promise<void> {
  const payload = (await browserStore()).getBrowserProgressExport();
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `querypath-progress-${date}.json`;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    // Revoke shortly after the click so the browser has time to start the download.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function importProgressData(payload: unknown): Promise<{
  snapshot: ProgressSnapshot;
  skippedCount: number;
}> {
  if (IS_STATIC_MODE) {
    return (await browserStore()).importBrowserProgress(payload);
  }
  let response: Response;
  try {
    response = await fetch(withBasePath("/api/progress/import"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Progress could not be imported.");
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "Progress could not be imported.");
  }
  return (await response.json()) as { snapshot: ProgressSnapshot; skippedCount: number };
}
