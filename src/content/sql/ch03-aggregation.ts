import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: Aggregate functions ───────────────────────── */
const aggregateFunctions: Lesson = {
  id: 'sq-aggregate-functions',
  title: 'Counting, Summing & Averaging',
  minutes: 10,
  level: 'Beginner',
  summary: 'Aggregate functions squash many rows into one answer: how many, how much, the average, the smallest and the biggest.',
  bigIdea: 'An aggregate function is like a cashier at the end of a shopping trip: many items go in, and one total comes out.',
  learn: [
    'How COUNT(*), COUNT(column) and COUNT(DISTINCT column) differ',
    'How SUM, AVG, MIN and MAX turn many rows into one number',
    'Why empty values (NULL) are skipped by aggregates',
    'What an aggregate returns when there are no rows at all',
    'How to tidy answers with ROUND and avoid integer division',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'How many?',
      tag: 'problem',
      title: 'Many rows, one question',
      body:
        'Your boss asks: "How many people work here?" You could scroll through the employees table and count by hand. But a real company has thousands of rows. SQL can count for you. `COUNT(*)` looks at every row and gives back **one number**. Here the answer is 15.',
      analogy: 'It’s like a cashier scanning your shopping. You don’t add up the prices yourself; the till does it and prints one total.',
      deeper:
        'An **aggregate function** takes a whole set of rows and returns a single value. Without `GROUP BY`, the entire table (after `WHERE`) is treated as one group, so the result is exactly one row.\n\n```sql\nSELECT COUNT(*) FROM employees;\n-- 15\n```\n\n`COUNT(*)` counts rows, whatever is in them. It never looks at column values, so NULLs don’t matter to it.',
      scene: { sql: 'SELECT COUNT(*) FROM employees;' },
    },
    {
      label: 'COUNT kinds',
      tag: 'concept',
      title: 'Three ways to count',
      body:
        '`COUNT(*)` counts every row: 15. `COUNT(email)` counts only rows where the email is filled in: 13, because two people have an empty email, which SQL calls **NULL**. `COUNT(DISTINCT dept_id)` counts how many **different** department numbers appear: 4.',
      analogy: 'Imagine counting kids in a class (everyone), kids who brought lunch (only some), and the different kinds of lunch boxes (each kind once).',
      deeper:
        '- `COUNT(*)`: number of rows.\n- `COUNT(expr)`: number of rows where `expr IS NOT NULL`.\n- `COUNT(DISTINCT expr)`: number of distinct non-NULL values.\n\n```sql\nSELECT COUNT(*)                AS all_rows,   -- 15\n       COUNT(email)            AS with_email, -- 13\n       COUNT(DISTINCT dept_id) AS depts       -- 4\nFROM employees;\n```\n\nTwo employees (Asha the CEO and Zoya the contractor) have a NULL `dept_id`, and NULL is not counted as a fifth distinct value. `COUNT(1)` is the same as `COUNT(*)`; there is no speed difference in modern engines.',
      callout: { kind: 'key', text: '`COUNT(*)` counts rows. `COUNT(col)` counts filled-in values. Interviewers love asking for the difference.' },
      scene: {
        sql: 'SELECT COUNT(*)                AS all_rows,\n       COUNT(email)            AS with_email,\n       COUNT(DISTINCT dept_id) AS depts\nFROM employees;',
      },
    },
    {
      label: 'SUM & AVG',
      tag: 'concept',
      title: 'Adding up and averaging',
      body:
        '`SUM(salary)` adds every salary together: the whole payroll is 1,695,000. `AVG(salary)` is the **average**: the total divided by how many there are. Here it is 113,000. Both only work on numbers, because you can’t add up names.',
      analogy: 'SUM is the till’s grand total. AVG is splitting the bill evenly: the total divided by the number of friends at the table.',
      deeper:
        '```sql\nSELECT SUM(salary) AS payroll,  -- 1695000.00\n       AVG(salary) AS avg_pay   -- 113000.000000000000\nFROM employees;\n```\n\nIn PostgreSQL, `AVG` of a `NUMERIC` or `INT` column returns `NUMERIC`, which is why you see many decimal places. `SUM` of `INT` returns `BIGINT`, so it won’t overflow easily. You can aggregate expressions too, such as `SUM(quantity * unit_price)`.',
      scene: { sql: 'SELECT SUM(salary) AS payroll,\n       AVG(salary) AS avg_pay\nFROM employees;' },
    },
    {
      label: 'MIN & MAX',
      tag: 'concept',
      title: 'Smallest and biggest',
      body:
        '`MIN` finds the smallest value and `MAX` the biggest. They work on numbers, dates and even text. With dates, `MIN(hire_date)` is the earliest hire (2015) and `MAX` is the newest (2025). With text, MIN gives the name that comes first in alphabetical order.',
      analogy: 'It’s like lining up everyone by height and only looking at the two ends of the line.',
      deeper:
        '`MIN`/`MAX` work on any type with an ordering: numbers, dates, timestamps and text (using the column’s collation).\n\n```sql\nSELECT MIN(salary) AS low,         -- 60000.00\n       MAX(salary) AS high,        -- 250000.00\n       MIN(hire_date) AS first_hire, -- 2015-01-10\n       MAX(hire_date) AS last_hire,  -- 2025-01-06\n       MIN(name) AS first_name     -- Arjun Reddy\nFROM employees;\n```\n\nA common interview follow-up is “who earns the max?”. `MAX` returns the value, not the row; to get the person you need a subquery, `ORDER BY … LIMIT 1`, or a window function (chapters 5 and 6).',
      scene: {
        sql: 'SELECT MIN(salary) AS low,\n       MAX(salary) AS high,\n       MIN(hire_date) AS first_hire,\n       MAX(hire_date) AS last_hire,\n       MIN(name) AS first_name\nFROM employees;',
      },
    },
    {
      label: 'NULLs',
      tag: 'concept',
      title: 'Aggregates skip empty values',
      body:
        'Every aggregate except `COUNT(*)` simply **skips** NULLs. The CEO has no manager, so `COUNT(manager_id)` is 14, not 15. Two people have no department, so `COUNT(dept_id)` is 13. Skipping is usually what you want, but it can quietly change an average.',
      analogy: 'It’s like a teacher averaging test scores. A student who was absent isn’t counted as a zero; they are just left out.',
      deeper:
        '```sql\nSELECT COUNT(*)          AS n,           -- 15\n       COUNT(manager_id) AS has_manager, -- 14\n       COUNT(dept_id)    AS has_dept     -- 13\nFROM employees;\n```\n\n`SUM`, `AVG`, `MIN`, `MAX` and `COUNT(col)` all ignore NULL inputs. So `AVG(bonus)` averages only the people **with** a bonus. If a missing value should count as zero, say so: `AVG(COALESCE(bonus, 0))`. The two answers differ, and interviewers check that you know which one the question wants.',
      callout: { kind: 'warn', text: 'AVG ignores NULLs. If “no value” should mean 0, wrap the column in `COALESCE(col, 0)` first.' },
      scene: {
        sql: 'SELECT COUNT(*)          AS n,\n       COUNT(manager_id) AS has_manager,\n       COUNT(dept_id)    AS has_dept\nFROM employees;',
      },
    },
    {
      label: 'No rows',
      tag: 'example',
      title: 'What if nothing matches?',
      body:
        'The Research department (number 5) has no employees yet. If we count them, we get 0. But `SUM` and `AVG` give back **NULL**, not 0, because there was nothing to add up. That surprises many people, so watch for it in reports.',
      analogy: 'If you ask the cashier for the total of an empty basket, a strict cashier says “there’s no total”, not “zero”.',
      deeper:
        '```sql\nSELECT COUNT(*)    AS n,     -- 0\n       SUM(salary) AS total, -- NULL\n       AVG(salary) AS avg    -- NULL\nFROM employees\nWHERE dept_id = 5;\n```\n\nAn aggregate with no `GROUP BY` **always returns exactly one row**, even over zero input rows. `COUNT` returns 0, every other aggregate returns NULL. Use `COALESCE(SUM(salary), 0)` when a report needs a zero.',
      scene: {
        sql: 'SELECT COUNT(*)    AS n,\n       SUM(salary) AS total,\n       AVG(salary) AS avg\nFROM employees\nWHERE dept_id = 5;',
      },
    },
    {
      label: 'ROUND',
      tag: 'technique',
      title: 'Tidy numbers with ROUND',
      body:
        'Long decimals like 113000.000000000000 are hard to read. `ROUND(value, 2)` keeps two digits after the decimal point. `ROUND(value)` keeps none. Here we also add `WHERE dept_id = 1`, so we only average the 5 engineers: 121,000.00.',
      analogy: 'It’s like a price tag: shops show ₹121,000.00, not ₹121,000.000000000000.',
      deeper:
        '`WHERE` filters rows **before** they reach the aggregate, so this answers “average pay in Engineering”.\n\n```sql\nSELECT COUNT(*) AS engineers,          -- 5\n       ROUND(AVG(salary), 2) AS avg_pay, -- 121000.00\n       MAX(salary) AS top                -- 180000.00\nFROM employees\nWHERE dept_id = 1;\n```\n\nIn PostgreSQL, `ROUND(x, n)` needs `x` to be `NUMERIC`; for a `double precision` value, cast first: `ROUND(x::numeric, 2)`. Rounding should happen at the end, after the aggregate, not on each row.',
      scene: {
        sql: 'SELECT COUNT(*) AS engineers,\n       ROUND(AVG(salary), 2) AS avg_pay,\n       MAX(salary) AS top\nFROM employees\nWHERE dept_id = 1;',
      },
    },
    {
      label: 'Expressions',
      tag: 'example',
      title: 'Aggregating a calculation',
      body:
        'Each order line has a quantity and a price per item. To get total sales, multiply them on every row, then add it all up: `SUM(quantity * unit_price)`. That gives 314,640. `COUNT(DISTINCT order_id)` tells us those lines came from 12 different orders.',
      analogy: 'On a receipt, each line is “3 notebooks × ₹120”. The cashier works out every line first, then adds the lines together.',
      deeper:
        'The expression inside the aggregate is computed per row, then aggregated.\n\n```sql\nSELECT SUM(quantity * unit_price) AS revenue, -- 314640.00\n       COUNT(DISTINCT order_id)    AS orders   -- 12\nFROM order_items;\n```\n\nThis total includes cancelled order 104; you’ll filter it out with a join in chapter 4. Note `SUM(a * b)` is not the same as `SUM(a) * SUM(b)`.',
      scene: {
        sql: 'SELECT SUM(quantity * unit_price) AS revenue,\n       COUNT(DISTINCT order_id)    AS orders\nFROM order_items;',
      },
    },
    {
      label: 'Percentages',
      tag: 'tradeoff',
      title: 'The integer division trap',
      body:
        'What share of staff have an email? `COUNT(email) / COUNT(*)` gives **0**! Both counts are whole numbers, and whole-number division throws away the leftover. Writing `100.0 *` first turns it into a decimal sum, so we get 86.7 percent.',
      analogy: 'It’s like sharing 13 sweets among 15 kids and only handing out whole sweets: everyone gets zero, even though there were plenty to go round in pieces.',
      deeper:
        '```sql\nSELECT ROUND(100.0 * COUNT(email) / COUNT(*), 1) AS pct, -- 86.7\n       COUNT(email) / COUNT(*) AS int_div                 -- 0\nFROM employees;\n```\n\n`COUNT` returns `bigint`, and `bigint / bigint` truncates in PostgreSQL and SQL Server. MySQL’s `/` always returns a decimal (it uses `DIV` for integer division), so the same query “works” there, a classic portability bug. Fixes: multiply by `100.0`, or cast: `COUNT(email)::numeric / COUNT(*)`.',
      callout: { kind: 'tip', text: 'Ratio questions (“what percent of orders were cancelled?”) are interview favourites. Always force decimal maths with `100.0 *` or a cast.' },
      scene: {
        sql: 'SELECT ROUND(100.0 * COUNT(email) / COUNT(*), 1) AS pct,\n       COUNT(email) / COUNT(*) AS int_div\nFROM employees;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Many rows in, one answer out',
      body:
        'Aggregates turn a pile of rows into one answer. `COUNT` counts, `SUM` adds, `AVG` averages, and `MIN`/`MAX` find the ends. They all skip NULLs except `COUNT(*)`. With no matching rows, COUNT says 0 and the rest say NULL. Next, we’ll get one answer **per group**.',
      deeper:
        '- `COUNT(*)` rows; `COUNT(col)` non-NULL values; `COUNT(DISTINCT col)` distinct non-NULL values.\n- `SUM`/`AVG`/`MIN`/`MAX` ignore NULLs; over zero rows they return NULL, `COUNT` returns 0.\n- No `GROUP BY` means exactly one result row.\n- Force decimal division for ratios; `ROUND(numeric, n)` at the end.\n\n```sql\nSELECT COUNT(*), COUNT(email), ROUND(AVG(salary), 2), MIN(hire_date), MAX(salary)\nFROM employees;\n```',
      scene: {
        sql: 'SELECT COUNT(*) AS staff,\n       COUNT(email) AS with_email,\n       ROUND(AVG(salary), 2) AS avg_pay,\n       MIN(hire_date) AS first_hire,\n       MAX(salary) AS top_pay\nFROM employees;',
      },
    },
  ],
  devNotes: [
    'Use `COUNT(*)` to count rows and `COUNT(col)` only when you deliberately want to skip NULLs; mixing them up is a common silent bug in dashboards.',
    'Wrap report totals in `COALESCE(SUM(x), 0)` so an empty filter shows 0 instead of a blank cell.',
    'Force decimal maths in ratios (`100.0 * a / b` or `a::numeric / b`); integer division returns 0 in PostgreSQL and SQL Server but not in MySQL.',
    'Store money as `NUMERIC`/`DECIMAL`, never `FLOAT`, so SUM and AVG don’t pick up rounding errors; round only at presentation time.',
    'Guard divisions with `NULLIF(denominator, 0)` to avoid “division by zero” errors: `a / NULLIF(b, 0)` returns NULL instead of failing.',
  ],
  interview: [
    {
      q: 'What is the difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?',
      a: '`COUNT(*)` counts rows regardless of content. `COUNT(col)` counts rows where `col` is not NULL. `COUNT(DISTINCT col)` counts distinct non-NULL values. On our employees table they give 15, 13 (for `email`) and 4 (for `dept_id`, since the two NULL departments are ignored).\n\n```sql\nSELECT COUNT(*), COUNT(email), COUNT(DISTINCT dept_id) FROM employees;\n```\n\n`COUNT(1)` behaves like `COUNT(*)`; there is no performance difference in PostgreSQL, MySQL or SQL Server.',
    },
    {
      q: 'How do aggregate functions treat NULL, and what do they return on an empty set?',
      a: 'All aggregates except `COUNT(*)` ignore NULL inputs. So `AVG(bonus)` is the average of the non-NULL bonuses, not the average over everyone; use `AVG(COALESCE(bonus, 0))` if missing means zero. Over zero rows, an ungrouped aggregate still returns one row: `COUNT` gives 0 and `SUM`/`AVG`/`MIN`/`MAX` give NULL. With `GROUP BY`, an empty input produces zero groups, so zero rows.',
    },
    {
      q: 'Why does `SELECT COUNT(email) / COUNT(*) FROM employees` return 0 in PostgreSQL?',
      a: 'Both operands are `bigint`, and integer division truncates toward zero, so 13 / 15 becomes 0. Force numeric arithmetic: `ROUND(100.0 * COUNT(email) / COUNT(*), 1)` returns 86.7, or cast with `::numeric`. SQL Server behaves like PostgreSQL; MySQL’s `/` returns a decimal, so the bug only appears when the query is ported. Also protect against a zero denominator with `NULLIF(COUNT(*), 0)`.',
    },
  ],
  pitfalls: [
    'Expecting `SUM` over no rows to return 0; it returns NULL. Use `COALESCE(SUM(x), 0)`.',
    'Using `AVG(col)` when NULL should count as zero; the result is the average of non-NULL values only.',
    'Writing `COUNT(email) / COUNT(*)` and getting 0 because of integer division.',
    'Thinking `MAX(salary)` tells you *who* earns the most; it returns only the value, not the row.',
  ],
};

/* ───────────────────────── Lesson 2: GROUP BY & HAVING ───────────────────────── */
const groupByHaving: Lesson = {
  id: 'sq-group-by-having',
  title: 'GROUP BY & HAVING',
  minutes: 12,
  level: 'Intermediate',
  summary: 'GROUP BY sorts rows into buckets and runs the aggregates once per bucket; HAVING keeps or drops whole buckets.',
  bigIdea: 'GROUP BY is like sorting a pile of coins into jars by type, then counting each jar.',
  learn: [
    'How GROUP BY gives one result row per group',
    'Why every selected column must be grouped or aggregated',
    'How WHERE filters rows but HAVING filters groups',
    'How to count only some rows with FILTER (WHERE …)',
    'How to glue a group’s values into one string with STRING_AGG',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Per group',
      tag: 'problem',
      title: 'One answer per department',
      body:
        'Now the boss asks: “How many people are in **each** department?” We could run one query per department, but that is slow and boring. `GROUP BY dept_id` puts rows with the same department number into the same bucket. Then `COUNT(*)` runs once for each bucket.',
      analogy: 'Imagine sorting a big pile of coins into jars, one jar per coin type. Then you count each jar separately.',
      deeper:
        '`GROUP BY` partitions the rows into groups that share the same values in the grouping columns. Each group becomes **one output row**, and aggregates are computed per group.\n\n```sql\nSELECT dept_id, COUNT(*) AS n\nFROM employees\nGROUP BY dept_id\nORDER BY dept_id;\n-- 1:5  2:4  3:2  4:2  NULL:2\n```\n\nWithout `ORDER BY`, groups come out in any order; never rely on GROUP BY sorting.',
      scene: { sql: 'SELECT dept_id, COUNT(*) AS n\nFROM employees\nGROUP BY dept_id\nORDER BY dept_id;' },
    },
    {
      label: 'NULL group',
      tag: 'concept',
      title: 'Empty values make their own group',
      body:
        'Look at the last row: `dept_id` is NULL with 2 people. Those are the CEO and the contractor, who have no department. GROUP BY puts **all** the NULLs together in one bucket. And Research is missing, because nobody works there, so there are no rows to group.',
      analogy: 'Coins with no label don’t get thrown away. They all go into one “unknown” jar together.',
      deeper:
        'Although `NULL = NULL` is not true in a `WHERE`, **grouping treats NULLs as equal**, so they form a single group (the same goes for `DISTINCT`).\n\nGroups only exist for values that appear in the data. Department 5 (Research) has no employee rows, so it can’t appear. To show it with a 0 you start from `departments` and `LEFT JOIN` employees (chapter 4).',
      callout: { kind: 'key', text: 'GROUP BY can only make groups from rows that exist. Missing categories need a LEFT JOIN from the full list.' },
      scene: {
        sql: 'SELECT dept_id, COUNT(*) AS n,\n       ROUND(AVG(salary)) AS avg_pay,\n       MAX(salary) AS top\nFROM employees\nGROUP BY dept_id\nORDER BY n DESC;',
      },
    },
    {
      label: 'The error',
      tag: 'tradeoff',
      title: '“must appear in the GROUP BY clause”',
      body:
        'Let’s also show each person’s `name`. Run it, and PostgreSQL refuses! Each group holds several names, but a group gets only **one** row. Which name should it show? SQL won’t guess. Every column you select must be in GROUP BY or inside an aggregate.',
      analogy: 'If you ask “what’s the name of the coin in the 1-rupee jar?”, there is no single answer. There are many coins in it.',
      deeper:
        '```sql\nSELECT dept_id, name, COUNT(*)\nFROM employees\nGROUP BY dept_id;\n-- ERROR: column "employees.name" must appear in the\n-- GROUP BY clause or be used in an aggregate function\n```\n\nFixes: add `name` to `GROUP BY` (changes the groups), aggregate it (`MIN(name)`, `STRING_AGG(name, \', \')`), or use a window function to keep detail rows.\n\nPostgreSQL allows ungrouped columns that are **functionally dependent** on a grouped primary key (`GROUP BY e.emp_id` lets you select `e.name`). Old MySQL (without `ONLY_FULL_GROUP_BY`) silently picked an arbitrary value, a notorious source of wrong answers.',
      scene: { sql: 'SELECT dept_id, name, COUNT(*)\nFROM employees\nGROUP BY dept_id;' },
    },
    {
      label: 'Two columns',
      tag: 'technique',
      title: 'Grouping by more than one column',
      body:
        'You can group by several columns. `GROUP BY dept_id, title` makes one bucket for each **pair**, such as “Engineering + Senior Engineer”. Engineering splits into three buckets: two Engineers, two Senior Engineers and one VP. We get 12 rows in total.',
      analogy: 'Now you sort coins by country **and** by value, so “Indian 5-rupee” and “Indian 1-rupee” get separate jars.',
      deeper:
        'Each distinct combination of the grouping columns is one group.\n\n```sql\nSELECT dept_id, title, COUNT(*) AS n\nFROM employees\nGROUP BY dept_id, title\nORDER BY dept_id, n DESC;\n-- 12 rows\n```\n\nThe column order in `GROUP BY` doesn’t change the result, only `ORDER BY` changes the display order. PostgreSQL also accepts positional references (`GROUP BY 1, 2`) and expressions such as `GROUP BY DATE_TRUNC(\'month\', order_date)`.',
      scene: {
        sql: 'SELECT dept_id, title, COUNT(*) AS n\nFROM employees\nGROUP BY dept_id, title\nORDER BY dept_id, n DESC;',
      },
    },
    {
      label: 'HAVING',
      tag: 'concept',
      title: 'WHERE filters rows, HAVING filters groups',
      body:
        '`WHERE` runs **before** grouping: it throws out single rows. Here it drops anyone earning 60,000 or less. `HAVING` runs **after** grouping: it throws out whole buckets. `HAVING COUNT(*) >= 2` keeps only departments with at least two people left. Finance had only one left, so it disappears.',
      analogy: 'WHERE is picking out fake coins before they go in jars. HAVING is throwing away any jar with fewer than two coins.',
      deeper:
        '```sql\nSELECT dept_id, COUNT(*) AS n\nFROM employees\nWHERE salary > 60000        -- row filter\nGROUP BY dept_id\nHAVING COUNT(*) >= 2        -- group filter\nORDER BY n DESC;\n```\n\nOnly Tarun (60,000) fails the `WHERE`, leaving Finance with one person, so `HAVING` drops dept 4. You **can’t** use an aggregate in `WHERE` (it hasn’t been computed yet). Conditions on plain columns belong in `WHERE`: filtering early means less work for the grouping step.',
      callout: { kind: 'key', text: 'Aggregate condition (COUNT, SUM, AVG…)? HAVING. Plain column condition? WHERE.' },
      scene: {
        sql: 'SELECT dept_id, COUNT(*) AS n\nFROM employees\nWHERE salary > 60000\nGROUP BY dept_id\nHAVING COUNT(*) >= 2\nORDER BY n DESC;',
      },
    },
    {
      label: 'Repeat buyers',
      tag: 'example',
      title: 'Customers with two or more orders',
      body:
        'A classic question: “Which customers ordered at least twice?” Group the orders by `customer_id`, count each group, and keep groups with a count of 2 or more. Four customers qualify: customers 1 and 3 with three orders each, and 2 and 5 with two each.',
      analogy: 'It’s like a café loyalty card: sort the receipts by customer, then only the people with two or more stamps get a free coffee.',
      deeper:
        '```sql\nSELECT customer_id, COUNT(*) AS orders\nFROM orders\nGROUP BY customer_id\nHAVING COUNT(*) >= 2\nORDER BY orders DESC;\n```\n\nThe same shape finds duplicates, a very common interview question: `GROUP BY email HAVING COUNT(*) > 1` on `customers` returns `anil@mail.com`.\n\nIn PostgreSQL you must repeat the expression in `HAVING`; `HAVING orders >= 2` fails because the alias is created later, in `SELECT` (next lesson). MySQL allows aliases in `HAVING` as an extension.',
      scene: {
        sql: 'SELECT customer_id, COUNT(*) AS orders\nFROM orders\nGROUP BY customer_id\nHAVING COUNT(*) >= 2\nORDER BY orders DESC;',
      },
    },
    {
      label: 'FILTER',
      tag: 'technique',
      title: 'Count only some rows with FILTER',
      body:
        'What if we want total orders **and** delivered orders side by side? `COUNT(*) FILTER (WHERE status = \'delivered\')` counts only the rows that match, inside each group. Customer 2 has 2 orders but only 1 delivered. One query, several counts.',
      analogy: 'It’s like counting all the coins in a jar, then counting only the shiny ones, without needing a second jar.',
      deeper:
        '`FILTER (WHERE …)` is standard SQL supported by PostgreSQL. Each aggregate gets its own condition, which is perfect for pivots and conversion rates.\n\n```sql\nSELECT customer_id,\n  COUNT(*) AS orders,\n  COUNT(*) FILTER (WHERE status = \'delivered\') AS delivered\nFROM orders GROUP BY customer_id;\n```\n\nMySQL and SQL Server don’t support `FILTER`; use conditional aggregation instead, which works everywhere:\n\n```sql\nSUM(CASE WHEN status = \'delivered\' THEN 1 ELSE 0 END)\n-- or COUNT(CASE WHEN status = \'delivered\' THEN 1 END)\n```',
      scene: {
        sql: 'SELECT customer_id,\n  COUNT(*) AS orders,\n  COUNT(*) FILTER (WHERE status = \'delivered\') AS delivered,\n  COUNT(*) FILTER (WHERE status <> \'delivered\') AS other\nFROM orders\nGROUP BY customer_id\nORDER BY customer_id;',
      },
    },
    {
      label: 'STRING_AGG',
      tag: 'technique',
      title: 'Glue names into one list',
      body:
        'Remember the error when we asked for `name`? `STRING_AGG` is one fix. It joins all the names in a group into **one string**, with a separator like a comma. We can even sort the names inside the list. Now each department shows its whole team in one cell.',
      analogy: 'Instead of saying “there are 4 coins in this jar”, you write the label of every coin on one sticky note and stick it on the jar.',
      deeper:
        '```sql\nSELECT dept_id,\n       STRING_AGG(name, \', \' ORDER BY name) AS people\nFROM employees\nGROUP BY dept_id\nORDER BY dept_id;\n```\n\nThe `ORDER BY` inside the call controls the order within the list. Equivalents: MySQL `GROUP_CONCAT(name ORDER BY name SEPARATOR \', \')`, SQL Server 2017+ `STRING_AGG(name, \', \') WITHIN GROUP (ORDER BY name)`. PostgreSQL also has `ARRAY_AGG(name)`, which returns an array instead of text.',
      scene: {
        sql: 'SELECT dept_id,\n       STRING_AGG(name, \', \' ORDER BY name) AS people\nFROM employees\nGROUP BY dept_id\nORDER BY dept_id;',
      },
    },
    {
      label: 'By month',
      tag: 'example',
      title: 'Grouping by a calculation',
      body:
        'You can group by a calculated value, not just a column. `DATE_TRUNC(\'month\', order_date)` turns every date into the first day of its month. Group by that, and we get orders per month, January to May. February had 2 orders, and 1 of them was cancelled.',
      analogy: 'It’s like sorting a year of receipts into twelve envelopes, one per month, and counting each envelope.',
      deeper:
        '```sql\nSELECT DATE_TRUNC(\'month\', order_date)::date AS month,\n       COUNT(*) AS orders,\n       COUNT(*) FILTER (WHERE status = \'cancelled\') AS cancelled\nFROM orders\nGROUP BY 1\nORDER BY 1;\n```\n\n`GROUP BY 1` means “the first select expression”. Monthly revenue and month-over-month growth questions start from exactly this shape. MySQL uses `DATE_FORMAT(order_date, \'%Y-%m\')`; SQL Server uses `DATETRUNC(month, …)` (2022+) or `FORMAT`. Months with no orders won’t appear; fill gaps with `generate_series` and a LEFT JOIN.',
      callout: { kind: 'tip', text: '“Monthly revenue”, “orders per day”, “signups per week”: all are GROUP BY on a truncated date.' },
      scene: {
        sql: 'SELECT DATE_TRUNC(\'month\', order_date)::date AS month,\n       COUNT(*) AS orders,\n       COUNT(*) FILTER (WHERE status = \'cancelled\') AS cancelled\nFROM orders\nGROUP BY 1\nORDER BY 1;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Buckets, then counts, then filters',
      body:
        'GROUP BY sorts rows into buckets, and each bucket becomes one row. Every selected column must be grouped or aggregated. WHERE removes rows before grouping, HAVING removes buckets after. FILTER counts some rows, and STRING_AGG lists a bucket’s values.',
      deeper:
        '- One output row per distinct combination of grouping columns; NULLs form one group.\n- Selected columns: grouped, aggregated, or functionally dependent on a grouped PK.\n- `WHERE` = row filter (no aggregates); `HAVING` = group filter (aggregates allowed).\n- `FILTER (WHERE …)` in PostgreSQL, `SUM(CASE …)` everywhere.\n- `STRING_AGG` / `GROUP_CONCAT` to list values.\n\n```sql\nSELECT dept_id, COUNT(*) AS n,\n       STRING_AGG(name, \', \' ORDER BY name) AS people\nFROM employees WHERE salary > 60000\nGROUP BY dept_id HAVING COUNT(*) >= 2;\n```',
      scene: {
        sql: 'SELECT dept_id, COUNT(*) AS n,\n       STRING_AGG(name, \', \' ORDER BY name) AS people\nFROM employees\nWHERE salary > 60000\nGROUP BY dept_id\nHAVING COUNT(*) >= 2\nORDER BY n DESC;',
      },
    },
  ],
  devNotes: [
    'Put plain-column conditions in `WHERE`, not `HAVING`: rows are discarded before the (expensive) grouping step.',
    'Use `GROUP BY email HAVING COUNT(*) > 1` to find duplicates before adding a UNIQUE constraint.',
    'Prefer `COUNT(*) FILTER (WHERE …)` in PostgreSQL for readable pivots; use `SUM(CASE WHEN … THEN 1 ELSE 0 END)` for portable code.',
    'GROUP BY never guarantees order; always add `ORDER BY` when the output order matters (tests, reports, APIs).',
    'Missing categories (a department with no staff, a month with no sales) need a LEFT JOIN from a full list or `generate_series`, not just GROUP BY.',
  ],
  interview: [
    {
      q: 'What is the difference between WHERE and HAVING?',
      a: '`WHERE` filters individual rows **before** grouping and can’t reference aggregates. `HAVING` filters groups **after** `GROUP BY` and usually tests aggregates.\n\n```sql\nSELECT dept_id, COUNT(*) AS n\nFROM employees\nWHERE salary > 60000\nGROUP BY dept_id\nHAVING COUNT(*) >= 2;\n```\n\nYou can put a non-aggregate condition in `HAVING`, but it is clearer and usually cheaper in `WHERE`, since fewer rows reach the grouping step.',
    },
    {
      q: 'Find all duplicate emails in the customers table.',
      a: 'Group by the column and keep groups with more than one row:\n\n```sql\nSELECT email, COUNT(*) AS n\nFROM customers\nWHERE email IS NOT NULL\nGROUP BY email\nHAVING COUNT(*) > 1;\n-- anil@mail.com | 2\n```\n\nThe `WHERE email IS NOT NULL` keeps NULLs from forming their own “duplicate” group if several rows lack an email. To see the full duplicate rows, join back or use `COUNT(*) OVER (PARTITION BY email)` and filter on it.',
    },
    {
      q: 'Why does `SELECT dept_id, name, COUNT(*) FROM employees GROUP BY dept_id` fail?',
      a: 'Each group produces one row, but a group contains many `name` values, so the result would be ambiguous. Standard SQL requires every selected column to be in `GROUP BY`, inside an aggregate, or functionally dependent on the grouping key (e.g. `GROUP BY emp_id` lets PostgreSQL select `name`, because `emp_id` is the primary key). Fixes: aggregate (`STRING_AGG(name, \', \')`, `MIN(name)`), add to `GROUP BY`, or use a window function to keep detail rows. Legacy MySQL without `ONLY_FULL_GROUP_BY` returned an arbitrary name instead of an error.',
    },
    {
      q: 'Count delivered and non-delivered orders per customer in one query.',
      a: 'Use conditional aggregation. In PostgreSQL:\n\n```sql\nSELECT customer_id,\n  COUNT(*) FILTER (WHERE status = \'delivered\')  AS delivered,\n  COUNT(*) FILTER (WHERE status <> \'delivered\') AS other\nFROM orders\nGROUP BY customer_id;\n```\n\nPortable version for MySQL/SQL Server: `SUM(CASE WHEN status = \'delivered\' THEN 1 ELSE 0 END)`. This scans the table once instead of running two queries or self-joining.',
    },
  ],
  pitfalls: [
    'Putting an aggregate in `WHERE` (`WHERE COUNT(*) > 2`): aggregates only exist after grouping, so use `HAVING`.',
    'Referencing a SELECT alias in `HAVING` in PostgreSQL (`HAVING n > 2`): repeat the expression instead.',
    'Expecting groups for values that have no rows (Research, empty months); GROUP BY can’t invent them.',
    'Relying on GROUP BY to sort the output; order is undefined without `ORDER BY`.',
  ],
};

/* ───────────────────────── Lesson 3: Logical execution order ───────────────────────── */
const executionOrder: Lesson = {
  id: 'sq-execution-order',
  title: 'The Order SQL Really Runs In',
  minutes: 11,
  level: 'Intermediate',
  summary: 'SQL is written SELECT-first but runs FROM-first; knowing the real order explains most “why doesn’t this work?” errors.',
  bigIdea: 'A query is like a recipe card written with the dish name on top, but the cook starts at the bottom: get ingredients, wash, sort, then plate.',
  learn: [
    'The logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT',
    'Why a SELECT alias can’t be used in WHERE but can in ORDER BY',
    'Why aggregates belong in HAVING, not WHERE',
    'Why window functions can’t be filtered in the same query',
    'How DISTINCT limits what ORDER BY can use',
  ],
  visual: { type: 'custom', widget: 'SqlExecOrder' },
  steps: [
    {
      label: 'Puzzle',
      tag: 'problem',
      title: 'Written one way, run another',
      body:
        'We write SQL starting with `SELECT`. But the database doesn’t **start** there. It first finds the table, then filters, groups, and only then picks the columns. Watch the whole query play out. This hidden order explains many confusing errors.',
      analogy: 'A recipe card has the dish name at the top, but the cook doesn’t start by plating. They first get the ingredients, then wash, chop and cook.',
      deeper:
        '**Logical query processing** order (how results are defined, not how the planner physically executes):\n\n1. `FROM` / `JOIN`\n2. `WHERE`\n3. `GROUP BY`\n4. `HAVING`\n5. `SELECT` (including window functions)\n6. `DISTINCT`\n7. `ORDER BY`\n8. `LIMIT` / `OFFSET`\n\nThe optimizer may reorder physical work (push filters down, use indexes), but it must produce the same result as this order.',
      scene: { query: 'basic' },
    },
    {
      label: 'FROM',
      tag: 'concept',
      title: 'Step 1: FROM picks the table',
      body:
        'First, `FROM` decides **where** the rows come from. If there are joins, the tables are combined here too. At this point every row of `employees` is on the table, and nothing has been filtered or chosen yet.',
      analogy: 'The cook takes every ingredient out of the cupboard and puts it on the counter.',
      deeper:
        '`FROM` (with any `JOIN`s, subqueries in `FROM`, or CTE references) produces the initial virtual table. Table aliases such as `employees e` are defined here, which is why you can use `e.salary` in **every** later clause, including `WHERE`.\n\n```sql\nFROM employees e   -- alias e is visible everywhere below\n```',
      scene: { query: 'basic', upTo: 1 },
    },
    {
      label: 'WHERE',
      tag: 'concept',
      title: 'Step 2: WHERE throws rows out',
      body:
        'Next, `WHERE` checks each row and removes those that fail. This happens **before** `SELECT`. So a nickname (alias) you make in SELECT, like `salary * 12 AS yearly`, doesn’t exist yet. `WHERE yearly > 1000000` fails with “column does not exist”.',
      analogy: 'The cook throws away bruised apples before cooking. The dish hasn’t been named or plated yet, so you can’t say “throw away anything not in the apple pie”.',
      deeper:
        '```sql\nSELECT name, salary * 12 AS yearly\nFROM employees\nWHERE yearly > 1000000;\n-- ERROR: column "yearly" does not exist\n```\n\nFix: repeat the expression (`WHERE salary * 12 > 1000000`) or wrap the query in a subquery/CTE and filter the outer query. Aggregates are also forbidden in `WHERE`, because groups don’t exist yet.',
      callout: { kind: 'key', text: 'SELECT aliases are born at step 5, so WHERE (step 2) can’t see them.' },
      scene: { query: 'basic', upTo: 2 },
    },
    {
      label: 'GROUP BY',
      tag: 'concept',
      title: 'Step 3: GROUP BY makes buckets',
      body:
        'Now `GROUP BY dept_id` gathers the surviving rows into buckets, one per department. From here on, the query works with **buckets**, not single people. That’s why you can only select grouped columns or aggregates afterwards.',
      analogy: 'The cook sorts the chopped vegetables into bowls: carrots here, onions there.',
      deeper:
        'After grouping, each group is one logical row. Later clauses (`HAVING`, `SELECT`, `ORDER BY`) can only reference grouping columns or aggregates over the group.\n\n```sql\nSELECT dept_id, COUNT(*) AS n, AVG(salary)\nFROM employees\nWHERE salary > 60000\nGROUP BY dept_id\n...\n```\n\nPostgreSQL is lenient in one way: `GROUP BY` may reference a SELECT alias or position (`GROUP BY 1`). That’s a PostgreSQL/MySQL extension; SQL Server doesn’t allow aliases in `GROUP BY`.',
      scene: { query: 'group', upTo: 3 },
    },
    {
      label: 'HAVING',
      tag: 'concept',
      title: 'Step 4: HAVING drops buckets',
      body:
        'With buckets ready, `HAVING` can test each bucket, such as `HAVING COUNT(*) >= 2`. Buckets that fail are dropped whole. Counts only exist **after** grouping, which is why this test lives in HAVING and not in WHERE.',
      analogy: 'The cook looks at each bowl and puts back any bowl with too little in it to be worth cooking.',
      deeper:
        '`HAVING` runs after `GROUP BY` and before `SELECT`. It can use aggregates, but in PostgreSQL it **can’t** use SELECT aliases:\n\n```sql\nSELECT dept_id, COUNT(*) AS n\nFROM employees GROUP BY dept_id\nHAVING n > 2;          -- ERROR: column "n" does not exist\nHAVING COUNT(*) > 2;   -- works\n```\n\nMySQL accepts aliases in `HAVING` as an extension, so code ported from MySQL often breaks here.',
      scene: { query: 'having', upTo: 3 },
    },
    {
      label: 'SELECT',
      tag: 'concept',
      title: 'Step 5: SELECT picks columns and names them',
      body:
        'Only now does `SELECT` run. It computes the output columns, does the maths, and gives them nicknames like `AS n`. Those nicknames are brand new at this step. That’s why the steps **before** it couldn’t use them.',
      analogy: 'The cook finally puts food on the plate and writes the dish names on little cards.',
      deeper:
        'The `SELECT` list is evaluated per row (or per group): expressions, aggregates, scalar subqueries and **window functions**. Column aliases are assigned here.\n\nAliases from the same `SELECT` list can’t reference each other either: `SELECT salary * 12 AS yearly, yearly / 2` fails, because all items are computed “at the same time”.',
      scene: { query: 'group', upTo: 5 },
    },
    {
      label: 'ORDER/LIMIT',
      tag: 'concept',
      title: 'Steps 7–8: sort, then cut',
      body:
        '`ORDER BY` runs **after** SELECT, so it can use the alias: `ORDER BY n DESC` works. Finally `LIMIT 3` keeps the first three rows. Because sorting comes before cutting, “top 3” means the real top 3, not three random rows.',
      analogy: 'The waiter lines the plates up from biggest to smallest, then carries only the first three to the table.',
      deeper:
        '```sql\nSELECT dept_id, COUNT(*) AS n, AVG(salary)\nFROM employees\nWHERE salary > 60000\nGROUP BY dept_id\nHAVING COUNT(*) >= 2\nORDER BY n DESC      -- alias OK here\nLIMIT 3;\n```\n\n`LIMIT`/`OFFSET` is PostgreSQL/MySQL; SQL Server uses `SELECT TOP 3 …` or `OFFSET 0 ROWS FETCH NEXT 3 ROWS ONLY`. Ties at the cut are arbitrary unless the `ORDER BY` is unique.',
      callout: { kind: 'tip', text: 'Aliases work in ORDER BY (and nowhere earlier). That one fact answers a surprising number of interview questions.' },
      scene: { query: 'group' },
    },
    {
      label: 'Windows',
      tag: 'tradeoff',
      title: 'Window functions run inside SELECT',
      body:
        'A **window function** (like `RANK()`) looks at other rows while keeping every row. It runs in step 5, along with SELECT. So `WHERE RANK() … <= 3` is impossible: WHERE already ran. The fix is to compute the rank in an inner query, then filter it outside.',
      analogy: 'It’s like numbering the plates as you set them out. You can’t use plate numbers to decide which apples to throw away; the apples were thrown away long before.',
      deeper:
        '```sql\nSELECT name, RANK() OVER (ORDER BY salary DESC) AS rnk\nFROM employees\nWHERE RANK() OVER (ORDER BY salary DESC) <= 3;\n-- ERROR: window functions are not allowed in WHERE\n```\n\nWrap it:\n\n```sql\nSELECT * FROM (\n  SELECT name, salary, RANK() OVER (ORDER BY salary DESC) AS rnk\n  FROM employees\n) t\nWHERE rnk <= 3;\n```\n\nWindow functions also see rows **after** `WHERE`/`GROUP BY`/`HAVING`, so they can wrap aggregates: `RANK() OVER (ORDER BY COUNT(*) DESC)`. Some engines (Snowflake, BigQuery, DuckDB) add `QUALIFY` to filter windows directly; PostgreSQL doesn’t.',
      scene: { query: 'window' },
    },
    {
      label: 'DISTINCT',
      tag: 'tradeoff',
      title: 'Step 6: DISTINCT, then ORDER BY',
      body:
        '`DISTINCT` removes repeated rows right after SELECT. Then ORDER BY sorts what is left. So `SELECT DISTINCT dept_id … ORDER BY salary` fails: after duplicates are merged, each row could stand for many salaries, so there is nothing single to sort by.',
      analogy: 'If you stack identical plates into one pile, you can’t then sort the piles by the colour of one particular plate. Which plate would you look at?',
      deeper:
        '```sql\nSELECT DISTINCT dept_id\nFROM employees\nORDER BY salary;\n-- ERROR: for SELECT DISTINCT, ORDER BY expressions\n-- must appear in select list\n```\n\nFix: order by a selected column, or use `GROUP BY dept_id ORDER BY MAX(salary)`. PostgreSQL’s `DISTINCT ON (col)` keeps the first row per value according to `ORDER BY`, a handy shortcut for “latest row per group” (but not portable).',
      scene: { query: 'distinct' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'FROM first, SELECT late, LIMIT last',
      body:
        'SQL runs in this order: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. Aliases are born in SELECT, so only ORDER BY can use them. Aggregates come after grouping, so test them in HAVING. Window functions live in SELECT, so filter them in an outer query.',
      deeper:
        'What each clause can use (SELECT aliases / aggregates / window functions):\n\n- `WHERE`: no / no / no\n- `GROUP BY`: aliases in PG and MySQL only / no / no\n- `HAVING`: no in PG (yes in MySQL) / yes / no\n- `SELECT`: not from the same list / yes / yes\n- `ORDER BY`: yes / yes / yes\n\nRemember: logical order defines the **meaning**; the planner is free to execute physically in any order that gives the same result.',
      scene: { query: 'having' },
    },
  ],
  devNotes: [
    'When you hit “column does not exist” on an alias, check which clause you are in: only `ORDER BY` (and in PG, `GROUP BY`) can see SELECT aliases.',
    'Use a CTE or subquery to name a computed column once and filter on it, instead of copying a long expression into WHERE.',
    'Top-N per group = window function in an inner query + filter in the outer query; there is no `QUALIFY` in PostgreSQL.',
    'Logical order is not physical order: EXPLAIN may show the planner pushing filters into scans or using an index to avoid a sort.',
  ],
  interview: [
    {
      q: 'What is the logical order of execution of a SELECT statement?',
      a: '`FROM`/`JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` (including window functions) → `DISTINCT` → `ORDER BY` → `LIMIT`/`OFFSET`. This defines what each clause can see: `WHERE` sees raw rows, `HAVING` sees groups, `ORDER BY` sees the final projected columns and their aliases. It is the logical model only; the optimizer may execute operations in a different physical order (predicate pushdown, index-ordered scans) as long as the result is the same.',
    },
    {
      q: 'Why can you use a column alias in ORDER BY but not in WHERE?',
      a: 'Aliases are assigned when the `SELECT` list is evaluated (step 5). `WHERE` (step 2) runs before that, so the alias doesn’t exist yet; `ORDER BY` (step 7) runs after, so it does.\n\n```sql\nSELECT name, salary * 12 AS yearly FROM employees\nWHERE salary * 12 > 1000000   -- repeat the expression\nORDER BY yearly DESC;          -- alias is fine\n```\n\nAlternatively, compute the alias in a subquery or CTE and filter in the outer query.',
    },
    {
      q: 'How do you get the top 3 earners using RANK(), and why can’t you filter it in WHERE?',
      a: 'Window functions are computed during the `SELECT` phase, after `WHERE`, so `WHERE RANK() OVER (…) <= 3` raises “window functions are not allowed in WHERE”. Compute the rank in an inner query and filter outside:\n\n```sql\nSELECT name, salary FROM (\n  SELECT name, salary,\n         RANK() OVER (ORDER BY salary DESC) AS rnk\n  FROM employees\n) t\nWHERE rnk <= 3;\n```\n\nThis returns Asha, Vikram and Meera. Snowflake/BigQuery offer `QUALIFY` as a shortcut.',
    },
  ],
  pitfalls: [
    'Using a SELECT alias in WHERE or (in PostgreSQL) HAVING; repeat the expression or use a subquery.',
    'Assuming the database physically executes clauses in this order; it is a logical model, and EXPLAIN shows the real plan.',
    'Applying LIMIT without a deterministic ORDER BY and expecting stable “top N” results.',
    'Ordering a SELECT DISTINCT by a column that isn’t in the select list; PostgreSQL rejects it.',
  ],
};

const chapter: Chapter = {
  id: 'sq-agg',
  num: 3,
  title: 'Aggregation & GROUP BY',
  blurb: 'Turn many rows into answers: count, sum and average, group rows into buckets, filter groups, and learn the order SQL really runs in.',
  lessons: [aggregateFunctions, groupByHaving, executionOrder],
  quiz: [
    {
      q: 'On the employees table (15 rows, 13 non-NULL emails), what does `SELECT COUNT(*), COUNT(email) FROM employees` return?',
      options: ['15, 15', '13, 13', '15, 13', '13, 15'],
      answer: 2,
      explain: '`COUNT(*)` counts all rows; `COUNT(email)` skips the two NULL emails.',
    },
    {
      q: 'What does `SELECT SUM(salary) FROM employees WHERE dept_id = 5` return when department 5 has no employees?',
      options: ['NULL', '0', 'No rows at all', 'An error'],
      answer: 0,
      explain: 'An ungrouped aggregate always returns one row; over zero input rows, SUM gives NULL (only COUNT gives 0).',
    },
    {
      q: 'You need departments whose average salary is above 100,000. Where does the condition go?',
      options: ['WHERE AVG(salary) > 100000', 'HAVING AVG(salary) > 100000', 'ORDER BY AVG(salary) > 100000', 'GROUP BY AVG(salary) > 100000'],
      answer: 1,
      explain: 'Conditions on aggregates filter groups, so they belong in HAVING; WHERE runs before groups exist.',
    },
    {
      q: 'Why does `SELECT dept_id, name, COUNT(*) FROM employees GROUP BY dept_id` fail in PostgreSQL?',
      options: [
        'COUNT(*) can’t be used with GROUP BY',
        'dept_id contains NULLs',
        'GROUP BY needs an ORDER BY',
        '`name` is neither grouped nor aggregated, so each group would have many possible values',
      ],
      answer: 3,
      explain: 'Every selected column must be in GROUP BY, inside an aggregate, or functionally dependent on a grouped key.',
    },
    {
      q: 'Which query is valid in PostgreSQL?',
      options: [
        'SELECT salary * 12 AS yearly FROM employees WHERE yearly > 1000000',
        'SELECT dept_id, COUNT(*) AS n FROM employees GROUP BY dept_id HAVING n > 2',
        'SELECT dept_id, COUNT(*) AS n FROM employees GROUP BY dept_id ORDER BY n DESC',
        'SELECT name FROM employees WHERE RANK() OVER (ORDER BY salary DESC) <= 3',
      ],
      answer: 2,
      explain: 'ORDER BY runs after SELECT, so it can use the alias. WHERE and HAVING run before SELECT, and window functions are not allowed in WHERE.',
    },
    {
      q: 'What does `SELECT COUNT(email) / COUNT(*) FROM employees` return in PostgreSQL (13 emails, 15 rows)?',
      options: ['0.87', '0', '86.7', '1'],
      answer: 1,
      explain: 'Both counts are bigint, so the division truncates to 0. Use `100.0 * COUNT(email) / COUNT(*)` or a numeric cast.',
    },
    {
      q: 'You want, per customer, total orders and delivered orders in a single pass in PostgreSQL. Which fits best?',
      options: [
        'Two separate queries joined in the application',
        'COUNT(DISTINCT status)',
        'A WHERE status = \'delivered\' clause',
        'COUNT(*) and COUNT(*) FILTER (WHERE status = \'delivered\') with GROUP BY customer_id',
      ],
      answer: 3,
      explain: 'FILTER (or SUM(CASE …) in other engines) applies a condition per aggregate, so both counts come from one scan; a WHERE would remove the non-delivered rows from both counts.',
    },
  ],
};

export default chapter;
