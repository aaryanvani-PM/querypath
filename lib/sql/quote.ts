/** Double-quotes a SQLite identifier safely, escaping embedded quotes. */
export function quoteSqlIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}
