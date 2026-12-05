import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: Subqueries ───────────────────────── */
const subqueries: Lesson = {
  id: 'sq-subqueries',
  title: 'Subqueries: A Query Inside a Query',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A subquery is a small query wrapped in brackets whose answer is used by a bigger query, as a number, a list or a whole table.',
  bigIdea: 'A subquery is like asking a helper to look something up first, then using the helper’s answer to finish your own question.',
  learn: [
    'How a scalar subquery hands back one value, like the average salary',
    'How a subquery in FROM acts as a temporary table (a derived table)',
    'How IN (subquery) checks a value against a whole list',
    'What a correlated subquery is, and why it can be slow',
    'How to rewrite a correlated subquery as a JOIN',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Above avg?',
      tag: 'problem',
      title: 'Who earns more than average?',
      body:
        'Your boss wants the names of everyone who earns more than the company average. Step one is easy: `AVG(salary)` gives 113,000. But now you would have to copy that number into a second query by hand. If salaries change tomorrow, your number is wrong. We need SQL to do both steps at once.',
      analogy: 'It’s like baking a cake but stopping halfway to phone a friend for the oven temperature, then writing it on your hand. Better if the recipe just said “ask the oven”.',
      deeper:
        'The tempting query fails, because aggregates are computed after `WHERE` runs:\n\n```sql\nSELECT name FROM employees\nWHERE salary > AVG(salary);\n-- ERROR: aggregate functions are not allowed in WHERE\n```\n\nHard-coding `WHERE salary > 113000` works today but silently goes stale. The fix is to let one query compute the average and feed it into another: a **subquery**.',
      scene: { sql: 'SELECT AVG(salary) FROM employees;' },
    },
    {
      label: 'Scalar',
      tag: 'concept',
      title: 'A scalar subquery returns one value',
      body:
        'Put the average query inside brackets, right where the number would go. SQL runs the inner query first, gets 113,000, and then uses it in the outer `WHERE`. A query that returns exactly **one row and one column** is called a **scalar subquery**. Six people earn more than average, from Asha down to Lakshmi.',
      analogy: 'Your helper checks the notice board and shouts back one number. You use it straight away, without writing it down.',
      deeper:
        'A **scalar subquery** is any `(SELECT …)` that yields at most one row with one column. It can appear anywhere a single value is allowed: `WHERE`, `SELECT`, `HAVING`, `ORDER BY`.\n\n```sql\nSELECT name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees)\nORDER BY salary DESC;\n-- 6 rows: Asha, Vikram, Meera, Rohan, Priya, Lakshmi\n```\n\nThis subquery is **uncorrelated**: it doesn’t mention the outer query, so the planner runs it **once** (shown as an `InitPlan` in `EXPLAIN`) and reuses the value. If it returns zero rows, the value is NULL.',
      callout: { kind: 'key', text: 'Scalar subquery = one row, one column. You can drop it anywhere a single value fits.' },
      scene: { sql: 'SELECT name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees)\nORDER BY salary DESC;' },
    },
    {
      label: 'In SELECT',
      tag: 'technique',
      title: 'A subquery as a column',
      body:
        'A scalar subquery can also sit in the `SELECT` list, like a calculated column. Here every row shows how far that person is from the average. Rohan is 7,000 above it. Tarun is 53,000 below it. The inner query still runs just once, because its answer is the same for every row.',
      analogy: 'It’s like a teacher writing the class average on the board. Every student can compare their own mark with it.',
      deeper:
        '```sql\nSELECT name, salary,\n       ROUND(salary - (SELECT AVG(salary) FROM employees)) AS vs_avg\nFROM employees\nORDER BY salary DESC;\n-- Rohan Das   120000.00   7000\n-- Tarun Gupta  60000.00 -53000\n```\n\nIn the next chapter you’ll see the window-function version, `salary - AVG(salary) OVER ()`, which does the same thing without a second scan and extends naturally to per-department averages.',
      scene: { sql: 'SELECT name, salary,\n       ROUND(salary - (SELECT AVG(salary) FROM employees)) AS vs_avg\nFROM employees\nORDER BY salary DESC;' },
    },
    {
      label: 'In FROM',
      tag: 'concept',
      title: 'A subquery as a temporary table',
      body:
        'A subquery can also return a whole table. Put it in `FROM`, give it a name (here `d`), and the outer query treats it like a normal table. This is called a **derived table**. Here we first build “department, staff, average pay”, then keep departments averaging over 100,000. Notice the empty `dept_id` row: that’s the CEO and the contractor.',
      analogy: 'Your helper doesn’t just give you a number this time. They hand you a whole summary sheet, and you read from that sheet instead of the big file.',
      deeper:
        'A **derived table** is a subquery in `FROM`. It’s the classic way to filter on an aggregate *and* keep its columns, or to aggregate twice.\n\n```sql\nSELECT *\nFROM (SELECT dept_id, COUNT(*) AS staff, ROUND(AVG(salary)) AS avg_sal\n      FROM employees GROUP BY dept_id) AS d\nWHERE d.avg_sal > 100000\nORDER BY avg_sal DESC;\n-- NULL 2 165000 | 1 5 121000 | 2 4 102500\n```\n\nThe NULL group holds Asha (CEO) and Zoya (contractor). PostgreSQL 16 lets you omit the alias, but MySQL, SQL Server and older Postgres require it, so always write one.',
      callout: { kind: 'tip', text: 'Always give a derived table an alias (`AS d`). Many databases refuse to run without it.' },
      scene: { sql: 'SELECT *\nFROM (SELECT dept_id, COUNT(*) AS staff, ROUND(AVG(salary)) AS avg_sal\n      FROM employees GROUP BY dept_id) AS d\nWHERE d.avg_sal > 100000\nORDER BY avg_sal DESC;' },
    },
    {
      label: 'IN list',
      tag: 'technique',
      title: 'IN (subquery) checks against a list',
      body:
        'Which customers have at least one **delivered** order? The inner query makes a list of customer ids from delivered orders. `IN` then keeps each customer whose id is somewhere on that list. Five customers pass. Deepa’s only order is still being shipped, and Gita never ordered, so both are left out.',
      analogy: 'It’s like a bouncer with a guest list. Your helper writes the list, and the bouncer only lets in people whose names are on it.',
      deeper:
        'A subquery after `IN` may return **many rows** (but one column). The outer row is kept if its value equals any value in the list.\n\n```sql\nSELECT name FROM customers\nWHERE customer_id IN (SELECT customer_id FROM orders\n                      WHERE status = \'delivered\');\n-- Anil, Bela, Chetan, Esha, Faisal\n```\n\nDuplicates in the list don’t matter: Anil has three delivered orders but appears once, because `IN` is a test, not a join. The planner usually turns this into a **semi-join** (next lesson). `= ANY (subquery)` means exactly the same as `IN`.',
      scene: { sql: 'SELECT name FROM customers\nWHERE customer_id IN (SELECT customer_id FROM orders\n                      WHERE status = \'delivered\');' },
    },
    {
      label: 'Too many',
      tag: 'problem',
      title: 'When “one value” turns out to be many',
      body:
        'Here we compare with `=` but the inner query returns the salaries of all four Sales people. Which one should SQL use? It can’t pick, so it stops with an error: “more than one row returned by a subquery used as an expression”. If you mean “any of these”, use `IN` instead of `=`.',
      analogy: 'You asked your helper for “the” phone number, and they came back with four. You can’t dial four numbers at once, so you have to ask a better question.',
      deeper:
        'A subquery used with `=`, `<`, `>` or in `SELECT` must be scalar. Being scalar is checked **at run time**, so a query can work for months and then break when a second matching row appears.\n\n```sql\n-- breaks: 4 rows come back\nWHERE salary = (SELECT salary FROM employees WHERE dept_id = 2)\n-- fixes, depending on what you mean:\nWHERE salary IN  (SELECT salary FROM employees WHERE dept_id = 2)\nWHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 2)\nWHERE salary = (SELECT MAX(salary) FROM employees WHERE dept_id = 2)\n```\n\nMySQL’s message is “Subquery returns more than 1 row”.',
      callout: { kind: 'warn', text: 'A scalar subquery that returns 2+ rows is a run-time error. Guarantee one row with an aggregate, a unique key, or LIMIT 1.' },
      scene: { sql: 'SELECT name FROM employees\nWHERE salary = (SELECT salary FROM employees WHERE dept_id = 2);' },
    },
    {
      label: 'Correlated',
      tag: 'concept',
      title: 'A correlated subquery looks at the outer row',
      body:
        'Now: who earns more than **their own department’s** average? The inner query mentions `e.dept_id`, a value from the outer row. So it must be re-asked for every employee: “what’s the average in *this* person’s department?” This is a **correlated subquery**. Five people win: Vikram, Meera, Arjun, Neha and Lakshmi.',
      analogy: 'Now your helper must run back to the notice board once for each person, because each person’s department has a different average.',
      deeper:
        'A subquery is **correlated** when it refers to a column of the outer query. Logically it is evaluated once per outer row.\n\n```sql\nSELECT e.name, e.dept_id, e.salary\nFROM employees e\nWHERE e.salary > (SELECT AVG(x.salary) FROM employees x\n                  WHERE x.dept_id = e.dept_id)\nORDER BY e.dept_id;\n-- Vikram 1 | Meera 2 | Arjun 2 | Neha 3 | Lakshmi 4\n```\n\nAsha and Zoya disappear: their `dept_id` is NULL, `x.dept_id = NULL` is never true, so their inner average is NULL and `salary > NULL` is not true.',
      scene: { sql: 'SELECT e.name, e.dept_id, e.salary\nFROM employees e\nWHERE e.salary > (SELECT AVG(x.salary) FROM employees x\n                  WHERE x.dept_id = e.dept_id)\nORDER BY e.dept_id;' },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'Correlated can be costly: rewrite as a JOIN',
      body:
        'Running the inner query once per row is fine for 15 employees. For a million employees it could mean a million little queries. A faster plan: work out **every** department’s average once, in a derived table, then JOIN it to the employees. Same five people, and we can show the department average too.',
      analogy: 'Instead of sending your helper to the board 15 times, ask them to copy all the department averages onto one card. Then everyone just checks the card.',
      deeper:
        'A correlated scalar subquery can cost O(outer rows × inner work). PostgreSQL does **not** automatically turn a correlated *scalar* subquery into a join (it does for `IN`/`EXISTS`), so rewrite it yourself:\n\n```sql\nSELECT e.name, e.dept_id, e.salary, ROUND(d.avg_sal) AS dept_avg\nFROM employees e\nJOIN (SELECT dept_id, AVG(salary) AS avg_sal\n      FROM employees GROUP BY dept_id) d ON d.dept_id = e.dept_id\nWHERE e.salary > d.avg_sal;\n```\n\nNow the table is aggregated once and hash-joined. An index on `employees(dept_id)` also helps the correlated form. A window function (`AVG(salary) OVER (PARTITION BY dept_id)`) is a third option.',
      callout: { kind: 'key', text: 'Interview line: “A correlated subquery runs per outer row; I’d pre-aggregate in a derived table or CTE and join, or use a window function.”' },
      scene: { sql: 'SELECT e.name, e.dept_id, e.salary, ROUND(d.avg_sal) AS dept_avg\nFROM employees e\nJOIN (SELECT dept_id, AVG(salary) AS avg_sal\n      FROM employees GROUP BY dept_id) d ON d.dept_id = e.dept_id\nWHERE e.salary > d.avg_sal\nORDER BY e.dept_id;' },
    },
    {
      label: '2nd highest',
      tag: 'example',
      title: 'Interview classic: the second-highest salary',
      body:
        'A very common interview question: find the second-highest salary. One neat answer uses a subquery. The inner query finds the top salary, 250,000. The outer query finds the biggest salary that is **smaller** than that. The answer is 180,000, Vikram’s pay.',
      analogy: 'It’s like finding the silver medal: first ask who won gold, then find the best runner who isn’t the gold winner.',
      deeper:
        '```sql\nSELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);\n-- 180000.00\n```\n\nWhy interviewers like it: it handles ties at the top correctly, and it returns NULL (not zero rows) when there is no second salary, which is often what the question asks. Alternatives:\n\n```sql\nSELECT DISTINCT salary FROM employees\nORDER BY salary DESC LIMIT 1 OFFSET 1;   -- SQL Server: OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY\n```\n\nFor the **Nth** highest, `DENSE_RANK()` (chapter 6) generalises best.',
      scene: { sql: 'SELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Three places a subquery can live',
      body:
        'A subquery is a query in brackets. In `WHERE` or `SELECT` it can give **one value**. After `IN` it gives a **list**. In `FROM` it gives a whole **table**. If it uses the outer row, it is **correlated** and runs again for each row. This last query counts each customer’s orders, and Gita shows 0.',
      deeper:
        '- **Scalar** `(SELECT AVG(…))`: one row, one column; error if more.\n- **List** `IN (SELECT …)`: one column, many rows; becomes a semi-join.\n- **Table** `FROM (SELECT …) AS d`: a derived table; needs an alias.\n- **Correlated**: references outer columns; logically per row.\n\n```sql\nSELECT c.name,\n       (SELECT COUNT(*) FROM orders o\n        WHERE o.customer_id = c.customer_id) AS n_orders\nFROM customers c ORDER BY n_orders DESC;\n-- Gita Bose 0\n```\n\nA correlated `COUNT(*)` returns 0 for no matches, whereas a `LEFT JOIN … GROUP BY` needs `COUNT(o.order_id)` to get 0.',
      scene: { sql: 'SELECT c.name,\n       (SELECT COUNT(*) FROM orders o\n        WHERE o.customer_id = c.customer_id) AS n_orders\nFROM customers c\nORDER BY n_orders DESC;' },
    },
  ],
  devNotes: [
    'Uncorrelated subqueries run once (`InitPlan` in EXPLAIN); correlated ones are logically per row (`SubPlan`). Check EXPLAIN before shipping a correlated subquery on a large table.',
    'Make scalar subqueries provably single-row: use an aggregate, filter on a unique key, or add `LIMIT 1` with an `ORDER BY`. Otherwise new data can break the query at run time.',
    'Derived tables are great for “aggregate, then filter or join”. For anything with two or more steps, a CTE (next lessons) is easier to read and review.',
    'A correlated subquery in `SELECT` is a neat way to add a count with zero for no matches, but for many rows a `LEFT JOIN` + `GROUP BY` or a lateral join is usually faster.',
  ],
  interview: [
    {
      q: 'What is the difference between a correlated and an uncorrelated subquery?',
      a: 'An **uncorrelated** subquery is self-contained: it doesn’t reference the outer query, so it can be evaluated once and its result reused, like `WHERE salary > (SELECT AVG(salary) FROM employees)`. A **correlated** subquery references a column of the outer row, such as `WHERE x.dept_id = e.dept_id`, so logically it is re-evaluated for every outer row. That makes it expressive (per-row comparisons) but potentially O(n × m). Optimisers can decorrelate `EXISTS`/`IN` into semi-joins, but correlated scalar subqueries often stay as nested loops, so I’d rewrite them as a join to a pre-aggregated derived table or use a window function.',
    },
    {
      q: 'Find employees who earn more than the average salary of their department.',
      a: 'Three valid answers; I’d mention the trade-offs.\n\n```sql\n-- 1. correlated subquery\nSELECT e.name FROM employees e\nWHERE e.salary > (SELECT AVG(salary) FROM employees x WHERE x.dept_id = e.dept_id);\n-- 2. join to a derived table (aggregate once)\nSELECT e.name FROM employees e\nJOIN (SELECT dept_id, AVG(salary) a FROM employees GROUP BY dept_id) d\n  ON d.dept_id = e.dept_id WHERE e.salary > d.a;\n-- 3. window function\nSELECT name FROM (SELECT name, salary, AVG(salary) OVER (PARTITION BY dept_id) a\n                  FROM employees WHERE dept_id IS NOT NULL) t WHERE salary > a;\n```\n\nThe window version needs the `dept_id IS NOT NULL` filter: NULL departments form their own partition there, while the `=` in the other two never matches NULL. On this data all three return Vikram, Meera, Arjun, Neha and Lakshmi.',
    },
    {
      q: 'How do you get the second-highest salary, and what if there isn’t one?',
      a: '`SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);` returns 180000 here. It handles ties at the top (two people on 250000 would still give the next distinct value) and returns **NULL** if every salary is the same, because `MAX` over zero rows is NULL. The `ORDER BY salary DESC LIMIT 1 OFFSET 1` version needs `DISTINCT` to handle ties and returns **zero rows** instead of NULL, which matters if the question says “return null”. For the Nth highest, use `DENSE_RANK() OVER (ORDER BY salary DESC) = N`.',
    },
  ],
  pitfalls: [
    'Using `=` with a subquery that can return several rows. It works until the data changes, then fails with “more than one row returned by a subquery”.',
    'Forgetting the alias on a derived table (`FROM (SELECT …) AS d`). MySQL, SQL Server and Postgres before 16 reject it.',
    'Assuming a correlated subquery is cheap because the table is small in development. It runs per outer row; on production volumes it can dominate the query time.',
    'Forgetting NULL groups: a correlated `x.dept_id = e.dept_id` never matches when `dept_id` is NULL, so those rows silently drop out.',
  ],
};

/* ───────────────────────── Lesson 2: EXISTS vs IN vs JOIN ───────────────────────── */
const existsVsIn: Lesson = {
  id: 'sq-exists-vs-in',
  title: 'EXISTS vs IN vs JOIN',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Three ways to ask “does a match exist?”, why NOT IN breaks when a NULL sneaks in, and what the database really does with each.',
  bigIdea: 'EXISTS is like knocking on a door to check if anyone is home: you stop as soon as someone answers, and you never count how many people live there.',
  learn: [
    'How IN, EXISTS and JOIN can answer the same question',
    'Why a JOIN can repeat rows, and EXISTS never does',
    'Why NOT IN returns nothing when the list contains a NULL',
    'Why NOT EXISTS and LEFT JOIN … IS NULL are the safe anti-joins',
    'How the planner turns these into semi-joins and anti-joins',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Who ordered?',
      tag: 'problem',
      title: 'Which customers have ever ordered?',
      body:
        'We want customers who have placed **at least one** order. We don’t care how many. One way is `IN`: make a list of customer ids from the orders table, then keep customers on the list. Six customers pass. Gita is missing, because she never ordered. Let’s see two other ways to ask the same thing.',
      analogy: 'Imagine checking which houses on your street get letters. You only need to know “yes or no” for each house, not how many letters arrived.',
      deeper:
        '“At least one match” is called a **semi-join**: return rows of the left table that have a match on the right, each left row **at most once**, with no columns from the right.\n\n```sql\nSELECT name FROM customers\nWHERE customer_id IN (SELECT customer_id FROM orders);\n-- 6 rows (everyone except Gita Bose)\n```\n\nSQL has no `SEMI JOIN` keyword, so we write it with `IN`, `EXISTS`, or a `JOIN` plus `DISTINCT`.',
      scene: { sql: 'SELECT name FROM customers\nWHERE customer_id IN (SELECT customer_id FROM orders);' },
    },
    {
      label: 'EXISTS',
      tag: 'concept',
      title: 'EXISTS: is there at least one row?',
      body:
        '`EXISTS (subquery)` is true if the subquery finds **at least one row**. For each customer, it peeks into orders for a matching id. As soon as it finds one, it stops looking. We write `SELECT 1` inside because the columns don’t matter: EXISTS only asks “any rows?” Same six customers.',
      analogy: 'You knock on the door. The moment anyone answers, you tick the house and walk on. You don’t wait to meet the whole family.',
      deeper:
        '`EXISTS` is a correlated subquery that returns a boolean. Its select list is ignored; `SELECT 1`, `SELECT *` and `SELECT NULL` behave identically.\n\n```sql\nSELECT c.name FROM customers c\nWHERE EXISTS (SELECT 1 FROM orders o\n              WHERE o.customer_id = c.customer_id);\n```\n\nIt short-circuits on the first match, and it can **never** be NULL: it is only true or false. That is what makes `NOT EXISTS` safe in the NULL trap we’ll meet soon.',
      callout: { kind: 'key', text: 'EXISTS only answers yes or no. It stops at the first match and is never NULL.' },
      scene: { sql: 'SELECT c.name FROM customers c\nWHERE EXISTS (SELECT 1 FROM orders o\n              WHERE o.customer_id = c.customer_id);' },
    },
    {
      label: 'JOIN dupes',
      tag: 'tradeoff',
      title: 'A JOIN answers a different question',
      body:
        'What about a plain JOIN? It pairs each customer with **each** of their orders. Anil has three orders, so he appears three times. We get 12 rows, not 6. A JOIN says “show me every match”, not “is there a match?” You could add `DISTINCT` to squash the repeats, but that is extra work.',
      analogy: 'Instead of ticking each house once, you write the house down once per letter. Anil’s house ends up on your list three times.',
      deeper:
        '```sql\nSELECT c.name FROM customers c\nJOIN orders o ON o.customer_id = c.customer_id;\n-- 12 rows: one per order\nSELECT DISTINCT c.name FROM customers c\nJOIN orders o ON o.customer_id = c.customer_id;\n-- 6 rows, but after building 12 and de-duplicating\n```\n\nUse a JOIN when you **need columns** from the other table (order dates, totals). When you only need to filter, `EXISTS`/`IN` state the intent and let the planner use a semi-join, which never multiplies rows. `DISTINCT` can also wrongly merge two different customers who happen to share a name.',
      scene: { sql: 'SELECT c.name FROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nORDER BY c.name;' },
    },
    {
      label: 'NOT EXISTS',
      tag: 'technique',
      title: 'NOT EXISTS: who has no match?',
      body:
        'Flip the question: which customers have **never** ordered? Put `NOT` in front of `EXISTS`. Now a customer is kept only when the subquery finds **zero** rows. The answer is just Gita Bose. This “keep rows with no partner” pattern is called an **anti-join**, and interviewers ask for it all the time.',
      analogy: 'Now you walk the street and write down the houses where nobody ever answers the door.',
      deeper:
        'An **anti-join** returns left rows with **no** match on the right.\n\n```sql\nSELECT c.name FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o\n                  WHERE o.customer_id = c.customer_id);\n-- Gita Bose\n```\n\nClassic interview variants: customers who never ordered, departments with no employees, products never sold, users who signed up but never logged in. All are the same shape.',
      scene: { sql: 'SELECT c.name FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o\n                  WHERE o.customer_id = c.customer_id);' },
    },
    {
      label: 'NOT IN trap',
      tag: 'problem',
      title: 'The NOT IN trap: zero rows!',
      body:
        'Which departments have no employees? Research has nobody, so we expect one row. But `NOT IN` returns **nothing at all**! Why? Zoya the contractor has an empty department, a NULL. That one NULL inside the list ruins the whole answer. This is one of the most famous SQL traps.',
      analogy: 'Imagine a guest list where one line is smudged and unreadable. The bouncer can’t be sure you are *not* that smudged name, so he turns everyone away.',
      deeper:
        '```sql\nSELECT name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees);\n-- 0 rows, because the list contains NULL (Zoya, and Asha the CEO)\n```\n\nThe subquery returns `{1, 1, …, 4, NULL, NULL}`. For Research, `5 NOT IN (…, NULL)` is not *true*, it is **NULL** (unknown), and `WHERE` keeps only true rows. One NULL in the subquery makes `NOT IN` filter out **every** row that isn’t in the list. Many production bugs start exactly like this.',
      callout: { kind: 'warn', text: 'If the subquery can return a NULL, `NOT IN` returns no rows. Prefer `NOT EXISTS`.' },
      scene: { sql: 'SELECT name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees);' },
    },
    {
      label: 'Why NULL',
      tag: 'concept',
      title: 'Why: NULL means “unknown”',
      body:
        'SQL treats NULL as “I don’t know”. Is 5 different from 1? Yes. From 2? Yes. From the unknown value? Maybe! So `5 NOT IN (1, 2, NULL)` gives **NULL**, not true. Plain `IN` is fine when it finds a match: `1 IN (1, 2, NULL)` is true. The trouble only comes with `NOT`.',
      analogy: 'If someone asks “Is your friend not called Sam?” and you’ve never heard your friend’s name, the honest answer is “I don’t know”.',
      deeper:
        '`x NOT IN (a, b, c)` expands to `x <> a AND x <> b AND x <> c`. With `c` NULL, `x <> NULL` is NULL, and `TRUE AND NULL` is NULL.\n\n```sql\nSELECT 5 NOT IN (1, 2, NULL) AS not_in_result,  -- NULL\n       5 IN (1, 2, NULL)     AS in_result,      -- NULL\n       1 IN (1, 2, NULL)     AS found;          -- true\n```\n\n`x IN (…)` expands to `x = a OR x = b OR …`; a single true makes the OR true, so `IN` still finds real matches. This is SQL’s **three-valued logic**: true, false, unknown.',
      scene: { sql: 'SELECT 5 NOT IN (1, 2, NULL) AS not_in_result,\n       5 IN (1, 2, NULL)     AS in_result,\n       1 IN (1, 2, NULL)     AS found;' },
    },
    {
      label: 'Safe fix',
      tag: 'technique',
      title: 'NOT EXISTS gets it right',
      body:
        'Rewrite with `NOT EXISTS`. For each department, it looks for an employee with that department id. Zoya’s NULL never equals 5, so it simply doesn’t match. It does not poison anything. Research has no match, so Research is returned. That is the answer we wanted.',
      analogy: 'This time you visit each house yourself. A smudged name on some list doesn’t matter, because you only care whether *this* door opens.',
      deeper:
        '```sql\nSELECT d.name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e\n                  WHERE e.dept_id = d.dept_id);\n-- Research\n```\n\n`NOT EXISTS` is two-valued (true or false), so NULLs in the inner table just fail to match. If you must keep `NOT IN`, filter the NULLs out yourself:\n\n```sql\nWHERE dept_id NOT IN (SELECT dept_id FROM employees\n                      WHERE dept_id IS NOT NULL);\n```\n\nThat’s correct but fragile (the next person may delete the filter), and Postgres plans `NOT IN` less well.',
      scene: { sql: 'SELECT d.name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e\n                  WHERE e.dept_id = d.dept_id);' },
    },
    {
      label: 'LEFT JOIN',
      tag: 'technique',
      title: 'The JOIN way: LEFT JOIN … IS NULL',
      body:
        'You can also find “no partner” rows with a LEFT JOIN. Every department is kept. Where no employee matches, the employee columns come back empty (NULL). Then `WHERE e.emp_id IS NULL` keeps just those lonely rows. Again: Research. Check a column that can never be NULL in a real match, like the key.',
      analogy: 'You line up each house with its letters. Houses with an empty space next to them got no letters at all.',
      deeper:
        '```sql\nSELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;\n-- Research\n```\n\nTest the right table’s **primary key** (or any NOT NULL column): it can only be NULL when there was no match. Testing a nullable column such as `e.email` would wrongly include matched rows whose email is NULL. In MySQL before 8.0.17, `LEFT JOIN … IS NULL` was often the fastest anti-join; modern MySQL and Postgres plan `NOT EXISTS` just as well.',
      scene: { sql: 'SELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;' },
    },
    {
      label: 'Planner',
      tag: 'tradeoff',
      title: 'What the planner really does',
      body:
        'Put `EXPLAIN` in front of a query and Postgres shows its plan. For `NOT EXISTS` you see an **Anti Join**: it builds a quick lookup of employee department ids and checks each department once. The database rewrote our subquery into a join on its own. For `NOT IN`, it can’t do that safely, because of the NULL rule.',
      analogy: 'You told the postman “visit each house”. He cleverly made one list of all letters first, then checked the street in one walk.',
      deeper:
        '```sql\nEXPLAIN SELECT d.name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);\n-- Hash Right Anti Join\n--   Hash Cond: (e.dept_id = d.dept_id)\n```\n\nPostgres converts `EXISTS`/`IN` into **semi-joins** and `NOT EXISTS` into **anti-joins**, choosing hash, merge or nested-loop. `NOT IN` cannot become an anti-join (its NULL semantics differ), so it stays a filter with a `hashed SubPlan`, or worse, a per-row subplan if the list is too big for memory. Modern optimisers usually make `IN`, `EXISTS` and `JOIN + DISTINCT` cost the same; the real difference is correctness.',
      callout: { kind: 'tip', text: 'Rule of thumb: IN or EXISTS for “has a match”, NOT EXISTS for “has no match”, JOIN when you need the other table’s columns.' },
      scene: { sql: 'EXPLAIN\nSELECT d.name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e\n                  WHERE e.dept_id = d.dept_id);' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Pick by meaning, not by habit',
      body:
        '`IN` and `EXISTS` ask “is there a match?” and never repeat rows. A `JOIN` shows every match, so rows can repeat. For “no match”, use `NOT EXISTS` or `LEFT JOIN … IS NULL`. Only use `NOT IN` when the list can’t hold a NULL, like this query that filters the NULLs out first.',
      deeper:
        '- Has a match, no right columns: `EXISTS` / `IN` (semi-join).\n- Has a match, need right columns: `JOIN` (watch for row multiplication).\n- Has no match: `NOT EXISTS` or `LEFT JOIN … WHERE right.pk IS NULL` (anti-join).\n- `NOT IN`: only with a provably non-NULL list.\n\n```sql\nSELECT name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees\n                      WHERE dept_id IS NOT NULL);\n-- Research\n```\n\n`EXCEPT` (lesson 5) is another anti-join style that treats NULLs as equal.',
      scene: { sql: 'SELECT name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees\n                      WHERE dept_id IS NOT NULL);' },
    },
  ],
  devNotes: [
    'Default to `NOT EXISTS` for anti-joins. It is NULL-safe, readable, and every major engine turns it into an anti-join.',
    'When a code review shows `NOT IN (SELECT …)`, ask whether the column is `NOT NULL`. If it isn’t, it’s a latent bug waiting for the first NULL.',
    'Use `EXPLAIN` to confirm you got `Semi Join` / `Anti Join` nodes. A `SubPlan` that runs per row on a big table is a red flag.',
    'If you JOIN only to filter and then add `DISTINCT` to undo the duplicates, switch to `EXISTS`: it is clearer and avoids building and de-duplicating the bigger result.',
  ],
  interview: [
    {
      q: 'What is the difference between IN and EXISTS? Which is faster?',
      a: '`IN (subquery)` compares a value to the set the subquery returns; `EXISTS (subquery)` is a correlated test that is true if at least one row exists. Semantically both are semi-joins for the positive case, and in modern PostgreSQL, SQL Server and MySQL 8 the optimiser usually produces the **same plan** (hash or merge semi-join), so speed is rarely the deciding factor. Old folklore (“EXISTS is faster for big subqueries”) came from older optimisers. The real difference shows up with **NOT**: `NOT IN` uses three-valued logic and returns nothing if the subquery yields a NULL, while `NOT EXISTS` is always true/false. So I use `NOT EXISTS` for anti-joins.',
    },
    {
      q: 'Why does this return zero rows? `SELECT name FROM departments WHERE dept_id NOT IN (SELECT dept_id FROM employees);`',
      a: 'Because `employees.dept_id` contains NULLs (the CEO and the contractor). `x NOT IN (list)` means `x <> each item` combined with AND. Comparing with NULL gives UNKNOWN, and `TRUE AND UNKNOWN` is UNKNOWN, so the predicate is never TRUE and `WHERE` drops every row, even Research, which really has no employees. Fixes:\n\n```sql\nWHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)\n-- or\nWHERE dept_id NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL)\n```',
    },
    {
      q: 'Write a query for customers who never placed an order, in three different ways.',
      a: '```sql\n-- NOT EXISTS\nSELECT c.name FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);\n-- LEFT JOIN anti-join\nSELECT c.name FROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL;\n-- EXCEPT\nSELECT customer_id FROM customers EXCEPT SELECT customer_id FROM orders;\n```\n\nAll return Gita Bose (id 7). `NOT IN` would also work here only because `orders.customer_id` is `NOT NULL`; I’d still say why I avoid it.',
    },
    {
      q: 'When would you choose a JOIN over EXISTS?',
      a: 'When I need columns from the second table in the output, such as the order date or total; `EXISTS` can only filter. If I only need to filter, `EXISTS` is better: a join produces one row per match (Anil appears three times because he has three orders), so I’d have to add `DISTINCT`, which costs a sort or hash and can wrongly merge distinct rows that happen to look the same. `EXISTS` states the intent (“has at least one”) and lets the planner stop at the first match.',
    },
  ],
  pitfalls: [
    '`NOT IN` with a nullable subquery column returns no rows at all. It is the single most common subquery bug.',
    'Testing a nullable column in `LEFT JOIN … WHERE right.col IS NULL`. Test the right table’s primary key, or a matched row with a NULL value will be mistaken for “no match”.',
    'Joining only to filter, then patching the duplicate rows with `DISTINCT`. It hides the real intent and costs extra.',
    'Believing `EXISTS` is always faster than `IN`. In modern engines they usually get the same plan; choose for correctness and readability.',
  ],
};

/* ───────────────────────── Lesson 3: CTEs ───────────────────────── */
const SPEND_CTE = 'WITH order_totals AS (SELECT order_id, SUM(quantity * unit_price) AS total\n  FROM order_items GROUP BY order_id),\nspend AS (SELECT o.customer_id, SUM(t.total) AS spent\n  FROM orders o JOIN order_totals t ON t.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY o.customer_id)\n';

const ctes: Lesson = {
  id: 'sq-ctes',
  title: 'CTEs: Naming the Steps with WITH',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A WITH clause (a CTE) lets you name each step of a long query and read it top to bottom, like a recipe.',
  bigIdea: 'A CTE is like the prep bowls in a recipe: chop the onions first, put them in a labelled bowl, then use the bowl in the main dish.',
  learn: [
    'How WITH name AS (…) creates a named, temporary result',
    'How to chain several CTEs, each building on the last',
    'How one CTE can be used twice in the same query',
    'What MATERIALIZED does in PostgreSQL',
    'When to use a CTE, a subquery, a temp table or a view',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Messy',
      tag: 'problem',
      title: 'Nested queries get hard to read',
      body:
        'How much has each customer spent, not counting cancelled orders? This works, but look at it. The real work hides in the middle, inside brackets. To understand it you must read from the inside out. Add one more step and it becomes a puzzle. Anil spent the most: 116,360.',
      analogy: 'It’s like a recipe written as one giant sentence: “add the chopped (washed, peeled) onions to the (pre-heated) pan…”. Everything is there, but it’s hard to follow.',
      deeper:
        '```sql\nSELECT c.name, t.spent FROM customers c\nJOIN (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS spent\n      FROM orders o JOIN order_items i ON i.order_id = o.order_id\n      WHERE o.status <> \'cancelled\' GROUP BY o.customer_id) t\n  ON t.customer_id = c.customer_id\nORDER BY t.spent DESC;\n-- Anil 116360 | Chetan 86600 | Esha 76480 | Bela 16200 | Deepa 7000 | Faisal 3000\n```\n\nDerived tables nest **inside-out**, and if you need the same intermediate result twice you have to copy-paste it. Both problems are what **CTEs** (Common Table Expressions) fix.',
      scene: { sql: 'SELECT c.name, t.spent FROM customers c\nJOIN (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS spent\n      FROM orders o JOIN order_items i ON i.order_id = o.order_id\n      WHERE o.status <> \'cancelled\' GROUP BY o.customer_id) t\n  ON t.customer_id = c.customer_id\nORDER BY t.spent DESC;' },
    },
    {
      label: 'WITH',
      tag: 'concept',
      title: 'WITH gives a step a name',
      body:
        'A **CTE** starts with `WITH`, then a name, then `AS (…)` with a query inside. Here we name a step `order_totals`: the total of each order. Below it, the main query reads from `order_totals` as if it were a real table. Order 112 is the biggest, at 80,000. The CTE only exists while this query runs.',
      analogy: 'You chop the vegetables and put them in a bowl labelled “order totals”. The main recipe just says “take the bowl”.',
      deeper:
        '```sql\nWITH order_totals AS (\n  SELECT order_id, SUM(quantity * unit_price) AS total\n  FROM order_items\n  GROUP BY order_id\n)\nSELECT * FROM order_totals ORDER BY total DESC;\n-- 112 80000.00 | 101 68000.00 | 107 62000.00 | …\n```\n\nA CTE is a named subquery scoped to **one statement**. It is not stored anywhere and is invisible to the next query. Syntax is identical in PostgreSQL, SQL Server, Oracle and MySQL 8+ (MySQL 5.7 has no CTEs). In SQL Server, the statement before `WITH` must end with `;`.',
      callout: { kind: 'key', text: 'A CTE lives for one statement only. It is a name for a step, not a stored table.' },
      scene: { sql: 'WITH order_totals AS (\n  SELECT order_id, SUM(quantity * unit_price) AS total\n  FROM order_items\n  GROUP BY order_id\n)\nSELECT * FROM order_totals ORDER BY total DESC;' },
    },
    {
      label: 'Join it',
      tag: 'technique',
      title: 'Use a CTE like any table',
      body:
        'Because `order_totals` acts like a table, you can JOIN it to other tables. Here we join it to `orders` to see each order’s date, its status and its total side by side. The step on top makes the totals. The main query only has to glue things together, so each part stays small and easy to check.',
      analogy: 'The labelled bowl can be mixed with anything else on the counter, just like a real ingredient.',
      deeper:
        '```sql\nWITH order_totals AS (\n  SELECT order_id, SUM(quantity * unit_price) AS total\n  FROM order_items GROUP BY order_id\n)\nSELECT o.order_id, o.order_date, o.status, t.total\nFROM orders o JOIN order_totals t ON t.order_id = o.order_id\nORDER BY o.order_date;\n```\n\nA nice habit: **run the CTE’s inner query on its own first** to check it, then build on it. Debugging becomes “check bowl 1, then bowl 2”, rather than untangling one big query.',
      scene: { sql: 'WITH order_totals AS (\n  SELECT order_id, SUM(quantity * unit_price) AS total\n  FROM order_items GROUP BY order_id\n)\nSELECT o.order_id, o.order_date, o.status, t.total\nFROM orders o JOIN order_totals t ON t.order_id = o.order_id\nORDER BY o.order_date;' },
    },
    {
      label: 'Chain',
      tag: 'technique',
      title: 'Chain CTEs: each step uses the last',
      body:
        'You can list several CTEs after one `WITH`, split by commas. Step one, `order_totals`, adds up each order. Step two, `spend`, uses step one to add up each customer, skipping cancelled orders. Finally the main query adds names. Read it from top to bottom, like a story. Same answer as our messy query.',
      analogy: 'Bowl one holds chopped onions. Bowl two holds onions fried with spices, made from bowl one. The main dish uses bowl two.',
      deeper:
        '```sql\nWITH order_totals AS (\n  SELECT order_id, SUM(quantity * unit_price) AS total\n  FROM order_items GROUP BY order_id),\nspend AS (\n  SELECT o.customer_id, SUM(t.total) AS spent\n  FROM orders o JOIN order_totals t ON t.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY o.customer_id)\nSELECT c.name, s.spent FROM spend s\nJOIN customers c ON c.customer_id = s.customer_id\nORDER BY s.spent DESC;\n```\n\nOnly one `WITH` keyword; later CTEs may reference earlier ones (not the other way round, except with `RECURSIVE`).',
      scene: { sql: SPEND_CTE + 'SELECT c.name, s.spent FROM spend s\nJOIN customers c ON c.customer_id = s.customer_id\nORDER BY s.spent DESC;' },
    },
    {
      label: 'Use twice',
      tag: 'concept',
      title: 'Use the same step twice',
      body:
        'A big win: you can use one CTE **more than once**. Here `spend` is used to work out the average spend (50,940), and again to list the customers above it. With nested subqueries you would have to copy that whole block twice. Three customers spend above average: Anil, Chetan and Esha.',
      analogy: 'You make one bowl of sauce and use it in two dishes, instead of cooking the sauce twice.',
      deeper:
        '```sql\nWITH order_totals AS (…), spend AS (…)\nSELECT customer_id, spent,\n       (SELECT ROUND(AVG(spent)) FROM spend) AS avg_spent\nFROM spend\nWHERE spent > (SELECT AVG(spent) FROM spend)\nORDER BY spent DESC;\n-- 1 116360 | 3 86600 | 5 76480, avg 50940\n```\n\nIn PostgreSQL, a CTE referenced **two or more times** is computed once and stored (materialised) by default, so you also avoid recomputing it. One referenced only once is inlined like a subquery.',
      scene: { sql: SPEND_CTE + 'SELECT customer_id, spent, (SELECT ROUND(AVG(spent)) FROM spend) AS avg_spent\nFROM spend WHERE spent > (SELECT AVG(spent) FROM spend)\nORDER BY spent DESC;' },
    },
    {
      label: 'Monthly',
      tag: 'example',
      title: 'A real report: revenue per month',
      body:
        'Reports are where CTEs shine. This one makes a step called `monthly`: it rounds every order date down to the first of its month with `date_trunc`, then adds up the money, skipping cancelled orders. May 2024 was the best month at 94,480. February was the weakest at 30,000.',
      analogy: 'It’s like sorting a shoebox of receipts into one envelope per month, then writing the total on each envelope.',
      deeper:
        '```sql\nWITH monthly AS (\n  SELECT date_trunc(\'month\', o.order_date)::date AS month,\n         SUM(i.quantity * i.unit_price) AS revenue\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY 1)\nSELECT * FROM monthly ORDER BY month;\n-- Jan 69200 | Feb 30000 | Mar 75600 | Apr 36360 | May 94480\n```\n\n`date_trunc` is Postgres; MySQL uses `DATE_FORMAT(order_date, \'%Y-%m-01\')`, SQL Server `DATETRUNC(month, …)` (2022+) or `DATEFROMPARTS(YEAR(d), MONTH(d), 1)`. This `monthly` CTE is the starting point for month-over-month growth with `LAG` in chapter 6.',
      scene: { sql: 'WITH monthly AS (\n  SELECT date_trunc(\'month\', o.order_date)::date AS month,\n         SUM(i.quantity * i.unit_price) AS revenue\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\' GROUP BY 1)\nSELECT * FROM monthly ORDER BY month;' },
    },
    {
      label: 'Materialize',
      tag: 'tradeoff',
      title: 'Is a CTE computed once, or folded in?',
      body:
        'Does Postgres run a CTE separately, or blend it into the main query? Since version 12 it decides for you. If you use the CTE once, it is blended in, just like a subquery. You can force it to be worked out once and saved with `AS MATERIALIZED`, or force blending with `NOT MATERIALIZED`.',
      analogy: 'Sometimes it’s smart to prep a bowl ahead. Other times it’s faster to chop straight into the pan. Postgres usually picks, but you can tell it.',
      deeper:
        '```sql\nWITH dept_avg AS MATERIALIZED (\n  SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id)\nSELECT e.name, e.salary, ROUND(d.avg_sal) AS dept_avg\nFROM employees e JOIN dept_avg d ON d.dept_id = e.dept_id\nWHERE e.salary > d.avg_sal;\n```\n\nBefore PostgreSQL 12, every CTE was an **optimisation fence**: computed in full, with outer filters not pushed inside. That could be slow (or used on purpose as a hint). Since 12: side-effect-free CTEs referenced once are inlined; referenced twice or more, materialised. SQL Server always inlines CTEs (no materialisation), so a CTE used twice is computed twice there.',
      callout: { kind: 'tip', text: 'A CTE is about readability, not speed. In Postgres 12+ a once-used CTE performs like the same subquery.' },
      scene: { sql: 'WITH dept_avg AS MATERIALIZED (\n  SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id)\nSELECT e.name, e.salary, ROUND(d.avg_sal) AS dept_avg\nFROM employees e JOIN dept_avg d ON d.dept_id = e.dept_id\nWHERE e.salary > d.avg_sal;' },
    },
    {
      label: 'vs view',
      tag: 'tradeoff',
      title: 'CTE, subquery, temp table or view?',
      body:
        'A **CTE** names a step for one query. A **subquery** is the same idea, written inline. A **temp table** saves rows for your whole session, so many queries can reuse them. A **view** saves the *query itself* in the database, with a name, so anyone can use it later. Here we create a view called `dept_stats`, then read from it.',
      analogy: 'A CTE is a bowl for tonight’s dinner. A temp table is a lunchbox you keep until you go home. A view is a recipe card pinned in the kitchen for everyone.',
      deeper:
        '```sql\nCREATE OR REPLACE VIEW dept_stats AS\n  SELECT dept_id, COUNT(*) AS staff, ROUND(AVG(salary)) AS avg_sal\n  FROM employees GROUP BY dept_id;\nSELECT * FROM dept_stats ORDER BY dept_id;\n```\n\n- **Subquery / CTE**: one statement; no storage. CTEs can be reused within the statement and can be recursive.\n- **Temp table** (`CREATE TEMP TABLE x AS …`): real rows for the session; can be indexed and `ANALYZE`d; good for big multi-step ETL.\n- **View**: stored query, re-run on every read; shared and permissioned. A **materialized view** stores the rows and needs `REFRESH MATERIALIZED VIEW`.',
      scene: { sql: 'CREATE OR REPLACE VIEW dept_stats AS\n  SELECT dept_id, COUNT(*) AS staff, ROUND(AVG(salary)) AS avg_sal\n  FROM employees GROUP BY dept_id;\nSELECT * FROM dept_stats ORDER BY dept_id;' },
    },
    {
      label: 'Example',
      tag: 'example',
      title: 'Departments that beat the company average',
      body:
        'Let’s use two CTEs that don’t depend on each other. `dept_avg` holds each department’s average. `company` holds one number: the company-wide average, 113,000. Then the main query joins them and keeps departments above it. Only Engineering wins, averaging 121,000.',
      analogy: 'Two separate bowls, prepped side by side, then combined in the final dish.',
      deeper:
        '```sql\nWITH dept_avg AS (\n  SELECT dept_id, AVG(salary) AS avg_sal FROM employees\n  WHERE dept_id IS NOT NULL GROUP BY dept_id),\ncompany AS (SELECT AVG(salary) AS avg_all FROM employees)\nSELECT d.name, ROUND(a.avg_sal) AS dept_avg, ROUND(c.avg_all) AS company_avg\nFROM dept_avg a JOIN departments d ON d.dept_id = a.dept_id CROSS JOIN company c\nWHERE a.avg_sal > c.avg_all;\n-- Engineering 121000 113000\n```\n\n`CROSS JOIN` with a one-row CTE is a clean way to attach a constant to every row. The same question with a window function: `AVG(salary) OVER ()` next to a `GROUP BY` result.',
      scene: { sql: 'WITH dept_avg AS (SELECT dept_id, AVG(salary) AS avg_sal FROM employees\n  WHERE dept_id IS NOT NULL GROUP BY dept_id),\ncompany AS (SELECT AVG(salary) AS avg_all FROM employees)\nSELECT d.name, ROUND(a.avg_sal) AS dept_avg, ROUND(c.avg_all) AS company_avg\nFROM dept_avg a JOIN departments d ON d.dept_id = a.dept_id\nCROSS JOIN company c\nWHERE a.avg_sal > c.avg_all;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Name your steps',
      body:
        '`WITH name AS (…)` gives a step a name for one query. You can chain steps with commas, and use a step more than once. CTEs make long queries read top to bottom. Postgres may blend a CTE in or save it once. For results that must last longer, use a temp table or a view.',
      deeper:
        '```sql\nWITH dept_avg AS (\n  SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id\n)\nSELECT dept_id, ROUND(avg_sal) AS avg_sal FROM dept_avg ORDER BY avg_sal DESC;\n```\n\n- `WITH a AS (…), b AS (… a …) SELECT …`: later CTEs see earlier ones.\n- Postgres 12+: inlined if used once, materialised if used 2+ times; override with `[NOT] MATERIALIZED`.\n- Postgres also allows data-modifying CTEs (`WITH moved AS (DELETE … RETURNING *) INSERT …`).\n- Next: `WITH RECURSIVE`, a CTE that refers to itself.',
      scene: { sql: 'WITH dept_avg AS (\n  SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id\n)\nSELECT dept_id, ROUND(avg_sal) AS avg_sal\nFROM dept_avg\nORDER BY avg_sal DESC;' },
    },
  ],
  devNotes: [
    'Write multi-step analytics as a chain of CTEs, and test each one by selecting from it directly before adding the next.',
    'Give CTEs names that say what the rows are (`order_totals`, `monthly`, `ranked`), not `t1`, `t2`.',
    'In PostgreSQL 12+ CTEs aren’t optimisation fences any more. If you relied on that old behaviour as a planner hint, add `AS MATERIALIZED` explicitly.',
    'For large intermediate results reused across several statements, a temp table with an index and `ANALYZE` beats repeating a CTE in every query.',
  ],
  interview: [
    {
      q: 'What is a CTE and why would you use one instead of a subquery?',
      a: 'A **Common Table Expression** is a named, temporary result defined with `WITH name AS (…)` that exists for one statement. I use it for **readability**: steps read top to bottom instead of nested inside-out; for **reuse**: the same CTE can be referenced several times without copy-paste; and for **recursion** (`WITH RECURSIVE`), which subqueries can’t do. Performance is usually the same as the equivalent subquery: Postgres 12+ inlines once-referenced CTEs. Differences to mention: before Postgres 12, CTEs were always materialised (an optimisation fence), and SQL Server never materialises, so a CTE referenced twice runs twice there.',
    },
    {
      q: 'CTE vs temporary table vs view: when do you use each?',
      a: '**CTE**: scope is one statement; nothing is stored; best for structuring a single complex query. **Temporary table**: real rows stored for the session (or transaction); can be indexed and analysed; best when an expensive intermediate result is reused by several statements, or in ETL. **View**: a stored, named query that runs each time it’s read; best for sharing logic and controlling access (grant SELECT on the view, not the base tables). A **materialized view** stores the result and needs `REFRESH MATERIALIZED VIEW` (optionally `CONCURRENTLY`), good for slow dashboards that can be slightly stale.',
    },
    {
      q: 'Write a query that shows customers who spend more than the average customer.',
      a: '```sql\nWITH spend AS (\n  SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS spent\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  WHERE o.status <> \'cancelled\'\n  GROUP BY o.customer_id\n)\nSELECT c.name, s.spent\nFROM spend s JOIN customers c ON c.customer_id = s.customer_id\nWHERE s.spent > (SELECT AVG(spent) FROM spend);\n```\n\nThe CTE is referenced twice (the filter and the average), which is exactly where a CTE beats a derived table. On this data: Anil, Chetan and Esha (average 50,940). I’d confirm with the interviewer whether cancelled orders count.',
    },
  ],
  pitfalls: [
    'Thinking a CTE is stored or cached between queries. It disappears when the statement ends.',
    'Assuming CTEs are always faster (or always slower). In Postgres 12+ a once-used CTE is inlined; the choice is about readability.',
    'In SQL Server, forgetting the `;` before `WITH` when another statement precedes it, giving a confusing syntax error.',
    'Referencing a CTE before it is defined in the chain. Each CTE can only see the ones listed before it (unless it is recursive).',
  ],
};

/* ───────────────────────── Lesson 4: Recursive CTEs ───────────────────────── */
const recursiveCtes: Lesson = {
  id: 'sq-recursive-ctes',
  title: 'Recursive CTEs: Walking a Tree',
  minutes: 14,
  level: 'Advanced',
  summary: 'WITH RECURSIVE lets a query repeat itself, which is how you walk an org chart of any depth or generate a series of numbers or dates.',
  bigIdea: 'A recursive CTE is like a phone tree: the CEO calls her direct reports, each of them calls theirs, and it stops when nobody has anyone left to call.',
  learn: [
    'Why a normal self-join only goes one level deep',
    'The two halves of a recursive CTE: the anchor and the recursive step',
    'How to track the level and the full path down an org chart',
    'How recursion stops, and how to stop it running forever',
    'How to generate number and date series, and when to use generate_series',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'One level',
      tag: 'problem',
      title: 'A self-join only sees one level',
      body:
        'Each employee row stores their boss’s id in `manager_id`. Joining the table to itself shows each person’s direct boss. But who is in the CEO’s **whole** organisation, all the way down? Farhan’s boss is Arjun, whose boss is Meera, whose boss is Asha. One join per level, and we don’t know how many levels there are.',
      analogy: 'It’s like each person only knowing the phone number of their own boss. To reach the top, you’d have to keep calling up the chain, not knowing how many calls it takes.',
      deeper:
        '`employees.manager_id → employees.emp_id` makes a **hierarchy** (a tree) stored as an adjacency list.\n\n```sql\nSELECT e.name, m.name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nORDER BY e.emp_id;\n```\n\nTwo levels need two self-joins, three need three, and the depth can change as people are hired. SQL’s answer for “repeat until done” is a **recursive CTE** (`WITH RECURSIVE`), supported by Postgres, MySQL 8+, SQL Server (without the `RECURSIVE` keyword) and Oracle.',
      scene: { sql: 'SELECT e.name, m.name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nORDER BY e.emp_id;' },
    },
    {
      label: 'Anchor',
      tag: 'concept',
      title: 'Start with the anchor: the top of the tree',
      body:
        'A recursive CTE has two halves. The first half is the **anchor**: the starting rows. Here that’s the CEO, the only person with no boss (`manager_id IS NULL`). We also add a column `level` set to 1. On its own, the anchor is just a normal query that returns one row: Asha Rao.',
      analogy: 'The phone tree starts with one person: the CEO, holding the phone and ready to make the first calls.',
      deeper:
        'The **anchor member** runs exactly once and seeds the result.\n\n```sql\nSELECT emp_id, name, title, 1 AS level\nFROM employees\nWHERE manager_id IS NULL;\n-- 1 Asha Rao CEO 1\n```\n\nYou can anchor anywhere: `WHERE emp_id = 2` would start the walk at Vikram and return only his part of the tree.',
      scene: { sql: 'SELECT emp_id, name, title, 1 AS level\nFROM employees\nWHERE manager_id IS NULL;' },
    },
    {
      label: 'Recurse',
      tag: 'concept',
      title: 'The recursive step: find the next level',
      body:
        'The second half, after `UNION ALL`, joins employees to **the CTE itself**: “find everyone whose boss is in the rows we found last time”. First round finds Asha’s 4 direct reports. Next round finds their reports, and so on. When a round finds nobody new, it stops. All 15 people appear, with levels 1 to 4.',
      analogy: 'Each person who just got a call phones their own team. When a round of calls reaches people with no team, the phone tree goes quiet.',
      deeper:
        '```sql\nWITH RECURSIVE org AS (\n  SELECT emp_id, name, manager_id, 1 AS level\n  FROM employees WHERE manager_id IS NULL          -- anchor\n  UNION ALL\n  SELECT e.emp_id, e.name, e.manager_id, org.level + 1\n  FROM employees e JOIN org ON e.manager_id = org.emp_id  -- recursive\n)\nSELECT * FROM org ORDER BY level, emp_id;\n```\n\nHow it runs: the anchor fills a **working table**. Each iteration runs the recursive member against **only the previous iteration’s rows**, appends the result, and makes those the new working table. When an iteration returns zero rows, it stops. It is a breadth-first walk: level 2 rows all appear before level 3.',
      callout: { kind: 'key', text: 'Anchor (runs once) UNION ALL recursive step (runs on the last round’s rows) until a round returns nothing.' },
      scene: { sql: 'WITH RECURSIVE org AS (\n  SELECT emp_id, name, manager_id, 1 AS level\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, e.name, e.manager_id, org.level + 1\n  FROM employees e JOIN org ON e.manager_id = org.emp_id\n)\nSELECT * FROM org ORDER BY level, emp_id;' },
    },
    {
      label: 'Paths',
      tag: 'technique',
      title: 'Build the path as you go',
      body:
        'We can carry more than a level number down the tree. Here each row carries a `path`: its boss’s path, then an arrow, then its own name. Sorting by path draws the org chart nicely, each team under its boss. You can read “Asha Rao > Vikram Iyer > Rohan Das > Karan Mehta” straight off the screen.',
      analogy: 'Each caller tells the next person the whole chain so far: “Asha called Vikram, who called Rohan, who is now calling you.”',
      deeper:
        '```sql\nWITH RECURSIVE org AS (\n  SELECT emp_id, name, 1 AS level, name::text AS path\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, e.name, org.level + 1, org.path || \' > \' || e.name\n  FROM employees e JOIN org ON e.manager_id = org.emp_id\n)\nSELECT level, path FROM org ORDER BY path;\n```\n\nThe anchor and recursive member must have **matching column types**. `name::text` is needed because `\'…\' || name` produces `text`; in SQL Server you’d `CAST(name AS VARCHAR(1000))` in both halves, or get a type-mismatch error. Postgres can also use `ARRAY[emp_id]` paths, which sort correctly by id.',
      scene: { sql: 'WITH RECURSIVE org AS (\n  SELECT emp_id, name, 1 AS level, name::text AS path\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, e.name, org.level + 1, org.path || \' > \' || e.name\n  FROM employees e JOIN org ON e.manager_id = org.emp_id\n)\nSELECT level, path FROM org ORDER BY path;' },
    },
    {
      label: 'Subtree',
      tag: 'example',
      title: 'Everyone under one manager',
      body:
        'Change the anchor to start somewhere else. Starting at Vikram (id 2) gives his whole team: Rohan, Priya and Zoya report to him, and Karan and Sneha report to Rohan. Six people including Vikram. This is the classic “find all reports, direct or indirect” interview question.',
      analogy: 'Instead of starting the phone tree at the CEO, start it at one manager. Only their part of the company gets a call.',
      deeper:
        '```sql\nWITH RECURSIVE team AS (\n  SELECT emp_id, name, title FROM employees WHERE emp_id = 2\n  UNION ALL\n  SELECT e.emp_id, e.name, e.title\n  FROM employees e JOIN team t ON e.manager_id = t.emp_id\n)\nSELECT * FROM team;\n-- Vikram, Rohan, Priya, Zoya, Karan, Sneha\n```\n\nTo walk **up** instead (someone’s chain of bosses), flip the join: `JOIN chain c ON m.emp_id = c.manager_id`. Starting at Farhan (id 10) gives Farhan → Arjun → Meera → Asha.',
      scene: { sql: 'WITH RECURSIVE team AS (\n  SELECT emp_id, name, title FROM employees WHERE emp_id = 2\n  UNION ALL\n  SELECT e.emp_id, e.name, e.title\n  FROM employees e JOIN team t ON e.manager_id = t.emp_id\n)\nSELECT * FROM team;' },
    },
    {
      label: 'Counting',
      tag: 'technique',
      title: 'Recursion without a table: count to 10',
      body:
        'Recursion doesn’t need a table at all. The anchor is just the number 1. The recursive step adds 1 to the last number, but only `WHERE n < 10`. That `WHERE` is the **stop rule**. When n reaches 10, the step returns nothing, and the recursion ends. You get the numbers 1 to 10.',
      analogy: 'It’s like a child counting steps up a staircase: “one, two, three…”, stopping at the top step.',
      deeper:
        '```sql\nWITH RECURSIVE nums AS (\n  SELECT 1 AS n\n  UNION ALL\n  SELECT n + 1 FROM nums WHERE n < 10\n)\nSELECT n FROM nums;\n-- 1 … 10\n```\n\nThe **termination condition** lives in the recursive member’s `WHERE` (or in a join that eventually finds no rows, as in the org chart). Number series are handy for filling gaps, building test data, or splitting strings. SQL Server limits recursion to 100 levels by default (`OPTION (MAXRECURSION n)`); MySQL uses `cte_max_recursion_depth` (default 1000).',
      scene: { sql: 'WITH RECURSIVE nums AS (\n  SELECT 1 AS n\n  UNION ALL\n  SELECT n + 1 FROM nums WHERE n < 10\n)\nSELECT n FROM nums;' },
    },
    {
      label: 'Stop it',
      tag: 'tradeoff',
      title: 'Forget the stop rule and it never ends',
      body:
        'Here the `WHERE n < 10` is gone. Nothing tells the recursion to stop, so it would count forever. It only works because the outer `LIMIT 5` stops asking after five rows. Never rely on that! A real bug like this, or a loop in the data (A is B’s boss and B is A’s boss), can freeze a database.',
      analogy: 'A phone tree where two people keep calling each other back would never go quiet. Someone has to say “I’ve already been called, stop.”',
      deeper:
        '```sql\nWITH RECURSIVE nums AS (\n  SELECT 1 AS n UNION ALL SELECT n + 1 FROM nums   -- no stop rule!\n)\nSELECT n FROM nums LIMIT 5;   -- Postgres stops pulling rows; don’t rely on it\n```\n\nGuards against runaway recursion:\n\n- a depth limit: `WHERE org.level < 20`;\n- cycle detection with a path array: `WHERE e.emp_id <> ALL (org.seen)`;\n- Postgres 14+ `CYCLE emp_id SET is_cycle USING path`;\n- `UNION` instead of `UNION ALL` drops rows already seen (only helps if whole rows repeat).\n\nSQL Server and MySQL raise an error at their recursion limit; Postgres has no limit.',
      callout: { kind: 'warn', text: 'Every recursive CTE needs a stop rule. On real data, also guard against cycles with a depth limit or a visited-path check.' },
      scene: { sql: 'WITH RECURSIVE nums AS (\n  SELECT 1 AS n\n  UNION ALL\n  SELECT n + 1 FROM nums\n)\nSELECT n FROM nums LIMIT 5;' },
    },
    {
      label: 'Dates',
      tag: 'technique',
      title: 'Generate a calendar of days',
      body:
        'The same trick works with dates. Start at 1 May 2024 and keep adding one day until 8 May. Now we have a row for **every** day, even days when nothing happened. That matters for reports: a chart should show a day with zero logins, not skip it.',
      analogy: 'It’s like printing a blank calendar page first, so every day has a box, even the empty ones.',
      deeper:
        '```sql\nWITH RECURSIVE days AS (\n  SELECT DATE \'2024-05-01\' AS day\n  UNION ALL\n  SELECT day + 1 FROM days WHERE day < DATE \'2024-05-08\'\n)\nSELECT day FROM days;\n-- 8 rows, 2024-05-01 … 2024-05-08\n```\n\nIn Postgres `date + integer` adds days. In MySQL use `day + INTERVAL 1 DAY`, in SQL Server `DATEADD(day, 1, day)`. A recursive date CTE is the portable way to build a calendar in MySQL and SQL Server, which lack Postgres’s `generate_series` (SQL Server 2022 added `GENERATE_SERIES` for numbers).',
      scene: { sql: 'WITH RECURSIVE days AS (\n  SELECT DATE \'2024-05-01\' AS day\n  UNION ALL\n  SELECT day + 1 FROM days WHERE day < DATE \'2024-05-08\'\n)\nSELECT day FROM days;' },
    },
    {
      label: 'generate_series',
      tag: 'example',
      title: 'The shortcut: generate_series',
      body:
        'Postgres has a built-in shortcut, `generate_series`, that makes the list of days in one line. We LEFT JOIN the logins onto every day and count them. Look at 7 May: **0** logins. Without the calendar, that day would simply be missing from the report, and nobody would notice the gap.',
      analogy: 'Instead of drawing the calendar by hand, you buy a printed one. Then you stick a sticker on each day someone logged in.',
      deeper:
        '```sql\nSELECT d::date AS day, COUNT(l.user_id) AS logins\nFROM generate_series(DATE \'2024-05-01\', DATE \'2024-05-08\', INTERVAL \'1 day\') AS d\nLEFT JOIN logins l ON l.login_date = d::date\nGROUP BY d ORDER BY d;\n-- 05-01 3 | 05-02 2 | 05-03 2 | 05-04 2 | 05-05 2 | 05-06 1 | 05-07 0 | 05-08 1\n```\n\nTwo details: `COUNT(l.user_id)` (not `COUNT(*)`) so an empty day counts 0, not 1; and `generate_series` over dates returns `timestamp`, hence `d::date`. `generate_series(1, 10)` makes integers. In interviews, say “I’d use a calendar table or generate_series to fill missing dates”.',
      scene: { sql: 'SELECT d::date AS day, COUNT(l.user_id) AS logins\nFROM generate_series(DATE \'2024-05-01\', DATE \'2024-05-08\',\n                     INTERVAL \'1 day\') AS d\nLEFT JOIN logins l ON l.login_date = d::date\nGROUP BY d ORDER BY d;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Anchor, step, stop',
      body:
        'A recursive CTE has an **anchor** (where to start), a **recursive step** (how to get the next rows from the last ones), joined by `UNION ALL`, and a **stop rule**. Use it for trees of unknown depth and for series. This last query counts people at each level: 1 CEO, then 4, 6 and 4.',
      deeper:
        '```sql\nWITH RECURSIVE org AS (\n  SELECT emp_id, 1 AS level FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, org.level + 1\n  FROM employees e JOIN org ON e.manager_id = org.emp_id\n)\nSELECT level, COUNT(*) AS people FROM org GROUP BY level ORDER BY level;\n-- 1:1 | 2:4 | 3:6 | 4:4\n```\n\n- Recursive member sees only the previous iteration’s rows.\n- Column types must match across the `UNION ALL`.\n- No aggregates, `LIMIT` or outer joins on the CTE inside the recursive member (Postgres rules).\n- Uses: org charts, bill of materials, category trees, graph reachability, date and number series.',
      scene: { sql: 'WITH RECURSIVE org AS (\n  SELECT emp_id, 1 AS level FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, org.level + 1\n  FROM employees e JOIN org ON e.manager_id = org.emp_id\n)\nSELECT level, COUNT(*) AS people FROM org GROUP BY level ORDER BY level;' },
    },
  ],
  devNotes: [
    'Always add a depth guard (`WHERE level < 50`) or a cycle check to recursive CTEs that walk user-editable data. One bad `manager_id` can create a loop.',
    'Index the foreign key the recursion joins on (`employees(manager_id)`). Each iteration is a join, and without the index each one is a full scan.',
    'Cast text columns in the anchor (`name::text`, or `CAST(… AS VARCHAR(1000))` in SQL Server) so the recursive member’s concatenations have a matching type.',
    'For reports with dates, generate the full date range (generate_series or a calendar table) and LEFT JOIN facts onto it, so missing days show as zero.',
  ],
  interview: [
    {
      q: 'Explain how a recursive CTE executes.',
      a: 'It has an **anchor member** and a **recursive member** combined with `UNION ALL`. The engine runs the anchor once and puts its rows in a working table. Then it repeatedly runs the recursive member, which references the CTE name, but that reference only sees the rows produced by the **previous iteration**. New rows are appended to the result and become the next working table. When an iteration produces no rows, it stops, and the full accumulated result is returned. With `UNION` instead of `UNION ALL`, duplicate rows are discarded, which can also stop cycles of identical rows. It’s effectively a breadth-first traversal.',
    },
    {
      q: 'Given employees(emp_id, manager_id), list every employee with their level and their chain of command from the CEO.',
      a: '```sql\nWITH RECURSIVE org AS (\n  SELECT emp_id, name, 1 AS level, name::text AS path\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, e.name, org.level + 1, org.path || \' > \' || e.name\n  FROM employees e JOIN org ON e.manager_id = org.emp_id\n  WHERE org.level < 50          -- safety guard\n)\nSELECT level, path FROM org ORDER BY path;\n```\n\nOn this data the deepest level is 4 (for example Asha > Vikram > Rohan > Karan). I’d mention indexing `manager_id` and the cycle guard.',
    },
    {
      q: 'How do you protect a recursive query against cycles?',
      a: 'Options, from simplest: a **depth limit** in the recursive member (`WHERE level < N`); a **visited path**, carrying an array of ids and refusing to revisit (`WHERE e.emp_id <> ALL (org.seen)`, appending `org.seen || e.emp_id`); in Postgres 14+, the standard **`CYCLE` clause**: `CYCLE emp_id SET is_cycle USING path`, which marks and stops cyclic rows. `UNION` instead of `UNION ALL` helps only if entire rows repeat, which isn’t true once you carry a level or path. Engines differ: SQL Server stops at `MAXRECURSION` (100 by default) with an error, MySQL at `cte_max_recursion_depth`, and Postgres has no built-in limit.',
    },
    {
      q: 'Show daily login counts for 1–8 May 2024, including days with no logins.',
      a: '```sql\nSELECT d::date AS day, COUNT(l.user_id) AS logins\nFROM generate_series(DATE \'2024-05-01\', DATE \'2024-05-08\', INTERVAL \'1 day\') d\nLEFT JOIN logins l ON l.login_date = d::date\nGROUP BY d ORDER BY d;\n```\n\nThe key ideas: generate the full date spine first, then LEFT JOIN, and count a column from the right table so empty days give 0. 7 May shows 0 here. Without `generate_series` (MySQL / SQL Server), I’d build the spine with a recursive CTE or a calendar table.',
    },
  ],
  pitfalls: [
    'Leaving out the stop rule, or walking data that contains a cycle. The query runs until it hits a limit or exhausts memory.',
    'Mismatched column types between the anchor and the recursive member (for example `VARCHAR(50)` vs a longer concatenation), which errors in SQL Server and Postgres.',
    'Using `COUNT(*)` after a LEFT JOIN onto a date spine. Empty days then count as 1, not 0.',
    'Ordering by a text path to show a hierarchy, then being surprised when ids sort as text (“10” before “2”). Use names or an array path.',
  ],
};

/* ───────────────────────── Lesson 5: Set operations ───────────────────────── */
const setOperations: Lesson = {
  id: 'sq-set-operations',
  title: 'UNION, INTERSECT & EXCEPT',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Set operations stack the results of two queries on top of each other: all rows, rows in both, or rows in one but not the other.',
  bigIdea: 'Set operations are like combining two guest lists: keep everyone, cross out repeats, keep only people on both lists, or only people on the first.',
  learn: [
    'How UNION ALL stacks two results, and UNION removes repeats',
    'How INTERSECT keeps rows found in both results',
    'How EXCEPT keeps rows from the first result that aren’t in the second',
    'The rules: same number of columns, compatible types, names from the first query',
    'How set operations treat NULLs differently from NOT IN',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Stack',
      tag: 'problem',
      title: 'Two tables, one list',
      body:
        'The company wants one list of **everyone**: employees and customers. They live in two different tables. A JOIN glues tables **side by side**, which isn’t what we want. We want to stack one list **on top of** the other. `UNION ALL` does exactly that: 15 employees plus 7 customers make 22 rows.',
      analogy: 'You have two guest lists on two sheets of paper. You tape one sheet under the other to make one long list.',
      deeper:
        'A JOIN combines **columns** (wider rows); a set operation combines **rows** (a longer result).\n\n```sql\nSELECT name, \'employee\' AS kind FROM employees\nUNION ALL\nSELECT name, \'customer\' FROM customers;\n-- 22 rows\n```\n\nAdding a constant column like `kind` is a common trick so you can still tell where each row came from. The set operators are `UNION [ALL]`, `INTERSECT [ALL]` and `EXCEPT [ALL]` (Oracle calls `EXCEPT` `MINUS`).',
      scene: { sql: 'SELECT name, \'employee\' AS kind FROM employees\nUNION ALL\nSELECT name, \'customer\' FROM customers;' },
    },
    {
      label: 'ALL',
      tag: 'concept',
      title: 'UNION ALL keeps every row',
      body:
        'Let’s list cities: where our offices are, and where our customers live. `UNION ALL` keeps **every** row, repeats included. Mumbai shows up three times and Bengaluru three times. We get 12 rows: 5 office rows plus 7 customer rows. It is fast, because SQL just pastes the lists together and doesn’t check anything.',
      analogy: 'Taping the lists together without reading them. If a name is on both sheets, it’s simply there twice.',
      deeper:
        '```sql\nSELECT location AS city FROM departments\nUNION ALL\nSELECT city FROM customers;\n-- 12 rows: Mumbai ×3, Bengaluru ×3, …\n```\n\n`UNION ALL` is a simple **Append**: no sort, no hash, results can stream immediately. Use it whenever duplicates are impossible (for example, the two halves filter different ranges) or when you actually want them, such as before a `GROUP BY` that counts occurrences.',
      scene: { sql: 'SELECT location AS city FROM departments\nUNION ALL\nSELECT city FROM customers;' },
    },
    {
      label: 'UNION',
      tag: 'concept',
      title: 'UNION removes repeats',
      body:
        'Drop the word `ALL` and you get plain `UNION`. Now SQL checks the combined list and removes repeated rows. Each city appears once: 8 different cities. That checking costs extra work, so only use `UNION` when you really want repeats gone.',
      analogy: 'This time you read the long list and cross out every name you’ve already seen.',
      deeper:
        '```sql\nSELECT location AS city FROM departments\nUNION\nSELECT city FROM customers\nORDER BY city;\n-- Ahmedabad, Bengaluru, Delhi, Hyderabad, Kochi, Kolkata, Mumbai, Pune\n```\n\n`UNION` = `UNION ALL` + `DISTINCT` over the **whole row**. Duplicates are removed even if they came from the same side. The engine needs a sort or a hash aggregate, which costs memory and time on big results. A common interview question is “UNION vs UNION ALL”: the answer is de-duplication, and therefore performance.',
      callout: { kind: 'key', text: 'UNION ALL keeps duplicates and is cheaper. UNION removes duplicates and costs a sort or hash. Default to UNION ALL.' },
      scene: { sql: 'SELECT location AS city FROM departments\nUNION\nSELECT city FROM customers\nORDER BY city;' },
    },
    {
      label: 'INTERSECT',
      tag: 'concept',
      title: 'INTERSECT: only rows on both lists',
      body:
        '`INTERSECT` keeps only rows that appear in **both** results. Which cities have both an office and a customer? Mumbai and Bengaluru. Pune has an office but no customers. Delhi has a customer but no office. Neither makes the cut.',
      analogy: 'You lay the two guest lists side by side and circle only the names that are on both.',
      deeper:
        '```sql\nSELECT location AS city FROM departments\nINTERSECT\nSELECT city FROM customers;\n-- Mumbai, Bengaluru\n```\n\nLike `UNION`, plain `INTERSECT` returns distinct rows; `INTERSECT ALL` keeps duplicates up to the smaller count. The same result could be written with `EXISTS` or an inner join plus `DISTINCT`. MySQL only added `INTERSECT` and `EXCEPT` in 8.0.31, so older MySQL needs those rewrites.',
      scene: { sql: 'SELECT location AS city FROM departments\nINTERSECT\nSELECT city FROM customers;' },
    },
    {
      label: 'EXCEPT',
      tag: 'concept',
      title: 'EXCEPT: on the first list, not the second',
      body:
        '`EXCEPT` keeps rows from the **first** result that are **not** in the second. Which customer cities have no office? Ahmedabad, Delhi, Hyderabad, Kochi and Kolkata: five cities where we might open one. Order matters: swap the two queries and you get offices with no customers, which is Pune.',
      analogy: 'Start with the first guest list and cross out everyone who is also on the second list. Whoever is left is your answer.',
      deeper:
        '```sql\nSELECT city FROM customers\nEXCEPT\nSELECT location FROM departments\nORDER BY city;\n-- Ahmedabad, Delhi, Hyderabad, Kochi, Kolkata\n```\n\n`A EXCEPT B` is not symmetric. Oracle spells it `MINUS`. `UNION` and `INTERSECT` are commutative; `EXCEPT` is not. Precedence: `INTERSECT` binds tighter than `UNION`/`EXCEPT`, so use brackets when you mix them.',
      scene: { sql: 'SELECT city FROM customers\nEXCEPT\nSELECT location FROM departments\nORDER BY city;' },
    },
    {
      label: 'Anti-join',
      tag: 'technique',
      title: 'EXCEPT as an anti-join',
      body:
        '`EXCEPT` gives a short way to find “who never ordered”: all customer ids, minus the ids that appear in orders. The answer is customer 7, Gita. It only returns the columns you compared, so you’d join back to get her name. A bonus: `EXCEPT` treats two empty values (NULLs) as equal, so the NOT IN trap can’t happen.',
      analogy: 'All the houses on the street, minus the houses that got letters, leaves the houses that got nothing.',
      deeper:
        '```sql\nSELECT customer_id FROM customers\nEXCEPT\nSELECT customer_id FROM orders;\n-- 7\n```\n\nSet operations compare rows with **IS NOT DISTINCT FROM**, so NULL equals NULL. For example, `SELECT email FROM employees EXCEPT SELECT email FROM customers` removes the NULL row, because both tables contain a NULL email. That is the opposite of `NOT IN`, where a NULL makes everything unknown. Downside: `EXCEPT` compares whole rows, so add more columns and the meaning changes.',
      scene: { sql: 'SELECT customer_id FROM customers\nEXCEPT\nSELECT customer_id FROM orders;' },
    },
    {
      label: 'Rules',
      tag: 'problem',
      title: 'The rule: columns must line up',
      body:
        'Set operations stack rows, so both queries must have the **same number of columns**, in the same order, with types that fit together. Here the top query has two columns and the bottom has one. Postgres refuses: “each UNION query must have the same number of columns”. Number stacked on text fails too.',
      analogy: 'You can only tape two lists together if their columns line up: name above name, phone above phone.',
      deeper:
        '```sql\nSELECT name, salary FROM employees\nUNION\nSELECT name FROM customers;\n-- ERROR: each UNION query must have the same number of columns\nSELECT salary FROM employees\nUNION\nSELECT name FROM customers;\n-- ERROR: UNION types numeric and text cannot be matched\n```\n\nColumns are matched **by position**, not by name. `SELECT name, city … UNION SELECT city, name …` runs fine and silently mixes the columns. MySQL and SQLite are looser on types and convert values implicitly, which hides bugs. Cast explicitly: `salary::text`.',
      callout: { kind: 'warn', text: 'Columns are matched by position, not by name. Swapped columns run without any error and give wrong results.' },
      scene: { sql: 'SELECT name, salary FROM employees\nUNION\nSELECT name FROM customers;' },
    },
    {
      label: 'Names & sort',
      tag: 'technique',
      title: 'Names come from the first query; ORDER BY goes last',
      body:
        'Here the columns line up: two on each side, and we turned the salary into text with `::text` so it can sit above the city. The column names come from the **first** query: `name` and `detail`. One `ORDER BY` at the very end sorts the **whole** combined list, not just the bottom half.',
      analogy: 'The headings at the top of the first sheet become the headings for the whole taped-together list.',
      deeper:
        '```sql\nSELECT name, salary::text AS detail FROM employees WHERE dept_id = 4\nUNION ALL\nSELECT name, city FROM customers WHERE city = \'Mumbai\'\nORDER BY name;\n-- Anil Kumar Mumbai | Lakshmi Pillai 115000.00 | Tarun Gupta 60000.00\n```\n\n- Output column names (and aliases usable in `ORDER BY`) come from the first branch.\n- `ORDER BY` and `LIMIT` apply to the whole result. To sort or limit one branch, wrap it in brackets: `(SELECT … ORDER BY x LIMIT 3) UNION ALL (…)`.\n- `WHERE` belongs to each branch separately.',
      scene: { sql: 'SELECT name, salary::text AS detail FROM employees WHERE dept_id = 4\nUNION ALL\nSELECT name, city FROM customers WHERE city = \'Mumbai\'\nORDER BY name;' },
    },
    {
      label: 'Dup emails',
      tag: 'example',
      title: 'Find duplicate emails across both tables',
      body:
        'Is any email used more than once anywhere? Stack all emails with `UNION ALL` (we **want** the repeats this time), then group and count. `anil@mail.com` appears twice: two customers share it. We filter out empty emails first, or the three NULLs would show up as one fake “duplicate”.',
      analogy: 'Tape both lists together, then tally how often each email appears. Anything with a tally of two or more is a duplicate.',
      deeper:
        '```sql\nSELECT email, COUNT(*) AS times\nFROM (SELECT email FROM employees\n      UNION ALL\n      SELECT email FROM customers) AS all_emails\nWHERE email IS NOT NULL\nGROUP BY email HAVING COUNT(*) > 1;\n-- anil@mail.com 2\n```\n\nThis must be `UNION ALL`. Plain `UNION` would already collapse the duplicates and return nothing. `GROUP BY` puts NULLs in one group, so without the `WHERE` you’d get a NULL row with count 3 (two employees and one customer have no email).',
      scene: { sql: 'SELECT email, COUNT(*) AS times\nFROM (SELECT email FROM employees\n      UNION ALL\n      SELECT email FROM customers) AS all_emails\nWHERE email IS NOT NULL\nGROUP BY email HAVING COUNT(*) > 1;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Four ways to combine two lists',
      body:
        '`UNION ALL` keeps every row. `UNION` removes repeats. `INTERSECT` keeps rows found in both. `EXCEPT` keeps rows in the first but not the second. Both sides need the same number of columns with matching types. This last query finds customers who both ordered and logged in: 1, 2, 3 and 5.',
      deeper:
        '```sql\nSELECT customer_id FROM orders\nINTERSECT\nSELECT user_id FROM logins\nORDER BY customer_id;\n-- 1, 2, 3, 5\n```\n\n- Columns: same count, compatible types, matched by position; names from the first branch.\n- `UNION`/`INTERSECT`/`EXCEPT` de-duplicate; add `ALL` to keep duplicates.\n- NULLs compare as equal in set operations.\n- `INTERSECT` has higher precedence than `UNION` and `EXCEPT`.\n- Prefer `UNION ALL` unless de-duplication is required.',
      scene: { sql: 'SELECT customer_id FROM orders\nINTERSECT\nSELECT user_id FROM logins\nORDER BY customer_id;' },
    },
  ],
  devNotes: [
    'Default to `UNION ALL`. Reach for `UNION` only when duplicates are possible and unwanted, because the de-duplication adds a sort or hash over the whole result.',
    'Add a literal “source” column (`\'employee\' AS kind`) when stacking tables, so downstream code can tell rows apart.',
    'Cast to a common type explicitly in every branch (`salary::text`, `CAST(x AS VARCHAR)`), rather than relying on implicit conversions that differ between engines.',
    'Put `ORDER BY`/`LIMIT` for a single branch in brackets; at the end of the statement they apply to the whole combined result.',
  ],
  interview: [
    {
      q: 'What is the difference between UNION and UNION ALL?',
      a: '`UNION ALL` concatenates the two result sets and keeps every row, including duplicates. `UNION` does the same and then removes duplicate rows, comparing whole rows (NULLs count as equal), which requires a sort or hash aggregate. So `UNION` is slower and uses more memory, and it also removes duplicates that came from the same branch. I use `UNION ALL` by default, and `UNION` only when I need distinct rows. For example, stacking emails to find duplicates must use `UNION ALL`, or the duplicates vanish before you can count them.',
    },
    {
      q: 'What rules must the queries in a UNION follow?',
      a: 'Each branch must return the **same number of columns**, and corresponding columns must have **compatible types** (Postgres errors with “UNION types numeric and text cannot be matched”). Columns are matched **by position**, not by name, and the result’s column names come from the **first** branch. `ORDER BY` and `LIMIT` at the end apply to the whole result; to apply them to one branch, put that branch in brackets. Each branch can have its own `WHERE`, `GROUP BY` and `HAVING`.',
    },
    {
      q: 'Find cities where we have customers but no office. Give two approaches.',
      a: '```sql\n-- set operation\nSELECT city FROM customers\nEXCEPT\nSELECT location FROM departments;\n-- anti-join\nSELECT DISTINCT c.city FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM departments d WHERE d.location = c.city);\n```\n\nBoth return Ahmedabad, Delhi, Hyderabad, Kochi and Kolkata. `EXCEPT` is concise, returns distinct rows, and treats NULL as equal to NULL; `NOT EXISTS` lets me return other columns of the customer rows. In old MySQL (before 8.0.31) there is no `EXCEPT`, so the anti-join is the portable choice.',
    },
  ],
  pitfalls: [
    'Using `UNION` out of habit. It silently removes legitimate duplicate rows and adds a costly de-duplication step.',
    'Relying on column names to line up branches. Columns are matched by position, so swapped columns run fine and mix up the data.',
    'Expecting `ORDER BY` inside the second branch to sort only that branch. Without brackets it sorts the entire result.',
    'Forgetting that `EXCEPT` and `INTERSECT` compare whole rows. Adding one extra column can change which rows match.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sq-sub',
  num: 5,
  title: 'Subqueries & CTEs',
  blurb: 'Queries inside queries, named steps with WITH, recursive walks down an org chart, and stacking results with UNION, INTERSECT and EXCEPT.',
  lessons: [subqueries, existsVsIn, ctes, recursiveCtes, setOperations],
  quiz: [
    {
      q: 'What does this return? `SELECT name FROM departments WHERE dept_id NOT IN (SELECT dept_id FROM employees);` (some employees have a NULL dept_id, and Research has no employees)',
      options: ['Only Research', 'All five departments', 'No rows at all', 'An error about NULL values'],
      answer: 2,
      explain: 'One NULL in the subquery makes `x NOT IN (…)` UNKNOWN for every x that isn’t in the list, so WHERE keeps nothing. NOT EXISTS returns Research.',
    },
    {
      q: 'Which subquery is correlated?',
      options: [
        '`WHERE salary > (SELECT AVG(salary) FROM employees)`',
        '`WHERE customer_id IN (SELECT customer_id FROM orders)`',
        '`FROM (SELECT dept_id, AVG(salary) FROM employees GROUP BY dept_id) d`',
        '`WHERE salary > (SELECT AVG(x.salary) FROM employees x WHERE x.dept_id = e.dept_id)`',
      ],
      answer: 3,
      explain: 'It references `e.dept_id` from the outer query, so it is logically re-evaluated for every outer row. The others are self-contained.',
    },
    {
      q: 'You need a single list of all employee and customer names, keeping everyone even if two people share a name, as fast as possible. Which operator fits?',
      options: ['UNION ALL', 'UNION', 'INTERSECT', 'FULL OUTER JOIN'],
      answer: 0,
      explain: 'UNION ALL stacks the rows without de-duplicating, so it keeps everyone and skips the sort or hash that UNION needs.',
    },
    {
      q: 'What is the purpose of the anchor member in a recursive CTE?',
      options: [
        'It defines when the recursion stops',
        'It produces the starting rows and runs exactly once',
        'It removes duplicate rows between iterations',
        'It runs once per row of the final result',
      ],
      answer: 1,
      explain: 'The anchor seeds the working table once. The recursive member then runs repeatedly on the previous iteration’s rows until it returns nothing.',
    },
    {
      q: 'In PostgreSQL 12+, what happens to a side-effect-free CTE that is referenced only once?',
      options: [
        'It is always materialised into a temporary table',
        'It is stored and can be reused by later queries in the session',
        'It is inlined into the main query, like a subquery',
        'It is executed once per row of the outer query',
      ],
      answer: 2,
      explain: 'Since Postgres 12, once-referenced CTEs are inlined so filters can be pushed down. Use `AS MATERIALIZED` to force the old behaviour.',
    },
    {
      q: 'What does `SELECT name FROM employees WHERE salary = (SELECT salary FROM employees WHERE dept_id = 2);` do on our data (Sales has four people)?',
      options: [
        'Returns everyone in Sales',
        'Returns the first matching employee',
        'Returns no rows',
        'Fails: more than one row returned by a subquery used as an expression',
      ],
      answer: 3,
      explain: '`=` needs a scalar subquery. Four rows come back, so Postgres raises a run-time error. Use IN, ANY/ALL or an aggregate instead.',
    },
    {
      q: 'You want each customer and their order count, and customers with no orders must show 0. Which query is correct?',
      options: [
        '`SELECT c.name, COUNT(*) FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.name`',
        '`SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id) FROM customers c`',
        '`SELECT c.name, COUNT(o.order_id) FROM customers c JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.name`',
        '`SELECT name, COUNT(*) FROM customers WHERE customer_id IN (SELECT customer_id FROM orders) GROUP BY name`',
      ],
      answer: 1,
      explain: 'The correlated COUNT(*) returns 0 when no orders match. The LEFT JOIN version counts the NULL-padded row as 1, and the inner join and IN versions drop Gita entirely.',
    },
  ],
  terms: {
    CTE: { full: 'Common Table Expression', desc: 'A named temporary result defined with WITH name AS (…) that exists only for one SQL statement.' },
  },
};

export default chapter;
