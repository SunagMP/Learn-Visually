import type { SqlLadderItem } from '../types';

const ladders: SqlLadderItem[] = [
  /* ───────── sq-basics ───────── */
  {
    id: 'sq-lad-basics-1', chapter: 'sq-basics', level: 'Easy',
    task: 'The marketing team wants a quick contact sheet of the customer base.',
    question: 'Return name and city of every customer (7 rows), sorted by name A to Z.',
    tables: ['customers'],
    hint: 'Name the two columns after SELECT instead of using *.',
    sql: `SELECT name, city
FROM customers
ORDER BY name;`,
    explain: 'SELECT lists only the columns asked for, FROM picks the table and ORDER BY makes the output order deterministic.',
  },
  {
    id: 'sq-lad-basics-2', chapter: 'sq-basics', level: 'Medium',
    task: "Finance needs each employee's annual salary shown together with a monthly figure for a payroll draft.",
    question: 'Return name, salary and monthly_salary (salary / 12 rounded to 2 decimals) for every employee, highest salary first.',
    tables: ['employees'],
    hint: 'Use an expression with ROUND(..., 2) and give it an alias with AS.',
    sql: `SELECT name, salary, ROUND(salary / 12, 2) AS monthly_salary
FROM employees
ORDER BY salary DESC, name;`,
    explain: 'Expressions in the SELECT list are computed per row, and AS names the derived column. NUMERIC division keeps decimals so ROUND works as expected.',
  },
  {
    id: 'sq-lad-basics-3', chapter: 'sq-basics', level: 'Hard',
    task: 'HR is auditing data quality and wants to know how many contact emails are missing versus present, without counting by hand.',
    question: 'Return one row with total_employees, with_email, without_email and distinct_titles.',
    tables: ['employees'],
    hint: 'COUNT(col) skips NULLs while COUNT(*) does not.',
    sql: `SELECT COUNT(*)              AS total_employees,
       COUNT(email)           AS with_email,
       COUNT(*) - COUNT(email) AS without_email,
       COUNT(DISTINCT title)  AS distinct_titles
FROM employees;`,
    explain: 'COUNT(column) ignores NULLs, so the difference to COUNT(*) is the number of missing values. COUNT(DISTINCT ...) collapses repeated titles.',
  },

  /* ───────── sq-filter ───────── */
  {
    id: 'sq-lad-filter-1', chapter: 'sq-filter', level: 'Easy',
    task: 'Sales leadership wants to see who works in Sales on a decent pay band.',
    question: 'Return name and salary of employees in department 2 earning at least 70000, highest salary first.',
    tables: ['employees'],
    hint: 'Combine two conditions with AND.',
    sql: `SELECT name, salary
FROM employees
WHERE dept_id = 2 AND salary >= 70000
ORDER BY salary DESC;`,
    explain: 'WHERE keeps only rows where both conditions are true; ORDER BY DESC puts the best paid first.',
  },
  {
    id: 'sq-lad-filter-2', chapter: 'sq-filter', level: 'Medium',
    task: 'IT is cleaning up the directory and needs to see who joined recently and whether their email is on file.',
    question: "Return name and email_status for employees hired in 2020 or later, where email_status is 'missing' when email is NULL and 'ok' otherwise, ordered by hire_date.",
    tables: ['employees'],
    hint: 'CASE WHEN email IS NULL ... and a date comparison on hire_date.',
    sql: `SELECT name,
       CASE WHEN email IS NULL THEN 'missing' ELSE 'ok' END AS email_status
FROM employees
WHERE hire_date >= DATE '2020-01-01'
ORDER BY hire_date;`,
    explain: 'IS NULL is the only correct NULL test, and CASE turns it into a readable label. Date literals compare chronologically.',
  },
  {
    id: 'sq-lad-filter-3', chapter: 'sq-filter', level: 'Hard',
    task: 'The CRM team is looking for customers worth a follow-up: those without a stored email or whose email is shared with another customer, outside the city Mumbai.',
    question: "Return customer_id and name of customers whose city is not Mumbai (or unknown) and whose email is NULL or shared by more than one customer, ordered by customer_id.",
    tables: ['customers'],
    hint: "city <> 'Mumbai' is UNKNOWN for NULL cities; use IS DISTINCT FROM. Detect shared emails with a subquery.",
    sql: `SELECT customer_id, name
FROM customers
WHERE city IS DISTINCT FROM 'Mumbai'
  AND (email IS NULL
       OR email IN (SELECT email FROM customers GROUP BY email HAVING COUNT(*) > 1))
ORDER BY customer_id;`,
    explain: 'IS DISTINCT FROM treats NULL as a comparable value so NULL cities are not silently dropped. The IN subquery finds duplicated emails; NULL emails are handled by the separate IS NULL branch.',
  },

  /* ───────── sq-agg ───────── */
  {
    id: 'sq-lad-agg-1', chapter: 'sq-agg', level: 'Easy',
    task: 'Finance wants one summary line of the whole payroll.',
    question: 'Return one row with headcount, total_salary, avg_salary (rounded to 2 decimals), min_salary and max_salary across all employees.',
    tables: ['employees'],
    hint: 'All five are plain aggregate functions with no GROUP BY.',
    sql: `SELECT COUNT(*)              AS headcount,
       SUM(salary)           AS total_salary,
       ROUND(AVG(salary), 2) AS avg_salary,
       MIN(salary)           AS min_salary,
       MAX(salary)           AS max_salary
FROM employees;`,
    explain: 'Aggregates without GROUP BY collapse the whole table into a single row.',
  },
  {
    id: 'sq-lad-agg-2', chapter: 'sq-agg', level: 'Medium',
    task: 'Operations wants to know which order statuses carry real volume, ignoring tiny buckets.',
    question: 'Return status and order_count for statuses with at least 2 orders, most orders first.',
    tables: ['orders'],
    hint: 'Filter groups, not rows, so use HAVING.',
    sql: `SELECT status, COUNT(*) AS order_count
FROM orders
GROUP BY status
HAVING COUNT(*) >= 2
ORDER BY order_count DESC, status;`,
    explain: 'GROUP BY forms one bucket per status; HAVING runs after aggregation and drops buckets that are too small, which WHERE cannot do.',
  },
  {
    id: 'sq-lad-agg-3', chapter: 'sq-agg', level: 'Hard',
    task: 'The CFO wants revenue per product category, excluding cancelled orders, and only categories above 50,000 total.',
    question: 'Return category, units_sold and revenue (sum of quantity * unit_price) for non-cancelled orders, only where revenue is above 50000, highest revenue first.',
    tables: ['order_items', 'orders', 'products'],
    hint: 'Join three tables, filter status in WHERE, group by category, filter revenue in HAVING.',
    sql: `SELECT p.category,
       SUM(oi.quantity)                 AS units_sold,
       SUM(oi.quantity * oi.unit_price) AS revenue
FROM order_items oi
JOIN orders o   ON o.order_id = oi.order_id
JOIN products p ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY p.category
HAVING SUM(oi.quantity * oi.unit_price) > 50000
ORDER BY revenue DESC;`,
    explain: 'WHERE removes cancelled rows before grouping, GROUP BY builds categories and HAVING filters on the aggregated revenue. The logical order is FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY.',
  },

  /* ───────── sq-joins ───────── */
  {
    id: 'sq-lad-joins-1', chapter: 'sq-joins', level: 'Easy',
    task: 'HR needs a roster that shows the department name next to each employee.',
    question: 'Return employee name and department name for every employee that has a department (14 rows), ordered by department then employee name.',
    tables: ['employees', 'departments'],
    hint: 'INNER JOIN on dept_id.',
    sql: `SELECT e.name AS employee, d.name AS department
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
ORDER BY d.name, e.name;`,
    explain: 'An inner join keeps only matching pairs, so the contractor with NULL dept_id is naturally left out.',
  },
  {
    id: 'sq-lad-joins-2', chapter: 'sq-joins', level: 'Medium',
    task: "The org chart needs every employee together with their manager, including the CEO who has none.",
    question: 'Return employee name and manager_name for all 15 employees (manager_name NULL for the CEO), ordered by employee name.',
    tables: ['employees'],
    hint: 'Join employees to itself; which side must be preserved?',
    sql: `SELECT e.name AS employee, m.name AS manager_name
FROM employees e
LEFT JOIN employees m ON m.emp_id = e.manager_id
ORDER BY e.name;`,
    explain: 'A self join uses two aliases of the same table. LEFT JOIN keeps employees with no manager row, giving NULL for the CEO.',
  },
  {
    id: 'sq-lad-joins-3', chapter: 'sq-joins', level: 'Hard',
    task: 'Sales wants a customer activity report: how many orders and how much non-cancelled spend each customer has, including customers who never ordered.',
    question: 'Return customer name, order_count and total_spent (0 when nothing) for all 7 customers, excluding cancelled orders from both numbers, highest spend first.',
    tables: ['customers', 'orders', 'order_items'],
    hint: 'Put the status filter in the ON clause of the LEFT JOIN, not in WHERE, and use COUNT(DISTINCT ...) plus COALESCE.',
    sql: `SELECT c.name,
       COUNT(DISTINCT o.order_id)                    AS order_count,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS total_spent
FROM customers c
LEFT JOIN orders o       ON o.customer_id = c.customer_id AND o.status <> 'cancelled'
LEFT JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY c.customer_id, c.name
ORDER BY total_spent DESC, c.name;`,
    explain: 'Filtering in WHERE would turn the outer join back into an inner join and drop Gita. Keeping the condition in ON preserves every customer; COUNT(DISTINCT) avoids double counting orders that have several items.',
  },

  /* ───────── sq-sub ───────── */
  {
    id: 'sq-lad-sub-1', chapter: 'sq-sub', level: 'Easy',
    task: 'Compensation review: who earns more than the company average?',
    question: 'Return name and salary of employees whose salary is above the average salary of all employees, highest first.',
    tables: ['employees'],
    hint: 'A scalar subquery in WHERE: (SELECT AVG(salary) FROM employees).',
    sql: `SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;`,
    explain: 'The inner query yields a single number computed once, which the outer WHERE compares against every row.',
  },
  {
    id: 'sq-lad-sub-2', chapter: 'sq-sub', level: 'Medium',
    task: 'For each department, show the best paid person so managers can benchmark.',
    question: 'Return department name, employee name and salary of the highest paid employee in each department that has employees (ties all included), ordered by department.',
    tables: ['employees', 'departments'],
    hint: 'WITH a CTE computing MAX(salary) per dept, then join back to employees.',
    sql: `WITH dept_max AS (
  SELECT dept_id, MAX(salary) AS max_salary
  FROM employees
  WHERE dept_id IS NOT NULL
  GROUP BY dept_id
)
SELECT d.name AS department, e.name AS employee, e.salary
FROM dept_max m
JOIN employees e   ON e.dept_id = m.dept_id AND e.salary = m.max_salary
JOIN departments d ON d.dept_id = e.dept_id
ORDER BY d.name, e.name;`,
    explain: 'The CTE names the intermediate result, and joining back on dept and max salary returns every employee tied for the top spot.',
  },
  {
    id: 'sq-lad-sub-3', chapter: 'sq-sub', level: 'Hard',
    task: 'Compliance needs the full reporting chain below the VP Engineering (emp_id 2), with how many levels down each person sits.',
    question: 'Return name and level (1 = direct report) for everyone who reports directly or indirectly to emp_id 2, ordered by level then name.',
    tables: ['employees'],
    hint: 'WITH RECURSIVE: anchor on manager_id = 2, then join employees to the CTE on manager_id.',
    sql: `WITH RECURSIVE chain AS (
  SELECT emp_id, name, 1 AS level
  FROM employees
  WHERE manager_id = 2
  UNION ALL
  SELECT e.emp_id, e.name, c.level + 1
  FROM employees e
  JOIN chain c ON e.manager_id = c.emp_id
)
SELECT name, level
FROM chain
ORDER BY level, name;`,
    explain: 'The anchor seeds the direct reports, and the recursive part repeatedly adds the reports of the rows found so far until none remain, incrementing the level each time.',
  },

  /* ───────── sq-window ───────── */
  {
    id: 'sq-lad-window-1', chapter: 'sq-window', level: 'Easy',
    task: "Compensation wants to compare each salary with its department's average without collapsing the rows.",
    question: 'Return name, dept_id, salary and dept_avg (average salary of that department, rounded to 2 decimals) for every employee with a department, ordered by dept_id then name.',
    tables: ['employees'],
    hint: 'AVG(salary) OVER (PARTITION BY dept_id).',
    sql: `SELECT name, dept_id, salary,
       ROUND(AVG(salary) OVER (PARTITION BY dept_id), 2) AS dept_avg
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id, name;`,
    explain: 'A window aggregate keeps every row and attaches the per-partition result as a new column, unlike GROUP BY.',
  },
  {
    id: 'sq-lad-window-2', chapter: 'sq-window', level: 'Medium',
    task: 'HR recognises the top two salary levels in every department.',
    question: 'Return dept_id, name, salary and rnk for the employees ranked 1 or 2 by salary within their department using DENSE_RANK, ordered by department then rank.',
    tables: ['employees'],
    hint: 'Compute DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) in a subquery, then filter on it.',
    sql: `SELECT dept_id, name, salary, rnk
FROM (
  SELECT dept_id, name, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM employees
  WHERE dept_id IS NOT NULL
) t
WHERE rnk <= 2
ORDER BY dept_id, rnk, name;`,
    explain: 'Window functions cannot be used in WHERE, so the ranking is computed in a subquery and filtered outside. DENSE_RANK keeps tied salaries together without gaps.',
  },
  {
    id: 'sq-lad-window-3', chapter: 'sq-window', level: 'Hard',
    task: 'Finance wants a month-by-month revenue trend (non-cancelled orders) with a running total and the change versus the previous month.',
    question: 'Return month (first day of month), revenue, running_total and change_vs_prev (NULL for the first month), ordered by month.',
    tables: ['orders', 'order_items'],
    hint: 'Aggregate per month in a CTE, then use SUM() OVER (ORDER BY month) and LAG(revenue).',
    sql: `WITH monthly AS (
  SELECT DATE_TRUNC('month', o.order_date)::date AS month,
         SUM(oi.quantity * oi.unit_price)        AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status <> 'cancelled'
  GROUP BY 1
)
SELECT month, revenue,
       SUM(revenue) OVER (ORDER BY month)           AS running_total,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change_vs_prev
FROM monthly
ORDER BY month;`,
    explain: 'Grouping first gives one row per month. SUM OVER with ORDER BY defaults to a running frame, and LAG reads the previous row so the difference is the month-over-month change.',
  },

  /* ───────── sq-design ───────── */
  {
    id: 'sq-lad-design-1', chapter: 'sq-design', level: 'Easy',
    task: 'You want to experiment with a copy of the product list without touching the real table.',
    question: 'Create a temp table products_copy holding products priced above 5000, then return its name and price ordered by price.',
    tables: ['products'],
    hint: 'CREATE TEMP TABLE ... AS SELECT, then SELECT from it. Use DROP TABLE IF EXISTS first so it is re-runnable.',
    sql: `DROP TABLE IF EXISTS products_copy;
CREATE TEMP TABLE products_copy AS
  SELECT * FROM products WHERE price > 5000;
SELECT name, price FROM products_copy ORDER BY price;`,
    explain: 'CREATE TEMP TABLE AS materialises a query result in a session-private table, so the real data stays untouched and the DROP IF EXISTS makes the script idempotent.',
  },
  {
    id: 'sq-lad-design-2', chapter: 'sq-design', level: 'Medium',
    task: 'HR is simulating a 10% raise for the Sales team, but only on a scratch copy of the data.',
    question: 'Copy department 2 employees into a temp table, give them a 10% raise with UPDATE ... RETURNING, and return name, old_salary and new_salary for each, in one result.',
    tables: ['employees'],
    hint: 'Create a temp table with an extra old_salary column, UPDATE it, and RETURNING the old and new values.',
    sql: `DROP TABLE IF EXISTS sales_raise;
CREATE TEMP TABLE sales_raise AS
  SELECT emp_id, name, salary, salary AS old_salary FROM employees WHERE dept_id = 2;
UPDATE sales_raise
SET salary = ROUND(salary * 1.10, 2)
RETURNING name, old_salary, salary AS new_salary;`,
    explain: 'The UPDATE runs on the temp copy only, and RETURNING hands back the affected rows with before and after values in a single statement.',
  },
  {
    id: 'sq-lad-design-3', chapter: 'sq-design', level: 'Hard',
    task: 'You maintain a small price book and want an upsert: new prices are inserted, existing ones updated, and the result must show which rows were touched.',
    question: 'Create a temp table price_book (product_id PRIMARY KEY, price CHECK > 0) with product 1 at price 1, then upsert products 1 and 4 from products using INSERT ... ON CONFLICT DO UPDATE ... RETURNING product_id, price (2 rows).',
    tables: ['products'],
    hint: 'ON CONFLICT (product_id) DO UPDATE SET price = EXCLUDED.price.',
    sql: `DROP TABLE IF EXISTS price_book;
CREATE TEMP TABLE price_book (
  product_id INT PRIMARY KEY,
  price      NUMERIC(10,2) NOT NULL CHECK (price > 0)
);
INSERT INTO price_book VALUES (1, 1);
INSERT INTO price_book (product_id, price)
SELECT product_id, price FROM products WHERE product_id IN (1, 4)
ON CONFLICT (product_id) DO UPDATE SET price = EXCLUDED.price
RETURNING product_id, price;`,
    explain: 'The PRIMARY KEY makes product 1 conflict, so it is updated while product 4 is inserted; EXCLUDED refers to the row that was proposed for insertion. The CHECK constraint guards against invalid prices.',
  },

  /* ───────── sq-index ───────── */
  {
    id: 'sq-lad-index-1', chapter: 'sq-index', level: 'Easy',
    task: 'Lookups of employees by department are slow in reports and you want an index on that column.',
    question: 'Create index idx_ladder_emp_dept on employees(dept_id) if it does not exist, then return its indexname and tablename from pg_indexes (1 row).',
    tables: ['employees'],
    hint: 'CREATE INDEX IF NOT EXISTS makes the script safe to re-run; pg_indexes lists what exists.',
    sql: `CREATE INDEX IF NOT EXISTS idx_ladder_emp_dept ON employees (dept_id);
SELECT indexname, tablename
FROM pg_indexes
WHERE indexname = 'idx_ladder_emp_dept';`,
    explain: 'IF NOT EXISTS makes the DDL idempotent, and the pg_indexes catalog view confirms that the index is registered.',
  },
  {
    id: 'sq-lad-index-2', chapter: 'sq-index', level: 'Medium',
    task: 'A frequent report filters orders by customer and sorts by date; you want a composite index that serves both.',
    question: 'Create composite index idx_ladder_orders_cust_date on orders(customer_id, order_date) if missing, then return its indexdef text from pg_indexes (1 row).',
    tables: ['orders'],
    hint: 'Equality column first (customer_id), then the sort column (order_date).',
    sql: `CREATE INDEX IF NOT EXISTS idx_ladder_orders_cust_date ON orders (customer_id, order_date);
SELECT indexdef
FROM pg_indexes
WHERE indexname = 'idx_ladder_orders_cust_date';`,
    explain: 'With the equality column leading, the index jumps to one customer and finds rows already in date order, avoiding a separate sort.',
  },
  {
    id: 'sq-lad-index-3', chapter: 'sq-index', level: 'Hard',
    task: 'A dashboard only ever looks at open (placed or shipped) orders. You want a small partial index and the plan the query would use.',
    question: "Create partial index idx_ladder_orders_open on orders(order_date) WHERE status IN ('placed','shipped'), then run EXPLAIN for the open-orders query and return the plan lines.",
    tables: ['orders'],
    hint: 'The query predicate must imply the index predicate; then EXPLAIN SELECT ...',
    sql: `CREATE INDEX IF NOT EXISTS idx_ladder_orders_open
  ON orders (order_date)
  WHERE status IN ('placed', 'shipped');
EXPLAIN
SELECT order_id, order_date
FROM orders
WHERE status IN ('placed', 'shipped')
ORDER BY order_date;`,
    explain: 'A partial index only stores rows matching its WHERE clause, so it stays small. EXPLAIN shows the chosen plan; on tiny tables the planner may still prefer a sequential scan, which is itself a lesson in reading plans.',
  },

  /* ───────── sq-txn ───────── */
  {
    id: 'sq-lad-txn-1', chapter: 'sq-txn', level: 'Easy',
    task: 'You want to try a risky bulk update safely and then undo it.',
    question: 'Inside BEGIN ... ROLLBACK, double every Sales (dept 2) salary, then after the rollback return the Sales salary sum (1 row, unchanged at 410000).',
    tables: ['employees'],
    hint: 'Run the UPDATE between BEGIN and ROLLBACK, then SELECT the sum afterwards.',
    sql: `BEGIN;
UPDATE employees SET salary = salary * 2 WHERE dept_id = 2;
ROLLBACK;
SELECT SUM(salary) AS total_after_rollback FROM employees WHERE dept_id = 2;`,
    explain: 'ROLLBACK discards every change made since BEGIN, so the table is exactly as it was: atomicity in action.',
  },
  {
    id: 'sq-lad-txn-2', chapter: 'sq-txn', level: 'Medium',
    task: 'A bank-style transfer must move money between two accounts atomically, and you want to see both balances after committing.',
    question: 'Create a temp accounts table (A=500, B=300), transfer 200 from A to B inside BEGIN ... COMMIT, and return id and balance for both accounts (2 rows) ordered by id.',
    tables: [],
    hint: 'Two UPDATEs between BEGIN and COMMIT; the total must remain 800.',
    sql: `DROP TABLE IF EXISTS accounts_demo;
CREATE TEMP TABLE accounts_demo (id TEXT PRIMARY KEY, balance NUMERIC CHECK (balance >= 0));
INSERT INTO accounts_demo VALUES ('A', 500), ('B', 300);
BEGIN;
UPDATE accounts_demo SET balance = balance - 200 WHERE id = 'A';
UPDATE accounts_demo SET balance = balance + 200 WHERE id = 'B';
COMMIT;
SELECT id, balance FROM accounts_demo ORDER BY id;`,
    explain: 'Both updates become visible together at COMMIT or not at all; the CHECK constraint would abort the transaction if A would go negative, keeping the data consistent.',
  },
  {
    id: 'sq-lad-txn-3', chapter: 'sq-txn', level: 'Hard',
    task: 'You want to use a SAVEPOINT so a failed step inside a transaction rolls back only that step, and prove it with the final data.',
    question: 'Create a temp table with ids 1 and 2, then in one transaction insert id 3, set a SAVEPOINT, insert id 4, ROLLBACK TO the savepoint, COMMIT, and return the remaining ids (1, 2, 3) in order.',
    tables: [],
    hint: 'ROLLBACK TO SAVEPOINT undoes only what came after it.',
    sql: `DROP TABLE IF EXISTS sp_demo;
CREATE TEMP TABLE sp_demo (id INT PRIMARY KEY);
INSERT INTO sp_demo VALUES (1), (2);
BEGIN;
INSERT INTO sp_demo VALUES (3);
SAVEPOINT before_four;
INSERT INTO sp_demo VALUES (4);
ROLLBACK TO SAVEPOINT before_four;
COMMIT;
SELECT id FROM sp_demo ORDER BY id;`,
    explain: 'A savepoint marks a point inside the transaction; rolling back to it discards only the later work, while earlier work (id 3) is still committed.',
  },

  /* ───────── sq-interview ───────── */
  {
    id: 'sq-lad-interview-1', chapter: 'sq-interview', level: 'Easy',
    task: 'Classic interview question: find the Nth highest salary without hard-coding a name.',
    question: 'Return the third highest distinct salary as a single value named third_highest.',
    tables: ['employees'],
    hint: 'SELECT DISTINCT salary ORDER BY salary DESC with OFFSET 2 LIMIT 1.',
    sql: `SELECT DISTINCT salary AS third_highest
FROM employees
ORDER BY salary DESC
OFFSET 2 LIMIT 1;`,
    explain: 'DISTINCT removes salary ties first, so OFFSET 2 skips exactly two distinct values and returns the third.',
  },
  {
    id: 'sq-lad-interview-2', chapter: 'sq-interview', level: 'Medium',
    task: 'Data quality: customers are suspected to be duplicated by email. Find every email used by more than one customer.',
    question: 'Return email, the number of customers sharing it as cnt, and their names joined as a comma separated string, only for emails used more than once.',
    tables: ['customers'],
    hint: 'GROUP BY email HAVING COUNT(*) > 1 with STRING_AGG.',
    sql: `SELECT email, COUNT(*) AS cnt, STRING_AGG(name, ', ' ORDER BY name) AS customers
FROM customers
WHERE email IS NOT NULL
GROUP BY email
HAVING COUNT(*) > 1;`,
    explain: 'Grouping by the suspect column and keeping groups larger than one is the standard duplicate detector; STRING_AGG shows who is involved.',
  },
  {
    id: 'sq-lad-interview-3', chapter: 'sq-interview', level: 'Hard',
    task: "Product wants each customer's longest consecutive-day login streak in May 2024.",
    question: 'Return user_id and longest_streak (in days) for every user with logins, ordered by user_id.',
    tables: ['logins'],
    hint: 'Gaps and islands: login_date minus ROW_NUMBER() is constant within a streak.',
    sql: `WITH grp AS (
  SELECT user_id, login_date,
         login_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date))::int AS island
  FROM logins
),
streaks AS (
  SELECT user_id, island, COUNT(*) AS len
  FROM grp
  GROUP BY user_id, island
)
SELECT user_id, MAX(len) AS longest_streak
FROM streaks
GROUP BY user_id
ORDER BY user_id;`,
    explain: 'Within an unbroken run of dates, subtracting the row number yields the same value, so that value labels the island. Counting rows per island gives streak length and MAX picks the longest.',
  },
];

export default ladders;
