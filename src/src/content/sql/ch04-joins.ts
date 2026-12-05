import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: INNER JOIN ───────────────────────── */
const innerJoin: Lesson = {
  id: 'sq-inner-join',
  title: 'INNER JOIN: Connecting Tables',
  minutes: 11,
  level: 'Beginner',
  summary: 'Data is split across tables on purpose; a JOIN glues rows back together wherever their keys match.',
  bigIdea: 'Tables are like a class register and a lunch list that share student numbers; a join lines them up by number.',
  learn: [
    'Why a database splits data into several tables',
    'How INNER JOIN … ON matches rows by a key',
    'How short table aliases keep joins readable',
    'Why rows without a match disappear from an inner join',
    'How to chain three or more tables together',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Just numbers',
      tag: 'problem',
      title: 'Who placed order 101?',
      body:
        'Look at the `orders` table. Each order has a `customer_id`, but no customer **name**. Order 101 belongs to customer 1, but who is that? The name lives in a different table, `customers`. To answer, we must connect the two tables.',
      analogy: 'It’s like a lunch list that says “student 7 had pasta”. To know who student 7 is, you look them up in the class register.',
      deeper:
        '```sql\nSELECT * FROM orders ORDER BY order_id LIMIT 5;\n```\n\n`orders.customer_id` is a **foreign key** (FK): a column whose values must exist in another table’s **primary key** (PK), here `customers.customer_id`. The schema enforces it with `REFERENCES customers(customer_id)`, so every order points at a real customer.',
      scene: { sql: 'SELECT * FROM orders\nORDER BY order_id\nLIMIT 5;' },
    },
    {
      label: 'Why split?',
      tag: 'concept',
      title: 'Why not one giant table?',
      body:
        'We could copy the customer’s name and city into every order. But Anil ordered three times, so his details would be written three times. If he moves city, we must fix three rows, and might miss one. Keeping customers in **one** place and pointing at them by number avoids that.',
      analogy: 'A school doesn’t write each student’s home address on every lunch slip. It keeps addresses in one register and uses the student number everywhere else.',
      deeper:
        'Splitting data so each fact is stored once is called **normalisation**. It prevents *update anomalies* (changing a fact in one row but not another), saves space, and lets constraints enforce consistency.\n\nThe cost is that queries need **joins** to put the facts back together. Analytics systems (OLAP warehouses) sometimes *denormalise* on purpose for faster reads; transactional systems (OLTP) usually stay normalised.',
      callout: { kind: 'key', text: 'Store each fact once, link with keys, and JOIN when you need the full picture.' },
      scene: { sql: 'SELECT customer_id, name, city\nFROM customers\nORDER BY customer_id;' },
    },
    {
      label: 'JOIN ON',
      tag: 'concept',
      title: 'Matching rows with INNER JOIN',
      body:
        '`INNER JOIN customers ON orders.customer_id = customers.customer_id` says: for each order, find the customer row with the **same number** and stick the two rows side by side. Now every order shows a name. All 12 orders found their customer.',
      analogy: 'You put the lunch list next to the register and draw a line from each student number on one to the same number on the other.',
      deeper:
        '```sql\nSELECT orders.order_id, customers.name, orders.order_date\nFROM orders\nINNER JOIN customers\n  ON orders.customer_id = customers.customer_id\nORDER BY orders.order_id;\n```\n\nLogically, a join considers every pair of rows and keeps the pairs where the `ON` condition is true. `JOIN` alone means `INNER JOIN`. The older comma style (`FROM orders, customers WHERE …`) is equivalent but easier to get wrong, since forgetting the `WHERE` gives a cartesian product.',
      scene: {
        sql: 'SELECT orders.order_id, customers.name, orders.order_date\nFROM orders\nINNER JOIN customers\n  ON orders.customer_id = customers.customer_id\nORDER BY orders.order_id;',
      },
    },
    {
      label: 'Aliases',
      tag: 'technique',
      title: 'Short names for tables',
      body:
        'Writing `customers.customer_id` again and again is tiring. Give each table a short nickname, an **alias**: `orders o`, `customers c`. Then write `o.customer_id`. Try removing the `c.` and run it: both tables have a `customer_id`, so SQL complains the name is **ambiguous**.',
      analogy: 'In a class with two kids called Sam, the teacher says “Sam B.” and “Sam K.” so everyone knows which one she means.',
      deeper:
        '```sql\nSELECT o.order_id, c.customer_id, c.name\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id;\n```\n\nIf a column name exists in more than one joined table, an unqualified reference raises `column reference "customer_id" is ambiguous`. Best practice: qualify **every** column in a join, even unique ones, so the query doesn’t break when someone later adds a same-named column. When the key has the same name on both sides, `JOIN customers USING (customer_id)` is a shortcut that outputs the column once.',
      scene: {
        sql: 'SELECT o.order_id, c.customer_id, c.name, o.status\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nORDER BY o.order_id;',
      },
    },
    {
      label: 'Lost rows',
      tag: 'tradeoff',
      title: 'No match, no row',
      body:
        'Join employees to departments and count: 13 rows, not 15. The CEO and the contractor have no department (NULL), so they match nothing and vanish. The Research department has no people, so it vanishes too. An **inner** join keeps only rows that found a partner.',
      analogy: 'At a dance, only the pairs walk onto the floor. Anyone without a partner stays sitting at the side.',
      deeper:
        '```sql\nSELECT e.name, d.name AS dept\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nORDER BY dept, e.name;\n-- 13 rows: Asha, Zoya and Research are missing\n```\n\n`NULL = 1` is not true (it’s unknown), so NULL keys never match. Silently losing rows is the #1 join bug. Whenever you join, compare row counts with what you expect; if you need the unmatched rows, use an **outer** join (next lesson).',
      callout: { kind: 'warn', text: 'INNER JOIN silently drops rows with no match, including rows whose key is NULL.' },
      scene: {
        sql: 'SELECT e.name, d.name AS dept\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nORDER BY dept, e.name;',
      },
    },
    {
      label: '+ GROUP BY',
      tag: 'example',
      title: 'Join, then group',
      body:
        'Joins and grouping work together. First join employees to departments, so each row has a department **name**. Then group by that name and count. Engineering has 5 people with an average of 121,000. Much nicer than department numbers!',
      analogy: 'After matching the lunch list to the register, you can sort the slips by class name and count each pile.',
      deeper:
        '```sql\nSELECT d.name AS dept, COUNT(*) AS staff,\n       ROUND(AVG(e.salary)) AS avg_pay\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nGROUP BY d.name\nORDER BY staff DESC;\n```\n\nThe join happens in the `FROM` step, before `WHERE` and `GROUP BY`, so later clauses can use columns from either table. Research is still missing because the inner join dropped it; the outer-join lesson shows how to report it with 0.',
      scene: {
        sql: 'SELECT d.name AS dept, COUNT(*) AS staff,\n       ROUND(AVG(e.salary)) AS avg_pay\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nGROUP BY d.name\nORDER BY staff DESC;',
      },
    },
    {
      label: '3 tables',
      tag: 'technique',
      title: 'Chaining three tables',
      body:
        'What did customer 1 actually buy? An order has items, and each item points to a product. So we chain: `orders` → `order_items` → `products`. Each JOIN adds one more table with its own ON rule. Customer 1’s three orders hold 5 item lines.',
      analogy: 'It’s like a treasure hunt: the first clue gives you a locker number, the locker holds a code, and the code tells you which box to open.',
      deeper:
        '```sql\nSELECT o.order_id, p.name AS product, oi.quantity, oi.unit_price\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p    ON p.product_id = oi.product_id\nWHERE o.customer_id = 1\nORDER BY o.order_id;\n```\n\n`order_items` is a **junction (bridge) table**: it resolves the many-to-many relationship between orders and products, with a composite PK `(order_id, product_id)`. Joining a one-to-many relationship multiplies rows: one order becomes one row **per item**.',
      scene: {
        sql: 'SELECT o.order_id, p.name AS product, oi.quantity, oi.unit_price\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p    ON p.product_id = oi.product_id\nWHERE o.customer_id = 1\nORDER BY o.order_id;',
      },
    },
    {
      label: 'Spend',
      tag: 'example',
      title: 'How much did each customer spend?',
      body:
        'Now a real report. Join customers → orders → order items, skip cancelled orders, group by customer and add up `quantity * unit_price`. Anil spent the most: 116,360 across 3 orders. Notice we use `COUNT(DISTINCT o.order_id)`, because each order appears once per item.',
      analogy: 'You add up every receipt line for each shopper, but you count each shopping trip only once, even if it had many lines.',
      deeper:
        '```sql\nSELECT c.name, COUNT(DISTINCT o.order_id) AS orders,\n       SUM(oi.quantity * oi.unit_price) AS spent\nFROM customers c\nJOIN orders o       ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status <> \'cancelled\'\nGROUP BY c.name ORDER BY spent DESC;\n```\n\n`COUNT(*)` here would count item lines, not orders. Grouping by `c.name` is fine on this data, but in production group by `c.customer_id` (names aren’t unique).',
      callout: { kind: 'tip', text: '“Total spend per customer” and “revenue per category” are the most common join + GROUP BY interview tasks.' },
      scene: {
        sql: 'SELECT c.name, COUNT(DISTINCT o.order_id) AS orders,\n       SUM(oi.quantity * oi.unit_price) AS spent\nFROM customers c\nJOIN orders o       ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status <> \'cancelled\'\nGROUP BY c.name\nORDER BY spent DESC;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Match by key, keep the pairs',
      body:
        'Data is split into tables so each fact lives in one place. `JOIN … ON` glues rows back together where keys match. Aliases keep things short and clear. An inner join keeps only matched pairs, so unmatched rows vanish. Chain more JOINs to walk across many tables.',
      deeper:
        '- `JOIN` = `INNER JOIN`; keeps pairs where `ON` is true; NULL keys never match.\n- Qualify every column with an alias in multi-table queries.\n- One-to-many joins multiply rows; use `COUNT(DISTINCT …)` or pre-aggregate.\n- Product revenue by category, excluding cancelled orders:\n\n```sql\nSELECT p.category, SUM(oi.quantity * oi.unit_price) AS revenue\nFROM order_items oi\nJOIN products p ON p.product_id = oi.product_id\nJOIN orders o   ON o.order_id = oi.order_id\nWHERE o.status <> \'cancelled\'\nGROUP BY p.category ORDER BY revenue DESC;\n-- Electronics 264000, Furniture 39000, Stationery 2640\n```',
      scene: {
        sql: 'SELECT p.category, SUM(oi.quantity * oi.unit_price) AS revenue\nFROM order_items oi\nJOIN products p ON p.product_id = oi.product_id\nJOIN orders o   ON o.order_id = oi.order_id\nWHERE o.status <> \'cancelled\'\nGROUP BY p.category\nORDER BY revenue DESC;',
      },
    },
  ],
  devNotes: [
    'Always qualify columns (`o.customer_id`) in joins; it prevents “ambiguous column” errors when schemas evolve.',
    'Check row counts after every join you add; an unexpected drop means unmatched or NULL keys, an unexpected rise means one-to-many fan-out.',
    'Index foreign-key columns (`orders.customer_id`, `order_items.product_id`); PostgreSQL indexes primary keys automatically but not FKs.',
    'Group by the primary key (`c.customer_id`) rather than a display name, then select the name; names are not unique.',
  ],
  interview: [
    {
      q: 'What does an INNER JOIN return?',
      a: 'Only the combinations of rows from both tables for which the `ON` condition is true. Rows on either side without a match are discarded, and NULL keys never match because `NULL = x` is unknown. On our DB, `employees JOIN departments ON d.dept_id = e.dept_id` returns 13 of 15 employees (Asha and Zoya have NULL `dept_id`) and omits the Research department. If one left row matches several right rows, it appears once per match.',
    },
    {
      q: 'Why do we split data into multiple tables instead of one wide table?',
      a: 'Normalisation stores each fact once. That avoids update anomalies (changing a customer’s city in one order row but not the others), insert anomalies (can’t store a customer before their first order) and delete anomalies (deleting the last order loses the customer). Keys and foreign-key constraints keep the pieces consistent. The trade-off is that reads need joins; read-heavy analytics systems sometimes denormalise deliberately.',
    },
    {
      q: 'Write a query for total revenue per product category, excluding cancelled orders.',
      a: '```sql\nSELECT p.category,\n       SUM(oi.quantity * oi.unit_price) AS revenue\nFROM order_items oi\nJOIN products p ON p.product_id = oi.product_id\nJOIN orders o   ON o.order_id = oi.order_id\nWHERE o.status <> \'cancelled\'\nGROUP BY p.category\nORDER BY revenue DESC;\n```\n\nUse `oi.unit_price` (price at the time of sale) rather than `p.price` (current list price): order 107 sold a laptop at 62,000 while the list price is 65,000.',
    },
  ],
  pitfalls: [
    'Forgetting the ON condition (or using comma joins without WHERE), which produces a cartesian product.',
    'Not noticing that INNER JOIN dropped rows with no match or with NULL keys.',
    'Using `COUNT(*)` after a one-to-many join and counting child rows instead of parents.',
    'Leaving columns unqualified so the query fails with “ambiguous column” once another table gains the same column name.',
  ],
};

/* ───────────────────────── Lesson 2: Outer joins ───────────────────────── */
const outerJoins: Lesson = {
  id: 'sq-outer-joins',
  title: 'LEFT, RIGHT & FULL OUTER JOIN',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Outer joins keep the rows that found no partner and fill the missing side with NULL.',
  bigIdea: 'An outer join is like a school dance where nobody is sent home: anyone without a partner still gets a seat, next to an empty chair.',
  learn: [
    'How LEFT JOIN keeps every row from the left table',
    'How RIGHT and FULL OUTER JOIN differ from LEFT',
    'How to find rows with no match using IS NULL',
    'Why a filter in ON behaves differently from the same filter in WHERE',
    'How to count zero correctly after an outer join',
  ],
  visual: { type: 'custom', widget: 'JoinViz' },
  steps: [
    {
      label: 'Missing',
      tag: 'problem',
      title: 'Where did Zoya and Research go?',
      body:
        'Here are 5 employees and 5 departments. An inner join matches Rohan, Divya, Neha and Tarun: 4 rows. Zoya has no department and Research has no people, so both are left out. But what if the report must list **everyone**, even people without a department?',
      analogy: 'At the dance, only pairs went onto the floor. Zoya and the Research seat were left out, and the teacher wants a list of everyone, partnered or not.',
      deeper:
        'Widget data: employees Rohan (1), Divya (2), Neha (3), Tarun (4), Zoya (NULL); departments 1–5.\n\n```sql\nSELECT e.name, d.name\nFROM employees e\nINNER JOIN departments d ON d.dept_id = e.dept_id;\n-- 4 rows\n```\n\nOn the full company DB, the same inner join returns 13 of 15 employees. You can run every query in this lesson in the SQL playground to check.',
      scene: { type: 'inner' },
    },
    {
      label: 'LEFT',
      tag: 'concept',
      title: 'LEFT JOIN keeps every left row',
      body:
        '`LEFT JOIN` keeps **every** row from the left table, the one written first. If a row finds a partner, it is joined as usual. If not, it still appears, and the right side’s columns are filled with **NULL**, meaning “nothing here”. Zoya now shows up with a NULL department: 5 rows.',
      analogy: 'Everyone from the left line gets a seat. If you have no partner, you sit next to an empty chair.',
      deeper:
        '```sql\nSELECT e.name, d.name AS dept\nFROM employees e\nLEFT JOIN departments d ON d.dept_id = e.dept_id;\n```\n\nResult = inner-join rows **plus** each unmatched left row padded with NULLs. On the full DB this returns all 15 employees (Asha and Zoya with NULL dept). `LEFT JOIN` and `LEFT OUTER JOIN` are the same thing. A left row with several matches still appears several times.',
      callout: { kind: 'key', text: 'LEFT JOIN: every left row at least once. The right side is NULL where nothing matched.' },
      scene: { type: 'left' },
    },
    {
      label: 'RIGHT',
      tag: 'concept',
      title: 'RIGHT JOIN is LEFT JOIN backwards',
      body:
        '`RIGHT JOIN` keeps every row from the **right** table instead. Now every department appears, and Research shows up with NULL for the employee. Zoya is dropped this time. You could get the same result by swapping the tables and writing LEFT JOIN, which most people find easier to read.',
      analogy: 'Now it’s the other line that all gets seats. Every chair on the right side is filled, even if nobody from the left sits beside it.',
      deeper:
        '```sql\nSELECT e.name, d.name AS dept\nFROM employees e\nRIGHT JOIN departments d ON d.dept_id = e.dept_id;\n-- same as: FROM departments d LEFT JOIN employees e ON …\n```\n\nOn the full DB: 14 rows (13 matched employees + Research). Teams usually standardise on `LEFT JOIN` only, because reading a chain of mixed LEFT and RIGHT joins is error-prone. SQLite only added RIGHT/FULL joins in version 3.39.',
      scene: { type: 'right' },
    },
    {
      label: 'FULL',
      tag: 'concept',
      title: 'FULL OUTER JOIN keeps both sides',
      body:
        '`FULL OUTER JOIN` keeps everything from **both** tables. Matched pairs are joined. Zoya appears with a NULL department, and Research appears with a NULL employee. That gives 6 rows here: 4 pairs plus one leftover from each side.',
      analogy: 'Nobody from either line goes home. Pairs dance together, and anyone without a partner on either side gets a seat next to an empty chair.',
      deeper:
        '```sql\nSELECT e.name, d.name AS dept\nFROM employees e\nFULL OUTER JOIN departments d ON d.dept_id = e.dept_id;\n```\n\nFull DB: 16 rows (13 matched + Asha + Zoya + Research). Useful for **reconciliation**: comparing two lists (e.g. yesterday’s vs today’s data) to see what is only in one of them. MySQL has no `FULL OUTER JOIN`; emulate it with `LEFT JOIN … UNION … RIGHT JOIN`.',
      scene: { type: 'full' },
    },
    {
      label: 'Unmatched',
      tag: 'technique',
      title: 'Finding rows with no partner',
      body:
        'Which departments have nobody? LEFT JOIN from departments to employees, then keep only the rows where the employee side is NULL: `WHERE e.emp_id IS NULL`. The only row left is Research. This trick is called an **anti join**: rows that have no match.',
      analogy: 'After everyone sits down, you look for the chairs that still have an empty seat beside them. Those people didn’t find a partner.',
      deeper:
        '```sql\nSELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;\n-- Research\n```\n\nTest a column that **can’t** be NULL in a real match, usually the right table’s primary key. Testing a nullable column (like `e.email`) would wrongly include matched rows whose email is NULL. `NOT EXISTS` is the other standard way to write this (lesson 4).',
      callout: { kind: 'tip', text: '“Customers who never ordered”, “departments with no employees”: LEFT JOIN + `WHERE right.pk IS NULL`.' },
      scene: { type: 'anti' },
    },
    {
      label: 'ON vs WHERE',
      tag: 'tradeoff',
      title: 'Filter in ON: keeps the left rows',
      body:
        'Say we want every department, plus its staff earning over 100,000. Put that test **in the ON**: `ON … AND e.salary > 100000`. ON only decides what counts as a match. Departments with no such earner still appear, with NULL. Research still shows, so nothing on the left is lost.',
      analogy: 'You tell the dancers: “Only pair up with someone taller than you.” People who find nobody tall enough still keep their seat, next to an empty chair.',
      deeper:
        '```sql\nSELECT d.name, e.name\nFROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.dept_id AND e.salary > 100000\nORDER BY d.name;\n-- 8 rows, incl. Research | NULL\n```\n\nFor an outer join, conditions in `ON` are applied **while matching**; failing them just means “no match”, and the preserved (left) row is still output with NULLs. For an inner join, ON and WHERE filters are equivalent.',
      scene: { type: 'left' },
    },
    {
      label: 'WHERE trap',
      tag: 'tradeoff',
      title: 'Filter in WHERE: back to an inner join',
      body:
        'Now move the same test to `WHERE e.salary > 100000`. WHERE runs **after** the join. For Research, `e.salary` is NULL, and NULL > 100000 is not true, so the row is thrown away. The LEFT JOIN has quietly become an inner join: 7 rows, Research gone.',
      analogy: 'This time everyone sits first. Then the teacher sends home anyone whose partner isn’t tall, including those with an empty chair, because an empty chair has no height.',
      deeper:
        '```sql\nSELECT d.name, e.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.salary > 100000;\n-- 7 rows, Research is gone\n```\n\nAny `WHERE` predicate on the nullable (right) side that rejects NULL turns a LEFT JOIN into an INNER JOIN; the planner even rewrites it as one. Rule: filters on the **optional** table go in `ON`; filters on the **preserved** table go in `WHERE`. The exception is the deliberate `WHERE right.pk IS NULL` anti-join.',
      callout: { kind: 'warn', text: 'A WHERE condition on the right table of a LEFT JOIN silently removes the NULL rows: your outer join becomes an inner join.' },
      scene: { type: 'inner' },
    },
    {
      label: 'Count zero',
      tag: 'example',
      title: 'Headcount per department, including 0',
      body:
        'To list every department with its headcount, start from departments and LEFT JOIN employees. Then use `COUNT(e.emp_id)`, not `COUNT(*)`. Research’s single row has a NULL employee, so `COUNT(e.emp_id)` gives the correct **0**. `COUNT(*)` would say 1, because the row exists.',
      analogy: 'An empty chair is still a chair. If you count chairs, you get 1; if you count people sitting in them, you correctly get 0.',
      deeper:
        '```sql\nSELECT d.name, COUNT(e.emp_id) AS staff\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nGROUP BY d.name\nORDER BY staff;\n-- Research 0, Finance 2, Marketing 2, Sales 4, Engineering 5\n```\n\nThis is the standard way to fix “GROUP BY can’t show categories with no rows”: drive the query from the complete list (the left table), then count a right-side column. The same idea with `SUM` needs `COALESCE(SUM(x), 0)`.',
      scene: { type: 'full' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Nobody goes home',
      body:
        'LEFT JOIN keeps all left rows, RIGHT JOIN all right rows, FULL JOIN both. Missing partners show up as NULL. Find loners with `WHERE right.key IS NULL`. Filters on the optional side go in ON; in WHERE they turn the outer join back into an inner one. Count a right-side column to get real zeros.',
      deeper:
        'Row counts on the full company DB (employees e, departments d, `ON d.dept_id = e.dept_id`):\n\n- INNER: 13\n- LEFT: 15 (adds Asha, Zoya)\n- RIGHT: 14 (adds Research)\n- FULL: 16\n- LEFT + `WHERE d.dept_id IS NULL`: the 2 employees with no department\n\n```sql\nSELECT e.name, d.name\nFROM employees e\nFULL JOIN departments d ON d.dept_id = e.dept_id\nWHERE e.emp_id IS NULL OR d.dept_id IS NULL;\n-- Asha, Zoya, Research\n```',
      scene: { type: 'left' },
    },
  ],
  devNotes: [
    'Standardise on LEFT JOIN and order tables so the “keep all” table comes first; avoid mixing LEFT and RIGHT in one query.',
    'Put conditions on the optional side of an outer join in ON; put conditions on the preserved side in WHERE.',
    'After an outer join, count a non-nullable right-side column (its PK), not `*`, so missing matches count as 0.',
    'Use FULL OUTER JOIN with `WHERE a.key IS NULL OR b.key IS NULL` to reconcile two datasets; in MySQL emulate it with LEFT JOIN UNION RIGHT JOIN.',
  ],
  interview: [
    {
      q: 'Explain the difference between INNER, LEFT, RIGHT and FULL OUTER JOIN.',
      a: '`INNER` returns only matched pairs. `LEFT` returns all left rows, with right columns NULL where unmatched. `RIGHT` is the mirror image. `FULL` returns matched pairs plus unmatched rows from both sides. On our DB (employees → departments): INNER 13, LEFT 15 (adds the two NULL-department employees), RIGHT 14 (adds Research), FULL 16. Any row with several matches appears once per match in all of them.',
    },
    {
      q: 'Find departments with no employees.',
      a: 'Anti-join via LEFT JOIN:\n\n```sql\nSELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;   -- Research\n```\n\nor with `NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)`. Avoid `NOT IN (SELECT dept_id FROM employees)`: because one employee has a NULL `dept_id`, it returns no rows at all.',
    },
    {
      q: 'What is the difference between putting a condition in ON vs WHERE in a LEFT JOIN?',
      a: 'In `ON`, the condition only decides which right rows match; left rows that find no match are still returned with NULLs. In `WHERE`, the condition runs after the join and removes rows, including the NULL-padded ones, which effectively converts the LEFT JOIN into an INNER JOIN.\n\n```sql\n-- keeps Research (8 rows)\nLEFT JOIN employees e ON e.dept_id = d.dept_id AND e.salary > 100000\n-- drops Research (7 rows)\nLEFT JOIN employees e ON e.dept_id = d.dept_id WHERE e.salary > 100000\n```\n\nFor inner joins the two placements are equivalent.',
    },
  ],
  pitfalls: [
    'Filtering the right table of a LEFT JOIN in WHERE and silently getting inner-join results.',
    'Using `COUNT(*)` after a LEFT JOIN, which counts the NULL-padded row as 1 instead of 0.',
    'Checking a nullable column (like `e.email IS NULL`) instead of the right table’s key when looking for unmatched rows.',
    'Assuming a LEFT JOIN returns exactly one row per left row; one-to-many matches still multiply rows.',
  ],
};

/* ───────────────────────── Lesson 3: Self & cross joins ───────────────────────── */
const selfCrossJoins: Lesson = {
  id: 'sq-self-cross-joins',
  title: 'Self Joins & Cross Joins',
  minutes: 11,
  level: 'Intermediate',
  summary: 'A self join connects a table to itself (employee to manager); a cross join pairs every row with every row.',
  bigIdea: 'A self join is like photocopying the staff list so you can lay two copies side by side and draw lines from each person to their boss.',
  learn: [
    'How one table can be joined to itself with two aliases',
    'How to list each employee with their manager, including the CEO',
    'How to compare a row with a related row (“earns more than manager”)',
    'What a cross join (cartesian product) is and how fast it grows',
    'How cross joins and generate_series build combinations and calendars',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Same table',
      tag: 'problem',
      title: 'The boss is in the same table',
      body:
        'Every employee has a `manager_id`. But a manager is also an employee! So the manager’s name lives in the **same** `employees` table. Rohan’s `manager_id` is 2. To print “Rohan reports to Vikram”, we must look up row 2 in the very table we are reading.',
      analogy: 'It’s like a staff list where each line says “boss: number 2”. To find the boss’s name, you look further down the same list.',
      deeper:
        '`employees.manager_id REFERENCES employees(emp_id)` is a **self-referencing foreign key**. It models a hierarchy (an org chart, a category tree, a comment thread) inside one table. The CEO, Asha, has `manager_id` NULL because she reports to no one.\n\n```sql\nSELECT emp_id, name, manager_id\nFROM employees ORDER BY emp_id;\n```',
      scene: { sql: 'SELECT emp_id, name, title, manager_id\nFROM employees\nORDER BY emp_id;' },
    },
    {
      label: 'Self join',
      tag: 'concept',
      title: 'Two aliases, one table',
      body:
        'The trick: use the same table **twice**, with two different nicknames. `e` is the employee copy and `m` is the manager copy. Join where `m.emp_id = e.manager_id`. Now each row shows a person and their boss. That gives 14 rows: everyone except the CEO.',
      analogy: 'Photocopy the staff list. Put one copy on the left for workers and one on the right for bosses, and draw a line from each worker to their boss.',
      deeper:
        '```sql\nSELECT e.name AS employee, m.name AS manager\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nORDER BY e.emp_id;\n-- 14 rows\n```\n\nNothing special happens in the engine: a self join is an ordinary join where both inputs happen to be the same table. Aliases are **mandatory**, otherwise every column reference would be ambiguous.',
      callout: { kind: 'key', text: 'Self join = the same table under two aliases, joined on a column that points back into it.' },
      scene: {
        sql: 'SELECT e.name AS employee, m.name AS manager\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nORDER BY e.emp_id;',
      },
    },
    {
      label: 'Keep CEO',
      tag: 'technique',
      title: 'Don’t lose the CEO',
      body:
        'The CEO has no manager, so the inner join dropped her. Switch to `LEFT JOIN` and she comes back with a NULL manager. `COALESCE(m.name, \'(no manager)\')` swaps that NULL for friendly text. Now all 15 people are listed.',
      analogy: 'The head teacher has no boss, but she still belongs on the staff list. We just write “no boss” next to her name.',
      deeper:
        '```sql\nSELECT e.name AS employee,\n       COALESCE(m.name, \'(no manager)\') AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nORDER BY e.emp_id;\n-- 15 rows\n```\n\n`COALESCE(a, b, …)` returns the first non-NULL argument and is standard SQL. SQL Server also has `ISNULL(a, b)`, MySQL `IFNULL(a, b)`; both take only two arguments.',
      scene: {
        sql: 'SELECT e.name AS employee,\n       COALESCE(m.name, \'(no manager)\') AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nORDER BY e.emp_id;',
      },
    },
    {
      label: 'Earns more',
      tag: 'example',
      title: 'Who earns more than their manager?',
      body:
        'A famous interview question! With both copies side by side, compare them: `WHERE e.salary > m.salary`. Run it… **0 rows**. In this company nobody out-earns their boss. That’s fine: an empty result is still a correct answer. Always check your data before assuming the query is wrong.',
      analogy: 'With the worker list and boss list side by side, you just compare the two pay numbers on each line.',
      deeper:
        '```sql\nSELECT e.name, e.salary, m.name AS manager, m.salary AS mgr_salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary > m.salary;\n-- 0 rows on this data\n```\n\nThe pattern is what matters: a self join lets one row be compared with a **related** row. An inner join is right here, because someone with no manager can’t out-earn one.',
      callout: { kind: 'tip', text: 'This exact question (“Employees Earning More Than Their Managers”) is a classic warm-up on LeetCode-style screens.' },
      scene: {
        sql: 'SELECT e.name, e.salary, m.name AS manager, m.salary AS mgr_salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary > m.salary;',
      },
    },
    {
      label: 'Close pay',
      tag: 'example',
      title: 'Who earns close to their manager?',
      body:
        'Let’s loosen the rule: who earns at least **75%** of their manager’s pay? Change the WHERE to `e.salary >= 0.75 * m.salary`. Two engineers qualify: Sneha earns 79% and Karan 75% of what their manager Rohan earns.',
      analogy: 'Instead of asking “who is taller than their boss?”, you ask “who is almost as tall?”.',
      deeper:
        '```sql\nSELECT e.name, e.salary, m.name AS manager,\n       ROUND(100 * e.salary / m.salary) AS pct\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary >= 0.75 * m.salary\nORDER BY pct DESC;\n```\n\nThe join condition (`m.emp_id = e.manager_id`) defines the relationship; the `WHERE` compares the two related rows. Salaries are `NUMERIC`, so `100 * e.salary / m.salary` is decimal division, not integer.',
      scene: {
        sql: 'SELECT e.name, e.salary, m.name AS manager,\n       ROUND(100 * e.salary / m.salary) AS pct\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary >= 0.75 * m.salary\nORDER BY pct DESC;',
      },
    },
    {
      label: 'Reports',
      tag: 'technique',
      title: 'Counting direct reports',
      body:
        'Self joins work with GROUP BY too. Join employees to their managers, then group by the **manager** and count. Asha has 4 people reporting to her and Vikram has 3. People who manage nobody don’t appear, because no one points at them.',
      analogy: 'Count how many lines lead to each boss on the photocopied list.',
      deeper:
        '```sql\nSELECT m.name AS manager, COUNT(*) AS reports\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nGROUP BY m.name\nORDER BY reports DESC, manager;\n```\n\nA self join only walks **one** level. For the whole chain (skip-level managers, org-chart depth) you need a **recursive CTE** (`WITH RECURSIVE`, chapter 5). Group by `m.emp_id` in real code, since two managers could share a name.',
      scene: {
        sql: 'SELECT m.name AS manager, COUNT(*) AS reports\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nGROUP BY m.name\nORDER BY reports DESC, manager;',
      },
    },
    {
      label: 'CROSS',
      tag: 'concept',
      title: 'CROSS JOIN: every row with every row',
      body:
        'A `CROSS JOIN` has no ON rule. It pairs **every** row on the left with **every** row on the right. 5 departments × 6 products = 30 rows. This is called the **cartesian product**. Tables grow fast this way: 1,000 × 1,000 rows is already a million.',
      analogy: 'It’s like an ice-cream shop with 5 cones and 6 flavours: there are 30 possible cone-and-flavour combos.',
      deeper:
        '```sql\nSELECT COUNT(*)\nFROM departments CROSS JOIN products;   -- 30\n```\n\nThe size is always |A| × |B|. `FROM a, b` without a join condition is also a cross join, which is why a forgotten `WHERE` in old comma-style joins can explode a query. Every other join is logically “cross join, then filter by ON”.',
      callout: { kind: 'warn', text: 'A missing join condition makes an accidental cross join. Row count = left rows × right rows.' },
      scene: {
        sql: 'SELECT d.name AS dept, p.name AS product\nFROM departments d\nCROSS JOIN products p\nORDER BY d.dept_id, p.product_id\nLIMIT 8;',
      },
    },
    {
      label: 'Pairs',
      tag: 'example',
      title: 'Every pair, without repeats',
      body:
        'Want every pair of products for a “bundle deal”? Join products to itself with `a.product_id < b.product_id`. The `<` stops a product pairing with itself and stops “Laptop + Monitor” also appearing as “Monitor + Laptop”. 6 products give 15 unique pairs.',
      analogy: 'In a tennis tournament where everyone plays everyone once, you don’t schedule Asha vs Asha, or Ravi vs Asha after Asha vs Ravi.',
      deeper:
        '```sql\nSELECT a.name AS first, b.name AS second\nFROM products a\nJOIN products b ON a.product_id < b.product_id\nORDER BY a.product_id, b.product_id;\n-- 15 rows = 6 choose 2\n```\n\nThis is a self join with a **non-equi** condition. `<>` would give 30 ordered pairs, and a plain cross join 36 (including self-pairs). The same pattern finds duplicates (`a.email = b.email AND a.customer_id < b.customer_id`) and overlapping time ranges.',
      scene: {
        sql: 'SELECT a.name AS first, b.name AS second\nFROM products a\nJOIN products b ON a.product_id < b.product_id\nORDER BY a.product_id, b.product_id;',
      },
    },
    {
      label: 'Calendar',
      tag: 'technique',
      title: 'Building a calendar',
      body:
        '`generate_series` makes a list of dates, one row per day. LEFT JOIN the logins to that list and count. Days when nobody logged in now show **0**, like May 7. Without the calendar, May 7 would simply be missing. Crossing customers with a calendar makes a full user-by-day grid in the same way.',
      analogy: 'Instead of only writing down the days you went to the gym, you print a whole month calendar and tick the days. The blank days are easy to spot.',
      deeper:
        '```sql\nSELECT d::date AS day, COUNT(l.user_id) AS logins\nFROM generate_series(DATE \'2024-05-01\', DATE \'2024-05-08\',\n                     INTERVAL \'1 day\') AS d\nLEFT JOIN logins l ON l.login_date = d\nGROUP BY d ORDER BY d;\n```\n\nFor a user × day grid, cross join first: `FROM customers c CROSS JOIN generate_series(…) d LEFT JOIN logins l ON l.user_id = c.customer_id AND l.login_date = d`. `generate_series` is PostgreSQL; elsewhere use a recursive CTE or a permanent calendar table.',
      scene: {
        sql: 'SELECT d::date AS day, COUNT(l.user_id) AS logins\nFROM generate_series(DATE \'2024-05-01\', DATE \'2024-05-08\',\n                     INTERVAL \'1 day\') AS d\nLEFT JOIN logins l ON l.login_date = d\nGROUP BY d\nORDER BY d;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Join to yourself, or to everything',
      body:
        'A self join uses one table twice with two aliases, perfect for employee → manager. Use LEFT JOIN to keep the CEO. Compare the two copies in WHERE. A cross join pairs every row with every row, and the count multiplies. Cross joins and date series build combinations and calendars.',
      deeper:
        '- Self join: `FROM employees e JOIN employees m ON m.emp_id = e.manager_id`.\n- Unique pairs: `a.id < b.id`.\n- Cross join size = |A| × |B|; it is the base of every join.\n- Calendars: `generate_series` + LEFT JOIN to show zero days.\n- Multi-level hierarchies need `WITH RECURSIVE`.\n\n```sql\nSELECT e.name, COALESCE(m.name, \'(none)\') AS manager\nFROM employees e LEFT JOIN employees m ON m.emp_id = e.manager_id;\n```',
      scene: {
        sql: 'SELECT e.name, e.title,\n       COALESCE(m.name, \'(none)\') AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nORDER BY manager, e.name;',
      },
    },
  ],
  devNotes: [
    'Name self-join aliases by role (`e`/`m`, `child`/`parent`) rather than `t1`/`t2`; the query reads like the relationship.',
    'Use `a.id < b.id` to generate unordered pairs exactly once; `<>` doubles them.',
    'Keep a calendar table (or `generate_series`) for reports that must show days, weeks or months with zero activity.',
    'Before running a CROSS JOIN, multiply the row counts; a million-row result is easy to create by accident.',
  ],
  interview: [
    {
      q: 'Find employees who earn more than their manager.',
      a: '```sql\nSELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary > m.salary;\n```\n\nA self join with two aliases puts each employee next to their manager so the salaries can be compared in `WHERE`. An inner join is correct: employees without a manager can’t qualify. On our sample data the result is empty, which is a valid answer; relaxing it to `e.salary >= 0.75 * m.salary` returns Sneha and Karan.',
    },
    {
      q: 'What is a CROSS JOIN and when would you use one deliberately?',
      a: 'A CROSS JOIN returns the cartesian product: every left row paired with every right row, |A| × |B| rows, with no join condition. Deliberate uses: generating all combinations (sizes × colours, products × regions), building a dense grid such as users × dates so a later LEFT JOIN can fill zeros, and attaching a single-row result (like a company-wide average) to every row. Accidental cross joins come from a missing ON/WHERE condition and can produce huge results.',
    },
    {
      q: 'How do you list every employee with their manager’s name, including the CEO?',
      a: 'Use a LEFT self join so employees without a manager are preserved:\n\n```sql\nSELECT e.name AS employee,\n       COALESCE(m.name, \'(no manager)\') AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id;\n```\n\nAn inner join would return 14 rows and lose Asha, whose `manager_id` is NULL. For the full chain of managers above someone, use a recursive CTE.',
    },
  ],
  pitfalls: [
    'Using an inner self join for “employee with manager” and losing the top of the hierarchy.',
    'Generating pairs with `<>` instead of `<`, which returns every pair twice.',
    'Accidentally creating a cartesian product by forgetting the join condition.',
    'Expecting a single self join to find indirect (skip-level) managers; that needs recursion.',
  ],
};

/* ───────────────────────── Lesson 4: Semi/anti joins & pitfalls ───────────────────────── */
const semiAntiPitfalls: Lesson = {
  id: 'sq-semi-anti-join-pitfalls',
  title: 'EXISTS, Anti Joins & Join Traps',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Ask “is there a match?” without duplicating rows, find rows with no match safely, and avoid the traps that inflate totals.',
  bigIdea: 'A semi join is like a bouncer checking a guest list: he only asks “are you on it?”, he doesn’t care how many times your name appears.',
  learn: [
    'How EXISTS answers “has at least one match” without duplicates',
    'How NOT EXISTS and LEFT JOIN … IS NULL find rows with no match',
    'Why NOT IN breaks when the list contains a NULL',
    'How one-to-many joins inflate COUNT and SUM, and how to fix it',
    'Why NULL keys never match, and why join order in the text doesn’t matter',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Duplicates',
      tag: 'problem',
      title: 'Which customers have ordered?',
      body:
        'Simple question: which customers have placed an order? Join customers to orders and list the names. But Anil appears **three** times, once per order! We get 12 rows for only 6 people. We only wanted to know **whether** they ordered, not how often.',
      analogy: 'You ask “who came to the party?”, and the list shows Anil three times because he walked through the door three times.',
      deeper:
        '```sql\nSELECT c.name\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nORDER BY c.name;\n-- 12 rows, 6 distinct customers\n```\n\nA join returns one row per **matching pair**. Adding `DISTINCT` hides the duplicates, but it is a band-aid: the engine still builds all pairs and then sorts or hashes to remove them, and it also merges genuinely different customers who share a name.',
      scene: { sql: 'SELECT c.name\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nORDER BY c.name;' },
    },
    {
      label: 'EXISTS',
      tag: 'concept',
      title: 'EXISTS: just check for a match',
      body:
        '`WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)` asks a yes/no question for each customer: “is there **at least one** order for you?” Yes means the customer is kept, **once**. Now we get exactly 6 names. This is called a **semi join**.',
      analogy: 'The bouncer only checks “is your name on the guest list?” He lets you in once, no matter how many times your name is written there.',
      deeper:
        '```sql\nSELECT c.name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n);\n```\n\nA **semi join** returns left rows that have at least one match, each at most once, and only left-side columns. The subquery is *correlated* (it refers to `c`). What it selects doesn’t matter (`SELECT 1` is the convention); the engine can stop at the first match. `WHERE c.customer_id IN (SELECT customer_id FROM orders)` is an equivalent semi join, and PostgreSQL plans both the same way.',
      callout: { kind: 'key', text: 'Need “has at least one”? Use EXISTS (or IN), not JOIN + DISTINCT.' },
      scene: {
        sql: 'SELECT c.name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n)\nORDER BY c.name;',
      },
    },
    {
      label: 'NOT EXISTS',
      tag: 'concept',
      title: 'NOT EXISTS: rows with no match',
      body:
        'Flip it around with `NOT EXISTS`: keep the customers for whom **no** order exists. Only Gita Bose is left. She signed up but never bought anything. Finding “things with nothing attached” is called an **anti join**.',
      analogy: 'Now the bouncer looks for people who are **not** on the list at all.',
      deeper:
        '```sql\nSELECT c.name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n);\n-- Gita Bose\n```\n\nAn **anti join** returns left rows with no match. `NOT EXISTS` is the safest way to write one: it is NULL-proof and the optimizer turns it into a hash or merge anti join (PostgreSQL shows a `Hash Anti Join` or `Hash Right Anti Join` node in EXPLAIN).',
      scene: {
        sql: 'SELECT c.name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n);',
      },
    },
    {
      label: 'LEFT … NULL',
      tag: 'technique',
      title: 'The same anti join with LEFT JOIN',
      body:
        'You met this in the outer joins lesson. LEFT JOIN departments to employees and keep rows where the employee key is NULL. Research is the only department with nobody. It gives the same answer as NOT EXISTS, just written as a join.',
      analogy: 'Everyone takes a seat, and you look for the empty chairs next to people. Same result as asking the bouncer, different method.',
      deeper:
        '```sql\nSELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;\n-- Research\n```\n\nEquivalent to `WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)`. Modern PostgreSQL usually produces the same anti-join plan for both. Prefer `NOT EXISTS` when you only need left columns; it states the intent and can’t accidentally duplicate rows.',
      scene: {
        sql: 'SELECT d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;',
      },
    },
    {
      label: 'NOT IN trap',
      tag: 'tradeoff',
      title: 'The NOT IN + NULL trap',
      body:
        'Try `WHERE dept_id NOT IN (SELECT dept_id FROM employees)`. It returns **nothing**, not even Research! Two employees have a NULL department. To SQL, NULL means “unknown”. It can’t be sure 5 isn’t equal to an unknown value, so it says “maybe” and throws the row away.',
      analogy: 'The bouncer’s list has a smudged name he can’t read. Asked “is Research NOT on the list?”, he says “I can’t be sure, it might be the smudge”, so he lets no one in.',
      deeper:
        '```sql\nSELECT name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees);\n-- 0 rows!\n```\n\n`5 NOT IN (1, 2, NULL)` means `5 <> 1 AND 5 <> 2 AND 5 <> NULL` → `TRUE AND TRUE AND UNKNOWN` → `UNKNOWN`, and `WHERE` only keeps `TRUE`. One NULL in the subquery empties the whole result. Fixes: `NOT EXISTS` (recommended) or add `WHERE dept_id IS NOT NULL` inside the subquery. `IN` (without NOT) is not affected.',
      callout: { kind: 'warn', text: 'Never use NOT IN with a subquery on a nullable column. One NULL returns zero rows. Use NOT EXISTS.' },
      scene: {
        sql: 'SELECT name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees);',
      },
    },
    {
      label: 'Fan-out',
      tag: 'problem',
      title: 'Fan-out: numbers that grow by magic',
      body:
        'Count each customer’s orders **and** logins by joining both tables. Anil shows 15 orders and 15 logins, but he really has 3 orders and 5 logins! Every order was paired with every login: 3 × 5 = 15. This is **fan-out**: joining two “many” tables to one row multiplies them.',
      analogy: 'If Anil brings 3 bags and 5 coats to the cloakroom, and the clerk writes every bag–coat pair on its own ticket, he gets 15 tickets.',
      deeper:
        '```sql\nSELECT c.name, COUNT(o.order_id) AS orders,\n       COUNT(l.login_date) AS logins\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nLEFT JOIN logins l ON l.user_id = c.customer_id\nGROUP BY c.name ORDER BY c.name;\n-- Anil 15/15, Chetan 12/12 (really 3/4)\n```\n\nJoining two independent one-to-many children to the same parent creates a per-parent cross product. `COUNT(DISTINCT …)` fixes counts, but not sums.',
      scene: {
        sql: 'SELECT c.name, COUNT(o.order_id) AS orders,\n       COUNT(l.login_date) AS logins\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nLEFT JOIN logins l ON l.user_id = c.customer_id\nGROUP BY c.name\nORDER BY c.name;',
      },
    },
    {
      label: 'Inflated SUM',
      tag: 'example',
      title: 'Inflated SUM: the manager payroll bug',
      body:
        'What is the total salary of all managers? Joining each manager to their team and summing `e.salary` gives 2,390,000. Wrong! A manager with 4 reports is counted **4 times**. The real total of the 7 managers’ salaries is 1,050,000. Use EXISTS or IN to test “is a manager” without multiplying.',
      analogy: 'If you pay each teacher once for every pupil in their class, the school’s wage bill looks enormous.',
      deeper:
        '```sql\n-- wrong: 2390000 (one row per report)\nSELECT SUM(e.salary) FROM employees e\nJOIN employees r ON r.manager_id = e.emp_id;\n\n-- right: 1050000 (semi join, each manager once)\nSELECT SUM(salary) FROM employees\nWHERE emp_id IN (SELECT manager_id FROM employees);\n```\n\n`SUM(DISTINCT salary)` is **not** a fix: it would also merge two managers who happen to earn the same. Fixes: a semi join, or **pre-aggregate** each child in a subquery/CTE before joining (grain one row per key).',
      callout: { kind: 'tip', text: 'Before you SUM after a join, ask: “what is one row now?” If the grain changed, your totals did too.' },
      scene: {
        sql: 'SELECT (SELECT SUM(e.salary) FROM employees e\n        JOIN employees r ON r.manager_id = e.emp_id) AS wrong_total,\n       (SELECT SUM(salary) FROM employees\n        WHERE emp_id IN (SELECT manager_id FROM employees)) AS right_total;',
      },
    },
    {
      label: 'Pre-aggregate',
      tag: 'technique',
      title: 'Fix fan-out: aggregate first, then join',
      body:
        'The cure is to count each child table **on its own first**, so each gives one row per customer. Then join those small summaries to customers. One row meets one row, so nothing multiplies. Anil correctly shows 3 orders and 5 logins, and Gita shows 0 and 0.',
      analogy: 'The clerk counts Anil’s bags at one desk and his coats at another, then writes both totals on a single ticket.',
      deeper:
        '```sql\nSELECT c.name, COALESCE(o.n, 0) AS orders, COALESCE(l.n, 0) AS logins\nFROM customers c\nLEFT JOIN (SELECT customer_id, COUNT(*) AS n\n           FROM orders GROUP BY customer_id) o ON o.customer_id = c.customer_id\nLEFT JOIN (SELECT user_id, COUNT(*) AS n\n           FROM logins GROUP BY user_id) l ON l.user_id = c.customer_id\nORDER BY c.name;\n```\n\nEach derived table is at the customer grain, so the joins are one-to-one. `COALESCE` turns “no summary row” into 0. This works for `SUM`, `AVG` and anything else, unlike `COUNT(DISTINCT)`. You’ll write these more neatly as CTEs in chapter 5.',
      scene: {
        sql: 'SELECT c.name, COALESCE(o.n, 0) AS orders, COALESCE(l.n, 0) AS logins\nFROM customers c\nLEFT JOIN (SELECT customer_id, COUNT(*) AS n FROM orders\n           GROUP BY customer_id) o ON o.customer_id = c.customer_id\nLEFT JOIN (SELECT user_id, COUNT(*) AS n FROM logins\n           GROUP BY user_id) l ON l.user_id = c.customer_id\nORDER BY c.name;',
      },
    },
    {
      label: 'NULL keys',
      tag: 'tradeoff',
      title: 'NULL keys never match, and order is a myth',
      body:
        'Join customers to themselves on email to find shared emails: Anil and Faisal. Deepa has a NULL email, and NULL never equals anything, not even another NULL. So she never matches. Also, the order you write the tables in doesn’t change speed: the database plans the order itself.',
      analogy: 'Two blank name tags can’t be called “the same name”; nobody knows what is written on them. And telling a satnav which street to list first doesn’t change the route it picks.',
      deeper:
        '```sql\nSELECT a.name, b.name AS same_email_as, a.email\nFROM customers a\nJOIN customers b\n  ON a.email = b.email AND a.customer_id < b.customer_id;\n```\n\n`NULL = NULL` is UNKNOWN, so NULL keys are dropped from every equi-join. To treat NULLs as equal use `a.email IS NOT DISTINCT FROM b.email` (it can’t use a normal index lookup as well).\n\n**Join order myth:** for inner joins, `A JOIN B` and `B JOIN A` are the same query; the cost-based planner reorders joins (up to `join_collapse_limit`, default 8) and picks hash, merge or nested-loop. Outer joins can’t be freely reordered, since their meaning depends on which side is preserved. Check with `EXPLAIN`.',
      scene: {
        sql: 'SELECT a.name, b.name AS same_email_as, a.email\nFROM customers a\nJOIN customers b\n  ON a.email = b.email\n AND a.customer_id < b.customer_id;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Ask the right question, keep the right grain',
      body:
        'Use EXISTS to ask “has a match?” without duplicates, and NOT EXISTS or LEFT JOIN … IS NULL for “has no match”. Avoid NOT IN when NULLs might appear. Joining two “many” tables multiplies rows, so aggregate first. NULL keys never match, and the database picks the join order itself.',
      deeper:
        '- Semi join: `EXISTS` / `IN`. Anti join: `NOT EXISTS` / `LEFT JOIN … WHERE pk IS NULL`.\n- `NOT IN (subquery)` returns nothing if the subquery yields any NULL.\n- Fan-out: check the grain; pre-aggregate children or use a semi join; `COUNT(DISTINCT)` only fixes counts.\n- `NULL = NULL` is unknown; use `IS NOT DISTINCT FROM` deliberately.\n- Inner-join order is chosen by the planner; read `EXPLAIN`, don’t hand-order tables.\n\n```sql\nEXPLAIN SELECT c.name FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);\n```',
      scene: {
        sql: 'EXPLAIN\nSELECT c.name FROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n);',
      },
    },
  ],
  devNotes: [
    'Write existence checks as `EXISTS`/`NOT EXISTS`; they express intent, never duplicate rows and are NULL-safe.',
    'Treat `NOT IN (SELECT …)` as a code smell unless the column is declared NOT NULL.',
    'State the grain of every intermediate result (“one row per order item”) before aggregating after a join; pre-aggregate children to the parent’s grain.',
    'Be suspicious of `DISTINCT` added to “fix” a join; it usually hides fan-out that will also corrupt SUMs.',
    'Don’t hand-tune inner-join order in the FROM clause; read `EXPLAIN (ANALYZE)` and fix statistics or indexes instead.',
  ],
  interview: [
    {
      q: 'Find customers who never placed an order. Give two ways and say which you prefer.',
      a: '```sql\n-- 1. NOT EXISTS (preferred)\nSELECT c.name FROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o\n                  WHERE o.customer_id = c.customer_id);\n\n-- 2. LEFT JOIN anti join\nSELECT c.name FROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL;\n```\n\nBoth return Gita Bose and both become an anti-join plan in PostgreSQL. `NOT EXISTS` states the intent and is NULL-safe. Avoid `NOT IN (SELECT customer_id FROM orders)`: it works only while that column can never be NULL.',
    },
    {
      q: 'Why can NOT IN return no rows when you expect some?',
      a: '`x NOT IN (a, b, NULL)` expands to `x <> a AND x <> b AND x <> NULL`. The last comparison is UNKNOWN, so the whole expression is never TRUE, and `WHERE` drops every row. On our DB, `departments WHERE dept_id NOT IN (SELECT dept_id FROM employees)` returns nothing because Asha and Zoya have a NULL `dept_id`. Use `NOT EXISTS`, or filter NULLs out of the subquery.',
    },
    {
      q: 'A report joins customers to orders and logins and the counts are too high. What happened and how do you fix it?',
      a: 'Fan-out: each customer’s orders are cross-multiplied with their logins, so Anil gets 3 × 5 = 15 rows and both counts show 15. Fixes:\n\n- Pre-aggregate each child to one row per customer, then join (works for SUM/AVG too).\n- `COUNT(DISTINCT o.order_id)` (fixes counts only; sums stay wrong).\n- Correlated scalar subqueries per metric.\n\n```sql\nLEFT JOIN (SELECT customer_id, COUNT(*) n FROM orders GROUP BY 1) o\n  ON o.customer_id = c.customer_id\n```',
    },
    {
      q: 'Does the order of tables in the FROM clause affect performance?',
      a: 'For inner joins, generally no. SQL is declarative: PostgreSQL’s cost-based planner considers different join orders and algorithms (nested loop, hash, merge) using table statistics, up to `join_collapse_limit` (8 by default); beyond that it keeps the written order. Outer joins restrict reordering because which side is preserved changes the result. MySQL behaves similarly, and SQL Server has hints like `OPTION (FORCE ORDER)`. Use `EXPLAIN ANALYZE` to see the plan, and fix stale statistics or missing indexes rather than reordering text.',
    },
  ],
  pitfalls: [
    'Using JOIN + DISTINCT for an existence check: it does extra work and can merge distinct rows that share values.',
    '`NOT IN` against a nullable subquery column, which silently returns zero rows.',
    'Summing a parent’s value after joining to a child table, so it is counted once per child.',
    'Expecting NULL keys to match each other in a join; `NULL = NULL` is unknown.',
  ],
};

const chapter: Chapter = {
  id: 'sq-joins',
  num: 4,
  title: 'Joins',
  blurb: 'Bring split-up tables back together: inner and outer joins, self and cross joins, EXISTS, anti joins and the traps that quietly corrupt totals.',
  lessons: [innerJoin, outerJoins, selfCrossJoins, semiAntiPitfalls],
  quiz: [
    {
      q: 'employees has 15 rows; two have a NULL dept_id. departments has 5 rows, one with no employees. How many rows does `employees e LEFT JOIN departments d ON d.dept_id = e.dept_id` return?',
      options: ['13', '15', '14', '16'],
      answer: 1,
      explain: 'Every employee is kept exactly once (each dept_id matches at most one department); the two NULL-department employees get NULL department columns.',
    },
    {
      q: 'What does `SELECT name FROM departments WHERE dept_id NOT IN (SELECT dept_id FROM employees)` return when some employees have a NULL dept_id?',
      options: ['Only Research', 'All departments', 'No rows', 'An error'],
      answer: 2,
      explain: 'Comparing with a NULL gives UNKNOWN, so NOT IN is never TRUE. NOT EXISTS returns Research correctly.',
    },
    {
      q: 'You LEFT JOIN departments to employees and add `WHERE e.salary > 100000`. What happens to departments with no qualifying employees?',
      options: [
        'They are removed: the WHERE turns the LEFT JOIN into an inner join',
        'They appear with NULL employee columns',
        'They appear with salary 0',
        'The query errors',
      ],
      answer: 0,
      explain: 'WHERE runs after the join, and NULL > 100000 is not TRUE. Move the condition into the ON clause to keep them.',
    },
    {
      q: 'Which approach best lists customers who have placed at least one order, each exactly once?',
      options: [
        'customers JOIN orders',
        'customers CROSS JOIN orders',
        'customers LEFT JOIN orders WHERE o.order_id IS NULL',
        'WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)',
      ],
      answer: 3,
      explain: 'EXISTS is a semi join: it returns each left row once if any match exists. A plain join repeats customers once per order, and the IS NULL version finds the opposite.',
    },
    {
      q: 'How many rows does `departments CROSS JOIN products` return (5 departments, 6 products)?',
      options: ['11', '30', '6', '25'],
      answer: 1,
      explain: 'A cross join is the cartesian product: 5 × 6 = 30 rows.',
    },
    {
      q: 'Anil has 3 orders and 5 logins. A query LEFT JOINs customers to orders and to logins, then uses COUNT(o.order_id). What does it show for Anil?',
      options: ['3', '5', '8', '15'],
      answer: 3,
      explain: 'Fan-out: each order pairs with each login, giving 3 × 5 = 15 rows. Pre-aggregate each table before joining.',
    },
    {
      q: 'Which self join lists each pair of products exactly once, with no product paired with itself?',
      options: [
        'products a JOIN products b ON a.product_id < b.product_id',
        'products a JOIN products b ON a.product_id <> b.product_id',
        'products a CROSS JOIN products b',
        'products a JOIN products b ON a.product_id = b.product_id',
      ],
      answer: 0,
      explain: '`<` keeps only one ordering of each pair and excludes self-pairs (15 pairs). `<>` gives both orderings (30), and CROSS JOIN also includes self-pairs (36).',
    },
  ],
  terms: {
    FK: { full: 'Foreign Key', desc: 'A column whose values must match a primary key in another (or the same) table, linking rows together.' },
    OLTP: { full: 'Online Transaction Processing', desc: 'Systems that run many small, fast reads and writes, like placing orders; usually normalised.' },
    OLAP: { full: 'Online Analytical Processing', desc: 'Systems built for big reporting queries over lots of data, like data warehouses; often denormalised.' },
    PK: { full: 'Primary Key', desc: 'The column (or columns) that uniquely identifies each row of a table; never NULL.' },
  },
};

export default chapter;
