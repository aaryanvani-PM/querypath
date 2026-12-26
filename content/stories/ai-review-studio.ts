import type { StoryWorld } from "@/lib/story/types";

const A = (file: string) => `/stories/ai-review-studio/audio/${file}.mp3`;

export const aiReviewStudioStory: StoryWorld = {
  id: "ai-review-studio",
  projectId: "p5",
  title: "AI Query Review",
  roleLabel: "Senior reviewer, Analytics Engineering",
  premise:
    "Four confident AI-generated SQL drafts just landed in your PR queue. They run without errors — and every single one hides a subtle business-logic bug.",
  cast: [
    {
      id: "priya",
      name: "Priya Sen",
      role: "Staff Analytics Engineer",
      tone: { strong: "#1f5a7a", soft: "#e3f0f7", ink: "#0c2b3d" },
      look: {
        skin: "#9c6644",
        hair: "#1a1514",
        hairStyle: "bun",
        top: "#26688c",
        accent: "#d9edf7",
        details: ["glasses", "lapels"],
      },
    },
    {
      id: "leo",
      name: "Leo Brooks",
      role: "Product Analyst",
      tone: { strong: "#7d4b16", soft: "#f9eedf", ink: "#3d2308" },
      look: {
        skin: "#e5b892",
        hair: "#4f3826",
        hairStyle: "crop",
        top: "#a36829",
        accent: "#f4dca8",
        details: ["headphones"],
      },
    },
  ],
  backdrops: [
    {
      id: "warehouse-office",
      alt: "Modern analytics review desk with monitors, sticky notes, and a whiteboard sketched with table joins.",
    },
  ],
  order: ["intro", "t1", "t2", "t3", "t4", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "Four confident PRs",
      backdrop: "warehouse-office",
      cast: ["priya", "leo"],
      lines: [
        {
          speaker: "priya",
          mood: "determined",
          camera: "left",
          audio: A("intro-0"),
          text: "AI writes fast SQL, not always true SQL. Four drafts passed syntax checks — your job is catching the silent bugs.",
        },
        {
          speaker: "leo",
          mood: "curious",
          camera: "right",
          audio: A("intro-1"),
          text: "Watch for fan-outs, wrong grain, fake counts, and overconfident summaries.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Stop the fan-out",
      backdrop: "warehouse-office",
      cast: ["priya", "leo"],
      cue: { table: "marketing_spend", columns: ["channel", "spend"] },
      clarify: {
        prompt: "Why did joining orders, order_items, and marketing_spend inflate totals?",
        speaker: "priya",
        options: [
          {
            label: "Many-to-many join multiplied rows before SUM()",
            correct: true,
            reply: "Exact! Pre-aggregate revenue and spend in separate CTEs at channel grain first.",
          },
          {
            label: "ROUND() changes the sum significantly",
            reply: "Rounding never multiplies totals by 3× or 6× — row fan-out does.",
          },
        ],
      },
      postgresTip: "In PostgreSQL code reviews, inspect every JOIN cardinality (1:1, 1:N, N:M) before approving SUM().",
      lines: [
        {
          speaker: "priya",
          mood: "thinking",
          camera: "left",
          audio: A("t1-0"),
          text: "This PR says paid_search spent way more than our entire budget. Classic fan-out — roll up each CTE before joining.",
        },
      ],
      after: [
        {
          speaker: "leo",
          mood: "happy",
          audio: A("t1-after-0"),
          sfx: "FIXED!",
          text: "Zero multiplication — email leads ROAS at 0.53 and organic has NULL spend ratio.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Average order value, not average line item",
      backdrop: "warehouse-office",
      cast: ["leo", "priya"],
      cue: { table: "order_items", columns: ["order_id", "quantity", "unit_price"] },
      postgresTip: "Always name your CTE with its grain (e.g., order_totals = one row per order_id).",
      lines: [
        {
          speaker: "leo",
          mood: "surprised",
          camera: "left",
          audio: A("t2-0"),
          text: "The AI ran AVG(quantity * unit_price) directly on order_items! That's average item price, not AOV.",
        },
      ],
      after: [
        {
          speaker: "priya",
          mood: "happy",
          audio: A("t2-after-0"),
          text: "True AOV is $115.20 across 15 completed orders — more than double the buggy draft.",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Repeat customers by loyalty tier",
      backdrop: "warehouse-office",
      cast: ["priya", "leo"],
      cue: { table: "customers", columns: ["customer_id", "loyalty_tier"] },
      postgresTip: "In PostgreSQL, COUNT(*) FILTER (WHERE orders >= 2) makes repeat-rate denominators unmistakable.",
      lines: [
        {
          speaker: "priya",
          mood: "thinking",
          camera: "left",
          audio: A("t3-0"),
          text: "The AI used COUNT(*) for all three columns! Build a customer-level CTE first, then roll up by tier.",
        },
      ],
      after: [
        {
          speaker: "leo",
          mood: "happy",
          audio: A("t3-after-0"),
          text: "Gold repeats 100%, Silver 66.7%, Bronze 50% — honest denominators at last.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Verify a confident AI claim",
      backdrop: "warehouse-office",
      cast: ["leo", "priya"],
      cue: { table: "cafes", columns: ["name", "rating", "has_wifi", "seats"] },
      clarify: {
        prompt: "What crucial constraint did the AI's Bluebird Espresso claim skip?",
        speaker: "leo",
        options: [
          {
            label: "has_wifi = 1 (Bluebird has no Wi-Fi!)",
            correct: true,
            reply: "Never trust prose without checking the underlying filter — Daybreak Roasters wins for remote work.",
          },
          {
            label: "Sort order by name",
            reply: "Tie-breaking isn't the issue — missing the Wi-Fi requirement changes the whole answer.",
          },
        ],
      },
      postgresTip: "PostgreSQL booleans use WHERE has_wifi = TRUE (or just WHERE has_wifi) instead of = 1.",
      lines: [
        {
          speaker: "leo",
          mood: "curious",
          camera: "left",
          audio: A("t4-0"),
          text: "The AI insists Bluebird Espresso is the best remote-work café. Test that claim against the real cafes table!",
        },
      ],
      after: [
        {
          speaker: "priya",
          mood: "happy",
          audio: A("t4-after-0"),
          sfx: "BUSTED!",
          text: "Daybreak Roasters leads at 4.9 with Wi-Fi and 36 seats. Always verify AI output.",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "PR queue cleared",
      backdrop: "warehouse-office",
      cast: ["priya", "leo"],
      lines: [
        {
          speaker: "priya",
          mood: "happy",
          audio: A("outro-0"),
          text: "Four silent bugs caught before shipping. That skepticism separates senior analysts from prompt copiers.",
        },
      ],
    },
  },
};
