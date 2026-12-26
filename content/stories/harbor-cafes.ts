import type { StoryWorld } from "@/lib/story/types";

/**
 * Pilot story world: Unit 2 — Neighborhood Cafés Field Guide.
 * You play the owner-strategist for the Harbor Café Circle while a local
 * editor turns the café table into a pocket field guide, one question per task.
 */
export const harborCafesStory: StoryWorld = {
  id: "harbor-cafes",
  projectId: "p2",
  title: "Neighborhood Cafés Field Guide",
  roleLabel: "Owner-strategist, Harbor Café Circle",
  premise:
    "You run strategy for a circle of independent café owners. When the Harbor Ledger asks for a pocket field guide, every answer has to come from the cafés table — and from the people who live it.",
  cast: [
    {
      id: "maren",
      name: "Maren Ortiz",
      role: "Editor, Harbor Ledger",
      tone: { strong: "#a84325", soft: "#fdeae2", ink: "#4b1d0e" },
      look: {
        skin: "#d99a6c",
        hair: "#3c2c26",
        hairStyle: "bun",
        top: "#b6503a",
        accent: "#f4dc9c",
        details: ["glasses", "lapels", "earrings"],
      },
    },
    {
      id: "ivy",
      name: "Ivy Laurent",
      role: "Barista & shift lead",
      tone: { strong: "#1a6e56", soft: "#e1f6ef", ink: "#0d3a2d" },
      look: {
        skin: "#7b4a30",
        hair: "#231915",
        hairStyle: "curls",
        top: "#efe3cd",
        accent: "#2f6b4d",
        details: ["apron", "earrings"],
      },
    },
    {
      id: "dev",
      name: "Dev Kapoor",
      role: "Regular & neighborhood scout",
      tone: { strong: "#1f6a8f", soft: "#e4f3fb", ink: "#0d3247" },
      look: {
        skin: "#b97a52",
        hair: "#1a1512",
        hairStyle: "crop",
        top: "#3f7fa3",
        accent: "#7fc3e2",
        details: ["headphones"],
      },
    },
    {
      id: "theo",
      name: "Theo Park",
      role: "Food writer, Harbor Ledger",
      tone: { strong: "#855d0f", soft: "#fbf1d8", ink: "#463108" },
      look: {
        skin: "#e5b78d",
        hair: "#241d1a",
        hairStyle: "sweep",
        top: "#d4a02f",
        accent: "#8a5a10",
        details: ["turtleneck"],
      },
    },
  ],
  backdrops: [
    {
      id: "cafe-street",
      alt: "A corner café with a striped golden awning, flower boxes, and a bicycle on a sunny street.",
    },
    {
      id: "cafe-counter",
      alt: "A warm café counter with an espresso machine, a pastry dome, hanging lights, and shelves of cups.",
    },
    {
      id: "cafe-waterfront",
      alt: "A brick waterfront promenade with café awnings, a railing, sailboats, and calm morning water.",
    },
    {
      id: "cafe-terrace",
      alt: "A late-afternoon café terrace with a long wooden table, climbing vines, and glowing string lights.",
    },
  ],
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "The pocket field guide",
      backdrop: "cafe-street",
      cast: ["maren", "ivy"],
      cue: {
        table: "cafes",
        columns: [
          "name",
          "neighborhood",
          "rating",
          "seats",
          "has_wifi",
          "signature_drink",
        ],
      },
      lines: [
        {
          speaker: "narrator",
          text: "Morning light fills the corner café. Maren Ortiz, editor of the Harbor Ledger, sets a notebook on the counter.",
        },
        {
          speaker: "maren",
          text: "The Ledger is building a pocket field guide to the city's cafés. The owners' circle asked you to lead the numbers.",
          mood: "happy",
        },
        {
          speaker: "you",
          text: "I know these cafés. What do you need to know?",
        },
        {
          speaker: "ivy",
          text: "Everything we argue about at the counter: who has Wi-Fi, who's new, what the prices mean, and where to sit.",
          mood: "happy",
        },
        {
          speaker: "maren",
          text: "Five questions, all from the cafés table — one row per café. Ready for the first one?",
          mood: "curious",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "The remote-work shortlist",
      backdrop: "cafe-counter",
      cast: ["maren", "ivy"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "rating", "has_wifi"],
      },
      expect: {
        rowCount: 7,
      },
      lines: [
        {
          speaker: "maren",
          text: "First question: readers keep asking where they can actually sit down with a laptop. Bluebird Espresso scores 4.8, yet it has no Wi-Fi at all.",
          mood: "curious",
        },
        {
          speaker: "ivy",
          text: "And Corner Cup has Wi-Fi, sure, but at 3.6 stars it wouldn't survive a print review. An OR slips both traps straight into our list.",
          mood: "determined",
        },
        {
          speaker: "maren",
          text: "We need both flags true — Wi-Fi on and rated at least 4.2 — ranked from highest rating down, with names breaking ties.",
          mood: "happy",
        },
        {
          speaker: "you",
          text: "Got it — filter out both false positives, then check the table right below.",
        },
      ],
      after: [
        {
          speaker: "maren",
          text: "Seven spots made the cut — every one with Wi-Fi and a rating of 4.2 or higher. That's the shortlist I'll send to every remote worker in the city.",
          mood: "happy",
        },
        {
          speaker: "ivy",
          text: "And not a single low-rated café with a dusty router. What's next?",
          mood: "happy",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "New in town",
      backdrop: "cafe-waterfront",
      cast: ["dev", "maren"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "opened_year"],
      },
      expect: {
        rowCount: 3,
        includes: ["Cedar & Steam", "Moss & Bean", "Driftwood Coffee"],
      },
      lines: [
        {
          speaker: "narrator",
          text: "Dev Kapoor leans on the waterfront rail with his usual flat white, watching the new storefronts along the promenade.",
        },
        {
          speaker: "dev",
          text: "Everyone assumes new cafés only open in Midtown. Look past Golden Hour from 2015 — Harbor District and Riverside picked up a wave right after.",
          mood: "curious",
        },
        {
          speaker: "maren",
          text: "Let's box in that expansion wave: openings from 2016 through 2021 inclusive, so Cedar & Steam's 2021 launch doesn't fall off the edge.",
          mood: "thinking",
        },
        {
          speaker: "dev",
          text: "Sort newest first, then A to Z — I want to see which storefronts kicked off the run.",
          mood: "happy",
        },
      ],
      after: [
        {
          speaker: "dev",
          text: "Three cafés made it — Cedar & Steam (2021), Moss & Bean (2020), and Driftwood Coffee (2018). The waterfront isn't done growing.",
          mood: "happy",
        },
        {
          speaker: "maren",
          text: "Every one is in those two neighborhoods. The 'new in town' feature writes itself.",
          mood: "happy",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "What does $$ mean?",
      backdrop: "cafe-street",
      cast: ["ivy", "maren"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "price_tier", "rating"],
      },
      expect: {
        rowCount: 4,
      },
      lines: [
        {
          speaker: "narrator",
          text: "Back at the corner café, Ivy is re-lettering the menu board while a customer squints at the price symbols.",
        },
        {
          speaker: "ivy",
          text: "Half the tourists think $$ means fine dining. Our own table stores dollar signs, so the guide needs plain Budget, Mid-range, and Premium labels.",
          mood: "thinking",
        },
        {
          speaker: "maren",
          text: "Focus on Old Town and Midtown at 4.0 or higher — that skips The Daily Grind and Corner Cup while keeping the busy walkable spots.",
          mood: "curious",
        },
        {
          speaker: "ivy",
          text: "Keep the raw price_tier beside your new price_label so the owners can double-check the mapping.",
          mood: "happy",
        },
        {
          speaker: "you",
          text: "I'll map the tiers with CASE and keep both columns visible.",
        },
      ],
      after: [
        {
          speaker: "ivy",
          text: "Four cafés on the list, and every label reads like plain English. No more squinting at dollar signs.",
          mood: "happy",
        },
        {
          speaker: "maren",
          text: "Budget, Mid-range, Premium. That's exactly how the guide should talk.",
          mood: "happy",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "The latte crawl",
      backdrop: "cafe-counter",
      cast: ["theo", "ivy"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "signature_drink", "rating"],
      },
      expect: {
        rowCount: 4,
        includes: ["Nook & Cranny"],
      },
      lines: [
        {
          speaker: "narrator",
          text: "Theo Park, food writer for the Ledger, slides a heavily annotated notebook across the counter.",
        },
        {
          speaker: "theo",
          text: "I'm mapping a warm-drinks crawl. Not just lattes — Nook & Cranny's signature mocha doesn't mention latte anywhere, yet regulars swear by it.",
          mood: "happy",
        },
        {
          speaker: "ivy",
          text: "The Reading Room's Chai latte only scores 4.0, though. Keep the espresso bar floor at 4.3 so only standout drinks join the walk.",
          mood: "determined",
        },
        {
          speaker: "theo",
          text: "Watch how OR and AND bind together in SQL — if you forget parentheses, the rating check leaks right past the lattes.",
          mood: "curious",
        },
        {
          speaker: "ivy",
          text: "Good catch. Check the signature_drink column in the explorer if you want to spot every ending first.",
          mood: "thinking",
        },
      ],
      after: [
        {
          speaker: "theo",
          text: "Four cafés qualify — and Nook & Cranny's mocha makes the cut at exactly 4.3.",
          mood: "happy",
        },
        {
          speaker: "ivy",
          text: "One mocha, three lattes. I'd walk that crawl.",
          mood: "happy",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Five tables worth the walk",
      backdrop: "cafe-terrace",
      cast: ["maren", "dev"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "seats", "price_tier", "rating", "has_wifi"],
      },
      expect: {
        rowCount: 5,
        includes: [
          "Cedar & Steam",
          "Daybreak Roasters",
          "Juniper Brew",
          "Driftwood Coffee",
          "Paper Kite Cafe",
        ],
      },
      lines: [
        {
          speaker: "narrator",
          text: "Late afternoon on the café terrace. Maren spreads the draft pages across a long wooden table.",
        },
        {
          speaker: "maren",
          text: "Final page: weekend study sessions. Moss & Bean and Golden Hour are huge, sure, but $$$ pricing scares off students on a budget.",
          mood: "thinking",
        },
        {
          speaker: "dev",
          text: "And Lantern House has Wi-Fi at 28 seats — right on the threshold. That means six spots qualify when we only have room for five.",
          mood: "determined",
        },
        {
          speaker: "maren",
          text: "That's why sort order decides the page. Sort by seats first, not rating, so the roomiest café headlines the spread.",
          mood: "happy",
        },
        {
          speaker: "dev",
          text: "One swapped sort key changes who makes the cut. Let's pull the top five.",
          mood: "happy",
        },
      ],
      after: [
        {
          speaker: "dev",
          text: "Six cafés fit the brief. The largest five are Cedar & Steam, Daybreak Roasters, Juniper Brew, Driftwood Coffee, and Paper Kite Cafe.",
          mood: "happy",
        },
        {
          speaker: "maren",
          text: "That's the final list. Every question answered — the guide is ready for print.",
          mood: "happy",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "The guide goes to print",
      backdrop: "cafe-terrace",
      cast: ["maren", "ivy"],
      lines: [
        {
          speaker: "narrator",
          text: "A week later, the first box of field guides lands on the café counter, crisp and fresh from the printer.",
        },
        {
          speaker: "maren",
          text: "The Harbor Ledger's pocket guide. Every shortlist inside it came straight from your queries.",
          mood: "happy",
        },
        {
          speaker: "ivy",
          text: "The latte crawl map is already on the wall. Three people have asked for the 'weekend work-session five' by name.",
          mood: "happy",
        },
        {
          speaker: "you",
          text: "All five questions, one cafés table, and a guide people will actually use.",
        },
        {
          speaker: "maren",
          text: "Enjoy it while it lasts. The next edition will need a new list — same table, new questions.",
          mood: "curious",
        },
      ],
    },
  },
};
