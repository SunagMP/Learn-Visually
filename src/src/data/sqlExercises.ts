/**
 * SQL practice exercises on the sample company DB (src/data/companyDb.ts).
 * The checker compares the learner's result set with the solution's: same column count, values as strings,
 * order-insensitive unless `ordered`. Column names don't matter, so every prompt states the columns to return.
 */
export interface SqlExercise {
  id: string;
  level: 'Easy' | 'Medium' | 'Hard';
  title: string;
  prompt: string;
  hint: string;
  solution: string;
  ordered?: boolean;
}

export const SQL_EXERCISES: SqlExercise[] = [
  /* ───────── Easy ───────── */
  {
    id: 'eng-salaries',
    level: 'Easy',
    title: 'Engineering salaries',
    prompt: 'List the name and salary of every employee in department 1 (Engineering), highest salary first; break ties by name A→Z.',
    hint: 'WHERE dept_id = 1, then ORDER BY salary DESC, name.',
    solution: `SELECT name, salary
FROM employees
WHERE dept_id = 1
ORDER BY salary DESC, name;`,
    ordered: true,
  },
  {
    id: 'null-emails',
    level: 'Easy',
    title: 'Missing emails',
    prompt: 'Return the name of every employee who has no email address.',
    hint: 'NULL is never equal to anything, not even NULL. Use IS NULL, not = NULL.',
    solution: `SELECT name
FROM employees
WHERE email IS NULL;`,
  },
  {
    id: 'count-per-dept',
    level: 'Easy',
    title: 'Head-count per department',
    prompt: 'Return dept_id and the number of employees in it, skipping employees who have no department.',
    hint: 'GROUP BY dept_id with COUNT(*). Filter out NULL dept_id in WHERE.',
    solution: `SELECT dept_id, COUNT(*) AS n
FROM employees
WHERE dept_id IS NOT NULL
GROUP BY dept_id;`,
  },
  {
    id: 'cheap-products',
    level: 'Easy',
    title: 'Affordable products',
    prompt: 'Return the name and price of products that cost less than 10000 and are in the Electronics or Furniture category.',
    hint: 'Combine price < 10000 AND category IN (...).',
    solution: `SELECT name, price
FROM products
WHERE price < 10000
  AND category IN ('Electronics', 'Furniture');`,
  },
  {
    id: 'emp-dept-names',
    level: 'Easy',
    title: 'Employees with department names',
    prompt: 'Return each employee name with the name of their department. Employees without a department should not appear.',
    hint: 'An INNER JOIN on dept_id drops rows that have no match.',
    solution: `SELECT e.name, d.name AS department
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id;`,
  },
  {
    id: 'never-ordered',
    level: 'Easy',
    title: 'Customers who never ordered',
    prompt: 'Return the name of every customer who has never placed an order.',
    hint: 'LEFT JOIN orders and keep rows where the order side IS NULL, or use NOT EXISTS.',
    solution: `SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);`,
  },
  {
    id: 'empty-depts',
    level: 'Easy',
    title: 'Departments with no employees',
    prompt: 'Return the name of every department that has no employees.',
    hint: 'Anti-join: departments LEFT JOIN employees … WHERE e.emp_id IS NULL. Avoid NOT IN on a column that may contain NULL.',
    solution: `SELECT d.name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;`,
  },
  {
    id: 'dup-emails',
    level: 'Easy',
    title: 'Duplicate emails',
    prompt: 'Return each customer email that is used by more than one customer, with how many customers use it.',
    hint: 'GROUP BY email HAVING COUNT(*) > 1. HAVING filters groups, WHERE filters rows.',
    solution: `SELECT email, COUNT(*) AS n
FROM customers
WHERE email IS NOT NULL
GROUP BY email
HAVING COUNT(*) > 1;`,
  },

  /* ───────── Medium ───────── */
  {
    id: 'second-highest',
    level: 'Medium',
    title: 'Second-highest salary',
    prompt: 'Return the second-highest distinct salary in the company (a single value).',
    hint: 'MAX of the salaries below MAX(salary), or SELECT DISTINCT salary … ORDER BY salary DESC OFFSET 1 LIMIT 1.',
    solution: `SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`,
  },
  {
    id: 'close-to-manager',
    level: 'Medium',
    title: 'Paid close to their manager',
    prompt:
      'The classic question is "employees who earn more than their manager". On this data nobody does (0 rows is a valid answer!). Instead return employee name, employee salary and manager name for employees who earn at least 75% of their manager\'s salary.',
    hint: 'Self-join: employees e JOIN employees m ON m.emp_id = e.manager_id, then compare e.salary with m.salary * 0.75.',
    solution: `SELECT e.name, e.salary, m.name AS manager
FROM employees e
JOIN employees m ON m.emp_id = e.manager_id
WHERE e.salary >= 0.75 * m.salary;`,
  },
  {
    id: 'monthly-revenue',
    level: 'Medium',
    title: 'Monthly revenue',
    prompt: "Return the month as text 'YYYY-MM' and the revenue (Σ quantity × unit_price) of non-cancelled orders for each month, oldest month first.",
    hint: "JOIN orders to order_items, filter status <> 'cancelled', GROUP BY to_char(order_date, 'YYYY-MM').",
    solution: `SELECT to_char(o.order_date, 'YYYY-MM') AS month,
       SUM(oi.quantity * oi.unit_price) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status <> 'cancelled'
GROUP BY 1
ORDER BY 1;`,
    ordered: true,
  },
  {
    id: 'running-total',
    level: 'Medium',
    title: 'Running total of revenue',
    prompt: 'For each order date (non-cancelled orders), return the date, that day\'s revenue and the running total of revenue up to that day, in date order.',
    hint: 'Aggregate per day first (CTE), then SUM(revenue) OVER (ORDER BY order_date).',
    solution: `WITH daily AS (
  SELECT o.order_date, SUM(oi.quantity * oi.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status <> 'cancelled'
  GROUP BY o.order_date
)
SELECT order_date, revenue,
       SUM(revenue) OVER (ORDER BY order_date) AS running_total
FROM daily
ORDER BY order_date;`,
    ordered: true,
  },
  {
    id: 'first-order',
    level: 'Medium',
    title: 'First order per customer',
    prompt: 'Return each customer name and the date of their first order. Customers with no orders should not appear.',
    hint: 'GROUP BY the customer and take MIN(order_date). (ROW_NUMBER() … = 1 also works if you need the whole order row.)',
    solution: `SELECT c.name, MIN(o.order_date) AS first_order
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.name;`,
  },
  {
    id: 'cancel-pct',
    level: 'Medium',
    title: 'Percentage of cancelled orders',
    prompt: 'Return a single value: the percentage of orders that were cancelled, rounded to 2 decimals.',
    hint: 'Use 100.0 * COUNT(*) FILTER (WHERE status = \'cancelled\') / COUNT(*). The 100.0 avoids integer division.',
    solution: `SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelled') / COUNT(*), 2) AS pct_cancelled
FROM orders;`,
  },
  {
    id: 'recent-hires',
    level: 'Medium',
    title: 'Hired in the last 3 years',
    prompt: "Taking today as 2025-06-30, return the name and hire_date of employees hired within the last 3 years (on or after 2022-06-30).",
    hint: "Compare with DATE '2025-06-30' - INTERVAL '3 years'. A fixed date keeps the answer stable (CURRENT_DATE would change).",
    solution: `SELECT name, hire_date
FROM employees
WHERE hire_date >= DATE '2025-06-30' - INTERVAL '3 years';`,
  },
  {
    id: 'above-company-avg',
    level: 'Medium',
    title: 'Departments paid above the company average',
    prompt: 'Return the department name and its average salary (rounded to 2 decimals) for departments whose average salary is above the company-wide average salary.',
    hint: 'GROUP BY department, then HAVING AVG(salary) > (SELECT AVG(salary) FROM employees).',
    solution: `SELECT d.name, ROUND(AVG(e.salary), 2) AS avg_salary
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
GROUP BY d.name
HAVING AVG(e.salary) > (SELECT AVG(salary) FROM employees);`,
  },
  {
    id: 'pivot-category',
    level: 'Medium',
    title: 'Pivot revenue by category',
    prompt: "Return one row per month ('YYYY-MM') with three columns of non-cancelled revenue: Electronics, Furniture, Stationery (0 when there is none), oldest month first.",
    hint: "Conditional aggregation: COALESCE(SUM(qty * price) FILTER (WHERE p.category = 'Electronics'), 0), or SUM(CASE WHEN … THEN … ELSE 0 END).",
    solution: `SELECT to_char(o.order_date, 'YYYY-MM') AS month,
       COALESCE(SUM(oi.quantity * oi.unit_price) FILTER (WHERE p.category = 'Electronics'), 0) AS electronics,
       COALESCE(SUM(oi.quantity * oi.unit_price) FILTER (WHERE p.category = 'Furniture'), 0) AS furniture,
       COALESCE(SUM(oi.quantity * oi.unit_price) FILTER (WHERE p.category = 'Stationery'), 0) AS stationery
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY 1
ORDER BY 1;`,
    ordered: true,
  },

  /* ───────── Hard ───────── */
  {
    id: 'nth-per-dept',
    level: 'Hard',
    title: '2nd-highest salary per department',
    prompt: 'For every department, return the department name, employee name and salary of the employee(s) with the 2nd-highest distinct salary in that department (ties all count).',
    hint: 'DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) in a CTE, then keep rank = 2. RANK would skip a value after a tie.',
    solution: `WITH r AS (
  SELECT e.*, DENSE_RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS rnk
  FROM employees e
  WHERE e.dept_id IS NOT NULL
)
SELECT d.name AS department, r.name, r.salary
FROM r
JOIN departments d ON d.dept_id = r.dept_id
WHERE r.rnk = 2;`,
  },
  {
    id: 'top-product-category',
    level: 'Hard',
    title: 'Top product per category',
    prompt: 'For each product category, return the category, the product name and its revenue (non-cancelled orders) for the product with the highest revenue in that category.',
    hint: 'Revenue per product in a CTE, then RANK() OVER (PARTITION BY category ORDER BY revenue DESC) = 1.',
    solution: `WITH rev AS (
  SELECT p.category, p.name, SUM(oi.quantity * oi.unit_price) AS revenue
  FROM order_items oi
  JOIN orders o ON o.order_id = oi.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status <> 'cancelled'
  GROUP BY p.category, p.name
), ranked AS (
  SELECT *, RANK() OVER (PARTITION BY category ORDER BY revenue DESC) AS rnk
  FROM rev
)
SELECT category, name, revenue
FROM ranked
WHERE rnk = 1;`,
  },
  {
    id: 'median-salary',
    level: 'Hard',
    title: 'Median salary',
    prompt: 'Return a single value: the median employee salary.',
    hint: 'PostgreSQL has an ordered-set aggregate: percentile_cont(0.5) WITHIN GROUP (ORDER BY salary).',
    solution: `SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY salary) AS median_salary
FROM employees;`,
  },
  {
    id: 'consecutive-months',
    level: 'Hard',
    title: 'Orders in consecutive months',
    prompt: 'Return the name of every customer who placed orders (any status) in two consecutive calendar months.',
    hint: "Get distinct (customer, date_trunc('month', order_date)) pairs, then self-join where b.month = a.month + INTERVAL '1 month' (or use LAG).",
    solution: `WITH m AS (
  SELECT DISTINCT customer_id, date_trunc('month', order_date) AS mon
  FROM orders
)
SELECT DISTINCT c.name
FROM m a
JOIN m b ON b.customer_id = a.customer_id AND b.mon = a.mon + INTERVAL '1 month'
JOIN customers c ON c.customer_id = a.customer_id;`,
  },
  {
    id: 'login-streak',
    level: 'Hard',
    title: 'Longest login streak (gaps & islands)',
    prompt: 'For every user in logins, return user_id and the length of their longest run of consecutive login days.',
    hint: 'login_date − ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) is constant within a streak. Group by it, count, then take MAX per user.',
    solution: `WITH g AS (
  SELECT user_id, login_date,
         login_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date))::int AS grp
  FROM logins
), streaks AS (
  SELECT user_id, grp, COUNT(*) AS len
  FROM g
  GROUP BY user_id, grp
)
SELECT user_id, MAX(len) AS longest_streak
FROM streaks
GROUP BY user_id;`,
  },
  {
    id: 'org-depth',
    level: 'Hard',
    title: 'Org-chart depth (recursive CTE)',
    prompt: 'Return every employee name and their level in the org chart: the CEO (no manager) is level 1, their direct reports level 2, and so on.',
    hint: 'WITH RECURSIVE: the anchor selects manager_id IS NULL with level 1, the recursive part joins employees e ON e.manager_id = t.emp_id with level + 1.',
    solution: `WITH RECURSIVE tree AS (
  SELECT emp_id, name, 1 AS level
  FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.emp_id, e.name, t.level + 1
  FROM employees e
  JOIN tree t ON e.manager_id = t.emp_id
)
SELECT name, level
FROM tree;`,
  },
  {
    id: 'mom-growth',
    level: 'Hard',
    title: 'Month-over-month change',
    prompt: "Return month ('YYYY-MM'), revenue (non-cancelled), the previous month's revenue, and the change (revenue − previous), oldest month first. The first month has NULL previous and change.",
    hint: 'Monthly revenue in a CTE, then LAG(revenue) OVER (ORDER BY month).',
    solution: `WITH m AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month,
         SUM(oi.quantity * oi.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status <> 'cancelled'
  GROUP BY 1
)
SELECT month, revenue,
       LAG(revenue) OVER (ORDER BY month) AS prev_revenue,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change
FROM m
ORDER BY month;`,
    ordered: true,
  },
];
