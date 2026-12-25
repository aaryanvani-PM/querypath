import { choiceStep, readStep, sqlStep } from "@/lib/content/helpers";
import type { Lesson, Project, Quiz, Unit } from "@/lib/content/types";
import { BOOKSTORE_SETUP } from "../datasets";

export const unit1: Unit = {
  id: "unit-1",
  number: 1,
  slug: "getting-started-with-sql",
  title: "Getting Started with SQL",
  tagline: "Learn how relational databases are organized and build your own tables.",
  description:
    "Start with the mental model behind every database: tables, rows, columns, keys, and constraints. Then create, fill, update, and clean up your own tables.",
  icon: "database",
  accent: "lime",
  lessonIds: ["u1-l1", "u1-l2", "u1-l3"],
  projectId: "p1",
  quizId: "q1",
};

const lesson11: Lesson = {
  id: "u1-l1",
  unitId: "unit-1",
  slug: "databases-tables-and-keys",
  number: "1.1",
  title: "Databases, Tables & Keys",
  summary: "Understand relational databases, rows, columns, primary keys, and foreign keys.",
  minutes: 18,
  objectives: [
    "Explain what a relational database and a table are",
    "Identify primary keys and foreign keys",
    "Understand what NULL represents",
    "Retrieve specific columns from a table",
  ],
  steps: [
    readStep(
      "r1",
      "What is a relational database?",
      `
A **relational database** stores data in tables and describes how those tables relate to one another. Most companies still keep their core business data—customers, orders, payments, employees—in relational databases, and **SQL** (Structured Query Language) is how we talk to them.

A **table** is a grid of data:

- **Columns** define the kind of information being stored, such as <code>title</code> or <code>price</code>.
- **Rows** are individual records, such as one book in a catalog.
- A **query** is a question we ask the database. The most common question is <code>SELECT</code>, which retrieves data.

Here is a tiny table called <code>books</code>:

| book_id | title | genre | price |
|---:|---|---|---:|
| 1 | The Quiet Algorithm | Technology | 24.00 |
| 2 | Salt & Circuit | Fiction | 16.50 |
| 3 | Maps of Small Things | Essays | 18.00 |

You describe the columns you want, and SQL returns a **result set**—another table with only the rows and columns that answer your question.
`,
      {
        example: {
          title: "Choose two columns from the books table",
          sql: "SELECT title, genre\nFROM books;",
          caption:
            "The result contains one row per book, with only the title and genre columns.",
        },
      },
    ),
    readStep(
      "r2",
      "Keys, relationships, and NULL",
      `
### Primary keys

Every table should have a way to identify each row uniquely. That is the job of a **primary key**. In our bookstore, <code>books.book_id</code> is the primary key. Primary keys are unique and cannot be <code>NULL</code>.

### Foreign keys

A **foreign key** is a column that points to a primary key in another table. The <code>books</code> table has an <code>author_id</code> column that references <code>authors.author_id</code>. That single value connects each book to its author without repeating the author's name and country on every book row.

This is the heart of relational design: store each fact once, then connect facts with keys.

### NULL means unknown

<code>NULL</code> represents a missing or unknown value. It is **not** zero and it is **not** an empty string. For example, a book published before its year was recorded might have <code>published_year = NULL</code>. Later you will learn that <code>NULL</code> needs special handling with operators such as <code>IS NULL</code> rather than <code>= NULL</code>.

> **Rule of thumb:** a primary key identifies a row, a foreign key connects rows, and <code>NULL</code> marks a value we do not know.
`,
      {
        callout: {
          tone: "tip",
          title: "Reading table names",
          body: "We often write table.column, like books.price, to make it clear which table a column comes from. This becomes essential when queries involve several tables.",
        },
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "In the <code>books</code> table, <code>author_id</code> references <code>authors.author_id</code>. What role does <code>author_id</code> play inside <code>books</code>?",
      ["Its primary key", "A foreign key", "A NULL constraint", "A result set"],
      1,
      "Correct. <code>books.author_id</code> is a foreign key: it points to the primary key of the <code>authors</code> table and creates a relationship between the two tables.",
      "Which column is unique to each row, and which column points somewhere else?",
    ),
    sqlStep(
      "s1",
      "Explore the bookstore",
      `
The <code>books</code> table contains 10 books. Write a query that returns **three columns**—<code>title</code>, <code>genre</code>, and <code>price</code>—for every book.

The order of the rows does not matter for this exercise.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter: "SELECT *\nFROM books;",
        solution: "SELECT title, genre, price\nFROM books;",
        compareColumns: true,
        hints: [
          "The starter uses <code>*</code>, which returns every column. Replace the star with the column names you want.",
          "List the columns after SELECT, separated by commas, and keep the FROM books clause.",
        ],
        explanation:
          "<code>SELECT title, genre, price FROM books;</code> projects only those three columns from the books table. Asking for exactly the columns you need keeps results readable and reduces unnecessary work.",
      },
    ),
  ],
};

const lesson12: Lesson = {
  id: "u1-l2",
  unitId: "unit-1",
  slug: "creating-tables",
  number: "1.2",
  title: "Creating Tables",
  summary: "Design a table with sensible data types, defaults, and constraints.",
  minutes: 20,
  objectives: [
    "Create a table with CREATE TABLE",
    "Choose appropriate SQLite data types",
    "Apply NOT NULL, UNIQUE, DEFAULT, and CHECK constraints",
    "Insert rows and verify the result",
  ],
  steps: [
    readStep(
      "r1",
      "Designing a table",
      `
Tables are created with <code>CREATE TABLE</code>. Each column gets a **name**, a **data type**, and optionally one or more **constraints** that protect data quality.

SQLite has five common type names:

| Type | Stores | Example |
|---|---|---|
| <code>INTEGER</code> | Whole numbers | 42, -7, 2025 |
| <code>REAL</code> | Decimal numbers | 24.50, 3.14 |
| <code>TEXT</code> | Text strings | 'Fiction', 'Portland' |
| <code>NUMERIC</code> | Numbers with flexible precision | 10.5 |
| <code>BLOB</code> | Raw binary data | an image file |

Constraints are rules the database enforces on every change:

- <code>PRIMARY KEY</code> uniquely identifies each row.
- <code>NOT NULL</code> requires a value.
- <code>UNIQUE</code> forbids duplicate values in a column.
- <code>DEFAULT</code> supplies a value when none is given.
- <code>CHECK</code> validates a row against an expression.

Constraints are valuable because they keep bad data out even when an application has a bug.
`,
      {
        example: {
          title: "A small reading list table",
          sql: "CREATE TABLE reading_list (\n  item_id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  priority INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),\n  finished INTEGER NOT NULL DEFAULT 0\n);",
          practice: false,
          caption:
            "priority defaults to 3 and must stay between 1 and 5. finished is stored as 0 (not yet) or 1 (done), a common SQLite pattern for booleans.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Create your reading list",
      `
Create a table named <code>reading_list</code> with these exact columns:

1. <code>item_id</code> — <code>INTEGER</code>, primary key
2. <code>title</code> — <code>TEXT</code>, required (<code>NOT NULL</code>)
3. <code>priority</code> — <code>INTEGER</code>, required, default <code>3</code>, and must satisfy <code>CHECK (priority BETWEEN 1 AND 5)</code>
4. <code>finished</code> — <code>INTEGER</code>, required, default <code>0</code>

The starter only creates a placeholder column. Replace it with the full table definition.
`,
      {
        setup: "SELECT 1;",
        starter: "CREATE TABLE reading_list (\n  item_id INTEGER\n);",
        solution:
          "CREATE TABLE reading_list (\n  item_id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  priority INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),\n  finished INTEGER NOT NULL DEFAULT 0\n);",
        check:
          "SELECT name, type, \"notnull\", dflt_value, pk\nFROM pragma_table_info('reading_list')\nORDER BY cid;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Column definitions go inside the parentheses, separated by commas. Put PRIMARY KEY right after the item_id type.",
          "Add NOT NULL to title, priority, and finished. Use DEFAULT 3 CHECK (priority BETWEEN 1 AND 5) for priority and DEFAULT 0 for finished.",
        ],
        explanation:
          "The table definition captures both structure and business rules. Because defaults exist, an insert that only supplies a title still produces a valid row with priority 3 and finished 0.",
      },
    ),
    sqlStep(
      "s2",
      "Fill the reading list",
      `
The <code>reading_list</code> table is ready. Insert **two rows**:

| title | priority | finished |
|---|---:|---:|
| SQL for Everyday Analysis | 1 | 1 |
| Database Design Basics | 2 | 0 |

Let SQLite generate <code>item_id</code> for each row, and return all rows ordered by <code>item_id</code> only if you want to inspect them—your insert will be checked against the table contents.
`,
      {
        setup: `
CREATE TABLE reading_list (
  item_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  finished INTEGER NOT NULL DEFAULT 0
);
`,
        starter:
          "INSERT INTO reading_list (title)\nVALUES ('SQL for Everyday Analysis');",
        solution:
          "INSERT INTO reading_list (title, priority, finished)\nVALUES\n  ('SQL for Everyday Analysis', 1, 1),\n  ('Database Design Basics', 2, 0);",
        check:
          "SELECT title, priority, finished\nFROM reading_list\nORDER BY item_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "List the columns you are supplying in parentheses after the table name, then VALUES with one parenthesized row per record.",
          "One INSERT statement can add both rows: separate the two value tuples with a comma.",
        ],
        explanation:
          "Supplying title, priority, and finished explicitly sets every value. item_id is omitted, so SQLite assigns the next integer primary key automatically. The starter only inserted one incomplete row.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "A <code>members</code> table already uses <code>member_id</code> as its primary key. Which constraint is the best fit to prevent two members from registering the same email address?",
      ["CHECK", "DEFAULT", "UNIQUE", "NOT NULL"],
      2,
      "Correct. <code>UNIQUE</code> forbids duplicate non-NULL values in the email column while still allowing member_id to be the primary key.",
      "You want no two rows to share the same value. Which constraint enforces uniqueness without becoming the row identifier?",
    ),
  ],
};

const lesson13: Lesson = {
  id: "u1-l3",
  unitId: "unit-1",
  slug: "inserting-updating-deleting-rows",
  number: "1.3",
  title: "Inserting, Updating & Deleting Rows",
  summary: "Add, modify, and remove data—while always protecting yourself with WHERE.",
  minutes: 22,
  objectives: [
    "Insert rows with INSERT INTO",
    "Update specific rows with UPDATE ... WHERE",
    "Delete specific rows with DELETE FROM ... WHERE",
    "Explain the difference between DELETE and DROP TABLE",
  ],
  steps: [
    readStep(
      "r1",
      "Changing data safely",
      `
So far we have only read data. SQL also lets us change it:

- <code>INSERT INTO table (columns) VALUES (...);</code> adds new rows.
- <code>UPDATE table SET column = value WHERE condition;</code> changes existing rows.
- <code>DELETE FROM table WHERE condition;</code> removes rows.

The <code>WHERE</code> clause is what makes UPDATE and DELETE safe. Without it, **every row in the table is affected**. Reading the WHERE clause before running a write is a habit worth building now.

A useful workflow is:

1. Run a <code>SELECT</code> with the same <code>WHERE</code> clause to preview which rows will change.
2. Run the <code>UPDATE</code> or <code>DELETE</code>.
3. Run a <code>SELECT</code> again to verify the result.

> **Careful:** <code>DELETE FROM orders;</code> removes every row but keeps the table. <code>DROP TABLE orders;</code> removes the table itself. They are very different operations.
`,
      {
        example: {
          title: "Update one book by its primary key",
          sql: "UPDATE books\nSET price = 17.50, published_year = 2025\nWHERE book_id = 10;",
          practice: false,
          caption:
            "Targeting a primary key guarantees that at most one row is changed.",
        },
      },
    ),
    sqlStep(
      "s1",
      "Add two members",
      `
A new table called <code>library_members</code> has been created for you. Insert these two members:

| name | city | joined_on |
|---|---|---|
| Nora Fields | Portland | 2025-06-01 |
| Malik Hassan | Austin | 2025-06-03 |

The <code>member_id</code> column is generated automatically. The starter only inserts a partial first row, so replace it with a complete insert.
`,
      {
        setup: `
CREATE TABLE library_members (
  member_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  joined_on TEXT NOT NULL
);
`,
        starter:
          "INSERT INTO library_members (name, city)\nVALUES ('Nora Fields', 'Portland');",
        solution:
          "INSERT INTO library_members (name, city, joined_on)\nVALUES\n  ('Nora Fields', 'Portland', '2025-06-01'),\n  ('Malik Hassan', 'Austin', '2025-06-03');",
        check:
          "SELECT name, city, joined_on\nFROM library_members\nORDER BY member_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "joined_on is NOT NULL, so every inserted row needs a value for it.",
          "Use one INSERT with two value tuples, separated by a comma.",
        ],
        explanation:
          "The corrected INSERT supplies all required columns for both rows. Dates are stored as ISO-formatted text (YYYY-MM-DD), which sorts correctly and works with SQLite's date functions.",
      },
    ),
    sqlStep(
      "s2",
      "Fix a pricing update",
      `
A staff member tried to update the book **Tiny Habitats** to a price of <code>17.50</code> and a <code>published_year</code> of <code>2025</code>—but forgot the <code>WHERE</code> clause, which would overwrite every book in the table.

Rewrite the <code>UPDATE</code> so it changes **only** that book. The verification checks the entire books table, so any accidental change to another row will be caught.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter:
          "UPDATE books\nSET price = 17.50,\n    published_year = 2025;",
        solution:
          "UPDATE books\nSET price = 17.50,\n    published_year = 2025\nWHERE title = 'Tiny Habitats';",
        check:
          "SELECT book_id, title, price, published_year\nFROM books\nORDER BY book_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Add a WHERE clause that identifies the single book. You can filter by its title, book_id (10), or both.",
          "In SQLite, text values use single quotes: WHERE title = 'Tiny Habitats'. Remember the semicolon at the end.",
        ],
        explanation:
          "With <code>WHERE title = 'Tiny Habitats'</code>, only the intended row changes. The starter was dangerous precisely because it had no filter: all ten books would have received the same price and year.",
      },
    ),
    sqlStep(
      "s3",
      "Clean up old orders",
      `
Before migrating to a new ordering system, Readwell Bookstore wants to remove all orders placed **before February 1, 2025** (that is, <code>order_date &lt; '2025-02-01'</code>). Orders on or after that date must stay.

The verification compares the remaining rows in <code>orders</code>.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter: "DELETE FROM orders\nWHERE order_date = '2025-01-01';",
        solution: "DELETE FROM orders\nWHERE order_date < '2025-02-01';",
        check:
          "SELECT order_id, book_id, quantity, order_date\nFROM orders\nORDER BY order_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter uses = and a date no order has. You need every date earlier than 2025-02-01.",
          "Use the < comparison operator with the date string '2025-02-01'. ISO dates compare in chronological order.",
        ],
        explanation:
          "Because ISO dates are stored as YYYY-MM-DD text, <code>order_date &lt; '2025-02-01'</code> correctly matches January 2025 orders. Orders from February onward remain untouched.",
      },
    ),
    choiceStep(
      "c1",
      "Check your understanding",
      "You want to remove every row from <code>orders</code> but keep the empty table so new orders can still be inserted. Which statement should you use?",
      [
        "DROP TABLE orders;",
        "DELETE FROM orders;",
        "UPDATE orders SET order_id = NULL;",
        "SELECT * FROM orders;",
      ],
      1,
      "Correct. <code>DELETE FROM orders;</code> removes all rows while keeping the table structure. <code>DROP TABLE</code> would destroy the table itself.",
      "One of these statements deletes data only, while another deletes the table definition too.",
    ),
  ],
};

export const unit1Lessons: Lesson[] = [lesson11, lesson12, lesson13];

export const unit1Project: Project = {
  id: "p1",
  unitId: "unit-1",
  slug: "readwell-bookstore-database",
  title: "Readwell Bookstore Database",
  summary: "Build and maintain the member and catalog tables for an independent bookstore.",
  overview: `
Readwell Bookstore is moving its paper records into a small relational database. The <code>authors</code>, <code>books</code>, and <code>orders</code> tables already exist. Your job is to add a members table, register the first members, add a new book with its first order, and make two safe catalog updates.

### What you will practice

- Writing a <code>CREATE TABLE</code> statement with primary keys, required fields, defaults, and uniqueness
- Inserting multiple rows
- Updating prices for one genre only
- Deleting records before a cutoff date

Each task runs on a fresh copy of the relevant database, so you can retry any task without affecting the others.
`,
  minutes: 35,
  difficulty: "Guided",
  skills: ["CREATE TABLE", "INSERT", "UPDATE", "DELETE", "constraints"],
  tasks: [
    sqlStep(
      "t1",
      "Create the members table",
      `
Create a table named <code>members</code> with these columns:

| Column | Definition |
|---|---|
| <code>member_id</code> | <code>INTEGER PRIMARY KEY</code> |
| <code>name</code> | <code>TEXT NOT NULL</code> |
| <code>email</code> | <code>TEXT NOT NULL UNIQUE</code> |
| <code>joined_on</code> | <code>TEXT NOT NULL</code> |
| <code>city</code> | <code>TEXT NOT NULL</code> |
| <code>active</code> | <code>INTEGER NOT NULL DEFAULT 1</code> |
`,
      {
        setup: "SELECT 1;",
        starter: "CREATE TABLE members (\n  member_id INTEGER PRIMARY KEY\n);",
        solution:
          "CREATE TABLE members (\n  member_id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL,\n  email TEXT NOT NULL UNIQUE,\n  joined_on TEXT NOT NULL,\n  city TEXT NOT NULL,\n  active INTEGER NOT NULL DEFAULT 1\n);",
        check:
          "SELECT name, type, \"notnull\", dflt_value, pk\nFROM pragma_table_info('members')\nORDER BY cid;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Keep the columns in the order shown in the table; the schema check verifies column order.",
          "The email column needs both NOT NULL and UNIQUE. The active column needs NOT NULL and DEFAULT 1.",
        ],
        explanation:
          "The members table now enforces unique emails, requires every important field, and defaults new members to active.",
      },
    ),
    sqlStep(
      "t2",
      "Register the first three members",
      `
The <code>members</code> table exists. Insert exactly these three rows, including their <code>member_id</code> values:

| member_id | name | email | joined_on | city | active |
|---:|---|---|---|---|---:|
| 1 | Nora Fields | nora@readwell.example | 2025-06-01 | Portland | 1 |
| 2 | Malik Hassan | malik@readwell.example | 2025-06-03 | Austin | 1 |
| 3 | June Park | june@readwell.example | 2025-06-05 | Seattle | 0 |

The starter only inserts a partial first row. Replace it with a complete multi-row insert.
`,
      {
        setup: `
CREATE TABLE members (
  member_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  joined_on TEXT NOT NULL,
  city TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
`,
        starter:
          "INSERT INTO members (name, email)\nVALUES ('Nora Fields', 'nora@readwell.example');",
        solution:
          "INSERT INTO members (member_id, name, email, joined_on, city, active)\nVALUES\n  (1, 'Nora Fields', 'nora@readwell.example', '2025-06-01', 'Portland', 1),\n  (2, 'Malik Hassan', 'malik@readwell.example', '2025-06-03', 'Austin', 1),\n  (3, 'June Park', 'june@readwell.example', '2025-06-05', 'Seattle', 0);",
        check:
          "SELECT member_id, name, email, joined_on, city, active\nFROM members\nORDER BY member_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "Because member_id is an INTEGER PRIMARY KEY and is not auto-generated when you supply it, include it in the column list.",
          "Join all six column names with commas, then provide three parenthesized value tuples separated by commas.",
        ],
        explanation:
          "All three rows match the requested data. Explicit primary keys are allowed in SQLite, and active is stored as 0 or 1.",
      },
    ),
    sqlStep(
      "t3",
      "Add a new arrival and its first order",
      `
A new book has arrived:

- Title: <code>The Art of Clear Thinking</code>
- Author: Elias Novak (<code>author_id = 4</code>)
- Genre: <code>Essays</code>
- Price: <code>21.00</code>
- Published year: <code>2025</code>

Insert the book, then add an order for **2 copies** placed on <code>2025-03-15</code>. The starter is only a comment—your SQL must do both inserts.

The <code>books</code> table is seeded with books 1–10, so your new book will receive <code>book_id = 11</code>. You may hardcode 11 or look it up by title with a subquery.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter: "-- Add the book, then add its first order.",
        solution:
          "INSERT INTO books (title, author_id, genre, price, published_year)\nVALUES ('The Art of Clear Thinking', 4, 'Essays', 21.00, 2025);\n\nINSERT INTO orders (book_id, quantity, order_date)\nVALUES (11, 2, '2025-03-15');",
        check:
          "SELECT b.title, a.name AS author, b.genre, b.price, b.published_year, o.quantity, o.order_date\nFROM books b\nJOIN authors a ON a.author_id = b.author_id\nJOIN orders o ON o.book_id = b.book_id\nWHERE b.title = 'The Art of Clear Thinking' AND o.order_date = '2025-03-15';",
        compareColumns: true,
        hints: [
          "First write INSERT INTO books (title, author_id, genre, price, published_year) VALUES (...).",
          "Then add INSERT INTO orders (book_id, quantity, order_date) VALUES (11, 2, '2025-03-15'). Separate the two statements with a semicolon.",
          "A safer alternative for the order is INSERT INTO orders (book_id, quantity, order_date) SELECT book_id, 2, '2025-03-15' FROM books WHERE title = 'The Art of Clear Thinking';",
        ],
        explanation:
          "Both rows were added and connected by book_id. Using a subquery to look up the generated book_id is a robust pattern when you do not want to assume the next integer value.",
      },
    ),
    sqlStep(
      "t4",
      "Raise Technology prices by 10%",
      `
Readwell is adjusting prices for its **Technology** books only. Increase the <code>price</code> of every book in the <code>Technology</code> genre by **10%**, rounding each new price to 2 decimal places.

Do not change any other genre. The check compares the entire books table, including titles and genres.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter: "UPDATE books\nSET price = price * 1.10;",
        solution:
          "UPDATE books\nSET price = ROUND(price * 1.10, 2)\nWHERE genre = 'Technology';",
        check:
          "SELECT book_id, title, genre, price\nFROM books\nORDER BY book_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter updates every genre. Add a WHERE clause restricting the change to genre = 'Technology'.",
          "Use ROUND(price * 1.10, 2) in the SET clause so floating-point results stay at two decimals.",
        ],
        explanation:
          "The WHERE clause limits the update to Technology titles, and ROUND keeps prices tidy. Always preview an UPDATE with a SELECT using the same WHERE clause if you are unsure how many rows it will touch.",
      },
    ),
    sqlStep(
      "t5",
      "Archive old orders",
      `
The bookstore is archiving orders placed before <code>2025-02-01</code>. Delete those orders from the <code>orders</code> table.

Orders on or after February 1, 2025 must remain. The verification checks all remaining orders.
`,
      {
        setup: BOOKSTORE_SETUP,
        starter: "DELETE FROM orders\nWHERE order_date <= '2025-01-15';",
        solution: "DELETE FROM orders\nWHERE order_date < '2025-02-01';",
        check:
          "SELECT order_id, book_id, quantity, order_date\nFROM orders\nORDER BY order_id;",
        compareColumns: true,
        orderMatters: true,
        hints: [
          "The starter stops at January 15, leaving later January orders behind.",
          "Delete rows where order_date is earlier than 2025-02-01. Do not delete any February or March orders.",
        ],
        explanation:
          "All January orders were removed and February–March orders remain. Notice that the cutoff is expressed in the WHERE clause, not as a LIMIT on how many rows to delete.",
      },
    ),
  ],
};

export const unit1Quiz: Quiz = {
  id: "q1",
  unitId: "unit-1",
  slug: "unit-1-fundamentals",
  title: "Unit 1 Quiz: SQL Fundamentals",
  description: "Check your grasp of relational tables, keys, constraints, and basic data changes.",
  minutes: 6,
  passPercent: 70,
  questions: [
    {
      id: "q1-1",
      prompt: "Which SQL statement is used to retrieve rows from a table?",
      options: ["GET ROWS", "SELECT", "OPEN", "FETCH TABLE"],
      correctIndex: 1,
      explanation: "SELECT asks the database for a result set of rows and columns.",
    },
    {
      id: "q1-2",
      prompt: "Which statement about a primary key is true?",
      options: [
        "It can contain duplicate values as long as they are not NULL",
        "It uniquely identifies each row and cannot be NULL",
        "It must be a TEXT column",
        "Every table must have exactly two primary keys",
      ],
      correctIndex: 1,
      explanation:
        "A primary key uniquely identifies rows and cannot contain NULL. A table has at most one primary key (which may span multiple columns).",
    },
    {
      id: "q1-3",
      prompt: "What does a foreign key do?",
      options: [
        "Encrypts sensitive columns",
        "Automatically sorts a table",
        "References a primary key in another table to create a relationship",
        "Deletes child rows when a parent row is updated",
      ],
      correctIndex: 2,
      explanation:
        "A foreign key points to a primary (or unique) key in another table, linking related rows.",
    },
    {
      id: "q1-4",
      prompt: "Which statement removes every row from <code>orders</code> but keeps the table itself?",
      options: [
        "DROP TABLE orders;",
        "DELETE FROM orders;",
        "REMOVE TABLE orders;",
        "UPDATE orders SET * = NULL;",
      ],
      correctIndex: 1,
      explanation:
        "DELETE FROM orders; removes all rows while keeping the table definition. DROP TABLE removes the table too.",
    },
    {
      id: "q1-5",
      prompt: "A book has <code>published_year = NULL</code>. What does that mean?",
      options: [
        "The book was published in year 0",
        "The published year is an empty string",
        "The published year is unknown or missing",
        "The book is unavailable for purchase",
      ],
      correctIndex: 2,
      explanation:
        "NULL represents an unknown or missing value. It is not the same as 0 or an empty string.",
    },
  ],
};
