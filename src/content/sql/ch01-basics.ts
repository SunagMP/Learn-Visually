import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: What is a database? (topology) ───────────────────────── */
const whatIsDb: Lesson = {
  id: 'sq-what-is-a-database',
  title: 'What Is a Database?',
  minutes: 9,
  level: 'Beginner',
  summary: 'A database keeps data in neat, linked tables, and you ask it questions in a language called SQL.',
  bigIdea: 'A database is like a super-organised library: every book sits on a labelled shelf, and you ask the librarian (the database server) to fetch exactly what you need.',
  learn: [
    'Why apps keep data in a database instead of loose files',
    'What tables, rows and columns are',
    'How primary keys and foreign keys link tables together',
    'How your app sends SQL to a database server and gets rows back',
    'The tables in the company database used in every lesson',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'laptop', x: 100, y: 150, label: 'Your app', sub: 'client', info: 'Any program that needs data: a website backend, a report tool, or you typing in a SQL console.' },
      { id: 'srv', kind: 'db', x: 290, y: 150, label: 'PostgreSQL', sub: 'server :5432', info: 'The database server. It owns the files on disk, checks permissions, runs your SQL and sends back rows.' },
      { id: 'emp', kind: 'table', x: 480, y: 150, label: 'employees', sub: '15 rows', info: 'emp_id, name, email, title, dept_id, manager_id, salary, hire_date' },
      { id: 'dept', kind: 'table', x: 620, y: 60, label: 'departments', sub: '5 rows', info: 'dept_id, name, location. Research has no employees yet.' },
      { id: 'prod', kind: 'table', x: 740, y: 150, label: 'products', sub: '6 rows', info: 'product_id, name, category, price' },
      { id: 'cust', kind: 'table', x: 480, y: 300, label: 'customers', sub: '7 rows', info: 'customer_id, name, email, city, signup_date. Gita has never ordered.' },
      { id: 'ord', kind: 'table', x: 620, y: 280, label: 'orders', sub: '12 rows', info: 'order_id, customer_id, order_date, status' },
      { id: 'item', kind: 'table', x: 740, y: 280, label: 'order_items', sub: '17 rows', info: 'order_id, product_id, quantity, unit_price' },
      { id: 'log', kind: 'table', x: 600, y: 400, label: 'logins', sub: '13 rows', info: 'user_id, login_date' },
    ],
    links: [
      { from: 'app', to: 'srv', label: 'SQL' },
      { from: 'srv', to: 'emp' },
      { from: 'srv', to: 'dept' },
      { from: 'srv', to: 'cust' },
      { from: 'emp', to: 'dept', label: 'dept_id', dashed: true },
      { from: 'cust', to: 'ord', label: 'customer_id', dashed: true },
      { from: 'ord', to: 'item', label: 'order_id', dashed: true },
      { from: 'item', to: 'prod', label: 'product_id', dashed: true },
      { from: 'cust', to: 'log', label: 'user_id', dashed: true },
    ],
  },
  steps: [
    {
      label: 'The mess',
      tag: 'problem',
      title: 'Why not just use a spreadsheet?',
      body:
        'Imagine a shop that keeps every order in one big spreadsheet. Two staff edit it at once and one change vanishes. Someone types “Mumbai” as “Mumbia”. The file grows to a million rows and opening it takes ages. Apps need a safer home for data. That home is a **database**: a program built to store data and answer questions about it.',
      analogy: 'A spreadsheet is like a pile of notes on your desk. A database is like a library, with shelves, labels and a librarian who keeps everything in order.',
      deeper:
        'Flat files and spreadsheets break down on four fronts:\n\n- **Concurrency**: two writers overwrite each other.\n- **Integrity**: nothing stops bad values or broken links.\n- **Scale**: you must read the whole file to find one row.\n- **Recovery**: a crash mid-save can corrupt everything.\n\nA **DBMS** (database management system) solves these with transactions, constraints, indexes and a write-ahead log. You talk to it in **SQL** (Structured Query Language), a declarative language: you describe *what* you want and the database decides *how* to get it.',
      scene: {
        active: ['app'],
        dim: ['emp', 'dept', 'prod', 'cust', 'ord', 'item', 'log'],
        notes: [{ at: 'app', text: 'orders_FINAL_v7.xlsx 😬', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Tables',
      tag: 'concept',
      title: 'Data lives in tables',
      body:
        'A database keeps data in **tables**. A table looks like a grid. Each **column** is one kind of fact, like `name` or `salary`. Each **row** is one thing, like one employee. Every row in a table has the same columns. So the `employees` table has one row per person and eight columns describing them.',
      analogy: 'A table is like one shelf in the library that holds only one kind of book. Each row is a book; each column is a label on its spine, like title or author.',
      deeper:
        'Formally a table is a **relation**: a set of rows (tuples) that all share the same columns (attributes), and each column has a fixed **data type**.\n\nTwo things often surprise beginners:\n\n- Rows have **no built-in order**. Without `ORDER BY`, the database may return them in any order.\n- Columns are fixed by the table’s **schema** (its definition). Adding a column means changing the table, not just typing in a new cell.\n\n```sql\nSELECT emp_id, name, title, salary\nFROM employees;\n```',
      callout: { kind: 'key', text: 'Column = one kind of fact. Row = one thing. Table = many rows that share the same columns.' },
      scene: {
        active: ['emp'],
        dim: ['dept', 'prod', 'cust', 'ord', 'item', 'log'],
        hot: ['srv-emp'],
        tables: [
          {
            title: 'employees (first 4 of 15)',
            cols: ['emp_id', 'name', 'title', 'salary'],
            rows: [
              ['1', 'Asha Rao', 'CEO', '250000'],
              ['2', 'Vikram Iyer', 'VP Engineering', '180000'],
              ['3', 'Meera Nair', 'VP Sales', '170000'],
              ['4', 'Rohan Das', 'Senior Engineer', '120000'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'RDBMS',
      tag: 'concept',
      title: 'Many tables, linked together',
      body:
        'A real app has many tables, not one. Our company keeps employees, departments, customers, orders and more. The tables are **linked** by shared numbers, so we never copy the same fact twice. A database that works like this is called **relational**, and the program that runs it is an **RDBMS**.',
      analogy: 'It’s like a library where a book card says “author #12” instead of copying the author’s whole life story. To learn about the author, you look up card #12 on the authors shelf.',
      deeper:
        'An **RDBMS** (relational database management system) stores data as linked tables and enforces the links. Splitting data into focused tables is called **normalisation**: each fact is stored once, so an update happens in one place.\n\nThe dashed lines here are the links in our company DB:\n\n- `employees.dept_id` → `departments`\n- `orders.customer_id` → `customers`\n- `order_items` → `orders` and `products`\n- `logins.user_id` → `customers`\n\nLater chapters use **JOIN** to follow these links in a query.',
      scene: {
        active: ['emp', 'dept', 'prod', 'cust', 'ord', 'item', 'log'],
        hot: ['emp-dept', 'cust-ord', 'ord-item', 'item-prod', 'cust-log'],
      },
    },
    {
      label: 'Primary key',
      tag: 'concept',
      title: 'Every row needs an ID',
      body:
        'Two employees could share a name. So how do we point at exactly one row? We give every row a unique number called a **primary key**. In `employees` it is `emp_id`. No two rows can have the same key, and the key can never be empty. It is the row’s ID card.',
      analogy: 'Two library books can both be called “Cooking”, but each has its own barcode. The barcode is the primary key.',
      deeper:
        'A **primary key** (PK) is a column, or set of columns, that is **unique** and **NOT NULL**. The database rejects any insert that would duplicate it.\n\n```sql\nCREATE TABLE departments (\n  dept_id  INT PRIMARY KEY,\n  name     TEXT NOT NULL UNIQUE,\n  location TEXT\n);\n```\n\nA PK can be **composite**: `order_items` uses `PRIMARY KEY (order_id, product_id)`, so the same product can appear once per order. PKs are usually **surrogate** keys (meaningless numbers) rather than **natural** keys like an email, because emails change. Look: our `customers` table even has two people sharing `anil@mail.com`.',
      callout: { kind: 'tip', text: 'A primary key is unique and never empty. Pick a value that never changes, which is why IDs are usually plain numbers.' },
      scene: {
        active: ['emp'],
        dim: ['prod', 'cust', 'ord', 'item', 'log'],
        notes: [{ at: 'emp', text: 'PK: emp_id', tone: 'ok', pos: 'top' }],
        tables: [
          {
            title: 'employees',
            cols: ['emp_id (PK)', 'name'],
            rows: [
              ['4', 'Rohan Das'],
              ['5', 'Priya Shah'],
              ['6', 'Karan Mehta'],
            ],
            hi: [0, 1, 2],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Foreign key',
      tag: 'concept',
      title: 'Links between tables',
      body:
        'Each employee row stores a `dept_id`, like 1 or 2. That number points at a row in `departments`. A column that points at another table’s primary key is a **foreign key**. The database checks it: you cannot give someone department 99 if department 99 does not exist.',
      analogy: 'It’s like a book card saying “see shelf 1”. The librarian won’t let you write “see shelf 99” if there is no shelf 99.',
      deeper:
        'A **foreign key** (FK) is a column whose values must match a primary key (or unique key) in another table, or be NULL.\n\n```sql\ndept_id INT REFERENCES departments(dept_id)\n```\n\nThis gives **referential integrity**: no orphans. Inserting `dept_id = 99` fails, and deleting a department that still has employees fails too (unless you choose `ON DELETE CASCADE` or `SET NULL`).\n\nFKs can be NULL: our CEO Asha and contractor Zoya have no department. `manager_id` is a **self-referencing** FK: it points back into `employees` itself.',
      scene: {
        active: ['emp', 'dept'],
        dim: ['prod', 'cust', 'ord', 'item', 'log'],
        hot: ['emp-dept'],
        tables: [
          {
            title: 'employees.dept_id → departments',
            cols: ['employee', 'dept_id', 'department'],
            rows: [
              ['Vikram Iyer', '1', 'Engineering'],
              ['Meera Nair', '2', 'Sales'],
              ['Neha Joshi', '3', 'Marketing'],
              ['Zoya Sheikh', 'NULL', '(none)'],
            ],
            hi: [3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Client/server',
      tag: 'concept',
      title: 'Your app asks, the server answers',
      body:
        'Your app does not open the data files itself. It sends a question, written in **SQL**, over the network to a **database server**. The server finds the answer and sends back rows. Many apps can ask the same server at once, and the server keeps everyone’s changes safe.',
      analogy: 'You don’t walk into the library storeroom. You hand a request slip to the librarian, and they bring you the books.',
      deeper:
        'Most databases are **client–server**. Your app uses a driver (JDBC, `psycopg`, `pg` for Node) to open a connection to the server, usually TCP port **5432** for PostgreSQL, 3306 for MySQL and 1433 for SQL Server.\n\n```sql\nSELECT name, salary FROM employees;\n```\n\nThe server parses the text, plans how to run it, executes it and streams rows back. Because one server owns the data, it can enforce permissions, run many sessions at once and roll back half-finished work. **SQLite** is the exception: it is a library inside your app that reads a local file, with no server at all.',
      scene: {
        active: ['app', 'srv'],
        hot: ['app-srv'],
        packets: [
          { path: ['app', 'srv'], label: 'SELECT …', tone: 'req' },
          { path: ['srv', 'app'], label: '15 rows', tone: 'res', delay: 1.8 },
        ],
      },
    },
    {
      label: 'Inside',
      tag: 'example',
      title: 'What the server does with your query',
      body:
        'Say your app asks for every employee’s name. The server reads the request, works out that it needs the `employees` table, fetches the rows and sends back just the names. You only said **what** you wanted. The server figured out **how** to get it.',
      analogy: 'You ask the librarian for “every book by Asha”. You don’t tell them which aisle to walk down; they know the shortcuts.',
      deeper:
        'Inside the server, every statement goes through the same pipeline:\n\n1. **Parse**: check the SQL grammar.\n2. **Analyse**: resolve table and column names, check types and permissions.\n3. **Plan**: the optimiser picks a strategy, for example scan the whole table or use an index.\n4. **Execute**: read pages from memory or disk and produce rows.\n\nThat is why SQL is called **declarative**. You can see the chosen plan with `EXPLAIN`:\n\n```sql\nEXPLAIN SELECT name FROM employees;\n```',
      callout: { kind: 'key', text: 'SQL is declarative: you describe the result you want, and the database chooses how to find it.' },
      scene: {
        active: ['srv', 'emp'],
        hot: ['app-srv', 'srv-emp'],
        packets: [
          { path: ['app', 'srv', 'emp'], label: 'SELECT name', tone: 'req' },
          { path: ['emp', 'srv', 'app'], label: 'names', tone: 'res', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Engines',
      tag: 'tradeoff',
      title: 'PostgreSQL, MySQL, SQL Server, SQLite',
      body:
        'There are many database programs. **PostgreSQL** and **MySQL** are free and very popular. **SQL Server** comes from Microsoft. **SQLite** is a tiny one that lives inside phone apps. They all speak SQL, with small accent differences. This course uses PostgreSQL, and what you learn works almost everywhere.',
      analogy: 'It’s like different libraries in different towns. The shelves look a bit different, but “please find me this book” works in all of them.',
      deeper:
        'All four follow the ANSI SQL standard for the core: `SELECT`, `WHERE`, `JOIN`, `GROUP BY`. Dialect differences show up in interviews:\n\n- Top N rows: `LIMIT 5` (Postgres, MySQL, SQLite) vs `SELECT TOP 5` (SQL Server) vs standard `FETCH FIRST 5 ROWS ONLY`.\n- Auto IDs: `GENERATED ALWAYS AS IDENTITY` (Postgres, standard), `AUTO_INCREMENT` (MySQL), `IDENTITY(1,1)` (SQL Server).\n- Null fallback: `COALESCE` works everywhere; `ISNULL` is SQL Server and `IFNULL` is MySQL.\n- Strings: `||` joins text in Postgres and SQLite; SQL Server uses `+`.\n\nWhen unsure, write standard SQL.',
      scene: {
        active: ['srv'],
        dim: ['emp', 'dept', 'prod', 'cust', 'ord', 'item', 'log'],
        tables: [
          {
            title: 'Popular SQL databases',
            cols: ['Engine', 'Known for'],
            rows: [
              ['PostgreSQL', 'free, strict, feature-rich'],
              ['MySQL', 'free, web apps'],
              ['SQL Server', 'Microsoft, enterprise'],
              ['SQLite', 'one file, no server'],
            ],
            hi: [0],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Company DB',
      tag: 'example',
      title: 'Meet the company database',
      body:
        'Every lesson uses one small company database. It has **7 tables**. Some describe the business: employees and departments. Others describe sales: customers, products, orders and the items in each order. The last one, `logins`, records which day each customer visited. It has a few odd rows on purpose, so you can learn the tricky cases.',
      analogy: 'Think of it as the one library you will visit every day in this course. Soon you’ll know where every shelf is.',
      deeper:
        'Tricky rows planted for interview practice:\n\n- Asha (CEO) has a NULL `manager_id` and NULL `dept_id`; Zoya has no department.\n- Karan and Imran have NULL emails.\n- Salary ties: Rohan and Priya earn 120000; Divya and Farhan earn 65000.\n- Research has no employees; Gita never ordered.\n- Customers Anil and Faisal share one email.\n- `logins` has streaks with gaps.\n\n```sql\nSELECT * FROM departments;\n```\n\nTry any query in the playground in the next lesson.',
      scene: {
        active: ['emp', 'dept', 'prod', 'cust', 'ord', 'item', 'log'],
        notes: [
          { at: 'dept', text: 'Research: 0 staff', tone: 'data', pos: 'left' },
          { at: 'cust', text: 'Gita: 0 orders', tone: 'data', pos: 'left' },
        ],
        tables: [
          {
            title: 'company DB',
            cols: ['table', 'rows'],
            rows: [
              ['departments', '5'],
              ['employees', '15'],
              ['customers', '7'],
              ['products', '6'],
              ['orders', '12'],
              ['order_items', '17'],
              ['logins', '13'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **database** stores data safely and answers questions about it.\n- Data lives in **tables** made of rows and columns.\n- A **primary key** names one row; a **foreign key** points at another table.\n- Your app sends **SQL** to a server and gets rows back.\n- PostgreSQL, MySQL, SQL Server and SQLite all speak SQL.',
      deeper:
        '- Relational model: typed columns, unordered rows, one fact in one place.\n- PK = unique + NOT NULL; FK = referential integrity (values must exist in the parent, or be NULL).\n- Client–server: driver → connection → parse, plan, execute → rows.\n- SQL is declarative; `EXPLAIN` shows the plan.\n- Know the dialect basics: `LIMIT` vs `TOP`, `IDENTITY` vs `AUTO_INCREMENT`, `COALESCE` vs `ISNULL`.',
      scene: {
        active: ['app', 'srv', 'emp', 'dept', 'prod', 'cust', 'ord', 'item', 'log'],
        hot: ['app-srv', 'srv-emp', 'srv-dept', 'srv-cust'],
      },
    },
  ],
  devNotes: [
    'Every table should have a primary key; most teams use a surrogate integer or UUID and add `UNIQUE` constraints on natural keys like email.',
    'Declare foreign keys in the database, not just in application code, so bad data cannot sneak in from scripts, migrations or other services.',
    'Rows have no inherent order: any code that relies on the order of a query without `ORDER BY` is a latent bug.',
    'Know your engine’s default port and driver; connection settings (host, port 5432, database, user, SSL) are the first thing to check when an app can’t reach the DB.',
  ],
  interview: [
    {
      q: 'What is the difference between a primary key and a unique key?',
      a: 'Both guarantee no duplicate values. A **primary key** also forbids NULL and there can be only **one** per table; it is the row’s main identifier and what foreign keys normally reference. A table can have **many unique constraints**, and in PostgreSQL a unique column may contain several NULLs because NULL is not equal to NULL. Example: `emp_id INT PRIMARY KEY` plus `email TEXT UNIQUE`. In most engines both are enforced with a unique index under the hood.',
    },
    {
      q: 'What is a foreign key and what happens when you delete a parent row?',
      a: 'A foreign key column must contain a value that exists in the referenced table’s key (or NULL). It enforces **referential integrity**. On delete of a parent row, the default (`NO ACTION`/`RESTRICT`) is to **reject** the delete while children exist. You can choose `ON DELETE CASCADE` (delete the children too), `SET NULL` or `SET DEFAULT`. Cascades are convenient but dangerous on large trees, so many teams prefer explicit deletes or soft deletes.',
    },
    {
      q: 'Why is SQL called a declarative language?',
      a: 'You describe **what** result you want (which rows, which columns, in what order) and not **how** to compute it. The database’s **query optimiser** chooses the plan: table scan vs index, join algorithm, join order. The same query may run with different plans as data grows. That is why you read `EXPLAIN` output to tune performance, rather than rewriting loops as you would in imperative code.',
    },
    {
      q: 'When would you choose SQLite over PostgreSQL?',
      a: 'SQLite is an **embedded** library: the whole database is one file read directly by your process, with no server, no network and no user accounts. It is ideal for mobile apps, desktop apps, tests and small single-writer sites. PostgreSQL is a **server** built for many concurrent writers, rich types, roles and replication. Choose SQLite when one process owns the data; choose Postgres when many clients or services share it.',
    },
  ],
  pitfalls: [
    'Using a natural value such as email or phone as the primary key: real-world values change and are sometimes duplicated (two customers here share one email).',
    'Assuming rows come back in insert order. Without `ORDER BY` the order is undefined and can change after updates or with a different plan.',
    'Skipping foreign keys “for speed” and then finding orphan rows that point at deleted parents.',
    'Thinking SQL is identical everywhere: `LIMIT`, string concatenation and auto-increment syntax differ between engines.',
  ],
};

/* ───────────────────────── Lesson 2: SELECT basics (playground) ───────────────────────── */
const selectBasics: Lesson = {
  id: 'sq-select-basics',
  title: 'SELECT: Asking for Data',
  minutes: 11,
  level: 'Beginner',
  summary: 'SELECT picks which columns you want from a table, and can rename them or compute new ones on the fly.',
  bigIdea: 'A SELECT is like ordering from a menu: FROM picks the restaurant (the table), and the list after SELECT is the dishes (columns) you want brought to the table.',
  learn: [
    'How to read every column, or only the ones you need',
    'How to rename columns with AS',
    'How to do maths and join text inside a query',
    'Why `SELECT *` is risky in real apps',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Everything',
      tag: 'problem',
      title: 'Show me the whole table',
      body:
        'We want to see who works at the company. The shortest question is `SELECT * FROM employees`. **SELECT** means “show me”. The star `*` means “every column”. **FROM** says which table. Press Run and you get all 15 employees with all 8 columns. It works, but it is a lot to read.',
      analogy: 'It’s like saying “bring me one of everything on the menu”. You get your food, but the table is suddenly very crowded.',
      deeper:
        'Every query needs at least a `SELECT` list; most also have `FROM`. The semicolon ends a statement; it is optional for a single statement in most tools.\n\n```sql\nSELECT * FROM employees;\n```\n\nKeywords are case-insensitive (`select` works too), but writing them in CAPITALS is a common convention that makes queries easier to scan. Identifiers such as table names are folded to lower case in PostgreSQL unless you wrap them in double quotes.',
      scene: { sql: 'SELECT * FROM employees;' },
    },
    {
      label: 'Columns',
      tag: 'concept',
      title: 'Pick only the columns you need',
      body:
        'Usually we only care about a few facts. List the columns you want after SELECT, separated by commas. Now we see just each person’s name, job title and salary. The table is still 15 rows long, but much easier to read. The columns appear in the order you list them.',
      analogy: 'Now you order three dishes instead of the whole menu. Only those three arrive.',
      deeper:
        'The **select list** is a comma-separated list of expressions. The output column order follows the list, not the table definition.\n\n```sql\nSELECT name, title, salary\nFROM employees;\n```\n\nThis is called **projection** in relational algebra: choosing columns. Choosing *rows* is **selection**, and that is the job of `WHERE` (next chapter). A trailing comma before `FROM` is a syntax error, and a misspelled column gives `column "x" does not exist`.',
      callout: { kind: 'tip', text: 'Ask only for the columns you need. Less data travels over the network and the result is easier to read.' },
      scene: { sql: 'SELECT name, title, salary\nFROM employees;' },
    },
    {
      label: 'Aliases',
      tag: 'technique',
      title: 'Rename columns with AS',
      body:
        'Column names in the database can be short or cryptic. You can give a column a friendlier name in the result with **AS**. Here `name` is shown as `employee`. If you want spaces or capital letters in the new name, wrap it in double quotes, like `"Yearly Pay"`. The table itself does not change.',
      analogy: 'It’s like a waiter calling dish #7 “Grandma’s Pasta” on your bill. Same dish, nicer name.',
      deeper:
        'An **alias** renames an output column (or a table, later). `AS` is optional but clearer.\n\n```sql\nSELECT name AS employee,\n       salary AS "Yearly Pay"\nFROM employees;\n```\n\nRules in PostgreSQL:\n\n- Unquoted aliases are folded to lower case.\n- Double quotes keep case and allow spaces. Single quotes are for **string values**, never names.\n- Column aliases can be used in `ORDER BY`, but **not** in `WHERE`, because `WHERE` runs before `SELECT` in the logical order.',
      scene: { sql: 'SELECT name AS employee,\n       salary AS "Yearly Pay"\nFROM employees;' },
    },
    {
      label: 'Maths',
      tag: 'technique',
      title: 'Do maths on columns',
      body:
        'A SELECT can calculate. `salary / 12` gives the monthly pay. `salary * 1.10` shows the pay after a 10% raise. These new columns are made up on the spot for the answer only. Nothing is saved back to the table. `ROUND(…, 2)` keeps just two decimal places so the numbers stay tidy.',
      analogy: 'It’s like asking the waiter, “what would this cost with a tip?” They work it out for you, but the menu price doesn’t change.',
      deeper:
        'Any expression can go in the select list: arithmetic (`+ - * / %`), function calls, constants.\n\n```sql\nSELECT name, salary,\n       ROUND(salary / 12, 2) AS monthly,\n       salary * 1.10 AS after_raise\nFROM employees;\n```\n\nAsha’s row: monthly `20833.33`, after_raise `275000.0000`. `salary` is `NUMERIC(10,2)`, so the maths is exact decimal maths, not floating point. Computed columns get a name like `?column?` unless you alias them, so always add `AS`.',
      scene: { sql: 'SELECT name, salary,\n       ROUND(salary / 12, 2) AS monthly,\n       salary * 1.10 AS after_raise\nFROM employees;' },
    },
    {
      label: 'Int division',
      tag: 'example',
      title: 'Careful: 7 / 2 is 3',
      body:
        'Here is a surprise. In SQL, `7 / 2` gives **3**, not 3.5. When both numbers are whole numbers, the answer is cut down to a whole number too. Write `7 / 2.0` to get 3.5. The `%` sign gives the **remainder**: `7 % 2` is 1. This trips up lots of people when they calculate averages or percentages.',
      analogy: 'Imagine sharing 7 cookies between 2 friends without breaking any. Each gets 3, and 1 cookie is left over. That leftover is `7 % 2`.',
      deeper:
        'Integer ÷ integer is **integer division** in PostgreSQL, SQL Server and SQLite; the fraction is truncated toward zero. MySQL is the odd one out: its `/` returns a decimal and it has a separate `DIV` operator.\n\n```sql\nSELECT 7 / 2   AS int_div,    -- 3\n       7 / 2.0 AS dec_div,    -- 3.5000000000000000\n       7 % 2   AS remainder;  -- 1\n```\n\nClassic interview bug: `COUNT(cancelled) / COUNT(*)` returns 0. Fix it by making one side decimal: `100.0 * a / b` or `a::NUMERIC / b`.',
      callout: { kind: 'warn', text: 'Whole number ÷ whole number = whole number in PostgreSQL. Add `.0` or cast to NUMERIC when you need decimals.' },
      scene: { sql: 'SELECT 7 / 2   AS int_div,\n       7 / 2.0 AS dec_div,\n       7 % 2   AS remainder;' },
    },
    {
      label: 'Text',
      tag: 'technique',
      title: 'Glue text together',
      body:
        'You can join pieces of text with two pipe signs, `||`. Here we build a badge like “Asha Rao (CEO)” from the name and the title. Text you type yourself goes inside **single quotes**, like `\' (\'`. This is handy for labels, full names and messages.',
      analogy: 'It’s like making a name tag with stickers: one sticker for the name, a bracket, the job, another bracket.',
      deeper:
        '`||` is the standard SQL concatenation operator (PostgreSQL, SQLite, Oracle). `CONCAT(a, b, …)` is a function that works in PostgreSQL, MySQL and SQL Server. SQL Server also uses `+` for strings.\n\n```sql\nSELECT name || \' (\' || title || \')\' AS badge\nFROM employees;\n```\n\nOne big difference: `||` returns **NULL** if any piece is NULL, while `CONCAT` skips NULLs and treats them as empty text. You will see this with the NULL emails in the next lesson. To put a single quote inside a string, double it: `\'O\'\'Brien\'`.',
      scene: { sql: 'SELECT name || \' (\' || title || \')\' AS badge\nFROM employees;' },
    },
    {
      label: 'Literals',
      tag: 'concept',
      title: 'Fixed values in every row',
      body:
        'A SELECT can also include fixed values, called **literals**: a number like `2024` or text like `\'active\'`. They show up the same in every row. Here every department gets the label “active” and the year 2024. You can even run `SELECT 2 + 3;` with no table at all, like a calculator.',
      analogy: 'It’s like stamping “PAID” on every receipt in a pile. The stamp is the same on each one.',
      deeper:
        'Literal types: integers (`2024`), decimals (`2.5`), strings (`\'active\'`), booleans (`TRUE`), typed literals (`DATE \'2024-05-01\'`), and `NULL`.\n\n```sql\nSELECT name,\n       \'active\' AS status,\n       2024 AS fiscal_year\nFROM departments;\n```\n\nPostgreSQL allows `SELECT` without `FROM` (`SELECT 2 + 3;`). Oracle needs `FROM dual`. Constant columns are useful in `UNION` queries to tag where each row came from, and in `EXISTS (SELECT 1 …)` subqueries where only the existence of a row matters.',
      scene: { sql: 'SELECT name,\n       \'active\' AS status,\n       2024 AS fiscal_year\nFROM departments;' },
    },
    {
      label: 'Another table',
      tag: 'example',
      title: 'Same tricks, different table',
      body:
        'Everything works on any table. Let’s look at `products` and add 18% tax. The `gst` column is the tax amount and `final_price` is the price plus tax. A laptop at 65000 becomes 76700. You just built a mini price list with one short query.',
      analogy: 'Same menu-ordering skills, different restaurant. Once you know how to order, you can order anywhere.',
      deeper:
        '```sql\nSELECT name, price,\n       price * 0.18 AS gst,\n       price * 1.18 AS final_price\nFROM products;\n```\n\nResult for the laptop: `gst = 11700.0000`, `final_price = 76700.0000`. Multiplying two NUMERICs adds their scales, which is why you see four decimals; wrap in `ROUND(x, 2)` for display.\n\nNotice the **logical order** you will learn later: `FROM` first (which table), then the `SELECT` list is evaluated once per row.',
      scene: { sql: 'SELECT name, price,\n       price * 0.18 AS gst,\n       price * 1.18 AS final_price\nFROM products;' },
    },
    {
      label: 'Why not *',
      tag: 'tradeoff',
      title: 'Why `SELECT *` is risky in real apps',
      body:
        '`SELECT *` is great for a quick look. In a real app it causes trouble. It sends columns nobody uses, which wastes time. If someone adds a column later, your app suddenly gets data it did not expect. It can even leak private data, like emails. So in app code, always **name your columns**.',
      analogy: 'Ordering “everything” every day means paying for dishes you never eat, and one day the kitchen adds a dish you’re allergic to.',
      deeper:
        'Why production code avoids `SELECT *`:\n\n- **Performance**: extra bytes over the network, and it blocks **index-only scans** (the DB must visit the table to fetch unused columns).\n- **Fragility**: adding, removing or reordering columns breaks code that reads by position, and `INSERT INTO t SELECT * FROM s` breaks when shapes drift.\n- **Security**: new sensitive columns (salary, password hash) leak automatically.\n- **Ambiguity**: with joins, duplicate column names (two `name` columns) collide.\n\n```sql\nSELECT emp_id, name, title\nFROM employees;\n```\n\n`*` is fine in ad-hoc exploration and inside `COUNT(*)` or `EXISTS`.',
      callout: { kind: 'warn', text: 'In app code, list the columns you need. Save `SELECT *` for quick exploring.' },
      scene: { sql: 'SELECT emp_id, name, title\nFROM employees;' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- `SELECT columns FROM table` reads data.\n- `*` means every column: fine for a peek, not for app code.\n- `AS` renames a column in the result.\n- You can do maths and glue text with `||`.\n- Whole number ÷ whole number gives a whole number.\n- Try it: change the query and press Run.',
      deeper:
        '- Projection = choosing columns; every select item can be any expression.\n- Alias with `AS`; double quotes for case/spaces, single quotes for strings.\n- `/` on integers truncates; use `2.0` or `::NUMERIC`.\n- `||` propagates NULL; `CONCAT` ignores NULL.\n- Production code names its columns.\n\n```sql\nSELECT name, ROUND(salary / 12, 2) AS monthly\nFROM employees;\n```',
      scene: { sql: 'SELECT name, ROUND(salary / 12, 2) AS monthly\nFROM employees;' },
    },
  ],
  devNotes: [
    'Always alias computed columns (`AS monthly`): ORMs and drivers map results by column name, and `?column?` is useless.',
    'Avoid `SELECT *` in application queries and views; it defeats index-only scans and silently changes shape when the table changes.',
    'Watch integer division in ratios and percentages: write `100.0 * part / total` or cast one side to NUMERIC.',
    'Use `NUMERIC` for money so arithmetic is exact; round only for display.',
  ],
  interview: [
    {
      q: 'Why should you avoid SELECT * in production queries?',
      a: 'It fetches columns the code does not need (more I/O and network), prevents **index-only scans** because the DB must read the table to get every column, and makes code fragile: adding or reordering columns changes the result shape and can break positional mapping or `INSERT … SELECT *`. It can also leak sensitive columns added later. Name the columns you need. `SELECT *` is fine for exploration and inside `EXISTS`/`COUNT(*)`.',
    },
    {
      q: 'What does SELECT 7 / 2 return in PostgreSQL, and how do you get 3.5?',
      a: 'It returns **3**: both operands are integers, so PostgreSQL does integer division and truncates. To get 3.5, make one operand non-integer: `7 / 2.0`, `7::NUMERIC / 2` or `CAST(7 AS NUMERIC) / 2`. SQL Server and SQLite behave the same way; MySQL returns 3.5000 for `/` and uses `DIV` for integer division. This matters for ratios such as `cancelled_count / total_count`, which would wrongly return 0.',
    },
    {
      q: 'Can you use a column alias in the WHERE clause?',
      a: 'Not in standard SQL or PostgreSQL. The logical order is `FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`, so the alias does not exist yet when `WHERE` runs. Repeat the expression, or wrap the query in a subquery/CTE:\n\n```sql\nSELECT * FROM (\n  SELECT name, salary / 12 AS monthly FROM employees\n) t\nWHERE monthly > 10000;\n```\n\nAliases **are** allowed in `ORDER BY` because it runs after `SELECT`. (MySQL allows them in `HAVING` as an extension.)',
    },
  ],
  pitfalls: [
    'Using single quotes for an alias (`AS \'pay\'`): single quotes make a string value; aliases need no quotes or double quotes.',
    'Forgetting that `||` with a NULL piece makes the whole result NULL.',
    'Expecting `salary / 12` on integer columns to keep decimals.',
    'Leaving computed columns unnamed, so the app receives `?column?`.',
  ],
};

/* ───────────────────────── Lesson 3: Data types & NULL (playground) ───────────────────────── */
const typesNull: Lesson = {
  id: 'sq-data-types-null',
  title: 'Data Types & NULL',
  minutes: 11,
  level: 'Beginner',
  summary: 'Every column has a type (number, text, date, true/false), and NULL is a special marker that means “we don’t know”.',
  bigIdea: 'Data types are like differently shaped boxes: a number box, a text box, a date box. NULL is an empty box with a note saying “unknown”, which is not the same as a box holding a zero.',
  learn: [
    'The main data types: whole numbers, exact decimals, text, dates, true/false',
    'How to change a value’s type with `::` and CAST',
    'What NULL means, and why it is not zero or empty text',
    'How NOT NULL stops a column from being left blank',
    'How to see the types of a table’s columns',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Types matter',
      tag: 'problem',
      title: 'Is 2024 a number or a word?',
      body:
        'Look at this query. `2024 + 1` gives 2025 because both are numbers. But `\'2024\' || \'1\'` gives “20241”, because in quotes they are **text**, and `||` glues text. The same digits act differently depending on their **type**. Every column in a database has a type, and it decides what you can do with the value.',
      analogy: 'A “5” on a price tag can be added up. A “5” in a house number can’t: adding house numbers makes no sense. Same symbol, different kind of thing.',
      deeper:
        'Every value and column in SQL has a **data type**. The type decides which operators apply, how values sort and compare, and how much storage they take.\n\n```sql\nSELECT 2024 + 1     AS number_math,  -- 2025\n       \'2024\' || \'1\' AS text_glue;    -- 20241\n```\n\nPostgreSQL is **strongly typed**: `\'abc\' + 1` is an error. MySQL is looser and silently converts `\'abc\'` to 0, which hides bugs. Choosing the right type is the first line of data quality.',
      scene: { sql: 'SELECT 2024 + 1 AS number_math,\n       \'2024\' || \'1\' AS text_glue;' },
    },
    {
      label: 'Numbers',
      tag: 'concept',
      title: 'Whole numbers and exact decimals',
      body:
        '**INT** holds whole numbers, like an ID or a count. **NUMERIC** holds exact decimals, like money. There is also a fast but slightly fuzzy kind called **float**. Run this: with NUMERIC, 0.1 + 0.2 is exactly 0.3. With float, it is 0.30000000000000004. That tiny error is why money is never stored as float.',
      analogy: 'NUMERIC is like counting coins one by one: exact. Float is like guessing the weight of a coin jar: quick and close, but not exact to the paisa.',
      deeper:
        'Common numeric types:\n\n- `SMALLINT` / `INT` / `BIGINT`: 2, 4, 8-byte integers.\n- `NUMERIC(p, s)`: exact decimal with *p* total digits and *s* after the point. Our `salary` is `NUMERIC(10,2)`.\n- `REAL` / `DOUBLE PRECISION` (`float8`): binary floating point, fast but inexact.\n\n```sql\nSELECT 10 / 3   AS int_div,       -- 3\n       10 / 3.0 AS numeric_div,   -- 3.3333333333333333\n       0.1 + 0.2 AS exact_sum,    -- 0.3\n       0.1::float8 + 0.2::float8 AS float_sum;\n```\n\nIn PostgreSQL a literal like `0.1` is NUMERIC by default. Use NUMERIC for money and floats for measurements and science.',
      callout: { kind: 'key', text: 'Money goes in NUMERIC (exact). Floats are for measurements where tiny errors are fine.' },
      scene: { sql: 'SELECT 10 / 3   AS int_div,\n       10 / 3.0 AS numeric_div,\n       0.1 + 0.2 AS exact_sum,\n       0.1::float8 + 0.2::float8 AS float_sum;' },
    },
    {
      label: 'Text',
      tag: 'concept',
      title: 'Text: TEXT and VARCHAR',
      body:
        'Names, cities and emails are **text**. In PostgreSQL the usual type is `TEXT`, which can hold any length. `VARCHAR(50)` is text with a maximum length of 50 letters. Text always goes in single quotes. The `LENGTH` function counts the letters: “Engineering” has 11.',
      analogy: 'TEXT is a notebook with as many pages as you need. VARCHAR(50) is a form box with exactly 50 squares to write in.',
      deeper:
        'Character types:\n\n- `TEXT`: unlimited length (PostgreSQL favourite).\n- `VARCHAR(n)`: up to *n* characters; longer inserts fail.\n- `CHAR(n)`: fixed length, padded with spaces; rarely useful.\n\nIn PostgreSQL `TEXT` and `VARCHAR` perform the same; `VARCHAR(n)` just adds a length check. In MySQL and SQL Server `VARCHAR(n)` is the norm (`NVARCHAR` for Unicode in SQL Server).\n\n```sql\nSELECT name, LENGTH(name) AS letters, location\nFROM departments;\n```\n\nText comparison is **case-sensitive** in PostgreSQL: `\'Sales\' = \'sales\'` is false.',
      scene: { sql: 'SELECT name, LENGTH(name) AS letters, location\nFROM departments;' },
    },
    {
      label: 'Dates',
      tag: 'concept',
      title: 'Dates and timestamps',
      body:
        'A **DATE** is a calendar day, like 2024-05-01. A **TIMESTAMP** is a day plus a time, like 2024-05-01 09:30. Dates are not just text: the database knows calendars. Subtract two dates and you get the days between them. Add 1 to 28 Feb 2024 and you get 29 Feb, because 2024 is a leap year.',
      analogy: 'A date column is like a real calendar on the wall, not a sticky note with “May 1” scribbled on it. The calendar knows how many days each month has.',
      deeper:
        'Date/time types:\n\n- `DATE`: day only.\n- `TIMESTAMP`: date + time, no time zone.\n- `TIMESTAMPTZ`: stored as an absolute instant (UTC) and shown in the session time zone. Prefer it for events.\n- `INTERVAL`: a duration such as `\'90 days\'`.\n\n```sql\nSELECT DATE \'2024-03-01\' - DATE \'2024-02-01\' AS days_between, -- 29\n       DATE \'2024-02-28\' + 1 AS next_day,                    -- 2024-02-29\n       TIMESTAMP \'2024-05-01 09:30\' AS ts;\n```\n\nAlways write dates as ISO `YYYY-MM-DD`; it is unambiguous and sorts correctly.',
      scene: { sql: 'SELECT DATE \'2024-03-01\' - DATE \'2024-02-01\' AS days_between,\n       DATE \'2024-02-28\' + 1 AS next_day,\n       TIMESTAMP \'2024-05-01 09:30\' AS ts;' },
    },
    {
      label: 'Boolean',
      tag: 'concept',
      title: 'True or false',
      body:
        'A **BOOLEAN** holds just true or false. A comparison like `salary > 100000` makes a boolean for every row. Here each employee gets `true` if they earn more than 100000, and `false` if not. Eight people are `true`. Booleans are what filters use behind the scenes to keep or drop rows.',
      analogy: 'A boolean is a light switch: on or off. Every comparison flips the switch for each row.',
      deeper:
        '`BOOLEAN` values are `TRUE` and `FALSE`, plus `NULL` (unknown). Comparisons (`=`, `<>`, `>`, `<=` …) return booleans.\n\n```sql\nSELECT name, salary,\n       salary > 100000 AS high_earner\nFROM employees;\n```\n\n`WHERE` keeps only rows where the condition is **true**. MySQL has no real boolean: `BOOLEAN` is an alias for `TINYINT(1)` (1/0). SQL Server uses the `BIT` type and cannot put a bare comparison in the select list; you need `CASE WHEN … THEN 1 ELSE 0 END`.',
      scene: { sql: 'SELECT name, salary,\n       salary > 100000 AS high_earner\nFROM employees;' },
    },
    {
      label: 'Casting',
      tag: 'technique',
      title: 'Changing a type with :: and CAST',
      body:
        'Sometimes a value has the wrong type. **Casting** converts it. In PostgreSQL write `\'42\'::INT` to turn the text “42” into the number 42. The standard way, which works everywhere, is `CAST(\'2024-05-01\' AS DATE)`. Watch out: `3.99::INT` gives **4**. It rounds rather than chopping off the decimals.',
      analogy: 'Casting is like pouring water from a jug into an ice tray. Same water, new shape, and now you can make ice cubes with it.',
      deeper:
        'Two syntaxes:\n\n- `CAST(expr AS type)`: ANSI standard, portable.\n- `expr::type`: PostgreSQL shorthand.\n\n```sql\nSELECT \'42\'::INT + 1 AS from_text,          -- 43\n       CAST(\'2024-05-01\' AS DATE) AS a_date,\n       3.99::INT AS to_int,                    -- 4 (rounds)\n       7::NUMERIC / 2 AS exact_half;           -- 3.5\n```\n\nNUMERIC → INT **rounds** in PostgreSQL; use `TRUNC()` or `FLOOR()` to drop decimals. SQL Server’s `CAST(3.99 AS INT)` truncates to 3, a classic portability trap. PostgreSQL also has implicit casts for some literals: in `hire_date > \'2020-01-01\'` the string is read as a date.\n\nBad input fails loudly: `\'abc\'::INT` raises *invalid input syntax for type integer*. SQL Server offers `TRY_CAST` (returns NULL), while MySQL quietly turns `\'abc\'` into 0, which is how bad data slips through.',
      callout: { kind: 'tip', text: 'Try `\'abc\'::INT` in the editor. PostgreSQL stops with an error instead of guessing, and that is a good thing.' },
      scene: { sql: 'SELECT \'42\'::INT + 1 AS from_text,\n       CAST(\'2024-05-01\' AS DATE) AS a_date,\n       3.99::INT AS to_int,\n       7::NUMERIC / 2 AS exact_half;' },
    },
    {
      label: 'NULL',
      tag: 'concept',
      title: 'NULL means “unknown”',
      body:
        'Karan and Imran have no email in the database. Their email shows as **NULL**. NULL means “we don’t know” or “there is nothing here”. It is **not** zero and **not** empty text. A missing email is not an email made of zero letters; it is simply unknown.',
      analogy: 'NULL is like a quiz answer left blank. A blank isn’t the answer “0”, and it isn’t “wrong” yet: nobody knows what it would have been.',
      deeper:
        '`NULL` is a marker for a **missing or unknown value**, and every type can hold it unless the column is `NOT NULL`.\n\n```sql\nSELECT name, email\nFROM employees;\n```\n\nKey facts:\n\n- `NULL` ≠ `0` and `NULL` ≠ `\'\'`. (Oracle is the exception: it treats `\'\'` as NULL.)\n- Our DB has NULL emails (Karan, Imran), NULL `dept_id` (Asha, Zoya) and a NULL `manager_id` (Asha, the CEO).\n- `COUNT(email)` skips NULLs while `COUNT(*)` counts rows, so they give different answers.\n\nChapter 2 shows how to filter NULLs properly.',
      scene: { sql: 'SELECT name, email\nFROM employees;' },
    },
    {
      label: 'NULL spreads',
      tag: 'example',
      title: 'NULL is contagious',
      body:
        'Do maths with an unknown and the answer is unknown too. `NULL + 1` is NULL. Gluing text to a NULL email with `||` also gives NULL. Look at Karan’s row: the `label` is empty. `CONCAT` is gentler: it treats NULL as nothing, so you get “ (work)”.',
      analogy: 'If you don’t know how many sweets are in a bag, you also don’t know how many there’ll be after adding one more. Unknown + 1 is still unknown.',
      deeper:
        'Almost every operator returns NULL when an input is NULL: `NULL + 1`, `NULL || \'x\'`, `NULL > 5`, even `NULL = NULL`.\n\n```sql\nSELECT name, email,\n       email || \' (work)\' AS label,\n       CONCAT(email, \' (work)\') AS concat_label,\n       NULL + 1 AS plus_one\nFROM employees;\n```\n\nExceptions: `CONCAT`, `COALESCE`, `IS NULL`, `IS DISTINCT FROM`, and aggregates like `SUM`, which skip NULL inputs. When a total or label mysteriously comes out NULL, look for a NULL input first.',
      scene: { sql: 'SELECT name, email,\n       email || \' (work)\' AS label,\n       CONCAT(email, \' (work)\') AS concat_label,\n       NULL + 1 AS plus_one\nFROM employees;' },
    },
    {
      label: 'NOT NULL',
      tag: 'technique',
      title: 'NOT NULL: this box must be filled',
      body:
        'Some facts must never be missing. Every employee needs a name. The table says so with **NOT NULL**. Try to add an employee with no name and PostgreSQL refuses. Run the query to see the error. You can check which columns allow NULL by asking the built-in `information_schema`.',
      analogy: 'It’s like a form with a red star next to “Name”. The office won’t accept the form until that box is filled in.',
      deeper:
        '`NOT NULL` is a **constraint**: a rule the database enforces on every insert and update.\n\n```sql\nINSERT INTO employees (emp_id, name, title, salary, hire_date)\nVALUES (16, NULL, \'Intern\', 30000, \'2025-06-01\');\n-- ERROR: null value in column "name" of relation "employees"\n--        violates not-null constraint\n```\n\nTo inspect a table’s types and nullability:\n\n```sql\nSELECT column_name, data_type, is_nullable\nFROM information_schema.columns\nWHERE table_name = \'employees\'\nORDER BY ordinal_position;\n```\n\nIn `employees`, only `email`, `dept_id` and `manager_id` allow NULL. Make columns NOT NULL by default and allow NULL only when “unknown” is a real state.',
      callout: { kind: 'key', text: 'NOT NULL is a promise the database keeps for you: that column will always have a value.' },
      scene: { sql: 'INSERT INTO employees (emp_id, name, title, salary, hire_date)\nVALUES (16, NULL, \'Intern\', 30000, \'2025-06-01\');' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Every column has a **type**: INT, NUMERIC, TEXT, DATE, TIMESTAMP, BOOLEAN.\n- Use NUMERIC for money, never float.\n- `::` or `CAST` changes a type.\n- **NULL** means unknown. It is not 0 and not empty text.\n- NULL spreads: NULL + 1 is NULL.\n- **NOT NULL** forces a value.',
      deeper:
        '- PostgreSQL is strongly typed; bad casts raise errors.\n- `NUMERIC(p,s)` is exact; floats are binary approximations.\n- `NUMERIC::INT` rounds in PostgreSQL but truncates in SQL Server.\n- Prefer `TIMESTAMPTZ` for events; dates in ISO format.\n- NULL propagates through operators; `CONCAT`, `COALESCE`, aggregates skip it.\n\n```sql\nSELECT column_name, data_type, is_nullable\nFROM information_schema.columns\nWHERE table_name = \'employees\'\nORDER BY ordinal_position;\n```',
      scene: { sql: 'SELECT column_name, data_type, is_nullable\nFROM information_schema.columns\nWHERE table_name = \'employees\'\nORDER BY ordinal_position;' },
    },
  ],
  devNotes: [
    'Store money as `NUMERIC(p,s)` (or integer minor units such as paise); never `REAL`/`FLOAT`.',
    'Prefer `TIMESTAMPTZ` for events so values are unambiguous across time zones; keep `DATE` for calendar days such as hire dates.',
    'Make columns `NOT NULL` unless “unknown” is a genuine business state; every nullable column is a source of three-valued-logic bugs.',
    'Remember that NULL propagates: `||`, arithmetic and comparisons with NULL return NULL. Use `CONCAT` or `COALESCE` deliberately.',
    'Cast explicitly with `CAST(x AS type)` when writing portable SQL; behaviour of implicit casts differs between engines.',
  ],
  interview: [
    {
      q: 'What is the difference between NULL, 0 and an empty string?',
      a: '`0` is a known number and `\'\'` is a known string of length zero. **NULL** means the value is *unknown or missing*. Consequences: `NULL = NULL` is not true (it is NULL), arithmetic with NULL returns NULL, `COUNT(col)` skips NULLs, and you test it with `IS NULL`, not `=`. Oracle is a notable exception that treats `\'\'` as NULL. Choose NULL when “we don’t know” is meaningful (no email on file) and a real value otherwise.',
    },
    {
      q: 'Why not store money in FLOAT?',
      a: 'Floating-point types store binary fractions, so most decimal values (like 0.1) cannot be represented exactly: `0.1::float8 + 0.2::float8` is `0.30000000000000004`. Summing many such values drifts, and equality checks fail. `NUMERIC(p,s)` / `DECIMAL` stores exact base-10 digits, so totals reconcile to the paisa. Alternatives are integer minor units (amount in paise as `BIGINT`). Floats are fine for measurements, scores and scientific data.',
    },
    {
      q: 'What is the difference between CAST and :: in PostgreSQL? What does 3.99::INT return?',
      a: 'They do the same conversion: `CAST(x AS INT)` is the ANSI-standard syntax that works in every engine, while `x::INT` is PostgreSQL shorthand. `3.99::INT` returns **4**, because PostgreSQL rounds when converting NUMERIC to an integer. SQL Server’s `CAST(3.99 AS INT)` truncates to **3**. If you mean truncate, say so: `TRUNC(3.99)` or `FLOOR(3.99)`. Invalid input such as `\'abc\'::INT` raises an error.',
    },
    {
      q: 'CHAR, VARCHAR or TEXT: which should you use in PostgreSQL?',
      a: 'In PostgreSQL `TEXT` and `VARCHAR` are stored identically and perform the same; `VARCHAR(n)` only adds a maximum-length check. `CHAR(n)` pads with spaces and is rarely what you want. Use `TEXT` by default and a `CHECK` constraint or `VARCHAR(n)` when a real business limit exists. In MySQL and SQL Server, `VARCHAR(n)` matters more because length affects index size and memory grants.',
    },
  ],
  pitfalls: [
    'Treating NULL as zero: `salary + bonus` is NULL when `bonus` is NULL; wrap it with `COALESCE(bonus, 0)`.',
    'Storing dates or numbers as TEXT: they then sort alphabetically (`\'10\' < \'9\'`) and invalid values slip in.',
    'Assuming `NUMERIC::INT` truncates. In PostgreSQL it rounds (3.99 → 4).',
    'Using float for money and getting totals that are off by tiny fractions.',
  ],
};

const chapter: Chapter = {
  id: 'sq-basics',
  num: 1,
  title: 'Databases & SELECT Basics',
  blurb: 'What a relational database is, how to read data with SELECT, and the data types and NULLs every query depends on.',
  lessons: [whatIsDb, selectBasics, typesNull],
  quiz: [
    {
      q: 'Which statement about a primary key is true?',
      options: [
        'A table can have several primary keys',
        'It must be unique and can never be NULL',
        'It must be the first column in the table',
        'It must be a text value such as an email',
      ],
      answer: 1,
      explain: 'A primary key uniquely identifies each row, so it is unique and NOT NULL. A table has exactly one, which may span several columns (like order_items).',
    },
    {
      q: '`employees.dept_id` points at `departments.dept_id`. What is `employees.dept_id`?',
      options: ['A primary key', 'An index', 'A foreign key', 'An alias'],
      answer: 2,
      explain: 'A column whose values must exist in another table’s key is a foreign key. It keeps the link between tables valid.',
    },
    {
      q: 'What does `SELECT 7 / 2;` return in PostgreSQL?',
      options: ['3', '3.5', '4', 'An error'],
      answer: 0,
      explain: 'Both operands are integers, so PostgreSQL performs integer division and truncates to 3. Use `7 / 2.0` to get 3.5.',
    },
    {
      q: 'Karan’s email is NULL. What does `SELECT email || \' (work)\'` return for his row?',
      options: ['\' (work)\'', 'An empty string', 'An error', 'NULL'],
      answer: 3,
      explain: 'The `||` operator returns NULL when any input is NULL. `CONCAT(email, \' (work)\')` would return \' (work)\' instead.',
    },
    {
      q: 'Which data type should store product prices?',
      options: ['DOUBLE PRECISION', 'NUMERIC(10,2)', 'TEXT', 'REAL'],
      answer: 1,
      explain: 'NUMERIC is exact decimal arithmetic, so money adds up to the paisa. Floats such as REAL and DOUBLE PRECISION are approximate.',
    },
    {
      q: 'Why is `SELECT *` discouraged in application code?',
      options: [
        'It is slower to type',
        'It is not valid in PostgreSQL',
        'It fetches unneeded columns and breaks or leaks data when the table changes',
        'It returns rows in random order',
      ],
      answer: 2,
      explain: 'Extra columns cost I/O, block index-only scans, and silently change the result shape (or expose new sensitive columns) when the schema changes.',
    },
    {
      q: 'In PostgreSQL, what does `SELECT 3.99::INT;` return?',
      options: ['4', '3', '3.99', 'An error'],
      answer: 0,
      explain: 'PostgreSQL rounds NUMERIC to the nearest integer when casting, so 3.99 becomes 4. SQL Server would truncate to 3.',
    },
  ],
  terms: {
    RDBMS: { full: 'Relational Database Management System', desc: 'Software that stores data in linked tables and runs SQL against them, e.g. PostgreSQL, MySQL, SQL Server.' },
    DBMS: { full: 'Database Management System', desc: 'Software that stores, protects and retrieves data for many users at once.' },
    PK: { full: 'Primary Key', desc: 'The column(s) that uniquely identify each row in a table; unique and never NULL.' },
    FK: { full: 'Foreign Key', desc: 'A column whose values must match a key in another table, keeping links between tables valid.' },
    ANSI: { full: 'American National Standards Institute', desc: 'The body that publishes the SQL standard that all major databases follow at their core.' },
  },
};

export default chapter;
