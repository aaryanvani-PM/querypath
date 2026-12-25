"use client";

import { useCallback, useState } from "react";
import { Check, LoaderCircle, NotebookPen } from "lucide-react";
import { loadNote as loadNoteRequest, saveNoteRequest } from "@/lib/client-data";
import { IS_STATIC_MODE } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BTN_QUIET } from "@/lib/theme";

type NotesPanelProps = {
  lessonId: string;
};

function formatSavedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Saved";
  return `Saved ${date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

/** Collapsible per-lesson scratchpad persisted in the local database or browser storage. */
export function NotesPanel({ lessonId }: NotesPanelProps) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadNote = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const note = await loadNoteRequest(lessonId);
      setBody(note?.body ?? "");
      setSavedAt(note?.updatedAt ?? null);
      setLoaded(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your note.");
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded && !loading) void loadNote();
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const note = await saveNoteRequest(lessonId, body);
      setSavedAt(note?.updatedAt ?? new Date().toISOString());
      if (note) setBody(note.body);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your note could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const tooLong = body.length > 10000;

  return (
    <section className="mt-10 rounded-3xl border border-forest-900/10 bg-cream-50/70 shadow-card">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-3xl px-5 py-4 text-left transition hover:bg-forest-900/4"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900/8 text-forest-800">
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-display text-lg font-semibold leading-tight text-forest-950">
              Lesson notes
            </span>
            <span className="mt-0.5 block text-xs font-semibold text-forest-700/75">
              {savedAt ? formatSavedAt(savedAt) : "Keep syntax, gotchas, and reminders for this lesson."}
            </span>
          </span>
        </span>
        <span className={cn(BTN_QUIET, "pointer-events-none shrink-0 px-3 py-1.5 text-xs")}>
          {open ? "Close" : "Open"}
        </span>
      </button>

      {open ? (
        <div className="border-t border-forest-900/10 px-5 py-4">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-forest-800/75">
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your note…
            </p>
          ) : (
            <>
              <label htmlFor={`note-${lessonId}`} className="sr-only">
                Notes for this lesson
              </label>
              <textarea
                id={`note-${lessonId}`}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={5}
                placeholder="For example: WHERE filters rows before grouping; HAVING filters after…"
                className="w-full resize-y rounded-2xl border border-forest-900/15 bg-white/85 px-3.5 py-3 text-sm leading-relaxed text-forest-950 shadow-inner placeholder:text-forest-800/40"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-forest-700/75">
                  {savedAt ? (
                    <span className="inline-flex items-center gap-1 text-forest-700">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatSavedAt(savedAt)}
                    </span>
                  ) : IS_STATIC_MODE ? (
                    "Stored in this browser."
                  ) : (
                    "Stored in your local database."
                  )}
                  {tooLong ? (
                    <span className="ml-2 text-coral-500">Notes are limited to 10,000 characters.</span>
                  ) : null}
                </p>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={saving || tooLong}
                  className={cn(BTN_QUIET, "bg-forest-900 px-4 py-2 text-xs text-cream-50 hover:bg-forest-800")}
                >
                  {saving ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  {saving ? "Saving…" : "Save note"}
                </button>
              </div>
              {error ? (
                <p className="mt-2 text-xs font-semibold text-coral-500">{error}</p>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
