/**
 * The sample "company" database used by every SQL lesson and the SQL playground (PostgreSQL / PGlite).
 * Deliberately contains interview-relevant edge cases:
 *  - salary ties (RANK vs DENSE_RANK), NULL manager (the CEO), NULL emails, an employee with no department,
 *  - a department with no employees (LEFT / anti joins), a customer with no orders, a duplicate email,
 *  - login streaks with gaps (gaps-and-islands / consecutive days), orders across several months.
 */
export const COMPANY_SCHEMA_SQL = `
CREATE TABLE departments (
  dept_id   INT PRIMARY KEY,
  name      TEXT NOT NULL UNIQUE,
  location  TEXT
);

CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT,
  title      TEXT NOT NULL,
  dept_id    INT REFERENCES departments(dept_id),
  manager_id INT REFERENCES employees(emp_id),
  salary     NUMERIC(10,2) NOT NULL CHECK (salary > 0),
  hire_date  DATE NOT NULL
);

CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT,
  city        TEXT,
  signup_date DATE NOT NULL
);

CREATE TABLE products (
  product_id INT PRIMARY KEY,
  name       TEXT NOT NULL,
  category   TEXT NOT NULL,
  price      NUMERIC(10,2) NOT NULL
);

CREATE TABLE orders (
  order_id    INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(customer_id),
  order_date  DATE NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('placed','shipped','delivered','cancelled'))
);

CREATE TABLE order_items (
  order_id   INT REFERENCES orders(order_id),
  product_id INT REFERENCES products(product_id),
  quantity   INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE logins (
  user_id    INT NOT NULL REFERENCES customers(customer_id),
  login_date DATE NOT NULL,
  PRIMARY KEY (user_id, login_date)
);

INSERT INTO departments VALUES
  (1, 'Engineering', 'Bengaluru'),
  (2, 'Sales',       'Mumbai'),
  (3, 'Marketing',   'Mumbai'),
  (4, 'Finance',     'Pune'),
  (5, 'Research',    'Bengaluru');   -- no employees yet

INSERT INTO employees VALUES
  (1,  'Asha Rao',      'asha@corp.com',   'CEO',                NULL, NULL, 250000, '2015-01-10'),
  (2,  'Vikram Iyer',   'vikram@corp.com', 'VP Engineering',     1,    1,    180000, '2016-03-01'),
  (3,  'Meera Nair',    'meera@corp.com',  'VP Sales',           2,    1,    170000, '2016-06-15'),
  (4,  'Rohan Das',     'rohan@corp.com',  'Senior Engineer',    1,    2,    120000, '2018-02-20'),
  (5,  'Priya Shah',    'priya@corp.com',  'Senior Engineer',    1,    2,    120000, '2018-09-05'),
  (6,  'Karan Mehta',   NULL,              'Engineer',           1,    4,     90000, '2020-01-13'),
  (7,  'Sneha Kulkarni','sneha@corp.com',  'Engineer',           1,    4,     95000, '2021-07-01'),
  (8,  'Arjun Reddy',   'arjun@corp.com',  'Sales Manager',      2,    3,    110000, '2017-11-11'),
  (9,  'Divya Menon',   'divya@corp.com',  'Sales Executive',    2,    8,     65000, '2022-04-18'),
  (10, 'Farhan Ali',    'farhan@corp.com', 'Sales Executive',    2,    8,     65000, '2023-01-09'),
  (11, 'Neha Joshi',    'neha@corp.com',   'Marketing Lead',     3,    1,    105000, '2019-05-27'),
  (12, 'Imran Khan',    NULL,              'Marketing Analyst',  3,    11,    70000, '2023-08-14'),
  (13, 'Lakshmi Pillai','lakshmi@corp.com','Finance Manager',    4,    1,    115000, '2017-02-02'),
  (14, 'Tarun Gupta',   'tarun@corp.com',  'Accountant',         4,    13,    60000, '2024-03-11'),
  (15, 'Zoya Sheikh',   'zoya@corp.com',   'Contractor',         NULL, 2,     80000, '2025-01-06');

INSERT INTO customers VALUES
  (1, 'Anil Kumar',  'anil@mail.com',  'Mumbai',    '2024-01-05'),
  (2, 'Bela Singh',  'bela@mail.com',  'Delhi',     '2024-01-20'),
  (3, 'Chetan Rao',  'chetan@mail.com','Bengaluru', '2024-02-11'),
  (4, 'Deepa Nair',  NULL,             'Kochi',     '2024-03-02'),
  (5, 'Esha Patel',  'esha@mail.com',  'Ahmedabad', '2024-03-15'),
  (6, 'Faisal Ahmed','anil@mail.com',  'Hyderabad', '2024-04-01'),  -- duplicate email on purpose
  (7, 'Gita Bose',   'gita@mail.com',  'Kolkata',   '2024-05-09');  -- never ordered

INSERT INTO products VALUES
  (1, 'Laptop',     'Electronics', 65000),
  (2, 'Headphones', 'Electronics',  3000),
  (3, 'Desk Chair', 'Furniture',    9000),
  (4, 'Notebook',   'Stationery',    120),
  (5, 'Monitor',    'Electronics', 15000),
  (6, 'Bookshelf',  'Furniture',    7000);

INSERT INTO orders VALUES
  (101, 1, '2024-01-10', 'delivered'),
  (102, 2, '2024-01-25', 'delivered'),
  (103, 1, '2024-02-14', 'delivered'),
  (104, 3, '2024-02-20', 'cancelled'),
  (105, 3, '2024-03-05', 'delivered'),
  (106, 4, '2024-03-18', 'shipped'),
  (107, 5, '2024-03-30', 'delivered'),
  (108, 1, '2024-04-02', 'delivered'),
  (109, 2, '2024-04-15', 'placed'),
  (110, 6, '2024-04-21', 'delivered'),
  (111, 5, '2024-05-03', 'delivered'),
  (112, 3, '2024-05-19', 'delivered');

INSERT INTO order_items VALUES
  (101, 1, 1, 65000), (101, 2, 1, 3000),
  (102, 4, 10, 120),
  (103, 5, 2, 15000),
  (104, 3, 1, 9000),
  (105, 2, 2, 3000), (105, 4, 5, 120),
  (106, 6, 1, 7000),
  (107, 1, 1, 62000),
  (108, 3, 2, 9000), (108, 4, 3, 120),
  (109, 5, 1, 15000),
  (110, 2, 1, 3000),
  (111, 6, 2, 7000), (111, 4, 4, 120),
  (112, 1, 1, 65000), (112, 5, 1, 15000);

INSERT INTO logins VALUES
  (1, '2024-05-01'), (1, '2024-05-02'), (1, '2024-05-03'), (1, '2024-05-05'), (1, '2024-05-06'),
  (2, '2024-05-01'), (2, '2024-05-04'),
  (3, '2024-05-02'), (3, '2024-05-03'), (3, '2024-05-04'), (3, '2024-05-05'),
  (5, '2024-05-01'), (5, '2024-05-08');
`;

/** Short human description of the tables, for lesson authors and the playground sidebar. */
export const COMPANY_TABLES: { name: string; cols: string; note: string }[] = [
  { name: 'departments', cols: 'dept_id, name, location', note: '5 rows · Research has no employees' },
  { name: 'employees', cols: 'emp_id, name, email, title, dept_id, manager_id, salary, hire_date', note: '15 rows · CEO has NULL manager · two salary ties · a contractor with NULL dept' },
  { name: 'customers', cols: 'customer_id, name, email, city, signup_date', note: '7 rows · one NULL email · one duplicate email · Gita never ordered' },
  { name: 'products', cols: 'product_id, name, category, price', note: '6 rows · 3 categories' },
  { name: 'orders', cols: 'order_id, customer_id, order_date, status', note: '12 rows · Jan–May 2024 · one cancelled' },
  { name: 'order_items', cols: 'order_id, product_id, quantity, unit_price', note: '17 rows · order total = Σ quantity × unit_price' },
  { name: 'logins', cols: 'user_id, login_date', note: '13 rows · streaks with gaps (gaps & islands)' },
];
