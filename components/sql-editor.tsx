"use client";

import { useMemo, type KeyboardEvent } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { sql, SQLite } from "@codemirror/lang-sql";
import { cn } from "@/lib/cn";

type SqlEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onRunShortcut?: () => void;
  readOnly?: boolean;
  minHeight?: string;
  maxHeight?: string;
  ariaLabel?: string;
  className?: string;
};

/** Dark-forest CodeMirror editor configured for SQLite with a Mod-Enter shortcut. */
export function SqlEditor({
  value,
  onChange,
  onRunShortcut,
  readOnly = false,
  minHeight = "210px",
  maxHeight = "420px",
  ariaLabel = "SQL editor",
  className,
}: SqlEditorProps) {
  const extensions = useMemo(() => [sql({ dialect: SQLite, upperCaseKeywords: true })], []);

  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && onRunShortcut) {
      event.preventDefault();
      event.stopPropagation();
      onRunShortcut();
    }
  };

  return (
    <div
      className={cn("editor-shell", className)}
      aria-label={ariaLabel}
      onKeyDownCapture={handleKeyDownCapture}
    >
      <CodeMirror
        value={value}
        onChange={onChange}
        extensions={extensions}
        theme="dark"
        readOnly={readOnly}
        minHeight={minHeight}
        maxHeight={maxHeight}
        placeholder="SELECT ..."
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLine: true,
          highlightActiveLineGutter: true,
          autocompletion: true,
          bracketMatching: true,
          closeBrackets: true,
          indentOnInput: true,
          tabSize: 2,
        }}
      />
    </div>
  );
}
