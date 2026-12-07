import type { Scenario } from '../types';

const scenarios: Scenario[] = [
  // ───────── sq-basics ─────────
  {
    id: 'iv-sq-select-star-report',
    chapter: 'sq-basics',
    lesson: 'sq-select-basics',
    title: 'The “SELECT *” report that got slow',
    kind: 'conceptual',
    difficulty: 'Beginner',
    minutes: 5,
    prompt:
      'A dashboard runs `SELECT * FROM orders` and the app then shows only order_id and order_date. The table has 20 million rows and 14 columns including a JSON notes column. Page load is 12 seconds. A junior says “SELECT * is fine, the database is fast”. Respond.',
    clarify: [
      'How many rows does the dashboard really display at once?',
      'Is the result filtered or paginated anywhere?',
      'Does the app and database sit on the same network?',
      'Which columns are actually needed?',
    ],
    hints: [
      'Think about how much data moves over the wire.',
      'The result set needs a size limit.',
      'A narrower column list can enable index-only reads.',
    ],
    approach: [
      'Explain the costs: reading unneeded columns, transferring them, memory use in the app, and breaking index-only scans.',
      'List only the needed columns: `SELECT order_id, order_date FROM orders`.',
      'Add a filter that matches the use case, for example the last 30 days.',
      'Add `ORDER BY order_date DESC LIMIT 50` with pagination (keyset where possible).',
      'Check with `EXPLAIN` that it uses an index on order_date.',
      'Mention that SELECT * is acceptable for ad-hoc exploration, not application code.',
    ],
    tradeoffs: [
      'Explicit column list — less I/O and stable contracts, but needs updating when new fields are required.',
      'SELECT * — fast to type, but fragile when schema changes and wasteful at scale.',
      'Pagination with OFFSET — easy, but slow for deep pages; keyset pagination is faster but less flexible.',
    ],
    answer:
      'The database is fast, but it cannot avoid **moving 20 million rows times 14 columns** to the application. Most of the 12 seconds is I/O, network transfer and the app deserialising JSON it never displays.\n\nMy fix has three parts.\n\n- **Select only needed columns**: `SELECT order_id, order_date FROM orders`. This reduces row width, and if an index covers both columns PostgreSQL can do an **index-only scan** and avoid the table entirely.\n- **Filter and limit**: the dashboard does not show 20 million rows. For example `WHERE order_date >= CURRENT_DATE - 30 ORDER BY order_date DESC LIMIT 50`.\n- **Paginate** properly. For deep pages I prefer **keyset pagination**: `WHERE (order_date, order_id) < ($1, $2) ORDER BY order_date DESC, order_id DESC LIMIT 50`, because `OFFSET 100000` still reads and discards 100,000 rows.\n\nI would confirm with `EXPLAIN (ANALYZE, BUFFERS)` that the plan uses an index on `order_date` and that the row count matches expectations.\n\nSELECT * is fine for exploring in a console, but in application code it also breaks when columns are added or reordered.',
    followUps: [
      'What is an index-only scan and what does it require?',
      'Why is OFFSET slow for deep pages?',
      'How do you return the total count cheaply?',
    ],
    mistakes: [
      'Saying the server is fast, so the data volume does not matter.',
      'Adding LIMIT without an ORDER BY, which returns arbitrary rows.',
      'Selecting every column and filtering in application code.',
    ],
  },
  {
    id: 'iv-sq-money-data-types',
    chapter: 'sq-basics',
    lesson: 'sq-data-types-null',
    title: 'Pennies off in the invoice totals',
    kind: 'debug',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'Finance reports that monthly invoice totals are off by a few cents versus the ledger. The `price` column was created as `REAL` and totals are computed with `SUM(price * quantity)`. Also, a `signup_date` column is stored as TEXT like ‘03/04/2025’ and nobody is sure whether that is 3 April or 4 March. Fix the design.',
    clarify: [
      'What precision does finance need: cents, or fractions of cents?',
      'Are multiple currencies involved?',
      'How much text-formatted date data exists, and which source formats occur?',
      'Can we run a migration with a short lock?',
    ],
    hints: [
      'Binary floating point cannot represent 0.1 exactly.',
      'Dates have a proper type for a reason.',
      'Migrations should be verified before they are made permanent.',
    ],
    approach: [
      'Explain: REAL and DOUBLE are binary approximations, so sums accumulate rounding errors.',
      'Use `NUMERIC(12,2)` (or integer cents) for money, and round at defined points.',
      'Migrate with `ALTER TABLE ... ALTER COLUMN price TYPE NUMERIC(12,2) USING ROUND(price::numeric, 2)` after checking out-of-range values.',
      'Store dates as `DATE` or `TIMESTAMPTZ`; parse text with an explicit format such as `to_date(signup_date, \'DD/MM/YYYY\')` once the source format is confirmed.',
      'Add CHECK constraints (price >= 0) and validate by comparing totals before and after.',
      'Document the unit and currency in the column name or comment.',
    ],
    tradeoffs: [
      'NUMERIC — exact decimal arithmetic, but slower than float.',
      'Integer cents — fast and exact, but easy to mix up units and awkward for fractional cents.',
      'TEXT dates — flexible on import, but no validation, bad sorting and ambiguous formats.',
    ],
    answer:
      'This is a **data type** problem. `REAL` is binary floating point; values like 0.10 cannot be represented exactly, so sums drift by cents. For money I use **`NUMERIC(12,2)`**, which is exact decimal arithmetic, or **integer cents** if the team prefers.\n\nMigration:\n- Audit first: `SELECT count(*) FROM invoices WHERE price <> ROUND(price::numeric, 2)`.\n- Then `ALTER TABLE invoice_lines ALTER COLUMN price TYPE NUMERIC(12,2) USING ROUND(price::numeric, 2)`. On a large table I would use a new column and backfill in batches to avoid a long lock.\n- Reconcile the monthly totals against the ledger before and after.\n\nFor the date, text like ‘03/04/2025’ is **ambiguous**. I would first confirm the source format with the data owner, then convert with `to_date(signup_date, \'DD/MM/YYYY\')` into a real `DATE` column, and add a **NOT NULL** and a sane range **CHECK**. Real types give validation, correct ordering and date arithmetic.\n\nFinally I would note the currency and unit, for example `price_eur`, so the contract is clear.',
    followUps: [
      'When would you use TIMESTAMPTZ over TIMESTAMP?',
      'How would you do this migration on a table with 500 million rows?',
      'Where should rounding happen: per line or on the total?',
    ],
    mistakes: [
      'Using FLOAT or REAL for currency.',
      'Guessing the day/month order when converting text dates.',
      'Altering a huge table in one long-locking statement.',
    ],
  },

  // ───────── sq-filter ─────────
  {
    id: 'iv-sq-null-not-in',
    chapter: 'sq-filter',
    lesson: 'sq-null-logic',
    title: 'NOT IN returns nothing',
    kind: 'debug',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'You want customers who never placed an order. A colleague wrote `SELECT name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders_archive)` and it returns zero rows, though you know hundreds of customers have no archived orders. The archive table has one row with a NULL customer_id. Explain and fix.',
    clarify: [
      'Can customer_id in the archive legitimately be NULL?',
      'Do we need customers with no orders in orders only, the archive only, or both?',
      'How large are the tables?',
      'Is the result needed as a list or a count?',
    ],
    hints: [
      'What does `5 NOT IN (1, 2, NULL)` evaluate to?',
      'Three-valued logic: TRUE, FALSE and UNKNOWN.',
      'There are two safer patterns for “not in other table”.',
    ],
    approach: [
      'Explain `x NOT IN (a, b, NULL)` expands to `x<>a AND x<>b AND x<>NULL`, where the last term is UNKNOWN, so the whole predicate is never TRUE.',
      'Fix 1: `NOT EXISTS (SELECT 1 FROM orders_archive a WHERE a.customer_id = c.customer_id)`.',
      'Fix 2: `LEFT JOIN orders_archive a ON a.customer_id = c.customer_id WHERE a.customer_id IS NULL`.',
      'Fix 3 (patch only): filter NULLs in the subquery, `WHERE customer_id IS NOT NULL`.',
      'Prefer NOT EXISTS for clarity and planner support (anti-join).',
      'Consider a NOT NULL constraint on the archive column to prevent the problem at the source.',
    ],
    tradeoffs: [
      'NOT EXISTS — NULL-safe and plans as an anti-join, but slightly more verbose.',
      'LEFT JOIN … IS NULL — familiar and efficient, but easy to get wrong if you test the wrong column.',
      'NOT IN with NULL filter — shortest, but fragile when someone removes the filter.',
    ],
    answer:
      'The cause is **three-valued logic**. `customer_id NOT IN (1, 2, NULL)` is really `customer_id <> 1 AND customer_id <> 2 AND customer_id <> NULL`. The last comparison is **UNKNOWN**, so the whole expression is never TRUE, and `WHERE` keeps only TRUE rows. One NULL in the subquery empties the result.\n\nThe robust fix is **`NOT EXISTS`**:\n\n- `SELECT c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders_archive a WHERE a.customer_id = c.customer_id)`\n\nIt is **NULL-safe** and PostgreSQL turns it into an **anti-join**, which is efficient with an index on `orders_archive(customer_id)`.\n\nAlternatives:\n- `LEFT JOIN orders_archive a ON a.customer_id = c.customer_id WHERE a.customer_id IS NULL`\n- keep `NOT IN` but add `WHERE customer_id IS NOT NULL` in the subquery\n\nThe deeper fix is data quality: should an archive row with a NULL customer exist at all? A **NOT NULL** constraint, or a foreign key, would stop this class of bug. I would also add a test that includes a NULL row.',
    followUps: [
      'Does the same problem happen with IN?',
      'How does the planner treat NOT EXISTS vs LEFT JOIN anti-joins?',
      'How would you find the offending NULL row?',
    ],
    mistakes: [
      'Writing `= NULL` or `<> NULL` instead of IS NULL.',
      'Assuming NOT IN behaves like the set difference in math.',
      'Checking the wrong side column in the LEFT JOIN … IS NULL pattern.',
    ],
  },
  {
    id: 'iv-sq-search-and-sort',
    chapter: 'sq-filter',
    lesson: 'sq-order-limit-distinct',
    title: 'Latest 10 orders per search, without duplicates',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'A support screen lists the 10 most recent orders for customers whose name matches a search string, case-insensitively. Rows appear twice for customers with several matching rows and ties on order_date produce a different order each refresh. Write a correct and stable query using customers and orders.',
    clarify: [
      'Should multiple orders from one customer all be shown, or one row per customer?',
      'What tie-breaker is acceptable when dates are equal?',
      'Is the search prefix-only or substring?',
      'Roughly how many rows are in each table?',
    ],
    hints: [
      'ORDER BY alone is not deterministic with ties.',
      'Duplicates usually come from a join that multiplies rows.',
      'ILIKE exists in PostgreSQL.',
    ],
    approach: [
      'Join orders to customers on customer_id, filter with `c.name ILIKE $1 || \'%\'` for a prefix match.',
      'Select the needed columns only: order_id, order_date, status, customer name.',
      'Order by `o.order_date DESC, o.order_id DESC` so ties are broken deterministically.',
      'Use `LIMIT 10`.',
      'If duplicates appear because of a one-to-many join, check the join keys rather than adding DISTINCT blindly.',
      'For speed: index orders on (order_date DESC) or (customer_id, order_date DESC); for prefix search, a `text_pattern_ops` or trigram index.',
    ],
    tradeoffs: [
      'DISTINCT — a quick patch, but hides a wrong join and costs a sort or hash.',
      'Prefix ILIKE — can use a trigram or pattern index, but misses substring matches.',
      'Substring ILIKE ‘%x%’ — flexible, but needs a pg_trgm GIN index to avoid a full scan.',
    ],
    answer:
      'I would write:\n\n- `SELECT o.order_id, o.order_date, o.status, c.name FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE c.name ILIKE $1 || \'%\' ORDER BY o.order_date DESC, o.order_id DESC LIMIT 10`\n\nTwo points matter. First, **ORDER BY must be deterministic**. With only `order_date DESC`, rows sharing a date can come back in any order, so the page flickers between refreshes. Adding the unique **`order_id` as a tie-breaker** fixes that, and it also makes keyset pagination possible.\n\nSecond, the duplicates. I would not reach for **DISTINCT** first, since it often masks a join that multiplies rows. Here customers to orders is one-to-many, so each order should appear once; if rows repeat, I would check for a second join or a non-unique key.\n\nFor performance: a btree index on `orders(order_date DESC, order_id DESC)` supports the top-N, and a **pg_trgm GIN index** on `lower(name)` or `name` helps `ILIKE`. I would verify with `EXPLAIN (ANALYZE)` that the plan is not sorting 20 million rows.',
    followUps: [
      'How would you implement “next page” with keyset pagination?',
      'When does a search by ILIKE ‘%x%’ stop using indexes?',
      'How do collations affect sorting and equality?',
    ],
    mistakes: [
      'Relying on insertion order without ORDER BY.',
      'Using DISTINCT to hide an incorrect join.',
      'Applying LOWER() to the column in a way that defeats the index.',
    ],
  },

  // ───────── sq-agg ─────────
  {
    id: 'iv-sq-revenue-report',
    chapter: 'sq-agg',
    lesson: 'sq-group-by-having',
    title: 'Monthly revenue by category, with a trap',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'Produce monthly revenue per product category for 2025 from orders, order_items and products, excluding cancelled orders, showing only category-months above 10,000. Your first attempt shows revenue 3x too high for some categories. Write the right query and explain the bug.',
    clarify: [
      'Is revenue quantity times unit_price on the line, or the current product price?',
      'Should the month use order_date?',
      'Should categories with no sales appear with zero?',
      'Do we count taxes and discounts?',
    ],
    hints: [
      'Revenue per line is quantity times the price at the time of sale.',
      'Row multiplication from an extra join inflates sums.',
      'WHERE filters rows, HAVING filters groups.',
    ],
    approach: [
      'Join orders to order_items to products; use `oi.quantity * oi.unit_price` as line revenue.',
      'Filter rows in WHERE: `o.status <> \'cancelled\'` and the 2025 date range using sargable bounds.',
      'Group by `date_trunc(\'month\', o.order_date)` and `p.category`.',
      'Use `HAVING SUM(oi.quantity * oi.unit_price) > 10000` for the group condition.',
      'Explain the inflation: joining a second one-to-many table (for example shipments or payments) multiplies rows, so aggregate each child separately or pre-aggregate in a CTE first.',
      'Order by month and category and check totals against a known number.',
    ],
    tradeoffs: [
      'Using stored unit_price — historically accurate, but differs from current catalogue prices.',
      'Pre-aggregating in CTEs — avoids fan-out, but more verbose.',
      'Materialised view for the report — fast reads, but must be refreshed.',
    ],
    answer:
      'The query:\n\n- `SELECT date_trunc(\'month\', o.order_date) AS month, p.category, SUM(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status <> \'cancelled\' AND o.order_date >= DATE \'2025-01-01\' AND o.order_date < DATE \'2026-01-01\' GROUP BY 1, 2 HAVING SUM(oi.quantity * oi.unit_price) > 10000 ORDER BY 1, 2`\n\nKey points: I use the **unit_price stored on the line**, because it is the price at the time of sale, not the current catalogue price. Row-level conditions go in **WHERE**, the group-level threshold goes in **HAVING**, since the aggregate does not exist yet at WHERE time. The date range uses **half-open bounds** so an index on `order_date` can be used.\n\nThe 3x inflation is **join fan-out**: if I also joined a one-to-many table such as payments, each order item row repeats once per payment, and `SUM` adds it multiple times. The fix is to aggregate each child table in its own subquery or CTE, then join the results, and to **validate against a known total**.',
    followUps: [
      'How would you add a zero row for months without sales?',
      'COUNT(*) vs COUNT(DISTINCT order_id): when does each matter?',
      'How would you make this report fast for 500 million lines?',
    ],
    mistakes: [
      'Putting the aggregate condition in WHERE.',
      'Summing after a join that multiplies rows.',
      'Using a function on order_date in WHERE, preventing index use.',
    ],
  },
  {
    id: 'iv-sq-dedupe-rows',
    chapter: 'sq-agg',
    lesson: 'sq-aggregate-functions',
    title: 'Find and remove duplicate customers',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 10,
    prompt:
      'A migration loaded customers twice: about 3% of rows share the same email with different customer_ids, and orders already point to both ids. You need to find the duplicates, keep the oldest record of each, and make sure it cannot happen again. Walk through it safely on a live table.',
    clarify: [
      'Is email the right identity key, and is it case-insensitive?',
      'Which record should survive when duplicates differ in other fields?',
      'Do child tables reference the duplicate ids?',
      'Can we take a short lock, or must this be online?',
    ],
    hints: [
      'GROUP BY with HAVING COUNT(*) > 1 finds duplicates.',
      'Re-point children before deleting.',
      'A unique index prevents the next batch.',
    ],
    approach: [
      'Detect: `SELECT lower(email), count(*) FROM customers GROUP BY 1 HAVING count(*) > 1`.',
      'Choose the survivor with a window function: `row_number() OVER (PARTITION BY lower(email) ORDER BY signup_date, customer_id)`; rn = 1 survives.',
      'Build a mapping table of duplicate_id to survivor_id inside a transaction.',
      'Update child tables: `UPDATE orders o SET customer_id = m.survivor_id FROM map m WHERE o.customer_id = m.dup_id`.',
      'Delete the duplicates only after counts match, in a transaction, with a backup or a soft-delete first.',
      'Add `CREATE UNIQUE INDEX CONCURRENTLY ON customers (lower(email))` to stop recurrence.',
    ],
    tradeoffs: [
      'Keep the oldest — preserves history and references, but may keep stale details.',
      'Merge fields from duplicates — richest data, but needs business rules for conflicts.',
      'Soft-delete duplicates first — reversible, but leaves rows to clean up later.',
    ],
    answer:
      'First I **detect**: `SELECT lower(email), count(*) FROM customers GROUP BY lower(email) HAVING count(*) > 1`, and I check whether email normalisation is the right identity rule with the business.\n\nThen I choose survivors with a window function:\n\n- `CREATE TEMP TABLE map AS SELECT customer_id AS dup_id, first_value(customer_id) OVER (PARTITION BY lower(email) ORDER BY signup_date, customer_id) AS survivor_id, row_number() OVER (PARTITION BY lower(email) ORDER BY signup_date, customer_id) AS rn FROM customers`\n\nRows with `rn > 1` are duplicates. Because **orders already reference both ids**, I cannot just delete: I first re-point children, `UPDATE orders o SET customer_id = m.survivor_id FROM map m WHERE o.customer_id = m.dup_id AND m.rn > 1`, and likewise for any other child tables. Foreign keys will protect me if I miss one.\n\nI do this in a **transaction**, verify that the order count per customer adds up, take a backup, and then `DELETE FROM customers WHERE customer_id IN (SELECT dup_id FROM map WHERE rn > 1)`. On a busy table I batch it to limit locking.\n\nFinally prevent recurrence: `CREATE UNIQUE INDEX CONCURRENTLY customers_email_uq ON customers (lower(email))`, which builds without blocking writes.',
    followUps: [
      'How would you merge conflicting fields from the duplicates?',
      'What if two duplicates have different order histories you must keep separate?',
      'Why CONCURRENTLY, and what are its caveats?',
    ],
    mistakes: [
      'Deleting duplicates before re-pointing foreign keys.',
      'Comparing emails without normalising case and whitespace.',
      'Skipping the unique index, so the duplicates come back.',
    ],
  },

  // ───────── sq-joins ─────────
  {
    id: 'iv-sq-left-join-filter',
    chapter: 'sq-joins',
    lesson: 'sq-outer-joins',
    title: 'LEFT JOIN that behaves like INNER JOIN',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 7,
    prompt:
      'You must list every customer with their number of delivered orders, including customers with zero. The query `FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.status = \'delivered\' GROUP BY c.customer_id` drops all customers without delivered orders. Fix it and explain.',
    clarify: [
      'Should customers with only cancelled orders appear with zero?',
      'Is the count of orders, or distinct orders, wanted?',
      'Should customers who signed up recently be included?',
      'How big is the customers table?',
    ],
    hints: [
      'Where does the filter evaluate relative to the join?',
      'Unmatched rows get NULLs for the right table’s columns.',
      'There are two correct places to put the condition.',
    ],
    approach: [
      'Explain: after a LEFT JOIN, unmatched customers have `o.status = NULL`; `WHERE o.status = \'delivered\'` is UNKNOWN for them and removes them, turning the join into an inner join.',
      'Fix A: move the condition into the join: `LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = \'delivered\'`.',
      'Count with `COUNT(o.order_id)`, not `COUNT(*)`, because COUNT(*) would count the NULL-extended row as 1.',
      'Fix B: pre-aggregate delivered orders in a subquery and LEFT JOIN that to customers, with `COALESCE(cnt, 0)`.',
      'Group by the primary key `c.customer_id` (name is functionally dependent in PostgreSQL).',
      'Test with a customer who has no orders and one with only cancelled orders.',
    ],
    tradeoffs: [
      'Condition in ON — the simplest correct fix, but easy to mistake for WHERE semantics.',
      'Pre-aggregated subquery — avoids fan-out with several child tables, but more code.',
      'Switching to a correlated subquery count — readable, but may run once per customer.',
    ],
    answer:
      'This is the classic **outer join filter in WHERE** bug. For a customer with no matching orders, the LEFT JOIN yields one row with **NULLs** in all order columns. Then `WHERE o.status = \'delivered\'` evaluates to UNKNOWN, so the row is discarded and we have silently created an **inner join**.\n\nThe fix is to move the condition into the **ON clause**, where it decides which orders match rather than which rows survive:\n\n- `SELECT c.customer_id, c.name, COUNT(o.order_id) AS delivered_orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = \'delivered\' GROUP BY c.customer_id, c.name ORDER BY delivered_orders DESC`\n\nNote **`COUNT(o.order_id)`** and not `COUNT(*)`: COUNT of a column ignores NULLs, so a customer with no matches gets 0, whereas COUNT(*) would return 1.\n\nIf I need several measures from different child tables, I would **pre-aggregate** each into a subquery and then join, to avoid fan-out. I would test with customers having zero orders and customers having only cancelled ones to prove the edge cases.',
    followUps: [
      'When is a filter in WHERE on the right table legitimate?',
      'How would you add total delivered revenue as well?',
      'What does a FULL OUTER JOIN do with the same logic?',
    ],
    mistakes: [
      'Using COUNT(*) after a LEFT JOIN.',
      'Putting right-table filters in WHERE and wondering why rows vanish.',
      'Fixing it with a UNION of two queries instead of correcting the join.',
    ],
  },
  {
    id: 'iv-sq-manager-chain',
    chapter: 'sq-joins',
    lesson: 'sq-self-cross-joins',
    title: 'Employees earning more than their manager',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 7,
    prompt:
      'Using the employees table (emp_id, name, salary, manager_id, dept_id), list employees who earn more than their manager, showing both salaries and the department name. Also list employees who have no manager and managers with no direct reports.',
    clarify: [
      'Is manager_id NULL for the CEO?',
      'Should employees without a department still appear?',
      'Do we need only direct managers, not the whole chain?',
      'How should ties be handled?',
    ],
    hints: [
      'Join the table to itself with two aliases.',
      'Think about which join type keeps the people without managers.',
      'For managers without reports use an anti-join.',
    ],
    approach: [
      'Self-join: `employees e JOIN employees m ON m.emp_id = e.manager_id` with `e.salary > m.salary`.',
      'Join departments to show the department name; use LEFT JOIN if dept_id can be NULL.',
      'No manager: `WHERE manager_id IS NULL` (a plain filter, no join).',
      'Managers with no reports: `SELECT * FROM employees m WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.manager_id = m.emp_id)` gives employees without reports; restrict to those who are listed as managers elsewhere only if the definition requires it.',
      'Clarify the definition of “manager with no reports”, since leaf employees also have none.',
      'Check with an index on `employees(manager_id)` for the anti-join.',
    ],
    tradeoffs: [
      'Self-join — simple for one level, but cannot walk the whole hierarchy.',
      'Recursive CTE — handles any depth, but heavier and harder to read.',
      'Window functions — good for comparing to department aggregates, not to a specific parent row.',
    ],
    answer:
      'For one level of hierarchy a **self-join** is the right tool: the same table appears twice with different aliases.\n\n- `SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary, d.name AS dept FROM employees e JOIN employees m ON m.emp_id = e.manager_id LEFT JOIN departments d ON d.dept_id = e.dept_id WHERE e.salary > m.salary ORDER BY e.salary - m.salary DESC`\n\nI use an **inner join** to the manager because I only want employees who have one, and a **LEFT JOIN** to departments so people without a department do not disappear.\n\nEmployees with no manager are just `SELECT * FROM employees WHERE manager_id IS NULL`, no join needed.\n\nFor “managers with no direct reports” I need to be careful with the definition: **most employees have no reports**. If I mean people who hold a manager title yet have no one reporting, I would use an **anti-join** with `NOT EXISTS (SELECT 1 FROM employees r WHERE r.manager_id = m.emp_id)` plus the title filter. I would ask the interviewer which meaning is intended.\n\nIf the question became “everyone below the VP at any depth”, I would switch to a **recursive CTE**.',
    followUps: [
      'How would you list the full management chain for one employee?',
      'What index helps the anti-join?',
      'How do you compare each salary with the average of its department?',
    ],
    mistakes: [
      'Using an inner join to find employees without a manager.',
      'Comparing with = NULL instead of IS NULL.',
      'Forgetting to alias the table twice, producing ambiguous columns.',
    ],
  },

  // ───────── sq-sub ─────────
  {
    id: 'iv-sq-cte-readability',
    chapter: 'sq-sub',
    lesson: 'sq-ctes',
    title: 'Untangle a 120-line nested query',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'You inherit a report query with five levels of nested subqueries and the same revenue subquery copied three times. It takes 40 seconds and nobody dares to change it. How do you refactor it safely, and how do you decide whether a CTE helps or hurts performance?',
    clarify: [
      'Is there a test dataset or known-good output to compare with?',
      'Which PostgreSQL version is in use (CTE inlining changed in 12)?',
      'Which part is slowest according to EXPLAIN?',
      'How often does the report run and how fresh must it be?',
    ],
    hints: [
      'Lock in the current output before changing anything.',
      'Name each step so it can be read top to bottom.',
      'Check the plan, not just the style.',
    ],
    approach: [
      'Capture the current result (row count, checksums, a few totals) as a regression baseline.',
      'Run `EXPLAIN (ANALYZE, BUFFERS)` to find the real hot spots.',
      'Refactor into named CTEs, one logical step each (`WITH paid AS (...), revenue AS (...) SELECT ...`), computing shared logic once.',
      'Understand the PostgreSQL behaviour: since version 12, non-recursive, side-effect-free CTEs referenced once are inlined; use `MATERIALIZED` when you want a computed-once barrier and `NOT MATERIALIZED` to force inlining.',
      'Compare the new plan and timing, and the output against the baseline.',
      'If it is still slow, address data access (indexes, filters pushed earlier) or precompute into a materialised view.',
    ],
    tradeoffs: [
      'CTEs — much more readable and reusable within a query, but a MATERIALIZED CTE blocks predicate pushdown.',
      'Temp tables — materialise once and can be indexed, but add statements and session state.',
      'Materialised views — fast repeated reads, but stale until refreshed.',
    ],
    answer:
      'I would not start by rewriting; I would start by **freezing the behaviour**. I save the current output, with row counts and a few checksum totals, so I can prove equivalence after refactoring.\n\nThen `EXPLAIN (ANALYZE, BUFFERS)` shows where the 40 seconds go. Usually it is one repeated scan or a bad join order, not the nesting itself. The repeated revenue subquery executed three times is an obvious target.\n\nRefactor into **named CTEs**: `WITH revenue AS (...), top_customers AS (...) SELECT ...`. Each step has one job and the query reads top to bottom. The shared revenue logic is written once.\n\nAbout performance: in **PostgreSQL 12 and later**, a simple CTE referenced once is **inlined**, so it behaves like a subquery. If referenced multiple times it is **materialised** once, which saves repeated work but prevents filter pushdown. I can control it explicitly with `AS MATERIALIZED` or `AS NOT MATERIALIZED` and compare plans.\n\nIf it remains slow, I look at indexes and early filtering; for daily reports a **materialised view** refreshed overnight may be best. Finally I compare the output against the baseline.',
    followUps: [
      'What changed about CTEs in PostgreSQL 12?',
      'When would a temp table beat a CTE?',
      'How do you refresh a materialised view without blocking readers?',
    ],
    mistakes: [
      'Refactoring without a baseline to verify results.',
      'Assuming CTEs are always an optimisation fence, or never one.',
      'Copying the same subquery in several places.',
    ],
  },
  {
    id: 'iv-sq-org-tree',
    chapter: 'sq-sub',
    lesson: 'sq-recursive-ctes',
    title: 'Total headcount under a VP using a recursive CTE',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'Given employees(emp_id, name, manager_id), return everyone who reports to employee 7 directly or indirectly with their depth, and the headcount per depth. A bad data load once created a cycle (A manages B manages A) and the query ran until the server ran out of memory. Make it safe.',
    clarify: [
      'Can the hierarchy contain cycles or multiple roots?',
      'Is there a maximum plausible depth?',
      'Do we need the path, for example for display?',
      'How big is the table?',
    ],
    hints: [
      'A recursive CTE has an anchor and a recursive term.',
      'Without a stop condition, a cycle recurses forever.',
      'Track visited ids, or cap the depth.',
    ],
    approach: [
      'Anchor: the direct reports of 7 at depth 1 (`SELECT emp_id, 1, ARRAY[emp_id] FROM employees WHERE manager_id = 7`).',
      'Recursive term: join employees to the CTE on `manager_id = t.emp_id`, increasing the depth.',
      'Cycle protection: keep a path array and add `AND NOT e.emp_id = ANY(path)`, or use PostgreSQL 14’s `CYCLE emp_id SET is_cycle USING path`.',
      'Add a depth cap as a safety net, for example `WHERE depth < 20`.',
      'Final select: `SELECT depth, count(*) FROM tree GROUP BY depth ORDER BY depth`.',
      'Fix the data too: detect cycles and add constraints or a validation job; index `manager_id`.',
    ],
    tradeoffs: [
      'Path array — simple cycle detection and gives the path, but grows with depth.',
      'Depth cap only — cheap safety net, but does not detect or explain cycles.',
      'Closure table or ltree — fast subtree queries, but extra maintenance on writes.',
    ],
    answer:
      'I write the standard anchor plus recursive term and add **explicit cycle protection**.\n\n- `WITH RECURSIVE tree AS (SELECT emp_id, name, 1 AS depth, ARRAY[emp_id] AS path FROM employees WHERE manager_id = 7 UNION ALL SELECT e.emp_id, e.name, t.depth + 1, t.path || e.emp_id FROM employees e JOIN tree t ON e.manager_id = t.emp_id WHERE NOT e.emp_id = ANY(t.path) AND t.depth < 20) SELECT depth, count(*) AS headcount FROM tree GROUP BY depth ORDER BY depth`\n\nThe anchor selects direct reports. The recursive term repeatedly joins the previous level’s rows to employees whose manager is one of them. **`UNION ALL`** is the right operator because duplicates are not expected; with `UNION` PostgreSQL would also deduplicate, which costs more and can hide a cycle for a while.\n\nThe outage came from a cycle: A to B to A never ends. The **path array** check stops it when an id repeats, and the `depth < 20` is a **belt and braces cap**. On PostgreSQL 14 and newer I can use the `CYCLE emp_id SET is_cycle USING path` clause.\n\nI would also fix the data: find the loop with the same query, repair it, and ensure an index on `manager_id` for the join. For heavy read workloads I would consider a closure table or `ltree`.',
    followUps: [
      'UNION vs UNION ALL in recursive CTEs?',
      'How would you list the full path as a string like “CEO > VP > Dev”?',
      'When is a closure table better than recursion?',
    ],
    mistakes: [
      'No termination condition for possible cycles.',
      'Missing an index on manager_id, so each level scans the table.',
      'Forgetting that the anchor row itself is excluded or included deliberately.',
    ],
  },

  // ───────── sq-window ─────────
  {
    id: 'iv-sq-top-n-per-group',
    chapter: 'sq-window',
    lesson: 'sq-ranking-functions',
    title: 'Top 3 products per category by revenue',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 10,
    prompt:
      'Return the top 3 products by revenue within each category, from order_items, products and orders (excluding cancelled). If two products tie for 3rd place, product management wants both shown. A teammate used `LIMIT 3` and got only 3 rows overall. Write the correct query.',
    clarify: [
      'Should ties at the boundary be included (RANK or DENSE_RANK) or cut at exactly 3 (ROW_NUMBER)?',
      'Revenue over all time or a period?',
      'Do categories with fewer than 3 products still appear?',
      'How large are the tables?',
    ],
    hints: [
      'LIMIT is global; you need per-group ranking.',
      'You cannot filter on a window function in the same SELECT’s WHERE.',
      'RANK, DENSE_RANK and ROW_NUMBER treat ties differently.',
    ],
    approach: [
      'Aggregate revenue per product in a CTE: group by product_id, category, summing `quantity * unit_price` with the cancelled filter.',
      'Rank within category: `RANK() OVER (PARTITION BY category ORDER BY revenue DESC)`.',
      'Filter in an outer query: `WHERE rnk <= 3`, because window functions run after WHERE.',
      'Choose RANK for “ties share a rank and both appear” (a 3-way tie for 2nd gives ranks 1,2,2,2,5); ROW_NUMBER with a tie-breaker for exactly 3 rows.',
      'Add a deterministic secondary sort such as product_id when using ROW_NUMBER.',
      'Index considerations: aggregate cost dominates; consider pre-aggregation if run often.',
    ],
    tradeoffs: [
      'RANK — includes all ties, but can return more than 3 rows per category.',
      'ROW_NUMBER — exactly 3 rows, but breaks ties arbitrarily unless you add a tie-breaker.',
      'LATERAL join with LIMIT per category — can be fast with an index and few categories, but harder to read.',
    ],
    answer:
      '`LIMIT 3` is global, so I need a **window function** that ranks inside each category.\n\n- `WITH rev AS (SELECT p.category, p.product_id, p.name, SUM(oi.quantity * oi.unit_price) AS revenue FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status <> \'cancelled\' GROUP BY p.category, p.product_id, p.name), ranked AS (SELECT *, RANK() OVER (PARTITION BY category ORDER BY revenue DESC) AS rnk FROM rev) SELECT category, name, revenue, rnk FROM ranked WHERE rnk <= 3 ORDER BY category, rnk`\n\nThe filter on `rnk` sits in an **outer query** because window functions are evaluated after WHERE and GROUP BY, so they cannot be referenced in the same level’s WHERE.\n\nThe choice of function answers the **tie** question. **RANK** gives tied products the same rank, so both 3rd-place products appear, and may return more than three rows. **DENSE_RANK** does not skip numbers after ties. **ROW_NUMBER** always returns exactly three rows, but tie-breaking is arbitrary unless I add `product_id` to the ORDER BY.\n\nSince the business wants ties shown, RANK is correct. I would confirm that with the interviewer.',
    followUps: [
      'What is the difference between RANK and DENSE_RANK on ties?',
      'How would a LATERAL join solve the same problem?',
      'How do you get the top 3 per category per month?',
    ],
    mistakes: [
      'Using LIMIT for a per-group requirement.',
      'Referencing the window alias in WHERE of the same query.',
      'Using ROW_NUMBER without a tie-breaker and presenting it as deterministic.',
    ],
  },
  {
    id: 'iv-sq-running-total-gap',
    chapter: 'sq-window',
    lesson: 'sq-frames-running-totals',
    title: 'Running total and month-over-month change',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'From daily revenue produce: a running total within each month, a 7-day moving average, and the month-over-month percentage change of monthly revenue. Your first running-total query gives the same value for days with several rows and the moving average is wrong when days are missing. Explain and fix.',
    clarify: [
      'Is there one row per day, or several rows per day?',
      'Are days with no sales missing rather than zero?',
      'Should the moving average cover 7 rows or 7 calendar days?',
      'Is the first month’s change NULL?',
    ],
    hints: [
      'The default frame with ORDER BY is RANGE, which treats equal values as peers.',
      'ROWS counts rows; RANGE with an interval counts values.',
      'Missing days need a calendar to be filled.',
    ],
    approach: [
      'Aggregate to one row per day first: `SELECT order_date, SUM(...) AS revenue ... GROUP BY order_date`.',
      'Running total per month: `SUM(revenue) OVER (PARTITION BY date_trunc(\'month\', order_date) ORDER BY order_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`.',
      'Explain the bug: the default frame is RANGE … CURRENT ROW, so rows with the same ORDER BY value are peers and get the same total; ROWS fixes it, and unique ordering also does.',
      'Fill missing days with `generate_series` and a LEFT JOIN with COALESCE(revenue, 0) so 7 rows really means 7 days.',
      'Moving average: `AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`.',
      'Month-over-month: aggregate by month, then `revenue / NULLIF(LAG(revenue) OVER (ORDER BY month), 0) - 1`.',
    ],
    tradeoffs: [
      'ROWS frame — predictable row counts, but wrong if days are missing.',
      'RANGE with an interval — calendar-accurate, but needs a numeric or date ordering and PostgreSQL 11+.',
      'Calendar table join — complete and simple, but an extra table or generate_series call.',
    ],
    answer:
      'Two separate issues.\n\nThe **running total** problem is the default **window frame**. When a window has `ORDER BY` and no explicit frame, it is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, and rows with equal ordering values are **peers**, so they share the same total. I make it explicit with `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, and I also aggregate to **one row per day** first.\n\n- `SUM(revenue) OVER (PARTITION BY date_trunc(\'month\', day) ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`\n\nThe **moving average** goes wrong because `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` means six previous **rows**, not days. If days with no sales are absent, the window spans more than a week. I create a calendar with `generate_series(min_day, max_day, interval \'1 day\')`, **LEFT JOIN** revenue and `COALESCE(revenue, 0)`. Then 7 rows equals 7 days.\n\nFor month-over-month, aggregate by month, then `revenue / NULLIF(LAG(revenue) OVER (ORDER BY month), 0) - 1`. **LAG** returns NULL for the first month, which is correct, and **NULLIF** avoids division by zero.',
    followUps: [
      'What is the difference between ROWS, RANGE and GROUPS frames?',
      'How would you compute a year-over-year comparison?',
      'How do you compute the median per month?',
    ],
    mistakes: [
      'Leaving the default RANGE frame and getting duplicate totals.',
      'Assuming 7 rows means 7 days when days are missing.',
      'Dividing by LAG without protecting against zero.',
    ],
  },

  // ───────── sq-design ─────────
  {
    id: 'iv-sq-schema-orders-design',
    chapter: 'sq-design',
    lesson: 'sq-relationships-modeling',
    title: 'Design the schema for a marketplace order system',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 15,
    prompt:
      'Design the PostgreSQL schema for orders in a marketplace: customers buy products from many sellers; orders contain several items; prices change over time; addresses change; refunds and partial shipments exist. Expect 5 million orders per year. Show the key tables, keys, constraints and the trade-offs you made.',
    clarify: [
      'Is one order split per seller, or does one order contain items from several sellers?',
      'Do we need to preserve the address and price as they were at purchase time?',
      'What reporting queries matter most?',
      'Which consistency and audit requirements apply to payments?',
    ],
    hints: [
      'Facts that must not change after purchase should be copied, not referenced.',
      'Many-to-many relationships need a junction table.',
      'Constraints in the database are your last line of defence.',
    ],
    approach: [
      'Core tables: customers, sellers, products (seller_id FK), orders, order_items, payments, shipments, refunds, addresses.',
      'order_items(order_id, product_id, quantity, unit_price) with a composite or surrogate key, and `unit_price` copied at purchase so later price changes do not rewrite history.',
      'Snapshot the shipping address into the order (or a versioned addresses table referenced by the order) so edits do not alter old orders.',
      'Constraints: foreign keys, `CHECK (quantity > 0)`, `CHECK (status IN (...))` or an enum, NOT NULL, and unique constraints such as `UNIQUE (order_id, product_id)`.',
      'Model partial shipments with a shipment_items table linking shipment to order_items with a quantity; refunds link to payments and order_items.',
      'Indexes on FK columns used in joins and on (customer_id, order_date); consider partitioning orders by month once volume grows.',
    ],
    tradeoffs: [
      'Normalised model — no duplicate data and strong integrity, but more joins for reads.',
      'Snapshotting price and address — historical accuracy, but controlled duplication.',
      'Money as integer cents vs NUMERIC — both exact; NUMERIC is clearer, integers are faster but unit mistakes are easier.',
    ],
    answer:
      'I would start from the entities and relationships. A customer places **many orders**; an order has **many items**; a product belongs to one seller. That is classic one-to-many, with `order_items` as the junction between orders and products.\n\nThe central design decision is what must be **frozen at purchase**. If I only store `product_id` and join to the current price, a price change silently rewrites history. So `order_items` stores **`unit_price` and quantity**, and the order stores a **snapshot of the shipping address** or references an immutable address version.\n\nConstraints enforce the rules in the database, not only in the app: **foreign keys**, **NOT NULL**, `CHECK (quantity > 0)`, `CHECK (unit_price >= 0)`, a status constraint, and `UNIQUE (order_id, product_id)`.\n\nPartial shipments: a `shipments` table plus `shipment_items(shipment_id, order_item_id, quantity)`, with a check that shipped quantity does not exceed ordered. **Refunds** reference the payment and the item.\n\nFor 5 million orders a year, I index foreign keys and `(customer_id, order_date DESC)`, and plan **partitioning orders by month** later. I would use `NUMERIC(12,2)` and `TIMESTAMPTZ` throughout.\n\nThe cost is more joins; I accept it for integrity and add materialised views for heavy reporting.',
    followUps: [
      'How would you model multiple currencies?',
      'Would you use a surrogate key or a composite key for order_items?',
      'How would you handle soft deletes and audit history?',
    ],
    mistakes: [
      'Not storing the price at purchase time.',
      'Storing a comma-separated list of products in the order row.',
      'Relying on the application alone for integrity with no constraints.',
    ],
  },
  {
    id: 'iv-sq-normalise-denormalise',
    chapter: 'sq-design',
    lesson: 'sq-normalization',
    title: 'Normalise or denormalise the dashboard table?',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'A legacy table `sales_flat` holds order_id, customer_name, customer_city, product_name, category, quantity, price, one row per line. Customer city updates have caused three inconsistent versions of the same customer. The BI team, however, says joins make their dashboards slow. How do you balance this?',
    clarify: [
      'Which operations write to this table, and how often?',
      'What are the slowest dashboard queries and their data volume?',
      'Does the business need historical city values at the time of the sale?',
      'Can the BI workload read from a separate store or view?',
    ],
    hints: [
      'Name the anomalies the flat table creates.',
      'OLTP and analytics have different needs.',
      'Duplication is fine when it is controlled and derived.',
    ],
    approach: [
      'Identify anomalies: update anomaly (city changed in some rows only), insert anomaly (cannot add a customer without an order), delete anomaly.',
      'Normalise the source of truth to 3NF: customers, products, orders, order_items, with foreign keys.',
      'Decide per attribute: current city belongs to customers; a historical shipping city belongs to the order.',
      'For dashboards, build derived structures: a materialised view or summary table (a star schema) refreshed on a schedule.',
      'Measure first: with proper indexes, joins of a few tables are usually fast; denormalise only where EXPLAIN shows a real problem.',
      'Keep the derived data reproducible from the normalised source.',
    ],
    tradeoffs: [
      'Normalised OLTP schema — integrity and small writes, but more joins on reads.',
      'Denormalised reporting table — fast scans, but must be rebuilt and can be stale.',
      'Materialised view — simple derived layer, but refresh cost and latency.',
    ],
    answer:
      'The flat table shows textbook **anomalies**. Customer city is repeated on every line, so an update that touches some rows leaves **three versions** of the same customer: an **update anomaly**. You also cannot store a customer until they place an order (insert anomaly) and deleting the last order deletes the customer (delete anomaly).\n\nSo for the **source of truth** I normalise to **third normal form**: `customers`, `products`, `orders`, `order_items`, linked by foreign keys. Each fact lives in one place. I decide whether each attribute is a current value (the customer’s city) or a **historical fact** (the city an order shipped to), and the latter is stored on the order.\n\nFor the BI complaint, I first **measure**. With indexes on foreign keys, joining four tables is usually fast. If dashboards still struggle, I build a **derived reporting layer**: a **materialised view** or a star-schema summary refreshed nightly or incrementally. Denormalisation is then **controlled and rebuildable**, not a second source of truth.\n\nThe rule: normalise for writes, denormalise deliberately for reads, and always keep the derived data reproducible.',
    followUps: [
      'What are 1NF, 2NF and 3NF in one line each?',
      'How would you migrate sales_flat with no downtime?',
      'When would you accept duplicated data in an OLTP table?',
    ],
    mistakes: [
      'Denormalising the source of truth for read speed without measuring.',
      'Ignoring that some values must be historical snapshots.',
      'Normalising to the extreme with a table per attribute.',
    ],
  },

  // ───────── sq-index ─────────
  {
    id: 'iv-sq-slow-query-explain',
    chapter: 'sq-index',
    lesson: 'sq-explain-plans',
    title: 'Diagnose a 6-second query with EXPLAIN',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      '`SELECT * FROM orders WHERE customer_id = 4821 AND status = \'placed\' ORDER BY order_date DESC LIMIT 20` takes 6 seconds on a 40-million-row orders table. EXPLAIN ANALYZE shows `Seq Scan on orders`, `Rows Removed by Filter: 39,998,000` and a `Sort`. An index on customer_id exists. Why is it not used, and what do you do?',
    clarify: [
      'Are table statistics fresh (when was ANALYZE last run)?',
      'How selective is customer_id and status?',
      'Is the existing customer_id index valid and the right type?',
      'What do reads and writes per second look like, so we can judge index cost?',
    ],
    hints: [
      'Compare estimated and actual rows in the plan.',
      'A multi-column index can serve filter and sort together.',
      'Check data types and casts that might stop index use.',
    ],
    approach: [
      'Run `EXPLAIN (ANALYZE, BUFFERS)` and compare estimated vs actual rows; a big mismatch points to stale statistics, so run `ANALYZE orders`.',
      'Check the predicate types: `customer_id = \'4821\'` with a mismatched type or a function on the column can prevent index use.',
      'Confirm the index is valid: `\\d orders` and `pg_stat_user_indexes`; a failed concurrent build leaves an invalid index.',
      'Design a composite index matching the query: `CREATE INDEX CONCURRENTLY ON orders (customer_id, status, order_date DESC)` so the filter and sort come from the index and LIMIT 20 stops early.',
      'Consider a partial index `WHERE status = \'placed\'` if placed orders are a small fraction.',
      'Re-run EXPLAIN to confirm an Index Scan with no Sort, then measure write overhead and drop redundant indexes.',
    ],
    tradeoffs: [
      'Composite index — serves filter and ORDER BY and enables early stop, but adds write cost and storage.',
      'Partial index — small and fast for a hot subset, but only helps queries with the same predicate.',
      'Rewriting the query only — no write overhead, but cannot fix a missing access path.',
    ],
    answer:
      'I read the plan before guessing. `Seq Scan` with **39,998,000 rows removed by filter** means the engine scanned the whole table to return a couple of thousand rows. Then it **sorted** them for `ORDER BY`.\n\nFirst check **statistics**: compare estimated and actual rows. If they differ wildly, `ANALYZE orders` refreshes statistics and might change the plan on its own. I also check for casts or functions on `customer_id` in the predicate that would make the existing index unusable, and that the index is **valid**.\n\nIf the plan is right but the index is wrong for the query, I design a **composite index in the order equality columns first, then the sort column**:\n\n- `CREATE INDEX CONCURRENTLY idx_orders_cust_status_date ON orders (customer_id, status, order_date DESC)`\n\nNow PostgreSQL seeks to customer 4821 and status ‘placed’, reads rows already in date order, and **stops after 20**, with no sort. If placed orders are rare, a **partial index** `WHERE status = \'placed\'` is smaller still.\n\nI verify with `EXPLAIN (ANALYZE, BUFFERS)` that the new plan is an index scan with far fewer buffers, and check **write overhead** and drop indexes made redundant, such as a plain `customer_id` one.',
    followUps: [
      'Why does column order in a composite index matter?',
      'What is an index-only scan and what does it need (visibility map)?',
      'When would the planner still prefer a sequential scan?',
    ],
    mistakes: [
      'Adding indexes blindly without reading the plan.',
      'Putting the range or sort column before equality columns in the index.',
      'Building a large index without CONCURRENTLY on a busy table.',
    ],
  },
  {
    id: 'iv-sq-index-choice-write-heavy',
    chapter: 'sq-index',
    lesson: 'sq-composite-covering-indexes',
    title: 'Too many indexes on a write-heavy table',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'The `events` table receives 15,000 inserts per second and has 11 indexes. Inserts are slowing, autovacuum is struggling and disk usage is 3x the data size. Developers keep asking for “just one more index” for new dashboards. How do you decide which indexes to keep, and how do you serve the new queries?',
    clarify: [
      'Which queries run against this table and how often?',
      'Do we have pg_stat_user_indexes history showing index usage?',
      'Can analytics read from a replica or a separate store?',
      'What is the retention policy for events?',
    ],
    hints: [
      'Every index must be updated on every insert.',
      'Usage statistics tell you which indexes are never read.',
      'Not every query needs to run on the primary table.',
    ],
    approach: [
      'Collect evidence: `pg_stat_user_indexes` (`idx_scan`, size) over a representative period to find unused or duplicate indexes.',
      'Drop unused and redundant ones (a prefix of another composite index) carefully, with the DDL saved so they can be recreated.',
      'Replace several single-column indexes with a few well-designed composite or partial indexes matching the real queries.',
      'For time-series data, use a BRIN index on the timestamp (tiny, cheap to maintain) and partition by time so old partitions can be dropped.',
      'Move analytical queries to a read replica or a pre-aggregated summary table instead of indexing the hot table for them.',
      'Set a rule: new indexes need a query, an EXPLAIN, and an owner; review index health quarterly and tune fillfactor and autovacuum.',
    ],
    tradeoffs: [
      'Fewer indexes — faster writes and less bloat, but some reads get slower.',
      'BRIN on time — tiny and write-friendly, but only effective when data is physically correlated with the column.',
      'Replica for analytics — isolates load, but has replication lag and extra cost.',
    ],
    answer:
      'Indexes are a **trade: faster reads, paid for on every write**. At 15,000 inserts per second, 11 indexes means 12 writes per row, plus extra WAL, bloat and vacuum work, which explains the symptoms.\n\nI would decide with evidence. `pg_stat_user_indexes` shows `idx_scan` per index; one with zero scans over a full business cycle is a candidate to drop, as is any index that is a **prefix of another**, such as `(user_id)` beside `(user_id, created_at)`. I save the `CREATE INDEX` statement so it can be restored.\n\nThen I consolidate: a few **composite or partial indexes** that match the actual queries, for example `(tenant_id, created_at DESC)` and a partial `WHERE type = \'error\'`.\n\nFor the time column on an append-only table, a **BRIN index** is tiny and almost free to maintain, and **partitioning by time** makes retention a cheap `DROP PARTITION`.\n\nFor the new dashboards, I would not index the hot table at all. I would send them to a **read replica** or a **pre-aggregated rollup table**. And I would add a rule: a new index needs a concrete query, an `EXPLAIN` showing the benefit, and a measured write cost.',
    followUps: [
      'What is index bloat and how do you fix it?',
      'When is a BRIN index a bad idea?',
      'How would you find duplicate indexes with SQL?',
    ],
    mistakes: [
      'Adding an index for every slow query without measuring write cost.',
      'Dropping an index that is used only by a monthly job.',
      'Keeping redundant prefix indexes.',
    ],
  },

  // ───────── sq-txn ─────────
  {
    id: 'iv-sq-double-spend',
    chapter: 'sq-txn',
    lesson: 'sq-isolation-levels',
    title: 'Double-spend on a wallet balance',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'A wallet service does: `SELECT balance FROM wallets WHERE id = 1`, checks `balance >= 80` in application code, then `UPDATE wallets SET balance = balance - 80 WHERE id = 1`. Two simultaneous 80-unit payments against a balance of 100 both succeed and the balance ends at 20 after 160 was spent... actually it shows -60 in some cases. Explain the race and give at least three fixes.',
    clarify: [
      'Which isolation level does the application use?',
      'Does the schema have a CHECK constraint on balance?',
      'Can a payment span several tables, for example a ledger entry?',
      'Is there more than one application instance, or other writers?',
    ],
    hints: [
      'Two transactions can read the same old value.',
      'The check and the write must be atomic.',
      'Think about locking, atomic conditional updates, and constraints.',
    ],
    approach: [
      'Explain the race: both transactions read 100 at READ COMMITTED, both pass the check, both subtract, and a lost update or overdraft occurs.',
      'Fix 1, atomic conditional update: `UPDATE wallets SET balance = balance - 80 WHERE id = 1 AND balance >= 80`, then check affected rows = 1.',
      'Fix 2, pessimistic lock: `SELECT balance FROM wallets WHERE id = 1 FOR UPDATE` inside the transaction, so the second waits and then sees the new balance.',
      'Fix 3, constraint: `CHECK (balance >= 0)` so the database refuses any overdraft as the last defence.',
      'Fix 4, optimistic locking with a version column, or SERIALIZABLE isolation with a retry on serialization failure (SQLSTATE 40001).',
      'Make the payment idempotent (a unique payment id) and record a ledger row in the same transaction.',
    ],
    tradeoffs: [
      'Atomic conditional UPDATE — simplest, no extra round trip and no explicit lock, but only covers single-row rules.',
      'SELECT … FOR UPDATE — handles multi-step logic, but holds locks and risks deadlocks.',
      'SERIALIZABLE with retries — strongest guarantee with simple code, but needs retry handling and costs throughput.',
    ],
    answer:
      'This is a **check-then-act race**, a lost update. At the default **READ COMMITTED** level both transactions read balance 100, both pass `balance >= 80`, and both subtract, because the check happens in application code and is **not atomic** with the write.\n\nFixes, from simplest:\n\n- **Atomic conditional update**: `UPDATE wallets SET balance = balance - 80 WHERE id = 1 AND balance >= 80`, then check that **one row** was affected. The second transaction waits for the row lock, re-evaluates the condition against the new balance of 20, and updates zero rows, so it is declined.\n- **Pessimistic lock**: `BEGIN; SELECT balance FROM wallets WHERE id = 1 FOR UPDATE; ... UPDATE ...; COMMIT`. The second transaction blocks until the first commits and then reads 20.\n- **Constraint**: `ALTER TABLE wallets ADD CONSTRAINT bal_nonneg CHECK (balance >= 0)` so an overdraft is impossible even if code is wrong.\n- **SERIALIZABLE** with a retry loop on error `40001`, or **optimistic locking** with a `version` column.\n\nI would also make payments **idempotent** with a unique payment id, and write the **ledger entry in the same transaction**, so a retry cannot spend twice.',
    followUps: [
      'Why does READ COMMITTED allow lost updates but REPEATABLE READ in PostgreSQL does not?',
      'How would you design for idempotent retries from the client?',
      'What is write skew and does it apply here?',
    ],
    mistakes: [
      'Doing the balance check in application code without a lock or atomic update.',
      'Relying on a unique index or application mutex that does not span instances.',
      'Using SERIALIZABLE without retry logic.',
    ],
  },
  {
    id: 'iv-sq-deadlock-diagnosis',
    chapter: 'sq-txn',
    lesson: 'sq-locks-mvcc-deadlocks',
    title: 'Intermittent deadlocks in a transfer job',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'A money-transfer endpoint updates two accounts: debit the source, then credit the destination. Under load PostgreSQL logs `ERROR: deadlock detected` about 20 times per hour and the API returns 500. Another long report query holds a transaction open for 30 minutes and table bloat is growing. Diagnose and fix both.',
    clarify: [
      'In which order does the code lock the two rows?',
      'Do transfers touch other tables in different orders?',
      'Is the report running on the primary in a long transaction?',
      'What are the lock timeout and idle-in-transaction settings?',
    ],
    hints: [
      'A deadlock needs two transactions waiting on each other in opposite order.',
      'A consistent lock order breaks the cycle.',
      'Long transactions hold back vacuum under MVCC.',
    ],
    approach: [
      'Read the deadlock detail in the server log: it lists both queries and which row locks conflict.',
      'Explain: transfer A to B locks A then B, while transfer B to A locks B then A, so each waits for the other.',
      'Fix with a deterministic lock order: lock both rows at once ordered by id: `SELECT ... FROM accounts WHERE id IN ($1,$2) ORDER BY id FOR UPDATE`, then update.',
      'Keep transactions short, with no network calls or user waits inside them, and retry on deadlock error 40P01 with a small backoff.',
      'For the report: run it on a replica or with a snapshot-friendly approach, and set `idle_in_transaction_session_timeout` and `statement_timeout`.',
      'Explain MVCC: a long-running transaction’s snapshot prevents VACUUM from removing dead rows, causing bloat; monitor `pg_stat_activity` for old `xact_start`.',
    ],
    tradeoffs: [
      'Ordered locking — eliminates this deadlock class, but requires discipline in all code paths.',
      'Retry on deadlock — a robust safety net, but hides a design problem if frequent.',
      'Replica for reports — isolates load and vacuum impact, but results lag slightly.',
    ],
    answer:
      'A deadlock is a **cycle of waits**. Here, transfer A to B locks account A and then wants B, while a concurrent B to A holds B and wants A. PostgreSQL detects the cycle, aborts one transaction, and that surfaces as `deadlock detected`, SQLSTATE **40P01**. The server log prints both statements, which confirms the pattern.\n\nThe cure is a **consistent global lock order**. I lock both rows up front, sorted by primary key:\n\n- `SELECT id, balance FROM accounts WHERE id IN ($1, $2) ORDER BY id FOR UPDATE`\n\nThen I update both. Whatever the direction of the transfer, locks are always acquired lowest id first, so a cycle is impossible. I keep the transaction **short**, with no external API calls inside, and add a **retry with backoff** on 40P01 as a safety net.\n\nThe 30-minute report is a separate problem. Under **MVCC**, an old snapshot stops **VACUUM** from removing dead row versions, so tables **bloat** and everything slows. I would move the report to a **read replica**, or break it into batches, and set `statement_timeout` and `idle_in_transaction_session_timeout`.\n\nI monitor with `pg_stat_activity` (oldest `xact_start`) and `pg_locks`, and alert when transactions run longer than a threshold.',
    followUps: [
      'How does PostgreSQL detect deadlocks and what is deadlock_timeout?',
      'What is the difference between FOR UPDATE and FOR NO KEY UPDATE?',
      'How would you handle the deadlock retry safely for non-idempotent operations?',
    ],
    mistakes: [
      'Locking rows in input order rather than a canonical order.',
      'Calling external services while holding row locks.',
      'Ignoring long-running transactions as a cause of bloat.',
    ],
  },

  // ───────── sq-interview ─────────
  {
    id: 'iv-sq-second-highest-salary',
    chapter: 'sq-interview',
    lesson: 'sq-ranking-problems',
    title: 'Nth highest salary per department, ties included',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'Return the second-highest distinct salary in each department, with the employees who earn it. Departments with fewer than two distinct salaries should return nothing for that rank (not a NULL row). Compare at least two approaches and discuss performance.',
    clarify: [
      'Does “second highest” mean distinct salary values (DENSE_RANK) or position (ROW_NUMBER)?',
      'Should ties at the second level all be returned?',
      'Do employees without a department count?',
      'How large is the table?',
    ],
    hints: [
      'DENSE_RANK counts distinct values.',
      'A window function result is filtered in an outer query.',
      'A correlated subquery can solve it but may be slower.',
    ],
    approach: [
      'Window approach: `WITH r AS (SELECT dept_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rk FROM employees) SELECT * FROM r WHERE rk = 2`.',
      'Explain why DENSE_RANK: with salaries 100, 100, 90, ROW_NUMBER would return a 100, and RANK would skip rank 2 and jump to 3.',
      'Departments with a single distinct salary have no rk = 2 row, so they naturally return nothing.',
      'Alternative: `WHERE salary = (SELECT max(salary) FROM employees e2 WHERE e2.dept_id = e.dept_id AND e2.salary < (SELECT max(salary) FROM employees e3 WHERE e3.dept_id = e.dept_id))`.',
      'Compare: the window version scans once and sorts per partition; the correlated version evaluates subqueries per row unless the planner hoists them.',
      'Mention an index on (dept_id, salary DESC) as a way to avoid sorting for large tables.',
    ],
    tradeoffs: [
      'DENSE_RANK window — one pass, handles any N and ties, but needs PostgreSQL window support (any modern version).',
      'Correlated subqueries — portable to old databases, but nested and slower on big tables.',
      '`LIMIT 1 OFFSET 1` per group via LATERAL — fast with an index, but returns one row so it misses ties.',
    ],
    answer:
      'I would use a **window function**, and the key decision is **DENSE_RANK** because the question is about the second **distinct** salary.\n\n- `WITH ranked AS (SELECT dept_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rk FROM employees WHERE dept_id IS NOT NULL) SELECT dept_id, name, salary FROM ranked WHERE rk = 2 ORDER BY dept_id, name`\n\nWith salaries 100, 100, 90: **ROW_NUMBER** would give a second row with salary 100, **RANK** would give 1, 1, 3 and never produce rank 2, while **DENSE_RANK** gives 1, 1, 2, so 90 is correctly second. All employees tied at 90 are returned.\n\nA department with only one distinct salary produces no `rk = 2` row, so it simply does not appear, with no NULL handling required.\n\nThe classic alternative is nested aggregates: `salary = (SELECT max(salary) FROM employees e2 WHERE e2.dept_id = e.dept_id AND e2.salary < (SELECT max(salary) FROM employees e3 WHERE e3.dept_id = e.dept_id))`. It works anywhere, but it is harder to read and generalises poorly to Nth.\n\nFor performance on a large table I would add an index on `(dept_id, salary DESC)` and check the plan with EXPLAIN.',
    followUps: [
      'How do you generalise this to the Nth highest?',
      'What would a LATERAL join version look like?',
      'How would you do this in a database without window functions?',
    ],
    mistakes: [
      'Using ROW_NUMBER and returning a duplicate of the top salary.',
      'Using LIMIT 1 OFFSET 1 globally, not per department.',
      'Returning NULL rows for departments that have no second salary.',
    ],
  },
  {
    id: 'iv-sq-consecutive-logins',
    chapter: 'sq-interview',
    lesson: 'sq-gaps-and-islands',
    title: 'Longest login streak per user',
    kind: 'coding',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'Using logins(user_id, login_date) with a primary key on (user_id, login_date), find each user’s longest streak of consecutive days and the dates of that streak. A follow-up: find users who logged in on at least 3 consecutive days in the last 30 days. The table has 300 million rows, so think about cost.',
    clarify: [
      'Can a user log in several times a day? (Here the primary key prevents duplicates by date.)',
      'Does the streak need to be anchored to today (current streak) or any time (longest)?',
      'Is the date a DATE or a timestamp that needs truncating?',
      'How often does the query run and how fresh must it be?',
    ],
    hints: [
      'Subtracting a row number from the date gives a constant for each run of consecutive days.',
      'That constant is the island identifier.',
      'Aggregate by user and island to get length and bounds.',
    ],
    approach: [
      'Number each user’s dates: `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date)`.',
      'Compute the island key: `login_date - rn::int` (a date minus an integer gives a date); consecutive days share the same key.',
      'Group by `user_id, key` and compute `MIN(login_date)`, `MAX(login_date)` and `COUNT(*)` as the streak length.',
      'Pick each user’s longest with `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY len DESC, start_date)` filtered to 1.',
      'For “3 consecutive days in the last 30 days”, filter the date range first, build islands, and use `HAVING COUNT(*) >= 3`.',
      'At 300 million rows: restrict by date early, use the PK index (user_id, login_date) for ordered scans, and precompute daily streak summaries incrementally.',
    ],
    tradeoffs: [
      'Row-number minus date — one sort pass and clear logic, but needs distinct dates per user.',
      'LAG-based gap flagging with a running sum — handles more general gap rules, but two window passes.',
      'Incrementally maintained streak table — fast reads, but extra write logic and storage.',
    ],
    answer:
      'This is a **gaps and islands** problem. The trick: within one user’s sorted distinct dates, **date minus row number is constant across a run of consecutive days**.\n\n- `WITH numbered AS (SELECT user_id, login_date, login_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date))::int AS grp FROM logins), islands AS (SELECT user_id, grp, MIN(login_date) AS start_date, MAX(login_date) AS end_date, COUNT(*) AS streak FROM numbered GROUP BY user_id, grp), best AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY streak DESC, start_date) AS rn FROM islands) SELECT user_id, start_date, end_date, streak FROM best WHERE rn = 1`\n\nIf days 1, 2, 3 have row numbers 1, 2, 3 the difference is the same; a missing day makes it jump, which starts a new island. This depends on **distinct dates per user**, which the primary key guarantees.\n\nFor the follow-up, restrict `login_date >= CURRENT_DATE - 30` **before** building islands and add `HAVING COUNT(*) >= 3`.\n\nAt 300 million rows I would filter on date early so the primary-key index narrows the scan, and for regular reporting I would **maintain a streak table incrementally**: when a user logs in, extend yesterday’s island or start a new one.',
    followUps: [
      'How would you compute the current streak ending today?',
      'How does the LAG-based approach differ?',
      'How would you handle multiple timestamps per day or time zones?',
    ],
    mistakes: [
      'Not deduplicating dates, which breaks the row-number trick.',
      'Doing the full-table scan instead of restricting the date range first.',
      'Self-joining the table repeatedly instead of using window functions.',
    ],
  },
];

export default scenarios;
