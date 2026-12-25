# QueryPath

QueryPath is a personal, self-paced SQL learning platform in the browser. It follows the
shape of a structured analyst path — nine units, 27 lessons, eight guided projects, a
capstone, six unit quizzes, and a printable certificate — while every lesson, dataset,
project, quiz question, and explanation is original to this project.

You write real SQLite in a built-in editor, run it against a real database compiled to
WebAssembly, and get graded by comparing your result rows with a reference solution.
There are no accounts, no API keys, and no network calls: SQL runs and is graded entirely
in your browser. Progress lives either in a local SQLite file (the default Node-hosted
mode) or in browser storage (the static GitHub Pages build).

- **Live site (GitHub Pages, static):** <https://aaryanvani-pm.github.io/querypath/>
- **Source:** <https://github.com/aaryanvani-PM/querypath>

## What's inside

| Unit | Title | Lessons | Project | Quiz |
| --- | --- | --- | --- | --- |
| 1 | Getting Started with SQL | 3 | Readwell Bookstore Database | ✓ |
| 2 | Writing Basic Queries | 4 | Neighborhood Cafés Field Guide | ✓ |
| 3 | Calculating Aggregates | 3 | Harbor Goods Sales Pulse | ✓ |
| 4 | Joining Multiple Tables | 4 | Harbor Goods Fulfillment Audit | ✓ |
| 5 | Using AI for SQL | 2 | AI Query Review | — |
| 6 | SQL Beyond the Browser | 2 | Riverbend Library Local Audit | — |
| 7 | Analyze Real Data with SQL | 4 | Harbor Goods Growth Review | ✓ |
| 8 | Advanced SQL & Interview Prep | 3 | SQL Interview Query Set | — |
| 9 | Capstone: Harbor Goods Growth Strategy | 2 | Harbor Goods Growth Strategy Capstone | ✓ |

Totals: 27 lessons (54 graded SQL exercises, 49 readings, 27 lesson checks), 9 projects
(45 SQL tasks), 6 quizzes (42 multiple-choice questions), and 42 certificate milestones.

Highlights:

- **Split-screen lessons** — every step is a learning playground: the tutorial or question
  stays on the left while the right side runs real SQL. Reading and lesson-check steps get
  an ungraded practice editor seeded with the step's example (or a sample of the lesson
  table), so you can explore the dataset while you read.
- **Interactive SQL cockpit** — the workbench, practice playground, guided projects, and
  SQL Playground share a live **Query Lens**: a plain-English summary, a pipeline of the
  query's clauses with row counts computed by the browser SQL worker
  (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT), click-to-highlight
  clauses in the editor, and one-click **What if?** experiments (run without WHERE/LIMIT/
  DISTINCT, or add a LIMIT) that preview alternatives without changing your SQL.
- **Learning aids while you type** — schema-aware autocomplete, selection-aware **Run**
  (executes just the highlighted SQL; Check still grades the whole editor), an opt-in
  **Live** preview with debounced read-only runs that keep the last good result on invalid
  drafts, and an **error coach** that translates common SQLite errors and offers one-click
  fixes while keeping the raw SQLite message visible.
- **Drafts & Undo** — SQL drafts are saved per lesson step, project task, practice step,
  and playground dataset in `localStorage` (also in static mode, with no API calls), and
  explorer/experiment/fix actions that replace the editor can be undone.
- **Data explorer** — each table expands to column stats (distinct values, nulls,
  averages), a real-SQL preview grid with sorting and paging, column checkboxes and
  **Query selected columns**, plus per-cell actions to **Filter by this value** or
  **Chart distribution of this column**.
- **Custom SVG charts** — every result has a Table/Chart toggle with bar, line, scatter,
  and KPI views built from hand-authored SVG (no chart library): responsive sizing,
  column-picking axis controls, and hover, tap, and keyboard-focus tooltips.
- **Guided projects & capstone** — multi-task projects on realistic e-commerce, café, and
  library datasets; tasks unlock as you verify each query.
- **Unit quizzes** — review a failed attempt question by question, then retake; best score
  is kept (70% needed to pass).
- **SQL Playground** — free-form queries against six bundled datasets with the same Query
  Lens, chart builder, error coach, drafts, explorer actions, and dataset switcher.
- **Local progress** — resume where you left off, per-lesson notes, JSON progress export,
  and a reset that only clears QueryPath state.
- **Printable certificate** — unlocks at 42/42 milestones; type your name and print or
  save as PDF.

## Quick start

Requires **Node 24** (for the built-in `node:sqlite` module) and npm.

```sh
npm install
npm run dev
```

Open <http://localhost:3000>.

For a production build:

```sh
npm run build
npm run start
```

`predev` and `prebuild` compile the SQL Web Worker into `public/sql-worker.js` and copy
the sql.js WASM binaries into `public/sqljs/`.

### Static GitHub Pages build

```sh
npm run build:static     # exports to out/ with basePath /querypath and browser storage
npm run preview:static   # serves out/ at http://127.0.0.1:3220/querypath/
```

`build:static` sets `NEXT_PUBLIC_STATIC=1` and `NEXT_PUBLIC_BASE_PATH=/querypath`, parks the
server-only `app/api` routes in `app/_api` for the duration of the export (restored
afterwards), and writes static HTML/JS to `out/`. Pushing to `main` runs
`.github/workflows/pages.yml`, which runs `npm run check`, builds the static export, and
deploys it to GitHub Pages at <https://aaryanvani-pm.github.io/querypath/>.

## Deploying

### GitHub Pages (static, free)

Already wired up in `.github/workflows/pages.yml`. In the repository settings, **Pages →
Build and deployment → Source** must be **GitHub Actions** (already enabled for this
repository). Every push to `main` redeploys. Progress, quiz attempts, notes, export, and
reset all work without a server, stored under the `querypath:data:v1` key in
`localStorage`; use **Export JSON** on the home page to take your progress with you.

### Node hosting (Docker, Railway, Render, Fly.io)

The default build is a standard Next.js server that keeps progress in a SQLite file.
A multi-stage `Dockerfile` is included:

```sh
docker build -t querypath .
docker run -p 3000:3000 -v querypath-data:/data querypath
```

The container listens on `0.0.0.0`, honors the platform's `PORT`, and stores the database
at `QUERYPATH_DB=/data/querypath.db` on a `/data` volume. On Railway, Render, or Fly.io,
deploy the repository as a Docker service and mount a persistent volume at `/data`
(otherwise progress resets when the container is replaced). Without Docker:

```sh
npm ci && npm run build
PORT=8080 QUERYPATH_DB=/var/lib/querypath/querypath.db npm run start
```

Because this is a single-user local app, the Node-hosted mode has no authentication —
anyone who can reach the URL can see and edit the same progress record.

## Your data

- **Server/Node mode:** progress is stored in `data/querypath.db` by default (override
  with `QUERYPATH_DB`). Completed steps, quiz attempts, and notes are written through
  `/api/progress`, `/api/notes`, and `/api/quizzes/...` route handlers backed by SQLite.
- **Static/GitHub Pages mode:** the same records are stored in `localStorage` in your
  browser on that device. Nothing is sent anywhere; clearing site data clears it.
- **What's stored:** completed lesson steps, completed project tasks, quiz attempts and
  best scores, and lesson notes. SQL drafts are saved only in this browser under
  `querypath:draft:v1:*` (in both server and static modes), so each lesson step, project
  task, practice playground, and dataset keeps its query after a reload. Everything else
  is static content.
- **Reset:** at the bottom of the home page, choose **Reset progress** and confirm. It
  clears completed steps, quiz attempts, notes, and SQL drafts (in server mode also
  available as `POST /api/progress/reset`). The **Reset** button in an editor restores
  just that step's starter query and clears its draft.
- **Export:** download a JSON snapshot from the home page (**Export JSON**), the
  certificate page (**Export progress**), or in server mode from
  `GET /api/progress/export?download=1`. In static mode the file is generated in the
  browser and downloaded as `querypath-progress-YYYY-MM-DD.json`.
- **Certificate name:** kept in browser `localStorage` (`querypath-certificate-name`),
  never sent to a server.

Practice files for Unit 6 (`library.sql`, `members.csv`, `books.csv`, `loans.csv`, and a
walkthrough) are in [`public/datasets/`](public/datasets/) and served at `/datasets/`.
They are also checked into the repo so you can practice the `sqlite3` CLI offline.

## Verification

```sh
npm run typecheck        # TypeScript, no emit
npm run lint             # ESLint (flat config, next/core-web-vitals + TypeScript)
npm run test             # Vitest: grading, progress, server + browser persistence, content
npm run validate:content # Every SQL starter fails, every reference solution passes, structure checks
npm run check            # All of the above
```

End-to-end tests (Playwright, Chromium):

```sh
npx playwright install chromium   # once
npm run test:e2e                  # server mode (Next.js + SQLite API)
npm run test:e2e:static           # static mode (out/ under /querypath, localStorage)
```

`npm run test:e2e` builds the app, starts it on port 3210 against a throwaway
`data/e2e-test.db`, and runs the serial suite in `e2e/platform.spec.ts`:

1. Home → first lesson: readings, a deliberately wrong lesson check, SQL exercise grading.
2. Guided project: starter rejected, solution verified, task unlock persists on reload.
3. Quiz: failed attempt reviewed, retake passes, unit page updates.
4. Playground: run queries, inspect schema, switch datasets, handle SQL errors.
5. Learning cockpit: Query Lens counts and clause highlighting, experiments, error coach
   fix, live preview keeping the last good result, selection-aware Run, drafts across
   reload, Reset.
6. Cockpit data explorer and charts: stats/paging/sorting, cell filter and distribution
   actions, selected columns, Undo, bar/scatter SVG charts with tooltips and focus.
7. Certificate: locked state, completion of all 42 milestones via the public API, name
   capture, print layout, progress export, and the 404 page.
8. Home data controls: confirm and run **Reset progress**, then verify progress is back
   to 0/42 and the certificate locks again.

`npm run test:e2e:static` builds the static export, serves `out/` at
`http://127.0.0.1:3220/querypath/` like GitHub Pages, and runs `e2e/static.spec.ts`:
first lesson in the browser worker with zero `/api/*` requests, quiz grading/review,
playground under the base path, the learning cockpit (Query Lens, charts, explorer
actions, drafts, live preview) with zero `/api/*` requests, notes, certificate
unlock/print, JSON download + reset, and the exported 404 page. Override ports/db with
`E2E_PORT`, `E2E_DB_PATH`, or `E2E_STATIC_PORT`.

## Project map

```
app/                   Next.js App Router pages and API routes
  api/progress/        snapshot, step completion, reset, export (server mode)
  api/notes/           per-lesson notes (server mode)
  api/quizzes/         quiz attempts (server mode)
  units, lessons, projects, quizzes, playground, certificate
components/            UI: SQL workbench, practice playground, Query Lens, custom SVG
                       charts (charts/), data explorer, editor, error coach, quiz, playground
components/charts/     Hand-built bar, line, scatter, and KPI SVG chart components
content/               Original curriculum: units 1–9, datasets, public content API
lib/sql/               Grading, clauses/query-plan parser, stage inspection, experiments,
                       error coach, schema helpers, browser worker client, Node runner
lib/data-explorer.ts   SQL builders for stats, sorting, paging, filters, distributions
lib/result-chart.ts    Column profiling, chart capabilities, scales, formatting
lib/draft-store.ts     localStorage SQL drafts shared by every surface
lib/client-data.ts     Persistence facade: /api/* in server mode, storage in static mode
lib/browser-store.ts   localStorage store + quiz grading for the static GitHub Pages build
lib/progress*.ts       Snapshot logic shared by SQLite and browser storage
lib/server/progress.ts SQLite queries behind the API routes
lib/db.ts              node:sqlite connection (QUERYPATH_DB)
workers/sql-worker.ts  Web Worker hosting sql.js (SQLite WASM)
scripts/               Content validator, dataset exporter, worker + static export helpers
public/                Built worker, SQLite WASM, practice datasets
tests/                 Vitest suites (grading, progress, persistence, browser store, content)
e2e/                   Playwright specs (platform.spec.ts, static.spec.ts)
.github/workflows/     GitHub Pages deploy workflow
Dockerfile             Node-hosted container image
```

### How grading works

Each SQL exercise defines a setup script, a reference `solutionSql`, and an optional
`checkSql`. When you press **Check**, your SQL is sent from the page to a browser Web
Worker (`workers/sql-worker.ts`, served as `public/sql-worker.js`) that runs sql.js
(SQLite compiled to WebAssembly) in memory. The shared grading engine
(`lib/sql/grade-core.ts`) runs your query in a fresh in-memory database, compares result
rows and columns against the reference solution (order-sensitive only when configured,
numeric tolerance where specified, optional column-list matching), and returns pass/fail
with targeted feedback. SQLite errors are surfaced verbatim. No SQL is sent over the
network; the Next.js API routes only persist progress. Quiz attempts follow the same
pattern: `lib/quiz.ts` grades multiple-choice answers in-browser in static mode and in the
API route in server mode. The same worker and grading engine are also exercised in Node
by the content validator and Vitest suites.

### Adding or editing content

Content lives in typed objects under `content/units/unit-*.ts`, built with helpers from
`lib/content/helpers.ts` and assembled in `content/index.ts`. After editing, run
`npm run validate:content` and `npm run test` — the validator rejects duplicate ids,
broken references, lessons whose starters already pass, solutions that don't pass
their own checks, and reading-step examples that cannot run on their practice dataset
(mark illustrative snippets with `practice: false`). To regenerate the practice files in
`public/datasets/`, run `npx tsx scripts/export-datasets.ts`.

## Originality

QueryPath is an independent, personal-use project. It is not affiliated with, endorsed by,
or built from the assets of any commercial learning platform. All lesson prose, examples,
datasets, projects, quizzes, and explanations were written for this project; "SQL for
Analysts" is simply the certificate emphasis, and unit titles and topics follow a generic
beginner-to-analyst SQL syllabus.
