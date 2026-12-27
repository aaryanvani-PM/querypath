import type { StoryCharacter, StoryWorld } from "@/lib/story/types";

const SHARED_CAST: StoryCharacter[] = [
  {
    id: "nina",
    name: "Nina Alvarez",
    role: "VP of Operations, Harbor Goods",
    avatar: "/stories/harbor-goods/portrait-nina.jpg",
    tone: { strong: "#8c3c27", soft: "#fbe9e4", ink: "#471c11" },
    look: {
      skin: "#d2966c",
      hair: "#2a1e1a",
      hairStyle: "sweep",
      top: "#9c4b33",
      accent: "#f0d49a",
      details: ["lapels", "earrings"],
    },
  },
  {
    id: "raj",
    name: "Raj Mehta",
    role: "Growth & Marketing Lead",
    tone: { strong: "#1e5d7a", soft: "#e4f2f8", ink: "#0d2e3e" },
    look: {
      skin: "#b2764f",
      hair: "#1a1614",
      hairStyle: "crop",
      top: "#296d8c",
      accent: "#88c7de",
      details: ["glasses"],
    },
  },
  {
    id: "tess",
    name: "Tess Lindholm",
    role: "Staff Product Manager",
    tone: { strong: "#1c6650", soft: "#e1f4ed", ink: "#0d3629" },
    look: {
      skin: "#e8be98",
      hair: "#4d3828",
      hairStyle: "bun",
      top: "#2a755e",
      accent: "#f3dfad",
      details: ["turtleneck"],
    },
  },
  {
    id: "omar",
    name: "Omar Farouk",
    role: "Finance & Fulfillment Partner",
    tone: { strong: "#7c5712", soft: "#faf0d9", ink: "#3f2b07" },
    look: {
      skin: "#9c6844",
      hair: "#1c1714",
      hairStyle: "curls",
      top: "#b38327",
      accent: "#e5d19e",
      details: ["headphones"],
    },
  },
];

const BACKDROPS = [
  {
    id: "warehouse-office" as const,
    alt: "Harbor Goods sunlit loft office overlooking shipping racks, with a whiteboard, laptops, and product boxes.",
  },
];

const pulseAudio = (f: string) => `/stories/harbor-goods-pulse/audio/${f}.mp3`;

export const harborGoodsPulseStory: StoryWorld = {
  id: "harbor-goods-pulse",
  projectId: "p3",
  title: "Harbor Goods Sales Pulse",
  roleLabel: "Junior analyst, Harbor Goods",
  premise:
    "Monday standup at Harbor Goods: Nina wants one trustworthy monthly pulse covering pricing, channels, loyalty tiers, and merchandising before the board call.",
  cast: SHARED_CAST,
  backdrops: BACKDROPS,
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "Monday metrics standup",
      backdrop: "warehouse-office",
      cast: ["nina", "raj"],
      lines: [
        {
          speaker: "nina",
          mood: "determined",
          camera: "left",
          audio: pulseAudio("intro-0"),
          text: "Board deck goes out at five. Give me one clean summary per slice — no spreadsheets duct-taped together.",
        },
        {
          speaker: "raj",
          mood: "curious",
          camera: "right",
          audio: pulseAudio("intro-1"),
          text: "And separate completed orders from lost ones so paid search doesn't hide behind raw order counts.",
        },
        {
          speaker: "you",
          mood: "happy",
          camera: "wide",
          audio: pulseAudio("intro-2"),
          text: "On it — five grouped queries, one reliable pulse.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Catalog value by category",
      backdrop: "warehouse-office",
      cast: ["nina", "omar"],
      cue: { table: "products", columns: ["category", "unit_price", "unit_cost"] },
      clarify: {
        prompt: "What happens if you divide unit_price - unit_cost without multiplying by 100.0?",
        speaker: "omar",
        options: [
          {
            label: "Use 100.0 so SQL keeps decimals",
            correct: true,
            reply: "Right — floating-point division protects margin percentages from integer truncation.",
          },
          {
            label: "Leave it as integer division",
            reply: "Integer math silently floors percentages to 0.",
          },
        ],
      },
      postgresTip: "In PostgreSQL, cast with ::numeric before ROUND(..., 2) when averaging floats.",
      lines: [
        {
          speaker: "omar",
          mood: "curious",
          camera: "right",
          audio: pulseAudio("t1-0"),
          text: "Group products by category so we see SKU count, average price, and average margin percent side by side.",
        },
        {
          speaker: "nina",
          mood: "thinking",
          camera: "left",
          audio: pulseAudio("t1-1"),
          text: "The starter collapses everything into 'All' — swap that literal for the real category column.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "happy",
          audio: pulseAudio("t1-after-0"),
          text: "Stationery has the top 68.2% margin, while Home leads on average price at $51.50.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Order status mix by channel",
      backdrop: "warehouse-office",
      cast: ["raj", "nina"],
      cue: { table: "orders", columns: ["channel", "status"] },
      clarify: {
        prompt: "How do you count only completed orders inside a single GROUP BY channel query?",
        speaker: "raj",
        options: [
          {
            label: "SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)",
            correct: true,
            reply: "Conditional aggregation keeps total, completed, cancelled, and pending in one clean pass.",
          },
          {
            label: "Filter WHERE status = 'completed'",
            reply: "That wipes out cancelled and pending rows so completion rate always reads 100%!",
          },
        ],
      },
      postgresTip: "PostgreSQL also supports COUNT(*) FILTER (WHERE status = 'completed') — super readable in interviews.",
      lines: [
        {
          speaker: "raj",
          mood: "thinking",
          camera: "left",
          audio: pulseAudio("t2-0"),
          text: "I suspect paid search is leaking orders to cancellations or pending holds. Break every channel down.",
        },
        {
          speaker: "nina",
          mood: "determined",
          camera: "right",
          audio: pulseAudio("t2-1"),
          text: "Use conditional sums so all statuses live in the same row.",
        },
      ],
      after: [
        {
          speaker: "raj",
          mood: "surprised",
          audio: pulseAudio("t2-after-0"),
          text: "Oof — organic and email hit 100% completion, while paid_search drops to 60%!",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Loyalty tiers with at least four customers",
      backdrop: "warehouse-office",
      cast: ["raj", "tess"],
      cue: { table: "customers", columns: ["loyalty_tier", "signup_date"] },
      clarify: {
        prompt: "Why does COUNT(*) >= 4 belong in HAVING instead of WHERE?",
        speaker: "tess",
        options: [
          {
            label: "HAVING filters groups after GROUP BY runs",
            correct: true,
            reply: "Spot on. WHERE only sees individual rows before counting.",
          },
          {
            label: "WHERE works on aggregates too",
            reply: "SQL throws an error if you put aggregates inside WHERE.",
          },
        ],
      },
      postgresTip: "Standard SQL and PostgreSQL both enforce WHERE → GROUP BY → HAVING execution order.",
      lines: [
        {
          speaker: "tess",
          mood: "curious",
          camera: "right",
          audio: pulseAudio("t3-0"),
          text: "CRM only has budget for loyalty tiers with at least four customers. Which tiers clear that bar?",
        },
      ],
      after: [
        {
          speaker: "raj",
          mood: "happy",
          audio: pulseAudio("t3-after-0"),
          text: "Only Bronze clears four customers — five members signed up between Feb and May.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Monthly order pulse",
      backdrop: "warehouse-office",
      cast: ["nina", "omar"],
      cue: { table: "orders", columns: ["order_date", "status"] },
      postgresTip: "In PostgreSQL use TO_CHAR(order_date, 'YYYY-MM') or DATE_TRUNC('month', order_date).",
      lines: [
        {
          speaker: "nina",
          mood: "curious",
          camera: "left",
          audio: pulseAudio("t4-0"),
          text: "Slice orders by YYYY-MM so we can see whether fulfillment is improving from March to May.",
        },
        {
          speaker: "omar",
          mood: "thinking",
          camera: "right",
          audio: pulseAudio("t4-1"),
          text: "Count both cancelled and refunded orders as lost_orders.",
        },
      ],
      after: [
        {
          speaker: "nina",
          mood: "happy",
          audio: pulseAudio("t4-after-0"),
          text: "Nice climb! Completion rose from 80% in March to 85.7% in May with zero lost orders.",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Broad categories with healthy prices",
      backdrop: "warehouse-office",
      cast: ["omar", "tess"],
      cue: { table: "products", columns: ["category", "unit_price"] },
      postgresTip: "Combine multiple group thresholds with AND inside HAVING — never repeat the alias in HAVING on Postgres.",
      lines: [
        {
          speaker: "tess",
          mood: "thinking",
          camera: "right",
          audio: pulseAudio("t5-0"),
          text: "Merchandising only wants categories with at least two products AND an average unit price above $20.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "happy",
          audio: pulseAudio("t5-after-0"),
          text: "Three categories qualify: Home, Kitchen, and Accessories. Stationery only has one SKU.",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Pulse deck locked",
      backdrop: "warehouse-office",
      cast: ["nina", "raj"],
      lines: [
        {
          speaker: "nina",
          mood: "happy",
          audio: pulseAudio("outro-0"),
          sfx: "SENT!",
          text: "Cleanest board pulse we've shipped all quarter. Next, we audit the line-item receipts.",
        },
      ],
    },
  },
};

const fulAudio = (f: string) => `/stories/harbor-goods-fulfillment/audio/${f}.mp3`;

export const harborGoodsFulfillmentStory: StoryWorld = {
  id: "harbor-goods-fulfillment",
  projectId: "p4",
  title: "Harbor Goods Fulfillment Audit",
  roleLabel: "Revenue analyst, Harbor Goods",
  premise:
    "Finance flagged a gap between order counts and bank deposits. Join customers, orders, order items, and products to reconcile every dollar.",
  cast: SHARED_CAST,
  backdrops: BACKDROPS,
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "Reconciling the ledger",
      backdrop: "warehouse-office",
      cast: ["omar", "nina"],
      lines: [
        {
          speaker: "omar",
          mood: "thinking",
          camera: "left",
          audio: fulAudio("intro-0"),
          text: "Orders live in one table, items in another, and costs in a third. Time to stitch them together cleanly.",
        },
        {
          speaker: "nina",
          mood: "determined",
          camera: "right",
          audio: fulAudio("intro-1"),
          text: "Watch out for dropped customers and double-counted orders — those are the classic JOIN bugs.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "May order receipts",
      backdrop: "warehouse-office",
      cast: ["omar", "nina"],
      cue: { table: "orders", columns: ["order_id", "customer_id", "order_date", "status"] },
      postgresTip: "Use CONCAT_WS(' ', first_name, last_name) in PostgreSQL when names might contain NULLs.",
      lines: [
        {
          speaker: "omar",
          mood: "curious",
          camera: "left",
          audio: fulAudio("t1-0"),
          text: "Pull every completed May 2025 line item with customer full name, product, quantity, and line total.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "happy",
          audio: fulAudio("t1-after-0"),
          text: "Fourteen completed May line items reconciled — straight to the receipt.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Revenue by product category",
      backdrop: "warehouse-office",
      cast: ["nina", "raj"],
      cue: { table: "order_items", columns: ["order_id", "product_id", "quantity", "unit_price"] },
      postgresTip: "Always multiply quantity * oi.unit_price from order_items (sale price), not current catalog price.",
      lines: [
        {
          speaker: "raj",
          mood: "curious",
          camera: "right",
          audio: fulAudio("t2-0"),
          text: "Which product categories actually drive completed revenue once we roll up line items?",
        },
      ],
      after: [
        {
          speaker: "nina",
          mood: "happy",
          audio: fulAudio("t2-after-0"),
          text: "Home leads at $814 across 18 units, ahead of Kitchen at $520.",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Customers without completed orders",
      backdrop: "warehouse-office",
      cast: ["tess", "raj"],
      cue: { table: "customers", columns: ["customer_id", "first_name", "last_name"] },
      clarify: {
        prompt: "Why does WHERE o.status = 'completed' break a LEFT JOIN for zero-order customers?",
        speaker: "tess",
        options: [
          {
            label: "WHERE drops NULL rows — move the filter into ON",
            correct: true,
            reply: "Classic interview trap! Putting status = 'completed' in ON keeps Kenji, Lucas, and Olivia with count 0.",
          },
          {
            label: "Switch to INNER JOIN to be faster",
            reply: "INNER JOIN removes zero-order customers entirely.",
          },
        ],
      },
      postgresTip: "Both SQLite and PostgreSQL evaluate LEFT JOIN ON before WHERE — always keep optional-table filters inside ON.",
      lines: [
        {
          speaker: "tess",
          mood: "thinking",
          camera: "left",
          audio: fulAudio("t3-0"),
          text: "Customer success wants to reach everyone with zero completed orders — even if they never ordered or cancelled.",
        },
        {
          speaker: "raj",
          mood: "surprised",
          camera: "right",
          audio: fulAudio("t3-1"),
          text: "Try the starter first — notice how WHERE secretly turns the LEFT JOIN into an INNER JOIN!",
        },
      ],
      after: [
        {
          speaker: "tess",
          mood: "happy",
          audio: fulAudio("t3-after-0"),
          sfx: "GOTCHA!",
          text: "All three found: Kenji Sato, Lucas Martin, and Olivia Grant.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Top three customers by completed value",
      backdrop: "warehouse-office",
      cast: ["raj", "omar"],
      cue: { table: "orders", columns: ["order_id", "customer_id", "status"] },
      clarify: {
        prompt: "Why did COUNT(*) overcount orders after joining order_items?",
        speaker: "omar",
        options: [
          {
            label: "Use COUNT(DISTINCT o.order_id) at item grain",
            correct: true,
            reply: "Each order repeats once per line item, so COUNT(*) counts items instead of orders.",
          },
          {
            label: "COUNT(*) is always equal to order count",
            reply: "Only when one row equals one order — joining order_items breaks that 1:1 assumption.",
          },
        ],
      },
      postgresTip: "Use COUNT(DISTINCT o.order_id) or pre-aggregate order_items in a CTE before joining.",
      lines: [
        {
          speaker: "omar",
          mood: "thinking",
          camera: "right",
          audio: fulAudio("t4-0"),
          text: "Rank our top three buyers by completed revenue — and fix COUNT(*) so it counts distinct orders, not line items.",
        },
      ],
      after: [
        {
          speaker: "raj",
          mood: "happy",
          audio: fulAudio("t4-after-0"),
          text: "Liam Chen leads with 3 orders and $340, followed by Harper Davis and Ava Thompson.",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Gross profit by category",
      backdrop: "warehouse-office",
      cast: ["omar", "nina"],
      cue: { table: "products", columns: ["category", "unit_price", "unit_cost"] },
      postgresTip: "Keep historic oi.unit_price alongside p.unit_cost when computing realized gross profit.",
      lines: [
        {
          speaker: "nina",
          mood: "determined",
          camera: "left",
          audio: fulAudio("t5-0"),
          text: "Revenue is vanity without cost. Subtract unit_cost per unit so finance sees true gross profit by category.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "happy",
          audio: fulAudio("t5-after-0"),
          text: "Home generated $510 gross profit, Kitchen $313, Accessories $201, Stationery $60.",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Books balanced",
      backdrop: "warehouse-office",
      cast: ["omar", "tess"],
      lines: [
        {
          speaker: "omar",
          mood: "happy",
          audio: fulAudio("outro-0"),
          text: "Every dollar from order items to gross profit checks out. Finance is officially smiling.",
        },
      ],
    },
  },
};

const groAudio = (f: string) => `/stories/harbor-goods-growth/audio/${f}.mp3`;

export const harborGoodsGrowthStory: StoryWorld = {
  id: "harbor-goods-growth",
  projectId: "p7",
  title: "Harbor Goods Growth Review",
  roleLabel: "Product & growth analyst, Harbor Goods",
  premise:
    "Leadership is deciding where next quarter's budget goes. Stitch revenue, ad spend, funnels, and cohort retention into one airtight readout.",
  cast: SHARED_CAST,
  backdrops: BACKDROPS,
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "Quarterly growth review",
      backdrop: "warehouse-office",
      cast: ["tess", "raj"],
      lines: [
        {
          speaker: "tess",
          mood: "determined",
          camera: "left",
          audio: groAudio("intro-0"),
          text: "We need the full picture in five clean queries: headline revenue, channel efficiency, profit pools, funnel, and cohorts.",
        },
        {
          speaker: "raj",
          mood: "curious",
          camera: "right",
          audio: groAudio("intro-1"),
          text: "And no dividing by zero on organic spend — use NULLIF so the scorecard never crashes.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Executive revenue summary",
      backdrop: "warehouse-office",
      cast: ["nina", "omar"],
      cue: { table: "orders", columns: ["order_id", "customer_id", "status"] },
      postgresTip: "Pre-aggregating order totals in a CTE prevents item-grain inflation in AVG(order_total).",
      lines: [
        {
          speaker: "nina",
          mood: "curious",
          camera: "left",
          audio: groAudio("t1-0"),
          text: "First slide: one executive row with completed orders, revenue, true AOV, and unique buying customers.",
        },
      ],
      after: [
        {
          speaker: "nina",
          mood: "happy",
          audio: groAudio("t1-after-0"),
          text: "15 orders, $1,728 revenue, $115.20 AOV across 8 unique buyers.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Channel efficiency scorecard",
      backdrop: "warehouse-office",
      cast: ["raj", "omar"],
      cue: { table: "marketing_spend", columns: ["channel", "spend"] },
      postgresTip: "NULLIF(spend, 0) protects ROAS calculations in both SQLite and PostgreSQL.",
      lines: [
        {
          speaker: "raj",
          mood: "thinking",
          camera: "left",
          audio: groAudio("t2-0"),
          text: "Aggregate orders and spend separately, then join on channel to compute CPA and ROAS cleanly.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "surprised",
          audio: groAudio("t2-after-0"),
          text: "Email returns 0.53 ROAS while paid_search sits at 0.08 — huge budget reallocation signal.",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Category profit pool",
      backdrop: "warehouse-office",
      cast: ["omar", "nina"],
      cue: { table: "products", columns: ["category", "unit_price", "unit_cost"] },
      postgresTip: "Calculate margin on aggregated profit / revenue — never average row-level percentages.",
      lines: [
        {
          speaker: "omar",
          mood: "curious",
          camera: "left",
          audio: groAudio("t3-0"),
          text: "Show category revenue, gross profit, and true gross margin percent side by side.",
        },
      ],
      after: [
        {
          speaker: "nina",
          mood: "happy",
          audio: groAudio("t3-after-0"),
          text: "Home drives the biggest profit pool ($510) at a sturdy 62.7% margin.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Funnel conversion by acquisition source",
      backdrop: "warehouse-office",
      cast: ["tess", "raj"],
      cue: { table: "funnel_events", columns: ["visitor_id", "step", "source"] },
      clarify: {
        prompt: "Organic and paid both convert visit → signup at 60%. Where do they diverge?",
        speaker: "tess",
        options: [
          {
            label: "Signup → purchase rate (33.3% vs 16.7%)",
            correct: true,
            reply: "Checking every funnel stage reveals paid traffic drops off AFTER signing up.",
          },
          {
            label: "They perform identically end-to-end",
            reply: "Never stop at the top-of-funnel metric — downstream conversion is half as strong for paid!",
          },
        ],
      },
      postgresTip: "Use COUNT(DISTINCT visitor_id) FILTER (WHERE step = ...) in PostgreSQL when raw events can repeat.",
      lines: [
        {
          speaker: "tess",
          mood: "curious",
          camera: "left",
          audio: groAudio("t4-0"),
          text: "Compare organic and paid visitors across visited, signed_up, and purchased steps.",
        },
      ],
      after: [
        {
          speaker: "raj",
          mood: "surprised",
          audio: groAudio("t4-after-0"),
          text: "Both hit 60% signup, yet organic buys at 20% overall vs paid at just 10%!",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Cohort health: subscribers vs revenue",
      backdrop: "warehouse-office",
      cast: ["tess", "omar"],
      cue: { table: "subscription_activity", columns: ["signup_month", "month_number", "active", "mrr"] },
      postgresTip: "Use FIRST_VALUE() or MAX(CASE WHEN month_number = 0 THEN ...) OVER (PARTITION BY signup_month) cleanly.",
      lines: [
        {
          speaker: "tess",
          mood: "thinking",
          camera: "left",
          audio: groAudio("t5-0"),
          text: "Track both logo retention and revenue retention from month 1 to month 3 for every cohort.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "happy",
          audio: groAudio("t5-after-0"),
          text: "All three cohorts hold 70% in month 2 and drop to 30% by month 3 — revenue tracks closely.",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Review complete",
      backdrop: "warehouse-office",
      cast: ["nina", "tess"],
      lines: [
        {
          speaker: "tess",
          mood: "happy",
          audio: groAudio("outro-0"),
          text: "Five analyst-grade tables ready for leadership. One final capstone will seal the strategy.",
        },
      ],
    },
  },
};

const capAudio = (f: string) => `/stories/harbor-goods-capstone/audio/${f}.mp3`;

export const harborGoodsCapstoneStory: StoryWorld = {
  id: "harbor-goods-capstone",
  projectId: "p9",
  title: "Harbor Goods Growth Strategy Capstone",
  roleLabel: "Lead strategist, Harbor Goods",
  premise:
    "Final board presentation: deliver the full company scorecard, channel profitability, profit pools, funnel, cohorts, and a high-stakes checkout experiment decision.",
  cast: SHARED_CAST,
  backdrops: BACKDROPS,
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "t6", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "The boardroom pitch",
      backdrop: "warehouse-office",
      cast: ["nina", "tess"],
      lines: [
        {
          speaker: "nina",
          mood: "determined",
          camera: "left",
          audio: capAudio("intro-0"),
          text: "This is the capstone. Everything you've learned powers one cohesive strategy memo for Harbor Goods.",
        },
        {
          speaker: "tess",
          mood: "happy",
          camera: "right",
          audio: capAudio("intro-1"),
          text: "Nail the final A/B checkout readout — there's a real launch decision hiding inside the device split.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Company scorecard",
      backdrop: "warehouse-office",
      cast: ["nina", "omar"],
      cue: { table: "orders", columns: ["order_id", "customer_id", "status"] },
      postgresTip: "In PostgreSQL, COUNT(DISTINCT customer_id) FILTER (WHERE ...) keeps repeat-buyer logic inside one scan.",
      lines: [
        {
          speaker: "nina",
          mood: "curious",
          camera: "left",
          audio: capAudio("t1-0"),
          text: "Give the board one row: orders, revenue, gross profit, margin %, AOV, buyers, and repeat buyers.",
        },
      ],
      after: [
        {
          speaker: "omar",
          mood: "happy",
          audio: capAudio("t1-after-0"),
          text: "6 of 8 buyers repeated (75%!). Gross margin holds steady at 62.7%.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Channel profitability after spend",
      backdrop: "warehouse-office",
      cast: ["raj", "omar"],
      cue: { table: "marketing_spend", columns: ["channel", "spend"] },
      postgresTip: "Always subtract ad spend from gross PROFIT, not top-line revenue — common PM interview nuance.",
      lines: [
        {
          speaker: "omar",
          mood: "thinking",
          camera: "right",
          audio: capAudio("t2-0"),
          text: "Show gross profit minus marketing spend per channel so we know which channels actually pay back.",
        },
      ],
      after: [
        {
          speaker: "raj",
          mood: "surprised",
          audio: capAudio("t2-after-0"),
          text: "Only organic nets positive (+$330.50). Paid search loses $4,186 after spend!",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Category profit pool and share",
      backdrop: "warehouse-office",
      cast: ["nina", "tess"],
      cue: { table: "products", columns: ["category", "unit_price", "unit_cost"] },
      postgresTip: "Window functions SUM(revenue) OVER () and RANK() OVER (ORDER BY gross_profit DESC) work identically in Postgres.",
      lines: [
        {
          speaker: "tess",
          mood: "curious",
          camera: "right",
          audio: capAudio("t3-0"),
          text: "Add revenue share percent and profit rank across all four categories.",
        },
      ],
      after: [
        {
          speaker: "nina",
          mood: "happy",
          audio: capAudio("t3-after-0"),
          text: "Home takes 47.1% of revenue and #1 profit rank — Kitchen follows at 30.1%.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Funnel conversion by acquisition source",
      backdrop: "warehouse-office",
      cast: ["raj", "tess"],
      cue: { table: "funnel_events", columns: ["visitor_id", "step", "source"] },
      postgresTip: "Guard every step ratio with NULLIF(previous_step, 0) in production funnel queries.",
      lines: [
        {
          speaker: "raj",
          mood: "thinking",
          camera: "left",
          audio: capAudio("t4-0"),
          text: "Include added_to_cart this time so we isolate whether paid drops at cart or at checkout.",
        },
      ],
      after: [
        {
          speaker: "tess",
          mood: "surprised",
          audio: capAudio("t4-after-0"),
          text: "Cart-to-purchase is 50% on organic but only 25% on paid — checkout friction hits paid traffic hard.",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Cohort retention: subscribers vs revenue",
      backdrop: "warehouse-office",
      cast: ["omar", "tess"],
      cue: { table: "subscription_activity", columns: ["signup_month", "month_number", "active", "mrr"] },
      postgresTip: "Window SUM() / MAX() OVER (PARTITION BY signup_month) cleanly replaces self-joins for cohort sizes.",
      lines: [
        {
          speaker: "omar",
          mood: "curious",
          camera: "left",
          audio: capAudio("t5-0"),
          text: "For months 2 and 3, show cohort size, active vs churned subscribers, and MRR retention.",
        },
      ],
      after: [
        {
          speaker: "tess",
          mood: "happy",
          audio: capAudio("t5-after-0"),
          text: "Every cohort drops from 70% retained at month 2 to 30% at month 3 — huge retention opportunity.",
        },
      ],
    },
    t6: {
      id: "t6",
      title: "Experiment readout by device",
      backdrop: "warehouse-office",
      cast: ["tess", "nina"],
      cue: { table: "experiment_users", columns: ["user_id", "variant", "device", "converted", "revenue"] },
      clarify: {
        prompt: "Should Harbor Goods ship the new checkout treatment to everyone?",
        speaker: "tess",
        options: [
          {
            label: "Ship to mobile only; hold desktop back",
            correct: true,
            reply: "Yes! Mobile jumps +125% CVR (+176% ARPU), while desktop collapses -66.7% CVR.",
          },
          {
            label: "Ship 100% because blended lift is positive",
            reply: "Blended averages hide the desktop regression — classic Simpson's Paradox trap!",
          },
        ],
      },
      postgresTip: "In PostgreSQL, pair device slicing with a chi-square or z-test note in your readout memo — sample sizes matter.",
      lines: [
        {
          speaker: "tess",
          mood: "surprised",
          camera: "left",
          audio: capAudio("t6-0"),
          text: "Blended numbers say ship it — WAIT until you slice control vs treatment by device!",
        },
        {
          speaker: "nina",
          mood: "determined",
          camera: "right",
          audio: capAudio("t6-1"),
          text: "Compute CVR, ARPU, and lift vs control inside each device segment.",
        },
      ],
      after: [
        {
          speaker: "nina",
          mood: "happy",
          audio: capAudio("t6-after-0"),
          sfx: "BOOM!",
          text: "What a catch! Mobile leaps +125% CVR while desktop crashes -66.7%. Ship mobile, fix desktop!",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Board deck approved",
      backdrop: "warehouse-office",
      cast: ["nina", "raj"],
      lines: [
        {
          speaker: "nina",
          mood: "happy",
          audio: capAudio("outro-0"),
          sfx: "APPROVED!",
          text: "Unanimous yes from the board. You just ran an end-to-end growth strategy in pure SQL.",
        },
        {
          speaker: "you",
          mood: "happy",
          audio: capAudio("outro-1"),
          text: "Every metric traced, every trap caught, ready for real analyst interviews.",
        },
      ],
    },
  },
};
