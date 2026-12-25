"use client";

import { useState, type ReactNode } from "react";
import { downloadProgressExport, exportProgressUrl } from "@/lib/client-data";
import { IS_STATIC_MODE } from "@/lib/site";
import { cn } from "@/lib/cn";

type ExportProgressButtonProps = {
  className?: string;
  children: ReactNode;
};

/**
 * Server mode renders a real link to the export API. Static mode builds the
 * JSON export in the browser and downloads it as a file.
 */
export function ExportProgressButton({ className, children }: ExportProgressButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!IS_STATIC_MODE) {
    return (
      <a href={exportProgressUrl()} className={className} download>
        {children}
      </a>
    );
  }

  const handleDownload = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadProgressExport();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Progress could not be exported.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleDownload()}
        disabled={busy}
        className={className}
      >
        {children}
      </button>
      {error ? (
        <span role="alert" className={cn("text-[11px] font-bold text-coral-500")}>
          {error}
        </span>
      ) : null}
    </>
  );
}
