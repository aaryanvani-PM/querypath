/**
 * Generates the downloadable practice files for the Riverbend Library dataset.
 * Run with: npm run export:datasets
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getNodeSql } from "../lib/sql/node";
import { LIBRARY_SETUP } from "../content/datasets";

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

async function main() {
  const outDir = path.join(process.cwd(), "public", "datasets");
  mkdirSync(outDir, { recursive: true });

  writeFileSync(path.join(outDir, "library.sql"), `${LIBRARY_SETUP.trim()}\n`, "utf8");

  const SQL = await getNodeSql();
  const db = new SQL.Database();
  db.run(LIBRARY_SETUP);
  try {
    const tables: Array<{ file: string; table: string }> = [
      { file: "members.csv", table: "members" },
      { file: "books.csv", table: "books" },
      { file: "loans.csv", table: "loans" },
    ];
    for (const { file, table } of tables) {
      const result = db.exec(`SELECT * FROM ${table}`);
      const columns = result[0]?.columns ?? [];
      const rows = result[0]?.values ?? [];
      const lines = [
        columns.join(","),
        ...rows.map((row) => row.map(csvCell).join(",")),
      ];
      writeFileSync(path.join(outDir, file), `${lines.join("\n")}\n`, "utf8");
      console.log(`${file}: ${rows.length} rows`);
    }
  } finally {
    db.close();
  }

  const readme = `# Riverbend Library practice files

These files accompany QueryPath Unit 6, "SQL Beyond the Browser". They match the
Riverbend Library database used in the lessons and project.

| File | Contents |
|---|---|
| \`library.sql\` | Full SQLite schema (\`authors\`, \`books\`, \`members\`, \`loans\`) and sample data |
| \`members.csv\` | 10 members |
| \`books.csv\` | 12 books |
| \`loans.csv\` | 20 loans (\`returned_date\` is blank for loans still out) |

Requires the \`sqlite3\` command-line tool.

## Load the database

\`\`\`sh
sqlite3 practice.db
\`\`\`

Then inside the SQLite prompt:

\`\`\`sql
.read library.sql
.tables
SELECT COUNT(*) FROM loans;
.quit
\`\`\`

## Practice CSV imports

Start a separate empty database and import one file at a time. The CSV header
must match the table columns, so create the table first.

\`\`\`sh
sqlite3 import_practice.db
\`\`\`

\`\`\`sql
CREATE TABLE members (
  member_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  joined_on TEXT NOT NULL,
  city TEXT NOT NULL,
  membership_type TEXT NOT NULL
);
.mode csv
.import --skip 1 members.csv members
SELECT COUNT(*) FROM members;
\`\`\`

Repeat the same pattern for \`books.csv\` and \`loans.csv\`. Blank fields such as
\`returned_date\` are imported as \`NULL\`.
`;

  writeFileSync(path.join(outDir, "README.md"), readme, "utf8");
  console.log("Wrote public/datasets/library.sql, members.csv, books.csv, loans.csv, README.md");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
