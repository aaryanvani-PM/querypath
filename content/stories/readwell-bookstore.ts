import type { StoryWorld } from "@/lib/story/types";

const A = (file: string) => `/stories/readwell-bookstore/audio/${file}.mp3`;

export const readwellBookstoreStory: StoryWorld = {
  id: "readwell-bookstore",
  projectId: "p1",
  title: "Readwell Bookstore Database",
  roleLabel: "Catalog & data lead, Readwell Books",
  premise:
    "An independent bookstore is moving its dusty binder of loyal readers and new arrivals into SQLite. Every table you build keeps the shelves accurate.",
  cast: [
    {
      id: "clara",
      name: "Clara Osei",
      role: "Bookshop owner",
      avatar: "/stories/readwell-bookstore/portrait-clara.jpg",
      tone: { strong: "#8f3d28", soft: "#fbe9e4", ink: "#4a1c11" },
      look: {
        skin: "#6e422c",
        hair: "#1f1613",
        hairStyle: "bun",
        top: "#a04d35",
        accent: "#f3d5a5",
        details: ["glasses", "earrings"],
      },
    },
    {
      id: "mateo",
      name: "Mateo Silva",
      role: "Inventory clerk",
      avatar: "/stories/readwell-bookstore/portrait-mateo.jpg",
      tone: { strong: "#235c47", soft: "#e2f3ec", ink: "#103025" },
      look: {
        skin: "#cf936b",
        hair: "#2b2019",
        hairStyle: "crop",
        top: "#2e6d56",
        accent: "#d6c096",
        details: ["apron"],
      },
    },
    {
      id: "hanna",
      name: "Hanna Cho",
      role: "Regular & book-club host",
      avatar: "/stories/readwell-bookstore/portrait-hanna.jpg",
      tone: { strong: "#36527a", soft: "#e6edf7", ink: "#192a42" },
      look: {
        skin: "#ecc39d",
        hair: "#1e1a18",
        hairStyle: "sweep",
        top: "#3f608d",
        accent: "#f2d68b",
        details: ["turtleneck"],
      },
    },
  ],
  backdrops: [
    {
      id: "bookstore",
      alt: "Warm independent bookstore interior with oak bookshelves, brass reading lamps, and a tidy checkout counter.",
    },
  ],
  order: ["intro", "t1", "t2", "t3", "t4", "t5", "outro"],
  beats: {
    intro: {
      id: "intro",
      title: "Opening the ledger",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-intro.jpg",
      sceneAlt: "Inside sunlit Readwell Books, Clara Osei points at a worn binder on the oak counter while Mateo Silva arrives holding a box of new books.",
      cast: ["clara", "mateo"],
      lines: [
        {
          speaker: "clara",
          mood: "curious",
          camera: "left",
          audio: A("intro-0"),
          text: "Morning! Our paper member binder finally split at the spine. Time to put Readwell into real tables.",
        },
        {
          speaker: "mateo",
          mood: "happy",
          camera: "right",
          audio: A("intro-1"),
          text: "And the publishers just nudged Technology prices up ten percent, so let's build carefully before we edit anything.",
        },
        {
          speaker: "you",
          mood: "determined",
          camera: "wide",
          audio: A("intro-2"),
          text: "Deal. First we design members cleanly, register our founding readers, update arrivals, and archive January.",
        },
      ],
    },
    t1: {
      id: "t1",
      title: "Create the members table",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-t1.jpg",
      sceneAlt: "Clara Osei and Mateo Silva sketch the members table blueprint beside a laptop on the sunlit bookstore counter.",
      cast: ["clara", "mateo"],
      clarify: {
        prompt: "What happens if two readers try to register with the same email?",
        speaker: "clara",
        options: [
          {
            label: "Block duplicates with UNIQUE on email",
            correct: true,
            reply: "Yes — one email per reader keeps newsletters and receipts clean.",
          },
          {
            label: "Allow duplicates and clean them up later",
            reply: "That invites double-billed orders. Put UNIQUE right on the schema.",
          },
        ],
      },
      postgresTip: "In PostgreSQL, use INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY (or SERIAL) instead of bare INTEGER PRIMARY KEY.",
      lines: [
        {
          speaker: "clara",
          mood: "thinking",
          camera: "left",
          audio: A("t1-0"),
          text: "Every member needs a unique ID, required name, unique email, join date, optional city, and active flag defaulting to 1.",
        },
        {
          speaker: "mateo",
          mood: "curious",
          camera: "right",
          audio: A("t1-1"),
          text: "Remember: some customers skip sharing their city at checkout, so leave city nullable.",
        },
      ],
      after: [
        {
          speaker: "clara",
          mood: "happy",
          audio: A("t1-after-0"),
          sfx: "STAMP!",
          text: "Solid schema! Constraints guard our data automatically from day one.",
        },
      ],
    },
    t2: {
      id: "t2",
      title: "Register the first three members",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-t2.jpg",
      sceneAlt: "Mateo Silva records three founding member cards on a clipboard while Hanna Cho smiles beside a teapot and three mugs.",
      cast: ["mateo", "hanna"],
      cue: { table: "members", columns: ["member_id", "name", "email", "joined_on", "city", "active"] },
      clarify: {
        prompt: "Should Tessa's missing city be '' (empty text) or NULL?",
        speaker: "mateo",
        options: [
          {
            label: "NULL — genuinely unknown",
            correct: true,
            reply: "Right. NULL tells future queries the city wasn't provided instead of pretending it's a blank string.",
          },
          {
            label: "Empty string ''",
            reply: "Empty strings sneak past IS NULL checks and skew city counts.",
          },
        ],
      },
      postgresTip: "PostgreSQL supports explicit multi-row VALUES (...), (...), (...) and RETURNING * to echo inserted rows.",
      lines: [
        {
          speaker: "hanna",
          mood: "happy",
          camera: "right",
          audio: A("t2-0"),
          text: "Nora, Samir, and Tessa are first in line for our founding book club list!",
        },
        {
          speaker: "mateo",
          mood: "thinking",
          camera: "left",
          audio: A("t2-1"),
          text: "Insert all three with their exact IDs, leave Tessa's city NULL, and mark her active flag 0.",
        },
      ],
      after: [
        {
          speaker: "hanna",
          mood: "happy",
          audio: A("t2-after-0"),
          text: "All three founding members are safely in the database!",
        },
      ],
    },
    t3: {
      id: "t3",
      title: "Add a new arrival and its first order",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-t3.jpg",
      sceneAlt: "Clara Osei holds up a brand-new teal hardcover book while Mateo Silva hands over a receipt spike by an open shipping box.",
      cast: ["clara", "mateo"],
      cue: { table: "books", columns: ["book_id", "title", "author_id", "genre", "price", "published_year"] },
      clarify: {
        prompt: "Why insert the book before inserting its first order?",
        speaker: "mateo",
        options: [
          {
            label: "Foreign key order: orders.book_id references books.book_id",
            correct: true,
            reply: "Exactly — parent row first, child order row second, so referential integrity holds.",
          },
          {
            label: "It doesn't matter which order you run them",
            reply: "With foreign keys enabled, an order pointing to a missing book_id fails immediately.",
          },
        ],
      },
      postgresTip: "Wrap multi-table inserts in BEGIN; ... COMMIT; in PostgreSQL so partial writes never leave orphan rows.",
      lines: [
        {
          speaker: "clara",
          mood: "surprised",
          camera: "left",
          audio: A("t3-0"),
          text: "Fresh box at the door! Elias Novak's The Art of Clear Thinking just arrived — and someone already bought two copies.",
        },
        {
          speaker: "mateo",
          mood: "determined",
          camera: "right",
          audio: A("t3-1"),
          text: "Add the book to books first, then log its order in orders using that new book_id.",
        },
      ],
      after: [
        {
          speaker: "mateo",
          mood: "happy",
          audio: A("t3-after-0"),
          sfx: "CHIME!",
          text: "Shelved and sold — foreign keys intact.",
        },
      ],
    },
    t4: {
      id: "t4",
      title: "Raise Technology prices by 10%",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-t4.jpg",
      sceneAlt: "Clara Osei points carefully at the Technology shelf tags holding blank cream price cards while Hanna Cho listens with a fiction novel.",
      cast: ["clara", "hanna"],
      cue: { table: "books", columns: ["title", "genre", "price"] },
      clarify: {
        prompt: "What happens if you forget WHERE genre = 'Technology' on an UPDATE?",
        speaker: "clara",
        options: [
          {
            label: "Every single book in the store gets repriced",
            correct: true,
            reply: "Yes — Fiction, Mystery, and Essays would all jump 10%. Always preview your WHERE with a SELECT first.",
          },
          {
            label: "SQLite asks for confirmation automatically",
            reply: "Databases never ask 'are you sure?' — WHERE is your only guardrail.",
          },
        ],
      },
      postgresTip: "Use ROUND((price * 1.10)::numeric, 2) in PostgreSQL because ROUND(double precision, int) isn't defined.",
      lines: [
        {
          speaker: "clara",
          mood: "thinking",
          camera: "left",
          audio: A("t4-0"),
          text: "Only Technology titles go up ten percent today, rounded to two decimals. Touch Fiction and readers will riot!",
        },
        {
          speaker: "hanna",
          mood: "curious",
          camera: "right",
          audio: A("t4-1"),
          text: "Check that starter query — it's missing the WHERE clause completely.",
        },
      ],
      after: [
        {
          speaker: "clara",
          mood: "happy",
          audio: A("t4-after-0"),
          text: "Only the three Technology books moved. Every other shelf kept its exact price.",
        },
      ],
    },
    t5: {
      id: "t5",
      title: "Archive old orders",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-t5.jpg",
      sceneAlt: "Mateo Silva places tied January receipts into an archive box while Clara Osei checks the wooden desk calendar.",
      cast: ["mateo", "clara"],
      cue: { table: "orders", columns: ["order_id", "order_date", "quantity"] },
      clarify: {
        prompt: "Should January 21 stay or be archived when the rule says 'before 2025-02-01'?",
        speaker: "mateo",
        options: [
          {
            label: "Archived — use strict < '2025-02-01'",
            correct: true,
            reply: "Correct. The starter stops at Jan 15 and accidentally leaves Jan 21 behind.",
          },
          {
            label: "Kept — stop at <= '2025-01-15'",
            reply: "That misses Jan 21. Always translate 'before Feb 1' as < '2025-02-01'.",
          },
        ],
      },
      postgresTip: "In PostgreSQL, pair DELETE with RETURNING * or test the exact filter inside a transaction before COMMIT.",
      lines: [
        {
          speaker: "mateo",
          mood: "thinking",
          camera: "left",
          audio: A("t5-0"),
          text: "Our accountant wants every order placed before February 1, 2025 cleared from the active table.",
        },
        {
          speaker: "clara",
          mood: "determined",
          camera: "right",
          audio: A("t5-1"),
          text: "Watch the cutoff date — don't stop at January 15 or you'll leave late-January behind.",
        },
      ],
      after: [
        {
          speaker: "mateo",
          mood: "happy",
          audio: A("t5-after-0"),
          text: "Clean ledger — February and March orders are all intact.",
        },
      ],
    },
    outro: {
      id: "outro",
      title: "Closing up with a clean catalog",
      backdrop: "bookstore",
      sceneImage: "/stories/readwell-bookstore/scene-outro.jpg",
      sceneAlt: "At golden hour inside Readwell Books, Clara Osei relaxes behind the counter while Hanna Cho raises a teacup in celebration.",
      cast: ["clara", "hanna"],
      lines: [
        {
          speaker: "clara",
          mood: "happy",
          camera: "left",
          audio: A("outro-0"),
          sfx: "CLOSED!",
          text: "First full day off the binder and not a single orphan order or bad price tag.",
        },
        {
          speaker: "you",
          mood: "happy",
          camera: "wide",
          audio: A("outro-1"),
          text: "That's DDL, INSERT, UPDATE, and DELETE down. Next stop: querying real insights.",
        },
      ],
    },
  },
};
