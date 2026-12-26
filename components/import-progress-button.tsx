"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { importProgressData } from "@/lib/client-data";
import { cn } from "@/lib/cn";
import { BTN_GHOST } from "@/lib/theme";

export function ImportProgressButton({ onImported }: { onImported: () => void | Promise<void> }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = await importProgressData(parsed);
      await onImported();
      setMessage({
        kind: "ok",
        text:
          result.skippedCount > 0
            ? `Imported backup (${result.skippedCount} unknown items skipped).`
            : "Progress backup imported.",
      });
    } catch (cause) {
      setMessage({
        kind: "error",
        text: cause instanceof Error ? cause.message : "Could not read that JSON backup.",
      });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Import progress JSON file"
        onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={cn(BTN_GHOST, "px-3.5 py-2 text-[11px]")}
      >
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
        {busy ? "Importing…" : "Import JSON"}
      </button>
      {message ? (
        <span
          role={message.kind === "error" ? "alert" : "status"}
          className={cn(
            "text-[11px] font-bold",
            message.kind === "error" ? "text-[#9f2d20]" : "text-[#1a6e56]",
          )}
        >
          {message.text}
        </span>
      ) : null}
    </div>
  );
}
