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
      avatar: "/stories/harbor-cafes/portrait-maren.jpg",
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
      avatar: "/stories/harbor-cafes/portrait-ivy.jpg",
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
      avatar: "/stories/harbor-cafes/portrait-dev.jpg",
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
      avatar: "/stories/harbor-cafes/portrait-theo.jpg",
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
      sceneImage: "/stories/harbor-cafes/scene-intro.jpg",
      sceneAlt:
        "Morning light inside a corner café where barista Ivy Laurent in a forest-green apron talks across the wooden counter with editor Maren Ortiz holding an open notebook.",
      dataBoard: "intro",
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
          camera: "wide",
          sfx: "CLINK!",
          audio: "/stories/harbor-cafes/audio/intro-0.mp3",
        },
        {
          speaker: "maren",
          text: "The Ledger is building a pocket field guide to the city's cafés. The owners' circle asked you to lead the numbers.",
          mood: "happy",
          camera: "closeup",
          image: "/stories/harbor-cafes/panel-intro-maren.jpg",
          audio: "/stories/harbor-cafes/audio/intro-1.mp3",
        },
        {
          speaker: "you",
          text: "I know these cafés. What do you need to know?",
          camera: "wide",
          audio: "/stories/harbor-cafes/audio/intro-2.mp3",
        },
        {
          speaker: "ivy",
          text: "Everything we argue about at the counter: who has Wi-Fi, who's new, what the prices mean, and where to sit.",
          mood: "happy",
          camera: "closeup",
          image: "/stories/harbor-cafes/panel-intro-ivy.jpg",
          audio: "/stories/harbor-cafes/audio/intro-3.mp3",
        },
        {
          speaker: "maren",
          text: "Five questions, all from the cafés table — one row per café. Ready for the first one?",
          mood: "curious",
          camera: "closeup",
          image: "/stories/harbor-cafes/panel-intro-maren.jpg",
          audio: "/stories/harbor-cafes/audio/intro-4.mp3",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "The remote-work shortlist",
      backdrop: "cafe-counter",
      sceneImage: "/stories/harbor-cafes/scene-t1.jpg",
      sceneAlt:
        "Inside the café, Maren Ortiz studies her notebook while Ivy Laurent gestures toward two window tables: one with a customer working on a laptop, another with only an espresso cup.",
      dataBoard: "t1",
      cast: ["maren", "ivy"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "rating", "has_wifi"],
      },
      expect: {
        rowCount: 7,
      },
      clarify: {
        prompt: "Before writing SQL, which edge case should you verify with Maren?",
        speaker: "maren",
        options: [
          {
            label: "Include high-rated cafés without Wi-Fi (like Bluebird at 4.8)?",
            correct: true,
            reply:
              "Definitely NOT — remote workers will flame the guide if they show up with a laptop and no Wi-Fi. Both conditions must pass (AND, not OR).",
          },
          {
            label: "Keep every café in alphabetical order only?",
            reply:
              "Almost — we want the highest-rated cafés at the top first, and only use café name A–Z to break ties.",
          },
        ],
      },
      postgresTip: "In PostgreSQL, Wi-Fi flags are usually boolean (has_wifi = TRUE) instead of SQLite's 1 / 0.",
      lines: [
        {
          speaker: "maren",
          text: "Readers keep begging for one list of cafés where they can actually work. Trouble is, Bluebird Espresso is 4.8 stars — with no Wi-Fi at all.",
          mood: "curious",
          camera: "left",
          sfx: "TAP!",
          audio: "/stories/harbor-cafes/audio/t1-0.mp3",
        },
        {
          speaker: "ivy",
          text: "And Corner Cup has Wi-Fi, sure, but at 3.6 stars locals only stop there when everywhere else is full. We can't recommend either one.",
          mood: "determined",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t1-1.mp3",
        },
        {
          speaker: "maren",
          text: "So both have to be true together: working Wi-Fi and at least 4.2 stars. Put the top-rated spots first so editors see the winners right away.",
          mood: "happy",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t1-2.mp3",
        },
        {
          speaker: "you",
          text: "Easy — right now the starter query lets in cafés with either trait. I'll tighten it so both must hold.",
          camera: "wide",
          audio: "/stories/harbor-cafes/audio/t1-3.mp3",
        },
      ],
      after: [
        {
          speaker: "maren",
          text: "Seven spots made the cut — every one with Wi-Fi and a rating of 4.2 or higher. That's the shortlist I'll send to every remote worker in the city.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t1-after-0.mp3",
        },
        {
          speaker: "ivy",
          text: "No Bluebird surprise, no Corner Cup gamble. That's a list I'd stand behind.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t1-after-1.mp3",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "New in town",
      backdrop: "cafe-waterfront",
      sceneImage: "/stories/harbor-cafes/scene-t2.jpg",
      sceneAlt:
        "On a sunny brick waterfront promenade beside sailboats, Dev Kapoor gestures toward the row of cafés while Maren Ortiz jots notes in her sketchbook.",
      dataBoard: "t2",
      cast: ["dev", "maren"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "opened_year"],
      },
      expect: {
        rowCount: 3,
        includes: ["Cedar & Steam", "Moss & Bean", "Driftwood Coffee"],
      },
      clarify: {
        prompt: "What boundary detail matters most to Dev's waterfront brief?",
        speaker: "dev",
        options: [
          {
            label: "Are 2016 and 2021 BOTH included in the window?",
            correct: true,
            reply:
              "Yes! BETWEEN 2016 AND 2021 is inclusive on both ends — that's what keeps Cedar & Steam (2021) on the list.",
          },
          {
            label: "Should we include Midtown openings from 2018?",
            reply:
              "Nope — the feature is strictly Harbor District and Riverside to prove the waterfront boom.",
          },
        ],
      },
      postgresTip: "BETWEEN is inclusive in both SQLite and PostgreSQL — careful with TIMESTAMP columns where midnight cuts off the end day.",
      lines: [
        {
          speaker: "narrator",
          text: "Dev Kapoor leans on the waterfront rail with his usual flat white, watching the morning crowd gather outside the brick storefronts.",
          camera: "wide",
          sfx: "WHOOSH…",
          audio: "/stories/harbor-cafes/audio/t2-0.mp3",
        },
        {
          speaker: "dev",
          text: "Everyone says new cafés only open in Midtown. Look past Golden Hour from 2015 — Harbor District and Riverside woke right up after that.",
          mood: "curious",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t2-1.mp3",
        },
        {
          speaker: "maren",
          text: "Let's check that wave: openings from 2016 through 2021 inclusive. Don't clip off Cedar & Steam — they unlocked their doors in 2021.",
          mood: "thinking",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t2-2.mp3",
        },
        {
          speaker: "dev",
          text: "Show the newest launches first, then A to Z, so readers feel the momentum.",
          mood: "happy",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t2-3.mp3",
        },
      ],
      after: [
        {
          speaker: "dev",
          text: "Three cafés made it — Cedar & Steam (2021), Moss & Bean (2020), and Driftwood Coffee (2018). The waterfront isn't done growing.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t2-after-0.mp3",
        },
        {
          speaker: "maren",
          text: "Every one sits right along these two neighborhoods. That feature practically writes itself.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t2-after-1.mp3",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "What does $$ mean?",
      backdrop: "cafe-street",
      sceneImage: "/stories/harbor-cafes/scene-t3.jpg",
      sceneAlt:
        "Outside the green-trimmed corner café under a striped awning, Ivy Laurent holds chalk beside a blank menu board while talking with Maren Ortiz.",
      dataBoard: "t3",
      cast: ["ivy", "maren"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "price_tier", "rating"],
      },
      expect: {
        rowCount: 4,
      },
      clarify: {
        prompt: "What should you confirm before replacing the dollar signs?",
        speaker: "ivy",
        options: [
          {
            label: "Keep the raw price_tier column next to price_label?",
            correct: true,
            reply:
              "Smart catch — keeping price_tier beside your new CASE label lets owners audit that $ = Budget, $$ = Mid-range, $$$ = Premium.",
          },
          {
            label: "Show every café across all four neighborhoods?",
            reply:
              "Not for this draft — we're piloting just Old Town and Midtown at 4.0 stars or higher.",
          },
        ],
      },
      postgresTip: "Simple CASE (CASE col WHEN ... END) works identically in SQLite and PostgreSQL.",
      lines: [
        {
          speaker: "narrator",
          text: "Back at the corner café, Ivy is re-lettering the menu board while a traveler squints at the tiny dollar signs on the printout.",
          camera: "wide",
          sfx: "SCRATCH…",
          audio: "/stories/harbor-cafes/audio/t3-0.mp3",
        },
        {
          speaker: "ivy",
          text: "Half our visitors guess wrong on those dollar signs. In print, people just want plain words: Budget, Mid-range, or Premium.",
          mood: "thinking",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t3-1.mp3",
        },
        {
          speaker: "maren",
          text: "Let's translate Old Town and Midtown first — only places rated 4.0 or higher, so we spotlight the neighborhood favorites.",
          mood: "curious",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t3-2.mp3",
        },
        {
          speaker: "ivy",
          text: "Keep the original symbol right next to the new label so the shop owners can double-check we got every menu right.",
          mood: "happy",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t3-3.mp3",
        },
        {
          speaker: "you",
          text: "I'll add a readable price_label beside price_tier and sort the highest-rated spots to the top.",
          camera: "wide",
          audio: "/stories/harbor-cafes/audio/t3-4.mp3",
        },
      ],
      after: [
        {
          speaker: "ivy",
          text: "Four cafés on the list, and every label reads like plain English. No more squinting at dollar signs.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t3-after-0.mp3",
        },
        {
          speaker: "maren",
          text: "Budget, Mid-range, Premium. Now a first-time visitor knows what to expect before walking in.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t3-after-1.mp3",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "The latte crawl",
      backdrop: "cafe-counter",
      sceneImage: "/stories/harbor-cafes/scene-t4.jpg",
      sceneAlt:
        "At a warm espresso bar, food writer Theo Park slides a leather notebook beside three steaming lattes and one dark cocoa-dusted mocha while Ivy Laurent listens with a milk pitcher.",
      dataBoard: "t4",
      cast: ["theo", "ivy"],
      cue: {
        table: "cafes",
        columns: ["name", "neighborhood", "signature_drink", "rating"],
      },
      expect: {
        rowCount: 4,
        includes: ["Nook & Cranny"],
      },
      clarify: {
        prompt: "Which hidden detail could break Theo's warm-drinks crawl?",
        speaker: "theo",
        options: [
          {
            label: "Does a 4.0 chai latte still qualify if it's a latte?",
            correct: true,
            reply:
              "Good eye — no! Every stop must hit 4.3+, latte or mocha. Wrap (latte OR mocha) in parentheses before AND rating >= 4.3.",
          },
          {
            label: "Should we match only drinks ending in 'latte'?",
            reply:
              "You'd miss Nook & Cranny's mocha (4.3), which regulars literally refuse to leave off the map.",
          },
        ],
      },
      postgresTip: "In PostgreSQL, LIKE is case-sensitive — interviewers expect ILIKE for case-insensitive text matching.",
      lines: [
        {
          speaker: "narrator",
          text: "Theo Park, food writer for the Ledger, slides a coffee-ringed notebook across the counter with four neighborhoods starred.",
          camera: "wide",
          sfx: "HISS…",
          audio: "/stories/harbor-cafes/audio/t4-0.mp3",
        },
        {
          speaker: "theo",
          text: "I'm plotting a cozy warm-drinks crawl. Obviously lattes belong — and Nook & Cranny's mocha is legendary even without 'latte' on the board.",
          mood: "happy",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t4-1.mp3",
        },
        {
          speaker: "ivy",
          text: "Just keep the bar high at 4.3 stars or better. The Reading Room pours a chai latte, sure, but at 4.0 it's more study hall than destination cup.",
          mood: "determined",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t4-2.mp3",
        },
        {
          speaker: "theo",
          text: "So a drink qualifies if it ends in 'latte' OR has 'mocha' in it — and either way, the café still has to hit 4.3.",
          mood: "curious",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t4-3.mp3",
        },
        {
          speaker: "ivy",
          text: "Tap signature_drink above if you want to peek at every drink name before filtering.",
          mood: "thinking",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t4-4.mp3",
        },
      ],
      after: [
        {
          speaker: "theo",
          text: "Four cafés qualify — and Nook & Cranny's mocha makes the cut at exactly 4.3.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t4-after-0.mp3",
        },
        {
          speaker: "ivy",
          text: "One mocha, three lattes. I'd walk that whole route on a Sunday morning.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t4-after-1.mp3",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Five tables worth the walk",
      backdrop: "cafe-terrace",
      sceneImage: "/stories/harbor-cafes/scene-t5.jpg",
      sceneAlt:
        "Under glowing string lights on a golden-hour harbor café terrace, Maren Ortiz and Dev Kapoor compare magazine layout spreads and photo prints across a long wooden table.",
      dataBoard: "t5",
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
      clarify: {
        prompt: "Six cafés fit the rules for five page slots — what do you ask?",
        speaker: "maren",
        options: [
          {
            label: "Break the cutline by largest seats first, or highest rating?",
            correct: true,
            reply:
              "Seats first! Nobody wants to trek across town to fight for the last stool. Rating breaks ties.",
          },
          {
            label: "Let $$$ cafés like Moss & Bean into the student list?",
            reply:
              "No — keep price_tier to $ and $$ so students can actually stay for a full afternoon.",
          },
        ],
      },
      postgresTip: "LIMIT 5 works in both SQLite and PostgreSQL; strict ANSI SQL uses FETCH FIRST 5 ROWS ONLY.",
      lines: [
        {
          speaker: "narrator",
          text: "Late afternoon on the café terrace. Maren spreads the final layout proofs across the long wooden table.",
          camera: "wide",
          sfx: "RUSTLE!",
          audio: "/stories/harbor-cafes/audio/t5-0.mp3",
        },
        {
          speaker: "maren",
          text: "One spread left: weekend study sessions. Moss & Bean and Golden Hour have huge rooms, sure, but $$$ prices push students right back home.",
          mood: "thinking",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t5-1.mp3",
        },
        {
          speaker: "dev",
          text: "And Lantern House hits Wi-Fi and 28 seats right on the dot. That leaves six good options for only five photo slots on the page.",
          mood: "determined",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t5-2.mp3",
        },
        {
          speaker: "maren",
          text: "Rank by seat count first, not rating — nobody wants to haul a laptop across town only to fight for the last stool.",
          mood: "happy",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/t5-3.mp3",
        },
        {
          speaker: "dev",
          text: "Fair call. Leading with the biggest rooms gives us a completely different top five.",
          mood: "happy",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/t5-4.mp3",
        },
      ],
      after: [
        {
          speaker: "dev",
          text: "Six cafés fit the brief. The largest five are Cedar & Steam, Daybreak Roasters, Juniper Brew, Driftwood Coffee, and Paper Kite Cafe.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t5-after-0.mp3",
        },
        {
          speaker: "maren",
          text: "That's the final spread. Every question answered — the guide is ready for print.",
          mood: "happy",
          audio: "/stories/harbor-cafes/audio/t5-after-1.mp3",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "The guide goes to print",
      backdrop: "cafe-terrace",
      sceneImage: "/stories/harbor-cafes/scene-outro.jpg",
      sceneAlt:
        "Inside the sunlit corner café, Maren Ortiz, Ivy Laurent, Dev Kapoor, and Theo Park celebrate over a box of freshly printed pocket field guides.",
      dataBoard: "outro",
      cast: ["maren", "ivy"],
      lines: [
        {
          speaker: "narrator",
          text: "A week later, the first box of field guides lands on the café counter, crisp and fresh from the printer.",
          camera: "wide",
          sfx: "THUMP!",
          audio: "/stories/harbor-cafes/audio/outro-0.mp3",
        },
        {
          speaker: "maren",
          text: "The Harbor Ledger's pocket guide. Every shortlist inside it came straight from your queries.",
          mood: "happy",
          camera: "left",
          audio: "/stories/harbor-cafes/audio/outro-1.mp3",
        },
        {
          speaker: "ivy",
          text: "The latte crawl map is already on the wall. Three people have asked for the 'weekend work-session five' by name.",
          mood: "happy",
          camera: "closeup",
          image: "/stories/harbor-cafes/panel-intro-ivy.jpg",
          audio: "/stories/harbor-cafes/audio/outro-2.mp3",
        },
        {
          speaker: "you",
          text: "All five questions, one cafés table, and a guide people will actually use.",
          camera: "wide",
          audio: "/stories/harbor-cafes/audio/outro-3.mp3",
        },
        {
          speaker: "maren",
          text: "Enjoy it while it lasts. The next edition will need a new list — same table, new questions.",
          mood: "curious",
          camera: "right",
          audio: "/stories/harbor-cafes/audio/outro-4.mp3",
        },
      ],
    },
  },
};
