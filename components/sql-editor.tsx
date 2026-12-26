"use client";

import { useCallback, useEffect, useMemo, useRef, type KeyboardEvent } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { sql, SQLite } from "@codemirror/lang-sql";
import { StateEffect, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { buildSqlNamespace } from "@/lib/sql/schema";
import type { SchemaInfo } from "@/lib/sql/types";
import { cn } from "@/lib/cn";

export type EditorRange = { from: number; to: number };

type SqlEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onRunShortcut?: () => void;
  /** Schema used for table and column autocomplete. */
  schema?: SchemaInfo | null;
  /** Clause range to highlight in the editor. */
  highlightRange?: EditorRange | null;
  /** Called with the highlighted text ("" when the selection is empty). */
  onSelectionChange?: (text: string) => void;
  readOnly?: boolean;
  minHeight?: string;
  maxHeight?: string;
  ariaLabel?: string;
  className?: string;
};

const setClauseHighlight = StateEffect.define<EditorRange | null>();

const clauseHighlightMark = Decoration.mark({ class: "cm-clause-highlight" });

const clauseHighlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    let next = decorations.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (!effect.is(setClauseHighlight)) continue;
      const range = effect.value;
      if (!range || range.to <= range.from) {
        next = Decoration.none;
      } else {
        const from = Math.max(0, Math.min(transaction.state.doc.length, range.from));
        const to = Math.max(from, Math.min(transaction.state.doc.length, range.to));
        next = to > from ? Decoration.set([clauseHighlightMark.range(from, to)]) : Decoration.none;
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** Dark-forest CodeMirror editor configured for SQLite with a Mod-Enter shortcut. */
export function SqlEditor({
  value,
  onChange,
  onRunShortcut,
  schema = null,
  highlightRange = null,
  onSelectionChange,
  readOnly = false,
  minHeight = "210px",
  maxHeight = "420px",
  ariaLabel = "SQL editor",
  className,
}: SqlEditorProps) {
  const viewRef = useRef<EditorView | null>(null);

  const handleCreateEditor = useCallback((view: EditorView) => {
    viewRef.current = view;
  }, []);

  const extensions = useMemo(() => {
    const namespace = buildSqlNamespace(schema);
    const list: Extension[] = [
      sql({
        dialect: SQLite,
        upperCaseKeywords: true,
        ...(namespace ? { schema: namespace } : {}),
      }),
      clauseHighlightField,
      EditorView.contentAttributes.of({
        "aria-label": ariaLabel,
        "aria-multiline": "true",
        tabindex: "0",
        spellcheck: "false",
      }),
    ];
    if (onSelectionChange) {
      list.push(
        EditorView.updateListener.of((update) => {
          if (!update.selectionSet && !update.docChanged) return;
          const main = update.state.selection.main;
          const text = main.empty ? "" : update.state.sliceDoc(main.from, main.to);
          onSelectionChange(text);
        }),
      );
    }
    return list;
  }, [ariaLabel, onSelectionChange, schema]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const range =
      highlightRange && highlightRange.to > highlightRange.from ? highlightRange : null;
    const effects: StateEffect<unknown>[] = [setClauseHighlight.of(range)];
    if (range) {
      effects.push(EditorView.scrollIntoView(range.from, { y: "nearest" }));
    }
    view.dispatch({ effects });
  }, [highlightRange]);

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
        onCreateEditor={handleCreateEditor}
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
