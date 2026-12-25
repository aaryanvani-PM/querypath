# Riverbend Library practice files

These files accompany QueryPath Unit 6, "SQL Beyond the Browser". They match the
Riverbend Library database used in the lessons and project.

| File | Contents |
|---|---|
| `library.sql` | Full SQLite schema (`authors`, `books`, `members`, `loans`) and sample data |
| `members.csv` | 10 members |
| `books.csv` | 12 books |
| `loans.csv` | 20 loans (`returned_date` is blank for loans still out) |

Requires the `sqlite3` command-line tool.

## Load the database

```sh
sqlite3 practice.db
```

Then inside the SQLite prompt:

```sql
.read library.sql
.tables
SELECT COUNT(*) FROM loans;
.quit
```

## Practice CSV imports

Start a separate empty database and import one file at a time. The CSV header
must match the table columns, so create the table first.

```sh
sqlite3 import_practice.db
```

```sql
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
```

Repeat the same pattern for `books.csv` and `loans.csv`. Blank fields such as
`returned_date` are imported as `NULL`.
