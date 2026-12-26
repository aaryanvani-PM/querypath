import type { StoryWorld } from "@/lib/story/types";

const A = (file: string) => `/stories/sql-interview-room/audio/${file}.mp3`;

export const sqlInterviewRoomStory: StoryWorld = {
  id: "sql-interview-room",
  projectId: "p8",
  title: "SQL Interview Query Set",
  roleLabel: "Analyst candidate",
  premise:
    "Final technical loop: five classic whiteboard SQL patterns — anti-joins, above-average filters, LAG momentum, Top-N per group, and monthly share.",
  cast: [
    {
      id: "sara",
      name: "Sara Kwon",
      role: "Hiring Manager, Data Analytics",
      tone: { strong: "#2b425c", soft: "#e5ecf5", ink: "#122133" },
      look: {
        skin: "#e8bf9c",
        hair: "#1d1a19",
        hairStyle: "bun",
        top: "#334f70",
        accent: "#d5e3f2",
        details: ["glasses", "lapels"],
      },
    },
    {
      id: "darius",
      name: "Darius Cole",
      role: "Principal Product Analyst",
      tone: { strong: "#1e614e", soft: "#e2f3ed", ink: "#0d3328" },
      look: {
        skin: "#75462f",
        hair: "#1a1512",
        hairStyle: "crop",
        top: "#29755f",
        accent: "#e8f2ed",
        details: ["turtleneck"],
      },
    },
  ],
  backdrops: [
    {
      id: "interview-room",
      alt: "Bright glass-walled interview room with a wooden table, clean whiteboard, water carafe, and calm daylight.",
    },
  ],
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "The final technical round",
      backdrop: "interview-room",
      cast: ["sara", "darius"],
      lines: [
        {
          speaker: "sara",
          mood: "happy",
          camera: "left",
          audio: A("intro-0"),
          text: "Welcome in! Five practical questions, zero trick syntax. Think out loud about grain and edge cases first.",
        },
        {
          speaker: "darius",
          mood: "curious",
          camera: "right",
          audio: A("intro-1"),
          text: "We'll hop between the library and e-commerce schemas — exact patterns you'll hit on the job.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Never borrowed",
      backdrop: "interview-room",
      cast: ["sara", "darius"],
      cue: { table: "books", columns: ["book_id", "title"] },
      clarify: {
        prompt: "Why prefer NOT EXISTS or EXCEPT over NOT IN?",
        speaker: "sara",
        options: [
          {
            label: "NOT IN silently returns zero rows if any NULL appears",
            correct: true,
            reply: "Mentioning the NOT IN + NULL trap immediately signals senior-level SQL judgment.",
          },
          {
            label: "NOT IN is always faster",
            reply: "Speed isn't the trap — a single NULL inside the subquery poisons the entire NOT IN result.",
          },
        ],
      },
      postgresTip: "EXCEPT removes duplicates and stays NULL-safe in PostgreSQL, just like NOT EXISTS.",
      lines: [
        {
          speaker: "sara",
          mood: "curious",
          camera: "left",
          audio: A("t1-0"),
          text: "Warm-up: return every book title that has never been borrowed, sorted A–Z. Skip NOT IN!",
        },
      ],
      after: [
        {
          speaker: "sara",
          mood: "happy",
          audio: A("t1-after-0"),
          text: "Just one untouched title: Field Notes from Tomorrow.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Above-average borrowers",
      backdrop: "interview-room",
      cast: ["darius", "sara"],
      cue: { table: "members", columns: ["member_id", "full_name"] },
      postgresTip: "Include zero-loan members via LEFT JOIN before averaging — interviewers check that denominator!",
      lines: [
        {
          speaker: "darius",
          mood: "thinking",
          camera: "left",
          audio: A("t2-0"),
          text: "Which members borrowed strictly more books than the average member across ALL members?",
        },
      ],
      after: [
        {
          speaker: "darius",
          mood: "happy",
          audio: A("t2-after-0"),
          text: "Three members tied at 3 loans each: Amara Okafor, Chloe Park, and Farah Ahmed.",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Monthly revenue momentum",
      backdrop: "interview-room",
      cast: ["sara", "darius"],
      cue: { table: "orders", columns: ["order_date", "status"] },
      postgresTip: "LAG(revenue) OVER (ORDER BY month) pairs with NULLIF(prev_rev, 0) identically in PostgreSQL.",
      lines: [
        {
          speaker: "sara",
          mood: "curious",
          camera: "left",
          audio: A("t3-0"),
          text: "Classic growth prompt: monthly completed revenue and month-over-month growth percent using LAG().",
        },
      ],
      after: [
        {
          speaker: "sara",
          mood: "happy",
          audio: A("t3-after-0"),
          text: "Strong momentum: +26.2% in April ($588), then +14.6% in May ($674).",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Second most recent loan",
      backdrop: "interview-room",
      cast: ["darius", "sara"],
      cue: { table: "loans", columns: ["loan_id", "member_id", "book_id", "loan_date"] },
      postgresTip: "In PostgreSQL/Snowflake, remember to add a deterministic tie-breaker (loan_id DESC) inside ROW_NUMBER().",
      lines: [
        {
          speaker: "darius",
          mood: "determined",
          camera: "left",
          audio: A("t4-0"),
          text: "For every member with at least two loans, find their second most recent loan. Break date ties by loan_id.",
        },
      ],
      after: [
        {
          speaker: "darius",
          mood: "happy",
          audio: A("t4-after-0"),
          text: "Seven clean rows — deterministic tie-breaker nailed.",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Top channel each month",
      backdrop: "interview-room",
      cast: ["sara", "darius"],
      cue: { table: "orders", columns: ["order_date", "channel", "status"] },
      postgresTip: "Compute both SUM(revenue) OVER (PARTITION BY month) and RANK() in one clean CTE pass.",
      lines: [
        {
          speaker: "sara",
          mood: "thinking",
          camera: "left",
          audio: A("t5-0"),
          text: "Final prompt: find the #1 revenue channel each month and its share of that month's completed total.",
        },
      ],
      after: [
        {
          speaker: "darius",
          mood: "happy",
          audio: A("t5-after-0"),
          sfx: "OFFER!",
          text: "Email took March (28.8%) and April (48%), then organic surged ahead in May (31.5%). Strong loop!",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Loop debrief",
      backdrop: "interview-room",
      cast: ["sara", "darius"],
      lines: [
        {
          speaker: "sara",
          mood: "happy",
          audio: A("outro-0"),
          text: "Clear assumptions, zero bugs, clean window functions. We'd move you straight to the offer packet!",
        },
      ],
    },
  },
};
