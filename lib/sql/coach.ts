import type { SchemaInfo } from "./types";
import { levenshteinDistance, replaceSqlIdentifier } from "./query-plan";
import { quoteSqlIdentifier } from "./quote";

export type CoachFix = {
  /** Short button label such as "Use books". */
  label: string;
  /** Full SQL after applying the fix. */
  sql: string;
  /** One-line explanation of what the fix changes. */
  explanation: string;
};

export type SqlCoach = {
  title: string;
  detail: string;
  /** Raw SQLite message, always preserved for the error panel. */
  raw: string;
  tips: string[];
  fixes: CoachFix[];
};

export const SQLITE_FUNCTIONS = [
  "ABS",
  "AVG",
  "CAST",
  "CEIL",
  "CEILING",
  "COALESCE",
  "COUNT",
  "CUME_DIST",
  "DATE",
  "DATETIME",
  "DENSE_RANK",
  "FIRST_VALUE",
  "FLOOR",
  "GROUP_CONCAT",
  "IFNULL",
  "INSTR",
  "JULIANDAY",
  "LAG",
  "LAST_VALUE",
  "LEAD",
  "LENGTH",
  "LOWER",
  "LTRIM",
  "MAX",
  "MIN",
  "NTILE",
  "NULLIF",
  "PERCENT_RANK",
  "PRINTF",
  "RANK",
  "REPLACE",
  "ROUND",
  "ROW_NUMBER",
  "RTRIM",
  "STRFTIME",
  "SUBSTR",
  "SUM",
  "TOTAL",
  "TRIM",
  "TYPEOF",
  "UPPER",
] as const;

const SQL_KEYWORDS = [
  "SELECT",
  "FROM",
  "WHERE",
  "GROUP",
  "ORDER",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "JOIN",
  "LEFT",
  "RIGHT",
  "INNER",
  "OUTER",
  "FULL",
  "CROSS",
  "ON",
  "USING",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "CREATE",
  "TABLE",
  "VIEW",
  "INDEX",
  "TRIGGER",
  "DROP",
  "ALTER",
  "ADD",
  "COLUMN",
  "RENAME",
  "TO",
  "PRIMARY",
  "FOREIGN",
  "KEY",
  "REFERENCES",
  "UNIQUE",
  "CHECK",
  "DEFAULT",
  "NOT",
  "NULL",
  "AND",
  "OR",
  "IN",
  "IS",
  "LIKE",
  "GLOB",
  "BETWEEN",
  "EXISTS",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "AS",
  "DISTINCT",
  "UNION",
  "ALL",
  "INTERSECT",
  "EXCEPT",
  "WITH",
  "RECURSIVE",
  "ASC",
  "DESC",
  "BY",
  "CAST",
  "OVER",
  "PARTITION",
  "WINDOW",
  "FILTER",
  "RETURNING",
  "BEGIN",
  "COMMIT",
  "ROLLBACK",
  "PRAGMA",
  "EXPLAIN",
  "NULLS",
  "FIRST",
  "LAST",
] as const;

const SQL_KEYWORD_SET = new Set<string>(SQL_KEYWORDS.map((keyword) => keyword.toLowerCase()));

/**
 * Suggests a SQL keyword for a misspelled token reported by SQLite
 * (for example `near "SELEC": syntax error`). Returns null when the token is
 * already a keyword, is not a plain word, or the match would be ambiguous.
 */
function suggestKeyword(token: string): string | null {
  const needle = token.toLowerCase();
  if (!/^[a-z][a-z0-9_]*$/.test(needle) || needle.length < 3) return null;
  if (SQL_KEYWORD_SET.has(needle)) return null;

  const scored: { keyword: string; score: number }[] = [];
  for (const keyword of SQL_KEYWORDS) {
    const lower = keyword.toLowerCase();
    let score: number | null = null;
    if (lower.startsWith(needle)) {
      // A truncated keyword such as "SEL" or "SELEC".
      score = 0.5 + (lower.length - needle.length) * 0.01;
    } else if (lower.length >= 4 && needle.startsWith(lower) && needle.length - lower.length <= 1) {
      // A keyword with one extra trailing character.
      score = 0.75;
    } else if (lower.length >= 4) {
      // Ignore very short keywords (OR, ON, IN…) so fuzzy matches stay unambiguous.
      const distance = levenshteinDistance(needle, lower);
      if (distance <= 2) score = distance;
    }
    if (score !== null) scored.push({ keyword, score });
  }
  if (scored.length === 0) return null;
  scored.sort((a, b) => a.score - b.score || a.keyword.localeCompare(b.keyword));
  if (scored.length > 1 && scored[1].score === scored[0].score) return null;
  return scored[0].keyword;
}

function closestNames(target: string, candidates: string[], limit = 3): string[] {
  const needle = target.trim().toLowerCase();
  if (!needle) return [];
  const maxDistance = Math.max(1, Math.floor(needle.length / 2) + 1);
  const seen = new Set<string>();
  const matches: { name: string; distance: number; rank: number }[] = [];
  for (const candidate of candidates) {
    const lower = candidate.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const distance = levenshteinDistance(needle, lower);
    const prefixMatch =
      Math.min(needle.length, lower.length) >= 2 &&
      (lower.startsWith(needle) || needle.startsWith(lower));
    if (distance <= maxDistance || prefixMatch) {
      matches.push({ name: candidate, distance, rank: prefixMatch ? 0 : 1 });
    }
  }
  matches.sort(
    (a, b) => a.rank - b.rank || a.distance - b.distance || a.name.localeCompare(b.name),
  );
  return matches.slice(0, limit).map((match) => match.name);
}

function applyIdentifierFix(sql: string, wrong: string, right: string): string {
  const bare = replaceSqlIdentifier(sql, wrong, right);
  if (bare !== sql) return bare;
  const quotedWrong = quoteSqlIdentifier(wrong).toLowerCase();
  const lowerSql = sql.toLowerCase();
  const index = lowerSql.indexOf(quotedWrong);
  if (index >= 0) {
    return sql.slice(0, index) + quoteSqlIdentifier(right) + sql.slice(index + quotedWrong.length);
  }
  return sql;
}

function makeFix(
  sql: string,
  wrong: string,
  right: string,
  label: string,
  explanation: string,
): CoachFix | null {
  const next = applyIdentifierFix(sql, wrong, right);
  if (next === sql) return null;
  return { label, sql: next, explanation };
}

/** Resolves `alias.column` qualifiers to schema tables using FROM/JOIN aliases. */
function tablesForQualifier(
  sql: string,
  qualifier: string,
  schema: SchemaInfo,
): SchemaInfo["tables"] {
  const needle = qualifier.toLowerCase();
  const direct = schema.tables.filter((table) => table.name.toLowerCase() === needle);
  if (direct.length) return direct;

  const aliasPattern = /\b(?:FROM|JOIN)\s+("(?:[^"]|"")*"|[A-Za-z_][\w$]*)(?:\s+(?:AS\s+)?([A-Za-z_][\w$]*))?/gi;
  let match: RegExpExecArray | null;
  while ((match = aliasPattern.exec(sql)) !== null) {
    const tableName = match[1].replace(/^"|"$/g, "").replace(/""/g, '"');
    const alias = match[2]?.toLowerCase();
    if (alias && alias === needle) {
      const found = schema.tables.filter(
        (table) => table.name.toLowerCase() === tableName.toLowerCase(),
      );
      if (found.length) return found;
    }
  }
  return [];
}

function columnSuggestions(
  sql: string,
  wrongColumn: string,
  qualifier: string | null,
  tableName: string | null,
  schema: SchemaInfo | null | undefined,
): string[] {
  if (!schema || schema.tables.length === 0) return [];
  let scope: SchemaInfo["tables"] = schema.tables;
  if (tableName) {
    const exact = schema.tables.filter(
      (table) => table.name.toLowerCase() === tableName.toLowerCase(),
    );
    if (exact.length) scope = exact;
  } else if (qualifier) {
    const qualified = tablesForQualifier(sql, qualifier, schema);
    if (qualified.length) scope = qualified;
  }
  const candidates = scope.flatMap((table) => table.columns.map((column) => column.name));
  return closestNames(wrongColumn, candidates);
}

function qualifyFirstIdentifier(sql: string, column: string, qualifier: string): string {
  const pattern = /\b[A-Za-z_][A-Za-z0-9_$]*\b/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sql)) !== null) {
    if (match[0].toLowerCase() !== column.toLowerCase()) continue;
    const before = sql.slice(0, match.index).trimEnd();
    if (before.endsWith(".")) continue;
    return `${sql.slice(0, match.index)}${qualifier}.${match[0]}${sql.slice(match.index + match[0].length)}`;
  }
  return sql;
}

function finish(base: Omit<SqlCoach, "raw" | "fixes">, raw: string, fixes: (CoachFix | null)[]): SqlCoach {
  const seen = new Set<string>();
  const cleaned: CoachFix[] = [];
  for (const fix of fixes) {
    if (!fix || seen.has(fix.sql)) continue;
    seen.add(fix.sql);
    cleaned.push(fix);
  }
  return { ...base, raw, fixes: cleaned };
}

/**
 * Translates a raw SQLite error message into a friendly explanation with
 * schema-aware suggestions and optional one-click fixes.
 */
export function coachSqlError(
  rawError: string,
  sql: string,
  schema?: SchemaInfo | null,
): SqlCoach {
  const raw = rawError.trim();
  const tables = schema?.tables ?? [];
  const tableNames = tables.map((table) => table.name);

  // 1. Missing table.
  const missingTable = /no such table:\s*(?:[A-Za-z_][\w$]*\.)?([^\s"']+)/i.exec(raw);
  if (missingTable) {
    const wrong = missingTable[1];
    const suggestions = closestNames(wrong, tableNames, 3);
    const fixes = suggestions.map((name) =>
      makeFix(sql, wrong, name, `Use ${name}`, `Rewrites “${wrong}” to the table “${name}”.`),
    );
    return finish(
      {
        title: `No table named ${wrong}`,
        detail:
          suggestions.length > 0
            ? `SQLite couldn’t find a table called “${wrong}”. Closest match: ${suggestions.join(", ")}.`
            : tableNames.length > 0
              ? `SQLite couldn’t find a table called “${wrong}”. This dataset has: ${tableNames.join(", ")}.`
              : `SQLite couldn’t find a table called “${wrong}”. Check the spelling against the tables in the Data tab.`,
        tips: ["Table names come right after FROM or JOIN, and SQLite identifiers are case-insensitive."],
      },
      raw,
      fixes,
    );
  }

  // 2. Missing column (SELECT / WHERE / ORDER BY errors).
  const missingColumn = /no such column:\s*(.+)$/i.exec(raw);
  if (missingColumn) {
    const target = missingColumn[1].trim().replace(/^["'`]|["'`]$/g, "");
    const parts = target.split(".");
    const wrongColumn = parts[parts.length - 1].trim();
    const qualifier = parts.length > 1 ? parts[parts.length - 2].trim() : null;
    const suggestions = columnSuggestions(sql, wrongColumn, qualifier, null, schema);
    const fixes = suggestions.map((name) =>
      makeFix(
        sql,
        wrongColumn,
        name,
        `Use ${name}`,
        `Rewrites “${wrongColumn}” to the column “${name}”.`,
      ),
    );
    return finish(
      {
        title: `No column named ${wrongColumn}`,
        detail:
          suggestions.length > 0
            ? `“${wrongColumn}” isn’t a column here. Closest match: ${suggestions.join(", ")}.${qualifier ? ` (Looked in tables matching “${qualifier}”.)` : ""}`
            : `SQLite couldn’t find a column called “${wrongColumn}”. Open the Data tab to check the exact column names, and make sure the table supplying it is in FROM or JOIN.`,
        tips: [
          "Column names are exact: check spelling, underscores, and whether the column belongs to a joined table.",
        ],
      },
      raw,
      fixes,
    );
  }

  // 3. Missing column in an INSERT or UPDATE.
  const missingNamedColumn = /table\s+([^\s]+)\s+has no column named\s+([^\s]+)/i.exec(raw);
  if (missingNamedColumn) {
    const tableName = missingNamedColumn[1].replace(/["']/g, "");
    const wrongColumn = missingNamedColumn[2].replace(/["']/g, "");
    const suggestions = columnSuggestions(sql, wrongColumn, null, tableName, schema);
    const fixes = suggestions.map((name) =>
      makeFix(
        sql,
        wrongColumn,
        name,
        `Use ${name}`,
        `Rewrites “${wrongColumn}” to the column “${name}”.`,
      ),
    );
    const table = tables.find((item) => item.name.toLowerCase() === tableName.toLowerCase());
    const available = table?.columns.map((column) => column.name).join(", ");
    return finish(
      {
        title: `${tableName} has no column ${wrongColumn}`,
        detail:
          suggestions.length > 0
            ? `“${tableName}” doesn’t have a column called “${wrongColumn}”. Closest match: ${suggestions.join(", ")}.`
            : `“${tableName}” doesn’t have a column called “${wrongColumn}”.${available ? ` Its columns are: ${available}.` : " Check the column list in the Data tab."}`,
        tips: ["The column list in INSERT INTO … (columns) and the VALUES count must line up."],
      },
      raw,
      fixes,
    );
  }

  // 4. Ambiguous column.
  const ambiguous = /ambiguous column name:\s*(.+)$/i.exec(raw);
  if (ambiguous) {
    const columnRaw = ambiguous[1].trim();
    const column = columnRaw.split(".").pop()?.trim() ?? columnRaw;
    const owners = tables.filter((table) =>
      table.columns.some((item) => item.name.toLowerCase() === column.toLowerCase()),
    );
    const fixes = owners.slice(0, 3).map((table) => {
      const next = qualifyFirstIdentifier(sql, column, table.name);
      if (next === sql) return null;
      return {
        label: `Qualify as ${table.name}.${column}`,
        sql: next,
        explanation: `Turns the first “${column}” into ${table.name}.${column}.`,
      };
    });
    return finish(
      {
        title: `Ambiguous column ${column}`,
        detail:
          owners.length > 1
            ? `“${column}” exists in more than one table (${owners.map((table) => table.name).join(", ")}). Tell SQLite which table to use by qualifying it, for example ${owners[0].name}.${column}.`
            : `SQLite couldn’t tell which table “${column}” belongs to. Qualify it with a table name or alias, for example books.${column}.`,
        tips: ["If you gave a table an alias like FROM books b, qualify with the alias: b.column."],
      },
      raw,
      fixes,
    );
  }

  // 5. Aggregate misuse (for example COUNT(*) in WHERE).
  if (/misuse of aggregate/i.test(raw) || /aggregate functions are not allowed in WHERE/i.test(raw)) {
    return finish(
      {
        title: "Aggregate used in the wrong place",
        detail:
          "Aggregate functions like COUNT(), SUM(), and AVG() summarize many rows into one, so they can’t filter individual rows in WHERE. Use WHERE on raw columns first, then filter groups in HAVING.",
        tips: [
          "Example: SELECT genre, COUNT(*) FROM books GROUP BY genre HAVING COUNT(*) > 1;",
        ],
      },
      raw,
      [],
    );
  }

  // 6. Unknown function.
  const missingFunction = /no such function:\s*([A-Za-z_][\w$]*)/i.exec(raw);
  if (missingFunction) {
    const wrong = missingFunction[1];
    const suggestions = closestNames(wrong, [...SQLITE_FUNCTIONS], 3);
    const fixes = suggestions.map((name) =>
      makeFix(sql, wrong, name, `Use ${name}`, `Rewrites “${wrong}” to SQLite’s ${name}() function.`),
    );
    return finish(
      {
        title: `No function named ${wrong}`,
        detail:
          suggestions.length > 0
            ? `SQLite doesn’t have a function called ${wrong.toUpperCase()}(). Closest match: ${suggestions.join(", ")}.`
            : `SQLite doesn’t have a function called ${wrong.toUpperCase}(). Check the function name and spelling.`,
        tips: ["SQLite uses LENGTH() rather than LEN(), and SUBSTR() rather than LEFT()/RIGHT()."],
      },
      raw,
      fixes,
    );
  }

  // 7. Syntax errors.
  const syntax = /near\s+"([^"]*)":\s*syntax error/i.exec(raw);
  if (syntax) {
    const token = syntax[1];
    const tips: string[] = [];
    const fixes: (CoachFix | null)[] = [];
    const upper = token.toUpperCase();

    // Misspelled keyword (for example SELEC → SELECT): offer a one-click fix.
    const keyword = suggestKeyword(token);
    if (keyword) {
      const pattern = new RegExp(`\\b${token}\\b`, "i");
      if (pattern.test(sql)) {
        fixes.push({
          label: `Use ${keyword}`,
          sql: sql.replace(pattern, keyword),
          explanation: `Rewrites “${token}” to the SQL keyword ${keyword}.`,
        });
        tips.push(`“${token}” isn’t a SQL keyword — did you mean ${keyword}?`);
      }
    }

    if (upper === "FROM") {
      const fromIndex = sql.toUpperCase().indexOf("FROM");
      const beforeFrom = fromIndex >= 0 ? sql.slice(0, fromIndex) : "";
      const trailingComma = /,\s*$/.exec(beforeFrom);
      if (trailingComma) {
        const fixed =
          beforeFrom.slice(0, trailingComma.index).replace(/[ \t]+$/, "") +
          "\n" +
          sql.slice(fromIndex);
        fixes.push({
          label: "Remove trailing comma",
          sql: fixed,
          explanation: "Drops the extra comma just before FROM.",
        });
        tips.push(
          "There is a trailing comma right before FROM — remove it or add the missing column after it.",
        );
      } else {
        tips.push("Check the SELECT list for a missing comma or a missing keyword before FROM.");
      }
    }
    if (token === "" || /unterminated|unrecognized/i.test(raw)) {
      tips.push("A quote might not be closed. Every ' needs a matching '.");
    }
    if (upper === "SELECT" || upper === "WHERE" || upper === "GROUP" || upper === "ORDER") {
      tips.push(`Check the expression just before ${upper}: a missing comma, quote, or parenthesis is the usual culprit.`);
    }
    if (tips.length === 0) {
      tips.push("Look at the word right before the highlighted token — a missing comma, quote, parenthesis, or keyword is the usual culprit.");
    }
    return finish(
      {
        title: upper ? `Syntax error near ${token}` : "Syntax error",
        detail: upper
          ? `SQLite stopped at “${token}”.`
          : "SQLite couldn’t parse this query.",
        tips,
      },
      raw,
      fixes,
    );
  }

  // 8. Incomplete input.
  if (/incomplete input/i.test(raw)) {
    return finish(
      {
        title: "The query looks unfinished",
        detail:
          "SQLite reached the end of the query while something was still open — usually a missing closing parenthesis, quote, or clause.",
        tips: ["Count your parentheses and quotes, and make sure every SELECT has a column list."],
      },
      raw,
      [],
    );
  }

  // 9. Constraint errors (INSERT / UPDATE / DELETE exercises).
  const unique = /UNIQUE constraint failed:\s*(.+)$/i.exec(raw);
  if (unique) {
    const target = unique[1].trim();
    return finish(
      {
        title: "Duplicate value not allowed",
        detail: `A UNIQUE or PRIMARY KEY column already has that value (${target}). Choose a different value or update the existing row instead of inserting a new one.`,
        tips: ["Use INSERT OR IGNORE, or check for an existing row first with SELECT."],
      },
      raw,
      [],
    );
  }
  const notNull = /NOT NULL constraint failed:\s*(.+)$/i.exec(raw);
  if (notNull) {
    return finish(
      {
        title: "A required value is missing",
        detail: `${notNull[1].trim()} can’t be NULL. Provide a value for that column in your INSERT or UPDATE.`,
        tips: ["List the column in the INSERT column list and give it a non-NULL value in VALUES."],
      },
      raw,
      [],
    );
  }
  if (/CHECK constraint failed/i.test(raw)) {
    return finish(
      {
        title: "A table rule rejected the row",
        detail: `A CHECK constraint failed${/: (.+)$/i.exec(raw) ? ` (${/: (.+)$/i.exec(raw)?.[1]})` : ""}. The value doesn’t meet the rule defined on that column.`,
        tips: ["Check the allowed range or values in the table’s CHECK rule."],
      },
      raw,
      [],
    );
  }
  if (/FOREIGN KEY constraint failed/i.test(raw)) {
    return finish(
      {
        title: "Foreign key mismatch",
        detail:
          "A foreign key points to an ID that doesn’t exist in the parent table. Insert or keep the parent row, or use an existing parent ID.",
        tips: ["Look at the foreign key column and check that its value exists in the referenced table."],
      },
      raw,
      [],
    );
  }

  // 10. Fallback.
  return finish(
    {
      title: "SQLite couldn’t run that query",
      detail:
        "Read the message below, then check table and column names, quotes, commas, and parentheses.",
      tips: [],
    },
    raw,
    [],
  );
}
