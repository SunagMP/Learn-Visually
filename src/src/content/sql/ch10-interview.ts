import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Ranking problems ───────────────────────── */
const rankingProblems: Lesson = {
  id: 'sq-ranking-problems',
  title: 'Ranking Problems: Second Highest, Top-N, Duplicates',
  minutes: 15,
  level: 'Advanced',
  summary: 'The most asked SQL interview family: find the Nth highest, the top N per group, the latest row, and the duplicates.',
  bigIdea: 'Ranking problems are like handing out medals at a sports day: decide how to sort, decide what to do with ties, then pick the places you want.',
  learn: [
    'Several ways to find the second-highest salary, and the trap in each',
    'Nth highest overall and per department with DENSE_RANK',
    'Top N per group with ROW_NUMBER',
    'Keeping only the latest row per customer (and PostgreSQL’s DISTINCT ON)',
    'Finding duplicate values with GROUP BY and HAVING',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Warm-up',
      tag: 'problem',
      title: 'The famous question: second-highest salary',
      body:
        'Almost every SQL interview starts here: “Find the second-highest salary.” The highest is easy: **MAX** gives 250,000, the CEO. But SQL has no “second MAX” button. We need a trick. Let’s solve it several ways, because interviewers love asking “can you do it another way?”',
      analogy: 'At sports day, finding the winner is easy: who crossed the line first? Silver is harder: you have to ignore the winner and look again.',
      deeper:
        '```sql\nSELECT MAX(salary) FROM employees;   -- 250000.00\n```\n\nBefore writing anything, **clarify** with the interviewer:\n- Second-highest **distinct** value, or the second row? (Rohan and Priya tie at 120,000.)\n- What if there is no second value: return `NULL`, or no row?\n- One answer, or one per group?\n\nThese questions are half the score. The classic LeetCode version (#176) wants the second **distinct** salary and `NULL` if none exists.',
      scene: { sql: 'SELECT MAX(salary) AS highest\nFROM employees;' },
    },
    {
      label: 'Subquery',
      tag: 'technique',
      title: 'Way 1: the biggest one below the biggest',
      body:
        'Here is the first trick. Find the highest salary in a small inner query. Then ask for the **largest salary that is smaller than that**. The answer is 180,000, Vikram’s. This works in every database and handles ties well, because it compares values, not rows.',
      analogy: 'Send the gold medallist off the field, then ask “who is the fastest of everyone left?”',
      deeper:
        'The inner query runs once and returns 250000; the outer `MAX` then scans what is left.\n\nIf no smaller salary exists, `MAX` over zero rows returns **NULL**, exactly what LeetCode wants. The downside: it does not generalise nicely to the 3rd or Nth highest (you would nest more subqueries).\n\nAn equivalent correlated version counts how many distinct salaries are higher:\n\n```sql\nSELECT DISTINCT salary FROM employees e\nWHERE 1 = (SELECT COUNT(DISTINCT salary) FROM employees x WHERE x.salary > e.salary);\n```',
      scene: { sql: 'SELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);' },
    },
    {
      label: 'OFFSET',
      tag: 'technique',
      title: 'Way 2: sort, skip one, take one',
      body:
        'Sort salaries from high to low, **skip** the first, and take the next one. That is `LIMIT 1 OFFSET 1`. The word **DISTINCT** matters: it removes repeated values first. Without it, ties would push the wrong value into place. Here we get 180,000 again.',
      analogy: 'Line the runners up by finishing time, step past the first one, and point at the next.',
      deeper:
        'The tie trap shows up further down: the 5th row is `120000.00` (Rohan and Priya both appear), but the 5th **distinct** salary is `115000.00`:\n\n```sql\nSELECT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 4;           -- 120000\nSELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 4;  -- 115000\n```\n\nIf there is no second row, this returns **no row** instead of NULL; wrap it as a scalar subquery `SELECT (…) AS second_highest` to get NULL.\n\nSyntax differs: SQL Server uses `SELECT TOP 1 …` or `OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY`; Oracle 12c+ uses `FETCH FIRST`.',
      scene: { sql: 'SELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;' },
    },
    {
      label: 'DENSE_RANK',
      tag: 'technique',
      title: 'Way 3: hand out places with DENSE_RANK',
      body:
        'The most flexible way is to give every salary a **place number** and then filter. **DENSE_RANK** gives equal salaries the same place and never skips numbers. Ask for place 4 and you get **both** Rohan and Priya at 120,000. Change the 4 to any N to get the Nth highest.',
      analogy: 'Two runners tie for fourth, so both get fourth place, and the next runner is fifth, not sixth.',
      deeper:
        'A window function cannot be used in `WHERE` (it is computed after `WHERE`), so wrap it in a subquery or CTE and filter outside.\n\n- `ROW_NUMBER()`: 1,2,3,4,5 (ties broken arbitrarily)\n- `RANK()`: 1,2,3,4,4,6 (gaps after ties)\n- `DENSE_RANK()`: 1,2,3,4,4,5 (no gaps)\n\nFor “Nth highest **salary value**” use `DENSE_RANK`. If the interviewer wants a single value, select `DISTINCT salary`. If N is larger than the number of distinct salaries, you get zero rows.',
      callout: { kind: 'key', text: 'Ties decide which ranking function you need. Say it out loud: “I’ll use DENSE_RANK so tied salaries share a place.”' },
      scene: { sql: 'SELECT name, salary, rnk\nFROM (\n  SELECT name, salary,\n         DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk\n  FROM employees\n) t\nWHERE rnk = 4;' },
    },
    {
      label: 'Per dept',
      tag: 'example',
      title: 'Nth highest in each department',
      body:
        'Now: “second-highest salary **in each department**.” Add **PARTITION BY dept_id**. That restarts the place numbers inside every department. Engineering’s second place is a tie (Rohan and Priya), Sales gives Arjun, Marketing gives Imran and Finance gives Tarun. Five rows in total.',
      analogy: 'Each class at sports day runs its own race and gets its own silver medals.',
      deeper:
        '`PARTITION BY` is the window-function version of `GROUP BY`: it splits rows into groups but keeps every row.\n\nWe filter out `dept_id IS NULL` (Zoya, the contractor), otherwise she would form her own one-person “department” with no rank 2. Departments with fewer than two distinct salaries simply produce no row; if the interviewer wants them listed with NULL, `LEFT JOIN` the result back to `departments`.\n\nAdd names with a join:\n\n```sql\n… ) t JOIN departments d USING (dept_id) WHERE rnk = 2;\n```',
      scene: { sql: 'SELECT dept_id, name, salary\nFROM (\n  SELECT dept_id, name, salary,\n    DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk\n  FROM employees WHERE dept_id IS NOT NULL\n) t\nWHERE rnk = 2;' },
    },
    {
      label: 'Top-N',
      tag: 'technique',
      title: 'Top 2 earners per department',
      body:
        'A close cousin: “the **top 2** earners in each department.” Use **ROW_NUMBER** and keep numbers 1 and 2. ROW_NUMBER never gives two rows the same number, so you get exactly two per department. Rohan beats Priya only because we added a tie-breaker: the lower employee ID wins.',
      analogy: 'Only two medals per class, no matter what. If two runners tie, a coin toss (here: the lower ID) decides.',
      deeper:
        '```sql\nROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, emp_id)\n```\n\nThe extra `emp_id` makes the result **deterministic**: without it, the database may return Rohan one day and Priya the next.\n\nChoose deliberately and tell the interviewer:\n- exactly N rows per group → `ROW_NUMBER`\n- everyone tied with the Nth → `RANK` or `DENSE_RANK` (Engineering would show 3 people)\n\nThe inner `JOIN departments` drops Zoya (NULL dept) and Research (no employees). PostgreSQL alternative: `LATERAL (… ORDER BY salary DESC LIMIT 2)` per department, which is fast with an index on `(dept_id, salary DESC)`.',
      scene: { sql: 'SELECT d.name AS dept, t.name, t.salary, t.rn\nFROM (\n  SELECT name, salary, dept_id, ROW_NUMBER() OVER (\n    PARTITION BY dept_id ORDER BY salary DESC, emp_id) AS rn\n  FROM employees\n) t JOIN departments d USING (dept_id)\nWHERE t.rn <= 2 ORDER BY dept, t.rn;' },
    },
    {
      label: 'Latest row',
      tag: 'technique',
      title: 'Keep only the latest row per customer',
      body:
        'Another classic: “show each customer’s **most recent** order.” Number each customer’s orders from newest to oldest with ROW_NUMBER, then keep number 1. Six customers have ordered, so we get six rows. Anil’s latest is order 108, on 2 April. The same trick removes duplicate rows while keeping the newest copy.',
      analogy: 'Each runner may have run several times this week. You keep only their most recent result card and bin the rest.',
      deeper:
        'This is the general **de-duplicate, keep one** pattern: `PARTITION BY` the columns that define a duplicate, `ORDER BY` the column that picks the survivor (latest date, highest ID), keep `rn = 1`.\n\nTo actually **delete** the other copies, select their keys with `rn > 1`:\n\n```sql\nDELETE FROM t WHERE id IN (\n  SELECT id FROM (\n    SELECT id, ROW_NUMBER() OVER (PARTITION BY k ORDER BY created_at DESC) AS rn FROM t\n  ) x WHERE rn > 1);\n```\n\nGita (customer 7) has no orders, so she is absent; `LEFT JOIN` from `customers` if she must appear.',
      scene: { sql: 'SELECT customer_id, order_id, order_date\nFROM (\n  SELECT o.*, ROW_NUMBER() OVER (\n    PARTITION BY customer_id ORDER BY order_date DESC) AS rn\n  FROM orders o\n) t\nWHERE rn = 1 ORDER BY customer_id;' },
    },
    {
      label: 'DISTINCT ON',
      tag: 'tradeoff',
      title: 'The PostgreSQL shortcut: DISTINCT ON',
      body:
        'PostgreSQL has a shortcut for “first row per group”: **DISTINCT ON**. It keeps the first row for each customer, using the sort order you give. Same six rows, shorter query. But it only exists in PostgreSQL, so in an interview mention the ROW_NUMBER version too.',
      analogy: 'It’s like a sports day app with a “show each runner’s best time” button. Handy, but other schools’ apps don’t have it.',
      deeper:
        'Rules for `DISTINCT ON (expr)`: the `ORDER BY` must **start with the same expressions**, and the next sort key decides which row survives (`order_date DESC` = latest).\n\nIt is concise and often fast, but non-standard. Portable alternatives:\n- `ROW_NUMBER()` in a subquery (works in MySQL 8+, SQL Server, Oracle)\n- a correlated subquery: `WHERE order_date = (SELECT MAX(order_date) FROM orders x WHERE x.customer_id = o.customer_id)`, which returns several rows on ties\n- a join to `GROUP BY customer_id` with `MAX(order_date)`',
      scene: { sql: 'SELECT DISTINCT ON (customer_id)\n       customer_id, order_id, order_date\nFROM orders\nORDER BY customer_id, order_date DESC;' },
    },
    {
      label: 'Duplicates',
      tag: 'example',
      title: 'Find duplicate emails',
      body:
        'Last classic: “find emails used by more than one customer.” Group the customers by email and keep the groups with **more than one** member, using **HAVING COUNT(*) > 1**. The answer: `anil@mail.com` appears twice, once for Anil and once for Faisal. We skip empty emails, because NULL is not a real duplicate.',
      analogy: 'Sort the result cards into piles by runner name. Any pile with two or more cards means someone signed up twice.',
      deeper:
        '`HAVING` filters **groups** after aggregation; `WHERE` filters rows before. `WHERE email IS NOT NULL` keeps Deepa’s missing email out (GROUP BY would otherwise put all NULLs in one group).\n\nTo list the full duplicate rows, feed the groups back in:\n\n```sql\nSELECT customer_id, name, email\nFROM customers\nWHERE email IN (SELECT email FROM customers GROUP BY email HAVING COUNT(*) > 1);\n-- 1 Anil Kumar | 6 Faisal Ahmed\n```\n\nOr in one pass: `COUNT(*) OVER (PARTITION BY email) > 1`. Case and spaces matter: compare `lower(trim(email))` if “Anil@Mail.com ” should count as the same.',
      scene: { sql: 'SELECT email, COUNT(*) AS how_many\nFROM customers\nWHERE email IS NOT NULL\nGROUP BY email\nHAVING COUNT(*) > 1;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Sort, decide on ties, pick the places',
      body:
        'Second highest: MAX below MAX, or DISTINCT with OFFSET, or DENSE_RANK. Nth highest per group: DENSE_RANK with PARTITION BY. Exactly N per group or latest row: ROW_NUMBER, keep the numbers you want. Duplicates: GROUP BY with HAVING COUNT(*) > 1. Always ask about ties first.',
      deeper:
        '- `MAX(salary) WHERE salary < (SELECT MAX…)`: simple, returns NULL when none.\n- `DISTINCT … ORDER BY … LIMIT 1 OFFSET n-1`: easy to generalise; no row when none.\n- `DENSE_RANK() OVER (PARTITION BY g ORDER BY x DESC)`: Nth value per group, ties share.\n- `ROW_NUMBER()` + `rn <= N` / `rn = 1`: exactly N rows, latest row, de-duplication; add a tie-breaker.\n- `GROUP BY k HAVING COUNT(*) > 1`: duplicates. The scene shows the DENSE_RANK answer to the opening question.',
      scene: { sql: 'SELECT DISTINCT salary AS second_highest\nFROM (\n  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk\n  FROM employees\n) t\nWHERE rnk = 2;' },
    },
  ],
  devNotes: [
    'Always add a unique tie-breaker (`ORDER BY salary DESC, emp_id`) to ROW_NUMBER so results are deterministic and pagination is stable.',
    'Top-N per group on big tables: an index on `(group_col, sort_col DESC)` plus `LATERAL … LIMIT N` (or DISTINCT ON) avoids ranking every row.',
    'Before deleting duplicates, run the SELECT that finds them, check the count, then turn it into a DELETE inside a transaction.',
    'Prevent duplicates instead of cleaning them: add a `UNIQUE` constraint (or a unique index on `lower(email)`).',
  ],
  interview: [
    {
      q: 'Write a query for the Nth highest salary. How do you handle ties and a missing Nth value?',
      a: 'Use DENSE_RANK so equal salaries share a place, and return a scalar so a missing value becomes NULL:\n\n```sql\nSELECT (\n  SELECT DISTINCT salary FROM (\n    SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r FROM employees\n  ) t WHERE r = 3\n) AS third_highest;   -- 170000.00\n```\n\nAlternatives: `SELECT DISTINCT salary … ORDER BY salary DESC LIMIT 1 OFFSET N-1`, or nested `MAX` for N = 2.',
    },
    {
      q: 'ROW_NUMBER vs RANK vs DENSE_RANK: when do you use each?',
      a: '`ROW_NUMBER` gives unique consecutive numbers (ties broken by the ORDER BY, arbitrarily if not unique): use it for exactly-N-per-group, latest row and de-duplication. `RANK` gives ties the same number and leaves gaps (1,2,2,4): use it for competition-style placing. `DENSE_RANK` gives ties the same number without gaps (1,2,2,3): use it for “Nth highest value”. In our table, salaries 120,000 tie, so DENSE_RANK puts Rohan and Priya both at 4 and Lakshmi at 5.',
    },
    {
      q: 'How do you remove duplicate rows but keep the most recent one?',
      a: 'Number the rows inside each duplicate group, newest first, and delete everything after the first:\n\n```sql\nDELETE FROM t WHERE id IN (\n  SELECT id FROM (\n    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC, id DESC) AS rn\n    FROM t) x\n  WHERE rn > 1);\n```\n\nIn PostgreSQL you can also use `DELETE … USING` with a self-join, or `ctid` when there is no key. Do it in a transaction, check the count, then add a UNIQUE constraint.',
    },
  ],
  pitfalls: [
    '`ORDER BY salary DESC LIMIT 1 OFFSET 1` without DISTINCT returns a tied value instead of the next distinct one.',
    'Putting a window function in WHERE (`WHERE ROW_NUMBER() OVER (…) = 1`): it is not allowed; filter in an outer query.',
    'Using ROW_NUMBER without a unique tie-breaker, so the “top 2” changes between runs.',
    'Counting NULL emails as duplicates because GROUP BY puts all NULLs in one group.',
  ],
};

/* ───────────────────────── Lesson: Gaps and islands ───────────────────────── */
const gapsIslands: Lesson = {
  id: 'sq-gaps-and-islands',
  title: 'Gaps & Islands: Streaks and Missing Days',
  minutes: 15,
  level: 'Advanced',
  summary: 'Find runs of consecutive days (islands) and the holes between them (gaps) with LAG, LEAD and the date-minus-ROW_NUMBER trick.',
  bigIdea: 'Gaps and islands is like looking at a calendar of gold stars: each unbroken row of stars is an island, and each blank day between them is a gap.',
  learn: [
    'How LAG shows the distance to the previous row',
    'The date minus ROW_NUMBER trick that labels each streak',
    'The longest streak per user, and users with 3+ day streaks',
    'Finding the missing days with LEAD or generate_series',
    'Spotting customers who ordered in consecutive months',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Logins',
      tag: 'problem',
      title: 'Who logged in several days in a row?',
      body:
        'An app wants to reward **streaks**: logging in on days that follow each other with no break. Look at the `logins` table. Anil logged in on 1, 2 and 3 May, missed the 4th, then came back on the 5th and 6th. How can SQL notice the break? Rows don’t know about their neighbours… unless we teach them.',
      analogy: 'Imagine a sticker chart on the fridge. Your eye spots the unbroken rows of stickers at once. SQL needs a recipe to do the same.',
      deeper:
        'This family is called **gaps and islands**: an *island* is a maximal run of consecutive values (dates, numbers), a *gap* is a hole between islands. Interview variants: consecutive login days, longest winning streak, seats next to each other, sessions with no more than 30 minutes between events, numbers missing from an ID sequence.\n\nOur data (13 rows): user 1 has 1–3 and 5–6 May; user 2 has 1 and 4 May; user 3 has 2–5 May; user 5 has 1 and 8 May.',
      scene: { sql: 'SELECT user_id, login_date\nFROM logins\nORDER BY user_id, login_date;' },
    },
    {
      label: 'LAG',
      tag: 'technique',
      title: 'Step 1: how far back is the previous login?',
      body:
        '**LAG** lets a row peek at the row just before it. Subtract the previous date from this date. A **1** means “the very next day”, so the streak continues. Anything bigger means there was a break: Anil shows a 2 on 5 May. Each user’s first row has nothing before it, so it shows NULL.',
      analogy: 'You walk along the sticker chart and, at each sticker, glance back at the one before. If it’s right next to you, the streak lives on.',
      deeper:
        'In PostgreSQL `date - date` gives an **integer** number of days. (MySQL: `DATEDIFF(a, b)`; SQL Server: `DATEDIFF(day, b, a)`.)\n\nYou could now mark breaks with `CASE WHEN days_since_prev = 1 THEN 0 ELSE 1 END` and turn that into streak IDs with a **running SUM**:\n\n```sql\nSUM(is_new_streak) OVER (PARTITION BY user_id ORDER BY login_date)\n```\n\nThat “flag + running sum” method is the general solution and also handles “gap of up to 30 minutes”. For plain consecutive days there is a neater trick, coming next.',
      scene: { sql: 'SELECT user_id, login_date,\n  login_date - LAG(login_date) OVER (\n    PARTITION BY user_id ORDER BY login_date) AS days_since_prev\nFROM logins\nORDER BY user_id, login_date;' },
    },
    {
      label: 'The trick',
      tag: 'technique',
      title: 'Step 2: date minus row number',
      body:
        'Here is the clever bit. Number each user’s logins 1, 2, 3… Then subtract that number (as days) from the date. Inside a streak, the date and the number both go up by one, so the result **stays the same**. After a break, it jumps. Anil’s first streak all gives 30 April; his second gives 1 May.',
      analogy: 'Two people climb stairs side by side, one step each time. While nobody skips a step, the gap between them never changes. The moment one skips, the gap changes.',
      deeper:
        '```text\nlogin_date   rn   login_date - rn\n2024-05-01   1    2024-04-30\n2024-05-02   2    2024-04-30\n2024-05-03   3    2024-04-30\n2024-05-05   4    2024-05-01   <- new island\n2024-05-06   5    2024-05-01\n```\n\n`ROW_NUMBER()` returns `bigint`, and PostgreSQL only defines `date - integer`, hence the `::int` cast. The `grp` value itself means nothing; it is just a **label** shared by every row in one island. In SQL Server: `DATEADD(day, -rn, login_date)`; in MySQL: `DATE_SUB(login_date, INTERVAL rn DAY)`.\n\nThe trick needs unique dates per user (here the primary key guarantees it); otherwise use `DENSE_RANK`.',
      callout: { kind: 'key', text: 'Consecutive values minus consecutive row numbers give a constant. That constant is the island’s name tag.' },
      scene: { sql: 'SELECT user_id, login_date,\n  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS rn,\n  login_date - ROW_NUMBER() OVER (\n    PARTITION BY user_id ORDER BY login_date)::int AS grp\nFROM logins\nORDER BY user_id, login_date;' },
    },
    {
      label: 'Islands',
      tag: 'example',
      title: 'Step 3: group by the label',
      body:
        'Now group rows by user and label. Each group is one streak, so we can show where it started, where it ended and how many days it lasted. We get seven islands. Chetan (user 3) has one 4-day streak. Anil has a 3-day and a 2-day streak.',
      analogy: 'Gather the stickers into bundles by their name tag. Each bundle is one unbroken streak, and you can count its stickers.',
      deeper:
        'We put the labelling in a **CTE** (`WITH t AS (…)`) because a window function cannot appear in `GROUP BY` directly. Then a normal aggregation does the rest:\n\n- `MIN(login_date)` = island start\n- `MAX(login_date)` = island end\n- `COUNT(*)` = length in days\n\nResult: user 1: 1–3 May (3), 5–6 May (2); user 2: 1 May (1), 4 May (1); user 3: 2–5 May (4); user 5: 1 May (1), 8 May (1).',
      scene: { sql: 'WITH t AS (\n  SELECT user_id, login_date, login_date - ROW_NUMBER() OVER (\n    PARTITION BY user_id ORDER BY login_date)::int AS grp\n  FROM logins)\nSELECT user_id, MIN(login_date) AS start_day,\n       MAX(login_date) AS end_day, COUNT(*) AS days\nFROM t GROUP BY user_id, grp ORDER BY user_id, start_day;' },
    },
    {
      label: 'Longest',
      tag: 'technique',
      title: 'The longest streak per user',
      body:
        'The interview question is usually “find each user’s **longest** streak”. Take the islands, then keep the biggest length per user with **MAX**. Chetan wins with 4 days, Anil has 3, and Bela and Esha only ever managed 1 day in a row. Two CTEs, one tidy answer.',
      analogy: 'For each child, look at all their sticker bundles and hold up the thickest one.',
      deeper:
        'Layering CTEs keeps each step readable, which is exactly what interviewers want to see:\n\n1. `t`: label each row with its island (`grp`).\n2. `s`: one row per island with its length.\n3. final: `MAX(days)` per user.\n\nTo return the streak’s dates as well, rank the islands instead: `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY days DESC, start_day)` and keep `rn = 1`.\n\nComplexity: one sort per user partition, O(n log n). An index on `(user_id, login_date)` (here the primary key) lets PostgreSQL read rows already in order.',
      scene: { sql: 'WITH t AS (\n  SELECT user_id, login_date - ROW_NUMBER() OVER (\n    PARTITION BY user_id ORDER BY login_date)::int AS grp\n  FROM logins),\ns AS (SELECT user_id, COUNT(*) AS days FROM t GROUP BY user_id, grp)\nSELECT user_id, MAX(days) AS longest_streak\nFROM s GROUP BY user_id ORDER BY longest_streak DESC;' },
    },
    {
      label: '3 in a row',
      tag: 'example',
      title: 'Users with at least 3 days in a row',
      body:
        'A popular twist: “which users logged in on **at least three** consecutive days?” Same labelling, then keep only islands with three or more rows using **HAVING**. Users 1 and 3 qualify. Users 2 and 5 never logged in two days running, so they drop out.',
      analogy: 'Only children with a bundle of three or more stickers get a prize.',
      deeper:
        '`HAVING COUNT(*) >= 3` filters islands; `DISTINCT user_id` collapses users who have several qualifying islands.\n\nA self-join alternative that many candidates write first:\n\n```sql\nSELECT DISTINCT a.user_id\nFROM logins a\nJOIN logins b ON b.user_id = a.user_id AND b.login_date = a.login_date + 1\nJOIN logins c ON c.user_id = a.user_id AND c.login_date = a.login_date + 2;\n```\n\nIt works for a fixed small N, but needs N joins. Another option: `LEAD(login_date, 2) OVER (…) = login_date + 2`. Mention both, then prefer the island method because it works for any N.',
      scene: { sql: 'WITH t AS (\n  SELECT user_id, login_date - ROW_NUMBER() OVER (\n    PARTITION BY user_id ORDER BY login_date)::int AS grp\n  FROM logins)\nSELECT DISTINCT user_id\nFROM t GROUP BY user_id, grp\nHAVING COUNT(*) >= 3;' },
    },
    {
      label: 'Gaps',
      tag: 'technique',
      title: 'The gaps: which days are missing?',
      body:
        'Now flip it round and find the **gaps**. **LEAD** looks at the next row. If the next login is more than one day away, the days in between are missing. Anil missed 4 May. Bela missed 2 to 3 May. Esha missed a whole week, 2 to 7 May.',
      analogy: 'Walk along the sticker chart and, wherever the next sticker is more than one square away, write down the empty squares.',
      deeper:
        'Gap start = this date + 1, gap end = next date − 1, wherever `next − this > 1`. The last row per user has `LEAD = NULL`, and `NULL > 1` is not true, so it is ignored automatically.\n\nThe same query finds holes in ID sequences:\n\n```sql\nSELECT order_id + 1 AS gap_start, next_id - 1 AS gap_end\nFROM (SELECT order_id, LEAD(order_id) OVER (ORDER BY order_id) AS next_id FROM orders) t\nWHERE next_id - order_id > 1;   -- 0 rows: 101..112 has no holes\n```',
      scene: { sql: 'SELECT user_id, login_date + 1 AS gap_starts,\n       next_login - 1 AS gap_ends\nFROM (SELECT user_id, login_date, LEAD(login_date) OVER (\n        PARTITION BY user_id ORDER BY login_date) AS next_login\n      FROM logins) t\nWHERE next_login - login_date > 1;' },
    },
    {
      label: 'Calendar',
      tag: 'tradeoff',
      title: 'Another way: build a calendar and compare',
      body:
        'Sometimes you want every missing day listed one per row. PostgreSQL’s **generate_series** builds a little calendar: every day from 1 to 6 May. Then keep the days with **no** login for Anil. One row comes back: 4 May. This also works when the gap is at the very start or end of the range.',
      analogy: 'Print a blank calendar, lay it next to the sticker chart, and circle every square that has no sticker.',
      deeper:
        '`generate_series(start, stop, step)` is a PostgreSQL set-returning function; with dates it returns `timestamp`, hence `d::date`. A **calendar table** (a real table of dates) is the portable approach and is common in data warehouses. MySQL 8 and SQL Server use a recursive CTE instead.\n\nThe LEAD method only finds gaps **between** logins; the calendar method also catches days before the first or after the last login within the range, and it is the basis for “fill missing days with 0” reports:\n\n```sql\n… FROM generate_series(…) d LEFT JOIN logins l ON l.login_date = d::date …\n```',
      scene: { sql: 'SELECT d::date AS missing_day\nFROM generate_series(\'2024-05-01\'::date, \'2024-05-06\', \'1 day\') AS d\nWHERE NOT EXISTS (\n  SELECT 1 FROM logins\n  WHERE user_id = 1 AND login_date = d::date);' },
    },
    {
      label: 'Months',
      tag: 'example',
      title: 'Customers who ordered in consecutive months',
      body:
        'The same ideas work with months. Turn each order date into its month, one row per customer per month. Then use LAG: if the previous month is exactly one month earlier, the customer ordered in back-to-back months. Only Anil does (January and February). Chetan would count too if we kept his cancelled order.',
      analogy: 'Same sticker chart, but now each square is a whole month instead of a day.',
      deeper:
        '`date_trunc(\'month\', d)` snaps a date to the first of its month (MySQL: `DATE_FORMAT(d, \'%Y-%m-01\')`; SQL Server: `DATEFROMPARTS(YEAR(d), MONTH(d), 1)`). `DISTINCT` first, so two orders in one month do not count as consecutive.\n\nBusiness rule check: we excluded `cancelled` orders. Chetan’s months are Feb (cancelled), Mar and May; with the cancelled order included he also qualifies. Asking “should cancelled orders count?” is exactly the kind of clarification interviewers reward.\n\nFor “ordered in N consecutive months”, use the island trick with month numbers: `EXTRACT(YEAR FROM mon) * 12 + EXTRACT(MONTH FROM mon) - ROW_NUMBER()…`.',
      callout: { kind: 'tip', text: 'Always ask which rows count: cancelled orders, test accounts, refunds. The data rule can change the answer.' },
      scene: { sql: 'WITH m AS (\n  SELECT DISTINCT customer_id, date_trunc(\'month\', order_date)::date AS mon\n  FROM orders WHERE status <> \'cancelled\')\nSELECT DISTINCT customer_id\nFROM (SELECT customer_id, mon, LAG(mon) OVER (\n        PARTITION BY customer_id ORDER BY mon) AS prev FROM m) t\nWHERE prev = mon - INTERVAL \'1 month\';' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Islands, gaps and the magic subtraction',
      body:
        'To find streaks, compare each row with its neighbour (**LAG**/**LEAD**) or use the trick: **date minus row number** stays the same inside a streak. Group by that label to get each island’s start, end and length. Gaps are where the next row is more than one step away, or the days missing from a calendar.',
      deeper:
        '- Neighbour check: `x - LAG(x) OVER (PARTITION BY u ORDER BY x)`.\n- Island label: `x - ROW_NUMBER() OVER (…)` (dates need `::int`), or flag + running `SUM` for fuzzy gaps.\n- Island stats: `GROUP BY u, grp` → `MIN`, `MAX`, `COUNT(*)`; longest: `MAX` over islands.\n- Gaps: `LEAD(x) - x > 1`, or `generate_series` / a calendar table with `NOT EXISTS`.\n- Months: `date_trunc(\'month\', …)`, `DISTINCT`, compare with `INTERVAL \'1 month\'`.\n\nThe scene: each customer’s name with their longest login streak.',
      scene: { sql: 'WITH t AS (\n  SELECT user_id, login_date - ROW_NUMBER() OVER (\n    PARTITION BY user_id ORDER BY login_date)::int AS grp\n  FROM logins),\ns AS (SELECT user_id, COUNT(*) AS days FROM t GROUP BY user_id, grp)\nSELECT c.name, MAX(s.days) AS longest_streak\nFROM s JOIN customers c ON c.customer_id = s.user_id\nGROUP BY c.name ORDER BY longest_streak DESC;' },
    },
  ],
  devNotes: [
    'Store activity as one row per user per day (with a primary key on both) so streak queries are a single indexed pass.',
    'Session analytics is the same pattern with timestamps: flag a new session when the gap to `LAG(ts)` exceeds 30 minutes, then running-SUM the flags.',
    'Keep a calendar (date dimension) table in reporting databases; it makes gap-filling and “zero rows” days trivial and portable.',
    'Mind time zones: convert timestamps to the user’s local date (`AT TIME ZONE`) before computing “consecutive days”.',
  ],
  interview: [
    {
      q: 'Find each user’s longest streak of consecutive login days.',
      a: 'Label islands with date minus ROW_NUMBER, count each island, then take the max:\n\n```sql\nWITH t AS (\n  SELECT user_id, login_date - ROW_NUMBER() OVER (\n    PARTITION BY user_id ORDER BY login_date)::int AS grp\n  FROM logins),\ns AS (SELECT user_id, COUNT(*) AS days FROM t GROUP BY user_id, grp)\nSELECT user_id, MAX(days) FROM s GROUP BY user_id;\n```\n\nInside a run, both the date and the row number rise by one, so their difference is constant; a gap changes it. On this data user 3 has 4 days and user 1 has 3.',
    },
    {
      q: 'Why does the date-minus-row-number trick fail with duplicate dates, and how do you fix it?',
      a: 'With two rows on the same day, ROW_NUMBER still increases (1, 2) while the date does not, so the difference shifts and splits one island into two. Fix: de-duplicate first (`SELECT DISTINCT user_id, login_date`) or use `DENSE_RANK()` instead of `ROW_NUMBER()`, which gives equal dates the same number. Also make sure dates are truncated to days (timestamps would differ by seconds).',
    },
    {
      q: 'How would you find missing numbers in an ID sequence?',
      a: 'Use LEAD to compare each ID with the next one and report ranges where the difference is more than 1:\n\n```sql\nSELECT id + 1 AS gap_start, next_id - 1 AS gap_end\nFROM (SELECT id, LEAD(id) OVER (ORDER BY id) AS next_id FROM t) x\nWHERE next_id - id > 1;\n```\n\nTo list each missing number individually, `generate_series(MIN(id), MAX(id))` with `NOT EXISTS` (or `EXCEPT`). Remember that gaps in sequences are normal: rolled-back inserts consume sequence values.',
    },
  ],
  pitfalls: [
    'Forgetting `PARTITION BY user_id`, which lets one user’s streak run into the next user’s rows.',
    'Subtracting a bigint ROW_NUMBER from a date without `::int` in PostgreSQL (operator does not exist: date - bigint).',
    'Counting two orders in the same month as “consecutive months”: apply DISTINCT on the truncated month first.',
    'Using timestamps instead of dates, so 23:59 and 00:01 on the next day look like a 2-minute gap but different days, or vice versa.',
  ],
};

/* ───────────────────────── Lesson: Business metrics ───────────────────────── */
const businessMetrics: Lesson = {
  id: 'sq-business-metrics',
  title: 'Business Metrics: Revenue, Growth, Retention',
  minutes: 15,
  level: 'Advanced',
  summary: 'The queries analysts write every week and interviewers love: monthly revenue, growth, running totals, cohorts, percentages, pivots and medians.',
  bigIdea: 'Business metrics are like a shop’s notebook at the end of each month: how much we sold, whether it grew, who came back, and what share each thing had.',
  learn: [
    'Monthly revenue and month-over-month growth with LAG',
    'Running totals with SUM() OVER',
    'Cohorts and basic retention',
    'Percentages and conversion rates without integer-division bugs',
    'Pivoting with FILTER / CASE, and the median with PERCENTILE_CONT',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Order totals',
      tag: 'problem',
      title: 'First, how much was each order worth?',
      body:
        'The boss asks: “How much did we sell each month?” But the `orders` table has no money column! The amounts live in `order_items`: **quantity × unit price** for each item. So we join the two tables and add up each order’s items. Order 101 comes to 68,000; order 112, the biggest, to 80,000.',
      analogy: 'The shop keeps receipts (orders) and the lines on each receipt (items). To know what a receipt is worth, you add up its lines.',
      deeper:
        'Revenue is **derived**: `SUM(quantity * unit_price)` per order. Note `unit_price` is stored on the item, not taken from `products.price`, because prices change (order 107 bought a laptop at 62,000 while the list price is 65,000). That is a deliberate design: an order records the price paid.\n\n`GROUP BY o.order_id` is enough to also select `o.order_date` and `o.status` because `order_id` is the **primary key** of `orders` (PostgreSQL knows they are functionally dependent). MySQL with `ONLY_FULL_GROUP_BY` accepts this too; SQL Server does not, so list every column there.',
      scene: { sql: 'SELECT o.order_id, o.order_date, o.status,\n       SUM(oi.quantity * oi.unit_price) AS total\nFROM orders o\nJOIN order_items oi USING (order_id)\nGROUP BY o.order_id\nORDER BY o.order_id;' },
    },
    {
      label: 'Monthly',
      tag: 'technique',
      title: 'Monthly revenue',
      body:
        'Now group by **month** instead of by order. `date_trunc(\'month\', …)` turns every date into the first day of its month, so all January orders land in one bucket. We also leave out the cancelled order, because cancelled sales are not real revenue. January made 69,200 and May was the best month with 94,480.',
      analogy: 'Tip all the month’s receipts into one envelope labelled with the month, then add up each envelope.',
      deeper:
        'The cancelled order 104 (9,000 in February) is excluded: February shows 30,000, not 39,000. Always ask which statuses count as revenue (placed? shipped? refunded?).\n\n`GROUP BY 1` means “the first select column”, handy in interviews but avoid it in production code. Equivalents: MySQL `DATE_FORMAT(order_date, \'%Y-%m\')`, SQL Server `DATETRUNC(month, order_date)` (2022+) or `FORMAT(order_date, \'yyyy-MM\')`.\n\nA month with no orders would be **missing**, not 0. Fill it by left-joining from `generate_series(\'2024-01-01\'::date, \'2024-05-01\', \'1 month\')`.',
      scene: { sql: 'SELECT date_trunc(\'month\', o.order_date)::date AS month,\n       SUM(oi.quantity * oi.unit_price) AS revenue\nFROM orders o JOIN order_items oi USING (order_id)\nWHERE o.status <> \'cancelled\'\nGROUP BY 1\nORDER BY 1;' },
    },
    {
      label: 'MoM',
      tag: 'technique',
      title: 'Month-over-month growth',
      body:
        '“Did we grow?” Put each month next to the month before with **LAG**, then compute the change as a percentage: (this − last) ÷ last × 100. February fell 56.6%, March jumped 152%, April dropped 51.9%, and May rose 159.8%. January has no previous month, so it shows NULL.',
      analogy: 'Lay this month’s envelope next to last month’s and ask: is it fatter or thinner, and by how much?',
      deeper:
        'Pattern: aggregate first (CTE `m`), then apply the window function, then compute. Window functions run **after** `GROUP BY`, so you can even write `LAG(SUM(…)) OVER (ORDER BY month)` directly.\n\nDetails interviewers check:\n- `100.0 *` forces decimal maths; `ROUND(x, 1)` for display.\n- Division by zero if last month was 0: use `NULLIF(prev, 0)`.\n- Year-over-year is `LAG(revenue, 12)`, assuming no missing months (fill gaps first!).\n\n```sql\nROUND(100.0 * (revenue - prev) / NULLIF(prev, 0), 1)\n```',
      scene: { sql: 'WITH m AS (\n  SELECT date_trunc(\'month\', o.order_date)::date AS month, SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o JOIN order_items oi USING (order_id)\n  WHERE o.status <> \'cancelled\' GROUP BY 1),\ng AS (SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev FROM m)\nSELECT month, revenue, prev, ROUND(100.0 * (revenue - prev) / prev, 1) AS mom_pct\nFROM g ORDER BY month;' },
    },
    {
      label: 'Running',
      tag: 'technique',
      title: 'Running total',
      body:
        'A **running total** adds each month to everything before it, so you can watch the year’s sales pile up. `SUM(revenue) OVER (ORDER BY month)` does it in one line. After January we have 69,200; by the end of May the total reaches 305,640.',
      analogy: 'It’s like a piggy bank: each month you drop in that month’s coins and write down how much is in the bank now.',
      deeper:
        'With `ORDER BY` inside `OVER`, the default frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, i.e. a cumulative sum. Caution: with `RANGE`, rows that **tie** on the order key are summed together; use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` for a strict row-by-row total (e.g. per order on the same date).\n\nVariants:\n- running total per customer: add `PARTITION BY customer_id`\n- year-to-date: `PARTITION BY date_trunc(\'year\', month)`\n- 3-month moving average: `AVG(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`\n\nBefore window functions (MySQL 5.7), people used a correlated subquery or self-join: O(n²).',
      scene: { sql: 'WITH m AS (\n  SELECT date_trunc(\'month\', o.order_date)::date AS month,\n         SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o JOIN order_items oi USING (order_id)\n  WHERE o.status <> \'cancelled\' GROUP BY 1)\nSELECT month, revenue, SUM(revenue) OVER (ORDER BY month) AS running_total\nFROM m ORDER BY month;' },
    },
    {
      label: 'Cohorts',
      tag: 'concept',
      title: 'Cohorts: did new customers come back?',
      body:
        'A **cohort** is a group of customers who started at the same time, say everyone whose first order was in January. **Retention** asks: did they come back later? Both January customers (Anil and Bela) ordered again. Of the two March starters, only one returned. The April starter has not come back yet.',
      analogy: 'It’s like a school year group. You follow everyone who joined in the same September and check how many are still coming to class later on.',
      deeper:
        'Recipe:\n1. Each customer’s **cohort** = month of their first order (`MIN(date_trunc(\'month\', order_date))`).\n2. Join back to all their orders.\n3. Count customers with any order in a **later** month (`FILTER (WHERE … > cohort)`).\n\nA full **retention matrix** adds the month number since the cohort start (0, 1, 2…) as a column and counts active customers per cell:\n\n```sql\n(EXTRACT(YEAR FROM o.order_date) - EXTRACT(YEAR FROM f.cohort)) * 12\n + EXTRACT(MONTH FROM o.order_date) - EXTRACT(MONTH FROM f.cohort) AS month_n\n```\n\nCohorts can also be defined by `signup_date`, which also covers people who never ordered.',
      scene: { sql: 'WITH f AS (\n  SELECT customer_id, MIN(date_trunc(\'month\', order_date))::date AS cohort\n  FROM orders GROUP BY customer_id)\nSELECT f.cohort, COUNT(DISTINCT f.customer_id) AS customers,\n  COUNT(DISTINCT o.customer_id) FILTER (\n    WHERE date_trunc(\'month\', o.order_date) > f.cohort) AS came_back\nFROM f JOIN orders o USING (customer_id)\nGROUP BY f.cohort ORDER BY f.cohort;' },
    },
    {
      label: 'Conversion',
      tag: 'technique',
      title: 'Conversion: what share of sign-ups ordered?',
      body:
        'A **conversion rate** is “how many did the thing” divided by “how many could have”. Seven customers signed up and six placed an order, so conversion is 6 ÷ 7 = **85.7%**. We use a LEFT JOIN so Gita, who never ordered, still counts in the bottom number.',
      analogy: 'Ten people walk into the shop, seven buy something: the shop converted 70% of its visitors.',
      deeper:
        'Two classic bugs:\n- **Integer division**: `6 / 7` is `0` in PostgreSQL and SQL Server. Multiply by `100.0` (or cast) **first**.\n- **Wrong denominator**: an inner join would drop Gita and give 100%.\n\n`COUNT(DISTINCT o.customer_id)` ignores the NULLs that the LEFT JOIN creates for Gita, and counts repeat buyers once.\n\nShare of each status uses a window over the aggregate:\n\n```sql\nSELECT status, COUNT(*) AS orders,\n       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct\nFROM orders GROUP BY status;   -- delivered 75.0, the other three 8.3 each\n```',
      callout: { kind: 'warn', text: 'Integer ÷ integer drops the decimals in PostgreSQL. Write 100.0 * a / b, not a / b * 100.' },
      scene: { sql: 'SELECT COUNT(DISTINCT c.customer_id) AS signed_up,\n       COUNT(DISTINCT o.customer_id) AS ordered,\n       ROUND(100.0 * COUNT(DISTINCT o.customer_id)\n             / COUNT(DISTINCT c.customer_id), 1) AS conversion_pct\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id;' },
    },
    {
      label: 'Pivot',
      tag: 'technique',
      title: 'Pivot: categories as columns',
      body:
        'Managers like tables with months down the side and product **categories across the top**. That is called a **pivot**. Make one column per category with `SUM(…) FILTER (WHERE category = …)`, or the older `CASE WHEN` inside SUM. In April, Electronics and Furniture each brought in 18,000.',
      analogy: 'Instead of one long list of receipts, you draw a grid: months as rows, kinds of goods as columns, and write each total in its box.',
      deeper:
        '- `SUM(x) FILTER (WHERE cond)`: PostgreSQL and the SQL standard; very readable.\n- `SUM(CASE WHEN cond THEN x ELSE 0 END)`: works everywhere (MySQL, SQL Server, Oracle).\n\nSpot the difference in February: furniture is **NULL** (FILTER: no matching rows, so SUM of nothing), stationery is **0** (CASE: the ELSE gives zeros). Wrap with `COALESCE(…, 0)` if you want zeros.\n\nSQL Server and Oracle also have a `PIVOT` operator; PostgreSQL has `crosstab()` in the `tablefunc` extension. In all of them the column list must be known in advance; dynamic columns need dynamic SQL or doing the pivot in the app.',
      scene: { sql: 'SELECT date_trunc(\'month\', o.order_date)::date AS month,\n  SUM(oi.quantity * oi.unit_price) FILTER (WHERE p.category = \'Electronics\') AS electronics,\n  SUM(oi.quantity * oi.unit_price) FILTER (WHERE p.category = \'Furniture\') AS furniture,\n  SUM(CASE WHEN p.category = \'Stationery\' THEN oi.quantity * oi.unit_price ELSE 0 END) AS stationery\nFROM orders o JOIN order_items oi USING (order_id) JOIN products p USING (product_id)\nWHERE o.status <> \'cancelled\'\nGROUP BY 1 ORDER BY 1;' },
    },
    {
      label: 'Median',
      tag: 'technique',
      title: 'The median salary',
      body:
        'The **average** salary is 113,000, but the CEO’s big pay pulls it up. The **median** is the middle value when everyone is lined up by pay, so one giant salary cannot drag it. **PERCENTILE_CONT(0.5)** finds it: 105,000, Neha’s salary, the 8th of 15.',
      analogy: 'Line up all the children by height and pick the one in the middle. One very tall child doesn’t change who stands in the middle.',
      deeper:
        '`PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)` is an **ordered-set aggregate**. With an even count it **interpolates** (averages the two middle values); `PERCENTILE_DISC(0.5)` returns an actual value from the data (the lower middle one).\n\nOther percentiles: `PERCENTILE_CONT(0.9)` = p90, or several at once with an array: `PERCENTILE_CONT(ARRAY[0.5, 0.9, 0.99])`.\n\nSQL Server has `PERCENTILE_CONT` only as a window function (`… OVER (PARTITION BY …)`); MySQL has neither, so you compute it with `ROW_NUMBER` and `COUNT`: average the row(s) where `rn IN (FLOOR((n+1)/2), CEIL((n+1)/2))`.',
      callout: { kind: 'key', text: 'Use the median for “typical” pay, prices or response times. The average is easily dragged by a few huge values.' },
      scene: { sql: 'SELECT\n  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) AS median,\n  PERCENTILE_DISC(0.5) WITHIN GROUP (ORDER BY salary) AS median_disc,\n  ROUND(AVG(salary)) AS average\nFROM employees;' },
    },
    {
      label: 'Per dept',
      tag: 'example',
      title: 'Median per department',
      body:
        'PERCENTILE_CONT works with GROUP BY too. Engineering’s median is 120,000. Sales is interesting: its median is 87,500 but its average is 102,500, because Meera’s VP salary lifts the average. Finance and Marketing have two people each, so the median is just halfway between them: 87,500.',
      analogy: 'Each class lines up separately, and you pick the middle child of each line.',
      deeper:
        'Sales salaries are 65,000, 65,000, 110,000 and 170,000: an even count, so `PERCENTILE_CONT` averages the two middle values: (65,000 + 110,000) ÷ 2 = 87,500. `PERCENTILE_DISC` would return 65,000.\n\nWhen median and average differ a lot, the data is **skewed**; that is worth saying in a business conversation. The `JOIN departments` drops Zoya (no department); use `LEFT JOIN` and `COALESCE(d.name, \'(none)\')` to keep her.',
      scene: { sql: 'SELECT d.name AS dept,\n  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY e.salary) AS median,\n  ROUND(AVG(e.salary)) AS average\nFROM employees e JOIN departments d USING (dept_id)\nGROUP BY d.name ORDER BY median DESC;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'The shop’s monthly notebook',
      body:
        'Revenue = sum of quantity × price, grouped by `date_trunc` month. Growth = compare with **LAG**. Running totals = **SUM() OVER (ORDER BY …)**. Cohorts = group customers by their first month. Percentages = multiply by 100.0 first and pick the right bottom number. Pivots = **FILTER** or **CASE**. Typical values = **PERCENTILE_CONT**.',
      deeper:
        '- Aggregate first, then window: CTE `m` with monthly totals, then `LAG` / `SUM() OVER`.\n- Growth `%` = `100.0 * (cur - prev) / NULLIF(prev, 0)`.\n- Cohort = `MIN(first activity month)`; retention = active in later periods / cohort size.\n- Conversion: LEFT JOIN from the full population, `COUNT(DISTINCT …)`.\n- Pivot: `SUM(x) FILTER (WHERE …)` or `SUM(CASE …)`; NULL vs 0 differs.\n- Median: `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x)`.\n\nThe scene shows the share of orders by status.',
      scene: { sql: 'SELECT status, COUNT(*) AS orders,\n  ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct\nFROM orders\nGROUP BY status\nORDER BY orders DESC;' },
    },
  ],
  devNotes: [
    'Agree on metric definitions in writing (what counts as revenue, which statuses, which time zone) before building dashboards; most “wrong numbers” are definition mismatches.',
    'Generate a full date spine (`generate_series` or a calendar table) and LEFT JOIN to it so missing months show 0 and LAG compares the right periods.',
    'Store money as `NUMERIC`/`DECIMAL`, never float; round only for display.',
    'Heavy metrics over big tables belong on a read replica, a materialized view refreshed on a schedule, or a warehouse, not on the OLTP primary.',
  ],
  interview: [
    {
      q: 'Compute monthly revenue and month-over-month growth.',
      a: 'Revenue is derived from the order lines, so join `orders` to `order_items`, aggregate per `date_trunc` month, and only then apply the window function, because LAG must see one row per month:\n\n```sql\nWITH m AS (\n  SELECT date_trunc(\'month\', o.order_date) AS month,\n         SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o JOIN order_items oi USING (order_id)\n  WHERE o.status <> \'cancelled\' GROUP BY 1)\nSELECT month, revenue,\n  ROUND(100.0 * (revenue - LAG(revenue) OVER w) / NULLIF(LAG(revenue) OVER w, 0), 1) AS mom_pct\nFROM m WINDOW w AS (ORDER BY month);\n```\n\nMention: exclude cancelled orders, guard division by zero, and fill missing months so LAG compares adjacent months.',
    },
    {
      q: 'How do you calculate a median in SQL?',
      a: 'In PostgreSQL and Oracle: `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)`, which interpolates for even counts, or `PERCENTILE_DISC(0.5)` for an actual data value. SQL Server supports it only as a window function: `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) OVER ()`. Without it (MySQL), number the rows with `ROW_NUMBER()` and `COUNT(*) OVER ()`, and average the middle one or two rows. On our employees the median is 105,000 while the mean is 113,000.',
    },
    {
      q: 'How would you pivot rows into columns?',
      a: 'Conditional aggregation: one aggregate per output column with a condition.\n\n```sql\nSELECT date_trunc(\'month\', order_date) AS month,\n  COUNT(*) FILTER (WHERE status = \'delivered\') AS delivered,\n  SUM(CASE WHEN status = \'cancelled\' THEN 1 ELSE 0 END) AS cancelled\nFROM orders GROUP BY 1;\n```\n\n`FILTER` is standard SQL supported by PostgreSQL; `CASE` works everywhere. SQL Server/Oracle also offer `PIVOT`. Columns must be fixed in advance; for unknown categories use dynamic SQL or pivot in the application.',
    },
    {
      q: 'What is a cohort analysis?',
      a: 'Group users by when they started (first order or signup month), then measure what each group does in later periods: e.g. the share still ordering in month 1, 2, 3. Steps: compute each user’s cohort with `MIN(date_trunc(\'month\', …))`, join back to activity, compute the period offset, and `COUNT(DISTINCT user)` per cohort and offset, divided by the cohort size. It separates real retention changes from growth in new users.',
    },
  ],
  pitfalls: [
    'Integer division: `COUNT(a) / COUNT(b)` is 0 in PostgreSQL; multiply by `100.0` first.',
    'Using an inner join for conversion or retention, which silently removes the users who did not convert.',
    'Comparing with `LAG` when some months are missing, so “previous” is actually two months back.',
    'Joining orders to order_items and then counting orders with `COUNT(*)` instead of `COUNT(DISTINCT order_id)`: every item becomes an order.',
  ],
};

/* ───────────────────────── Lesson: Tricky questions ───────────────────────── */
const trickyQuestions: Lesson = {
  id: 'sq-tricky-questions',
  title: 'Tricky Questions & Interview Traps',
  minutes: 15,
  level: 'Advanced',
  summary: 'The short questions that catch people out: NULL logic, COUNT variants, WHERE vs HAVING, self-joins, anti-joins and safe deletes.',
  bigIdea: 'Tricky SQL questions are like riddles with a hidden catch: the query looks obvious, but one sneaky detail (usually NULL) changes the answer.',
  learn: [
    'Why `= NULL` and `NOT IN` with NULLs return nothing',
    'COUNT(*) vs COUNT(column) vs COUNT(DISTINCT column)',
    'WHERE vs HAVING, and comparing a group with the overall average',
    'Self-joins (employee vs manager) and anti-joins (customers who never ordered)',
    'Deleting duplicates safely, and how to talk through a query out loud',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: '= NULL',
      tag: 'problem',
      title: 'Trap 1: “= NULL” finds nothing',
      body:
        'Two employees have no email. Ask for `email = NULL` and you get **0**. Ask for `email IS NULL` and you get **2**. Why? **NULL** means “unknown”. Is an unknown thing equal to another unknown thing? SQL says “unknown”, and WHERE only keeps rows that are definitely true.',
      analogy: 'It’s like asking “is the mystery box the same as another mystery box?” Nobody can say yes, so the answer is “don’t know”.',
      deeper:
        'SQL uses **three-valued logic**: TRUE, FALSE, UNKNOWN. Any comparison with NULL (`=`, `<>`, `<`, even `NULL = NULL`) is UNKNOWN, and `WHERE` keeps only TRUE.\n\nNULL rules interviewers test:\n- Use `IS NULL` / `IS NOT NULL`, or `IS DISTINCT FROM` for NULL-safe comparison (MySQL: `<=>`).\n- `NULL + 1` is NULL; `COALESCE(x, 0)` replaces it (SQL Server also has `ISNULL`, MySQL `IFNULL`).\n- `AVG`, `SUM`, `COUNT(col)` skip NULLs.\n- `WHERE email <> \'a@b.com\'` does **not** return the rows with NULL email.\n- In `ORDER BY`, PostgreSQL puts NULLs **last** ascending (`NULLS FIRST` to change).',
      scene: { sql: 'SELECT\n  (SELECT COUNT(*) FROM employees WHERE email = NULL)  AS eq_null,\n  (SELECT COUNT(*) FROM employees WHERE email IS NULL) AS is_null;' },
    },
    {
      label: 'NOT IN',
      tag: 'problem',
      title: 'Trap 2: NOT IN and a single NULL',
      body:
        '“Which departments have no employees?” This query looks right, but returns **nothing**, although Research is empty. The culprit: Zoya’s department is NULL. NOT IN checks “not equal to every value in the list”, and comparing with NULL is always “unknown”. So no row is ever surely true.',
      analogy: 'You ask, “Is Research none of these names?”, but one name on the list is smudged. You can’t be sure, so you say nothing at all.',
      deeper:
        '`x NOT IN (1, 2, 3, 4, NULL)` expands to `x <> 1 AND x <> 2 AND … AND x <> NULL`. The last term is UNKNOWN, so the whole AND is at best UNKNOWN, never TRUE: **zero rows**.\n\nThis is the single most famous SQL interview trap. `IN` with NULLs is fine (OR with one TRUE is TRUE); only `NOT IN` breaks. Fixes:\n- `NOT EXISTS` (next step), the recommended form.\n- `LEFT JOIN … WHERE e.dept_id IS NULL`.\n- `NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL)`.',
      callout: { kind: 'warn', text: 'Never use NOT IN with a subquery whose column can be NULL. Use NOT EXISTS instead.' },
      scene: { sql: 'SELECT name\nFROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees);' },
    },
    {
      label: 'NOT EXISTS',
      tag: 'technique',
      title: 'The fix: NOT EXISTS',
      body:
        '**NOT EXISTS** asks a simpler question for each department: “is there **any** employee in it?” If there is none, keep the department. NULLs can’t confuse it, because it only checks whether a matching row exists. Now the answer is right: **Research**.',
      analogy: 'Instead of comparing with a smudged list, you just walk into each department’s office and look: is anyone sitting there?',
      deeper:
        'This is an **anti-join**. PostgreSQL plans `NOT EXISTS` as a *Hash Anti Join* or *Merge Anti Join*, usually as fast as or faster than the alternatives. The `SELECT 1` inside does not matter: EXISTS only checks whether a row is returned.\n\nThe LEFT JOIN form gives the same answer:\n\n```sql\nSELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;     -- check a NOT NULL column of the right table\n```\n\nThe mirror image, `EXISTS`, is a **semi-join**: “departments that have at least one employee”, without duplicate rows that a plain JOIN would produce.',
      scene: { sql: 'SELECT d.name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);' },
    },
    {
      label: 'COUNT',
      tag: 'concept',
      title: 'Trap 3: COUNT(*) vs COUNT(column)',
      body:
        '`COUNT(*)` counts rows: 15 employees. `COUNT(email)` counts only rows where email is not empty: 13. `COUNT(manager_id)` gives 14, because the CEO has no boss. `COUNT(DISTINCT dept_id)` counts different departments: 4, since NULL is not counted as a department.',
      analogy: 'COUNT(*) counts the children in class. COUNT(email) counts only the children who handed in their homework. Same class, different question.',
      deeper:
        '- `COUNT(*)`: rows, NULLs included.\n- `COUNT(col)`: rows where `col IS NOT NULL`.\n- `COUNT(DISTINCT col)`: distinct non-NULL values.\n- `COUNT(1)` is identical to `COUNT(*)`; there is no speed difference in modern engines.\n\nThe LEFT JOIN trap: counting employees per department with `COUNT(*)` gives Research **1** (the NULL-padded row); `COUNT(e.emp_id)` gives the correct **0**:\n\n```sql\nSELECT d.name, COUNT(*) AS wrong, COUNT(e.emp_id) AS right_count\nFROM departments d LEFT JOIN employees e USING (dept_id)\nGROUP BY d.name;\n```',
      scene: { sql: 'SELECT COUNT(*)                AS all_rows,\n       COUNT(email)            AS with_email,\n       COUNT(manager_id)       AS with_manager,\n       COUNT(DISTINCT dept_id) AS departments\nFROM employees;' },
    },
    {
      label: 'HAVING',
      tag: 'concept',
      title: 'Trap 4: WHERE vs HAVING',
      body:
        '**WHERE** filters single rows **before** they are grouped. **HAVING** filters whole groups **after** grouping. Here WHERE keeps only people hired since 2018. Then HAVING keeps departments whose average for those people is above 80,000. Engineering (106,250) and Marketing (87,500) pass.',
      analogy: 'WHERE is the bouncer checking each person at the door. HAVING is the judge who scores each team after they are formed.',
      deeper:
        'Logical order: `FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT`.\n\n- You **cannot** use an aggregate in WHERE (`WHERE AVG(salary) > …` is an error): aggregates do not exist yet.\n- You **can** put row conditions in HAVING, but they run later and waste work; put them in WHERE.\n- A `SELECT` alias is not visible in WHERE or HAVING in PostgreSQL (MySQL allows it in HAVING).\n\nSales drops out: since 2018 it only hired Divya and Farhan (65,000 each). Zoya’s NULL group averages exactly 80,000, which is not **greater** than 80,000.',
      scene: { sql: 'SELECT dept_id, ROUND(AVG(salary)) AS avg_salary\nFROM employees\nWHERE hire_date >= \'2018-01-01\'\nGROUP BY dept_id\nHAVING AVG(salary) > 80000\nORDER BY avg_salary DESC;' },
    },
    {
      label: 'Manager',
      tag: 'example',
      title: 'Employees earning more than their manager',
      body:
        'Classic **self-join**: join `employees` to itself, once as the worker (`e`) and once as the manager (`m`). Then compare salaries. Add `WHERE e.salary > m.salary` and this company returns **zero rows**: nobody out-earns their boss. Here we sort by the gap instead. Sneha comes closest, 25,000 below Rohan.',
      analogy: 'Give everyone a photo of themselves and a photo of their boss, then lay the two photos side by side to compare.',
      deeper:
        'The interview answer:\n\n```sql\nSELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary > m.salary;   -- 0 rows on this data\n```\n\nAn empty result is a valid answer; say so calmly and show how you would test it (e.g. raise Sneha to 125,000 in a transaction and roll back). The inner join drops the CEO (NULL manager), which is correct here; use `LEFT JOIN` when a question needs everyone listed. Same pattern: “employees hired before their manager”, “pairs in the same department” (`a.emp_id < b.emp_id` to avoid duplicates).',
      scene: { sql: 'SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary,\n       m.salary - e.salary AS gap\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nORDER BY gap\nLIMIT 5;' },
    },
    {
      label: 'Above avg',
      tag: 'example',
      title: 'Departments paying above the company average',
      body:
        'Compare each department’s average with the **whole company’s** average, 113,000. A small subquery inside HAVING works out the company number once. Only **Engineering** (121,000) beats it. Sales averages 102,500, and Finance and Marketing 87,500 each.',
      analogy: 'Each team’s average score is checked against the school-wide average posted on the notice board.',
      deeper:
        'The subquery is **uncorrelated**: it does not reference the outer query, so it runs once. Note it averages **all 15** employees, including Zoya, who has no department; the outer join drops her from the per-department figures. Clarify which population the interviewer means.\n\nVariant, employees earning above **their own** department’s average, needs a correlated subquery or a window:\n\n```sql\nSELECT name, salary FROM (\n  SELECT name, salary, AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg\n  FROM employees) t\nWHERE salary > dept_avg;\n```',
      scene: { sql: 'SELECT d.name, ROUND(AVG(e.salary)) AS dept_avg\nFROM employees e JOIN departments d USING (dept_id)\nGROUP BY d.name\nHAVING AVG(e.salary) > (SELECT AVG(salary) FROM employees);' },
    },
    {
      label: 'Never ordered',
      tag: 'technique',
      title: 'Customers who never ordered',
      body:
        'Another anti-join: LEFT JOIN customers to orders. A customer without orders still appears, but all the order columns are NULL. Keep exactly those rows. The answer is **Gita Bose**. NOT EXISTS gives the same result and is often the clearest choice.',
      analogy: 'Go down the list of shop members and tick everyone who has a receipt. Whoever has no tick never bought anything.',
      deeper:
        'Three equivalent answers, all worth naming:\n\n```sql\n-- 1. LEFT JOIN / IS NULL (shown)\n-- 2. NOT EXISTS\nSELECT name FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);\n-- 3. EXCEPT (set difference)\nSELECT customer_id FROM customers EXCEPT SELECT customer_id FROM orders;\n```\n\n`NOT IN (SELECT customer_id FROM orders)` happens to work here because `orders.customer_id` is `NOT NULL`, but get into the habit of NOT EXISTS. Test the right-hand table’s **key** (`o.order_id IS NULL`), not a column that could be NULL anyway.',
      scene: { sql: 'SELECT c.customer_id, c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL;' },
    },
    {
      label: 'Delete dupes',
      tag: 'tradeoff',
      title: 'Deleting duplicates safely',
      body:
        '“Delete duplicate customers, keeping the oldest.” First **look** before you delete: select the rows that have the same email as an earlier customer. That is Faisal (customer 6). Only then turn it into a DELETE. Surprise: the database refuses, because Faisal has an order that points at him.',
      analogy: 'Before throwing out a “duplicate” member card, check if any receipts still carry that card’s number. Otherwise the receipts would point to nobody.',
      deeper:
        'The PostgreSQL delete form of the scene query:\n\n```sql\nDELETE FROM customers c\nUSING customers k\nWHERE k.email = c.email AND k.customer_id < c.customer_id;\n-- ERROR: update or delete on table "customers" violates foreign key\n--        constraint "orders_customer_id_fkey" on table "orders"\n```\n\nThe **foreign key** protects order 110. Real de-duplication first **merges**: `UPDATE orders SET customer_id = 1 WHERE customer_id = 6`, then deletes, all in one transaction. Also ask: is a shared email really a duplicate person? Here the names differ.\n\nMySQL: `DELETE c FROM customers c JOIN customers k ON …`. Generic: `DELETE … WHERE id IN (SELECT id … ROW_NUMBER() … rn > 1)`.',
      callout: { kind: 'tip', text: 'Interview habit: write the SELECT first, check the rows, then change SELECT to DELETE inside a transaction.' },
      scene: { sql: 'SELECT c.customer_id, c.name, c.email\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM customers k\n  WHERE k.email = c.email\n    AND k.customer_id < c.customer_id);' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Spot the catch, then explain out loud',
      body:
        'NULL is “unknown”: use IS NULL and NOT EXISTS. `COUNT(*)` counts rows; `COUNT(col)` skips NULLs. WHERE filters rows, HAVING filters groups. Self-joins compare a row with a related row. In interviews, **talk as you write**: say what you are assuming, build the query in small steps, and check edge cases.',
      deeper:
        '**Explain-your-query checklist** (the scene shows a commented answer):\n- **Restate** the question and ask about ties, NULLs, cancelled rows, empty groups.\n- Name the **tables and grain**: “one row per order item, so I’ll aggregate per order.”\n- Build **incrementally**: FROM/JOIN, then WHERE, GROUP BY, HAVING, SELECT; run each step.\n- **Narrate the edge cases**: “Zoya has no department, so the inner join drops her.”\n- **Offer alternatives** and trade-offs: NOT EXISTS vs LEFT JOIN, window vs subquery.\n- Mention **performance**: which index helps, what scales.\n- **Verify** with a quick sanity number (e.g. company average 113,000).',
      scene: { sql: '-- Departments whose average pay beats the company average\nSELECT d.name, ROUND(AVG(e.salary)) AS dept_avg\nFROM employees e\nJOIN departments d USING (dept_id)   -- Zoya (NULL dept) drops out\nGROUP BY d.name                      -- one row per department\nHAVING AVG(e.salary) > (SELECT AVG(salary) FROM employees)\nORDER BY dept_avg DESC;' },
    },
  ],
  devNotes: [
    'Lint for `NOT IN (SELECT …)` in code review; rewrite it as `NOT EXISTS` unless the column is declared `NOT NULL`.',
    'Prefer `IS DISTINCT FROM` for NULL-safe change detection (`WHERE old.email IS DISTINCT FROM new.email`).',
    'Wrap ad-hoc DELETE/UPDATE in `BEGIN; … RETURNING *;` and check the rows before `COMMIT`.',
    'Model NULLs on purpose: add `NOT NULL` wherever “unknown” is not a valid state; it removes whole classes of bugs.',
  ],
  interview: [
    {
      q: 'Why does `WHERE id NOT IN (SELECT dept_id FROM employees)` return no rows when one dept_id is NULL?',
      a: '`NOT IN` is shorthand for `id <> v1 AND id <> v2 AND … AND id <> NULL`. Any comparison with NULL is UNKNOWN, so the whole conjunction can never be TRUE, and WHERE discards every row. Use `NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)`, which only tests for a matching row and is NULL-safe, or filter `WHERE dept_id IS NOT NULL` in the subquery.',
    },
    {
      q: 'What is the difference between COUNT(*), COUNT(1), COUNT(col) and COUNT(DISTINCT col)?',
      a: '`COUNT(*)` and `COUNT(1)` both count rows, including rows full of NULLs, with no performance difference. `COUNT(col)` counts rows where `col` is not NULL. `COUNT(DISTINCT col)` counts distinct non-NULL values. On our employees: 15, 15, 13 for email, and 4 distinct departments. After a LEFT JOIN, count a column from the right table to get 0 for unmatched rows instead of 1.',
    },
    {
      q: 'Find employees who earn more than their manager.',
      a: 'Self-join the table, matching each employee to the row of their manager:\n\n```sql\nSELECT e.name, e.salary, m.name AS manager, m.salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary > m.salary;\n```\n\nThe inner join skips employees with no manager. On this dataset the result is empty, which is a valid answer; I would sanity-check with an ORDER BY on the salary gap to show the closest case (Sneha, 25,000 below Rohan).',
    },
    {
      q: 'WHERE vs HAVING: when must you use HAVING?',
      a: 'When the condition uses an **aggregate** (`COUNT`, `SUM`, `AVG`…) over a group, because WHERE runs before grouping and aggregates do not exist yet. Example: `GROUP BY dept_id HAVING AVG(salary) > 100000`. Conditions on plain columns belong in WHERE so fewer rows reach the grouping step. A query can use both: WHERE to pick rows, HAVING to pick groups.',
    },
  ],
  pitfalls: [
    'Writing `= NULL` or `<> NULL`; both are always UNKNOWN. Use IS [NOT] NULL.',
    'Using `COUNT(*)` after a LEFT JOIN and reporting 1 instead of 0 for groups without matches.',
    'Checking a nullable column in the LEFT JOIN anti-join (`WHERE e.email IS NULL`) instead of the joined table’s key.',
    'Running a DELETE without previewing it with SELECT, or forgetting that foreign keys (or ON DELETE CASCADE!) affect other tables.',
  ],
};

/* ───────────────────────── Lesson: Beyond the query (topology) ───────────────────────── */
const beyondTheQuery: Lesson = {
  id: 'sq-beyond-the-query',
  title: 'Beyond the Query: Databases in System Design',
  minutes: 14,
  level: 'Advanced',
  summary: 'The theory questions that follow the SQL round: ORMs, SQL vs NoSQL, OLTP vs OLAP, replication, partitioning, sharding and CAP.',
  bigIdea: 'Data systems are like a city’s libraries: one main library at first, then copies for readers, branches that split the books, a research archive, and special shops for special needs.',
  learn: [
    'How an ORM turns objects into SQL, and the N+1 problem',
    'The four NoSQL families and when each beats a relational database',
    'OLTP vs OLAP: running the business vs analysing it',
    'Read replicas, partitioning and sharding',
    'CAP in two lines, and how to choose a database in an interview',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'app', x: 90, y: 220, label: 'App', sub: 'web / API', info: 'Your service. It talks to databases through a driver or an ORM.' },
      { id: 'orm', kind: 'code', x: 230, y: 220, label: 'ORM', sub: 'objects → SQL', info: 'Hibernate/JPA, Django ORM, SQLAlchemy, Entity Framework, Prisma: they generate SQL from method calls.' },
      { id: 'proxy', kind: 'lb', x: 370, y: 220, label: 'Pooler / router', sub: 'PgBouncer', info: 'Pools connections and routes writes to the primary, reads to replicas, rows to the right shard.' },
      { id: 'primary', kind: 'db', x: 530, y: 220, label: 'Primary', sub: 'PostgreSQL · writes', info: 'The single source of truth for writes (OLTP). Streams its WAL to replicas.' },
      { id: 'rep', kind: 'db', x: 530, y: 80, label: 'Read replica', sub: 'replays WAL', info: 'A read-only copy kept in sync by streaming the primary’s WAL. Usually a little behind (replication lag).' },
      { id: 'dw', kind: 'db', x: 700, y: 220, label: 'Warehouse', sub: 'OLAP · columnar', info: 'Analytics store (Snowflake, BigQuery, Redshift, ClickHouse): columnar, huge scans, aggregates.' },
      { id: 'kv', kind: 'db', x: 90, y: 80, label: 'Key-value', sub: 'Redis', info: 'Get/put by key in microseconds: caches, sessions, rate limits, leaderboards.' },
      { id: 'doc', kind: 'db', x: 230, y: 80, label: 'Document', sub: 'MongoDB', info: 'Stores JSON-like documents; flexible schema; whole aggregate read in one go.' },
      { id: 'wide', kind: 'db', x: 370, y: 80, label: 'Wide-column', sub: 'Cassandra', info: 'Partitioned rows with many columns; massive write throughput, queries designed per access pattern.' },
      { id: 'graph', kind: 'db', x: 700, y: 80, label: 'Graph', sub: 'Neo4j', info: 'Nodes and edges; fast multi-hop traversals (friends of friends, fraud rings).' },
      { id: 'shard1', kind: 'db', x: 300, y: 380, label: 'Shard 1', sub: 'customer_id odd', info: 'One slice of the data on its own server.' },
      { id: 'shard2', kind: 'db', x: 460, y: 380, label: 'Shard 2', sub: 'customer_id even', info: 'Another slice on another server. Cross-shard joins are expensive.' },
    ],
    links: [
      { from: 'app', to: 'orm' },
      { from: 'orm', to: 'proxy' },
      { from: 'proxy', to: 'primary' },
      { from: 'primary', to: 'rep', label: 'WAL stream', dashed: true },
      { from: 'proxy', to: 'rep', label: 'reads' },
      { from: 'primary', to: 'dw', label: 'ETL / CDC', dashed: true },
      { from: 'app', to: 'kv' },
      { from: 'app', to: 'doc' },
      { from: 'proxy', to: 'shard1' },
      { from: 'proxy', to: 'shard2' },
    ],
  },
  steps: [
    {
      label: 'One DB',
      tag: 'problem',
      title: 'After the SQL round: “how would you scale it?”',
      body:
        'You aced the queries. Then comes the follow-up: “Your app has ten million users. What happens to the database?” Today our company app has one PostgreSQL server doing everything. To answer well, you need a few big ideas about how databases are copied, split and chosen. Let’s build them up one by one.',
      analogy: 'A small town starts with one library. As the town grows, the queue gets long, the shelves fill up, and some people want things the library was never built for.',
      deeper:
        'System-design and backend interviews often add a **database theory** section after the SQL problems. The usual topics:\n\n- ORMs and what SQL they generate\n- SQL vs NoSQL, and the four NoSQL families\n- OLTP vs OLAP\n- replication (read replicas, lag)\n- partitioning vs sharding\n- CAP / consistency trade-offs\n\nA strong answer starts from **requirements** (read/write ratio, data size, consistency needs, query patterns) and scales step by step: indexes and query fixes → connection pooling → caching → read replicas → partitioning → sharding. Never jump straight to sharding.',
      scene: {
        active: ['app', 'orm', 'proxy', 'primary'],
        hide: ['rep', 'dw', 'kv', 'doc', 'wide', 'graph', 'shard1', 'shard2'],
        packets: [{ path: ['app', 'orm', 'proxy', 'primary'], label: 'all queries', tone: 'req' }],
      },
    },
    {
      label: 'ORM',
      tag: 'concept',
      title: 'How an ORM turns code into SQL',
      body:
        'Most apps don’t type SQL by hand. They use an **ORM** (Object-Relational Mapper). It turns each table into a class and each row into an object. You write `Employee.objects.filter(…)` and the ORM writes the SQL for you. Handy, but you still need SQL to see what it really sends.',
      analogy: 'An ORM is like a translator at the library desk: you ask in your own language, and the translator fills in the librarian’s request form for you.',
      deeper:
        '```python\n# Django\nEmployee.objects.filter(department__name="Engineering").order_by("-salary")[:2]\n```\n```sql\nSELECT e.* FROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nWHERE d.name = \'Engineering\'\nORDER BY e.salary DESC\nLIMIT 2;\n```\n\nThe classic ORM trap is **N+1 queries**: load 12 orders, then touch `order.customer` in a loop, and the ORM fires 12 more queries. Fix with eager loading (`select_related`/`prefetch_related`, JPA `JOIN FETCH`, EF `Include`), which becomes a JOIN or an `IN (…)` query. Log the SQL in development.',
      callout: { kind: 'tip', text: 'Turn on SQL logging in your ORM while developing. Dozens of near-identical queries per page means an N+1 problem.' },
      scene: {
        active: ['orm'],
        hide: ['rep', 'dw', 'kv', 'doc', 'wide', 'graph', 'shard1', 'shard2'],
        packets: [{ path: ['orm', 'proxy', 'primary'], label: 'SELECT … JOIN', tone: 'req' }],
        tables: [
          {
            title: 'ORM ↔ SQL',
            cols: ['ORM', 'SQL'],
            rows: [
              ['class Employee', 'table employees'],
              ['object', 'row'],
              ['attribute', 'column'],
              ['e.department', 'FK + JOIN'],
              ['session.commit()', 'COMMIT'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'NoSQL',
      tag: 'concept',
      title: 'SQL vs NoSQL: key-value and document stores',
      body:
        '**NoSQL** means “not only SQL”: databases that skip tables and joins to be faster or more flexible for one job. A **key-value** store like Redis is a giant dictionary: give a key, get a value, super fast. A **document** store like MongoDB keeps whole JSON objects, so one order with all its items is read in one go.',
      analogy: 'A key-value store is a wall of numbered lockers. A document store is a filing cabinet where each folder holds everything about one customer.',
      deeper:
        '**Relational (SQL)**: fixed schema, joins, ACID transactions, rich ad-hoc queries. Default choice for business data with relationships.\n\n**Key-value** (Redis, DynamoDB, Memcached): O(1) get/put by key, in memory or on SSD. Use for caching, sessions, rate limiting, feature flags, leaderboards (Redis sorted sets).\n\n**Document** (MongoDB, Couchbase, Firestore): JSON documents, flexible schema, data that is read together stored together. Use for catalogs, content, user profiles with varying fields. Joins are weak, so you denormalise.\n\nPostgreSQL blurs the line: `jsonb` columns with GIN indexes cover many document-store needs.',
      scene: {
        active: ['kv', 'doc'],
        hide: ['rep', 'dw', 'wide', 'graph', 'shard1', 'shard2'],
        packets: [
          { path: ['app', 'kv'], label: 'GET session:42', tone: 'req' },
          { path: ['app', 'doc'], label: '{ order + items }', tone: 'data', delay: 1.2 },
        ],
      },
    },
    {
      label: 'More NoSQL',
      tag: 'concept',
      title: 'Wide-column and graph databases',
      body:
        'Two more NoSQL families. A **wide-column** store like Cassandra spreads huge tables across many machines and swallows enormous numbers of writes, such as sensor readings or chat messages. A **graph** database like Neo4j stores things and the links between them, so “friends of friends” is quick instead of a pile of joins.',
      analogy: 'Wide-column is a warehouse with thousands of identical shelves that anyone can fill at once. A graph database is a map of who knows whom, with string between the pins.',
      deeper:
        '**Wide-column** (Cassandra, ScyllaDB, HBase, Bigtable): rows grouped by a **partition key**, sorted by a clustering key, spread over a ring of nodes. Linear write scaling and multi-datacentre replication; you design one table **per query** and accept no joins and limited ad-hoc filtering. Use for time series, event logs, messaging, IoT.\n\n**Graph** (Neo4j, Amazon Neptune): nodes, edges and properties; traversals cost per hop, not per table size. Use for social networks, recommendations, fraud rings, network topology. Queries in Cypher:\n\n```text\nMATCH (a:Person {name:\'Asha\'})-[:MANAGES*1..3]->(p) RETURN p.name\n```\n\nIn SQL the same is a recursive CTE.',
      scene: {
        active: ['wide', 'graph'],
        dim: ['kv', 'doc'],
        hide: ['rep', 'dw', 'shard1', 'shard2'],
        notes: [
          { at: 'wide', text: 'huge write volume', tone: 'data', pos: 'right' },
          { at: 'graph', text: 'multi-hop links', tone: 'ctrl', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'OLTP/OLAP',
      tag: 'concept',
      title: 'OLTP vs OLAP: run the shop vs study the shop',
      body:
        '**OLTP** (online transaction processing) is the everyday work: place an order, update a salary. Many tiny, fast queries. **OLAP** (online analytical processing) is studying the business: revenue by month for five years. Few, huge queries. Running both on one server makes them fight, so data is copied into a separate **warehouse** for analysis.',
      analogy: 'The shop counter serves customers one by one, quickly. The accountant in the back room goes through a whole year of receipts. Don’t make customers wait while the accountant hogs the till.',
      deeper:
        '- **OLTP**: normalised schema, row storage, indexes on keys, short ACID transactions, thousands of small reads/writes per second (PostgreSQL, MySQL, SQL Server).\n- **OLAP**: denormalised **star schema** (fact table + dimension tables), **columnar** storage and compression, massive scans and aggregates (Snowflake, BigQuery, Redshift, ClickHouse, DuckDB).\n\nData moves by **ETL/ELT** batch jobs or **CDC** (change data capture: reading the WAL, e.g. Debezium → Kafka). The metrics queries from the business-metrics lesson are OLAP-style; on a large system they would run on the warehouse or a replica, not the primary.',
      scene: {
        active: ['primary', 'dw'],
        hide: ['rep', 'kv', 'doc', 'wide', 'graph', 'shard1', 'shard2'],
        packets: [{ path: ['primary', 'dw'], label: 'nightly ETL / CDC', tone: 'data' }],
        tables: [
          {
            title: 'OLTP vs OLAP',
            cols: ['', 'OLTP', 'OLAP'],
            rows: [
              ['queries', 'many, tiny', 'few, huge'],
              ['storage', 'rows', 'columns'],
              ['schema', 'normalised', 'star'],
              ['example', 'place order', 'revenue by year'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Replicas',
      tag: 'technique',
      title: 'Read replicas: copies for readers',
      body:
        'Most apps read far more than they write. So we add a **read replica**: a copy of the database that follows the primary by replaying its write-ahead log. Writes still go to the primary. Reads can go to the replica, sharing the load. The catch: the copy may be a fraction of a second behind.',
      analogy: 'The main library keeps the master copy of every book and sends photocopies of each new page to a branch. Readers can visit the branch, but it gets new pages a moment later.',
      deeper:
        '**Streaming replication**: the primary ships WAL to replicas, which replay it. **Asynchronous** (default) is fast but a crash can lose the last few transactions on failover and readers see **replication lag**. **Synchronous** waits for a replica to confirm each commit: no data loss, higher latency.\n\nLag gotcha: **read-your-own-writes**. A user updates their profile, the next page reads from a lagging replica and shows the old value. Fixes: read from the primary for a few seconds after a write, or route that user’s reads by session.\n\nReplicas also give **high availability**: promote one if the primary dies (Patroni, RDS Multi-AZ). They do **not** scale writes.',
      callout: { kind: 'key', text: 'Replication copies all the data to more servers: great for reads and failover, no help for write-heavy load.' },
      scene: {
        active: ['primary', 'rep'],
        hide: ['dw', 'kv', 'doc', 'wide', 'graph', 'shard1', 'shard2'],
        hot: ['primary-rep', 'proxy-rep'],
        packets: [
          { path: ['app', 'orm', 'proxy', 'primary'], label: 'INSERT', tone: 'req' },
          { path: ['primary', 'rep'], label: 'WAL', tone: 'data', delay: 3.4 },
          { path: ['app', 'orm', 'proxy', 'rep'], label: 'SELECT', tone: 'res', delay: 4.6 },
        ],
      },
    },
    {
      label: 'Sharding',
      tag: 'technique',
      title: 'Partitioning vs sharding: splitting the data',
      body:
        '**Partitioning** splits one big table into smaller pieces, for example one piece per quarter, but keeps them on the **same** server. **Sharding** puts different pieces on **different** servers, chosen by a **shard key** such as customer ID. Sharding lets you grow writes and storage almost without limit, but queries across shards get hard.',
      analogy: 'Partitioning is putting the library’s books on separate shelves by year. Sharding is opening branch libraries across town, each holding only some of the books.',
      deeper:
        'PostgreSQL **declarative partitioning** (one server, one logical table):\n\n```sql\nCREATE TABLE orders_p (order_id INT, order_date DATE NOT NULL)\n  PARTITION BY RANGE (order_date);\nCREATE TABLE orders_2024_q1 PARTITION OF orders_p\n  FOR VALUES FROM (\'2024-01-01\') TO (\'2024-04-01\');\n```\n\nQueries filtered on `order_date` skip other partitions (**partition pruning**); old data can be dropped instantly. Types: RANGE, LIST, HASH.\n\n**Sharding** (Citus, Vitess, MongoDB, DynamoDB, or app-level routing) spreads rows across servers by hash or range of the shard key. Choose a key that spreads load evenly and keeps related data together (`customer_id` for orders). Costs: cross-shard joins and transactions, resharding, hot keys.',
      scene: {
        active: ['shard1', 'shard2', 'proxy'],
        dim: ['primary'],
        hide: ['rep', 'dw', 'kv', 'doc', 'wide', 'graph'],
        packets: [
          { path: ['app', 'orm', 'proxy', 'shard1'], label: 'customer 1', tone: 'req' },
          { path: ['app', 'orm', 'proxy', 'shard2'], label: 'customer 2', tone: 'req', delay: 1.4 },
        ],
      },
    },
    {
      label: 'CAP',
      tag: 'tradeoff',
      title: 'CAP in two lines',
      body:
        'When the network between copies breaks (a **partition**), a spread-out database must choose. **Consistency**: refuse to answer rather than give old data. **Availability**: answer anyway, maybe with old data. You can’t have both during the break. That is the **CAP** theorem.',
      analogy: 'The phone line to the branch library is cut. The branch can close until the line is back (consistent), or keep lending books from a possibly out-of-date list (available).',
      deeper:
        '**CAP**: in a distributed system, during a network **P**artition you must trade **C**onsistency (every read sees the latest write, i.e. linearizability) against **A**vailability (every request gets a non-error response). Without a partition you can have both.\n\n- **CP**-leaning: PostgreSQL with synchronous replication, etcd, ZooKeeper, HBase, MongoDB with majority writes.\n- **AP**-leaning: Cassandra, DynamoDB (default), DNS: they accept writes everywhere and reconcile later (**eventual consistency**).\n\n**PACELC** extends it: Else (no partition) you trade **L**atency vs **C**onsistency. Remember: CAP’s C (replicas agree) is not ACID’s C (constraints hold).',
      scene: {
        active: ['primary', 'rep'],
        hide: ['dw', 'kv', 'doc', 'wide', 'graph', 'shard1', 'shard2'],
        packets: [{ path: ['primary', 'rep'], label: 'WAL', tone: 'bad', lost: true }],
        notes: [{ at: 'rep', text: 'network partition:\nstale or refuse?', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Choosing',
      tag: 'tradeoff',
      title: 'Picking the right database in an interview',
      body:
        'There is no best database, only the best fit. Start with a relational database like PostgreSQL for most business data. Add a cache for hot reads, replicas for read load, and a warehouse for analytics. Reach for NoSQL when one need clearly dominates: huge write volume, flexible documents or deep relationships. Always explain **why**.',
      analogy: 'A town needs a main library first. Add branches, archives and special shops only when real readers ask for them.',
      deeper:
        'A crisp framework for the interview:\n\n1. **Data shape and relationships**: many joins and constraints → relational.\n2. **Consistency**: money, inventory, bookings → ACID (relational, or NewSQL like CockroachDB, Spanner).\n3. **Access pattern**: lookups by key at huge scale → key-value / wide-column.\n4. **Scale**: read-heavy → cache + replicas; write-heavy → partitioning, then sharding.\n5. **Analytics** → warehouse via ETL/CDC.\n6. **Ops cost**: every extra datastore is another thing to run and keep in sync.\n\n**Polyglot persistence** (several stores) is normal; justify each one.',
      scene: {
        active: ['primary', 'kv', 'rep', 'dw'],
        tables: [
          {
            title: 'Need → pick',
            cols: ['Need', 'Pick'],
            rows: [
              ['relations, ACID', 'PostgreSQL'],
              ['cache, sessions', 'Redis'],
              ['flexible JSON', 'MongoDB / jsonb'],
              ['huge writes', 'Cassandra'],
              ['analytics', 'Warehouse'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'From one library to a whole city',
      body:
        'ORMs write SQL for you, so watch for N+1 queries. NoSQL comes in four families: key-value, document, wide-column and graph. OLTP runs the business, OLAP studies it in a warehouse. Replicas copy data for reads and failover. Partitioning splits a table on one server; sharding splits data across servers. CAP: during a network break, pick consistency or availability.',
      deeper:
        '- ORM: classes ↔ tables, objects ↔ rows; eager-load to avoid N+1; read the generated SQL.\n- NoSQL: KV (Redis), document (MongoDB), wide-column (Cassandra), graph (Neo4j); trade joins/flexible queries for scale or a specific model.\n- OLTP (row store, normalised) vs OLAP (columnar, star schema); move data by ETL or CDC.\n- Replication: WAL streaming, async lag vs sync latency; scales reads, gives HA.\n- Partitioning (same server, pruning) vs sharding (many servers, shard key).\n- CAP: during a partition choose C or A; PACELC adds latency vs consistency.',
      scene: { active: [], notes: [] },
    },
  ],
  devNotes: [
    'Scale in order: fix queries and indexes, add connection pooling, cache hot reads, add read replicas, partition big tables, and shard only when writes or storage truly outgrow one primary.',
    'When reading from replicas, design for lag: route read-after-write requests to the primary and expose lag in monitoring.',
    'Pick a shard key from the dominant access pattern (e.g. `customer_id`), check for even distribution and hot keys, and keep related rows on the same shard.',
    'Log ORM-generated SQL in development and run `EXPLAIN` on the slow ones; most ORM performance problems are N+1 queries or missing indexes.',
  ],
  interview: [
    {
      q: 'SQL vs NoSQL: how do you choose?',
      a: 'Start from requirements. Choose **relational** when data is related, needs joins, constraints and multi-row ACID transactions, and when query patterns are not fully known (ad-hoc SQL). Choose **NoSQL** when one dimension dominates: key-value for simple, massive, low-latency lookups (Redis, DynamoDB); document for flexible, nested aggregates read together (MongoDB); wide-column for huge write throughput across regions (Cassandra); graph for deep relationship traversals (Neo4j). Many systems combine them, with PostgreSQL as the system of record.',
    },
    {
      q: 'What is the difference between partitioning and sharding?',
      a: '**Partitioning** splits a table into pieces inside **one** database server (PostgreSQL `PARTITION BY RANGE/LIST/HASH`); the app still sees one table, the planner prunes partitions, and old partitions can be dropped instantly. **Sharding** distributes rows across **multiple** servers by a shard key, so it scales writes and storage beyond one machine, at the cost of cross-shard joins and transactions, rebalancing and operational complexity. Sharding is horizontal partitioning across machines.',
    },
    {
      q: 'Explain replication lag and how you would handle it.',
      a: 'With asynchronous streaming replication, replicas apply the primary’s WAL slightly later, so a read from a replica can return stale data. Handling: send reads that must see a just-made write to the primary (read-your-writes, e.g. for a few seconds after a write or per session), use synchronous replication for critical data at the cost of latency, monitor lag (`pg_stat_replication`, `replay_lag`), and take lagging replicas out of the read pool.',
    },
    {
      q: 'State the CAP theorem. Is PostgreSQL CP or AP?',
      a: 'In a distributed data store, when a network partition happens you can guarantee either **consistency** (every read returns the latest write) or **availability** (every request gets a non-error answer), not both. A single PostgreSQL node is not distributed, so CAP barely applies. A primary with synchronous replicas behaves CP (commits stall if the sync replica is unreachable); with asynchronous replicas, reading from replicas gives availability with possibly stale data. Cassandra and DynamoDB are typically AP with tunable consistency.',
    },
  ],
  pitfalls: [
    'Reaching for sharding or NoSQL before fixing indexes, queries and caching on a single PostgreSQL server.',
    'Treating ORMs as magic and never reading the SQL they emit, so N+1 queries reach production.',
    'Sending all reads to replicas and showing users stale data right after they save something.',
    'Mixing up ACID consistency (constraints hold) and CAP consistency (replicas agree).',
  ],
};

const chapter: Chapter = {
  id: 'sq-interview',
  num: 10,
  title: 'SQL Interview Patterns',
  blurb: 'Classic interview problems solved step by step on the company database, plus the database theory questions that come after them.',
  lessons: [rankingProblems, gapsIslands, businessMetrics, trickyQuestions, beyondTheQuery],
  quiz: [
    {
      q: 'Salaries in descending order start 250000, 180000, 170000, 120000, 120000, 115000. Which query returns 115000?',
      options: [
        '`SELECT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 4`',
        '`SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 4`',
        '`… ROW_NUMBER() OVER (ORDER BY salary DESC) … WHERE rn = 5`',
        '`… RANK() OVER (ORDER BY salary DESC) … WHERE rnk = 5`',
      ],
      answer: 1,
      explain: 'Distinct values are 250, 180, 170, 120, 115…, so skipping 4 gives 115000. Without DISTINCT, or with ROW_NUMBER at 5, you get the tied 120000; RANK skips 5 entirely (4, 4, 6), so it returns no row.',
    },
    {
      q: 'You need exactly the top 2 earners per department, even when salaries tie. Which function fits?',
      options: ['DENSE_RANK()', 'RANK()', 'ROW_NUMBER() with a tie-breaker', 'NTILE(2)'],
      answer: 2,
      explain: 'ROW_NUMBER never repeats a number, so `rn <= 2` gives exactly two rows per group; a unique tie-breaker such as emp_id makes it deterministic.',
    },
    {
      q: 'In the gaps-and-islands trick `login_date - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date)`, what is true about rows in the same streak?',
      options: [
        'They get the same value, which labels the streak',
        'They get consecutive values',
        'They all get NULL',
        'Their value equals the streak length',
      ],
      answer: 0,
      explain: 'Inside a run both the date and the row number rise by one, so the difference is constant; a gap changes it.',
    },
    {
      q: 'Research has no employees and one employee has a NULL dept_id. What does `SELECT name FROM departments WHERE dept_id NOT IN (SELECT dept_id FROM employees)` return?',
      options: ['Research', 'All five departments', 'An error', 'No rows'],
      answer: 3,
      explain: 'Comparing with the NULL in the list is UNKNOWN, so NOT IN is never TRUE. Use NOT EXISTS to get Research.',
    },
    {
      q: 'Seven customers signed up and six ordered. Which expression correctly returns 85.7 in PostgreSQL?',
      options: [
        '`ROUND(6 / 7 * 100, 1)`',
        '`ROUND(100.0 * 6 / 7, 1)`',
        '`ROUND(6 / 7, 1) * 100`',
        '`ROUND(COUNT(6) / COUNT(7), 1)`',
      ],
      answer: 1,
      explain: '6 / 7 with integers is 0 in PostgreSQL. Multiplying by 100.0 first makes the maths decimal: 85.7.',
    },
    {
      q: 'After `departments LEFT JOIN employees`, which expression gives 0 for Research when grouping by department?',
      options: ['`COUNT(*)`', '`COUNT(1)`', '`COUNT(e.emp_id)`', '`COUNT(d.dept_id)`'],
      answer: 2,
      explain: 'The unmatched Research row has NULLs on the employee side. COUNT(*), COUNT(1) and COUNT(d.dept_id) count that row and give 1.',
    },
    {
      q: 'A read-heavy app’s single PostgreSQL primary is overloaded by SELECTs; writes are light. What is the most appropriate next step after query tuning?',
      options: [
        'Shard the database by customer_id',
        'Move everything to a graph database',
        'Switch to SERIALIZABLE isolation',
        'Add read replicas (and a cache) and route reads to them',
      ],
      answer: 3,
      explain: 'Replicas and caching scale reads. Sharding mainly addresses write and storage limits and adds a lot of complexity.',
    },
  ],
  terms: {
    ORM: { full: 'Object-Relational Mapper', desc: 'A library that maps classes to tables and objects to rows, generating SQL from code.' },
    CAP: { full: 'Consistency, Availability, Partition tolerance', desc: 'During a network partition a distributed store must choose between consistency and availability.' },
    NoSQL: { full: 'Not only SQL', desc: 'Non-relational databases: key-value, document, wide-column and graph stores.' },
    ETL: { full: 'Extract, Transform, Load', desc: 'Batch process that copies data from operational databases into a warehouse.' },
    CDC: { full: 'Change Data Capture', desc: 'Streaming every committed change (often by reading the WAL) to other systems.' },
    MoM: { full: 'Month over Month', desc: 'Growth compared with the previous month, usually as a percentage.' },
  },
};

export default chapter;
