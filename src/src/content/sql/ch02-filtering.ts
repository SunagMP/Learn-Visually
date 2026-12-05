import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: WHERE ───────────────────────── */
const where: Lesson = {
  id: 'sq-where',
  title: 'WHERE: Picking the Rows You Want',
  minutes: 11,
  level: 'Beginner',
  summary: 'WHERE keeps only the rows that pass a test, using comparisons, AND/OR/NOT, IN, BETWEEN and pattern matching.',
  bigIdea: 'WHERE is like a bouncer at a door with a checklist: each row walks up, the bouncer checks the rule, and only rows that pass get in.',
  learn: [
    'How to compare values with =, <>, <, >, <= and >=',
    'How to combine tests with AND, OR and NOT, and why brackets matter',
    'Shortcuts for lists (IN) and ranges (BETWEEN)',
    'How to search text patterns with LIKE and ILIKE',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Too many',
      tag: 'problem',
      title: 'Only the high earners, please',
      body:
        'So far every query returned every row. But we often want only some rows, like “who earns more than 100000?”. Add **WHERE** and a test. The database checks the test on each row and keeps only the rows where it is true. Here 8 of the 15 employees pass.',
      analogy: 'The bouncer’s checklist says “salary over 100000 only”. Each employee walks up, gets checked, and only 8 make it inside.',
      deeper:
        '`WHERE` filters rows **before** they reach the select list. The condition is evaluated once per row and the row is kept only if the result is **TRUE**.\n\n```sql\nSELECT name, salary\nFROM employees\nWHERE salary > 100000;\n```\n\nThis returns 8 rows. Rows where the condition is FALSE **or NULL** are discarded, a detail that becomes very important in the NULL lesson. In relational algebra this is **selection** (σ), as opposed to projection (choosing columns).',
      scene: { sql: 'SELECT name, salary\nFROM employees\nWHERE salary > 100000;' },
    },
    {
      label: 'Compare',
      tag: 'concept',
      title: 'Comparison operators',
      body:
        'Tests use **comparison operators**: `=` equal, `<>` not equal, `<` less, `>` greater, `<=` and `>=`. Text must match exactly, including capital letters. Try `title = \'engineer\'`: zero rows! The real title is “Engineer” with a capital E. Change it and run again to see Karan and Sneha.',
      analogy: 'The bouncer is very strict about spelling. “engineer” on the list doesn’t match “Engineer” on the badge, so nobody gets in.',
      deeper:
        'Operators: `=`, `<>` (standard) or `!=` (also accepted), `<`, `>`, `<=`, `>=`. They work on numbers, text (alphabetical by collation), dates and booleans.\n\n```sql\nSELECT name, title\nFROM employees\nWHERE title = \'engineer\';   -- 0 rows: case-sensitive\n```\n\nPostgreSQL text comparison is **case-sensitive** by default. MySQL and SQL Server usually use case-insensitive collations, so the same query would match there. This difference catches people moving between engines. Use `LOWER(title) = \'engineer\'` or `ILIKE` for a case-insensitive match.',
      callout: { kind: 'warn', text: 'In PostgreSQL, `\'Engineer\' = \'engineer\'` is false. Text matching cares about capital letters.' },
      scene: { sql: 'SELECT name, title\nFROM employees\nWHERE title = \'engineer\';' },
    },
    {
      label: 'AND',
      tag: 'technique',
      title: 'AND: both must be true',
      body:
        'Use **AND** to join two tests. A row gets in only if **both** are true. Here we want people in department 1 (Engineering) **and** earning at least 100000. That gives Vikram, Rohan and Priya. Karan and Sneha are in Engineering but earn less, so they stay outside.',
      analogy: 'The bouncer now checks two things: “are you on the Engineering list?” and “are you over 100000?”. You need a yes to both.',
      deeper:
        '`AND` returns TRUE only when both sides are TRUE.\n\n```sql\nSELECT name, title, salary\nFROM employees\nWHERE dept_id = 1\n  AND salary >= 100000;\n```\n\nResult: Vikram (180000), Rohan (120000), Priya (120000). Each extra `AND` narrows the result. The optimiser may evaluate the conditions in any order, so do not rely on `AND` to “guard” a later condition the way `&&` does in programming languages; use `CASE` if you need guaranteed order.',
      scene: { sql: 'SELECT name, title, salary\nFROM employees\nWHERE dept_id = 1\n  AND salary >= 100000;' },
    },
    {
      label: 'OR trap',
      tag: 'example',
      title: 'OR, and the bracket trap',
      body:
        '**OR** lets a row in if **either** test is true. We want Sales (2) or Marketing (3) people earning over 100000. Run it: Divya and Farhan sneak in at 65000! Why? SQL does **AND before OR**, like × before + in maths. So it read “dept 2, OR (dept 3 and rich)”.',
      analogy: 'The bouncer read the rule as “anyone from Sales, or rich people from Marketing”, not what you meant. A badly written rule lets the wrong people in.',
      deeper:
        'Precedence: `NOT` binds tightest, then `AND`, then `OR`. So:\n\n```sql\nWHERE dept_id = 2 OR dept_id = 3 AND salary > 100000\n-- is read as\nWHERE dept_id = 2 OR (dept_id = 3 AND salary > 100000)\n```\n\nThat returns 5 rows: all four Sales people (including Divya and Farhan at 65000) plus Neha. This is one of the most common logic bugs in real code, especially when an `OR` is added to an existing filter.',
      scene: { sql: 'SELECT name, dept_id, salary\nFROM employees\nWHERE dept_id = 2 OR dept_id = 3\n  AND salary > 100000;' },
    },
    {
      label: 'Brackets',
      tag: 'technique',
      title: 'Brackets fix it',
      body:
        'Put brackets around the OR part: `(dept_id = 2 OR dept_id = 3) AND salary > 100000`. Brackets are worked out first, just like in maths. Now we get exactly what we meant: Meera, Arjun and Neha. A good habit is to add brackets whenever you mix AND and OR.',
      analogy: 'Now the checklist says clearly: “first, are you from Sales or Marketing? Then, are you over 100000?”. No confusion.',
      deeper:
        '```sql\nSELECT name, dept_id, salary\nFROM employees\nWHERE (dept_id = 2 OR dept_id = 3)\n  AND salary > 100000;\n```\n\nResult: 3 rows (Meera 170000, Arjun 110000, Neha 105000). `NOT` flips a condition: `WHERE NOT (salary >= 70000)` returns Divya, Farhan and Tarun.\n\nDe Morgan’s laws help when simplifying: `NOT (a OR b)` = `NOT a AND NOT b`, and `NOT (a AND b)` = `NOT a OR NOT b`.',
      callout: { kind: 'key', text: 'AND is done before OR. Whenever you mix them, add brackets so the rule means what you think.' },
      scene: { sql: 'SELECT name, dept_id, salary\nFROM employees\nWHERE (dept_id = 2 OR dept_id = 3)\n  AND salary > 100000;' },
    },
    {
      label: 'IN',
      tag: 'technique',
      title: 'IN: match any value in a list',
      body:
        'Writing `dept_id = 3 OR dept_id = 4 OR …` gets long. **IN** is a shortcut: `dept_id IN (3, 4)` means “dept_id is any of these”. We get the four people in Marketing and Finance. `NOT IN` means “none of these”.',
      analogy: 'Instead of reading out names one by one, the bouncer holds a short guest list and checks whether you are on it.',
      deeper:
        '`x IN (a, b, c)` is shorthand for `x = a OR x = b OR x = c`.\n\n```sql\nSELECT name, dept_id\nFROM employees\nWHERE dept_id IN (3, 4);\n```\n\nReturns Neha, Imran, Lakshmi, Tarun. Now try `WHERE dept_id NOT IN (1, 2)`: it returns the **same 4 rows**, not 6. Asha and Zoya have a NULL `dept_id`, and `NULL NOT IN (1, 2)` is NULL, not TRUE, so they are dropped. `NOT IN` with NULLs has an even nastier trap, covered in the next lesson. `IN` also accepts a subquery: `WHERE dept_id IN (SELECT …)`.',
      scene: { sql: 'SELECT name, dept_id\nFROM employees\nWHERE dept_id IN (3, 4);' },
    },
    {
      label: 'BETWEEN',
      tag: 'technique',
      title: 'BETWEEN: a range, ends included',
      body:
        '**BETWEEN** checks a range. `hire_date BETWEEN \'2018-01-01\' AND \'2020-12-31\'` finds people hired from 2018 to 2020. Both ends **count**: someone hired exactly on 2018-01-01 would be included. We get Rohan, Priya, Karan and Neha.',
      analogy: 'It’s like a ride that says “ages 8 to 12”. An 8-year-old and a 12-year-old can both ride.',
      deeper:
        '`x BETWEEN a AND b` means `x >= a AND x <= b`, **inclusive** on both ends.\n\n```sql\nSELECT name, hire_date\nFROM employees\nWHERE hire_date BETWEEN \'2018-01-01\' AND \'2020-12-31\';\n```\n\nTrap with timestamps: `ts BETWEEN \'2024-05-01\' AND \'2024-05-31\'` misses everything after midnight on 31 May. Use a **half-open** range instead:\n\n```sql\nWHERE ts >= \'2024-05-01\' AND ts < \'2024-06-01\'\n```\n\nThat works for both DATE and TIMESTAMP and is what experienced engineers write.',
      scene: { sql: 'SELECT name, hire_date\nFROM employees\nWHERE hire_date BETWEEN \'2018-01-01\' AND \'2020-12-31\';' },
    },
    {
      label: 'LIKE',
      tag: 'technique',
      title: 'LIKE: matching patterns',
      body:
        'Sometimes you only know part of the text. **LIKE** matches patterns. `%` means “any number of letters, even none”. `_` means “exactly one letter”. So `name LIKE \'_r%\'` finds names whose **second** letter is r: Priya and Arjun. `\'A%\'` would find names that start with A.',
      analogy: 'It’s like a word game: “a word with r in second place, anything after”. The `_` is one blank tile and `%` is any number of tiles.',
      deeper:
        'Wildcards: `%` = zero or more characters, `_` = exactly one.\n\n```sql\nWHERE name LIKE \'A%\'     -- Asha Rao, Arjun Reddy\nWHERE name LIKE \'_r%\'    -- Priya Shah, Arjun Reddy\nWHERE email LIKE \'%@corp.com\'\n```\n\nPerformance: a prefix pattern (`\'A%\'`) can use a B-tree index (with the right operator class or collation); a leading wildcard (`\'%son\'`) forces a full scan. PostgreSQL offers `pg_trgm` trigram indexes for fast `%x%` searches. To match a literal `%` or `_`, escape it: `LIKE \'50\\%%\'`.',
      scene: { sql: 'SELECT name\nFROM employees\nWHERE name LIKE \'_r%\';' },
    },
    {
      label: 'ILIKE',
      tag: 'example',
      title: 'ILIKE ignores capital letters',
      body:
        'Let’s find all engineering titles. `title LIKE \'%engineer%\'` finds **nothing**, because every title has a capital E. PostgreSQL has **ILIKE**, which ignores upper and lower case. Now we get five people: Vikram (VP Engineering), Rohan, Priya, Karan and Sneha.',
      analogy: 'ILIKE is a bouncer who doesn’t care whether your name tag is in capitals or small letters. Same name, same person.',
      deeper:
        '```sql\nSELECT name, title\nFROM employees\nWHERE title ILIKE \'%engineer%\';   -- 5 rows\n```\n\n`ILIKE` is PostgreSQL-only. Portable alternatives:\n\n```sql\nWHERE LOWER(title) LIKE \'%engineer%\'\n```\n\nMySQL and SQL Server `LIKE` is usually already case-insensitive because of their default collations. Note that `ILIKE` and `LOWER(col)` cannot use a plain B-tree index on `title`; an expression index on `LOWER(title)` or a trigram index fixes that. For more power, PostgreSQL supports regular expressions: `~` (case-sensitive) and `~*` (case-insensitive), e.g. `title ~* \'^(senior )?engineer$\'`.',
      callout: { kind: 'tip', text: 'Searching user input? Use ILIKE (or LOWER on both sides) so “mumbai” still finds “Mumbai”.' },
      scene: { sql: 'SELECT name, title\nFROM employees\nWHERE title ILIKE \'%engineer%\';' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **WHERE** keeps only rows where the test is true.\n- Compare with `=`, `<>`, `<`, `>`, `<=`, `>=`. Text is case-sensitive.\n- AND is done before OR, so use brackets.\n- `IN (…)` for lists, `BETWEEN` for ranges (ends included).\n- `LIKE` with `%` and `_`; `ILIKE` ignores case.\n- Try it: orders since April that were not cancelled.',
      deeper:
        '- WHERE keeps rows where the predicate is TRUE; FALSE and NULL are dropped.\n- Precedence: NOT > AND > OR.\n- `BETWEEN` is inclusive; prefer half-open ranges for timestamps.\n- Leading-wildcard `LIKE` can’t use a normal B-tree index.\n\n```sql\nSELECT order_id, order_date, status\nFROM orders\nWHERE status <> \'cancelled\'\n  AND order_date >= \'2024-04-01\';\n```\n\nReturns orders 108–112 (5 rows).',
      scene: { sql: 'SELECT order_id, order_date, status\nFROM orders\nWHERE status <> \'cancelled\'\n  AND order_date >= \'2024-04-01\';' },
    },
  ],
  devNotes: [
    'Always parenthesise mixed AND/OR conditions, especially when appending an OR to an existing filter in code.',
    'Use half-open ranges (`>= start AND < next_start`) for dates and timestamps instead of BETWEEN.',
    'Use bind parameters (`WHERE email = $1`) rather than string concatenation to prevent SQL injection.',
    'A leading `%` in LIKE disables ordinary B-tree index use; consider `pg_trgm` or full-text search for “contains” queries.',
    'Wrapping a column in a function (`LOWER(email) = …`) also prevents a plain index on that column; create an expression index if it’s a hot path.',
  ],
  interview: [
    {
      q: 'What does `WHERE a = 1 OR b = 2 AND c = 3` mean?',
      a: 'AND has higher precedence than OR, so it is `a = 1 OR (b = 2 AND c = 3)`. Any row with `a = 1` passes regardless of `b` and `c`. If you meant `(a = 1 OR b = 2) AND c = 3`, you must add the brackets. On our data, `dept_id = 2 OR dept_id = 3 AND salary > 100000` returns 5 rows (all of Sales), while the bracketed version returns 3. Always parenthesise mixed AND/OR.',
    },
    {
      q: 'Is BETWEEN inclusive? What goes wrong with timestamps?',
      a: 'Yes, `x BETWEEN a AND b` is `x >= a AND x <= b`. With a TIMESTAMP column, `BETWEEN \'2024-05-01\' AND \'2024-05-31\'` compares against `2024-05-31 00:00:00`, so anything later on 31 May is missed. Use a half-open range:\n\n```sql\nWHERE created_at >= \'2024-05-01\'\n  AND created_at <  \'2024-06-01\'\n```\n\nThis is correct for any precision, index-friendly, and makes consecutive ranges (May, June, …) tile perfectly with no gaps or overlaps.',
    },
    {
      q: 'How do you do a case-insensitive search in PostgreSQL vs MySQL?',
      a: 'In PostgreSQL, `=` and `LIKE` are case-sensitive. Use `ILIKE`, `LOWER(col) = LOWER($1)`, the `citext` extension, or a case-insensitive (nondeterministic) collation. For speed, add an expression index on `LOWER(col)`. In MySQL and SQL Server, default collations (`utf8mb4_0900_ai_ci`, `SQL_Latin1_General_CP1_CI_AS`) are already case-insensitive, so `=` and `LIKE` ignore case unless you choose a binary/case-sensitive collation.',
    },
    {
      q: 'Why might `WHERE name LIKE \'%kumar\'` be slow on a large table?',
      a: 'A B-tree index is sorted from the **start** of the string, so it can help a prefix search (`\'kumar%\'`) by jumping to that range. A leading wildcard means the match could be anywhere, so the database must scan every row. Options: a trigram GIN index (`CREATE EXTENSION pg_trgm`), full-text search, or storing a reversed column and indexing that for suffix searches.',
    },
  ],
  pitfalls: [
    'Mixing AND and OR without brackets and silently letting extra rows through.',
    'Forgetting that PostgreSQL text comparisons are case-sensitive (`= \'engineer\'` finds nothing).',
    'Using BETWEEN with timestamps and missing the last day.',
    'Expecting `NOT IN (1, 2)` to return rows where the column is NULL; it does not.',
  ],
};

/* ───────────────────────── Lesson 2: NULL logic ───────────────────────── */
const nullLogic: Lesson = {
  id: 'sq-null-logic',
  title: 'NULL Logic: True, False and Unknown',
  minutes: 12,
  level: 'Intermediate',
  summary: 'SQL tests can be true, false or unknown. Learn how NULL behaves in filters, how to test for it, and how to replace it safely.',
  bigIdea: 'NULL is a sealed mystery box. You can’t say whether it equals anything, not even another mystery box. You can only ask “is this a mystery box?” or swap it for a known value.',
  learn: [
    'Why `= NULL` never matches anything',
    'Three-valued logic: TRUE, FALSE and UNKNOWN',
    'How to test with IS NULL and IS NOT NULL',
    'How COALESCE and NULLIF replace or create NULLs',
    'The famous NOT IN with NULL trap, and how to avoid it',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: '= NULL',
      tag: 'problem',
      title: 'Who has no email? Zero rows?!',
      body:
        'Karan and Imran have no email. So `WHERE email = NULL` should find them, right? Run it: **zero rows**. No error, just nothing. This is not a bug in PostgreSQL. NULL means “unknown”, and asking “is this unknown thing equal to unknown?” has no yes-or-no answer.',
      analogy: 'Two sealed mystery boxes. Is what’s inside box A the same as box B? You can’t say yes and you can’t say no. You simply don’t know.',
      deeper:
        '`email = NULL` evaluates to **NULL** (unknown) for every row, even rows where `email` is NULL. `WHERE` keeps a row only when the condition is TRUE, so every row is dropped.\n\n```sql\nSELECT name, email\nFROM employees\nWHERE email = NULL;   -- 0 rows, no error\n```\n\nThat silence is what makes this bug dangerous: the query looks fine and returns an empty result. Some tools warn about it; PostgreSQL has an old setting `transform_null_equals` to rewrite it, but it is off by default and should stay off.',
      callout: { kind: 'warn', text: '`= NULL` never matches anything, not even NULL. It is one of the most common SQL bugs.' },
      scene: { sql: 'SELECT name, email\nFROM employees\nWHERE email = NULL;' },
    },
    {
      label: '3 values',
      tag: 'concept',
      title: 'Three answers: true, false, unknown',
      body:
        'In SQL, a test can give three answers: **true**, **false** or **unknown** (shown as NULL). `NULL = NULL` is unknown. `NULL <> 1` is unknown too. But some answers are still certain: unknown AND false is **false**, and unknown OR true is **true**. Run it to see each one.',
      analogy: 'If you need two keys and one is definitely missing, the door won’t open, whatever the mystery box holds. If one key definitely works, you’re in, whatever the box holds.',
      deeper:
        'This is **three-valued logic** (3VL). Truth tables with U = unknown:\n\n- `U AND TRUE` = U, `U AND FALSE` = **FALSE**\n- `U OR TRUE` = **TRUE**, `U OR FALSE` = U\n- `NOT U` = U\n\n```sql\nSELECT NULL = NULL     AS null_eq,    -- NULL\n       NULL <> 1       AS null_neq,   -- NULL\n       NULL AND FALSE  AS and_false,  -- false\n       NULL OR TRUE    AS or_true,    -- true\n       NOT NULL::BOOLEAN AS not_null; -- NULL\n```\n\nWHERE, JOIN ON and HAVING keep only TRUE. **CHECK constraints** are the opposite: they reject only FALSE, so a NULL passes a CHECK.',
      scene: { sql: 'SELECT NULL = NULL    AS null_eq,\n       NULL <> 1      AS null_neq,\n       NULL AND FALSE AS and_false,\n       NULL OR TRUE   AS or_true,\n       NOT NULL::BOOLEAN AS not_null;' },
    },
    {
      label: 'IS NULL',
      tag: 'technique',
      title: 'Ask the right way: IS NULL',
      body:
        'To find missing values, SQL has a special test: **IS NULL**. It always answers plain true or false, never unknown. `WHERE email IS NULL` finds Karan and Imran. The opposite is **IS NOT NULL**, which finds everyone who does have an email.',
      analogy: 'You can’t compare mystery boxes, but you can always answer “is this a mystery box?”. That question has a clear yes or no.',
      deeper:
        '`IS NULL` and `IS NOT NULL` are the only correct ways to test for NULL. They return TRUE/FALSE, never NULL.\n\n```sql\nSELECT name, email\nFROM employees\nWHERE email IS NULL;   -- Karan Mehta, Imran Khan\n```\n\nRelated:\n\n- `COUNT(*)` counts rows (15); `COUNT(email)` counts non-NULL emails (13).\n- PostgreSQL B-tree indexes do store NULLs, so `IS NULL` can use an index.\n- For booleans, `IS TRUE` / `IS NOT TRUE` treat NULL as “not true”.',
      scene: { sql: 'SELECT name, email\nFROM employees\nWHERE email IS NULL;' },
    },
    {
      label: 'Lost rows',
      tag: 'example',
      title: 'Where did Asha and Zoya go?',
      body:
        'Let’s list everyone **not** in department 1. We expect 10 people, but `dept_id <> 1` returns only 8. Asha and Zoya have no department (NULL). Is NULL different from 1? Unknown! So they are quietly dropped. Filters on columns that can be NULL silently lose rows.',
      analogy: 'The bouncer’s rule is “not from Engineering”. Two guests arrive with blank badges. He can’t tell, so he turns them away, and nobody notices.',
      deeper:
        '```sql\nSELECT name, dept_id\nFROM employees\nWHERE dept_id <> 1;   -- 8 rows, NULL depts missing\n```\n\nTwo fixes that return all 10:\n\n```sql\nWHERE dept_id <> 1 OR dept_id IS NULL\n-- or the NULL-safe comparison:\nWHERE dept_id IS DISTINCT FROM 1\n```\n\n`IS DISTINCT FROM` treats NULL as a comparable value: `NULL IS DISTINCT FROM NULL` is FALSE and `NULL IS DISTINCT FROM 1` is TRUE. MySQL’s equivalent is the `<=>` operator (NULL-safe equals); SQL Server added `IS DISTINCT FROM` in 2022.',
      callout: { kind: 'key', text: 'A filter on a nullable column drops the NULL rows unless you handle them on purpose.' },
      scene: { sql: 'SELECT name, dept_id\nFROM employees\nWHERE dept_id <> 1;' },
    },
    {
      label: 'DISTINCT FROM',
      tag: 'technique',
      title: 'The NULL-safe “not equal”',
      body:
        'To keep the blank-badge guests, use `IS DISTINCT FROM`. It works like `<>`, but treats NULL as a real value you can compare. NULL is “distinct from” 1, so Asha and Zoya come back. Now we get all 10 people outside Engineering.',
      analogy: 'This bouncer’s rule is “anyone whose badge doesn’t say Engineering”. A blank badge clearly doesn’t say Engineering, so you’re in.',
      deeper:
        '```sql\nSELECT name, dept_id\nFROM employees\nWHERE dept_id IS DISTINCT FROM 1;   -- 10 rows\n```\n\nTruth table:\n\n- `1 IS DISTINCT FROM 1` → FALSE\n- `1 IS DISTINCT FROM 2` → TRUE\n- `NULL IS DISTINCT FROM 1` → TRUE\n- `NULL IS DISTINCT FROM NULL` → FALSE\n\n`IS NOT DISTINCT FROM` is the NULL-safe `=`. It is perfect for “has this value changed?” checks in triggers and sync jobs (`WHERE old.email IS DISTINCT FROM new.email`). Note that it usually cannot use an index as efficiently as plain `=`.',
      scene: { sql: 'SELECT name, dept_id\nFROM employees\nWHERE dept_id IS DISTINCT FROM 1;' },
    },
    {
      label: 'COALESCE',
      tag: 'technique',
      title: 'COALESCE: fill in a default',
      body:
        '**COALESCE** gives the first value in its list that is not NULL. `COALESCE(email, \'no email\')` shows the email if there is one, or the words “no email” if not. `COALESCE(manager_id, 0)` turns Asha’s missing manager into 0. It is the go-to tool for replacing NULLs in reports.',
      analogy: 'It’s like a backup plan: “use the mystery box if it has something in it, otherwise use this spare”.',
      deeper:
        '`COALESCE(a, b, c, …)` returns the first non-NULL argument, or NULL if all are NULL. It is ANSI standard and lazy (stops at the first non-NULL).\n\n```sql\nSELECT name,\n       COALESCE(email, \'no email\') AS contact,\n       COALESCE(manager_id, 0)     AS boss\nFROM employees;\n```\n\nAll arguments must share a compatible type: `COALESCE(dept_id, \'none\')` fails because `\'none\'` is not an integer; cast first with `COALESCE(dept_id::TEXT, \'none\')`. Dialects: SQL Server `ISNULL(a, b)` (two args only), MySQL `IFNULL(a, b)`, Oracle `NVL(a, b)`. Prefer `COALESCE` for portability.',
      scene: { sql: 'SELECT name,\n       COALESCE(email, \'no email\') AS contact,\n       COALESCE(manager_id, 0)     AS boss\nFROM employees;' },
    },
    {
      label: 'NULLIF',
      tag: 'technique',
      title: 'NULLIF: turn a value into NULL',
      body:
        '**NULLIF(a, b)** does the opposite of COALESCE. If `a` equals `b` it gives NULL, otherwise it gives `a`. Its most famous use: stopping divide-by-zero errors. `10 / NULLIF(0, 0)` gives NULL instead of crashing. Run it and see.',
      analogy: 'It’s like a rule that says “if the answer is the dangerous one, hide it in a mystery box”. A mystery box can’t break your sum; dividing by zero can.',
      deeper:
        '`NULLIF(a, b)` = `CASE WHEN a = b THEN NULL ELSE a END`.\n\n```sql\nSELECT 10 / NULLIF(0, 0) AS safe_div,   -- NULL (no error)\n       NULLIF(\'a\', \'a\')  AS same,       -- NULL\n       NULLIF(\'a\', \'b\')  AS different;  -- a\n```\n\nClassic pattern for ratios:\n\n```sql\nSELECT 100.0 * cancelled / NULLIF(total, 0)\n```\n\nAnother use is cleaning sentinel values: `NULLIF(phone, \'\')` turns empty strings into proper NULLs, and `COALESCE(NULLIF(x, \'\'), \'n/a\')` handles both blanks and NULLs in one go.',
      scene: { sql: 'SELECT 10 / NULLIF(0, 0) AS safe_div,\n       NULLIF(\'a\', \'a\') AS same,\n       NULLIF(\'a\', \'b\') AS different;' },
    },
    {
      label: 'NOT IN trap',
      tag: 'example',
      title: 'The NOT IN trap',
      body:
        'Who manages nobody? Idea: find employees whose ID is **not in** the list of manager IDs. Run it: **zero rows**! The list of manager IDs contains a NULL (Asha has no manager). “Is 6 not in (1, 2, …, NULL)?” could be true, or 6 could be hiding in the mystery box. Unknown, so every row is dropped.',
      analogy: 'The bouncer has a “banned” list with one smudged, unreadable name. For every guest he thinks “that smudge might be you”, so nobody gets in.',
      deeper:
        '`x NOT IN (a, b, NULL)` expands to `x <> a AND x <> b AND x <> NULL`. The last part is always NULL, so the whole thing is never TRUE.\n\n```sql\nSELECT name FROM employees\nWHERE emp_id NOT IN (SELECT manager_id FROM employees);\n-- 0 rows: the subquery contains NULL (Asha)\n\nSELECT 5 NOT IN (1, 2, NULL);  -- NULL, not true\n```\n\nPositive `IN` is safe: `1 IN (1, NULL)` is TRUE. Only the negated form breaks. This is a top interview question because it fails silently in production the day the first NULL appears.',
      callout: { kind: 'warn', text: 'If the list after NOT IN contains even one NULL, NOT IN returns no rows at all.' },
      scene: { sql: 'SELECT name\nFROM employees\nWHERE emp_id NOT IN (\n  SELECT manager_id FROM employees\n);' },
    },
    {
      label: 'Fix it',
      tag: 'technique',
      title: 'Fixing NOT IN',
      body:
        'The fix: remove the NULL from the list with `WHERE manager_id IS NOT NULL`. Now we get the 8 people who manage nobody, like Priya, Karan and Tarun. An even safer way is **NOT EXISTS**, which you will meet in the subqueries chapter. It is never fooled by NULLs.',
      analogy: 'Wipe the smudged name off the banned list, and the bouncer can finally make clear decisions again.',
      deeper:
        '```sql\nSELECT name FROM employees\nWHERE emp_id NOT IN (\n  SELECT manager_id FROM employees\n  WHERE manager_id IS NOT NULL\n);   -- 8 rows\n```\n\nThe idiomatic fix is an anti-join with `NOT EXISTS`, which is NULL-safe and usually planned as an efficient hash anti-join:\n\n```sql\nSELECT name FROM employees e\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees r\n  WHERE r.manager_id = e.emp_id\n);   -- same 8 rows\n```\n\n`LEFT JOIN … WHERE r.emp_id IS NULL` also works. Both return the same 8 people even though `manager_id` contains a NULL, because `NOT EXISTS` only asks whether a matching row exists, never compares against NULL. Rule of thumb: prefer `NOT EXISTS` over `NOT IN (subquery)`.',
      scene: { sql: 'SELECT name\nFROM employees\nWHERE emp_id NOT IN (\n  SELECT manager_id FROM employees\n  WHERE manager_id IS NOT NULL\n);' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- NULL means unknown, so `= NULL` never matches.\n- Tests can be true, false or **unknown**. WHERE keeps only true.\n- Use `IS NULL`, `IS NOT NULL` and `IS DISTINCT FROM`.\n- `COALESCE` fills in a default; `NULLIF` turns a value into NULL.\n- `NOT IN` with a NULL in the list returns nothing. Prefer `NOT EXISTS`.',
      deeper:
        '- 3VL: `U AND FALSE` = FALSE, `U OR TRUE` = TRUE, everything else with U stays U.\n- WHERE/ON/HAVING keep TRUE; CHECK rejects only FALSE.\n- `IS [NOT] DISTINCT FROM` = NULL-safe comparison (MySQL `<=>`).\n- `COALESCE` is portable; `ISNULL`/`IFNULL`/`NVL` are dialects.\n- `x / NULLIF(y, 0)` avoids divide-by-zero.\n\n```sql\nSELECT name, email, city\nFROM customers\nWHERE email IS NOT NULL\n  AND city IN (\'Mumbai\', \'Delhi\', \'Hyderabad\');\n```',
      scene: { sql: 'SELECT name, email, city\nFROM customers\nWHERE email IS NOT NULL\n  AND city IN (\'Mumbai\', \'Delhi\', \'Hyderabad\');' },
    },
  ],
  devNotes: [
    'Code review rule: any `= NULL` or `<> NULL` is a bug; replace with `IS NULL` / `IS NOT NULL`.',
    'Prefer `NOT EXISTS` to `NOT IN (subquery)`; if you must use NOT IN, make sure the subquery column is NOT NULL or filtered.',
    'Use `IS DISTINCT FROM` for change detection (“did this value change?”) so NULL → value and value → NULL are both caught.',
    'Wrap divisors in `NULLIF(x, 0)` in reporting queries to avoid runtime divide-by-zero errors.',
    'Remember `COUNT(col)` ignores NULLs; when the counts disagree with `COUNT(*)`, NULLs are why.',
  ],
  interview: [
    {
      q: 'Why does `WHERE col = NULL` return no rows?',
      a: 'Any comparison with NULL yields NULL (unknown), not TRUE, because NULL represents an unknown value. `WHERE` only keeps rows whose condition is TRUE, so every row is filtered out, even rows where `col` is NULL. The correct test is `col IS NULL`. For a NULL-safe equality between two columns, use `a IS NOT DISTINCT FROM b` (PostgreSQL, standard) or `a <=> b` (MySQL).',
    },
    {
      q: 'Explain the NOT IN with NULL problem and how to avoid it.',
      a: '`x NOT IN (list)` means `x <> each item` combined with AND. If the list has a NULL, one term is `x <> NULL` = NULL, so the whole predicate can never be TRUE and the query returns **no rows**. On our data, “employees who manage nobody” via `emp_id NOT IN (SELECT manager_id …)` returns 0 because the CEO’s `manager_id` is NULL. Fix with `NOT EXISTS`:\n\n```sql\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees r\n  WHERE r.manager_id = e.emp_id)\n```\n\nor filter `WHERE manager_id IS NOT NULL` inside the subquery.',
    },
    {
      q: 'What is the difference between COALESCE and NULLIF? Give a use for each.',
      a: '`COALESCE(a, b, …)` returns the first non-NULL argument: it **removes** NULLs, e.g. `COALESCE(email, \'no email\')` or `COALESCE(bonus, 0)` before adding. `NULLIF(a, b)` returns NULL when `a = b`, otherwise `a`: it **creates** NULLs, e.g. `revenue / NULLIF(orders, 0)` to avoid divide-by-zero, or `NULLIF(phone, \'\')` to normalise empty strings. They combine well: `COALESCE(NULLIF(x, \'\'), \'n/a\')`.',
    },
    {
      q: 'How does three-valued logic affect AND and OR?',
      a: 'With UNKNOWN (U): `U AND FALSE` = FALSE and `U OR TRUE` = TRUE, because the known side settles the answer. Otherwise U propagates: `U AND TRUE` = U, `U OR FALSE` = U, `NOT U` = U. So `WHERE dept_id <> 1` drops rows with NULL `dept_id`, and `NOT (a = b)` does not return the NULL rows either. A CHECK constraint, by contrast, only rejects FALSE, so NULLs pass CHECKs.',
    },
  ],
  pitfalls: [
    'Writing `= NULL` and getting silent empty results.',
    'Using `NOT IN (SELECT …)` on a nullable column; one NULL makes the result empty.',
    'Forgetting that `col <> value` excludes rows where `col` is NULL.',
    'Passing mixed types to COALESCE (`COALESCE(dept_id, \'none\')`): cast to a common type first.',
  ],
};

/* ───────────────────────── Lesson 3: ORDER BY, LIMIT, DISTINCT ───────────────────────── */
const orderLimit: Lesson = {
  id: 'sq-order-limit-distinct',
  title: 'ORDER BY, LIMIT & DISTINCT',
  minutes: 11,
  level: 'Beginner',
  summary: 'Sort results, keep just the top few, page through long lists, and remove duplicate rows.',
  bigIdea: 'Think of a race results board: ORDER BY lines runners up by time, LIMIT shows only the podium, OFFSET flips to the next page, and DISTINCT lists each country once.',
  learn: [
    'How to sort by one or more columns, up or down',
    'Where NULLs go when you sort, and how to move them',
    'How LIMIT and OFFSET pick the top rows or a page',
    'How DISTINCT removes duplicate rows',
    'Why keyset pagination beats big OFFSETs',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'No order',
      tag: 'problem',
      title: 'Rows come back in any order',
      body:
        'Who earns the most? Running `SELECT name, salary FROM employees` gives rows in whatever order the database likes. Today it looks like ID order, but that is luck. Tomorrow it could change. If order matters to you, you must **ask** for it.',
      analogy: 'Runners cross the line in any order, but the results board is blank until someone sorts the times. Without sorting, you’re just looking at a pile of stopwatches.',
      deeper:
        'Tables are unordered sets. Without `ORDER BY`, the row order depends on the physical layout and the plan (sequential scan, index scan, parallel workers, hash join) and can change after an `UPDATE`, a `VACUUM` or a new index.\n\n```sql\nSELECT name, salary\nFROM employees;\n```\n\nThe SQL standard guarantees nothing about this order. Any code, test or report that depends on it is a latent bug. **ORDER BY is the only guarantee.**',
      callout: { kind: 'key', text: 'No ORDER BY = no promised order. If you care about order, say so.' },
      scene: { sql: 'SELECT name, salary\nFROM employees;' },
    },
    {
      label: 'ORDER BY',
      tag: 'concept',
      title: 'Sort with ORDER BY',
      body:
        'Add **ORDER BY salary DESC** to sort from biggest to smallest. **DESC** means descending (going down). **ASC** means ascending (going up) and is the default. Now Asha (250000) is first and Tarun (60000) is last. Text sorts A to Z and dates sort oldest to newest.',
      analogy: 'Now the results board is sorted by time: the fastest runner at the top, the slowest at the bottom.',
      deeper:
        '`ORDER BY` is evaluated after `SELECT`, so you can sort by an alias, an expression, or even a column not in the select list.\n\n```sql\nSELECT name, salary\nFROM employees\nORDER BY salary DESC;\n```\n\nSorting is expensive on big results: O(n log n), and it may spill to disk if it exceeds `work_mem`. An index on the sort column lets PostgreSQL read rows already in order and stop early with LIMIT. You can also sort by position (`ORDER BY 2`), but it is fragile and discouraged.',
      scene: { sql: 'SELECT name, salary\nFROM employees\nORDER BY salary DESC;' },
    },
    {
      label: 'Ties',
      tag: 'technique',
      title: 'Break ties with a second key',
      body:
        'Rohan and Priya both earn 120000. Who goes first? Without a rule it is random. Add a **second sort key**: `ORDER BY salary DESC, name`. Now equal salaries are sorted by name, so Priya comes before Rohan, and Divya before Farhan. Each key only matters when all earlier keys are tied.',
      analogy: 'Two runners finish in exactly the same time. The board then lists them alphabetically, so the order is always the same.',
      deeper:
        'Keys are compared left to right; each can have its own direction.\n\n```sql\nSELECT name, salary\nFROM employees\nORDER BY salary DESC, name ASC;\n```\n\nWithout a tiebreaker, rows with equal keys come back in an **unstable**, arbitrary order. That matters a lot with LIMIT and pagination: the same row can appear on two pages or on none. Best practice: end the sort with a **unique** column (`…, emp_id`) to make the order deterministic.',
      callout: { kind: 'tip', text: 'Finish every important ORDER BY with a unique column, such as the ID, so ties are always broken the same way.' },
      scene: { sql: 'SELECT name, salary\nFROM employees\nORDER BY salary DESC, name ASC;' },
    },
    {
      label: 'NULLs',
      tag: 'concept',
      title: 'Where do NULLs go?',
      body:
        'Sort by `dept_id DESC` and look at the top: Asha and Zoya, with no department, come **first**. PostgreSQL treats NULL as bigger than every number. So NULLs go last when sorting up, and first when sorting down. You can choose yourself with **NULLS FIRST** or **NULLS LAST**.',
      analogy: 'Runners with no recorded time have to go somewhere on the board. You decide: at the very top, or at the bottom.',
      deeper:
        'PostgreSQL and Oracle treat NULL as larger than any value: `ASC` → NULLs last, `DESC` → NULLs first. **MySQL and SQL Server do the opposite** (NULLs sort as smallest). Control it explicitly:\n\n```sql\nSELECT name, dept_id\nFROM employees\nORDER BY dept_id DESC NULLS LAST, name;\n```\n\n`NULLS FIRST/LAST` is standard SQL and works in PostgreSQL, Oracle and SQLite. In MySQL/SQL Server, emulate it with `ORDER BY (col IS NULL), col` or a `CASE` expression. An index can serve the sort only if its NULL ordering matches.',
      scene: { sql: 'SELECT name, dept_id\nFROM employees\nORDER BY dept_id DESC NULLS LAST, name;' },
    },
    {
      label: 'LIMIT',
      tag: 'technique',
      title: 'Top 3 with LIMIT',
      body:
        'Usually we only want the first few rows. **LIMIT 3** keeps the top three after sorting. Who are the three highest earners? Asha, Vikram and Meera. LIMIT without ORDER BY gives you three random rows, so always sort first.',
      analogy: 'The podium only has room for three. Sort the runners, then hand out gold, silver and bronze.',
      deeper:
        '```sql\nSELECT name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 3;\n```\n\nDialects (a favourite interview question):\n\n- PostgreSQL, MySQL, SQLite: `LIMIT 3`\n- SQL Server: `SELECT TOP 3 …` or `OFFSET 0 ROWS FETCH NEXT 3 ROWS ONLY`\n- Standard / Oracle 12c+: `FETCH FIRST 3 ROWS ONLY`\n\n`FETCH FIRST 3 ROWS WITH TIES` (PostgreSQL 13+) also includes rows tied with the last one. PostgreSQL uses a **top-N heapsort** for ORDER BY + LIMIT, keeping only N rows in memory.',
      scene: { sql: 'SELECT name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 3;' },
    },
    {
      label: 'OFFSET',
      tag: 'technique',
      title: 'Pages with OFFSET',
      body:
        'Websites show long lists in pages. **OFFSET** skips rows. `LIMIT 5 OFFSET 5` skips the first 5 and shows the next 5. That is page 2. Here page 2 of the salary list is Lakshmi, Arjun, Neha, Sneha and Karan. We added `emp_id` as a tiebreaker so pages never overlap.',
      analogy: 'It’s like flipping to page 2 of the results board: skip the first five runners, show the next five.',
      deeper:
        'Page *p* (1-based) of size *n*: `LIMIT n OFFSET (p - 1) * n`.\n\n```sql\nSELECT emp_id, name, salary\nFROM employees\nORDER BY salary DESC, emp_id\nLIMIT 5 OFFSET 5;\n```\n\nClassic interview trick, second-highest salary:\n\n```sql\nSELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;   -- 180000\n```\n\n`DISTINCT` matters: without it, ties at the top would make OFFSET 1 return the highest value again. OFFSET is fine for small pages, but its cost grows with the number of skipped rows, as the keyset step below shows.',
      scene: { sql: 'SELECT emp_id, name, salary\nFROM employees\nORDER BY salary DESC, emp_id\nLIMIT 5 OFFSET 5;' },
    },
    {
      label: 'DISTINCT',
      tag: 'concept',
      title: 'DISTINCT removes duplicates',
      body:
        'Which job titles exist? `SELECT title` would show “Engineer” twice and “Sales Executive” twice. **DISTINCT** keeps just one copy of each different row. The company has 15 people but only 12 different titles. Sorting them makes the list easy to read.',
      analogy: 'Instead of listing every runner’s country, the board lists each country once: India, Kenya, Japan.',
      deeper:
        '`SELECT DISTINCT` removes duplicate **rows** from the result (all selected columns together), using a sort or a hash.\n\n```sql\nSELECT DISTINCT title\nFROM employees\nORDER BY title;   -- 12 rows\n```\n\nWith several columns it de-duplicates the **combination**: `SELECT DISTINCT dept_id, title` returns one row per pair. NULLs are treated as equal for DISTINCT, so all NULLs collapse into one row. PostgreSQL also has `DISTINCT ON (col)`, which keeps the first row per group according to ORDER BY, a handy shortcut for “latest order per customer”.',
      scene: { sql: 'SELECT DISTINCT title\nFROM employees\nORDER BY title;' },
    },
    {
      label: 'DISTINCT smell',
      tag: 'tradeoff',
      title: 'DISTINCT is not a bug fix',
      body:
        'DISTINCT is handy, like listing the cities where departments are: Bengaluru, Mumbai, Pune. But some people add DISTINCT whenever they see repeated rows. Often the repeats mean the query is wrong somewhere else. DISTINCT hides the mistake and makes the database do extra work.',
      analogy: 'If the board shows the same runner three times, the timing system is broken. Hiding the copies doesn’t fix the timer.',
      deeper:
        '```sql\nSELECT DISTINCT location\nFROM departments\nORDER BY location;   -- Bengaluru, Mumbai, Pune\n```\n\n`DISTINCT` costs a sort or hash over the whole result. Sprinkling it on a query with an accidental many-to-many join (row explosion) hides the real bug and wrong aggregates may still slip through. Ask *why* duplicates appear: usually a missing join condition, or joining to a child table when `EXISTS` was meant. For counting unique values, use `COUNT(DISTINCT col)` (next chapter).',
      scene: { sql: 'SELECT DISTINCT location\nFROM departments\nORDER BY location;' },
    },
    {
      label: 'Keyset',
      tag: 'tradeoff',
      title: 'Faster paging: keyset',
      body:
        'OFFSET has a hidden cost. To show page 1000, the database still reads and throws away all the rows before it. A smarter way is **keyset paging**: remember the last ID you showed, then ask for rows **after** it. Here we ask for the 5 rows after ID 10. It is just as fast on page 1000 as on page 1.',
      analogy: 'Instead of counting from the first runner every time, you put a bookmark where you stopped and carry on from there.',
      deeper:
        'OFFSET is O(offset + limit): the server must produce and discard the skipped rows, and if rows are inserted between requests, items shift and repeat or vanish.\n\n**Keyset (seek) pagination** filters by the last seen sort key, which an index can jump to directly:\n\n```sql\nSELECT emp_id, name\nFROM employees\nWHERE emp_id > 10      -- last id from previous page\nORDER BY emp_id\nLIMIT 5;\n```\n\nFor multi-column sorts use a row comparison: `WHERE (salary, emp_id) < (:last_salary, :last_id) ORDER BY salary DESC, emp_id DESC`. Trade-off: no “jump to page 37”, only next/previous. Infinite scroll and APIs with cursors use keyset.',
      callout: { kind: 'key', text: 'OFFSET reads and throws away every skipped row. Keyset paging jumps straight to where you left off.' },
      scene: { sql: 'SELECT emp_id, name\nFROM employees\nWHERE emp_id > 10\nORDER BY emp_id\nLIMIT 5;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- No ORDER BY means no promised order.\n- `ORDER BY a DESC, b` sorts by a, then breaks ties with b.\n- NULLs go last going up and first going down in PostgreSQL. Use NULLS FIRST/LAST to choose.\n- `LIMIT` keeps the top rows; `OFFSET` skips rows.\n- `DISTINCT` removes duplicate rows.\n- Keyset paging is faster than big OFFSETs.',
      deeper:
        '- Make sorts deterministic with a unique tiebreaker.\n- NULL ordering differs: PostgreSQL/Oracle NULLs high, MySQL/SQL Server NULLs low.\n- `LIMIT` vs `TOP` vs `FETCH FIRST n ROWS ONLY`.\n- Second-highest: `SELECT DISTINCT salary … ORDER BY salary DESC LIMIT 1 OFFSET 1`.\n- Keyset: `WHERE key > :last ORDER BY key LIMIT n`.\n\n```sql\nSELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;\n```',
      scene: { sql: 'SELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;' },
    },
  ],
  devNotes: [
    'Every paginated or LIMITed query needs a deterministic ORDER BY ending in a unique key.',
    'Use keyset pagination for APIs and infinite scroll; reserve OFFSET for small admin screens where page jumps matter.',
    'Back common `ORDER BY … LIMIT` queries with a matching index so PostgreSQL can read rows in order and stop early.',
    'Be explicit with `NULLS FIRST/LAST` when results feed a UI or another system; engines disagree on the default.',
    'Treat a DISTINCT added “to fix duplicates” as a code smell; find the join that multiplies rows.',
  ],
  interview: [
    {
      q: 'How do you find the second-highest salary?',
      a: 'Several ways; mention ties.\n\n```sql\nSELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;          -- 180000\n```\n\nDISTINCT makes ties at the top count once. Portable alternative: `SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)`. For the Nth highest, or per department, use `DENSE_RANK()` in a window function. Also say what should happen when there is no second value (the LIMIT version returns no row; the MAX version returns NULL).',
    },
    {
      q: 'Why is OFFSET pagination slow for deep pages, and what is the alternative?',
      a: 'With `LIMIT 20 OFFSET 100000`, the database must generate and discard 100,000 rows before returning 20, so cost grows linearly with page depth. Concurrent inserts also shift rows between requests, causing duplicates or skipped items. **Keyset pagination** remembers the last sort key and seeks past it: `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20`. With an index on `(created_at, id)` each page costs the same. The trade-off is no random page jumps.',
    },
    {
      q: 'Where do NULLs sort by default?',
      a: 'It depends on the engine. PostgreSQL and Oracle treat NULL as larger than any value: last in `ASC`, first in `DESC`. MySQL, SQL Server and SQLite treat NULL as smallest: first in `ASC`. Standard SQL lets you be explicit with `ORDER BY col DESC NULLS LAST`, supported by PostgreSQL, Oracle and SQLite. In MySQL/SQL Server, emulate it with `ORDER BY CASE WHEN col IS NULL THEN 1 ELSE 0 END, col`.',
    },
    {
      q: 'What is the difference between LIMIT, TOP and FETCH FIRST?',
      a: 'They all cap the number of rows. `LIMIT n [OFFSET m]` is PostgreSQL/MySQL/SQLite. `SELECT TOP n` is SQL Server (with `TOP n WITH TIES`). `OFFSET m ROWS FETCH FIRST n ROWS ONLY` is the SQL:2008 standard, supported by PostgreSQL, Oracle 12c+, SQL Server 2012+ and Db2. PostgreSQL 13+ also supports `FETCH FIRST n ROWS WITH TIES`. In every case, without ORDER BY the chosen rows are arbitrary.',
    },
  ],
  pitfalls: [
    'Relying on the order of rows without ORDER BY, which can change at any time.',
    'Paginating on a non-unique sort key, so tied rows repeat or disappear between pages.',
    'Using LIMIT 1 OFFSET 1 for the second-highest salary without DISTINCT, which breaks when the top salary is tied.',
    'Adding DISTINCT to hide duplicates caused by a wrong join.',
  ],
};

/* ───────────────────────── Lesson 4: Functions & CASE ───────────────────────── */
const functionsCase: Lesson = {
  id: 'sq-functions-case',
  title: 'Text & Date Functions, and CASE',
  minutes: 12,
  level: 'Beginner',
  summary: 'Reshape text, pull parts out of dates, do date maths, and turn numbers into labels with CASE WHEN.',
  bigIdea: 'Functions are kitchen tools: one slices text, one reads the calendar, one measures time. CASE is the recipe card that says “if it looks like this, put it in that bowl”.',
  learn: [
    'Text tools: UPPER, LOWER, LENGTH, SUBSTRING, SPLIT_PART',
    'Date tools: EXTRACT, DATE_TRUNC, AGE and intervals',
    'How CASE WHEN turns values into labels and buckets',
    'Why CASE checks its conditions in order',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Raw data',
      tag: 'problem',
      title: 'The data is right, but not report-ready',
      body:
        'HR wants a report: first names only, hire years, and pay bands like “High” or “Entry”. None of these are columns in the table. But SQL has **functions**: little built-in tools that take a value and give back a new one. Let’s start by shouting every name in capitals with `UPPER`.',
      analogy: 'You have all the ingredients on the counter. Now you need the right kitchen tools to slice, peel and sort them into a meal.',
      deeper:
        'Scalar functions take values from one row and return one value. They can go anywhere an expression is allowed: SELECT, WHERE, ORDER BY.\n\n```sql\nSELECT name,\n       UPPER(name)  AS shout,\n       LOWER(title) AS quiet,\n       LENGTH(name) AS letters\nFROM employees;\n```\n\nFunction names differ between engines more than any other part of SQL: `LENGTH` is `LEN` in SQL Server, `SUBSTRING` is `SUBSTR` in Oracle. Using a function on a column inside `WHERE` usually prevents an ordinary index on that column from being used.',
      scene: { sql: 'SELECT name,\n       UPPER(name)  AS shout,\n       LOWER(title) AS quiet,\n       LENGTH(name) AS letters\nFROM employees;' },
    },
    {
      label: 'SUBSTRING',
      tag: 'technique',
      title: 'Cut out a piece of text',
      body:
        '**SUBSTRING** cuts out part of a text. `SUBSTRING(name FROM 1 FOR 3)` takes 3 letters starting at letter 1: “Ash” from “Asha Rao”. `LEFT(name, 1)` gives the first letter, handy for initials. `POSITION(\' \' IN name)` tells you where the space is. In SQL, counting starts at **1**, not 0.',
      analogy: 'It’s like cutting a slice from a loaf: start at slice 1 and cut three slices.',
      deeper:
        '```sql\nSELECT name,\n       LEFT(name, 1) AS initial,\n       SUBSTRING(name FROM 1 FOR 3) AS first3,\n       POSITION(\' \' IN name) AS space_at\nFROM employees;\n```\n\nFor “Asha Rao”: `A`, `Ash`, `5`. String positions are **1-based** in SQL. Forms: standard `SUBSTRING(s FROM start FOR len)`, comma form `SUBSTRING(s, start, len)` (PostgreSQL, MySQL, SQL Server), `SUBSTR` (Oracle, SQLite). Other useful ones: `RIGHT`, `TRIM`, `REPLACE(email, \'@corp.com\', \'@company.in\')`, `LPAD`, and `STRPOS`.',
      scene: { sql: 'SELECT name,\n       LEFT(name, 1) AS initial,\n       SUBSTRING(name FROM 1 FOR 3) AS first3,\n       POSITION(\' \' IN name) AS space_at\nFROM employees;' },
    },
    {
      label: 'SPLIT_PART',
      tag: 'technique',
      title: 'Split text at a separator',
      body:
        '**SPLIT_PART** chops text at a separator and gives you one piece. `SPLIT_PART(name, \' \', 1)` splits at the space and takes piece 1: the first name. Piece 2 is the last name. Splitting an email at `@` gives the part before it. Karan has no email, so his piece is NULL.',
      analogy: 'It’s like a chocolate bar with snap lines. Snap at each line and pick the piece you want: the first, the second, and so on.',
      deeper:
        '`SPLIT_PART(text, delimiter, n)` returns the *n*-th field (1-based), or an empty string if there are fewer fields. PostgreSQL 14+ accepts negative *n* to count from the end.\n\n```sql\nSELECT name,\n       SPLIT_PART(name, \' \', 1)  AS first_name,\n       SPLIT_PART(name, \' \', 2)  AS last_name,\n       SPLIT_PART(email, \'@\', 1) AS handle\nFROM employees;\n```\n\nDialects: MySQL `SUBSTRING_INDEX(s, \' \', 1)`; SQL Server `STRING_SPLIT` (a table function) or `LEFT(s, CHARINDEX(\' \', s) - 1)`. Splitting names is a demo only; real names don’t always have exactly two parts, so store first and last names separately.',
      callout: { kind: 'tip', text: 'Text functions are great for cleaning data and building labels, but store data in separate columns when you can.' },
      scene: { sql: 'SELECT name,\n       SPLIT_PART(name, \' \', 1)  AS first_name,\n       SPLIT_PART(name, \' \', 2)  AS last_name,\n       SPLIT_PART(email, \'@\', 1) AS handle\nFROM employees;' },
    },
    {
      label: 'EXTRACT',
      tag: 'technique',
      title: 'Pull parts out of a date',
      body:
        '**EXTRACT** takes one part out of a date: the year, the month, the day, even the weekday. `EXTRACT(YEAR FROM hire_date)` turns 2018-02-20 into 2018. Weekday (`DOW`) counts Sunday as 0, so Saturday is 6. Asha joined on a Saturday!',
      analogy: 'It’s like reading just one piece of a calendar page: only the year at the top, or only the month name.',
      deeper:
        '`EXTRACT(field FROM source)` returns a number. Fields include `YEAR`, `QUARTER`, `MONTH`, `DAY`, `DOW` (0 = Sunday), `ISODOW` (1 = Monday), `WEEK`, `HOUR`, `EPOCH`.\n\n```sql\nSELECT name, hire_date,\n       EXTRACT(YEAR  FROM hire_date) AS hire_year,\n       EXTRACT(MONTH FROM hire_date) AS hire_month,\n       EXTRACT(DOW   FROM hire_date) AS weekday\nFROM employees;\n```\n\nPerformance tip: `WHERE EXTRACT(YEAR FROM hire_date) = 2018` can’t use an index on `hire_date`. Write a range instead: `hire_date >= \'2018-01-01\' AND hire_date < \'2019-01-01\'`. MySQL has `YEAR(d)`, SQL Server `DATEPART(year, d)`.',
      scene: { sql: 'SELECT name, hire_date,\n       EXTRACT(YEAR  FROM hire_date) AS hire_year,\n       EXTRACT(MONTH FROM hire_date) AS hire_month,\n       EXTRACT(DOW   FROM hire_date) AS weekday\nFROM employees;' },
    },
    {
      label: 'DATE_TRUNC',
      tag: 'technique',
      title: 'Round dates down to the month',
      body:
        '**DATE_TRUNC** rounds a date down to the start of a period. `DATE_TRUNC(\'month\', order_date)` turns 2024-01-25 into 2024-01-01. Every January order now shares the same value. That is the first step for monthly reports, like “revenue per month”, which you will build in the next chapter.',
      analogy: 'It’s like filing every receipt into a folder labelled with its month. The exact day stops mattering; only the folder counts.',
      deeper:
        '`DATE_TRUNC(unit, value)` truncates to `year`, `quarter`, `month`, `week` (Monday), `day`, `hour`… It returns a timestamp, so cast back with `::DATE` for a clean date.\n\n```sql\nSELECT order_id, order_date,\n       DATE_TRUNC(\'month\', order_date)::DATE AS month\nFROM orders;\n```\n\nThe 12 orders fall into 5 months, January to May 2024. With `GROUP BY` this becomes a monthly revenue report. Equivalents: MySQL `DATE_FORMAT(d, \'%Y-%m-01\')`, SQL Server 2022 `DATETRUNC(month, d)` or `DATEFROMPARTS(YEAR(d), MONTH(d), 1)`.',
      scene: { sql: 'SELECT order_id, order_date,\n       DATE_TRUNC(\'month\', order_date)::DATE AS month\nFROM orders;' },
    },
    {
      label: 'AGE',
      tag: 'technique',
      title: 'Date maths with AGE and intervals',
      body:
        'How long has each person worked here? `AGE(later, earlier)` gives the gap in years, months and days. We use a fixed date, 1 Jan 2025, so the answer never changes. Asha has been here 9 years, 11 months and 22 days. An **interval** is a length of time, like `\'90 days\'`. Add it to a date to find a probation end date.',
      analogy: 'It’s like measuring with a calendar ruler: “from this birthday to that day is 9 years and 11 months”.',
      deeper:
        '```sql\nSELECT name, hire_date,\n       AGE(DATE \'2025-01-01\', hire_date) AS tenure,\n       (hire_date + INTERVAL \'90 days\')::DATE AS probation_end\nFROM employees;\n```\n\nNotes:\n\n- `AGE(a, b)` returns an `INTERVAL` such as `9 years 11 mons 22 days`. Zoya, hired after the fixed date, gets `-5 days`.\n- `date - date` returns an **integer** number of days; `date + INTERVAL` returns a timestamp.\n- Month maths clamps: `DATE \'2024-01-31\' + INTERVAL \'1 month\'` = 2024-02-29.\n- `CURRENT_DATE` and `NOW()` change every run, so tests and examples should use fixed dates.\n\nMySQL uses `DATE_ADD` and `TIMESTAMPDIFF`; SQL Server uses `DATEADD` and `DATEDIFF`.',
      scene: { sql: 'SELECT name, hire_date,\n       AGE(DATE \'2025-01-01\', hire_date) AS tenure,\n       (hire_date + INTERVAL \'90 days\')::DATE AS probation_end\nFROM employees;' },
    },
    {
      label: 'CASE',
      tag: 'concept',
      title: 'CASE WHEN: turn numbers into labels',
      body:
        '**CASE** is SQL’s “if this, then that”. It checks each **WHEN** in order and uses the first one that is true. Salaries of 150000 or more become “Leadership”, 100000 or more “High”, and so on. **ELSE** catches everything left over. Now we have pay bands, something no column stored.',
      analogy: 'It’s like sorting fruit into bowls: “if it’s huge, big bowl; else if it’s medium, middle bowl; otherwise, small bowl”. You stop at the first bowl that fits.',
      deeper:
        'The **searched CASE** evaluates conditions top to bottom and returns the first matching result. Order matters: put the narrowest or highest threshold first.\n\n```sql\nSELECT name, salary,\n  CASE WHEN salary >= 150000 THEN \'Leadership\'\n       WHEN salary >= 100000 THEN \'High\'\n       WHEN salary >= 70000  THEN \'Mid\'\n       ELSE \'Entry\' END AS band\nFROM employees ORDER BY salary DESC;\n```\n\nResult: 3 Leadership, 5 High, 4 Mid, 3 Entry. Without `ELSE`, unmatched rows get **NULL**. All branches must return compatible types. CASE works in SELECT, WHERE, ORDER BY, GROUP BY and inside aggregates.',
      callout: { kind: 'key', text: 'CASE stops at the first WHEN that is true. Put the strictest test first.' },
      scene: { sql: 'SELECT name, salary,\n  CASE WHEN salary >= 150000 THEN \'Leadership\'\n       WHEN salary >= 100000 THEN \'High\'\n       WHEN salary >= 70000  THEN \'Mid\'\n       ELSE \'Entry\' END AS band\nFROM employees\nORDER BY salary DESC;' },
    },
    {
      label: 'Simple CASE',
      tag: 'technique',
      title: 'Simple CASE: match exact values',
      body:
        'When you just compare one column to fixed values, there is a shorter form: `CASE status WHEN \'delivered\' THEN \'Done\' …`. Here each order’s status becomes a friendlier stage: delivered is “Done”, cancelled is “Refund”, and anything else is “In progress”.',
      analogy: 'It’s like a sticker chart: green sticker for “delivered”, red for “cancelled”, yellow for everything else.',
      deeper:
        'The **simple CASE** compares one expression with `=` against each value:\n\n```sql\nSELECT order_id, status,\n  CASE status\n    WHEN \'delivered\' THEN \'Done\'\n    WHEN \'cancelled\' THEN \'Refund\'\n    ELSE \'In progress\' END AS stage\nFROM orders;\n```\n\nBecause it uses `=`, `CASE x WHEN NULL THEN …` **never** matches; use the searched form `CASE WHEN x IS NULL THEN …` instead. A powerful interview pattern is CASE inside an aggregate (conditional aggregation), e.g. `SUM(CASE WHEN status = \'cancelled\' THEN 1 ELSE 0 END)`, which you will use for pivots in Chapter 3.',
      scene: { sql: 'SELECT order_id, status,\n  CASE status\n    WHEN \'delivered\' THEN \'Done\'\n    WHEN \'cancelled\' THEN \'Refund\'\n    ELSE \'In progress\' END AS stage\nFROM orders;' },
    },
    {
      label: 'CASE + NULL',
      tag: 'example',
      title: 'CASE handles NULLs on purpose',
      body:
        'CASE is great for giving NULLs a clear meaning. Here we label each employee: no department becomes “No department”, department 1 becomes “Tech”, and anyone else is “Business”. Asha and Zoya get “No department”. We test for NULL **first**, using `IS NULL`.',
      analogy: 'Before sorting fruit by size, you pull out the ones with no label at all and put them in their own basket.',
      deeper:
        '```sql\nSELECT name,\n  CASE WHEN dept_id IS NULL THEN \'No department\'\n       WHEN dept_id = 1     THEN \'Tech\'\n       ELSE \'Business\' END AS side\nFROM employees;\n```\n\nIf the NULL test were missing, NULL rows would fall through to `ELSE` (because `NULL = 1` is not true) and be labelled “Business”, which is wrong. This is the same three-valued logic from earlier: a WHEN only fires on TRUE. CASE can also sort custom orders: `ORDER BY CASE status WHEN \'placed\' THEN 1 WHEN \'shipped\' THEN 2 ELSE 3 END`.',
      scene: { sql: 'SELECT name,\n  CASE WHEN dept_id IS NULL THEN \'No department\'\n       WHEN dept_id = 1     THEN \'Tech\'\n       ELSE \'Business\' END AS side\nFROM employees;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Text tools: `UPPER`, `LOWER`, `LENGTH`, `SUBSTRING`, `SPLIT_PART`.\n- Date tools: `EXTRACT` pulls out parts, `DATE_TRUNC` rounds down, `AGE` and intervals do date maths.\n- `CASE WHEN … THEN … ELSE … END` turns values into labels.\n- CASE stops at the first true WHEN; no ELSE means NULL.\n- Use fixed dates in examples so answers don’t change.',
      deeper:
        '- String positions are 1-based; names differ by dialect (`LEN`, `SUBSTR`, `SUBSTRING_INDEX`).\n- `date - date` = integer days; `date + INTERVAL` = timestamp; cast with `::DATE`.\n- Functions on indexed columns in WHERE block plain index use; prefer ranges.\n- Searched CASE for ranges and NULLs; simple CASE for exact values.\n\n```sql\nSELECT name,\n  EXTRACT(YEAR FROM hire_date) AS hire_year,\n  CASE WHEN salary >= 100000 THEN \'High\' ELSE \'Other\' END AS band\nFROM employees\nORDER BY hire_year;\n```',
      scene: { sql: 'SELECT name,\n  EXTRACT(YEAR FROM hire_date) AS hire_year,\n  CASE WHEN salary >= 100000 THEN \'High\' ELSE \'Other\' END AS band\nFROM employees\nORDER BY hire_year;' },
    },
  ],
  devNotes: [
    'Avoid wrapping indexed columns in functions inside WHERE; rewrite `EXTRACT(YEAR FROM d) = 2024` as a half-open date range, or add an expression index.',
    'Use fixed reference dates (or parameters) instead of `CURRENT_DATE` in tests so results are reproducible.',
    'Always give CASE an explicit ELSE, even if it is `ELSE NULL`, to make the intent clear.',
    'Learn the dialect equivalents you are likely to meet: `LEN`/`LENGTH`, `DATEADD`/`+ INTERVAL`, `DATEPART`/`EXTRACT`, `SUBSTRING_INDEX`/`SPLIT_PART`.',
  ],
  interview: [
    {
      q: 'What is the difference between a simple CASE and a searched CASE?',
      a: 'A **simple CASE** compares one expression to values with `=`: `CASE status WHEN \'delivered\' THEN \'Done\' … END`. A **searched CASE** evaluates arbitrary boolean conditions: `CASE WHEN salary >= 100000 THEN \'High\' … END`. Both return the first matching branch and NULL if nothing matches and there is no ELSE. The simple form cannot test NULL (`WHEN NULL` never matches because `x = NULL` is unknown), so use `CASE WHEN x IS NULL` for that.',
    },
    {
      q: 'Why can `WHERE EXTRACT(YEAR FROM hire_date) = 2018` be slow, and how do you fix it?',
      a: 'Applying a function to the column makes the predicate **non-sargable**: a B-tree index on `hire_date` is sorted by the raw date, not by the function result, so the planner must compute the expression for every row. Rewrite as a range on the raw column:\n\n```sql\nWHERE hire_date >= \'2018-01-01\'\n  AND hire_date <  \'2019-01-01\'\n```\n\nAlternatively create an expression index on `(EXTRACT(YEAR FROM hire_date))`, but the range is simpler and works with existing indexes.',
    },
    {
      q: 'How would you group orders by month in PostgreSQL?',
      a: 'Truncate each date to the first of its month and group by that:\n\n```sql\nSELECT DATE_TRUNC(\'month\', order_date)::DATE AS month,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY 1\nORDER BY 1;\n```\n\n`DATE_TRUNC` keeps the year, so January 2024 and January 2025 stay separate, unlike `EXTRACT(MONTH …)`. MySQL uses `DATE_FORMAT(order_date, \'%Y-%m-01\')`; SQL Server uses `DATEFROMPARTS(YEAR(d), MONTH(d), 1)` or `DATETRUNC` in 2022+. Months with no orders won’t appear; use `generate_series` and a LEFT JOIN to fill gaps.',
    },
  ],
  pitfalls: [
    'Grouping by `EXTRACT(MONTH …)` alone, which merges the same month from different years.',
    'Putting a broad CASE condition first (`salary >= 70000`) so later, stricter branches never fire.',
    'Writing `CASE col WHEN NULL …`, which never matches.',
    'Using `CURRENT_DATE` in examples or tests and getting different answers every day.',
  ],
};

const chapter: Chapter = {
  id: 'sq-filter',
  num: 2,
  title: 'Filtering, Sorting & NULLs',
  blurb: 'Pick the rows you want with WHERE, master NULL logic, sort and page results, and reshape values with functions and CASE.',
  lessons: [where, nullLogic, orderLimit, functionsCase],
  quiz: [
    {
      q: 'What does `WHERE dept_id = 2 OR dept_id = 3 AND salary > 100000` return on the company DB?',
      options: [
        'Only Sales and Marketing staff earning over 100000',
        'All Sales staff, plus Marketing staff earning over 100000',
        'Nobody, because the condition is contradictory',
        'A syntax error, because brackets are required',
      ],
      answer: 1,
      explain: 'AND binds tighter than OR, so it reads `dept_id = 2 OR (dept_id = 3 AND salary > 100000)`: 5 rows, including Divya and Farhan at 65000.',
    },
    {
      q: 'Which query correctly finds employees with no email?',
      options: [
        '`WHERE email = NULL`',
        '`WHERE email = \'\'`',
        '`WHERE email IS NULL`',
        '`WHERE NOT email`',
      ],
      answer: 2,
      explain: '`= NULL` is always unknown, so it returns no rows. `IS NULL` is the only correct test and returns Karan and Imran.',
    },
    {
      q: 'The subquery `SELECT manager_id FROM employees` contains a NULL. What does `WHERE emp_id NOT IN (that subquery)` return?',
      options: [
        'No rows at all',
        'Only the employees who manage nobody',
        'Every employee',
        'An error about NULL values',
      ],
      answer: 0,
      explain: '`x NOT IN (…, NULL)` includes `x <> NULL`, which is unknown, so the predicate is never TRUE. Use NOT EXISTS or filter out NULLs.',
    },
    {
      q: 'In PostgreSQL, where do NULLs appear with `ORDER BY dept_id DESC`?',
      options: [
        'Last',
        'They are removed from the result',
        'In random positions',
        'First',
      ],
      answer: 3,
      explain: 'PostgreSQL treats NULL as larger than any value, so DESC puts NULLs first. Add `NULLS LAST` to move them.',
    },
    {
      q: 'You need page 5,000 of an orders feed and OFFSET is slow. Which approach fits best?',
      options: [
        'Add DISTINCT to the query',
        'Keyset pagination: `WHERE id > :last_id ORDER BY id LIMIT 20`',
        'Remove ORDER BY so the database can return rows faster',
        'Increase the LIMIT to 100,000 and slice in the app',
      ],
      answer: 1,
      explain: 'OFFSET must read and discard every skipped row. Keyset pagination seeks straight past the last key using an index, so every page costs the same.',
    },
    {
      q: 'What does `SELECT COALESCE(NULL, NULL, \'x\', \'y\');` return?',
      options: ['NULL', '\'y\'', '\'x\'', 'An error'],
      answer: 2,
      explain: 'COALESCE returns its first non-NULL argument, which is \'x\'.',
    },
    {
      q: 'A salary of 120000 runs through `CASE WHEN salary >= 70000 THEN \'Mid\' WHEN salary >= 100000 THEN \'High\' ELSE \'Entry\' END`. What label does it get?',
      options: ['\'High\'', '\'Mid\'', '\'Entry\'', 'NULL'],
      answer: 1,
      explain: 'CASE returns the first WHEN that is true. 120000 >= 70000 already matches, so the High branch is never reached. Put stricter thresholds first.',
    },
  ],
  terms: {
    '3VL': { full: 'Three-Valued Logic', desc: 'SQL’s logic with TRUE, FALSE and UNKNOWN (NULL); WHERE keeps only TRUE rows.' },
  },
};

export default chapter;
