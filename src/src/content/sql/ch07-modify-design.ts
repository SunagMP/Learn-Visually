import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: INSERT, UPDATE, DELETE (SqlPlayground) ───────────────────────── */
const insertUpdateDelete: Lesson = {
  id: 'sq-insert-update-delete',
  title: 'INSERT, UPDATE, DELETE & UPSERT',
  minutes: 14,
  level: 'Beginner',
  summary: 'Add new rows, change existing ones and remove old ones safely, and see exactly what changed with RETURNING.',
  bigIdea: 'Changing data is like editing a shared address book with a pen: add a contact, fix a phone number, cross someone out, and always check you are on the right page before you write.',
  learn: [
    'Add one or many rows with INSERT, and copy rows with INSERT … SELECT',
    'Change rows with UPDATE, and why forgetting WHERE is so dangerous',
    'The difference between DELETE and TRUNCATE',
    'See the changed rows instantly with RETURNING',
    'Insert-or-update in one statement with ON CONFLICT (UPSERT)',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Read → write',
      tag: 'problem',
      title: 'Data does not sit still',
      body:
        'So far we have only **read** data with SELECT. Real apps also **change** it: a new department opens, someone gets a raise, an order is cancelled. The commands that change rows are called **DML** (Data Manipulation Language): INSERT, UPDATE and DELETE. Here are the departments before we touch anything.',
      analogy: 'Up to now you have only been reading the address book. Now you get a pen.',
      deeper:
        'SQL statements fall into families:\n\n- **DQL**: `SELECT` (querying)\n- **DML**: `INSERT`, `UPDATE`, `DELETE`, `MERGE` (changing rows)\n- **DDL**: `CREATE`, `ALTER`, `DROP`, `TRUNCATE` (changing structure)\n- **TCL / DCL**: `BEGIN`/`COMMIT`/`ROLLBACK`, `GRANT`/`REVOKE`\n\nEvery DML statement runs inside a transaction. In autocommit mode (the default in `psql` and in this playground) each statement commits on its own the moment it succeeds, so there is no undo unless you open a transaction first with `BEGIN`.',
      callout: { kind: 'tip', text: 'Experiment freely in this lesson. If you break the data, click **Reset database** in the playground to get the original company DB back.' },
      scene: { sql: 'SELECT * FROM departments ORDER BY dept_id;' },
    },
    {
      label: 'INSERT',
      tag: 'concept',
      title: 'INSERT adds new rows',
      body:
        '**INSERT INTO** adds rows. First list the columns, then give the values in the same order after **VALUES**. You can add several rows at once by separating them with commas. A missing value can be written as **NULL**, which means "unknown". The first line clears earlier test rows so you can run this step again.',
      analogy: 'It’s like writing three new contacts at the bottom of the address book in one go, leaving the phone box empty for one you don’t know yet.',
      deeper:
        'Always name the columns. `INSERT INTO t VALUES (…)` without a column list breaks the day someone adds or reorders a column.\n\n```sql\nINSERT INTO departments (dept_id, name, location)\nVALUES (6, \'Legal\', \'Delhi\');\n```\n\nA multi-row `VALUES` list is one statement and one round trip, which is much faster than many single-row inserts. Columns you leave out get their `DEFAULT` (or NULL). Running the insert twice without the cleanup line fails with `duplicate key value violates unique constraint "departments_pkey"`, because `dept_id` is the primary key.',
      callout: { kind: 'warn', text: 'Remove the first DELETE line and run it twice: the second run fails with a duplicate-key error. The primary key protects you from duplicate rows.' },
      scene: {
        sql: 'DELETE FROM departments WHERE dept_id >= 6;  -- clean slate, so you can re-run\nINSERT INTO departments (dept_id, name, location)\nVALUES (6, \'Legal\',   \'Delhi\'),\n       (7, \'Support\', \'Pune\'),\n       (8, \'Design\',  NULL);\nSELECT * FROM departments ORDER BY dept_id;',
      },
    },
    {
      label: 'INSERT…SELECT',
      tag: 'technique',
      title: 'Copy rows with INSERT … SELECT',
      body:
        'Instead of typing values, you can feed INSERT with the result of a **SELECT**. Here the company gives every Sales employee a customer account for a staff discount. The SELECT picks the four Sales people and shapes each row to fit the customers table. One statement copies them all.',
      analogy: 'It’s like photocopying a page of one address book straight into another, instead of copying each name by hand.',
      deeper:
        '`INSERT … SELECT` inserts whatever the query returns, so the SELECT’s columns must match the target column list in number and type. It is the standard way to archive rows, fill a summary table or back-fill a new table.\n\n```sql\nINSERT INTO customers (customer_id, name, email, city, signup_date)\nSELECT 100 + emp_id, name, email, \'Mumbai\', DATE \'2024-06-01\'\nFROM employees\nWHERE dept_id = 2;   -- 4 rows: emp 3, 8, 9, 10\n```\n\nThe rows get ids 103, 108, 109 and 110. In SQL Server and MySQL the syntax is the same. A related shortcut, `CREATE TABLE new_t AS SELECT …`, creates the table and copies in one go.',
      scene: {
        sql: 'DELETE FROM customers WHERE customer_id > 100;  -- clean slate\nINSERT INTO customers (customer_id, name, email, city, signup_date)\nSELECT 100 + emp_id, name, email, \'Mumbai\', DATE \'2024-06-01\'\nFROM employees\nWHERE dept_id = 2;\nSELECT * FROM customers WHERE customer_id > 100;',
      },
    },
    {
      label: 'UPDATE',
      tag: 'concept',
      title: 'UPDATE changes existing rows',
      body:
        '**UPDATE** changes values in rows that already exist. **SET** says which columns get which new values. **WHERE** says which rows to change. Here Imran (employee 12) is promoted: a new title and a new salary, both in one statement. Only his row changes.',
      analogy: 'It’s like finding one friend’s entry in the address book and writing their new phone number over the old one.',
      deeper:
        '`UPDATE` can set several columns at once, and the right-hand side can use the row’s current values:\n\n```sql\nUPDATE employees\nSET salary = salary * 1.10      -- 10% raise for everyone in Marketing\nWHERE dept_id = 3;\n```\n\nAll `SET` expressions see the **old** row values, so `SET a = b, b = a` swaps two columns. PostgreSQL also supports `UPDATE … FROM other_table` to update with a join (SQL Server: `UPDATE t SET … FROM t JOIN …`; MySQL: `UPDATE t JOIN u ON … SET …`). Setting a fixed value, as in this step, is safe to re-run; `salary * 1.10` is not, because each run compounds the raise.',
      scene: {
        sql: 'UPDATE employees\nSET salary = 75000, title = \'Senior Marketing Analyst\'\nWHERE emp_id = 12;\nSELECT emp_id, name, title, salary\nFROM employees\nWHERE dept_id = 3;',
      },
    },
    {
      label: 'No WHERE!',
      tag: 'tradeoff',
      title: 'Forgetting WHERE changes every row',
      body:
        'If you leave out WHERE, UPDATE and DELETE hit **every row** in the table. `UPDATE employees SET salary = 50000` gives all 15 people the same pay, and nothing warns you. The safe habit: first run a **SELECT with the same WHERE** to preview exactly which rows will change. Only then run the UPDATE.',
      analogy: 'It’s like telling a helper "change the phone number" without saying whose. They change everyone’s.',
      deeper:
        'Defensive habits that interviewers like to hear:\n\n- Preview with `SELECT … WHERE <same condition>` and check the row count.\n- Wrap risky changes in a transaction and check before committing:\n\n```sql\nBEGIN;\nUPDATE employees SET salary = salary + 5000 WHERE title = \'Engineer\';\n-- psql prints: UPDATE 2   (expected 2? then…)\nCOMMIT;   -- or ROLLBACK;\n```\n\n- MySQL’s `--safe-updates` mode refuses UPDATE/DELETE without a key in WHERE.\n- Tools like DBeaver and DataGrip warn on WHERE-less DML.\n\nIn production, also make sure backups and point-in-time recovery exist before bulk changes.',
      callout: { kind: 'warn', text: 'In autocommit mode there is no undo. A missing WHERE on a big table can mean restoring from a backup.' },
      scene: {
        sql: '-- 1) Preview: which rows will my WHERE hit?\nSELECT emp_id, name, title, salary\nFROM employees\nWHERE title = \'Engineer\';\n-- 2) Only then run the change with the SAME WHERE:\n-- UPDATE employees SET salary = salary + 5000 WHERE title = \'Engineer\';',
      },
    },
    {
      label: 'DELETE',
      tag: 'example',
      title: 'DELETE meets a foreign key',
      body:
        '**DELETE FROM** removes rows that match the WHERE. Let’s delete the cancelled order. It fails! The order still has lines in **order_items**, and those lines point to it. A **foreign key** (a column that must match a row in another table) stops you from leaving lines that point at nothing.',
      analogy: 'It’s like trying to remove a contact who is still listed as someone’s emergency contact. The book refuses until you fix the other page.',
      deeper:
        'The error is:\n\n```text\nupdate or delete on table "orders" violates foreign key constraint\n"order_items_order_id_fkey" on table "order_items"\n```\n\n`order_items.order_id REFERENCES orders(order_id)` was declared without an `ON DELETE` action, which means `NO ACTION`: the delete is rejected if any child row still refers to the parent. You can fix it by deleting the children first (next step), or by declaring the key with `ON DELETE CASCADE` so children are removed automatically (next lesson). If you already ran the next step, order 104 is gone and this DELETE simply removes 0 rows.',
      scene: { sql: 'DELETE FROM orders\nWHERE status = \'cancelled\';' },
    },
    {
      label: 'Children first',
      tag: 'technique',
      title: 'Delete children first, and meet TRUNCATE',
      body:
        'Delete the order’s lines first, then the order itself. Now the foreign key is happy, and order 104 is gone. To empty a **whole** table, there is also **TRUNCATE**. It throws away every row at once, much faster than DELETE, but it cannot pick rows with WHERE.',
      analogy: 'DELETE is crossing out names one by one. TRUNCATE is tearing every page out of the book in one go.',
      deeper:
        '- **DELETE** removes rows one at a time, can use `WHERE`, fires row triggers and `RETURNING`, and leaves dead rows for VACUUM to clean.\n- **TRUNCATE** deallocates the table’s storage instantly. No `WHERE`, no per-row triggers. It is DDL-like: it takes an `ACCESS EXCLUSIVE` lock, and it fails if other tables reference this one unless you add `CASCADE`.\n\n```sql\nTRUNCATE logins;                         -- empty one table\nTRUNCATE orders, order_items;            -- several at once\nTRUNCATE projects RESTART IDENTITY;      -- also reset identity counters\n```\n\nIn PostgreSQL TRUNCATE is transactional (it can be rolled back). In MySQL it commits implicitly and cannot.',
      callout: { kind: 'key', text: 'DELETE = choose rows, slower, fully logged. TRUNCATE = all rows, fast, no WHERE.' },
      scene: {
        sql: 'DELETE FROM order_items WHERE order_id = 104;\nDELETE FROM orders WHERE order_id = 104;\nSELECT status, COUNT(*) AS orders\nFROM orders\nGROUP BY status\nORDER BY status;',
      },
    },
    {
      label: 'RETURNING',
      tag: 'technique',
      title: 'RETURNING shows what you changed',
      body:
        'Add **RETURNING** to an INSERT, UPDATE or DELETE and it hands back the changed rows, like a SELECT. Here every "placed" order is marked "shipped", and we see order 109 come back. Run it again and you get no rows, because nothing is "placed" any more.',
      analogy: 'It’s like a receipt from the shop: after you hand over the changes, you get a slip listing exactly what was done.',
      deeper:
        '`RETURNING` saves a second round trip. The classic use is getting a generated id back after an insert:\n\n```sql\nINSERT INTO projects (name) VALUES (\'Audit\')\nRETURNING project_id;\n```\n\nOther dialects:\n\n- **SQL Server**: `OUTPUT inserted.id` (and `deleted.*` for old values)\n- **MySQL**: no RETURNING; use `LAST_INSERT_ID()` after the insert\n- **SQLite 3.35+** and **MariaDB 10.5+** support `RETURNING`\n\nYou can also chain it in a CTE: `WITH moved AS (DELETE FROM a … RETURNING *) INSERT INTO archive SELECT * FROM moved;` moves rows atomically.',
      scene: {
        sql: 'UPDATE orders\nSET status = \'shipped\'\nWHERE status = \'placed\'\nRETURNING order_id, customer_id, status;',
      },
    },
    {
      label: 'UPSERT',
      tag: 'technique',
      title: 'UPSERT: insert, or update if it exists',
      body:
        'Sometimes you don’t know if a row already exists. **ON CONFLICT** handles both cases in one statement. Product 2 already exists, so its price is **updated**. Product 7 is new, so it is **inserted**. **EXCLUDED** means "the row I tried to insert". People call this an **UPSERT** (update + insert).',
      analogy: 'It’s like saying: "Add Priya’s number. If she’s already in the book, just write the new number over the old one."',
      deeper:
        '`ON CONFLICT` needs a unique constraint or primary key to detect the clash:\n\n```sql\nINSERT INTO products (product_id, name, category, price)\nVALUES (2, \'Headphones\', \'Electronics\', 2500)\nON CONFLICT (product_id)\nDO UPDATE SET price = EXCLUDED.price;   -- or: DO NOTHING\n```\n\nIt is atomic and safe under concurrency, unlike "SELECT, then INSERT or UPDATE", which races when two sessions run it at once.\n\n- **MySQL**: `INSERT … ON DUPLICATE KEY UPDATE price = VALUES(price)`\n- **SQL Server / Oracle**: `MERGE INTO … WHEN MATCHED THEN UPDATE WHEN NOT MATCHED THEN INSERT`\n- PostgreSQL 15+ also supports `MERGE`.',
      callout: { kind: 'tip', text: 'Use `DO NOTHING` for "insert if missing" jobs, such as importing a file that might contain rows you already have.' },
      scene: {
        sql: 'INSERT INTO products (product_id, name, category, price)\nVALUES (2, \'Headphones\', \'Electronics\', 2500),\n       (7, \'Desk Lamp\',  \'Furniture\',   1500)\nON CONFLICT (product_id)\nDO UPDATE SET price = EXCLUDED.price\nRETURNING *;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: four ways to change data',
      body:
        '**INSERT** adds rows (one, many, or from a SELECT). **UPDATE** changes rows, and **WHERE** decides which. **DELETE** removes chosen rows; **TRUNCATE** empties a table. **RETURNING** shows what changed, and **ON CONFLICT** turns an insert into an upsert. Before moving on, click **Reset database** so later lessons see the original data.',
      deeper:
        'Interview checklist:\n\n- Always list columns in INSERT.\n- Preview UPDATE/DELETE with a SELECT using the same WHERE; use `BEGIN … COMMIT` for risky changes.\n- Know `DELETE` vs `TRUNCATE` vs `DROP TABLE` (rows vs all rows vs the table itself).\n- `RETURNING` (Postgres), `OUTPUT` (SQL Server), `LAST_INSERT_ID()` (MySQL).\n- UPSERT: `ON CONFLICT` (Postgres), `ON DUPLICATE KEY UPDATE` (MySQL), `MERGE` (SQL Server, Oracle, Postgres 15+).\n- Foreign keys can block deletes of parent rows; delete children first or use `ON DELETE CASCADE`.',
      callout: { kind: 'tip', text: 'This lesson changed prices, titles and statuses. Click **Reset database** now so the next lessons show the numbers they expect.' },
      scene: { sql: 'SELECT * FROM products ORDER BY product_id;' },
    },
  ],
  devNotes: [
    'Batch inserts: one multi-row `INSERT … VALUES (…), (…)` or `COPY` beats thousands of single-row statements, because each statement costs a network round trip and, in autocommit, a commit (a disk flush).',
    'Use `ON CONFLICT … DO UPDATE` (or `MERGE`) for idempotent writes, such as webhook handlers and data imports that may run twice.',
    'Make bulk `UPDATE`/`DELETE` run in batches (for example 5,000 rows at a time by primary key range) so locks stay short and replicas don’t fall behind.',
    'Use `RETURNING` to get generated ids and the final row state without a second query; ORMs use it under the hood in PostgreSQL.',
    'Prefer soft deletes (`deleted_at TIMESTAMP`) when you need audit history or undo, but remember every query must then filter them out.',
  ],
  interview: [
    {
      q: 'What is the difference between DELETE, TRUNCATE and DROP?',
      a: '`DELETE` removes chosen rows (with `WHERE`), one at a time, firing row triggers and supporting `RETURNING`; it is slower and leaves dead rows to vacuum. `TRUNCATE` removes **all** rows at once by throwing away the table’s storage; it is very fast, takes an exclusive lock, cannot filter, and fails if other tables reference it unless you use `CASCADE`. `DROP TABLE` removes the table itself: rows, structure, indexes and grants. In PostgreSQL all three are transactional; in MySQL, TRUNCATE and DROP commit implicitly.',
    },
    {
      q: 'How do you write an UPSERT, and why not just SELECT and then INSERT?',
      a: 'In PostgreSQL:\n\n```sql\nINSERT INTO products (product_id, name, category, price)\nVALUES (7, \'Desk Lamp\', \'Furniture\', 1500)\nON CONFLICT (product_id) DO UPDATE SET price = EXCLUDED.price;\n```\n\nMySQL uses `ON DUPLICATE KEY UPDATE`, SQL Server `MERGE`. "SELECT then INSERT" has a race: two sessions both see no row and both insert, so one fails with a duplicate key (or you get duplicates without a constraint). `ON CONFLICT` is atomic because it relies on the unique index.',
    },
    {
      q: 'How do you get the id of a row you just inserted?',
      a: 'In PostgreSQL use `INSERT … RETURNING id`, which returns it in the same round trip and works for multi-row inserts. SQL Server uses `OUTPUT inserted.id` (or `SCOPE_IDENTITY()` for one row). MySQL uses `LAST_INSERT_ID()`, which is per connection, so it is safe under concurrency. Avoid `SELECT MAX(id)`: another session may insert in between, so you can read someone else’s id.',
    },
    {
      q: 'You must delete 50 million old rows from a busy table. How?',
      a: 'Don’t run one giant `DELETE`: it holds locks for a long time, bloats the table, and floods the write-ahead log and replicas. Delete in batches by key range (`DELETE … WHERE id IN (SELECT id … LIMIT 10000)`) in a loop with short pauses, then `VACUUM`. If you are removing most of the table, copy the rows you keep into a new table and swap names. If the table is partitioned by date, just `DROP` or detach old partitions, which is instant.',
    },
  ],
  pitfalls: [
    'Running `UPDATE` or `DELETE` without `WHERE` changes every row; in autocommit mode there is no undo.',
    'Writing `INSERT INTO t VALUES (…)` without a column list; it silently breaks or misplaces data when columns change.',
    'Relying on `SELECT MAX(id) + 1` for new keys; two sessions get the same number. Use identity columns or sequences.',
    'Expecting `TRUNCATE` to work on a table other tables reference; it needs `CASCADE`, which also empties those tables.',
  ],
};

/* ───────────────────────── Lesson 2: DDL & constraints (SqlPlayground) ───────────────────────── */
const ddlConstraints: Lesson = {
  id: 'sq-ddl-constraints',
  title: 'Tables, Constraints & Views',
  minutes: 15,
  level: 'Intermediate',
  summary: 'Create and change tables, let the database enforce your rules with constraints, and save queries as views.',
  bigIdea: 'A table’s design is like a printed form with rules on it: some boxes must be filled in, some only take numbers, and some must point to a real record somewhere else.',
  learn: [
    'Create, change and remove tables with CREATE, ALTER and DROP',
    'The six everyday constraints: PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, NOT NULL, DEFAULT',
    'What ON DELETE CASCADE and RESTRICT do',
    'Auto-numbering ids with identity columns',
    'Views and materialized views, and when to use each',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Rules',
      tag: 'problem',
      title: 'Who stops bad data?',
      body:
        'What stops someone saving a salary of minus 500, or an employee in a department that doesn’t exist? **Constraints**: rules stored inside the table that the database checks on every change. This query lists the rules on the employees table. **p** is the primary key, **f** a foreign key, **c** a check and **n** a not-null rule.',
      analogy: 'It’s like a form with "required", "numbers only" and "must be a real member number" printed next to the boxes. The clerk won’t accept a form that breaks them.',
      deeper:
        'The commands that define structure are **DDL** (Data Definition Language): `CREATE`, `ALTER`, `DROP`, `TRUNCATE`. Constraints are part of that structure.\n\nApp code can check data too, but every app, script and admin tool must then remember to. A constraint is checked by the database for every writer, inside the same transaction, so it is the last line of defence.\n\n`pg_constraint` is PostgreSQL’s catalog of constraints. `contype` codes: `p` primary key, `f` foreign key, `u` unique, `c` check, `x` exclusion, `n` NOT NULL (listed here since PostgreSQL 18). The portable way to inspect them is `information_schema.table_constraints`.',
      scene: {
        sql: 'SELECT conname, contype\nFROM pg_constraint\nWHERE conrelid = \'employees\'::regclass\nORDER BY contype, conname;',
      },
    },
    {
      label: 'CREATE',
      tag: 'concept',
      title: 'CREATE TABLE builds a new table',
      body:
        '**CREATE TABLE** makes a new, empty table. You give each column a name and a **data type** (INT for whole numbers, TEXT for words, NUMERIC for exact money amounts). **PRIMARY KEY** marks the column that names each row uniquely. **DROP TABLE** removes a table completely; the first line drops any old copy so you can re-run.',
      analogy: 'It’s like designing a blank form: you decide which boxes it has and what goes in each, before anyone fills one in.',
      deeper:
        '```sql\nCREATE TABLE projects (\n  project_id INT PRIMARY KEY,\n  name       TEXT NOT NULL,\n  budget     NUMERIC(12,2)       -- 12 digits, 2 after the point\n);\n```\n\n- Use `NUMERIC`/`DECIMAL` for money, never `FLOAT` (binary rounding errors).\n- `TEXT` and `VARCHAR(n)` perform the same in PostgreSQL; `VARCHAR(n)` only adds a length check.\n- Prefer `TIMESTAMPTZ` for points in time.\n\n`DROP TABLE IF EXISTS t` avoids an error if it’s missing; `DROP … CASCADE` also drops objects that depend on it (views, foreign keys pointing at it). `DROP` removes data and structure; `TRUNCATE` keeps the structure.',
      scene: {
        sql: 'DROP TABLE IF EXISTS projects CASCADE;\nCREATE TABLE projects (\n  project_id INT PRIMARY KEY,\n  name       TEXT NOT NULL,\n  budget     NUMERIC(12,2)\n);\nINSERT INTO projects VALUES (1, \'Website revamp\', 500000);\nSELECT * FROM projects;',
      },
    },
    {
      label: 'Constraints',
      tag: 'concept',
      title: 'NOT NULL, UNIQUE, CHECK and DEFAULT',
      body:
        'Now add rules. **NOT NULL**: the box must be filled. **UNIQUE**: no two rows may share the value. **CHECK**: the value must pass a test, here "budget is not negative". **DEFAULT**: the value used when you leave the box empty. We try to save a budget of -5, and the database refuses.',
      analogy: 'The form now says "Name: required, no duplicates", "Budget: zero or more", and "Status: write \'planned\' if left blank". The clerk hands back any form that breaks a rule.',
      deeper:
        'The error names the broken rule:\n\n```text\nnew row for relation "projects" violates check constraint "projects_budget_check"\n```\n\nName your constraints so errors are readable and easy to drop later: `CONSTRAINT budget_non_negative CHECK (budget >= 0)`.\n\nDetails interviewers probe:\n\n- `UNIQUE` allows **many NULLs** in PostgreSQL (NULL ≠ NULL); PostgreSQL 15+ has `UNIQUE NULLS NOT DISTINCT`. SQL Server allows only one NULL.\n- A `CHECK` passes when the expression is NULL, so `CHECK (budget >= 0)` accepts a NULL budget.\n- `UNIQUE` and `PRIMARY KEY` create an index automatically; `FOREIGN KEY` does **not**.\n- `DEFAULT` can be an expression, e.g. `DEFAULT now()`.',
      callout: { kind: 'tip', text: 'Change -5 to 500000 and run again. The row is saved, and status is filled with its default, \'planned\'.' },
      scene: {
        sql: 'DROP TABLE IF EXISTS projects CASCADE;\nCREATE TABLE projects (\n  project_id INT PRIMARY KEY,\n  name   TEXT NOT NULL UNIQUE,\n  budget NUMERIC(12,2) CHECK (budget >= 0),\n  status TEXT NOT NULL DEFAULT \'planned\'\n);\nINSERT INTO projects (project_id, name, budget) VALUES (1, \'Website revamp\', -5);',
      },
    },
    {
      label: 'Identity',
      tag: 'technique',
      title: 'Let the database number the rows',
      body:
        'Picking ids by hand is error-prone. An **identity column** asks the database to hand out the next number automatically: 1, 2, 3… Here we insert two projects without giving any id, and they get ids 1 and 2. Their status is filled in by the default.',
      analogy: 'It’s like a ticket machine at a bakery. You never choose your number; the machine gives the next one, so two people never get the same.',
      deeper:
        '```sql\nproject_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY\n```\n\n- `GENERATED ALWAYS` rejects manual ids (unless `OVERRIDING SYSTEM VALUE`); `GENERATED BY DEFAULT` allows them.\n- It is backed by a **sequence**. Numbers are never reused and can have **gaps** (rolled-back inserts still consume a value), so never rely on ids being consecutive.\n- `SERIAL` is the older PostgreSQL shorthand; identity is the SQL-standard replacement.\n\nOther dialects: MySQL `INT AUTO_INCREMENT`, SQL Server `INT IDENTITY(1,1)`, Oracle 12c+ `GENERATED AS IDENTITY`. For ids created across many services, teams often use UUIDs instead (`gen_random_uuid()`; UUIDv7 keeps them time-ordered).',
      scene: {
        sql: 'DROP TABLE IF EXISTS projects CASCADE;\nCREATE TABLE projects (\n  project_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  name TEXT NOT NULL UNIQUE, budget NUMERIC(12,2) CHECK (budget >= 0),\n  status TEXT NOT NULL DEFAULT \'planned\'\n);\nINSERT INTO projects (name, budget)\nVALUES (\'Website revamp\', 500000), (\'Mobile app\', 800000) RETURNING *;',
      },
    },
    {
      label: 'Foreign key',
      tag: 'concept',
      title: 'FOREIGN KEY links tables safely',
      body:
        'A **FOREIGN KEY** says "this value must exist in that other table". The assignments table links projects to employees. Its **project_id** must be a real project, and its **emp_id** a real employee. We also choose what happens when the parent row is deleted: **CASCADE** deletes the assignments too, **RESTRICT** refuses the delete.',
      analogy: 'It’s like a library card that must carry a real member number. You can’t issue a card for member 999 if no such member exists.',
      deeper:
        '`REFERENCES projects` with no column points at the parent’s primary key.\n\n`ON DELETE` options:\n\n- `NO ACTION` (default) / `RESTRICT`: reject deleting a parent that still has children (NO ACTION can be deferred to commit time).\n- `CASCADE`: delete the children too.\n- `SET NULL` / `SET DEFAULT`: keep the children, clear their link.\n\n`ON UPDATE` works the same way for key changes.\n\nThe composite `PRIMARY KEY (project_id, emp_id)` stops the same person being assigned twice. PostgreSQL does **not** index the foreign-key column automatically. Here `emp_id` has no index of its own, so deleting an employee must scan assignments. Add one on big tables.',
      scene: {
        sql: 'DROP TABLE IF EXISTS assignments, projects CASCADE;\nCREATE TABLE projects (project_id INT PRIMARY KEY, name TEXT NOT NULL);\nCREATE TABLE assignments (\n  project_id INT REFERENCES projects ON DELETE CASCADE,\n  emp_id     INT REFERENCES employees ON DELETE RESTRICT,\n  PRIMARY KEY (project_id, emp_id));\nINSERT INTO projects VALUES (1, \'Website revamp\'), (2, \'Audit\');\nINSERT INTO assignments VALUES (1, 4), (1, 7), (2, 14) RETURNING *;',
      },
    },
    {
      label: 'CASCADE',
      tag: 'example',
      title: 'CASCADE in action',
      body:
        'This step uses the tables from the previous step. We delete project 1. Because of **ON DELETE CASCADE**, its two assignments vanish with it, and only project 2’s assignment is left. Now try deleting employee 14, who is assigned to project 2: **RESTRICT** blocks it.',
      analogy: 'Closing a club with CASCADE also tears up all its membership cards. RESTRICT is a club that won’t let a member leave while they still hold a role.',
      deeper:
        'Run this next to see RESTRICT:\n\n```sql\nDELETE FROM employees WHERE emp_id = 14;\n-- ERROR: update or delete on table "employees" violates RESTRICT\n-- setting of foreign key constraint "assignments_emp_id_fkey"\n```\n\nWhen to pick which:\n\n- **CASCADE** for rows that only exist as part of the parent: order lines, assignments, comments on a deleted post.\n- **RESTRICT / NO ACTION** for things with their own life: you shouldn’t silently delete an employee’s history.\n- **SET NULL** for optional links, e.g. `manager_id` when a manager leaves.\n\nCascades can chain across many tables, so one delete may remove far more than you expect.',
      callout: { kind: 'warn', text: 'A chain of CASCADE keys can wipe out large parts of a database with one DELETE. Use it only for true "part-of" relationships.' },
      scene: {
        sql: 'DELETE FROM projects WHERE project_id = 1;  -- CASCADE removes its assignments\nSELECT * FROM assignments;',
      },
    },
    {
      label: 'ALTER',
      tag: 'technique',
      title: 'ALTER TABLE changes a live table',
      body:
        'Tables change as apps grow. **ALTER TABLE** changes a table without losing its rows. Here we add a **deadline** column with a default, make **name** required, and rename it to **title**. The two existing projects keep their data and get the default deadline.',
      analogy: 'It’s like printing a new version of the form with an extra box, while keeping every form already filled in.',
      deeper:
        'Common forms:\n\n```sql\nALTER TABLE projects ADD COLUMN deadline DATE DEFAULT \'2025-12-31\';\nALTER TABLE projects DROP COLUMN deadline;\nALTER TABLE projects ALTER COLUMN name SET NOT NULL;\nALTER TABLE projects ALTER COLUMN budget TYPE NUMERIC(14,2);\nALTER TABLE projects ADD CONSTRAINT budget_ok CHECK (budget >= 0);\nALTER TABLE projects RENAME COLUMN name TO title;\n```\n\nOn big production tables, care matters. Adding a column with a constant default is instant in PostgreSQL 11+. But `SET NOT NULL`, a type change or a new constraint can scan or rewrite the table under a heavy lock. Safer patterns: `ADD CONSTRAINT … NOT VALID` followed by `VALIDATE CONSTRAINT`, and `CREATE INDEX CONCURRENTLY`.',
      scene: {
        sql: 'DROP TABLE IF EXISTS projects CASCADE;\nCREATE TABLE projects (project_id INT PRIMARY KEY, name TEXT);\nINSERT INTO projects VALUES (1, \'Website revamp\'), (2, \'Audit\');\nALTER TABLE projects ADD COLUMN deadline DATE DEFAULT \'2025-12-31\';\nALTER TABLE projects ALTER COLUMN name SET NOT NULL;\nALTER TABLE projects RENAME COLUMN name TO title;\nSELECT * FROM projects;',
      },
    },
    {
      label: 'View',
      tag: 'concept',
      title: 'A view is a saved query',
      body:
        'A **view** is a query saved under a name. You can then SELECT from it as if it were a table. This view counts the staff and adds up the pay of each department. It stores no data of its own: every time you read it, the query runs again on the latest rows.',
      analogy: 'It’s like a saved search in your email. It isn’t a copy of the messages; clicking it runs the search again.',
      deeper:
        'Uses of views:\n\n- **Simplify**: hide a complex join behind one name.\n- **Security**: grant access to the view but not the base table (hide salary columns, filter rows).\n- **Stable interface**: rename base columns without breaking apps that read the view.\n\nThe planner inlines a view into the outer query, so it costs the same as writing the query out. Simple single-table views are **updatable** (INSERT/UPDATE pass through); add `WITH CHECK OPTION` to stop writes that the view’s WHERE would hide. `CREATE OR REPLACE VIEW` can add columns but not remove or retype them. The `LEFT JOIN` keeps Research with headcount 0 and a NULL payroll.',
      scene: {
        sql: 'CREATE OR REPLACE VIEW dept_payroll AS\nSELECT d.name AS dept, COUNT(e.emp_id) AS headcount, SUM(e.salary) AS payroll\nFROM departments d LEFT JOIN employees e ON e.dept_id = d.dept_id\nGROUP BY d.name;\nSELECT * FROM dept_payroll ORDER BY payroll DESC NULLS LAST;',
      },
    },
    {
      label: 'Mat. view',
      tag: 'tradeoff',
      title: 'A materialized view stores the answer',
      body:
        'A **materialized view** runs the query once and **saves the result** like a table. Reading it is fast because nothing is recomputed. The catch: it goes stale. New orders don’t appear until you run **REFRESH MATERIALIZED VIEW**. Here we save monthly revenue, skipping the cancelled order.',
      analogy: 'A normal view is a saved search. A materialized view is a printed report: quick to read, but it only shows what was true when it was printed.',
      deeper:
        '```sql\nREFRESH MATERIALIZED VIEW monthly_revenue;\n-- readers are not blocked if the view has a UNIQUE index:\nREFRESH MATERIALIZED VIEW CONCURRENTLY monthly_revenue;\n```\n\n- **View**: always fresh, costs a full query on each read.\n- **Materialized view**: fast reads, can be indexed, stale until refreshed (often on a schedule).\n\nGood fits: dashboards, reports and expensive aggregates read far more often than the data changes. SQL Server’s *indexed views* and Oracle’s materialized views can refresh automatically; PostgreSQL’s must be refreshed explicitly (by a cron job, for example).',
      scene: {
        sql: 'DROP MATERIALIZED VIEW IF EXISTS monthly_revenue;\nCREATE MATERIALIZED VIEW monthly_revenue AS\nSELECT date_trunc(\'month\', o.order_date)::date AS month,\n       SUM(oi.quantity * oi.unit_price) AS revenue\nFROM orders o JOIN order_items oi USING (order_id)\nWHERE o.status <> \'cancelled\'\nGROUP BY 1;\nSELECT * FROM monthly_revenue ORDER BY month;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: build it, guard it, change it',
      body:
        '**CREATE**, **ALTER** and **DROP** shape tables. Constraints guard the data: **PRIMARY KEY**, **FOREIGN KEY**, **UNIQUE**, **CHECK**, **NOT NULL** and **DEFAULT**. **Identity** columns number rows for you. **Views** save a query; **materialized views** save its answer. This query lists every table and view now in the database.',
      deeper:
        'Interview checklist:\n\n- PK = UNIQUE + NOT NULL, one per table, indexed automatically.\n- FK checks the parent exists; choose `ON DELETE` deliberately; index FK columns yourself.\n- UNIQUE allows multiple NULLs in PostgreSQL; CHECK passes on NULL.\n- Identity/sequence values can have gaps.\n- `DROP` (table gone) vs `TRUNCATE` (rows gone) vs `DELETE` (chosen rows gone).\n- View = saved query, always fresh; materialized view = cached result, needs `REFRESH`.\n- On big tables, schema changes need care: `NOT VALID` + `VALIDATE`, `CREATE INDEX CONCURRENTLY`.\n\nMaterialized views don’t appear in `information_schema.tables`; list them with `SELECT matviewname FROM pg_matviews;`.',
      scene: {
        sql: 'SELECT table_name, table_type\nFROM information_schema.tables\nWHERE table_schema = \'public\'\nORDER BY table_type, table_name;',
      },
    },
  ],
  devNotes: [
    'Put business rules that must never break (positive salary, valid status, existing customer) in constraints, not just in app code; every writer is then checked.',
    'PostgreSQL does not index foreign-key columns automatically. Add an index on the child column, or deletes and joins on the parent will scan the child table.',
    'Manage schema changes as versioned migrations (Flyway, Liquibase, Alembic, Prisma, Rails) checked into git, never by hand in production.',
    'On large tables, add constraints as `NOT VALID` and `VALIDATE` them later, and build indexes with `CREATE INDEX CONCURRENTLY`, to avoid long blocking locks.',
    'Use materialized views for expensive dashboards, and schedule `REFRESH … CONCURRENTLY` (needs a unique index) so readers aren’t blocked.',
  ],
  interview: [
    {
      q: 'What is the difference between a primary key and a unique constraint?',
      a: 'Both enforce uniqueness and create a unique index. A **primary key** is the main identifier: there is only one per table, its columns are implicitly `NOT NULL`, and it is the default target of foreign keys. A table can have many **unique** constraints, and in PostgreSQL their columns may hold multiple NULLs, since NULLs are not equal to each other (SQL Server allows one NULL; PostgreSQL 15+ offers `NULLS NOT DISTINCT`). Typical pattern: a surrogate `id` primary key plus a `UNIQUE` on a natural key such as email.',
    },
    {
      q: 'Explain ON DELETE CASCADE vs RESTRICT vs SET NULL. When would you use each?',
      a: 'They decide what happens to child rows when a referenced parent row is deleted. **CASCADE** deletes the children too, which suits "part-of" data such as order lines. **RESTRICT** (or the default **NO ACTION**) rejects the delete while children exist, which suits independent entities with history, like employees or customers. **SET NULL** keeps the child but clears the link, which suits optional relationships such as `manager_id`. Cascades can chain, so use them carefully.',
    },
    {
      q: 'View vs materialized view?',
      a: 'A **view** is a stored query with no data of its own; each read re-runs it (the planner inlines it), so it is always current. Views are used for simplifying joins, security (exposing some columns or rows) and stable interfaces. A **materialized view** stores the result physically, so reads are fast and it can be indexed, but it is stale until `REFRESH MATERIALIZED VIEW` runs. Use it for expensive aggregates read often, where slightly old data is fine, such as dashboards.',
    },
    {
      q: 'SERIAL vs IDENTITY vs UUID for primary keys?',
      a: '`SERIAL` is PostgreSQL’s old shorthand that creates a sequence and a default. `GENERATED … AS IDENTITY` is the SQL-standard replacement with cleaner permissions and `ALWAYS` protection against manual ids. Both give compact, ordered integers that are great for B-tree indexes, but they need a central database to hand them out and they reveal row counts. **UUIDs** can be generated anywhere (useful in distributed systems and for public ids) but are 16 bytes, and random UUIDv4 values scatter index inserts; time-ordered UUIDv7 fixes most of that.',
    },
  ],
  pitfalls: [
    'Assuming a foreign key creates an index on the child column. In PostgreSQL and SQL Server it doesn’t; MySQL InnoDB does.',
    'Using `FLOAT` for money; use `NUMERIC(p,s)` to avoid rounding errors.',
    'Expecting identity or sequence values to be gap-free; rollbacks and caching skip numbers.',
    'Forgetting that a materialized view is stale until refreshed, and showing old numbers on a dashboard.',
  ],
};

/* ───────────────────────── Lesson 3: Relationships & modeling (topology) ───────────────────────── */
const relationshipsModeling: Lesson = {
  id: 'sq-relationships-modeling',
  title: 'Relationships & Data Modeling',
  minutes: 13,
  level: 'Intermediate',
  summary: 'How tables connect: one-to-one, one-to-many and many-to-many, drawn as an ER diagram, with the right kind of keys.',
  bigIdea: 'Tables link up like school records: one class has many students, each student has one locker, and a club sign-up sheet connects many students to many clubs.',
  learn: [
    'Why data is split into several linked tables',
    'One-to-many: the foreign key lives on the "many" side',
    'One-to-one, and when it makes sense',
    'Many-to-many with a junction table such as order_items',
    'ER diagrams, and natural vs surrogate keys',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'cust', kind: 'table', x: 110, y: 90, label: 'customers', sub: 'PK customer_id', info: '7 customers. Gita (7) has never ordered.' },
      { id: 'ord', kind: 'table', x: 320, y: 90, label: 'orders', sub: 'FK customer_id', info: '12 orders, each belonging to exactly one customer (customer_id is NOT NULL).' },
      { id: 'oi', kind: 'table', x: 530, y: 90, label: 'order_items', sub: 'PK (order_id, product_id)', info: 'Junction table: one row per product in an order, with quantity and unit_price.' },
      { id: 'prod', kind: 'table', x: 720, y: 90, label: 'products', sub: 'PK product_id', info: '6 products in 3 categories.' },
      { id: 'dept', kind: 'table', x: 440, y: 310, label: 'departments', sub: 'PK dept_id', info: '5 departments. Research has no employees.' },
      { id: 'emp', kind: 'table', x: 620, y: 310, label: 'employees', sub: 'FK dept_id, manager_id', info: '15 employees. manager_id points back into employees (self-reference).' },
      { id: 'prof', kind: 'table', x: 720, y: 400, label: 'emp_profiles', sub: 'PK/FK emp_id', info: 'A hypothetical 1:1 table: one optional profile row per employee.' },
    ],
    links: [
      { from: 'cust', to: 'ord', label: '1 : N' },
      { from: 'ord', to: 'oi', label: '1 : N' },
      { from: 'prod', to: 'oi', label: '1 : N' },
      { from: 'dept', to: 'emp', label: '1 : N' },
      { from: 'emp', to: 'prof', label: '1 : 1', dashed: true },
    ],
  },
  steps: [
    {
      label: 'One big sheet?',
      tag: 'problem',
      title: 'Why not one giant spreadsheet?',
      body:
        'You could keep everything in one huge sheet: every order with the customer’s name, city and every product written out. But Anil’s name and city would be copied onto each of his 3 orders. Copies waste space and drift apart when one is changed. Instead, we keep each **thing** in its own table and **link** the tables.',
      analogy: 'Imagine the school writing each student’s home address on every homework sheet. Move house once, and hundreds of sheets are wrong.',
      deeper:
        'Data modeling starts by finding **entities** (things you store facts about: customer, order, product, department, employee) and the **relationships** between them. Each entity becomes a table; each relationship becomes a key that points from one table to another.\n\nThe company DB has two separate areas:\n\n- **Sales**: customers → orders → order_items ← products\n- **HR**: departments → employees (→ employees, for managers)\n\nThe formal rules for splitting tables to remove duplication are **normalization** (next lesson). Here we focus on the shape of the links.',
      scene: {
        active: ['cust', 'ord', 'oi', 'prod', 'dept', 'emp'],
        hide: ['prof'],
        tables: [
          {
            title: 'One big sheet (repeats!)',
            cols: ['order', 'customer', 'city', 'product'],
            rows: [
              ['101', 'Anil Kumar', 'Mumbai', 'Laptop'],
              ['101', 'Anil Kumar', 'Mumbai', 'Headphones'],
              ['103', 'Anil Kumar', 'Mumbai', 'Monitor'],
              ['108', 'Anil Kumar', 'Mumbai', 'Desk Chair'],
            ],
            hi: [0, 1, 2, 3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Keys',
      tag: 'concept',
      title: 'Primary keys and foreign keys',
      body:
        'Each table has a **primary key** (PK): a column whose value names exactly one row, like customer_id. Another table links to it with a **foreign key** (FK): a column holding that same id. Each order stores a customer_id, and the database checks that the customer really exists.',
      analogy: 'A student number is like a primary key: unique for each student. Writing that number on a library card is the foreign key that links the card to the student.',
      deeper:
        '```sql\nCREATE TABLE orders (\n  order_id    INT PRIMARY KEY,\n  customer_id INT NOT NULL REFERENCES customers(customer_id),\n  order_date  DATE NOT NULL,\n  status      TEXT NOT NULL\n);\n```\n\nTo read related data back, you **join** on the key pair: `orders o JOIN customers c ON c.customer_id = o.customer_id`. The FK is a promise (referential integrity); the join is how you use it. A foreign key can reference any column with a PRIMARY KEY or UNIQUE constraint, and can span several columns.',
      scene: {
        active: ['cust', 'ord'],
        hot: ['cust-ord'],
        hide: ['prof'],
        dim: ['oi', 'prod', 'dept', 'emp'],
        packets: [{ path: ['ord', 'cust'], label: 'customer_id = 1', tone: 'req' }],
        tables: [
          {
            title: 'orders',
            cols: ['order_id', 'customer_id', 'status'],
            rows: [
              ['101', '1', 'delivered'],
              ['102', '2', 'delivered'],
              ['103', '1', 'delivered'],
              ['104', '3', 'cancelled'],
            ],
            hi: [0, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: '1 : N',
      tag: 'concept',
      title: 'One-to-many: the most common link',
      body:
        '**One-to-many** (1:N) means one row on one side matches many rows on the other. One customer places many orders. One department has many employees. The foreign key always goes on the **many** side: each order holds one customer_id. A customer can’t hold a list of orders in one box.',
      analogy: 'One class has many students. Each student’s record says which class they’re in; the class doesn’t keep a list in one box.',
      deeper:
        'Order counts per customer on this data: Anil 3, Bela 2, Chetan 3, Deepa 1, Esha 2, Faisal 1, Gita **0**.\n\n```sql\nSELECT c.name, COUNT(o.order_id) AS orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.name;\n```\n\n**Optionality** matters too. `orders.customer_id` is `NOT NULL` (every order must have a customer), but a customer may have zero orders. `employees.dept_id` is nullable: Zoya the contractor has no department. In ER notation that is "exactly one" vs "zero or one" on the parent side.',
      scene: {
        active: ['cust', 'ord', 'dept', 'emp'],
        hot: ['cust-ord', 'dept-emp'],
        hide: ['prof'],
        dim: ['oi', 'prod'],
        packets: [
          { path: ['cust', 'ord'], label: '1 → many', tone: 'data' },
          { path: ['dept', 'emp'], label: '1 → many', tone: 'data', delay: 1.2 },
        ],
        tables: [
          {
            title: 'Orders per customer',
            cols: ['customer', 'orders'],
            rows: [
              ['Anil Kumar', '3'],
              ['Bela Singh', '2'],
              ['Chetan Rao', '3'],
              ['Gita Bose', '0'],
            ],
            hi: [3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: '1 : 1',
      tag: 'concept',
      title: 'One-to-one: a row and its partner',
      body:
        '**One-to-one** (1:1) means each row matches at most one row on the other side. Imagine an emp_profiles table with each employee’s photo and bio. Its key is the **same** emp_id, so no employee can have two profiles. Why not just add the columns to employees? Sometimes the data is big, rarely used, private or optional.',
      analogy: 'Each student has exactly one locker. The locker list uses the student number, and no student gets two lockers.',
      deeper:
        'Two ways to build it:\n\n```sql\n-- shared primary key (most common)\nCREATE TABLE emp_profiles (\n  emp_id INT PRIMARY KEY REFERENCES employees(emp_id),\n  bio    TEXT,\n  photo  BYTEA\n);\n-- or: its own id plus a UNIQUE foreign key\n--   emp_id INT UNIQUE NOT NULL REFERENCES employees\n```\n\nThe `UNIQUE` (or PK) on the FK column is what turns 1:N into 1:1. Reasons to split: large or rarely read columns (keeps the main table’s rows small and cache-friendly), different security (salary or medical data in a locked-down table), or optional data most rows don’t have. Otherwise, keep it in one table.',
      scene: {
        active: ['emp', 'prof'],
        hot: ['emp-prof'],
        dim: ['cust', 'ord', 'oi', 'prod', 'dept'],
        packets: [{ path: ['prof', 'emp'], label: 'emp_id (unique)', tone: 'ctrl' }],
        notes: [{ at: 'prof', text: 'hypothetical table', pos: 'left' }],
      },
    },
    {
      label: 'M : N',
      tag: 'concept',
      title: 'Many-to-many needs a junction table',
      body:
        'One order holds many products, and one product appears in many orders. That is **many-to-many** (M:N). No single foreign key can hold it. So we add a middle table, a **junction table**: order_items. Each row links one order to one product, with the quantity and price. One M:N becomes two 1:N links.',
      analogy: 'It’s like the club sign-up sheet: each line says "this student joined this club". Many students, many clubs, one simple list in between.',
      deeper:
        '```sql\nCREATE TABLE order_items (\n  order_id   INT REFERENCES orders(order_id),\n  product_id INT REFERENCES products(product_id),\n  quantity   INT NOT NULL CHECK (quantity > 0),\n  unit_price NUMERIC(10,2) NOT NULL,\n  PRIMARY KEY (order_id, product_id)\n);\n```\n\nThe **composite primary key** stops the same product appearing twice in one order. The junction table often carries facts about the relationship itself: `quantity`, and `unit_price` (the price **at the time of sale**, which is why order 107’s laptop shows 62000 while the list price is 65000). Other examples: students ↔ courses (enrollments), users ↔ roles, posts ↔ tags.',
      callout: { kind: 'key', text: 'Many-to-many is always stored as a junction table with two foreign keys, often as its composite primary key.' },
      scene: {
        active: ['ord', 'oi', 'prod'],
        hot: ['ord-oi', 'prod-oi'],
        hide: ['prof'],
        dim: ['cust', 'dept', 'emp'],
        packets: [
          { path: ['ord', 'oi'], label: 'order 101', tone: 'req' },
          { path: ['prod', 'oi'], label: 'products 1, 2', tone: 'res', delay: 1.2 },
        ],
        tables: [
          {
            title: 'order_items (101, 112)',
            cols: ['order_id', 'product_id', 'qty', 'unit_price'],
            rows: [
              ['101', '1 Laptop', '1', '65000'],
              ['101', '2 Headphones', '1', '3000'],
              ['112', '1 Laptop', '1', '65000'],
              ['112', '5 Monitor', '1', '15000'],
            ],
            hi: [0, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Self link',
      tag: 'example',
      title: 'A table can point at itself',
      body:
        'Employees have managers, and managers are employees too. So **manager_id** is a foreign key that points back into the **same** table. This is a **self-referencing** relationship, a one-to-many from a manager to their team. Asha, the CEO, has no manager, so her manager_id is NULL.',
      analogy: 'It’s like the class list where each student’s "buddy" column holds another student’s number from the same list.',
      deeper:
        '```sql\nmanager_id INT REFERENCES employees(emp_id)\n```\n\nTo read it, join the table to itself with two aliases:\n\n```sql\nSELECT e.name, m.name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id;\n```\n\nFor a whole chain (org chart depth, all reports under Vikram) use a recursive CTE. Other self-references: categories with parent categories, comment threads with reply-to, and a "friends" M:N between users (a junction table with two FKs to `users`).',
      scene: {
        active: ['emp'],
        hide: ['prof'],
        dim: ['cust', 'ord', 'oi', 'prod', 'dept'],
        notes: [{ at: 'emp', text: 'manager_id → emp_id\n(same table)', tone: 'ctrl', pos: 'top' }],
        tables: [
          {
            title: 'employees (manager_id)',
            cols: ['emp_id', 'name', 'manager_id'],
            rows: [
              ['1', 'Asha Rao', 'NULL'],
              ['2', 'Vikram Iyer', '1'],
              ['4', 'Rohan Das', '2'],
              ['6', 'Karan Mehta', '4'],
            ],
            hi: [0],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'ER diagram',
      tag: 'technique',
      title: 'Drawing it: the ER diagram',
      body:
        'An **ER diagram** (Entity-Relationship diagram) is a map of the tables and their links. Boxes are tables. Lines are relationships. Little marks at each end of a line say "one" or "many", and whether the link is required. Designers draw this map before writing any CREATE TABLE.',
      analogy: 'It’s like a family tree for your data: boxes for people, lines for how they’re related.',
      deeper:
        'In **crow’s-foot** notation, each line end has two marks: the inner one is the minimum, the outer one the maximum.\n\n- `||` exactly one\n- `o|` zero or one\n- `|<` one or many\n- `o<` zero or many\n\nSo customers `||——o<` orders reads "each order has exactly one customer; a customer has zero or many orders". Other notations exist (Chen’s diamonds, UML class diagrams). Tools: dbdiagram.io, draw.io, pgModeler, or reverse-engineering an existing DB in DBeaver or DataGrip. In design interviews, sketching entities, keys and cardinalities first is usually expected.',
      scene: {
        active: ['cust', 'ord', 'oi', 'prod', 'dept', 'emp', 'prof'],
        hot: ['cust-ord', 'ord-oi', 'prod-oi', 'dept-emp', 'emp-prof'],
        tables: [
          {
            title: 'Crow’s-foot marks',
            cols: ['mark', 'means'],
            rows: [
              ['||', 'exactly one'],
              ['o|', 'zero or one'],
              ['|<', 'one or many'],
              ['o<', 'zero or many'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Which key?',
      tag: 'tradeoff',
      title: 'Natural keys vs surrogate keys',
      body:
        'A **natural key** is a real-world value, such as an email address. A **surrogate key** is a made-up number with no meaning, such as customer_id. Our data shows why made-up keys are safer: Anil and Faisal share an email, Deepa has none, and people change emails. A meaningless number never needs to change.',
      analogy: 'Your name is a natural key, but two students can share a name and people can change theirs. The school gives you a student number instead.',
      deeper:
        '- **Natural** (email, ISBN, country code): meaningful, no extra column, but may change, repeat, be missing, or be long. Changing a PK means updating every FK that points at it.\n- **Surrogate** (identity integer, UUID): stable, compact, uniform for joins; but needs an extra `UNIQUE` constraint on the natural key to prevent duplicates, or you can insert the same person twice.\n\nCommon practice: surrogate PK + `UNIQUE` on the natural key where it should be unique. Natural keys still work well for stable codes (ISO country `IN`, currency `INR`) and for junction tables (`(order_id, product_id)`).',
      callout: { kind: 'tip', text: 'A surrogate key does not make duplicates impossible by itself. Add UNIQUE on the real-world identifier if it must be unique.' },
      scene: {
        active: ['cust'],
        hide: ['prof'],
        dim: ['ord', 'oi', 'prod', 'dept', 'emp'],
        notes: [{ at: 'cust', text: 'email can’t be the PK', tone: 'bad', pos: 'bottom' }],
        tables: [
          {
            title: 'customers.email',
            cols: ['customer_id', 'name', 'email'],
            rows: [
              ['1', 'Anil Kumar', 'anil@mail.com'],
              ['4', 'Deepa Nair', 'NULL'],
              ['6', 'Faisal Ahmed', 'anil@mail.com'],
            ],
            hi: [0, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: three shapes of relationship',
      body:
        'Split data into one table per thing, and link them with keys. **1:N**: the foreign key sits on the many side. **1:1**: a foreign key that is also unique. **M:N**: a junction table with two foreign keys. Draw it as an **ER diagram** first, and prefer **surrogate** keys, with UNIQUE on real-world identifiers.',
      deeper:
        'Interview checklist:\n\n- Name the entities, attributes, keys and cardinalities before writing SQL.\n- 1:N: FK on the child (many) side; decide nullable (optional) vs NOT NULL (required).\n- 1:1: shared PK, or FK + UNIQUE; justify why it is split.\n- M:N: junction table, composite PK or surrogate PK + UNIQUE pair; store relationship attributes there (quantity, price at time of sale, enrolled_on).\n- Self-reference for hierarchies (manager_id, parent_id), queried with self joins or recursive CTEs.\n- Surrogate vs natural keys: stability vs meaning.',
      scene: {
        active: ['ord', 'oi', 'prod', 'emp', 'prof', 'cust', 'dept'],
        hot: ['ord-oi', 'prod-oi'],
        notes: [{ at: 'oi', text: 'M:N = two 1:N', tone: 'ok', pos: 'bottom' }],
      },
    },
  ],
  devNotes: [
    'Index foreign-key columns on the child side (`orders.customer_id`, `order_items.product_id`); joins and parent deletes depend on them.',
    'For a junction table, the composite PK `(a_id, b_id)` serves lookups by `a_id`; add a second index on `(b_id, a_id)` if you also query from the other side.',
    'Store facts that belong to the relationship (quantity, price at time of sale, role, joined_at) on the junction table, not on either parent.',
    'ORMs map these directly: `hasMany`/`belongsTo` (1:N), `hasOne` (1:1), and `belongsToMany` or `@ManyToMany` with a join table (M:N).',
  ],
  interview: [
    {
      q: 'How do you model a many-to-many relationship, for example students and courses?',
      a: 'With a **junction table** (also called an associative or bridge table):\n\n```sql\nCREATE TABLE enrollments (\n  student_id  INT REFERENCES students,\n  course_id   INT REFERENCES courses,\n  enrolled_on DATE NOT NULL,\n  grade       TEXT,\n  PRIMARY KEY (student_id, course_id)\n);\n```\n\nThe two foreign keys turn one M:N into two 1:N relationships. The composite PK prevents duplicate enrollments, and the table holds facts about the relationship itself (date, grade). Add an index on `(course_id, student_id)` for lookups from the course side.',
    },
    {
      q: 'Where does the foreign key go in a one-to-many relationship, and why?',
      a: 'On the **many** (child) side. Each order row holds a single `customer_id`, because each order belongs to one customer. Putting it on the parent would need a list of order ids in one column, which breaks first normal form and can’t be enforced or indexed properly. Decide whether the FK is `NOT NULL` (the child must have a parent) or nullable (optional, like an employee without a department), and index it for joins.',
    },
    {
      q: 'Natural key or surrogate key: which would you choose?',
      a: 'Usually a **surrogate** key (identity integer or UUID) as the primary key, plus a `UNIQUE` constraint on the natural key. Natural keys such as email or phone change, can repeat (our customers table has a duplicate email) or be missing, and changing a PK cascades to every FK. Surrogates are stable and compact for joins. Natural keys are fine when they are truly stable and short: ISO country or currency codes, or the composite key of a junction table.',
    },
  ],
  pitfalls: [
    'Storing a comma-separated list of ids in one column (`product_ids = \'1,2,5\'`) instead of a junction table; it can’t be joined, indexed or constrained.',
    'Using a surrogate key without a UNIQUE constraint on the real identifier, which silently allows duplicate customers.',
    'Splitting into 1:1 tables without a reason; every read then needs an extra join.',
    'Forgetting optionality: making an FK `NOT NULL` when the relationship is optional (or the reverse).',
  ],
};

/* ───────────────────────── Lesson 4: Normalization (topology) ───────────────────────── */
const normalization: Lesson = {
  id: 'sq-normalization',
  title: 'Normalization: 1NF to BCNF',
  minutes: 15,
  level: 'Intermediate',
  summary: 'Split tables so each fact is stored exactly once, learn the normal forms interviewers ask about, and know when to break the rules on purpose.',
  bigIdea: 'Normalization is like keeping one contact card per friend instead of writing their address on every birthday card: change it once and it is right everywhere.',
  learn: [
    'The three anomalies that duplicated data causes',
    '1NF: one value per cell, no repeating groups',
    '2NF and 3NF: every column depends on the key, the whole key, and nothing but the key',
    'BCNF, the stricter version of 3NF',
    'When to denormalize, and what a star schema is',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'flat', kind: 'table', x: 140, y: 100, label: 'wide_orders', sub: 'everything in one sheet', info: 'One row per product per order, with customer and product details copied onto every row.' },
      { id: 'cust', kind: 'table', x: 360, y: 90, label: 'customers', sub: 'customer_id → name, city', info: 'Each customer’s details stored once.' },
      { id: 'ord', kind: 'table', x: 560, y: 90, label: 'orders', sub: 'order_id → customer_id, date', info: 'One row per order.' },
      { id: 'prod', kind: 'table', x: 720, y: 230, label: 'products', sub: 'product_id → name, category', info: 'Each product’s details stored once.' },
      { id: 'oi', kind: 'table', x: 540, y: 250, label: 'order_items', sub: '(order_id, product_id) → qty', info: 'Facts that depend on the whole composite key.' },
      { id: 'fact', kind: 'table', x: 460, y: 370, label: 'fact_sales', sub: 'one row per sale line', info: 'Star schema fact table: measures (quantity, amount) plus keys to the dimensions.' },
      { id: 'date', kind: 'table', x: 700, y: 390, label: 'dim_date', sub: 'date, month, quarter', info: 'A dimension table describing each calendar day.' },
    ],
    links: [
      { from: 'flat', to: 'cust', label: 'split', dashed: true },
      { from: 'cust', to: 'ord', label: '1 : N' },
      { from: 'ord', to: 'oi', label: '1 : N' },
      { from: 'prod', to: 'oi', label: '1 : N' },
      { from: 'fact', to: 'cust' },
      { from: 'fact', to: 'prod' },
      { from: 'fact', to: 'date' },
    ],
  },
  steps: [
    {
      label: 'Wide sheet',
      tag: 'problem',
      title: 'One wide table that repeats itself',
      body:
        'Here is a single table holding orders, customers and products together. Look at Anil: his name and city appear on every line he bought. Laptop’s category appears on every laptop line. The same fact is written many times. That is called **redundancy**, and it causes real bugs.',
      analogy: 'It’s like writing your friend’s address on every birthday card you keep, instead of once in your contacts.',
      deeper:
        '**Normalization** is the process of organizing columns into tables so each fact is stored once, using **functional dependencies**: `X → Y` means "if you know X, Y is fixed". Here:\n\n- `customer_name → city`\n- `product → category, price`\n- `order_id → order_date, customer_name`\n- `(order_id, product) → quantity`\n\nThe only key of `wide_orders` is `(order_id, product)`, yet most columns depend on just part of it or on a non-key column. The normal forms (1NF → 2NF → 3NF → BCNF) are a checklist for spotting and removing those dependencies, by splitting the table without losing information (a *lossless* decomposition).',
      scene: {
        active: ['flat'],
        hide: ['cust', 'ord', 'prod', 'oi', 'fact', 'date'],
        tables: [
          {
            title: 'wide_orders',
            cols: ['order', 'customer', 'city', 'product', 'category', 'qty'],
            rows: [
              ['101', 'Anil Kumar', 'Mumbai', 'Laptop', 'Electronics', '1'],
              ['101', 'Anil Kumar', 'Mumbai', 'Headphones', 'Electronics', '1'],
              ['103', 'Anil Kumar', 'Mumbai', 'Monitor', 'Electronics', '2'],
              ['110', 'Faisal Ahmed', 'Hyderabad', 'Headphones', 'Electronics', '1'],
            ],
            hi: [0, 1, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Anomalies',
      tag: 'problem',
      title: 'Three kinds of trouble',
      body:
        'Repeated data causes three **anomalies** (ways data goes wrong). **Update**: Anil moves city, and you must fix every one of his rows; miss one and the data disagrees. **Insert**: you can’t add a new product until someone orders it. **Delete**: delete Faisal’s only order and you also lose the only record of Faisal.',
      analogy: 'Change your friend’s address on some birthday cards but not others, and now you don’t know which one is right.',
      deeper:
        '- **Update anomaly**: one real-world change needs many row changes. A partial update leaves contradictory data (Anil in Mumbai on one row, Pune on another).\n- **Insert anomaly**: you can’t record one fact without another. A new product can’t exist without an order, because `(order_id, product)` is the key and `order_id` can’t be NULL.\n- **Delete anomaly**: deleting one fact destroys an unrelated one. Order 110 is Faisal’s only order, so deleting it erases his city.\n\nAll three disappear once each fact lives in exactly one row of one table.',
      callout: { kind: 'key', text: 'The goal of normalization: every fact stored once, so it can’t contradict itself.' },
      scene: {
        active: ['flat'],
        hide: ['cust', 'ord', 'prod', 'oi', 'fact', 'date'],
        notes: [{ at: 'flat', text: 'update · insert · delete\nanomalies', tone: 'bad', pos: 'right' }],
        tables: [
          {
            title: 'Anomalies',
            cols: ['type', 'example'],
            rows: [
              ['update', 'Anil moves: fix 5 rows'],
              ['insert', 'new product, no order yet'],
              ['delete', 'drop order 110, lose Faisal'],
            ],
            hi: [0, 1, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: '1NF',
      tag: 'concept',
      title: 'First Normal Form: one value per box',
      body:
        '**1NF** (First Normal Form) has simple rules. Each cell holds **one** value, not a list. There are no repeating columns like product1, product2, product3. And every row can be told apart by a key. A cell saying "Laptop, Headphones" breaks 1NF. Fix it with one row per product.',
      analogy: 'It’s like a form that gives one box per answer. You don’t squeeze three phone numbers into one box; you add a line for each.',
      deeper:
        'Violations:\n\n```text\norder | products\n101   | Laptop, Headphones        -- list in one cell\n\norder | product1 | product2 | product3   -- repeating group\n```\n\nFixed (1NF):\n\n```text\norder | product\n101   | Laptop\n101   | Headphones\n```\n\nWhy it matters: you can’t index, join, constrain or count values hidden inside a string, and `LIKE \'%Laptop%\'` queries are slow and wrong (it also matches "Laptop Bag"). PostgreSQL arrays and JSONB technically allow lists in a cell; use them for data you read as a whole, not for things you join or filter on often.',
      scene: {
        active: ['flat'],
        hide: ['cust', 'ord', 'prod', 'oi', 'fact', 'date'],
        tables: [
          {
            title: 'Not 1NF → 1NF',
            cols: ['order', 'products'],
            rows: [
              ['101', 'Laptop, Headphones  ✕'],
              ['101', 'Laptop  ✓'],
              ['101', 'Headphones  ✓'],
            ],
            hi: [1, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: '2NF',
      tag: 'concept',
      title: 'Second Normal Form: depend on the whole key',
      body:
        'Our key is two columns together: order and product. **2NF** says every other column must depend on the **whole** key, not just part of it. Quantity needs both (how many laptops in order 101). But category depends only on the product. So product details move to their own **products** table.',
      analogy: 'A sign-up sheet line "Priya joined Chess" can say when she joined. It shouldn’t also list the chess club’s meeting room; that belongs on the club’s own page.',
      deeper:
        '2NF = 1NF + **no partial dependency**: no non-key column depends on a proper subset of a composite candidate key.\n\nIn `wide_orders` with key `(order_id, product)`:\n\n- `product → category, price` (partial: only part of the key)\n- `order_id → order_date, customer` (partial)\n- `(order_id, product) → quantity` (full, stays)\n\nSplit:\n\n```text\nproducts(product_id PK, name, category, price)\norders(order_id PK, order_date, customer_name, city)\norder_items(order_id, product_id, quantity)  PK (order_id, product_id)\n```\n\nA table whose key is a single column is automatically in 2NF once it is in 1NF.',
      scene: {
        active: ['prod', 'oi', 'ord'],
        hot: ['prod-oi', 'ord-oi'],
        hide: ['cust', 'fact', 'date'],
        dim: ['flat'],
        tables: [
          {
            title: 'Dependencies',
            cols: ['column', 'depends on'],
            rows: [
              ['quantity', '(order, product) ✓'],
              ['category', 'product only ✕'],
              ['order_date', 'order only ✕'],
            ],
            hi: [1, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: '3NF',
      tag: 'concept',
      title: 'Third Normal Form: nothing but the key',
      body:
        'Now orders holds order_id, date, customer name and city. City depends on the **customer**, not on the order. That is a chain: order → customer → city. **3NF** says no column may depend on another non-key column. So customer details move to a **customers** table, and orders keeps just the customer_id.',
      analogy: 'A birthday card should say who it is for. Their address belongs on their contact card, not on every card you send them.',
      deeper:
        '3NF = 2NF + **no transitive dependency**: no non-key column depends on another non-key column.\n\n`order_id → customer_id → city` is transitive, so split:\n\n```text\ncustomers(customer_id PK, name, email, city)\norders(order_id PK, customer_id FK, order_date, status)\n```\n\nThe classic summary: *every non-key attribute must depend on the key, the whole key, and nothing but the key.* The company DB is in 3NF. Note `order_items.unit_price` is **not** a 3NF violation: it is the price at the time of sale, a fact about the order line, not a copy of `products.price`.',
      callout: { kind: 'key', text: '1NF: one value per cell. 2NF: the whole key. 3NF: nothing but the key.' },
      scene: {
        active: ['cust', 'ord', 'oi', 'prod'],
        hot: ['cust-ord', 'flat-cust'],
        hide: ['fact', 'date'],
        dim: ['flat'],
        packets: [{ path: ['flat', 'cust'], label: 'move city', tone: 'data' }],
        tables: [
          {
            title: 'Transitive chain',
            cols: ['from', 'to'],
            rows: [
              ['order_id', 'customer_id'],
              ['customer_id', 'city'],
              ['⇒ order_id', 'city  ✕'],
            ],
            hi: [2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'BCNF',
      tag: 'concept',
      title: 'BCNF: every decider must be a key',
      body:
        '**BCNF** (Boyce–Codd Normal Form) is a slightly stricter 3NF. If one column decides another, the deciding column must be a key. Example: a tutoring table of (student, subject, tutor), where each tutor teaches only one subject. Tutor decides subject, but tutor alone isn’t a key. Split it into (tutor, subject) and (student, tutor).',
      analogy: 'If knowing the coach always tells you the sport, the "coach → sport" fact belongs on one coach list, not copied onto every player’s line.',
      deeper:
        'BCNF: for every non-trivial dependency `X → Y`, `X` must be a **superkey**.\n\n`tutoring(student, subject, tutor)`, rules: each tutor teaches one subject (`tutor → subject`); each student has one tutor per subject (`(student, subject) → tutor`). Candidate keys: `(student, subject)` and `(student, tutor)`. All columns are part of some key, so it **is** in 3NF, but `tutor → subject` has a non-superkey on the left, so it is **not** BCNF. Changing a tutor’s subject needs many row updates.\n\nDecompose into `tutors(tutor PK, subject)` and `tutoring(student, tutor)`. Trade-off: BCNF decomposition can lose the ability to enforce `(student, subject)` uniqueness with a simple constraint, which is why 3NF is the usual target.',
      scene: {
        active: ['cust', 'ord', 'oi', 'prod'],
        hide: ['fact', 'date', 'flat'],
        tables: [
          {
            title: 'tutoring (3NF, not BCNF)',
            cols: ['student', 'subject', 'tutor'],
            rows: [
              ['Asha', 'Maths', 'Mr Rao'],
              ['Ravi', 'Maths', 'Mr Rao'],
              ['Asha', 'Physics', 'Ms Iyer'],
              ['tutor → subject', '', 'not a key ✕'],
            ],
            hi: [3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Result',
      tag: 'example',
      title: 'The result: our company schema',
      body:
        'After the splits, each fact lives in one place. A customer’s city is in customers. A product’s category is in products. Which products are in which order is in order_items. Changing Anil’s city is now **one** update. Joins put the wide view back together whenever you need it.',
      analogy: 'Now each friend has one contact card. When someone moves, you fix one card, and every birthday card you print from it is right.',
      deeper:
        'Rebuild the original wide view with joins (one row per order line):\n\n```sql\nSELECT o.order_id, c.name, c.city, p.name AS product, p.category, oi.quantity\nFROM orders o\nJOIN customers c    ON c.customer_id = o.customer_id\nJOIN order_items oi ON oi.order_id  = o.order_id\nJOIN products p     ON p.product_id = oi.product_id\nORDER BY o.order_id;   -- 17 rows\n```\n\nThe decomposition is **lossless**: the join returns exactly the original rows, because each split is along a key. Normalized schemas suit **OLTP** (many small reads and writes): writes touch one row, and constraints keep data consistent. The cost is more joins on reads.',
      scene: {
        active: ['cust', 'ord', 'oi', 'prod'],
        hot: ['cust-ord', 'ord-oi', 'prod-oi'],
        hide: ['fact', 'date', 'flat'],
        packets: [
          { path: ['cust', 'ord', 'oi'], label: 'JOIN', tone: 'ok' },
          { path: ['prod', 'oi'], label: 'JOIN', tone: 'ok', delay: 1.0 },
        ],
      },
    },
    {
      label: 'Denormalize',
      tag: 'tradeoff',
      title: 'When to break the rules on purpose',
      body:
        'Joins cost time. When a page reads the same data millions of times and it rarely changes, teams sometimes **denormalize**: they store a copy on purpose. For example, an **order_total** column on orders so a list page doesn’t sum the items every time. The price: you must keep the copy in sync.',
      analogy: 'It’s like sticking a note with the total on the front of a receipt folder. Reading is instant, but if you add a receipt, you must remember to fix the note.',
      deeper:
        'Good reasons to denormalize:\n\n- **Read-heavy hot paths**: counters (`likes_count`), cached totals, a copied `customer_name` on an invoice.\n- **Reporting / analytics**: wide, pre-joined tables are faster to scan.\n- **History**: an invoice must keep the address used *at that time* (this is a legitimate fact, like `unit_price`).\n\nWays to keep copies correct: update them in the same transaction, use triggers, use materialized views, or rebuild them in a batch job. Measure first; often an index or a materialized view solves the read problem without changing the base tables. Rule of thumb: normalize by default (OLTP), denormalize deliberately for read performance.',
      scene: {
        active: ['ord'],
        hot: ['ord-oi'],
        hide: ['fact', 'date', 'flat'],
        notes: [{ at: 'ord', text: '+ order_total (copy)', tone: 'data', pos: 'bottom' }],
        packets: [{ path: ['oi', 'ord'], label: 'SUM(qty × price)', tone: 'data' }],
      },
    },
    {
      label: 'Star schema',
      tag: 'example',
      title: 'Star schema for reports',
      body:
        'Reporting databases often use a **star schema**: one big **fact** table of events (each sale line, with amounts) in the middle, surrounded by **dimension** tables that describe them (customer, product, date). Drawn out, it looks like a star. It is denormalized on purpose so reports need few joins.',
      analogy: 'It’s like a till roll of every sale in the middle, with reference cards around it: who bought, what they bought, and which day it was.',
      deeper:
        '- **Fact table** (`fact_sales`): numeric measures (quantity, amount) plus foreign keys to dimensions. Very long, append-mostly.\n- **Dimension tables** (`dim_customer`, `dim_product`, `dim_date`): descriptive attributes used to filter and group, often denormalized (product with category and brand in one table).\n- A **snowflake schema** normalizes the dimensions further (category in its own table).\n\n```sql\nSELECT d.month, p.category, SUM(f.amount)\nFROM fact_sales f\nJOIN dim_date d    ON d.date_key = f.date_key\nJOIN dim_product p ON p.product_key = f.product_key\nGROUP BY d.month, p.category;\n```\n\nThis is the **OLAP** world (Snowflake, BigQuery, Redshift), as opposed to OLTP.',
      scene: {
        active: ['fact', 'cust', 'prod', 'date'],
        hot: ['fact-cust', 'fact-prod', 'fact-date'],
        hide: ['flat', 'ord', 'oi'],
        notes: [{ at: 'fact', text: 'fact in the middle', tone: 'ok', pos: 'left' }],
        tables: [
          {
            title: 'Star schema',
            cols: ['table', 'holds'],
            rows: [
              ['fact_sales', 'qty, amount, keys'],
              ['dim_customer', 'name, city'],
              ['dim_product', 'name, category'],
              ['dim_date', 'day, month, quarter'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: store each fact once',
      body:
        'Repeated data leads to **update, insert and delete anomalies**. **1NF**: one value per cell. **2NF**: depend on the whole key. **3NF**: nothing but the key. **BCNF**: every decider is a key. Normalize by default for everyday apps, and denormalize on purpose, such as a **star schema**, for reports and read-heavy pages.',
      deeper:
        'Interview one-liners:\n\n- **1NF**: atomic values, no repeating groups, a key exists.\n- **2NF**: 1NF + no partial dependency on part of a composite key.\n- **3NF**: 2NF + no transitive dependency (non-key → non-key).\n- **BCNF**: every determinant is a superkey; stricter than 3NF, differs only when there are overlapping candidate keys.\n- 4NF/5NF deal with multi-valued and join dependencies, rarely asked.\n- Denormalize for measured read performance or history; keep copies in sync with transactions, triggers or materialized views.\n- OLTP: normalized. OLAP: star or snowflake schemas.',
      scene: {
        active: ['cust', 'ord', 'oi', 'prod'],
        hot: ['cust-ord', 'ord-oi', 'prod-oi'],
        hide: ['fact', 'date'],
        dim: ['flat'],
        notes: [{ at: 'oi', text: 'each fact once', tone: 'ok', pos: 'bottom' }],
      },
    },
  ],
  devNotes: [
    'Default to 3NF for transactional (OLTP) schemas; it keeps writes simple and lets constraints guard consistency.',
    'Distinguish true duplication from historical facts: `order_items.unit_price` and an invoice’s billing address are facts at a point in time, not denormalization.',
    'Before denormalizing, try an index, a covering index or a materialized view; denormalize only after measuring.',
    'If you denormalize, own the sync: same-transaction updates, triggers or change-data-capture, plus a periodic job that checks for drift.',
    'Analytics warehouses (BigQuery, Snowflake, Redshift) favour star schemas and wide tables because columnar storage makes scans cheap and joins comparatively expensive.',
  ],
  interview: [
    {
      q: 'Explain 1NF, 2NF and 3NF with an example.',
      a: 'Start from `wide_orders(order_id, product, customer, city, category, qty)`. **1NF**: one value per cell, so one row per product instead of a list. **2NF**: no partial dependencies on the composite key `(order_id, product)`: `category` depends only on `product`, so move it to `products`; `customer` depends only on `order_id`, so move it to `orders`. **3NF**: no transitive dependencies: `order_id → customer → city`, so move `city` to `customers`. Result: customers, orders, products, order_items. "The key, the whole key, and nothing but the key."',
    },
    {
      q: 'What is the difference between 3NF and BCNF?',
      a: '3NF allows a dependency `X → A` when `A` is part of some candidate key (a *prime* attribute); BCNF does not: every determinant must be a superkey. They differ only with overlapping candidate keys. Example: `tutoring(student, subject, tutor)` with `tutor → subject` and key `(student, subject)`. It is in 3NF because `subject` is prime, but not BCNF because `tutor` isn’t a superkey. Splitting into `(tutor, subject)` and `(student, tutor)` reaches BCNF but can lose a constraint that was easy to enforce before.',
    },
    {
      q: 'When would you denormalize?',
      a: 'When measurements show joins or aggregations on a hot read path are too slow, and the data is read far more than written: cached counters, an `order_total` column, a pre-joined reporting table, or a star schema in a warehouse. Also when storing history that must not change (price or address at the time of sale). The cost is keeping copies in sync, so I would use same-transaction updates, triggers or materialized views, and try indexes or materialized views first.',
    },
    {
      q: 'What are update, insert and delete anomalies?',
      a: 'Problems caused by storing the same fact in many rows. **Update anomaly**: changing a fact needs many row updates; missing one leaves contradictions (a customer with two cities). **Insert anomaly**: you can’t store a fact without an unrelated one (no product without an order). **Delete anomaly**: deleting one fact destroys another (deleting a customer’s only order erases the customer). Normalization removes them by storing each fact once.',
    },
  ],
  pitfalls: [
    'Treating normalization as "more tables is always better"; over-splitting (needless 1:1 tables) adds joins without removing any redundancy.',
    'Calling every copied column a violation; snapshot values like price at time of sale are legitimate facts.',
    'Denormalizing before measuring, then shipping bugs where the copy drifts from the source.',
    'Storing lists in a delimited string column, which breaks 1NF and makes filtering and joining unreliable.',
  ],
};

const chapter: Chapter = {
  id: 'sq-design',
  num: 7,
  title: 'Changing Data & Schema Design',
  blurb: 'Insert, update and delete rows safely, build tables with constraints and views, and design schemas with the right relationships and normal forms.',
  lessons: [insertUpdateDelete, ddlConstraints, relationshipsModeling, normalization],
  quiz: [
    {
      q: 'You run `UPDATE employees SET salary = 50000;` in autocommit mode. What happens?',
      options: [
        'PostgreSQL refuses because there is no WHERE clause',
        'Only the first row is updated',
        'Every row in employees gets salary 50000, and it is committed immediately',
        'The update waits for a COMMIT',
      ],
      answer: 2,
      explain: 'Without WHERE, UPDATE touches every row. In autocommit mode the statement commits as soon as it succeeds, so there is no undo.',
    },
    {
      q: 'Which statement best describes TRUNCATE compared with DELETE?',
      options: [
        'TRUNCATE removes all rows quickly, cannot take a WHERE clause, and does not fire per-row triggers',
        'TRUNCATE removes the table structure as well as the rows',
        'TRUNCATE can delete selected rows faster than DELETE',
        'TRUNCATE ignores foreign keys that reference the table',
      ],
      answer: 0,
      explain: 'TRUNCATE throws away all rows at once, keeps the table, and refuses if other tables reference it unless CASCADE is given. DROP removes the structure.',
    },
    {
      q: 'Product 2 already exists. What does this do?\n\n```sql\nINSERT INTO products (product_id, name, category, price)\nVALUES (2, \'Headphones\', \'Electronics\', 2500)\nON CONFLICT (product_id) DO UPDATE SET price = EXCLUDED.price;\n```',
      options: [
        'Fails with a duplicate-key error',
        'Inserts a second row with product_id 2',
        'Does nothing because the row exists',
        'Updates product 2’s price to 2500',
      ],
      answer: 3,
      explain: 'ON CONFLICT catches the primary-key clash, and EXCLUDED refers to the row you tried to insert, so the existing row’s price becomes 2500.',
    },
    {
      q: 'Deleting a parent order should automatically delete its order_items rows. Which foreign-key option fits?',
      options: ['ON DELETE RESTRICT', 'ON DELETE CASCADE', 'ON DELETE SET NULL', 'No option; use a CHECK constraint'],
      answer: 1,
      explain: 'CASCADE deletes the child rows along with the parent, which suits "part-of" data such as order lines.',
    },
    {
      q: 'How should you store which students are enrolled in which courses?',
      options: [
        'A comma-separated course list column on students',
        'A student_id column on courses',
        'A junction table enrollments(student_id, course_id) with two foreign keys',
        'One table with columns course1, course2, course3',
      ],
      answer: 2,
      explain: 'Many-to-many relationships need a junction table; it turns M:N into two 1:N links and can carry facts such as the enrolment date.',
    },
    {
      q: 'In orders(order_id PK, customer_id, customer_city), customer_city depends on customer_id. Which normal form does this break?',
      options: ['1NF', '2NF', 'BCNF only', '3NF'],
      answer: 3,
      explain: 'order_id → customer_id → customer_city is a transitive dependency (a non-key column depending on another non-key column), which 3NF forbids. With a single-column key there are no partial dependencies, so 2NF holds.',
    },
    {
      q: 'Which is true of a materialized view in PostgreSQL?',
      options: [
        'It stores the query result and stays stale until REFRESH MATERIALIZED VIEW is run',
        'It re-runs its query on every read, like a normal view',
        'It is updated automatically on every insert into the base tables',
        'It cannot be indexed',
      ],
      answer: 0,
      explain: 'A materialized view saves the result physically, so reads are fast and it can be indexed, but it only changes when you refresh it.',
    },
  ],
  terms: {
    DML: { full: 'Data Manipulation Language', desc: 'SQL statements that change rows: INSERT, UPDATE, DELETE, MERGE.' },
    DDL: { full: 'Data Definition Language', desc: 'SQL statements that define structure: CREATE, ALTER, DROP, TRUNCATE.' },
    DQL: { full: 'Data Query Language', desc: 'The querying part of SQL: SELECT.' },
    PK: { full: 'Primary Key', desc: 'The column(s) that uniquely identify each row; unique and NOT NULL.' },
    FK: { full: 'Foreign Key', desc: 'A column that must match a key in another (or the same) table.' },
    ER: { full: 'Entity-Relationship', desc: 'A way of modelling data as entities (tables) and the relationships between them.' },
    ERD: { full: 'Entity-Relationship Diagram', desc: 'A drawing of tables and their relationships, often in crow’s-foot notation.' },
    BCNF: { full: 'Boyce–Codd Normal Form', desc: 'A stricter 3NF: every determinant must be a superkey.' },
    OLTP: { full: 'Online Transaction Processing', desc: 'Workloads of many small, fast reads and writes, such as an online shop’s orders.' },
    OLAP: { full: 'Online Analytical Processing', desc: 'Workloads of large analytical queries over lots of data, such as reports and dashboards.' },
  },
};

export default chapter;
