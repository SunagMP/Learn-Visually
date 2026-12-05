import type { Chapter, Lesson } from '../types';

/* Reusable CTE snippets (kept short so every playground query stays ≤ 8 lines). */
const MONTHLY = 'WITH monthly AS (SELECT date_trunc(\'month\', o.order_date)::date AS month,\n    SUM(i.quantity * i.unit_price) AS revenue\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY 1)\n';
const ORDER_TOTALS = 'WITH t AS (SELECT o.order_id, o.order_date, SUM(i.quantity * i.unit_price) AS total\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY o.order_id, o.order_date)\n';

/* ───────────────────────── Lesson 1: Window basics ───────────────────────── */
const windowBasics: Lesson = {
  id: 'sq-window-basics',
  title: 'Window Functions: OVER and PARTITION BY',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A window function computes a group value, like a department average, and writes it next to every row without collapsing the rows.',
  bigIdea: 'A window function is like a class photo where every kid holds a card showing the class average: everyone stays in the picture, and each one can see the group’s number.',
  learn: [
    'Why GROUP BY collapses rows and window functions don’t',
    'How OVER () turns an aggregate into a window function',
    'How PARTITION BY splits the rows into groups (windows)',
    'How to compare each row with its group: difference and percentage',
    'Why you can’t filter on a window function in WHERE, and the fix',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Collapsed',
      tag: 'problem',
      title: 'GROUP BY squashes the rows',
      body:
        'We want each employee’s salary **next to** their department’s average. `GROUP BY dept_id` gives the averages: Engineering 121,000, Sales 102,500 and so on. But the employees are gone! Each department became one row. We want to keep all 15 people *and* see their group’s average.',
      analogy: 'GROUP BY is like replacing a class photo with one card per class: “Class 5B, average height 140 cm”. You learn the average but lose the kids.',
      deeper:
        '```sql\nSELECT dept_id, ROUND(AVG(salary)) AS dept_avg\nFROM employees GROUP BY dept_id ORDER BY dept_id;\n-- 1 121000 | 2 102500 | 3 87500 | 4 87500 | NULL 165000\n```\n\nAfter `GROUP BY`, only grouped columns and aggregates can be selected: adding `name` gives “column employees.name must appear in the GROUP BY clause”. The old workarounds are a self-join to a derived table or a correlated subquery (chapter 5). **Window functions** solve it directly.',
      scene: { sql: 'SELECT dept_id, ROUND(AVG(salary)) AS dept_avg\nFROM employees\nGROUP BY dept_id\nORDER BY dept_id;' },
    },
    {
      label: 'OVER ()',
      tag: 'concept',
      title: 'OVER () keeps every row',
      body:
        'Add the word `OVER` after an aggregate and it becomes a **window function**. `AVG(salary) OVER ()` means: work out the average over a “window” of rows, here **all** rows, because the brackets are empty. Then write that answer on **every** row. All 15 rows stay, each showing 113,000.',
      analogy: 'Now every kid stays in the photo and holds up a card that says “school average: 140 cm”.',
      deeper:
        'A **window function** computes over a set of rows related to the current row (its **window**) but returns one value **per input row**, so no rows are lost.\n\n```sql\nSELECT name, salary,\n       ROUND(AVG(salary) OVER ()) AS company_avg\nFROM employees;\n-- 15 rows, company_avg = 113000 on each\n```\n\nEmpty `OVER ()` means the window is the whole result (after `WHERE`). Any aggregate works: `SUM`, `COUNT`, `MIN`, `MAX`, `AVG`. Window functions are evaluated after `WHERE`, `GROUP BY` and `HAVING`, just before `ORDER BY`.',
      callout: { kind: 'key', text: 'GROUP BY: many rows in, one row per group out. Window function: many rows in, the same rows out, plus a new column.' },
      scene: { sql: 'SELECT name, salary,\n       ROUND(AVG(salary) OVER ()) AS company_avg\nFROM employees;' },
    },
    {
      label: 'PARTITION',
      tag: 'concept',
      title: 'PARTITION BY: one window per group',
      body:
        'Put `PARTITION BY dept_id` inside the brackets. Now the rows are split into groups, one per department, and the average is worked out **inside each group**. Engineering people see 121,000. Sales people see 102,500. Everyone is still here, all 15 rows, each with their own department’s number.',
      analogy: 'Now each kid holds a card with **their own class’s** average, not the whole school’s. Everyone is still in the photo.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n       ROUND(AVG(salary) OVER (PARTITION BY dept_id)) AS dept_avg\nFROM employees ORDER BY dept_id, salary DESC;\n```\n\n`PARTITION BY` is to window functions what `GROUP BY` is to aggregates, **without the collapse**. Rows with NULL `dept_id` (Asha and Zoya) form their own partition (average 165000). You can partition by several columns or by expressions, such as `PARTITION BY date_trunc(\'month\', order_date)`.',
      scene: { sql: 'SELECT name, dept_id, salary,\n       ROUND(AVG(salary) OVER (PARTITION BY dept_id)) AS dept_avg\nFROM employees\nORDER BY dept_id, salary DESC;' },
    },
    {
      label: 'Compare',
      tag: 'technique',
      title: 'Compare each row with its group',
      body:
        'Because the group number sits on the same row, you can do maths with it. Here `salary - AVG(salary) OVER (…)` shows how far each person is from their department’s average. Vikram earns 59,000 more than the Engineering average. Rohan is just 1,000 below it.',
      analogy: 'Each kid can now subtract: “I’m 5 cm taller than my class average”.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n       ROUND(salary - AVG(salary) OVER (PARTITION BY dept_id)) AS vs_dept\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, vs_dept DESC;\n-- Vikram 1 59000 | Rohan 1 -1000 | Meera 2 67500 | …\n```\n\nA window function is just an expression, so it can be used inside arithmetic, `CASE`, `ROUND` and so on. Note that `WHERE dept_id IS NOT NULL` runs **before** the window is computed, so it changes which rows each window contains.',
      scene: { sql: 'SELECT name, dept_id, salary,\n       ROUND(salary - AVG(salary) OVER (PARTITION BY dept_id)) AS vs_dept\nFROM employees\nWHERE dept_id IS NOT NULL\nORDER BY dept_id, vs_dept DESC;' },
    },
    {
      label: 'Many',
      tag: 'technique',
      title: 'Several window columns at once',
      body:
        'You can use as many window functions as you like in one query. Here each row also gets its department’s head count, total pay and top salary. Engineering has 5 people, a total payroll of 605,000 and a top salary of 180,000. And still, nobody’s row has disappeared.',
      analogy: 'Each kid’s card now has several facts on it: class size, total height, tallest kid.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n       COUNT(*)    OVER (PARTITION BY dept_id) AS dept_size,\n       SUM(salary) OVER (PARTITION BY dept_id) AS dept_payroll,\n       MAX(salary) OVER (PARTITION BY dept_id) AS dept_top\nFROM employees WHERE dept_id IS NOT NULL ORDER BY dept_id;\n-- Engineering rows: 5 | 605000.00 | 180000.00\n```\n\nPostgres computes window functions that share the **same window definition** in one pass over sorted data. Repeating the definition is tedious; the `WINDOW` clause (lesson 4) lets you name it once.',
      scene: { sql: 'SELECT name, dept_id, salary,\n       COUNT(*)    OVER (PARTITION BY dept_id) AS dept_size,\n       SUM(salary) OVER (PARTITION BY dept_id) AS dept_payroll,\n       MAX(salary) OVER (PARTITION BY dept_id) AS dept_top\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id;' },
    },
    {
      label: 'Percent',
      tag: 'example',
      title: 'What share of the team’s pay?',
      body:
        'A classic report: what percentage of the department’s total pay does each person get? Divide the salary by the department’s total, `SUM(salary) OVER (PARTITION BY dept_id)`, and multiply by 100. Meera takes 41.5% of the Sales payroll. In Marketing, Neha takes 60%.',
      analogy: 'It’s like each kid working out what fraction of the class’s pocket money they get.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n       ROUND(100.0 * salary / SUM(salary) OVER (PARTITION BY dept_id), 1) AS pct_of_dept\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, pct_of_dept DESC;\n-- Vikram 29.8 | Meera 41.5 | Neha 60.0 | Lakshmi 65.7 …\n```\n\n`100.0 *` forces decimal maths; with integer columns, `salary / total` would be integer division and give 0. Percent-of-total and share-of-group questions are very common in analytics interviews.',
      scene: { sql: 'SELECT name, dept_id, salary,\n       ROUND(100.0 * salary / SUM(salary) OVER (PARTITION BY dept_id), 1)\n         AS pct_of_dept\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, pct_of_dept DESC;' },
    },
    {
      label: 'ORDER BY',
      tag: 'concept',
      title: 'Add ORDER BY and the window grows',
      body:
        'Put `ORDER BY hire_date` inside `OVER`, and something new happens. The window is now “everyone hired **up to this row**”. So `SUM` becomes a **running total**: the payroll after each hire. It starts at 250,000 with Asha and ends at 1,695,000 with Zoya. More on this in the frames lesson.',
      analogy: 'Kids walk into the photo one by one. Each new kid’s card shows the total height of everyone in the picture so far.',
      deeper:
        '```sql\nSELECT name, hire_date, salary,\n       SUM(salary) OVER (ORDER BY hire_date) AS payroll_so_far\nFROM employees ORDER BY hire_date;\n-- Asha 250000 | Vikram 430000 | … | Zoya 1695000\n```\n\nAn `ORDER BY` inside `OVER` changes the default **frame** from “the whole partition” to “from the start of the partition up to the current row and its ties” (`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`). Without it, every row sees the full partition. The `ORDER BY` inside `OVER` doesn’t sort the output; the outer `ORDER BY` does.',
      callout: { kind: 'tip', text: 'No ORDER BY in OVER: the whole group. With ORDER BY: from the start up to the current row, a running total.' },
      scene: { sql: 'SELECT name, hire_date, salary,\n       SUM(salary) OVER (ORDER BY hire_date) AS payroll_so_far\nFROM employees\nORDER BY hire_date;' },
    },
    {
      label: 'Not WHERE',
      tag: 'problem',
      title: 'You can’t filter on a window in WHERE',
      body:
        'Let’s keep only people above their department average. Putting the window function in `WHERE` fails: “window functions are not allowed in WHERE”. Why? SQL runs `WHERE` **first**, to decide which rows exist. Window functions run much later, near the end. At `WHERE` time, the average doesn’t exist yet.',
      analogy: 'You can’t throw kids out of the photo based on their class average before anyone has worked the averages out.',
      deeper:
        '```sql\nSELECT name, salary FROM employees\nWHERE salary > AVG(salary) OVER (PARTITION BY dept_id);\n-- ERROR: window functions are not allowed in WHERE\n```\n\nLogical order: `FROM` → `WHERE` → `GROUP BY` → `HAVING` → **window functions** → `SELECT` aliases → `DISTINCT` → `ORDER BY` → `LIMIT`. So they are also not allowed in `GROUP BY` or `HAVING`. They **are** allowed in `SELECT` and `ORDER BY`. Some engines (Snowflake, BigQuery, DuckDB, Teradata) offer `QUALIFY` for this; Postgres, MySQL and SQL Server don’t.',
      scene: { sql: 'SELECT name, salary\nFROM employees\nWHERE salary > AVG(salary) OVER (PARTITION BY dept_id);' },
    },
    {
      label: 'Wrap it',
      tag: 'technique',
      title: 'The fix: compute first, filter outside',
      body:
        'Do it in two steps. Inside a CTE, compute the department average as a column. Outside, filter on that column with a normal `WHERE`. Five people earn above their department average: Vikram, Arjun, Meera, Neha and Lakshmi. Same answer as the correlated subquery in chapter 5, but the table is read only once.',
      analogy: 'First take the photo with everyone holding their cards. Then, looking at the photo, circle the kids taller than their card says.',
      deeper:
        '```sql\nWITH x AS (\n  SELECT name, dept_id, salary,\n         AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg\n  FROM employees WHERE dept_id IS NOT NULL\n)\nSELECT name, dept_id, salary, ROUND(dept_avg) AS dept_avg\nFROM x WHERE salary > dept_avg;\n```\n\nThis “window in a CTE, filter outside” pattern is the backbone of top-N per group, deduplication (`ROW_NUMBER() … = 1`) and gaps-and-islands queries. One scan plus a sort usually beats the correlated subquery’s repeated lookups.',
      scene: { sql: 'WITH x AS (\n  SELECT name, dept_id, salary,\n         AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg\n  FROM employees WHERE dept_id IS NOT NULL\n)\nSELECT name, dept_id, salary, ROUND(dept_avg) AS dept_avg\nFROM x WHERE salary > dept_avg;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Rows stay, a column is added',
      body:
        'A window function is an aggregate followed by `OVER (…)`. Empty brackets mean all rows. `PARTITION BY` splits the rows into groups. `ORDER BY` inside makes a running calculation. Unlike `GROUP BY`, every row stays. Filter on the result in an outer query, never in `WHERE`.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n  ROUND(AVG(salary) OVER ()) AS company_avg,\n  ROUND(AVG(salary) OVER (PARTITION BY dept_id)) AS dept_avg\nFROM employees ORDER BY dept_id, salary DESC;\n```\n\n- `fn(...) OVER ([PARTITION BY …] [ORDER BY …] [frame])`\n- Runs after `WHERE`/`GROUP BY`/`HAVING`, before `ORDER BY`/`LIMIT`.\n- You can combine it with `GROUP BY`: `SUM(SUM(x)) OVER ()` gives a grand total next to grouped rows.\n- Next: ranking functions (`ROW_NUMBER`, `RANK`, `DENSE_RANK`).',
      scene: { sql: 'SELECT name, dept_id, salary,\n  ROUND(AVG(salary) OVER ()) AS company_avg,\n  ROUND(AVG(salary) OVER (PARTITION BY dept_id)) AS dept_avg\nFROM employees\nORDER BY dept_id, salary DESC;' },
    },
  ],
  devNotes: [
    'Reach for a window function whenever you need “row detail plus a group number” (share of total, difference from average, rank). It replaces self-joins to aggregated subqueries.',
    'Filter on window results in a CTE or subquery. Window functions are illegal in `WHERE`, `GROUP BY` and `HAVING`.',
    'Each distinct `PARTITION BY … ORDER BY …` may need its own sort. Reuse the same window definition where possible; an index matching it can remove the sort.',
    'Mixing windows with `GROUP BY` is allowed: the window runs over the grouped rows, so `SUM(COUNT(*)) OVER ()` gives a grand total beside each group.',
  ],
  interview: [
    {
      q: 'What is the difference between GROUP BY and PARTITION BY?',
      a: '`GROUP BY` **collapses** each group into a single output row, so you can only select grouped columns and aggregates. `PARTITION BY` (inside `OVER`) defines groups for a **window function**, which returns a value for **every** input row; the row count stays the same. So `SELECT dept_id, AVG(salary) … GROUP BY dept_id` returns 5 rows, while `SELECT name, AVG(salary) OVER (PARTITION BY dept_id) FROM employees` returns all 15 rows, each with its department’s average. Window functions are evaluated after `GROUP BY`/`HAVING`, so you can even combine both in one query.',
    },
    {
      q: 'Show each employee’s salary as a percentage of their department’s total payroll.',
      a: '```sql\nSELECT name, dept_id, salary,\n       ROUND(100.0 * salary / SUM(salary) OVER (PARTITION BY dept_id), 1) AS pct\nFROM employees\nWHERE dept_id IS NOT NULL;\n```\n\nThe window `SUM` gives the department total on every row, so the division happens row by row. `100.0` avoids integer division in engines where salary is an integer. Meera gets 41.5% of Sales here. Without window functions, I’d join to `(SELECT dept_id, SUM(salary) … GROUP BY dept_id)`.',
    },
    {
      q: 'Why can’t you use a window function in WHERE, and how do you work around it?',
      a: 'Because of the logical order of evaluation: `WHERE` decides which rows enter the query, then grouping and `HAVING` happen, and only then are window functions computed over the surviving rows. If `WHERE` could depend on a window result, the window’s input would depend on its own output. The fix is to compute the window in a subquery or CTE and filter in the outer query: `WITH x AS (SELECT …, AVG(salary) OVER (PARTITION BY dept_id) AS a FROM employees) SELECT * FROM x WHERE salary > a`. Some warehouses (Snowflake, BigQuery, DuckDB) support `QUALIFY` for this.',
    },
  ],
  pitfalls: [
    'Expecting a window function to reduce the number of rows. It never does; add `DISTINCT` or use `GROUP BY` if you want one row per group.',
    'Putting a window function in `WHERE` or `HAVING`. It’s an error; filter in an outer query.',
    'Adding `ORDER BY` inside `OVER` for an aggregate and getting a running total by accident, when you wanted the whole-partition value.',
    'Forgetting that `WHERE` runs first and changes the window’s contents. Filtering out a department changes every remaining row’s company average.',
  ],
};

/* ───────────────────────── Lesson 2: Ranking functions ───────────────────────── */
const rankingFunctions: Lesson = {
  id: 'sq-ranking-functions',
  title: 'ROW_NUMBER, RANK & DENSE_RANK',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Ranking functions number the rows in order, and the way they handle ties is what interviews are about. Then: top-N per group.',
  bigIdea: 'Ranking functions are like handing out places in a race: ROW_NUMBER gives everyone a different place, RANK lets ties share a place and skips the next, DENSE_RANK lets ties share without skipping.',
  learn: [
    'How ROW_NUMBER, RANK and DENSE_RANK differ on ties',
    'How PARTITION BY restarts the ranking in every group',
    'The top-N per group pattern: rank in a CTE, filter outside',
    'How to find the Nth-highest salary with DENSE_RANK',
    'How NTILE splits rows into equal buckets',
  ],
  visual: { type: 'custom', widget: 'WindowViz' },
  steps: [
    {
      label: 'Top 2?',
      tag: 'problem',
      title: 'The top two earners in every department',
      body:
        'Here’s a favourite interview question: “Show the two best-paid people in **each** department.” `ORDER BY salary DESC LIMIT 2` only gives the top two in the whole company. We need to number people **inside** each department, then keep numbers 1 and 2. Ranking functions do the numbering.',
      analogy: 'It’s like a school sports day: you don’t want the two fastest kids in the whole school, you want the gold and silver winner of **each** race.',
      deeper:
        '`LIMIT` applies to the whole result, so it can’t do “per group”. The standard solution:\n\n1. Number rows within each group with a ranking window function.\n2. Filter on that number in an outer query.\n\nThe ranking functions are `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`, `NTILE(n)`, plus `PERCENT_RANK()` and `CUME_DIST()`. They take no argument (except NTILE) and **require** `ORDER BY` inside `OVER` to mean anything.',
      scene: { fn: 'avg', partition: true },
    },
    {
      label: 'ROW_NUMBER',
      tag: 'concept',
      title: 'ROW_NUMBER: 1, 2, 3, never a tie',
      body:
        '`ROW_NUMBER()` gives each row the next number in order: 1, 2, 3, and so on. Watch Rohan and Priya: they both earn 120,000, a **tie**. ROW_NUMBER still gives them different numbers, because it never repeats one. Which of them comes first is basically chance, unless you add a tie-breaker.',
      analogy: 'Every runner gets a different place, even if two cross the line at exactly the same moment. The judge just picks one to go first.',
      deeper:
        '```sql\nSELECT name, salary,\n       ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_num\nFROM employees;\n-- … Rohan 120000 4 | Priya 120000 5 …   (order of the tie not guaranteed)\n```\n\nWith ties in the `ORDER BY`, the numbering among tied rows is **non-deterministic**: it can change between runs or after a plan change. Make it deterministic by adding a unique tie-breaker: `ORDER BY salary DESC, emp_id`.',
      callout: { kind: 'warn', text: 'ROW_NUMBER on tied values picks an arbitrary order. Add a unique tie-breaker such as emp_id.' },
      scene: { fn: 'row_number', partition: false },
    },
    {
      label: 'RANK',
      tag: 'concept',
      title: 'RANK: ties share, then a gap',
      body:
        '`RANK()` lets tied rows share the same number. Rohan and Priya both get the same rank. But the next person **skips** a number: two people shared one place, so one place is used up. It’s 1, 1, 3, not 1, 1, 2. In the whole company, Rohan and Priya are both 4th, and Lakshmi is 6th.',
      analogy: 'Two runners tie for silver, so both get silver. Nobody gets bronze; the next runner is fourth.',
      deeper:
        '```sql\nSELECT name, salary,\n       RANK() OVER (ORDER BY salary DESC) AS rnk\nFROM employees;\n-- Asha 1, Vikram 2, Meera 3, Rohan 4, Priya 4, Lakshmi 6, …\n-- Farhan 13, Divya 13, Tarun 15\n```\n\n`RANK` = 1 + the number of rows strictly ahead of this one. That’s why it has gaps after ties. It is the “Olympic” or competition ranking.',
      scene: { fn: 'rank', partition: false },
    },
    {
      label: 'DENSE_RANK',
      tag: 'concept',
      title: 'DENSE_RANK: ties share, no gap',
      body:
        '`DENSE_RANK()` also lets ties share a number, but the next person gets the **very next** number, with no gap: 1, 1, 2. Rohan and Priya are both 4th, and Lakshmi is 5th. Dense rank counts **different salary levels**, which makes it perfect for questions like “the 3rd-highest salary”.',
      analogy: 'Two runners tie for silver; the next runner still gets bronze. No medal is skipped.',
      deeper:
        '```sql\nSELECT name, salary,\n  ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_num,\n  RANK()       OVER (ORDER BY salary DESC) AS rnk,\n  DENSE_RANK() OVER (ORDER BY salary DESC) AS dense\nFROM employees;\n-- Rohan  120000   4  4  4\n-- Priya  120000   5  4  4\n-- Lakshmi 115000  6  6  5\n```\n\n`DENSE_RANK` = 1 + the number of **distinct** values ahead. Memorise this side-by-side; “what’s the difference between RANK and DENSE_RANK” is asked constantly.',
      callout: { kind: 'key', text: 'On a tie: ROW_NUMBER 1, 2, 3 · RANK 1, 1, 3 · DENSE_RANK 1, 1, 2.' },
      scene: { fn: 'dense_rank', partition: false },
    },
    {
      label: 'Per group',
      tag: 'technique',
      title: 'PARTITION BY restarts the count',
      body:
        'Add `PARTITION BY dept_id` and the ranking **starts again at 1** for every department. Each colour band is one department. The best-paid person in each band is number 1. Now “top 2 in each department” is easy: keep the rows numbered 1 or 2.',
      analogy: 'Every race on sports day has its own gold, silver and bronze, so place numbers start again at 1 for each race.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n       DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr\nFROM employees;\n-- Engineering: Vikram 1, Rohan 2, Priya 2, Sneha 3, Karan 4\n-- Sales:       Meera 1, Arjun 2, Divya 3, Farhan 3\n```\n\nThe partition is sorted independently; the ranking never crosses department boundaries.',
      scene: { fn: 'dense_rank', partition: true },
    },
    {
      label: 'Top-N',
      tag: 'example',
      title: 'Top-N per group: rank, then filter',
      body:
        'Here’s the full pattern. Inside a CTE, number people with `ROW_NUMBER` per department. Outside, keep `rn <= 2`. You get exactly two people per department: 8 rows. Remember, you can’t put the window function in `WHERE` directly, so the CTE is needed.',
      analogy: 'First every race hands out places, then you call only gold and silver winners onto the stage.',
      deeper:
        '```sql\nWITH ranked AS (\n  SELECT name, dept_id, salary,\n         ROW_NUMBER() OVER (PARTITION BY dept_id\n                            ORDER BY salary DESC, emp_id) AS rn\n  FROM employees WHERE dept_id IS NOT NULL\n)\nSELECT dept_id, name, salary, rn\nFROM ranked WHERE rn <= 2 ORDER BY dept_id, rn;\n-- 1 Vikram, Rohan | 2 Meera, Arjun | 3 Neha, Imran | 4 Lakshmi, Tarun\n```\n\nWith the `emp_id` tie-breaker, Rohan (id 4) beats Priya (id 5) every time. The same shape (`ROW_NUMBER() … = 1`) is how you **deduplicate** rows or pick the latest record per key.',
      scene: { fn: 'row_number', partition: true },
    },
    {
      label: 'Ties',
      tag: 'tradeoff',
      title: 'Which function? It depends on ties',
      body:
        'With `ROW_NUMBER`, top 2 is always exactly two people, and Priya is left out even though she earns the same as Rohan. Is that fair? If ties should all be included, use `RANK` or `DENSE_RANK`. Then Engineering returns three people: Vikram, Rohan and Priya. Ask the interviewer how to treat ties.',
      analogy: 'If two runners tie for silver, do you give one of them the medal at random, or let both onto the stage?',
      deeper:
        '```sql\nWITH ranked AS (\n  SELECT name, dept_id, salary,\n         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr\n  FROM employees WHERE dept_id IS NOT NULL\n)\nSELECT dept_id, name, salary FROM ranked WHERE dr <= 2;\n-- 9 rows: Engineering returns Vikram, Rohan, Priya\n```\n\n- **Exactly N rows** per group: `ROW_NUMBER` + tie-breaker.\n- **Top N positions**, ties included, possibly fewer distinct values: `RANK`.\n- **Top N distinct values**, ties included: `DENSE_RANK`.\n\nSaying this out loud is often worth as much as the query.',
      scene: { fn: 'rank', partition: true },
    },
    {
      label: 'Nth highest',
      tag: 'example',
      title: 'The Nth-highest salary',
      body:
        'Another classic: “Find the 3rd-highest salary.” `DENSE_RANK` numbers the different salary levels: 250,000 is 1, 180,000 is 2, 170,000 is 3. Keep rank 3 and the answer is 170,000. Because ties share a level, two people on 120,000 don’t push anyone down, which is what “Nth-highest salary” normally means.',
      analogy: 'You list the different winning times, fastest first, and read off the third one, no matter how many runners shared each time.',
      deeper:
        '```sql\nWITH r AS (\n  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS dr\n  FROM employees\n)\nSELECT DISTINCT salary FROM r WHERE dr = 3;\n-- 170000.00\n```\n\nAdd `PARTITION BY dept_id` for “Nth-highest per department”. The `LIMIT 1 OFFSET N-1` version needs `DISTINCT` and can’t do per-group. If no Nth value exists, this returns zero rows; wrap it as `SELECT (SELECT …) AS nth` to return NULL instead, if the question asks for that.',
      scene: { fn: 'dense_rank', partition: false },
    },
    {
      label: 'NTILE',
      tag: 'concept',
      title: 'NTILE: split into equal buckets',
      body:
        '`NTILE(4)` splits the ordered rows into 4 groups as equal as possible, numbered 1 to 4. This is how you find the top quarter of earners, called a **quartile**. With 15 people, the buckets hold 4, 4, 4 and 3. NTILE ignores ties: Rohan lands in bucket 1 and Priya in bucket 2, despite the same pay.',
      analogy: 'It’s like splitting a class, sorted by height, into four teams of nearly the same size. The tallest kids form team 1.',
      deeper:
        '```sql\nSELECT name, salary,\n       NTILE(4) OVER (ORDER BY salary DESC) AS quartile\nFROM employees;\n-- buckets of 4, 4, 4, 3; Rohan → 1, Priya → 2\n```\n\nWhen rows don’t divide evenly, the **first** buckets get one extra row. Because it splits by position, tied values can land in different buckets. For value-based percentiles use `PERCENT_RANK()`, `CUME_DIST()` or `percentile_cont(0.5) WITHIN GROUP (ORDER BY salary)` (the median).',
      scene: { fn: 'ntile', partition: false },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Number, then filter',
      body:
        'ROW_NUMBER gives unique numbers. RANK lets ties share and then skips. DENSE_RANK lets ties share without skipping. NTILE makes equal buckets. Add `PARTITION BY` to restart in every group. For top-N per group: rank inside a CTE, then filter outside.',
      deeper:
        '```sql\nWITH ranked AS (\n  SELECT d.name AS dept, e.name, e.salary,\n         RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS rnk\n  FROM employees e JOIN departments d ON d.dept_id = e.dept_id\n)\nSELECT dept, name, salary FROM ranked WHERE rnk = 1;\n-- Engineering Vikram | Sales Meera | Marketing Neha | Finance Lakshmi\n```\n\n- Ties: `1,2,3` / `1,1,3` / `1,1,2`.\n- Always give `ROW_NUMBER` a unique tie-breaker.\n- Filter in an outer query (no window functions in `WHERE`).\n- `ROW_NUMBER() … = 1` is also the go-to for deduplication and “latest row per key”.',
      scene: { fn: 'row_number', partition: true },
    },
  ],
  devNotes: [
    'Use `ROW_NUMBER() OVER (PARTITION BY key ORDER BY updated_at DESC) = 1` to keep the latest row per key, or to delete duplicates. Always include a unique tie-breaker.',
    'In Postgres, `DISTINCT ON (dept_id) … ORDER BY dept_id, salary DESC` is a compact alternative for “top 1 per group”, but it isn’t portable.',
    'An index on `(dept_id, salary DESC)` lets Postgres read rows already in window order and skip the sort for `PARTITION BY dept_id ORDER BY salary DESC`.',
    'For very large tables and a small N, a `LATERAL` join with `ORDER BY … LIMIT N` per group can beat ranking every row.',
  ],
  interview: [
    {
      q: 'What is the difference between ROW_NUMBER, RANK and DENSE_RANK?',
      a: 'All three number rows in the `ORDER BY` of the window; they differ on **ties**. `ROW_NUMBER` gives every row a unique, consecutive number, ordering tied rows arbitrarily (1, 2, 3). `RANK` gives tied rows the same number and then skips, because it is 1 + the count of rows ahead (1, 1, 3). `DENSE_RANK` gives tied rows the same number with no gaps, because it is 1 + the count of distinct values ahead (1, 1, 2). On our data Rohan and Priya both earn 120000: row numbers 4 and 5, rank 4 and 4 with Lakshmi 6, dense rank 4 and 4 with Lakshmi 5.',
    },
    {
      q: 'Return the top 2 highest-paid employees in each department.',
      a: '```sql\nWITH ranked AS (\n  SELECT e.*, ROW_NUMBER() OVER (\n           PARTITION BY dept_id ORDER BY salary DESC, emp_id) AS rn\n  FROM employees e\n  WHERE dept_id IS NOT NULL\n)\nSELECT dept_id, name, salary FROM ranked WHERE rn <= 2;\n```\n\nThen I’d clarify ties: if two people share 2nd place, should both appear? If yes, use `DENSE_RANK() <= 2` (Engineering then returns Vikram, Rohan and Priya). The filter must be in the outer query because window functions can’t appear in `WHERE`.',
    },
    {
      q: 'Find the Nth-highest salary (say N = 3).',
      a: '```sql\nSELECT DISTINCT salary\nFROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS dr\n      FROM employees) t\nWHERE dr = 3;\n```\n\nThis returns 170000 here. `DENSE_RANK` is right because “Nth-highest salary” means the Nth distinct value: the two people on 120000 shouldn’t use up two positions. `RANK` would leave gaps, so `RANK = 3` might return nothing. Alternatives: `ORDER BY salary DESC LIMIT 1 OFFSET 2` on `DISTINCT` salaries, or a correlated count `WHERE 2 = (SELECT COUNT(DISTINCT salary) FROM employees x WHERE x.salary > e.salary)`.',
    },
    {
      q: 'How would you delete duplicate customers that share an email, keeping the lowest id?',
      a: '```sql\nWITH d AS (\n  SELECT customer_id,\n         ROW_NUMBER() OVER (PARTITION BY email ORDER BY customer_id) AS rn\n  FROM customers\n  WHERE email IS NOT NULL\n)\nDELETE FROM customers c USING d\nWHERE c.customer_id = d.customer_id AND d.rn > 1;\n```\n\nHere it would remove Faisal (id 6), who shares `anil@mail.com` with Anil (id 1). In practice I’d first `SELECT` the rows with `rn > 1` to review them, check foreign keys (Faisal has an order, so the delete would fail), and then add a unique index to stop new duplicates.',
    },
  ],
  pitfalls: [
    'Using `ROW_NUMBER` without a unique tie-breaker. Tied rows can swap numbers between runs, so “top 2” changes randomly.',
    'Using `RANK` for “Nth-highest value”. Its gaps mean `RANK = 3` may return no rows; use `DENSE_RANK`.',
    'Trying to filter with `WHERE ROW_NUMBER() OVER (…) <= 2`. Window functions aren’t allowed in `WHERE`; wrap the query in a CTE.',
    'Assuming `NTILE` respects ties. It splits by position, so equal values can land in different buckets.',
  ],
};

/* ───────────────────────── Lesson 3: LAG & LEAD ───────────────────────── */
const lagLead: Lesson = {
  id: 'sq-lag-lead',
  title: 'LAG, LEAD, FIRST_VALUE & LAST_VALUE',
  minutes: 12,
  level: 'Intermediate',
  summary: 'LAG and LEAD let a row read a value from the row before or after it, which is how you compute month-over-month change and gaps between events.',
  bigIdea: 'LAG and LEAD let each row peek over its shoulder: like people in a queue, each one can look at the person just ahead or just behind.',
  learn: [
    'How LAG reads the previous row and LEAD reads the next one',
    'How to compute month-over-month change and percentage growth',
    'How PARTITION BY keeps each customer’s rows separate',
    'How offsets and default values work',
    'How FIRST_VALUE works, and why LAST_VALUE surprises people',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'MoM?',
      tag: 'problem',
      title: 'Did revenue go up or down?',
      body:
        'Here is revenue per month, without cancelled orders. The boss asks: “How did each month compare with the month before?” To answer, each row needs to see the **previous** row’s revenue. Normal SQL looks at one row at a time, and rows can’t see each other. We need a way to peek at a neighbour.',
      analogy: 'It’s like a row of runners where each one wants to know the time of the runner just ahead, but they can only see their own stopwatch.',
      deeper:
        '```sql\nWITH monthly AS (\n  SELECT date_trunc(\'month\', o.order_date)::date AS month,\n         SUM(i.quantity * i.unit_price) AS revenue\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY 1)\nSELECT month, revenue FROM monthly ORDER BY month;\n-- Jan 69200 | Feb 30000 | Mar 75600 | Apr 36360 | May 94480\n```\n\nThe old way was a self-join on `m2.month = m1.month + INTERVAL \'1 month\'`, which is verbose and breaks when a month is missing. **Offset window functions** do it directly.',
      scene: { sql: MONTHLY + 'SELECT month, revenue FROM monthly ORDER BY month;' },
    },
    {
      label: 'LAG',
      tag: 'concept',
      title: 'LAG looks at the previous row',
      body:
        '`LAG(revenue) OVER (ORDER BY month)` means: sort the rows by month, then give me the revenue from the row **just before** this one. February’s row now shows January’s 69,200 beside it. January has no month before it, so it gets an empty value: NULL.',
      analogy: 'Each runner turns around and reads the stopwatch of the runner right behind them in the line.',
      deeper:
        '```sql\nSELECT month, revenue,\n       LAG(revenue) OVER (ORDER BY month) AS prev_month\nFROM monthly ORDER BY month;\n-- 2024-01-01 69200 NULL\n-- 2024-02-01 30000 69200\n```\n\n`LAG(expr [, offset [, default]])` returns `expr` from the row `offset` rows **before** the current row (default 1) in the window’s order, or `default` (NULL) if there is none. It ignores the frame clause: it always works on the whole partition. `ORDER BY` inside `OVER` is essential; without it, “previous” is meaningless.',
      callout: { kind: 'key', text: 'LAG = the row before. LEAD = the row after. Both need ORDER BY inside OVER.' },
      scene: { sql: MONTHLY + 'SELECT month, revenue,\n       LAG(revenue) OVER (ORDER BY month) AS prev_month\nFROM monthly ORDER BY month;' },
    },
    {
      label: 'Change',
      tag: 'example',
      title: 'Month-over-month change and growth',
      body:
        'With last month on the same row, maths is easy. `change` is this month minus last month. `pct` is the growth as a percentage. February fell by 56.6%. March bounced back up by 152.0%. May grew by 159.8%, the best jump. January’s change is NULL: there is nothing to compare it with.',
      analogy: 'Now each runner can say “I was 3 seconds faster than the person behind me”.',
      deeper:
        '```sql\nSELECT month, revenue,\n  revenue - LAG(revenue) OVER (ORDER BY month) AS change,\n  ROUND(100.0 * (revenue / LAG(revenue) OVER (ORDER BY month) - 1), 1) AS pct\nFROM monthly ORDER BY month;\n-- Feb -39200 -56.6 | Mar 45600 152.0 | Apr -39240 -51.9 | May 58120 159.8\n```\n\nGuard against division by zero with `NULLIF(LAG(revenue) OVER (…), 0)`. If a month has no orders at all, it won’t appear in `monthly`, and LAG will compare with two months ago. Fix that by generating every month with `generate_series` and LEFT JOINing.',
      scene: { sql: MONTHLY + 'SELECT month, revenue, revenue - LAG(revenue) OVER (ORDER BY month) AS change,\n  ROUND(100.0 * (revenue / LAG(revenue) OVER (ORDER BY month) - 1), 1) AS pct\nFROM monthly ORDER BY month;' },
    },
    {
      label: 'LEAD',
      tag: 'concept',
      title: 'LEAD looks at the next row, per customer',
      body:
        '`LEAD` is the mirror of LAG: it reads the row **after**. Here we add `PARTITION BY customer_id`, so each customer’s orders form their own little line. For each order, we see the date of that customer’s **next** order. Each customer’s last order shows NULL, since there isn’t a next one yet.',
      analogy: 'Now there are several queues, one per customer. Each person looks at the next person in **their own** queue, never a stranger’s.',
      deeper:
        '```sql\nSELECT customer_id, order_id, order_date,\n       LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS next_order\nFROM orders ORDER BY customer_id, order_date;\n-- 1 101 2024-01-10 2024-02-14\n-- 1 103 2024-02-14 2024-04-02\n-- 1 108 2024-04-02 NULL\n```\n\n`PARTITION BY` stops LAG and LEAD from leaking across groups: customer 2’s first order never “sees” customer 1’s last order. Forgetting it is the most common LAG bug.',
      scene: { sql: 'SELECT customer_id, order_id, order_date,\n       LEAD(order_date) OVER (PARTITION BY customer_id\n                              ORDER BY order_date) AS next_order\nFROM orders\nORDER BY customer_id, order_date;' },
    },
    {
      label: 'Days since',
      tag: 'example',
      title: 'Days since the last order',
      body:
        'Subtract the previous order date from this order date, and you get the **days since the last order**. Chetan ordered again after just 14 days. Bela waited 81 days between her two orders. Each customer’s first order shows NULL. Shops use this to spot customers who are drifting away.',
      analogy: 'Like checking how many days passed between each of your visits to the dentist.',
      deeper:
        '```sql\nSELECT customer_id, order_date,\n       order_date - LAG(order_date) OVER (\n         PARTITION BY customer_id ORDER BY order_date) AS days_since_last\nFROM orders ORDER BY customer_id, order_date;\n-- 1: NULL, 35, 48 | 2: NULL, 81 | 3: NULL, 14, 75 | 5: NULL, 34\n```\n\nIn Postgres, `date - date` returns an integer number of days. MySQL: `DATEDIFF(order_date, LAG(order_date) OVER (…))`; SQL Server: `DATEDIFF(day, LAG(order_date) OVER (…), order_date)`. Average gap per customer is then just `AVG(days_since_last)` in an outer query.',
      scene: { sql: 'SELECT customer_id, order_date,\n       order_date - LAG(order_date) OVER (\n         PARTITION BY customer_id ORDER BY order_date) AS days_since_last\nFROM orders\nORDER BY customer_id, order_date;' },
    },
    {
      label: 'Offset',
      tag: 'technique',
      title: 'Look further back, and fill the blanks',
      body:
        'LAG and LEAD take two extra settings. The **offset** says how many rows to jump: `LAG(order_id, 2)` looks two rows back. The **default** replaces the empty value: `LAG(order_id, 1, 0)` shows 0 instead of NULL for the first row. `LEAD(order_id, 1, -1)` shows -1 on the last row.',
      analogy: 'Instead of looking at the runner right behind you, you look two places back. If nobody is there, you write “none” rather than leaving a blank.',
      deeper:
        '```sql\nSELECT order_id, order_date,\n       LAG(order_id, 1, 0)   OVER (ORDER BY order_date) AS prev_id,\n       LAG(order_id, 2)      OVER (ORDER BY order_date) AS two_back,\n       LEAD(order_id, 1, -1) OVER (ORDER BY order_date) AS next_id\nFROM orders ORDER BY order_date;\n-- 101: prev 0, two_back NULL, next 102 … 112: next -1\n```\n\nThe default must be type-compatible with the expression. Year-over-year on monthly data is `LAG(revenue, 12)`. SQL Server and Oracle also support `IGNORE NULLS` for LAG; Postgres doesn’t (up to 16).',
      scene: { sql: 'SELECT order_id, order_date,\n       LAG(order_id, 1, 0)   OVER (ORDER BY order_date) AS prev_id,\n       LAG(order_id, 2)      OVER (ORDER BY order_date) AS two_back,\n       LEAD(order_id, 1, -1) OVER (ORDER BY order_date) AS next_id\nFROM orders\nORDER BY order_date;' },
    },
    {
      label: 'FIRST_VALUE',
      tag: 'concept',
      title: 'FIRST_VALUE: the first row of the group',
      body:
        '`FIRST_VALUE(name)` gives the value from the **first** row of the window. Sort each department by salary, highest first, and the first row is the top earner. So every Engineering row shows “Vikram Iyer”, and every Sales row shows “Meera Nair”. Handy for comparing everyone with the leader.',
      analogy: 'Everyone in the queue looks to the very front and reads the name of whoever is first in line.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n       FIRST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC) AS top_earner\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, salary DESC;\n```\n\nUnlike LAG/LEAD, `FIRST_VALUE`, `LAST_VALUE` and `NTH_VALUE(expr, n)` **do** respect the window **frame**. `FIRST_VALUE` works with the default frame because the frame always starts at the partition’s first row. Its mirror, `LAST_VALUE`, is where things go wrong…',
      scene: { sql: 'SELECT name, dept_id, salary,\n       FIRST_VALUE(name) OVER (PARTITION BY dept_id\n                               ORDER BY salary DESC) AS top_earner\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, salary DESC;' },
    },
    {
      label: 'LAST_VALUE',
      tag: 'problem',
      title: 'LAST_VALUE gives a strange answer',
      body:
        'We want the **lowest** earner in each department, so we try `LAST_VALUE`. But look: Vikram’s row says the lowest earner is… Vikram! Most rows just show themselves. Rohan’s row shows Priya, his tie. Why? By default the window only reaches **up to the current row**, not the end of the group.',
      analogy: 'Each person was told to read the name of the last person in line, but they can only see as far as themselves. So they read their own name tag.',
      deeper:
        '```sql\nSELECT name, salary,\n       LAST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC) AS lowest_paid\nFROM employees WHERE dept_id IS NOT NULL;\n-- Vikram → Vikram, Rohan → Priya, Priya → Priya, Karan → Karan …\n```\n\nWith `ORDER BY` in `OVER`, the default frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. The frame ends at the current row **and its peers** (ties), so `LAST_VALUE` returns the current row, or the last of its ties. Fix: `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`, or use `FIRST_VALUE` with the order reversed. Frames are the next lesson.',
      callout: { kind: 'warn', text: 'LAST_VALUE with the default frame returns the current row. Extend the frame to UNBOUNDED FOLLOWING.' },
      scene: { sql: 'SELECT name, dept_id, salary,\n       LAST_VALUE(name) OVER (PARTITION BY dept_id\n                              ORDER BY salary DESC) AS lowest_paid\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, salary DESC;' },
    },
    {
      label: 'Login gaps',
      tag: 'example',
      title: 'Spot breaks in a login streak',
      body:
        'Let’s look at each user’s logins. The gap from the previous login tells a story. A gap of 1 means “the very next day”, so the streak continues. Anything bigger means the streak broke. User 1 logs in on 1, 2 and 3 May, misses 4 May (a gap of 2), then comes back.',
      analogy: 'Like a chain of stickers on a calendar: a gap of one day keeps the chain going, a bigger gap breaks it.',
      deeper:
        '```sql\nSELECT user_id, login_date,\n       login_date - LAG(login_date) OVER (\n         PARTITION BY user_id ORDER BY login_date) AS gap_days\nFROM logins ORDER BY user_id, login_date;\n-- user 1: NULL, 1, 1, 2, 1 | user 2: NULL, 3 | user 3: NULL, 1, 1, 1 | user 5: NULL, 7\n```\n\nThis is step one of **gaps and islands**: flag `gap_days IS DISTINCT FROM 1` as a new streak, then a running `SUM` of those flags numbers the streaks. Another classic trick: `login_date - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date)` is constant within a streak. User 3 has the longest streak: 4 days.',
      scene: { sql: 'SELECT user_id, login_date,\n       login_date - LAG(login_date) OVER (\n         PARTITION BY user_id ORDER BY login_date) AS gap_days\nFROM logins\nORDER BY user_id, login_date;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Peek at your neighbours',
      body:
        '`LAG` reads the row before, `LEAD` the row after. Both need `ORDER BY`, and usually `PARTITION BY` to stay inside one group. They can jump several rows and fill blanks with a default. `FIRST_VALUE` reads the first row of the group. Watch out: `LAST_VALUE` needs a wider frame.',
      deeper:
        '```sql\nSELECT customer_id, order_date,\n  FIRST_VALUE(order_date) OVER w AS first_order,\n  order_date - FIRST_VALUE(order_date) OVER w AS days_since_first\nFROM orders\nWINDOW w AS (PARTITION BY customer_id ORDER BY order_date)\nORDER BY customer_id, order_date;\n-- Chetan (3): 0, 14, 89\n```\n\n- `LAG/LEAD(expr, offset, default)` ignore frames.\n- `FIRST_VALUE/LAST_VALUE/NTH_VALUE` respect frames.\n- Missing periods: fill them with `generate_series` before using LAG.\n- Typical uses: MoM / YoY growth, time between events, churn, sessionisation, streaks.',
      scene: { sql: 'SELECT customer_id, order_date,\n  FIRST_VALUE(order_date) OVER w AS first_order,\n  order_date - FIRST_VALUE(order_date) OVER w AS days_since_first\nFROM orders\nWINDOW w AS (PARTITION BY customer_id ORDER BY order_date)\nORDER BY customer_id, order_date;' },
    },
  ],
  devNotes: [
    'Always pair LAG/LEAD with `PARTITION BY` when the data has several entities (customers, users, devices), or values leak across entities.',
    'Fill missing periods (a date spine from `generate_series` or a calendar table) before computing period-over-period changes, or LAG compares with the wrong period.',
    'Use `NULLIF(LAG(x) OVER (…), 0)` as the divisor for growth percentages to avoid division-by-zero errors.',
    'For “latest value per key”, prefer `ROW_NUMBER() … = 1` or `FIRST_VALUE` with `ORDER BY … DESC` over `LAST_VALUE`, which needs an explicit frame.',
  ],
  interview: [
    {
      q: 'Compute month-over-month revenue growth.',
      a: '```sql\nWITH monthly AS (\n  SELECT date_trunc(\'month\', o.order_date) AS month,\n         SUM(i.quantity * i.unit_price) AS revenue\n  FROM orders o JOIN order_items i USING (order_id)\n  WHERE o.status <> \'cancelled\'\n  GROUP BY 1\n)\nSELECT month, revenue,\n       revenue - LAG(revenue) OVER (ORDER BY month) AS change,\n       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))\n             / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 1) AS pct\nFROM monthly ORDER BY month;\n```\n\nI’d mention two edge cases: months with no sales must be generated (`generate_series`) or LAG skips them, and `NULLIF` avoids dividing by zero.',
    },
    {
      q: 'For each customer, how many days passed between consecutive orders?',
      a: '```sql\nSELECT customer_id, order_date,\n       order_date - LAG(order_date) OVER (\n         PARTITION BY customer_id ORDER BY order_date) AS days_since_last\nFROM orders;\n```\n\n`PARTITION BY customer_id` makes LAG look only at that customer’s previous order; the first order per customer is NULL. In Postgres `date - date` gives days; MySQL uses `DATEDIFF(a, b)`, SQL Server `DATEDIFF(day, b, a)`. On this data Bela’s gap is 81 days and Chetan’s shortest is 14.',
    },
    {
      q: 'Why does LAST_VALUE often return the current row’s value?',
      a: 'Because of the **default frame**. When `OVER` contains `ORDER BY`, the frame defaults to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`: it ends at the current row (plus any rows tied with it). `LAST_VALUE` returns the last row **of the frame**, which is the current row or its last peer, not the last row of the partition. Fix it with an explicit frame, `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`, or flip the sort and use `FIRST_VALUE`. LAG and LEAD are not affected, because they ignore the frame.',
    },
  ],
  pitfalls: [
    'Forgetting `PARTITION BY`, so the first order of one customer is compared with the last order of another.',
    'Computing period-over-period change on data with missing periods. LAG compares with the previous *row*, not the previous *month*.',
    'Using `LAST_VALUE` with the default frame and getting the current row back.',
    'Dividing by `LAG(x)` without `NULLIF(…, 0)`, which errors when the previous value is zero.',
  ],
};

/* ───────────────────────── Lesson 4: Frames & running totals ───────────────────────── */
const framesRunningTotals: Lesson = {
  id: 'sq-frames-running-totals',
  title: 'Frames: Running Totals & Moving Averages',
  minutes: 14,
  level: 'Advanced',
  summary: 'A frame decides exactly which rows around the current row a window function looks at, which gives you running totals, moving averages and rolling sums.',
  bigIdea: 'A frame is like a magnifying glass sliding down a list: at each row, the function only sees the rows under the glass.',
  learn: [
    'How SUM … OVER (ORDER BY …) makes a running total',
    'How ROWS BETWEEN n PRECEDING AND CURRENT ROW makes a moving average',
    'The difference between ROWS and RANGE when values tie',
    'The default frame, and why it trips up LAST_VALUE',
    'How the WINDOW clause names a window so you can reuse it',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Running?',
      tag: 'problem',
      title: 'How much have we earned so far?',
      body:
        'Here is every non-cancelled order with its total, in date order. The finance team asks: “After each order, what was our total revenue **so far**?” That’s a **running total**: each row adds its own amount to everything before it. By hand you’d keep a tally on paper. SQL can keep that tally for us.',
      analogy: 'It’s like a piggy bank: after each coin you drop in, you write down how much is inside now.',
      deeper:
        '```sql\nWITH t AS (\n  SELECT o.order_id, o.order_date, SUM(i.quantity * i.unit_price) AS total\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY o.order_id, o.order_date)\nSELECT order_date, total FROM t ORDER BY order_date;\n-- 11 orders, from 2024-01-10 (68000) to 2024-05-19 (80000)\n```\n\nThe pre-window answer was a correlated subquery (`SELECT SUM(total) FROM t t2 WHERE t2.order_date <= t.order_date`), which is O(n²). A window function does it in one sorted pass.',
      scene: { sql: ORDER_TOTALS + 'SELECT order_date, total FROM t ORDER BY order_date;' },
    },
    {
      label: 'Running',
      tag: 'concept',
      title: 'A running total with SUM … OVER (ORDER BY)',
      body:
        '`SUM(total) OVER (ORDER BY order_date)` adds up all rows from the first one down to the current one. After the first order: 68,000. After the second: 69,200. By the last order, the running total is 305,640, the full revenue. Each row’s number is the piggy bank’s total at that moment.',
      analogy: 'The magnifying glass starts at the top of the list and stretches down to your row. You add up everything under it.',
      deeper:
        '```sql\nSELECT order_date, total,\n       SUM(total) OVER (ORDER BY order_date) AS running_total\nFROM t ORDER BY order_date;\n-- 68000 → 69200 → 99200 → … → 305640\n```\n\nThe rows a window function sees for the current row are its **frame**. With `ORDER BY` and no frame clause, the frame is “partition start … current row (and its ties)”. That’s why a plain `SUM … OVER (ORDER BY …)` is already a running total.',
      callout: { kind: 'key', text: 'Running total = SUM(x) OVER (ORDER BY time). Add PARTITION BY to restart it for each group.' },
      scene: { sql: ORDER_TOTALS + 'SELECT order_date, total,\n       SUM(total) OVER (ORDER BY order_date) AS running_total\nFROM t ORDER BY order_date;' },
    },
    {
      label: 'ROWS',
      tag: 'concept',
      title: 'Spelling out the frame',
      body:
        'We can write the frame out in full: `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. In plain words: “from the very first row up to this row”. **Preceding** means rows before, **following** means rows after, and **unbounded** means all the way to the edge. Same answers as before, but now nothing is hidden.',
      analogy: 'You tell the magnifying glass exactly where to start and stop: “from the top of the page down to my finger”.',
      deeper:
        '```sql\nSUM(total) OVER (ORDER BY order_date\n                 ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)\n```\n\nFrame syntax: `{ROWS | RANGE | GROUPS} BETWEEN start AND end`, where start/end is one of `UNBOUNDED PRECEDING`, `n PRECEDING`, `CURRENT ROW`, `n FOLLOWING`, `UNBOUNDED FOLLOWING`. The short form `ROWS UNBOUNDED PRECEDING` means “… AND CURRENT ROW”. Writing the frame explicitly is good practice: it documents intent, and `ROWS` is often slightly faster than the default `RANGE`.',
      scene: { sql: ORDER_TOTALS + 'SELECT order_date, total,\n  SUM(total) OVER (ORDER BY order_date\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total\nFROM t ORDER BY order_date;' },
    },
    {
      label: 'Moving avg',
      tag: 'technique',
      title: 'A moving average of the last 3 orders',
      body:
        'Now make the glass small: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` covers just **three** rows: two before plus this one. `AVG` over that gives a **moving average**, which smooths out big jumps. The first two rows have fewer neighbours, so they average just 1 or 2 orders. The third row averages the first three: 33,067.',
      analogy: 'The magnifying glass is now only three lines tall, and it slides down the page one line at a time.',
      deeper:
        '```sql\nSELECT order_date, total,\n  ROUND(AVG(total) OVER (ORDER BY order_date\n        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS moving_avg_3\nFROM t ORDER BY order_date;\n-- 68000, 34600, 33067, 12600, 14533, 25200, …\n```\n\nAt the start the frame is cut off by the partition edge, so early values average fewer rows. If you need full windows only, filter where `COUNT(*) OVER (same frame) = 3`. Centred averages use `1 PRECEDING AND 1 FOLLOWING`. Note this is “last 3 **rows**”, not “last 3 **days**”: see `RANGE` with an interval below.',
      scene: { sql: ORDER_TOTALS + 'SELECT order_date, total,\n  ROUND(AVG(total) OVER (ORDER BY order_date\n        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS moving_avg_3\nFROM t ORDER BY order_date;' },
    },
    {
      label: 'ROWS vs RANGE',
      tag: 'tradeoff',
      title: 'ROWS vs RANGE: what about ties?',
      body:
        'Sort Engineering and Sales by salary. Divya and Farhan both earn 65,000. With `ROWS`, the frame stops exactly at the current row, so the first of them shows 65,000 and the second 130,000. With `RANGE`, tied rows count as **one step**, so both get 130,000. Same with Rohan and Priya at 120,000.',
      analogy: 'ROWS moves the glass one line at a time. RANGE moves it one *value* at a time, so lines with the same value are always seen together.',
      deeper:
        '```sql\nSELECT name, salary,\n  SUM(salary) OVER (ORDER BY salary ROWS  BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS rows_total,\n  SUM(salary) OVER (ORDER BY salary RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS range_total\nFROM employees WHERE dept_id IN (1, 2) ORDER BY salary;\n-- Divya 65000 | 65000 | 130000\n-- Farhan 65000 | 130000 | 130000\n```\n\n- **ROWS**: physical rows; ties get different values (and which tie comes first is arbitrary).\n- **RANGE**: logical; all **peers** (equal `ORDER BY` values) are in or out together.\n- **GROUPS** (Postgres 11+): counts peer groups, e.g. `1 PRECEDING` = the previous distinct value.',
      callout: { kind: 'warn', text: 'With duplicate ORDER BY values, the default RANGE frame gives tied rows the same running total. Use ROWS plus a tie-breaker for a true row-by-row total.' },
      scene: { sql: 'SELECT name, salary,\n  SUM(salary) OVER (ORDER BY salary\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS rows_total,\n  SUM(salary) OVER (ORDER BY salary\n    RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS range_total\nFROM employees WHERE dept_id IN (1, 2)\nORDER BY salary;' },
    },
    {
      label: 'Default',
      tag: 'concept',
      title: 'The default frame depends on ORDER BY',
      body:
        'If you don’t write a frame, SQL picks one. With **no** `ORDER BY` inside `OVER`, the frame is the whole group: every Sales row shows the full 410,000. **With** `ORDER BY`, the frame is “from the start up to this row, plus ties”, a running total. That’s why Divya and Farhan both show 130,000.',
      analogy: 'With no instructions, the magnifying glass covers the whole page. Once you give it an order, it starts at the top and stops at your line.',
      deeper:
        '```sql\nSELECT name, salary,\n       SUM(salary) OVER ()                 AS whole,\n       SUM(salary) OVER (ORDER BY salary)  AS default_ordered\nFROM employees WHERE dept_id = 2 ORDER BY salary;\n-- Divya 65000 410000 130000 | Farhan 65000 410000 130000\n-- Arjun 110000 410000 240000 | Meera 170000 410000 410000\n```\n\nDefaults (SQL standard, Postgres, SQL Server, MySQL):\n\n- no `ORDER BY` → `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` (whole partition);\n- with `ORDER BY` → `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.',
      scene: { sql: 'SELECT name, salary,\n       SUM(salary) OVER ()                AS whole,\n       SUM(salary) OVER (ORDER BY salary) AS default_ordered\nFROM employees WHERE dept_id = 2\nORDER BY salary;' },
    },
    {
      label: 'LAST_VALUE fix',
      tag: 'technique',
      title: 'Fixing LAST_VALUE with a full frame',
      body:
        'Remember the LAST_VALUE surprise? The default frame stopped at the current row. Now we stretch it to the end of the group: `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`. Every Engineering row now correctly shows Karan Mehta, the lowest earner, and every Marketing row shows Imran Khan.',
      analogy: 'We make the magnifying glass cover the whole page, so everyone can finally read the last name in the list.',
      deeper:
        '```sql\nSELECT name, dept_id, salary,\n  LAST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC\n    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS lowest_paid\nFROM employees WHERE dept_id IS NOT NULL ORDER BY dept_id, salary DESC;\n-- Engineering → Karan Mehta | Sales → Farhan Ali | Marketing → Imran Khan | Finance → Tarun Gupta\n```\n\nSales has a tie at the bottom (Divya and Farhan, both 65000), so which name is “last” depends on the arbitrary order of ties. Add a tie-breaker to make it stable. Simpler alternative: `FIRST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary ASC)`.',
      scene: { sql: 'SELECT name, dept_id, salary,\n  LAST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC\n    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS lowest_paid\nFROM employees WHERE dept_id IS NOT NULL\nORDER BY dept_id, salary DESC;' },
    },
    {
      label: '30 days',
      tag: 'example',
      title: 'Rolling 30 days with RANGE and an interval',
      body:
        '“Last 3 rows” isn’t the same as “last 30 days”: orders don’t come at even times. `RANGE` can use an **interval**: `RANGE BETWEEN INTERVAL \'30 days\' PRECEDING AND CURRENT ROW` adds up every order within 30 days before this one. On 15 April, the last 30 days brought in 102,360.',
      analogy: 'Now the magnifying glass is measured in days, not lines. It always covers exactly one month of calendar, however many orders fit inside.',
      deeper:
        '```sql\nSELECT order_date, total,\n  SUM(total) OVER (ORDER BY order_date\n    RANGE BETWEEN INTERVAL \'30 days\' PRECEDING AND CURRENT ROW) AS last_30_days\nFROM t ORDER BY order_date;\n-- 2024-04-15 15000 102360 (orders of 18 Mar, 30 Mar, 2 Apr, 15 Apr)\n```\n\n`RANGE` with an offset needs exactly one `ORDER BY` column of a numeric, date or timestamp type (Postgres 11+, MySQL 8; SQL Server does **not** support offsets in `RANGE`, so you’d use a correlated subquery or a date spine). This is how “rolling 7-day active users” or “30-day revenue” is computed.',
      scene: { sql: ORDER_TOTALS + 'SELECT order_date, total, SUM(total) OVER (ORDER BY order_date\n  RANGE BETWEEN INTERVAL \'30 days\' PRECEDING AND CURRENT ROW) AS last_30_days\nFROM t ORDER BY order_date;' },
    },
    {
      label: 'WINDOW',
      tag: 'technique',
      title: 'Name a window once with WINDOW',
      body:
        'Writing the same `OVER (…)` three times is long and easy to get wrong. The `WINDOW` clause lets you **name** a window once, at the bottom, and then say `OVER w`. Here three functions share the window `w`: a running total, a running average and a running count of Engineering hires.',
      analogy: 'Instead of describing the magnifying glass every time, you give it a name, “glass w”, and just say “use glass w”.',
      deeper:
        '```sql\nSELECT name, salary,\n  SUM(salary)        OVER w AS running_total,\n  ROUND(AVG(salary) OVER w) AS running_avg,\n  COUNT(*)           OVER w AS n\nFROM employees WHERE dept_id = 1\nWINDOW w AS (ORDER BY hire_date ROWS UNBOUNDED PRECEDING)\nORDER BY hire_date;\n-- Vikram 180000 180000 1 … Sneha 605000 121000 5\n```\n\n`WINDOW` goes after `HAVING` and before `ORDER BY`. A named window can be extended: `OVER (w ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` (only if `w` has no frame itself). Supported by Postgres, MySQL 8 and SQL Server 2022; not by older SQL Server.',
      scene: { sql: 'SELECT name, salary,\n  SUM(salary)        OVER w AS running_total,\n  ROUND(AVG(salary) OVER w) AS running_avg,\n  COUNT(*)           OVER w AS n\nFROM employees WHERE dept_id = 1\nWINDOW w AS (ORDER BY hire_date ROWS UNBOUNDED PRECEDING)\nORDER BY hire_date;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Choose your frame on purpose',
      body:
        'A frame picks which rows the function sees. `ROWS` counts lines, `RANGE` counts values (ties together, or time intervals). The default with `ORDER BY` runs from the start to the current row. Add `PARTITION BY` to restart per group, like this lifetime spend per customer: Anil reaches 116,360.',
      deeper:
        '```sql\nWITH t AS (SELECT o.customer_id, o.order_date, SUM(i.quantity * i.unit_price) AS total\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY o.order_id, o.customer_id, o.order_date)\nSELECT customer_id, order_date, total,\n  SUM(total) OVER (PARTITION BY customer_id ORDER BY order_date) AS lifetime_spend\nFROM t ORDER BY customer_id, order_date;\n-- customer 1: 68000 → 98000 → 116360\n```\n\n- Running total: `SUM … OVER (ORDER BY t ROWS UNBOUNDED PRECEDING)`.\n- Moving average: `ROWS BETWEEN n-1 PRECEDING AND CURRENT ROW`.\n- Time-based: `RANGE BETWEEN INTERVAL … PRECEDING AND CURRENT ROW`.\n- `LAST_VALUE`/`NTH_VALUE`: extend to `UNBOUNDED FOLLOWING`.',
      scene: { sql: 'WITH t AS (SELECT o.customer_id, o.order_date, SUM(i.quantity * i.unit_price) AS total\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY o.order_id, o.customer_id, o.order_date)\nSELECT customer_id, order_date, total,\n  SUM(total) OVER (PARTITION BY customer_id ORDER BY order_date) AS lifetime_spend\nFROM t ORDER BY customer_id, order_date;' },
    },
  ],
  devNotes: [
    'Write frames explicitly (`ROWS BETWEEN …`) in production queries. It documents intent and avoids the RANGE-peers surprise when the ORDER BY column has duplicates.',
    'Give running totals a unique ordering (`ORDER BY order_date, order_id`), or rows with the same timestamp get arbitrary or identical cumulative values.',
    'Use `RANGE BETWEEN INTERVAL … PRECEDING` for time-based rolling metrics in Postgres and MySQL 8; in SQL Server, join to a date spine or use a correlated subquery.',
    'Name shared windows with the `WINDOW` clause. Functions with identical windows are computed in a single sort-and-scan.',
  ],
  interview: [
    {
      q: 'Write a running total of revenue by order date.',
      a: '```sql\nWITH t AS (\n  SELECT o.order_id, o.order_date, SUM(i.quantity * i.unit_price) AS total\n  FROM orders o JOIN order_items i USING (order_id)\n  WHERE o.status <> \'cancelled\'\n  GROUP BY o.order_id, o.order_date\n)\nSELECT order_date, total,\n       SUM(total) OVER (ORDER BY order_date, order_id\n                        ROWS UNBOUNDED PRECEDING) AS running_total\nFROM t;\n```\n\nI add `order_id` as a tie-breaker and use `ROWS` so two orders on the same day get distinct cumulative values. With the default `RANGE`, same-day orders would share one total. For a per-customer running total, add `PARTITION BY customer_id`.',
    },
    {
      q: 'What is the difference between ROWS and RANGE in a window frame?',
      a: '`ROWS` defines the frame in **physical rows**: `2 PRECEDING` means exactly the two rows before. `RANGE` defines it by **value**: rows whose `ORDER BY` value is within the offset, and the current row includes all its **peers** (ties). So with duplicate values, `RANGE … CURRENT ROW` includes all tied rows, and tied rows get the same running total; `ROWS` gives them different totals. `RANGE` also allows value offsets such as `INTERVAL \'7 days\' PRECEDING`, which is perfect for time-based rolling windows. Postgres also has `GROUPS`, which counts peer groups.',
    },
    {
      q: 'Compute a 3-order moving average, and explain the default frame.',
      a: '```sql\nSELECT order_date, total,\n       AVG(total) OVER (ORDER BY order_date\n                        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS ma3\nFROM t;\n```\n\nThe frame covers the current row and the two before it; the first two rows average over 1 and 2 rows because the frame is clipped at the partition start. Without a frame clause, the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` when there is an `ORDER BY` (a cumulative average), and the whole partition when there isn’t. That default is also why `LAST_VALUE` usually returns the current row.',
    },
  ],
  pitfalls: [
    'Relying on the default `RANGE` frame when the ORDER BY column has duplicates. Tied rows share a running total, which looks like a bug in reports.',
    'Using `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` for a “7-day” average when some days have no rows or several rows. That is 7 rows, not 7 days.',
    'Forgetting to extend the frame for `LAST_VALUE`/`NTH_VALUE`, so they only see rows up to the current one.',
    'Expecting `RANGE` with an interval to work in SQL Server. It doesn’t support value offsets in RANGE frames.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sq-window',
  num: 6,
  title: 'Window Functions',
  blurb: 'Group numbers on every row, rankings and top-N per group, peeking at neighbouring rows, and running totals with frames.',
  lessons: [windowBasics, rankingFunctions, lagLead, framesRunningTotals],
  quiz: [
    {
      q: 'Salaries in descending order are 180, 120, 120, 115. What does `DENSE_RANK() OVER (ORDER BY salary DESC)` give?',
      options: ['1, 2, 3, 4', '1, 2, 2, 4', '1, 2, 2, 3', '1, 1, 2, 3'],
      answer: 2,
      explain: 'DENSE_RANK gives ties the same number and doesn’t skip: 1, 2, 2, 3. RANK would give 1, 2, 2, 4 and ROW_NUMBER 1, 2, 3, 4.',
    },
    {
      q: 'What is the key difference between `GROUP BY dept_id` and `AVG(salary) OVER (PARTITION BY dept_id)`?',
      options: [
        'PARTITION BY is faster but gives approximate averages',
        'GROUP BY returns one row per department; the window version keeps every employee row',
        'PARTITION BY ignores NULL dept_id values',
        'There is no difference in the result',
      ],
      answer: 1,
      explain: 'GROUP BY collapses each group to one row. A window function returns a value for every input row, so all 15 employees remain.',
    },
    {
      q: 'You need exactly two employees per department, even when salaries tie. Which pattern fits?',
      options: [
        '`ORDER BY salary DESC LIMIT 2`',
        '`WHERE DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) <= 2`',
        'A CTE with `RANK()` per department, then `WHERE rnk <= 2`',
        'A CTE with `ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, emp_id)`, then `WHERE rn <= 2`',
      ],
      answer: 3,
      explain: 'ROW_NUMBER never repeats, so it gives exactly two rows per group; the tie-breaker makes it deterministic. LIMIT isn’t per group, a window in WHERE is an error, and RANK can return more than two.',
    },
    {
      q: 'What does `LAST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC)` return on most rows?',
      options: [
        'The current row’s name (or its last tie)',
        'The lowest-paid name in the department',
        'The highest-paid name in the department',
        'NULL',
      ],
      answer: 0,
      explain: 'With ORDER BY, the default frame ends at the current row and its peers, so the “last” row of the frame is the current one. Extend to UNBOUNDED FOLLOWING to fix it.',
    },
    {
      q: 'Which query computes each customer’s days since their previous order?',
      options: [
        '`order_date - LAG(order_date) OVER (ORDER BY order_date)`',
        '`order_date - LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)`',
        '`order_date - LEAD(order_date) OVER (PARTITION BY customer_id)`',
        '`order_date - MIN(order_date) OVER (PARTITION BY customer_id)`',
      ],
      answer: 1,
      explain: 'LAG with PARTITION BY customer_id and ORDER BY order_date reads the same customer’s previous order. Without PARTITION BY it compares across customers; MIN gives days since the first order.',
    },
    {
      q: 'Salaries ordered ascending are 65000, 65000, 90000. What does `SUM(salary) OVER (ORDER BY salary)` show on the first row?',
      options: ['65000', '220000', '130000', 'NULL'],
      answer: 2,
      explain: 'The default frame is RANGE … CURRENT ROW, which includes all peers. Both 65000 rows are in the frame, so each shows 130000. ROWS would give 65000.',
    },
    {
      q: 'Why does `SELECT name FROM employees WHERE salary > AVG(salary) OVER (PARTITION BY dept_id)` fail?',
      options: [
        'AVG can’t be used as a window function',
        'PARTITION BY needs an ORDER BY',
        'Window functions are computed after WHERE, so they aren’t allowed there',
        'salary must appear in a GROUP BY',
      ],
      answer: 2,
      explain: 'WHERE runs before window functions exist. Compute the window in a CTE or subquery and filter in the outer query.',
    },
  ],
};

export default chapter;
