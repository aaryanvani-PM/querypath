import type { StoryWorld } from "@/lib/story/types";

const A = (file: string) => `/stories/riverbend-library/audio/${file}.mp3`;

export const riverbendLibraryStory: StoryWorld = {
  id: "riverbend-library",
  projectId: "p6",
  title: "Riverbend Library Local Audit",
  roleLabel: "Database volunteer, Riverbend Library",
  premise:
    "Riverbend Library runs on a local SQLite file fed by monthly CSV drops. Document the schema, log imports safely, and build the overdue call list.",
  cast: [
    {
      id: "arthur",
      name: "Arthur Jenkins",
      role: "Head Librarian",
      tone: { strong: "#6b4726", soft: "#f6ece1", ink: "#362210" },
      look: {
        skin: "#e3b68e",
        hair: "#8c8680",
        hairStyle: "sweep",
        top: "#7c5634",
        accent: "#e8cfa0",
        details: ["glasses", "lapels"],
      },
    },
    {
      id: "maya",
      name: "Maya Okafor",
      role: "Archivist & CSV coordinator",
      tone: { strong: "#1a6354", soft: "#e0f2ee", ink: "#0a332b" },
      look: {
        skin: "#6b3e28",
        hair: "#1d1512",
        hairStyle: "curls",
        top: "#227563",
        accent: "#f3dc9e",
        details: ["earrings"],
      },
    },
  ],
  backdrops: [
    {
      id: "library",
      alt: "Sunlit reading room inside Riverbend Library with arched wooden shelves, hanging lamps, and study tables.",
    },
  ],
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "Inspecting the local file",
      backdrop: "library",
      cast: ["arthur", "maya"],
      lines: [
        {
          speaker: "arthur",
          mood: "curious",
          camera: "left",
          audio: A("intro-0"),
          text: "Welcome to Riverbend! Before importing this month's CSVs, let's document every table inside our SQLite file.",
        },
        {
          speaker: "maya",
          mood: "determined",
          camera: "right",
          audio: A("intro-1"),
          text: "We'll also spot optional columns, create an import audit log, and pull the June 10 overdue list.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Build a table inventory",
      backdrop: "library",
      cast: ["arthur", "maya"],
      cue: { table: "authors", columns: ["author_id", "name", "country"] },
      postgresTip: "In PostgreSQL, query information_schema.columns instead of sqlite_master + pragma_table_info().",
      lines: [
        {
          speaker: "maya",
          mood: "thinking",
          camera: "right",
          audio: A("t1-0"),
          text: "Join sqlite_master with pragma_table_info so we get each user table's exact column count sorted A–Z.",
        },
      ],
      after: [
        {
          speaker: "arthur",
          mood: "happy",
          audio: A("t1-after-0"),
          text: "Four clean tables: authors (3), books (6), loans (7), and members (6).",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Find optional columns before importing",
      backdrop: "library",
      cast: ["maya", "arthur"],
      cue: { table: "loans", columns: ["loan_id", "returned_date", "due_date"] },
      clarify: {
        prompt: "Why do primary key columns sometimes show notnull = 0 in SQLite pragma_table_info?",
        speaker: "maya",
        options: [
          {
            label: "Filter pk = 0 so primary keys aren't listed as optional",
            correct: true,
            reply: "Right! Filter both \"notnull\" = 0 AND pk = 0 to find truly optional CSV columns.",
          },
          {
            label: "Primary keys can stay empty during imports",
            reply: "Primary keys uniquely identify every row — never treat them as optional.",
          },
        ],
      },
      postgresTip: "In PostgreSQL, check information_schema.columns WHERE is_nullable = 'YES' for optional columns.",
      lines: [
        {
          speaker: "maya",
          mood: "curious",
          camera: "left",
          audio: A("t2-0"),
          text: "List only truly optional columns in loans — not NOT NULL and not part of the primary key.",
        },
      ],
      after: [
        {
          speaker: "maya",
          mood: "happy",
          audio: A("t2-after-0"),
          text: "Just one optional column: returned_date TEXT — blank until the patron brings the book back.",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Create the import audit table",
      backdrop: "library",
      cast: ["arthur", "maya"],
      postgresTip: "PostgreSQL uses CURRENT_DATE or DEFAULT '2025-06-10'::date for date defaults.",
      lines: [
        {
          speaker: "arthur",
          mood: "determined",
          camera: "left",
          audio: A("t3-0"),
          text: "Create import_log with NOT NULL table_name, positive row_count check, and default date 2025-06-10.",
        },
      ],
      after: [
        {
          speaker: "arthur",
          mood: "happy",
          audio: A("t3-after-0"),
          text: "Audit log ready — every future CSV drop leaves a paper trail.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Record the loaded CSV files",
      backdrop: "library",
      cast: ["maya", "arthur"],
      cue: { table: "import_log", columns: ["log_id", "table_name", "row_count", "imported_on"] },
      postgresTip: "Leaving log_id and imported_on out of the column list lets DEFAULT values populate automatically.",
      lines: [
        {
          speaker: "maya",
          mood: "happy",
          camera: "left",
          audio: A("t4-0"),
          text: "Log all three loaded CSV files in order, letting SQLite fill log_id and the default import date.",
        },
      ],
      after: [
        {
          speaker: "maya",
          mood: "happy",
          audio: A("t4-after-0"),
          text: "Three import records stamped and archived!",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Overdue report as of June 10, 2025",
      backdrop: "library",
      cast: ["arthur", "maya"],
      cue: { table: "loans", columns: ["loan_id", "member_id", "book_id", "due_date", "returned_date"] },
      postgresTip: "In PostgreSQL, subtract dates directly: ('2025-06-10'::date - due_date) returns exact integer days.",
      lines: [
        {
          speaker: "arthur",
          mood: "thinking",
          camera: "left",
          audio: A("t5-0"),
          text: "Flip the date subtraction in the starter so overdue days come out positive — oldest overdue first!",
        },
      ],
      after: [
        {
          speaker: "arthur",
          mood: "happy",
          audio: A("t5-after-0"),
          text: "Four overdue calls queued — Gavin Liu tops the list at 42 days past due.",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Shelves accounted for",
      backdrop: "library",
      cast: ["arthur", "maya"],
      lines: [
        {
          speaker: "arthur",
          mood: "happy",
          audio: A("outro-0"),
          text: "That's a real local SQLite audit start to finish. Riverbend's files have never been cleaner.",
        },
      ],
    },
  },
};
