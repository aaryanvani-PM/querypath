import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Quiz, Unit } from "@/lib/content/types";
import { BOOKSTORE_SETUP, CAFE_SETUP } from "../datasets";

export const unit2: Unit = {
  id: "unit-2",
  number: 2,
  slug: "writing-basic-queries",
  title: "Writing Basic Queries",
  tagline: "Shape, filter, sort, and label data to answer real questions.",
  description:
    "Move from reading tables to asking sharp questions. Select exactly the columns you need, filter with precision, handle NULLs, sort results, and build conditional labels with CASE.",
  icon: "search",
  accent: "coral",
  lessonIds: ["u2-l1", "u2-l2", "u2-l3", "u2-l4"],
  projectId: "p2",
  quizId: "q2",
};

const lesson21: Lesson = {
  id: "u2-l1",
  unitId: "unit-2",
  slug: "select-distinct-aliases",
  number: "2.1",
  title: "SELECT, DISTINCT & Aliases",
  summary: "Choose columns, remove duplicates, and give results readable names.",
  minutes: 16,
  objectives: [
    "Select specific columns from a table",
    "Rename output columns with AS",
    "Remove duplicate rows with DISTINCT",
  ],
  steps: [
    readStep(
      "r1",
      "Project the columns you need",
      `
A <code>SELECT</code> statement has two essential parts: the **select list** (what to return) and <code>FROM</code> (where it comes from).

<code>SELECT *</code> returns every column. That is handy while exploring, but production queries list their columns explicitly. Explicit lists are easier to read, faster to scan, and less likely to break when a table gains a column.

You can also rename a column in the result using <code>AS</code>. This is an **alias**. Aliases are temporary: they change the output header, not the table itself.

You can select expressions too, not just columns. For instance, <code>ROUND(rating * 20, 0)</code> could turn a 5-point rating into a percentage.
`,
      {
        example: {
          title: "Aliases make results presentation-ready",
          sql: "SELECT\n  name AS cafe,\n  neighborhood,\n  ROUND(rating * 20, 0) AS score_out_of_100\nFROM cafes;",
          caption:
            "The table still stores rating on a 5-point scale; the query presents it differently.",
        },
      },
    ),
    readStep(
      "r2",
      "Remove duplicates with DISTINCT",
      `
Sometimes the same value appears on many rows. If you ask for the neighborhoods covered by a café guide, returning "Harbor District" four times is not useful.

<code>SELECT DISTINCT column</code> removes duplicate **result rows**. If you select two columns, DISTINCT compares the whole pair—so <code>SELECT DISTINCT neighborhood, price_tier</code> returns each neighborhood/price-tier combination once.

<code>DISTINCT</code> applies to the entire select list, not just the column written right after it.
`,
      {
        callout: {
          tone: "note",
          title: "DISTINCT is not a function",
          body: "Write SELECT DISTINCT neighborhood, not SELECT DISTINCT(neighborhood), price_tier. Parentheses after DISTINCT only wrap the first expression and do not limit the distinct check to that column.",
        },
        example: {
          title: "One row per neighborhood",
          sql: "SELECT DISTINCT neighborhood\nFROM cafes;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Build a café snapshot",
      `
The <code>cafes</code> table has 14 cafés. Return every café with **exactly three columns**:

- <code>name</code> renamed to <code>cafe</code>
- <code>neighborhood</code>
- <code>rating</code>

Row order does not matter for this exercise, but the column names do.
`,
      {
        setup: CAFE_SETUP,
        starter: "SELECT name, neighborhood\nFROM cafes;",
        solution: "SELECT name AS cafe, neighborhood, rating\nFROM cafes;",
        compareColumns: true,
        hints: [
          "The starter is missing the rating column and does not rename name.",
          "Use name AS cafe. Separate each column in the select list with a comma.",
        ],
        explanation:
          "The alias renames the output column to cafe while neighborhood and rating pass through unchanged. All 14 rows are returned.",
      },
    ),
    sqlStep(
      "s2",
      "List unique neighborhoods",
      `
The field guide needs a deduplicated list of neighborhoods. Return **one column** named <code>neighborhood</code> containing each neighborhood exactly once, sorted alphabetically from A to Z.
`,
      {
        setup: CAFE_SETUP,
        starter: "SELECT neighborhood\nFROM cafes\nORDER BY neighborhood;",
        solution:
          "SELECT DISTINCT neighborhood\nFROM cafes\nORDER BY neighborhood;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter returns one row per café, so neighborhoods repeat.",
          "Add DISTINCT right after SELECT and keep ORDER BY neighborhood.",
        ],
        explanation:
          "There are four neighborhoods: Harbor District, Midtown, Old Town, and Riverside. DISTINCT collapses the repeated values before sorting.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "What does <code>SELECT DISTINCT neighborhood, price_tier FROM cafes;</code> return?",
      [
        "Each neighborhood once, with an arbitrary price tier",
        "Each unique neighborhood + price-tier pair once",
        "Only the distinct neighborhoods that have more than one price tier",
        "An error, because DISTINCT cannot be combined with two columns",
      ],
      1,
      "Correct. DISTINCT deduplicates the entire selected row. Two rows are duplicates only if every selected column matches.",
      "Does DISTINCT apply to the first column or to the whole select list?",
    ),
  ],
};

const lesson22: Lesson = {
  id: "u2-l2",
  unitId: "unit-2",
  slug: "filtering-with-where-and-null",
  number: "2.2",
  title: "Filtering with WHERE, Logic & NULL",
  summary: "Keep only the rows that meet your conditions—and handle missing values correctly.",
  minutes: 20,
  objectives: [
    "Filter rows using WHERE and comparison operators",
    "Combine conditions with AND, OR, and NOT",
    "Use IS NULL and IS NOT NULL correctly",
  ],
  steps: [
    readStep(
      "r1",
      "Keep only matching rows",
      `
The <code>WHERE</code> clause decides which rows survive. It is evaluated on each row before the result is returned.

| Operator | Meaning | Example |
|---|---|---|
| <code>=</code> | Equal to | <code>neighborhood = 'Old Town'</code> |
| <code>&lt;&gt;</code> or <code>!=</code> | Not equal to | <code>price_tier &lt;&gt; '$$$'</code> |
| <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code> | Comparisons | <code>rating &gt;= 4.5</code> |
| <code>AND</code> | Both conditions must be true | <code>has_wifi = 1 AND seats &gt;= 24</code> |
| <code>OR</code> | At least one condition must be true | <code>neighborhood = 'Old Town' OR neighborhood = 'Midtown'</code> |
| <code>NOT</code> | Reverses a condition | <code>NOT (price_tier = '$$$')</code> |

Use single quotes around text values. <code>AND</code> has higher precedence than <code>OR</code>, so mix them with parentheses whenever the logic is not obvious. For example, <code>has_wifi = 1 AND (price_tier = '$' OR price_tier = '$$')</code> means Wi-Fi is required and the price can be either of the two tiers.
`,
      {
        example: {
          title: "Two conditions at once",
          sql: "SELECT name, rating\nFROM cafes\nWHERE rating >= 4.5\n  AND has_wifi = 1;",
          caption:
            "Only cafés that are both highly rated and have Wi-Fi pass the filter.",
        },
      },
    ),
    readStep(
      "r2",
      "NULL is not a value you can compare with =",
      `
Earlier we saw that <code>NULL</code> means "unknown". SQL treats comparisons involving <code>NULL</code> as unknown, and a row is only returned when the WHERE condition is **true**.

So this returns **zero rows**, even though a book with no published year exists:

<code>SELECT * FROM books WHERE published_year = NULL;</code>

Instead, test for missing values with <code>IS NULL</code> and <code>IS NOT NULL</code>:

- <code>published_year IS NULL</code> finds books with an unknown year.
- <code>published_year IS NOT NULL</code> finds books where a year is recorded.

The same rule applies to other operators: <code>published_year &lt;&gt; 2020</code> does **not** include rows where the year is NULL.
`,
      {
        example: {
          title: "Find the missing value",
          sql: "SELECT title, published_year\nFROM books\nWHERE published_year IS NULL;",
          practice: false,
        },
      },
    ),
    sqlStep(
      "s1",
      "Find highly rated Wi-Fi cafés",
      `
Return every café that has **both** a rating of at least <code>4.5</code> and Wi-Fi (<code>has_wifi = 1</code>).

Columns: <code>name</code>, <code>neighborhood</code>, <code>rating</code>. Sort by <code>rating</code> from highest to lowest, then by <code>name</code> A–Z.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, rating\nFROM cafes\nWHERE rating >= 4.5\n   OR has_wifi = 1\nORDER BY rating DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, rating\nFROM cafes\nWHERE rating >= 4.5\n  AND has_wifi = 1\nORDER BY rating DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter uses OR, so a café passes if it meets only one condition. Both conditions are required.",
          "Change OR to AND and keep the ORDER BY clause.",
        ],
        explanation:
          "Four cafés meet both conditions: Daybreak Roasters (4.9), Driftwood Coffee (4.7), Paper Kite Cafe (4.6), and Cedar & Steam (4.5).",
      },
    ),
    sqlStep(
      "s2",
      "Find books with a missing publication year",
      `
In the <code>books</code> table, one book has an unknown <code>published_year</code>. Return its <code>title</code>, <code>genre</code>, and <code>published_year</code>. The result should contain exactly one row.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter:
          "SELECT title, genre, published_year\nFROM books\nWHERE published_year = NULL;",
        solution:
          "SELECT title, genre, published_year\nFROM books\nWHERE published_year IS NULL;",
        compareColumns: true,
        hints: [
          "The starter uses = NULL, which can never evaluate to true.",
          "Replace = NULL with IS NULL.",
        ],
        explanation:
          "<code>Tiny Habitats</code> has a NULL published_year. Testing with <code>IS NULL</code> finds it; <code>= NULL</code> returns nothing because NULL is not equal to anything—even another NULL.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which condition returns every customer whose <code>email</code> is missing?",
      [
        "WHERE email = NULL",
        "WHERE email = ''",
        "WHERE email IS NULL",
        "WHERE email &lt;&gt; NULL",
      ],
      2,
      "Correct. Missing values are stored as NULL and must be tested with IS NULL. An empty string is a real value, not a missing one.",
      "Equality comparisons with NULL never evaluate to true.",
    ),
  ],
};

const lesson23: Lesson = {
  id: "u2-l3",
  unitId: "unit-2",
  slug: "pattern-matching-and-ranges",
  number: "2.3",
  title: "Pattern Matching, Lists & Ranges",
  summary: "Use LIKE, IN, and BETWEEN to express flexible filters concisely.",
  minutes: 17,
  objectives: [
    "Match text patterns with LIKE and wildcards",
    "Match a set of values with IN",
    "Match inclusive ranges with BETWEEN",
  ],
  steps: [
    readStep(
      "r1",
      "Three filters that make queries shorter",
      `
### LIKE: pattern matching

<code>LIKE</code> compares text against a pattern. Two wildcards matter:

- <code>%</code> matches zero or more characters.
- <code>_</code> matches exactly one character.

| Pattern | Matches |
|---|---|
| <code>'Harbor%'</code> | Text starting with "Harbor" |
| <code>'%latte'</code> | Text ending with "latte" |
| <code>'%coffee%'</code> | Text containing "coffee" anywhere |
| <code>'_oo'</code> | Three-character text ending in "oo" |

In SQLite, LIKE is case-insensitive for ASCII characters by default.

### IN: membership in a list

<code>neighborhood IN ('Old Town', 'Riverside')</code> is shorthand for <code>neighborhood = 'Old Town' OR neighborhood = 'Riverside'</code>. It also supports <code>NOT IN</code>.

### BETWEEN: inclusive range

<code>seats BETWEEN 24 AND 32</code> means <code>seats &gt;= 24 AND seats &lt;= 32</code>. Both endpoints are included. BETWEEN also works for dates stored as ISO text, like <code>'2025-01-01'</code>.
`,
      {
        example: {
          title: "Combine filters",
          sql: "SELECT name, seats\nFROM cafes\nWHERE neighborhood IN ('Old Town', 'Riverside')\n  AND seats BETWEEN 24 AND 32;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Find signature lattes and mochas",
      `
The café guide has a "warm drinks" section for signature drinks that either **end with <code>latte</code>** or **contain <code>mocha</code>** anywhere in the name.

Return <code>name</code>, <code>neighborhood</code>, and <code>signature_drink</code> for matching cafés, sorted by café name A–Z. Use <code>LIKE</code> in your filter.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, signature_drink\nFROM cafes\nWHERE signature_drink LIKE '%latte'\nORDER BY name ASC;",
        solution:
          "SELECT name, neighborhood, signature_drink\nFROM cafes\nWHERE signature_drink LIKE '%latte'\n   OR signature_drink LIKE '%mocha%'\nORDER BY name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter includes lattes but misses the Mocha at Nook & Cranny.",
          "Add OR signature_drink LIKE '%mocha%'. Wrap the two LIKE conditions in parentheses if you like; OR has lower precedence than AND, though there is no AND here.",
        ],
        explanation:
          "Six cafés qualify. The pattern <code>'%latte'</code> requires the word at the end, while <code>'%mocha%'</code> matches 'Mocha' anywhere. LIKE is case-insensitive for ASCII in SQLite, so 'Mocha' matches 'mocha'.",
      },
    ),
    sqlStep(
      "s2",
      "Old Town and Riverside, mid-sized",
      `
Find cafés in either <code>Old Town</code> or <code>Riverside</code> that have between <code>24</code> and <code>32</code> seats, inclusive.

Return <code>name</code>, <code>neighborhood</code>, and <code>seats</code>. Sort by <code>seats</code> from largest to smallest, then <code>name</code> A–Z. Use <code>IN</code> and <code>BETWEEN</code>.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, seats\nFROM cafes\nWHERE neighborhood IN ('Old Town', 'Riverside')\n  AND seats BETWEEN 25 AND 30\nORDER BY seats DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, seats\nFROM cafes\nWHERE neighborhood IN ('Old Town', 'Riverside')\n  AND seats BETWEEN 24 AND 32\nORDER BY seats DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter's range is too narrow: it excludes cafés with 24 seats (Daily Grind) and would exclude anything above 30.",
          "Use seats BETWEEN 24 AND 32. Remember that both endpoints are included.",
        ],
        explanation:
          "Three cafés match: Paper Kite Cafe (30 seats, Riverside), The Reading Room (26 seats, Riverside), and The Daily Grind (24 seats, Old Town).",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which <code>LIKE</code> pattern matches values that **begin** with the word <code>Harbor</code>?",
      ["'%Harbor%'", "'Harbor%'", "'%Harbor'", "'Harbor_'"],
      1,
      "Correct. A percent sign after the word allows any characters to follow, while nothing before it means the text must start with Harbor.",
      "Which wildcard matches any number of characters? Where should it sit to allow anything after the word?",
    ),
  ],
};

const lesson24: Lesson = {
  id: "u2-l4",
  unitId: "unit-2",
  slug: "sorting-limiting-case",
  number: "2.4",
  title: "Sorting, Limiting & CASE Logic",
  summary: "Rank and trim results, then build new labels with conditional expressions.",
  minutes: 20,
  objectives: [
    "Sort results with ORDER BY using multiple keys",
    "Restrict rows with LIMIT and OFFSET",
    "Create conditional labels using CASE",
  ],
  steps: [
    readStep(
      "r1",
      "ORDER BY, LIMIT, and OFFSET",
      `
By default, a database makes no promise about row order. <code>ORDER BY</code> fixes that:

<code>ORDER BY rating DESC, name ASC</code>

sorts first by rating from high to low. When two rows tie on rating, the second key breaks the tie by name A–Z. <code>ASC</code> is the default; <code>DESC</code> reverses the order.

<code>LIMIT</code> keeps only the first N rows of the sorted result. <code>OFFSET</code> skips rows first:

- <code>LIMIT 3</code> returns the first 3 rows.
- <code>LIMIT 3 OFFSET 2</code> skips 2 rows and returns the next 3 (rows 3–5).

A "top 3" question is really "sort properly, then limit." If the sort is wrong, the limit simply returns the wrong rows with confidence.
`,
      {
        example: {
          title: "Top three cafés by rating",
          sql: "SELECT name, rating\nFROM cafes\nORDER BY rating DESC, seats DESC\nLIMIT 3;",
          caption:
            "If two cafés ever share a rating, the one with more seats comes first.",
        },
      },
    ),
    readStep(
      "r2",
      "Conditional labels with CASE",
      `
<code>CASE</code> adds if/then logic inside a query. It checks conditions in order and returns the result of the **first** matching branch. Once a branch matches, later branches are skipped.

<code>CASE WHEN rating &gt;= 4.5 THEN 'Excellent' WHEN rating &gt;= 4.0 THEN 'Good' ELSE 'Fair' END</code>

### Order matters

Because the first true branch wins, put the most restrictive or highest threshold first. If <code>WHEN rating &gt;= 4.0</code> came first, a 4.7 café would be labeled "Good" and the 4.5 branch would never be reached.

Always include <code>ELSE</code> to handle remaining rows—otherwise unmatched rows get <code>NULL</code>. You can give the CASE expression an alias with <code>AS</code> and use that alias in <code>ORDER BY</code>.
`,
      {
        example: {
          title: "Label order sizes",
          sql: "SELECT name,\n  CASE\n    WHEN seats >= 40 THEN 'Large'\n    WHEN seats >= 25 THEN 'Medium'\n    ELSE 'Small'\n  END AS size_label\nFROM cafes;",
        },
      },
    ),
    sqlStep(
      "s1",
      "Pick the top three cafés",
      `
Return the **three highest-rated cafés** in the city. Include <code>name</code>, <code>neighborhood</code>, and <code>rating</code>. If ratings tie, the café with more seats should rank higher. The result order must match the ranking.

The starter sorts by seats instead of rating, which is not the question we asked.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, rating\nFROM cafes\nORDER BY seats DESC\nLIMIT 3;",
        solution:
          "SELECT name, neighborhood, rating\nFROM cafes\nORDER BY rating DESC, seats DESC\nLIMIT 3;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The ORDER BY clause needs to start with rating DESC, not seats DESC.",
          "Use ORDER BY rating DESC, seats DESC, then LIMIT 3.",
        ],
        explanation:
          "Daybreak Roasters (4.9), Bluebird Espresso (4.8), and Driftwood Coffee (4.7) are the top three. Sorting by seats chose the largest cafés instead of the best-rated ones.",
      },
    ),
    sqlStep(
      "s2",
      "Label Wi-Fi cafés by size",
      `
For every café **with Wi-Fi** (<code>has_wifi = 1</code>), return:

- <code>name</code>
- <code>seats</code>
- <code>size_label</code>:
  - <code>'Large'</code> when seats are 40 or more
  - <code>'Medium'</code> when seats are 25 or more (and fewer than 40)
  - <code>'Small'</code> otherwise

Sort by <code>seats</code> descending, then <code>name</code> ascending.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, seats,\n  CASE\n    WHEN seats >= 25 THEN 'Large'\n    WHEN seats >= 40 THEN 'Medium'\n    ELSE 'Small'\n  END AS size_label\nFROM cafes\nWHERE has_wifi = 1\nORDER BY seats DESC, name ASC;",
        solution:
          "SELECT name, seats,\n  CASE\n    WHEN seats >= 40 THEN 'Large'\n    WHEN seats >= 25 THEN 'Medium'\n    ELSE 'Small'\n  END AS size_label\nFROM cafes\nWHERE has_wifi = 1\nORDER BY seats DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter checks seats >= 25 before seats >= 40, so every large café is caught by the first branch and labeled 'Large' incorrectly.",
          "Put WHEN seats >= 40 first, then WHEN seats >= 25. Only cafés with has_wifi = 1 should be included.",
        ],
        explanation:
          "Putting the stricter condition first makes the labels correct: 3 Large, 6 Medium, and 1 Small Wi-Fi café. CASE stops at the first true branch.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "A query sorts 14 cafés by rating descending. What does <code>LIMIT 3 OFFSET 2</code> return?",
      [
        "The top 3 cafés",
        "Rows 3, 4, and 5 of the sorted result",
        "Rows 2, 3, and 4 of the sorted result",
        "All rows except the first 3",
      ],
      1,
      "Correct. OFFSET 2 skips the first two rows, and LIMIT 3 then takes the next three—positions 3, 4, and 5.",
      "OFFSET counts how many rows to skip before LIMIT starts counting.",
    ),
  ],
};

export const unit2Lessons: Lesson[] = [lesson21, lesson22, lesson23, lesson24];

export const unit2Project: Project = {
  id: "p2",
  unitId: "unit-2",
  slug: "neighborhood-cafes-field-guide",
  title: "Neighborhood Cafés Field Guide",
  summary: "Turn a table of 14 cafés into a curated, filterable field guide.",
  overview: `
A local magazine is building a pocket guide to the city's cafés. You have one table, <code>cafes</code>, with each café's neighborhood, rating, price tier, seat count, Wi-Fi availability, opening year, and signature drink.

The editor has five questions. Each answer is a single SQL query, and every task starts from a fresh copy of the same table.

### Data dictionary

| Column | Meaning |
|---|---|
| <code>cafe_id</code> | Unique café ID |
| <code>name</code> | Café name |
| <code>neighborhood</code> | Harbor District, Midtown, Old Town, or Riverside |
| <code>rating</code> | Average customer rating, 0–5 |
| <code>price_tier</code> | <code>$</code>, <code>$$</code>, or <code>$$$</code> |
| <code>seats</code> | Indoor seat count |
| <code>has_wifi</code> | 1 if Wi-Fi is available, 0 otherwise |
| <code>opened_year</code> | Year the café opened |
| <code>signature_drink</code> | The café's best-known drink |
`,
  minutes: 40,
  difficulty: "Guided",
  skills: ["WHERE", "IN", "BETWEEN", "LIKE", "CASE", "ORDER BY", "LIMIT"],
  tasks: [
    sqlStep(
      "t1",
      "Top-rated Wi-Fi spots",
      `
The editor wants a "work remotely" shortlist: cafés with <b>Wi-Fi</b> and a rating of <b>4.2 or higher</b>.

Return <code>name</code>, <code>neighborhood</code>, and <code>rating</code>, sorted by rating from highest to lowest, then by name A–Z.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, rating\nFROM cafes\nWHERE rating >= 4.2\n   OR has_wifi = 1\nORDER BY rating DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, rating\nFROM cafes\nWHERE rating >= 4.2\n  AND has_wifi = 1\nORDER BY rating DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter uses OR, which includes low-rated cafés with Wi-Fi and high-rated cafés without it.",
          "Both conditions must hold: rating >= 4.2 AND has_wifi = 1.",
        ],
        explanation:
          "Eight cafés make the shortlist. Requiring both conditions is the key—OR would let nearly every café through.",
      },
    ),
    sqlStep(
      "t2",
      "Harbor & Riverside newcomers",
      `
For the "new in town" feature, find cafés in the <b>Harbor District</b> or <b>Riverside</b> that opened between <b>2016 and 2021</b>, inclusive.

Return <code>name</code>, <code>neighborhood</code>, and <code>opened_year</code>, sorted by <code>opened_year</code> descending, then <code>name</code> ascending.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, opened_year\nFROM cafes\nWHERE neighborhood IN ('Harbor District', 'Riverside')\n  AND opened_year BETWEEN 2017 AND 2020\nORDER BY opened_year DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, opened_year\nFROM cafes\nWHERE neighborhood IN ('Harbor District', 'Riverside')\n  AND opened_year BETWEEN 2016 AND 2021\nORDER BY opened_year DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter's range excludes the 2021 café. The editor said 2016 through 2021.",
          "Use opened_year BETWEEN 2016 AND 2021 and keep the IN list to the two neighborhoods.",
        ],
        explanation:
          "Three cafés qualify: Cedar & Steam (2021, Harbor District), Moss & Bean (2020, Riverside), and Driftwood Coffee (2018, Harbor District).",
      },
    ),
    sqlStep(
      "t3",
      "Price labels for Old Town and Midtown",
      `
The guide uses friendly price labels instead of dollar signs:

- <code>$</code> → <code>'Budget'</code>
- <code>$$</code> → <code>'Mid-range'</code>
- <code>$$$</code> → <code>'Premium'</code>

For cafés in <b>Old Town</b> or <b>Midtown</b> with a rating of <b>4.0 or higher</b>, return <code>name</code>, <code>neighborhood</code>, <code>price_tier</code>, the computed column <code>price_label</code>, and <code>rating</code>.

Sort by rating descending, then name ascending.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, price_tier, rating\nFROM cafes\nWHERE neighborhood IN ('Old Town', 'Midtown')\n  AND rating >= 4.0\nORDER BY rating DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, price_tier,\n  CASE price_tier\n    WHEN '$' THEN 'Budget'\n    WHEN '$$' THEN 'Mid-range'\n    ELSE 'Premium'\n  END AS price_label,\n  rating\nFROM cafes\nWHERE neighborhood IN ('Old Town', 'Midtown')\n  AND rating >= 4.0\nORDER BY rating DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter is missing the price_label column entirely.",
          "Add a CASE expression on price_tier before rating: CASE price_tier WHEN '$' THEN 'Budget' WHEN '$$' THEN 'Mid-range' ELSE 'Premium' END AS price_label.",
        ],
        explanation:
          "Four cafés qualify. Both simple CASE (CASE price_tier WHEN ...) and searched CASE (CASE WHEN price_tier = '$' THEN ...) are valid; this solution uses the simple form.",
      },
    ),
    sqlStep(
      "t4",
      "The latte crawl",
      `
For a warm-drinks crawl, find cafés that:

- have a signature drink ending in <code>latte</code> or containing <code>mocha</code>, and
- have a rating of <b>4.3 or higher</b>.

Return <code>name</code>, <code>neighborhood</code>, <code>signature_drink</code>, and <code>rating</code>. Sort by rating descending, then name ascending.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, signature_drink, rating\nFROM cafes\nWHERE signature_drink LIKE '%latte'\nORDER BY rating DESC, name ASC;",
        solution:
          "SELECT name, neighborhood, signature_drink, rating\nFROM cafes\nWHERE (signature_drink LIKE '%latte' OR signature_drink LIKE '%mocha%')\n  AND rating >= 4.3\nORDER BY rating DESC, name ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter has two gaps: it misses mocha drinks and it does not require a rating of at least 4.3.",
          "Group the two LIKE conditions in parentheses, then combine them with AND rating >= 4.3.",
        ],
        explanation:
          "Four cafés pass: Driftwood Coffee (4.7), Paper Kite Cafe (4.6), Juniper Brew (4.55), and Nook & Cranny (4.3). The parentheses make the OR condition a single unit before the AND filter is applied.",
      },
    ),
    sqlStep(
      "t5",
      "The weekend work-session five",
      `
The editor wants the five best cafés for a long weekend work session. Include cafés that:

- have Wi-Fi,
- have at least <b>28 seats</b>,
- cost either <code>$</code> or <code>$$</code> per visit.

Return <code>name</code>, <code>neighborhood</code>, <code>seats</code>, <code>price_tier</code>, and <code>rating</code>. Sort by <code>seats</code> descending, then <code>rating</code> descending, and return only the first five rows.
`,
      {
        setup: CAFE_SETUP,
        starter:
          "SELECT name, neighborhood, seats, price_tier, rating\nFROM cafes\nWHERE has_wifi = 1\n  AND seats >= 28\n  AND price_tier IN ('$', '$$')\nORDER BY rating DESC, seats DESC\nLIMIT 5;",
        solution:
          "SELECT name, neighborhood, seats, price_tier, rating\nFROM cafes\nWHERE has_wifi = 1\n  AND seats >= 28\n  AND price_tier IN ('$', '$$')\nORDER BY seats DESC, rating DESC\nLIMIT 5;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter sorts by rating first. The editor asked for the five largest suitable cafés, so seats must be the primary sort key.",
          "Change the ORDER BY to seats DESC, rating DESC and keep LIMIT 5.",
        ],
        explanation:
          "Six cafés qualify, and the largest five are Cedar & Steam (40), Daybreak Roasters (36), Juniper Brew (34), Driftwood Coffee (32), and Paper Kite Cafe (30). Sorting by rating first would have returned a different top five.",
      },
    ),
  ],
};

export const unit2Quiz: Quiz = {
  id: "q2",
  unitId: "unit-2",
  slug: "unit-2-basic-queries",
  title: "Unit 2 Quiz: Writing Basic Queries",
  description: "Test your filters, wildcards, NULL handling, sorting, and CASE logic.",
  minutes: 7,
  passPercent: 70,
  questions: [
    {
      id: "q2-1",
      prompt: "Which clause filters individual rows before they are returned?",
      options: ["ORDER BY", "WHERE", "SELECT", "LIMIT"],
      correctIndex: 1,
      explanation:
        "WHERE evaluates a condition for each row and keeps only rows where the condition is true.",
    },
    {
      id: "q2-2",
      prompt: "What does <code>SELECT DISTINCT neighborhood, price_tier FROM cafes;</code> remove?",
      options: [
        "Duplicate neighborhoods, keeping only the first price tier for each",
        "Rows where both neighborhood and price_tier are duplicated",
        "Rows where either column contains NULL",
        "Nothing unless DISTINCT is applied to a single column",
      ],
      correctIndex: 1,
      explanation:
        "DISTINCT compares the entire selected row, so a row is removed only when both selected values match an earlier row.",
    },
    {
      id: "q2-3",
      prompt: "Why does <code>WHERE published_year = NULL</code> return no rows?",
      options: [
        "NULL is stored as the number 0, so use = 0",
        "Comparing with NULL yields unknown, which is not true",
        "SQLite does not allow NULL in WHERE clauses",
        "The column must be cast to TEXT first",
      ],
      correctIndex: 1,
      explanation:
        "Use IS NULL to test for missing values. Any ordinary comparison with NULL produces unknown rather than true.",
    },
    {
      id: "q2-4",
      prompt: "Which <code>LIKE</code> pattern matches a <code>signature_drink</code> that ends with the word <code>latte</code>?",
      options: ["'latte%'", "'%latte'", "'%latte%'", "'latte_'"],
      correctIndex: 1,
      explanation:
        "The percent sign before 'latte' allows any characters before it, while ending the pattern with 'latte' requires the text to finish with those letters.",
    },
    {
      id: "q2-5",
      prompt: "For <code>seats = 24</code>, what does <code>seats BETWEEN 24 AND 32</code> evaluate to?",
      options: ["False, because BETWEEN is exclusive", "True, because both endpoints are included", "NULL", "An error"],
      correctIndex: 1,
      explanation:
        "BETWEEN is inclusive on both ends: it is equivalent to seats >= 24 AND seats <= 32.",
    },
    {
      id: "q2-6",
      prompt:
        "A query sorts 20 rows by rating descending. What does <code>LIMIT 4 OFFSET 3</code> return?",
      options: [
        "The top 4 rows",
        "Rows 3 through 6 of the sorted result",
        "Rows 4 through 7 of the sorted result",
        "The bottom 4 rows",
      ],
      correctIndex: 2,
      explanation:
        "OFFSET 3 skips the first three rows, then LIMIT 4 returns positions 4, 5, 6, and 7.",
    },
    {
      id: "q2-7",
      prompt:
        "What is the result of <code>CASE WHEN seats &gt;= 40 THEN 'Large' WHEN seats &gt;= 25 THEN 'Medium' ELSE 'Small' END</code> when <code>seats = 28</code>?",
      options: ["'Large'", "'Medium'", "'Small'", "NULL"],
      correctIndex: 1,
      explanation:
        "The first branch is false (28 is not >= 40). The second branch is true (28 >= 25), so CASE returns 'Medium' and stops.",
    },
  ],
};
