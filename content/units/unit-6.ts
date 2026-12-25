import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Unit } from "@/lib/content/types";
import { LIBRARY_SETUP } from "../datasets";

export const unit6: Unit = {
  id: "unit-6",
  number: 6,
  slug: "beyond-the-browser",
  title: "SQL Beyond the Browser",
  tagline: "Take your SQL skills to a real local database and understand SQL dialects.",
  description:
    "Move beyond the browser workspace. Learn how the SQLite command line works, how to import CSV files safely, and how SQLite differs from PostgreSQL, DuckDB, MySQL, and warehouse SQL so your skills transfer anywhere.",
  icon: "terminal",
  accent: "mint",
  lessonIds: ["u6-l1", "u6-l2"],
  projectId: "p6",
};

const lesson61: Lesson = {
  id: "u6-l1",
  unitId: "unit-6",
  slug: "sqlite-cli-and-csv-imports",
  number: "6.1",
  title: "SQLite CLI & Importing CSVs",
  summary: "Open a local database, inspect it, and load real CSV files from the terminal.",
  minutes: 20,
  objectives: [
    "Use common SQLite dot-commands",
    "Explain how .tables and PRAGMA table_info inspect a database",
    "Import a CSV file into an existing table and verify the row count",
  ],
  steps: [
    readStep(
      "r1",
      "Meet the SQLite command line",
      `
In this app, SQL runs inside an in-browser SQLite engine and your data is reset for each exercise. On your own computer, you can use the <code>sqlite3</code> command-line tool to create a persistent database file and query it whenever you like.

Start it with a file name. If the file does not exist, SQLite creates it:

<code>sqlite3 library.db</code>

Inside the shell, two kinds of commands are available:

- **SQL statements** end with a semicolon: <code>SELECT * FROM books;</code>
- **Dot-commands** start with a period and do not need a semicolon.

| Dot-command | What it does |
|---|---|
| <code>.databases</code> | Lists attached database files |
| <code>.tables</code> | Lists tables and views |
| <code>.schema loans</code> | Shows the CREATE statement for a table |
| <code>.headers on</code> | Shows column names in query output |
| <code>.mode column</code> | Aligns output in readable columns |
| <code>.read library.sql</code> | Runs all SQL in a file |
| <code>.import --skip 1 members.csv members</code> | Loads a CSV into an existing table, skipping the header |
| <code>.quit</code> | Exits the shell |

You can also run a script from your normal terminal without entering the shell: <code>sqlite3 library.db &lt; library.sql</code>.
`,
      {
        example: {
          title: "A short terminal session",
          sql: "$ sqlite3 library.db\nsqlite> .read library.sql\nsqlite> .tables\nauthors  books  loans  members\nsqlite> .headers on\nsqlite> .mode column\nsqlite> SELECT COUNT(*) AS member_count FROM members;\nmember_count\n------------\n10\nsqlite> .quit",
          practice: false,
          caption:
            "Dot-commands configure the shell or inspect the file; SQL statements do the querying.",
        },
      },
    ),
    readStep(
      "r2",
      "A safe CSV import workflow",
      `
<code>.import</code> is convenient but literal: it loads CSV columns into an **existing** table in order. It does not design the table for you, and a mismatched CSV can fail halfway or put data in the wrong columns.

Follow this workflow every time:

1. **Look at the CSV header.** Confirm the column order and count.
2. **Create the table first.** Choose correct types and constraints.
3. **Import with the right options.** If the CSV has a header row, use <code>.import --skip 1 file.csv table_name</code>. Check your SQLite version with <code>sqlite3 --version</code>; very old versions may not support <code>--skip</code>, in which case remove the header line from a copy of the file.
4. **Verify immediately.** Run <code>SELECT COUNT(*) FROM table_name;</code>, then inspect a few rows with <code>SELECT * FROM table_name LIMIT 5;</code>.
5. **Check the edges.** Look for unexpected NULLs, truncated text, or numbers stored as text.

If the import goes wrong, you can drop the table or delete its rows and try again. For larger imports, run everything inside a transaction so a failure does not leave a half-loaded table.

### Try it locally

Download the Riverbend Library files from this project's overview:

- <code>library.sql</code> — creates all tables and inserts the sample rows
- <code>members.csv</code>, <code>books.csv</code>, <code>loans.csv</code> — sample CSV extracts

Then open a fresh database with <code>sqlite3 practice.db</code>, create a table, and import a CSV yourself.
`,
      {
        callout: {
          tone: "tip",
          title: "Dot-commands are not SQL",
          body: "You cannot run .tables inside a SELECT statement or save it in a view. To inspect the schema with SQL, query sqlite_master or use PRAGMA table_info('table_name')—which is exactly what the next two exercises ask you to do.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Simulate .tables with SQL",
      `
The <code>.tables</code> dot-command lists user tables, but you can retrieve the same information with SQL by querying <code>sqlite_master</code>, the catalog table that stores every table, index, view, and trigger.

Return one column named <code>table_name</code> containing every user table in the Riverbend Library database, sorted A–Z. Exclude SQLite's internal tables (names starting with <code>sqlite_</code>).
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT type, name, sql\nFROM sqlite_master\nORDER BY name;",
        solution:
          "SELECT name AS table_name\nFROM sqlite_master\nWHERE type = 'table'\n  AND name NOT LIKE 'sqlite_%'\nORDER BY name;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Filter sqlite_master with WHERE type = 'table' and name NOT LIKE 'sqlite_%'.",
          "Select only name, alias it AS table_name, and sort by name.",
        ],
        explanation:
          "The four user tables are authors, books, loans, and members. The internal sqlite_sequence table (created by AUTOINCREMENT elsewhere) and other object types are excluded.",
      },
    ),
    sqlStep(
      "s2",
      "Inspect a table's schema",
      `
Before importing CSV data into a table, you need to know its exact columns, types, and constraints. The table-valued pragma <code>pragma_table_info('loans')</code> returns one row per column.

Return these columns for the <code>loans</code> table, in table-definition order:

- <code>name</code> — column name
- <code>type</code> — declared type
- <code>notnull</code> — 0 or 1 (remember to quote the column name because NOT NULL is a keyword)
- <code>pk</code> — position in the primary key, or 0 if not part of it

The starter inspects the wrong table.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT name, type, \"notnull\", pk\nFROM pragma_table_info('members')\nORDER BY cid;",
        solution:
          "SELECT name, type, \"notnull\", pk\nFROM pragma_table_info('loans')\nORDER BY cid;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Change the table name passed to pragma_table_info from 'members' to 'loans'.",
          "Keep ORDER BY cid so columns appear in the order they were defined.",
        ],
        explanation:
          "The result reveals seven columns. loan_id is the primary key (pk = 1), book_id and member_id are required foreign keys, returned_date allows NULL because unreturned loans store NULL there, and fine_cents is NOT NULL. Knowing this before importing helps you spot type or constraint mismatches early.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "You are inside the <code>sqlite3</code> shell and have already created the <code>members</code> table. The file <code>members.csv</code> has a header row. Which command loads the data correctly?",
      [
        ".read members.csv members",
        ".import --skip 1 members.csv members",
        ".load members.csv",
        ".tables members.csv members",
      ],
      1,
      "Correct. .import --skip 1 members.csv members skips the header row and loads each remaining CSV row into the existing members table in column order.",
      "Which dot-command loads CSV data? How do you avoid inserting the header row as data?",
    ),
  ],
};

const lesson62: Lesson = {
  id: "u6-l2",
  unitId: "unit-6",
  slug: "sql-dialects-and-portable-sql",
  number: "6.2",
  title: "SQL Dialects & Portable Habits",
  summary: "Transfer your SQL between SQLite, PostgreSQL, DuckDB, MySQL, and warehouses.",
  minutes: 20,
  objectives: [
    "Identify what is standard across SQL dialects",
    "Recognize common differences in dates, strings, and limits",
    "Rewrite a PostgreSQL-style query for SQLite and calculate date differences",
  ],
  steps: [
    readStep(
      "r1",
      "One language, many dialects",
      `
The core of SQL is remarkably consistent: <code>SELECT</code>, <code>JOIN</code>, <code>WHERE</code>, <code>GROUP BY</code>, <code>HAVING</code>, CTEs, and window functions work almost the same way in SQLite, PostgreSQL, MySQL, DuckDB, SQL Server, BigQuery, Snowflake, and Redshift.

The differences show up at the edges:

| Topic | SQLite | PostgreSQL | MySQL | DuckDB / warehouses |
|---|---|---|---|---|
| Limit rows | <code>LIMIT 10</code> | <code>LIMIT 10</code> | <code>LIMIT 10</code> | <code>LIMIT 10</code> (SQL Server: <code>TOP</code>) |
| Truncate a date to month | <code>strftime('%Y-%m', d)</code> or <code>substr</code> | <code>DATE_TRUNC('month', d)</code> | <code>DATE_FORMAT(d, '%Y-%m')</code> | <code>DATE_TRUNC('month', d)</code> |
| Date difference in days | <code>julianday(a) - julianday(b)</code> | <code>a - b</code> (date) | <code>DATEDIFF(a, b)</code> | <code>DATE_DIFF('day', b, a)</code> |
| Cast | <code>CAST(x AS INTEGER)</code> | <code>CAST(x AS INTEGER)</code> or <code>x::integer</code> | <code>CAST(x AS SIGNED)</code> | <code>CAST(x AS INTEGER)</code> |
| Concatenate text | <code>a \\|\\| b</code> | <code>a \\|\\| b</code> | <code>CONCAT(a, b)</code> | <code>a \\|\\| b</code> |
| Booleans | 0 / 1 integers | true <code>boolean</code> | 0 / 1 (TINYINT) | true <code>boolean</code> |
| Case-insensitive LIKE | Yes for ASCII | <code>ILIKE</code> for case-insensitive | Usually case-insensitive by collation | Depends; <code>ILIKE</code> available |

Also watch for quoting rules, auto-increment syntax, and functions like <code>IFNULL</code> (SQLite/MySQL) versus <code>COALESCE</code> (standard, works everywhere). When in doubt, check the documentation for the exact database and version you are using.
`,
      {
        callout: {
          tone: "note",
          title: "Portable core, dialect-specific edges",
          body: "Prefer standard SQL when it is equally clear: CAST, COALESCE, CASE, CTEs, and explicit JOINs. When a dialect-specific function is the clearest tool, use it—just label it in comments so it is easy to replace later.",
        },
      },
    ),
    readStep(
      "r2",
      "Working with dates in SQLite",
      `
SQLite does not have a dedicated date type. Dates are usually stored as ISO-8601 text (<code>'2025-06-10'</code>) or timestamps, and SQLite's date functions understand that format.

| Need | SQLite expression |
|---|---|
| Current date | <code>date('now')</code> |
| Extract year / month | <code>strftime('%Y', d)</code>, <code>strftime('%Y-%m', d)</code> |
| Shift a date | <code>date(d, '+7 days')</code>, <code>date(d, '-1 month')</code> |
| Convert to a day number | <code>julianday(d)</code> |
| Difference in days | <code>julianday(end_date) - julianday(start_date)</code> |

Because ISO dates sort lexicographically, comparisons like <code>due_date &lt; '2025-06-10'</code> work directly. Date arithmetic often produces a decimal, so wrap it in <code>CAST(... AS INTEGER)</code> when you want whole days.

Other dialects have equivalent tools under different names: PostgreSQL uses <code>DATE_TRUNC</code>, interval arithmetic, and <code>EXTRACT</code>; MySQL uses <code>DATE_FORMAT</code> and <code>DATEDIFF</code>; DuckDB and most warehouses support <code>DATE_TRUNC</code> and <code>DATE_DIFF</code>. The concepts—truncate, shift, subtract—transfer even when the syntax changes.
`,
      {
        example: {
          title: "Rows overdue as of a fixed date",
          sql: "SELECT loan_id,\n  CAST(julianday('2025-06-10') - julianday(due_date) AS INTEGER) AS days_overdue\nFROM loans\nWHERE returned_date IS NULL\n  AND due_date < '2025-06-10';",
        },
      },
    ),
    sqlStep(
      "s1",
      "Calculate overdue days for late returns",
      `
In the Riverbend Library database, some loans were returned after their due date. Return:

- <code>loan_id</code>
- <code>loan_date</code>
- <code>due_date</code>
- <code>days_overdue</code> — whole days between <code>due_date</code> and <code>returned_date</code>, as a positive integer

Include only returned loans where <code>returned_date &gt; due_date</code>. Sort by <code>days_overdue</code> descending, then <code>loan_id</code> ascending.

The starter subtracts two text dates directly. SQLite converts text to numbers for arithmetic, so it reports 0 days for every row.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT loan_id, loan_date, due_date,\n  returned_date - due_date AS days_overdue\nFROM loans\nWHERE returned_date > due_date\nORDER BY days_overdue DESC, loan_id ASC;",
        solution:
          "SELECT loan_id, loan_date, due_date,\n  CAST(julianday(returned_date) - julianday(due_date) AS INTEGER) AS days_overdue\nFROM loans\nWHERE returned_date > due_date\nORDER BY days_overdue DESC, loan_id ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Convert both dates to day numbers with julianday(), subtract them, and CAST the result to INTEGER.",
          "Use CAST(julianday(returned_date) - julianday(due_date) AS INTEGER) AS days_overdue.",
        ],
        explanation:
          "Six loans were returned late: loan 14 is 6 days late, loan 5 is 5 days late, loan 2 is 3 days late, and loans 9, 12, and 20 are 2 days late. In PostgreSQL the same idea could be written as returned_date - due_date using real date types.",
      },
    ),
    sqlStep(
      "s2",
      "Monthly loan counts in SQLite",
      `
The starter uses PostgreSQL's <code>DATE_TRUNC</code>, which does not exist in SQLite. Rewrite it for SQLite so it returns:

- <code>month</code> — the loan month as <code>YYYY-MM</code>
- <code>loans</code> — number of loans in that month
- <code>unique_members</code> — number of distinct members who borrowed in that month

Sort by <code>month</code> ascending. You can use <code>substr(loan_date, 1, 7)</code> or <code>strftime('%Y-%m', loan_date)</code>.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT DATE_TRUNC('month', loan_date) AS month,\n  COUNT(*) AS loans,\n  COUNT(DISTINCT member_id) AS unique_members\nFROM loans\nGROUP BY DATE_TRUNC('month', loan_date)\nORDER BY month;",
        solution:
          "SELECT substr(loan_date, 1, 7) AS month,\n  COUNT(*) AS loans,\n  COUNT(DISTINCT member_id) AS unique_members\nFROM loans\nGROUP BY substr(loan_date, 1, 7)\nORDER BY month;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Replace DATE_TRUNC('month', loan_date) with substr(loan_date, 1, 7) everywhere it appears, including GROUP BY and ORDER BY.",
          "Alternatively use strftime('%Y-%m', loan_date) as the month expression.",
        ],
        explanation:
          "April 2025: 10 loans from 9 unique members. May 2025: 7 loans from 7 unique members. June 2025: 3 loans from 3 unique members. Translating the dialect-specific date expression is usually the only change needed—the grouping and aggregation logic stays the same.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "Which way of converting the text <code>'42'</code> into an integer is most portable across SQL databases?",
      ["'42'::INTEGER", "CAST('42' AS INTEGER)", "INT('42')", "TO_INTEGER('42')"],
      1,
      "Correct. CAST(expression AS type) is standard SQL and works in SQLite, PostgreSQL, MySQL, SQL Server, DuckDB, and warehouses. The :: shorthand works in PostgreSQL and some others but not SQLite or SQL Server.",
      "Which syntax appears in the SQL standard and works in SQLite as well as PostgreSQL?",
    ),
  ],
};

export const unit6Lessons: Lesson[] = [lesson61, lesson62];

export const unit6Project: Project = {
  id: "p6",
  unitId: "unit-6",
  slug: "riverbend-library-local-audit",
  title: "Riverbend Library Local Audit",
  summary: "Run the Riverbend Library workflows you would perform with a real SQLite file and CSV imports.",
  overview: `
You are moving the Riverbend Library practice database onto your own machine. The tasks below mirror the real workflow: inspect the schema, create an import audit log, record loaded CSVs, and produce an overdue report using SQLite date math.

Each task still runs automatically in this app against the same schema you would get from the downloadable files, so you can check your SQL immediately.

### Download the practice files

- [library.sql](/datasets/library.sql) — creates the full schema and inserts sample data
- [members.csv](/datasets/members.csv) — 10 members for CSV import practice
- [books.csv](/datasets/books.csv) — 12 books for CSV import practice
- [loans.csv](/datasets/loans.csv) — 20 loans for CSV import practice

Suggested local session:

<code>sqlite3 practice.db</code> → <code>.read library.sql</code> → <code>.tables</code> → <code>.quit</code>

To practice CSV import separately, create an empty <code>import_practice.db</code>, create a table whose columns match the CSV, then run <code>.import --skip 1 members.csv members</code> and verify with <code>SELECT COUNT(*) FROM members;</code>.

### Tips

- Use <code>pragma_table_info('table_name')</code> to inspect columns with SQL.
- SQLite stores dates as ISO text; use <code>julianday()</code> for day differences and <code>substr()</code> or <code>strftime()</code> for months.
`,
  minutes: 40,
  difficulty: "Guided",
  skills: ["SQLite CLI", "PRAGMA table_info", "CSV import", "date math", "dialects"],
  tasks: [
    sqlStep(
      "t1",
      "Build a table inventory",
      `
Before touching any data, document the database. Return each user table's <code>table_name</code> and its number of columns as <code>column_count</code>, sorted by table name A–Z.

Exclude SQLite's internal tables. Join <code>sqlite_master</code> to the table-valued pragma <code>pragma_table_info</code>. The starter only lists table names with no column counts.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT name AS table_name, 0 AS column_count\nFROM sqlite_master\nWHERE type = 'table' AND name NOT LIKE 'sqlite_%'\nORDER BY name;",
        solution:
          "SELECT m.name AS table_name, COUNT(p.name) AS column_count\nFROM sqlite_master m\nJOIN pragma_table_info(m.name) p\nWHERE m.type = 'table'\n  AND m.name NOT LIKE 'sqlite_%'\nGROUP BY m.name\nORDER BY m.name;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Join sqlite_master m to pragma_table_info(m.name) p. This table-valued pragma accepts the table name from each outer row.",
          "Group by m.name and use COUNT(p.name) AS column_count, keeping the type filter and ORDER BY m.name.",
        ],
        explanation:
          "authors has 3 columns, books 6, loans 7, and members 6. This same pattern works anytime you need to audit a schema before importing data.",
      },
    ),
    sqlStep(
      "t2",
      "Find optional columns before importing",
      `
A CSV import can leave a column NULL if its value is blank. Before loading files, list every **optional** column in <code>loans</code>—columns that are neither part of the primary key nor marked NOT NULL.

Return <code>name</code> and <code>type</code> for those columns, in table-definition order. The starter forgets to exclude the primary key, which is not marked NOT NULL in SQLite's pragma output but still cannot be NULL.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT name, type\nFROM pragma_table_info('loans')\nWHERE \"notnull\" = 0\nORDER BY cid;",
        solution:
          "SELECT name, type\nFROM pragma_table_info('loans')\nWHERE \"notnull\" = 0\n  AND pk = 0\nORDER BY cid;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add AND pk = 0 so the primary key column is excluded.",
          "loan_id has pk = 1. returned_date is the only non-key column with notnull = 0.",
        ],
        explanation:
          "Only <code>returned_date</code> (TEXT) is truly optional. loan_id shows notnull = 0 in SQLite because it is an INTEGER PRIMARY KEY, but pk = 1 tells you it is the row identifier. Checking both flags prevents wrong assumptions during imports.",
      },
    ),
    sqlStep(
      "t3",
      "Create the import audit table",
      `
Create a table named <code>import_log</code> with these exact columns:

| Column | Definition |
|---|---|
| <code>log_id</code> | <code>INTEGER PRIMARY KEY</code> |
| <code>table_name</code> | <code>TEXT NOT NULL</code> |
| <code>row_count</code> | <code>INTEGER NOT NULL CHECK (row_count &gt;= 0)</code> |
| <code>imported_on</code> | <code>TEXT NOT NULL DEFAULT '2025-06-10'</code> |

The check inspects the schema via <code>pragma_table_info('import_log')</code>.
`,
      {
        setup: "SELECT 1;",
        starter:
          "CREATE TABLE import_log (\n  log_id INTEGER PRIMARY KEY,\n  table_name TEXT,\n  row_count INTEGER,\n  imported_on TEXT\n);",
        solution:
          "CREATE TABLE import_log (\n  log_id INTEGER PRIMARY KEY,\n  table_name TEXT NOT NULL,\n  row_count INTEGER NOT NULL CHECK (row_count >= 0),\n  imported_on TEXT NOT NULL DEFAULT '2025-06-10'\n);",
        check:
          "SELECT name, type, \"notnull\", dflt_value, pk\nFROM pragma_table_info('import_log')\nORDER BY cid;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add NOT NULL to each of table_name, row_count, and imported_on.",
          "row_count needs CHECK (row_count >= 0); imported_on needs DEFAULT '2025-06-10' (keep the single quotes).",
        ],
        explanation:
          "The audit table now enforces complete rows, rejects negative counts, and defaults the import date. In a real workflow you would run this CREATE TABLE before the first import.",
      },
    ),
    sqlStep(
      "t4",
      "Record the loaded CSV files",
      `
The <code>import_log</code> table is ready. Insert exactly these three audit records, in this order, letting <code>log_id</code> generate automatically and using the default import date (<code>2025-06-10</code>):

| table_name | row_count |
|---|---:|
| members | 10 |
| books | 12 |
| loans | 20 |

The starter records the wrong count and only inserts one row. Your insert is checked against the contents of <code>import_log</code>.
`,
      {
        setup: `
CREATE TABLE import_log (
  log_id INTEGER PRIMARY KEY,
  table_name TEXT NOT NULL,
  row_count INTEGER NOT NULL CHECK (row_count >= 0),
  imported_on TEXT NOT NULL DEFAULT '2025-06-10'
);
`,
        starter:
          "INSERT INTO import_log (table_name, row_count)\nVALUES ('members', 11);",
        solution:
          "INSERT INTO import_log (table_name, row_count)\nVALUES\n  ('members', 10),\n  ('books', 12),\n  ('loans', 20);",
        check:
          "SELECT table_name, row_count, imported_on\nFROM import_log\nORDER BY log_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Omit imported_on so its DEFAULT value is used; log_id is generated automatically too.",
          "Use one INSERT with three value tuples: ('members', 10), ('books', 12), ('loans', 20).",
        ],
        explanation:
          "Three audit rows were added with generated IDs, verified row counts, and the default date. After every real import, a row like these gives you a lightweight data-load history.",
      },
    ),
    sqlStep(
      "t5",
      "Overdue report as of June 10, 2025",
      `
It is June 10, 2025. Produce a follow-up list of **unreturned loans that are already past due** as of that date (<code>returned_date IS NULL</code> and <code>due_date &lt; '2025-06-10'</code>).

Return:

- <code>loan_id</code>
- <code>member</code> — the member's <code>full_name</code>
- <code>book</code> — the book's <code>title</code>
- <code>days_overdue</code> — whole days from <code>due_date</code> to <code>2025-06-10</code>, as a positive integer

Sort by <code>days_overdue</code> descending, then <code>loan_id</code> ascending.

The starter includes every unreturned loan (even one not due yet) and uses the wrong reference date for <code>days_overdue</code>.
`,
      {
        setup: LIBRARY_SETUP,
        starter:
          "SELECT l.loan_id,\n  m.full_name AS member,\n  b.title AS book,\n  CAST(julianday(l.due_date) - julianday('2025-06-10') AS INTEGER) AS days_overdue\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nJOIN books b ON b.book_id = l.book_id\nWHERE l.returned_date IS NULL\nORDER BY days_overdue DESC, l.loan_id ASC;",
        solution:
          "SELECT l.loan_id,\n  m.full_name AS member,\n  b.title AS book,\n  CAST(julianday('2025-06-10') - julianday(l.due_date) AS INTEGER) AS days_overdue\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nJOIN books b ON b.book_id = l.book_id\nWHERE l.returned_date IS NULL\n  AND l.due_date < '2025-06-10'\nORDER BY days_overdue DESC, l.loan_id ASC;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add AND l.due_date < '2025-06-10' so loans not yet due are excluded.",
          "Reverse the subtraction: julianday('2025-06-10') - julianday(l.due_date), then CAST to INTEGER.",
        ],
        explanation:
          "Four unreturned loans are overdue as of June 10: loan 7 for Gavin Liu (42 days), loan 10 for Idris Bello (33 days), loan 15 for Devon Reed (13 days), and loan 17 for Amara Okafor (2 days). Loan 19 is unreturned but not due until June 17, so it stays off the list.",
      },
    ),
  ],
};
