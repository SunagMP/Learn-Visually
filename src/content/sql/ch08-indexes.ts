import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: How indexes work (IndexViz) ───────────────────────── */
const howIndexesWork: Lesson = {
  id: 'sq-how-indexes-work',
  title: 'How Indexes Work',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Why finding one row can mean reading the whole table, and how a B-tree index finds it in a few page reads instead.',
  bigIdea: 'An index is like the index at the back of a textbook: instead of reading every page to find "photosynthesis", you look it up in a short sorted list that tells you the page number.',
  learn: [
    'How a sequential scan reads every page of a table',
    'What a B-tree index looks like: root, internal and leaf pages',
    'Why an index lookup costs O(log n) instead of O(n)',
    'Why every index makes INSERT, UPDATE and DELETE slower',
    'When the database still prefers a full scan',
  ],
  metrics: ['Pages read'],
  visual: { type: 'custom', widget: 'IndexViz' },
  steps: [
    {
      label: 'Needle',
      tag: 'problem',
      title: 'Finding one row in a big table',
      body:
        'We want one employee: `WHERE emp_id = 11`. A table is stored on disk in **pages**: fixed-size blocks that each hold a few rows. With no help, the database has no idea which page holds employee 11. So it must open the pages one by one and check every row.',
      analogy: 'It’s like looking for one recipe in a cookbook with no index: you flip through page after page until you spot it.',
      deeper:
        'PostgreSQL stores a table (the **heap**) as a sequence of 8 KB pages; SQL Server also uses 8 KB pages, MySQL InnoDB 16 KB. Rows are stored in no particular order: new rows go wherever there is free space.\n\nThe database reads whole pages, never single rows, so the true cost of a query is roughly **how many pages it touches**, especially pages that are not already in memory (the buffer cache).\n\n```sql\nSELECT * FROM employees WHERE emp_id = 11;\n```\n\nIn this picture the table spans 16 pages. Without an index, finding `emp_id = 11` means checking them in order.',
      scene: { mode: 'scan', key: 11 },
    },
    {
      label: 'Seq Scan',
      tag: 'concept',
      title: 'A sequential scan reads everything',
      body:
        'Reading every page from first to last is called a **sequential scan** (Seq Scan). Watch the pages-read counter climb to 16. Even after it finds the row, it keeps going, because another row might also match. Double the table and you double the work. We call that **O(n)**: the cost grows with the number of rows, n.',
      analogy: 'It’s like checking every locker in a long corridor for your friend’s bag. Twice as many lockers means twice the walking.',
      deeper:
        'A Seq Scan reads all pages and applies the filter to every row:\n\n```text\nSeq Scan on employees\n  Filter: (emp_id = 15)\n  Rows Removed by Filter: 14\n```\n\nIt only stops early with `LIMIT`, or when the column is known to be unique and an index is used instead. Seq Scans aren’t "bad": reading pages in order is the fastest kind of disk I/O, and when a query needs a large part of the table, scanning beats jumping around. They are a problem when you want a handful of rows out of millions.',
      metrics: { 'Pages read': '16 / 16' },
      scene: { mode: 'scan', key: 15 },
    },
    {
      label: 'B-tree',
      tag: 'concept',
      title: 'A B-tree index: a sorted signpost tree',
      body:
        'An **index** is a separate, sorted structure that points to rows. The usual kind is a **B-tree**: a short, wide tree. The top page (the **root**) says which branch holds which key range. Branches lead to **leaf** pages, which list keys in order, each with the address of its row in the table.',
      analogy: 'It’s like the signs in a library: "A–M upstairs, N–Z downstairs", then "shelf 4: Ka–Ke", and finally the exact book.',
      deeper:
        '```sql\nCREATE INDEX idx_employees_email ON employees (email);\n```\n\nA B-tree (more precisely a B+tree) has:\n\n- **Root and internal pages**: separator keys and child pointers.\n- **Leaf pages**: every key in sorted order, each with a **TID** (tuple id: page number + slot) pointing to the heap row. Leaves are linked left-to-right, so range scans just walk along them.\n\nThe tree stays **balanced**: every leaf is the same distance from the root. A primary key or UNIQUE constraint creates one automatically; `employees_pkey` is the B-tree behind `emp_id`. Indexes are stored in pages too, so they also use disk and memory.',
      callout: { kind: 'key', text: 'An index is a copy of one or more columns, kept sorted, with a pointer back to each row.' },
      scene: { mode: 'btree', key: 11 },
    },
    {
      label: 'Descend',
      tag: 'example',
      title: 'Walking down the tree',
      body:
        'To find key 4, start at the root. Its signposts say which branch holds small keys like 4. Follow that branch to an internal page, then down to the leaf that holds 4. The leaf gives the row’s address, and one more read fetches it from the table. That is about 3–4 page reads instead of 16.',
      analogy: 'You ask the librarian for a shelf, the shelf label points to a section, and the section has your book. Three short hops, no wandering.',
      deeper:
        'Each step compares the search key with the separator keys in the page (a binary search inside the page) and follows one child pointer.\n\n```text\nIndex Scan using employees_pkey on employees\n  Index Cond: (emp_id = 4)\n```\n\nPages touched: root → internal → leaf (3 index pages) + 1 heap page. Real servers usually keep the root and internal pages cached in memory, so in practice a lookup often costs one or two actual disk reads. Range queries (`BETWEEN`, `>`, `ORDER BY`) descend once to the starting key, then walk the linked leaves in order.',
      metrics: { 'Pages read': '≈ 4 / 16' },
      scene: { mode: 'btree', key: 4 },
    },
    {
      label: 'O(log n)',
      tag: 'concept',
      title: 'Why it stays fast: O(log n)',
      body:
        'Each index page holds hundreds of keys, so every level multiplies how many rows the tree can reach. A few levels can cover millions of rows. Doubling the table barely changes the height. That is **O(log n)**: the work grows very slowly as the table grows.',
      analogy: 'Finding a word in a dictionary by opening it in the middle, then the middle of that half, and so on. Even a huge dictionary takes only a handful of flips.',
      deeper:
        'If each page holds about **F** keys (the *fan-out*, often a few hundred for integer keys), a tree of height **h** reaches about **F^h** rows:\n\n- F = 300: height 2 ≈ 90,000 rows, height 3 ≈ 27 million rows, height 4 ≈ 8 billion rows.\n\nSo `log_F(n)` grows extremely slowly, and a lookup in a billion-row table needs about 4 index pages plus the heap page. Compare a binary search tree with fan-out 2, which would need about 30 levels for a billion rows. Wide pages are why B-trees suit disks: fewer, larger reads.',
      callout: { kind: 'tip', text: 'Interview phrasing: a sequential scan is O(n); a B-tree lookup is O(log n), and with fan-out in the hundreds that means 3–4 levels for millions of rows.' },
      scene: { mode: 'btree', key: 15 },
    },
    {
      label: 'Heap hop',
      tag: 'concept',
      title: 'The last hop: from index to table',
      body:
        'The leaf only holds the key and a pointer. If your query wants other columns, like name and salary, the database must make one more jump to the table page that holds the row. Fetching many rows this way means many jumps to random pages, and that can get expensive.',
      analogy: 'The book index tells you "page 212". You still have to turn to page 212 to read the paragraph.',
      deeper:
        'An **Index Scan** = index lookup + one heap fetch per matching row. For a few rows that’s cheap. For thousands of rows spread over many pages, those random fetches can cost more than one sequential pass, which is why the planner switches strategies:\n\n- **Index Scan**: few rows, fetched one by one in index order.\n- **Bitmap Heap Scan**: many rows; first collect all matching TIDs from the index, sort them by page, then read each needed page once.\n- **Seq Scan**: a large fraction of the table.\n\nThe next lesson removes the heap hop entirely with *covering* indexes (Index Only Scan).',
      scene: { mode: 'btree', key: 7 },
    },
    {
      label: 'Write cost',
      tag: 'tradeoff',
      title: 'Indexes make writes slower',
      body:
        'Indexes aren’t free. Every INSERT must also add the key to **every** index on that table, in the right sorted spot. Every DELETE and many UPDATEs must change the indexes too. Indexes also take disk space and memory. Five indexes on a table can make each insert several times slower.',
      analogy: 'A textbook with five different indexes (by topic, by name, by date…) is great to search, but every new page means updating all five lists.',
      deeper:
        'Costs of each index:\n\n- **Writes**: each `INSERT` adds an entry to every index; an `UPDATE` that changes an indexed column (or, in PostgreSQL, moves the row to another page) updates the indexes too. Leaf pages fill up and **split**.\n- **Space**: an index can be a big fraction of the table’s size; it competes for the buffer cache.\n- **Maintenance**: bloat, `REINDEX`, longer backups and replication.\n\nPostgreSQL’s **HOT** updates (heap-only tuples) skip index work when no indexed column changes and the page has free space. Rule of thumb: index the columns you filter, join and sort on in frequent queries; drop indexes nobody uses (`pg_stat_user_indexes.idx_scan = 0`).',
      callout: { kind: 'warn', text: 'Don’t index every column "just in case". Each index speeds up some reads and slows down every write.' },
      scene: { mode: 'btree', key: 2 },
    },
    {
      label: 'Still scans',
      tag: 'tradeoff',
      title: 'Sometimes a full scan is the right choice',
      body:
        'Having an index doesn’t mean the database will use it. If the table is tiny, like our 15 employees on a single page, reading that one page beats walking a tree. If the query matches most rows, scanning is faster than thousands of jumps. The **query planner** picks whatever it estimates is cheapest.',
      analogy: 'For a one-page menu you just read the menu. You don’t look up "pizza" in an index first.',
      deeper:
        'The planner estimates cost from statistics (row counts, value distribution) and cost settings such as `seq_page_cost = 1` and `random_page_cost = 4` (often lowered to about 1.1 on SSDs). It prefers an index when the query is **selective** (returns a small fraction of rows, very roughly under 5–10%).\n\nOther reasons an index is skipped:\n\n- A function wraps the column (`WHERE lower(email) = …`) and there is no expression index.\n- A type mismatch or implicit cast on the column.\n- `LIKE \'%abc\'` (a leading wildcard).\n- Stale statistics (run `ANALYZE`).\n\nYou will see this for real with `EXPLAIN` in two lessons’ time.',
      scene: { mode: 'scan', key: 11 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: scan vs B-tree',
      body:
        'A **sequential scan** reads every page: **O(n)**. A **B-tree index** is a sorted tree of pages, from root to leaves, that finds a key in a few reads: **O(log n)**. A final hop fetches the row from the table. Indexes speed up reads but slow every write, and the planner still scans when that is cheaper.',
      deeper:
        'Interview checklist:\n\n- Tables live in pages; cost ≈ pages read (random reads cost more than sequential).\n- B+tree: balanced, high fan-out, sorted leaves linked for range scans; supports `=`, `<`, `>`, `BETWEEN`, `ORDER BY`, prefix `LIKE \'abc%\'`.\n- Lookup = height (3–4 levels for millions of rows) + heap fetch.\n- PK and UNIQUE create indexes automatically; foreign keys don’t (in PostgreSQL).\n- Trade-offs: write amplification, space, maintenance.\n- The planner may choose Seq Scan for tiny tables or low-selectivity queries.',
      scene: { mode: 'btree', key: 11 },
    },
  ],
  devNotes: [
    'Index the columns used in frequent `WHERE`, `JOIN … ON` and `ORDER BY` clauses, especially foreign keys on child tables.',
    'Use `CREATE INDEX CONCURRENTLY` on production tables so writes aren’t blocked while the index builds.',
    'Find unused indexes with `SELECT relname, indexrelname, idx_scan FROM pg_stat_user_indexes ORDER BY idx_scan;` and drop the dead weight.',
    'For write-heavy tables (logs, events), keep indexes to the minimum your queries need; consider BRIN for time-ordered data.',
    'Lower `random_page_cost` (about 1.1) on SSD storage so the planner doesn’t undervalue index scans.',
  ],
  interview: [
    {
      q: 'How does a B-tree index speed up a query?',
      a: 'A B-tree keeps the indexed values sorted in a balanced tree of pages. Internal pages hold separator keys that route the search; leaf pages hold every key with a pointer (TID) to the heap row, and leaves are linked for range scans. A lookup descends from the root to one leaf, which is O(log n) page reads. Because each page holds hundreds of keys, three or four levels cover millions of rows, versus reading every page in a sequential scan (O(n)). Then one heap fetch gets the row, unless the index covers the query.',
    },
    {
      q: 'Why not index every column?',
      a: 'Each index costs on every write: an `INSERT` must add an entry to every index, `DELETE`s and many `UPDATE`s must maintain them, and page splits add work. Indexes also use disk and buffer-cache memory and lengthen backups, vacuum and replication. An index that no query uses is pure overhead. Index for your actual query patterns (filters, joins, sorts), prefer a few well-chosen composite indexes, and monitor `pg_stat_user_indexes` to drop unused ones.',
    },
    {
      q: 'You created an index but EXPLAIN still shows a Seq Scan. Why might that be?',
      a: 'Common reasons:\n\n- The table is tiny (a page or two), so a scan is cheaper.\n- The predicate isn’t selective: it matches a large share of rows.\n- The query isn’t **sargable**: a function or cast on the column (`lower(email)`, `date(created_at)`), or `LIKE \'%x\'`.\n- For a composite index, the query doesn’t use its leading column.\n- Statistics are stale, so estimates are wrong: run `ANALYZE`.\n- A type mismatch, e.g. comparing a text column to a number.',
    },
  ],
  pitfalls: [
    'Assuming an index will always be used; the planner chooses by estimated cost and often scans small tables.',
    'Forgetting that foreign-key columns are not indexed automatically in PostgreSQL.',
    'Adding many overlapping indexes (`(a)`, `(a, b)`, `(a, b, c)`); the longest one usually serves the shorter prefixes too.',
    'Measuring query speed on a tiny dev database; plans and timings change completely at production sizes.',
  ],
};

/* ───────────────────────── Lesson 2: Composite & covering indexes (IndexViz) ───────────────────────── */
const compositeCovering: Lesson = {
  id: 'sq-composite-covering-indexes',
  title: 'Composite, Covering & Special Indexes',
  minutes: 14,
  level: 'Advanced',
  summary: 'Multi-column indexes and the leftmost-prefix rule, index-only scans, and partial, expression, hash, GIN and BRIN indexes.',
  bigIdea: 'A composite index is like a phone book sorted by surname, then first name: great for finding "Sharma, Priya", useless for finding everyone called "Priya".',
  learn: [
    'How a multi-column index is sorted',
    'The leftmost-prefix rule and how to order columns',
    'Covering indexes, INCLUDE and index-only scans',
    'Partial and expression indexes',
    'What hash, GIN and BRIN indexes are for',
  ],
  metrics: ['Pages read'],
  visual: { type: 'custom', widget: 'IndexViz' },
  steps: [
    {
      label: 'Two filters',
      tag: 'problem',
      title: 'One column isn’t enough',
      body:
        'The emp_id index finds one employee fast. But a common question is "Sales staff earning over 60,000": `WHERE dept_id = 2 AND salary > 60000`. The emp_id index can’t help with that at all, because it is sorted by emp_id, not by department or salary.',
      analogy: 'A phone book sorted by phone number is useless when you want "everyone named Sharma who lives in Pune".',
      deeper:
        'An index only helps for the columns it is sorted by. For this query:\n\n```sql\nSELECT name, salary\nFROM employees\nWHERE dept_id = 2 AND salary > 60000;\n```\n\nOptions:\n\n- Separate indexes on `dept_id` and on `salary`: PostgreSQL can combine them with a **BitmapAnd**, but that is usually slower than one good composite index.\n- One composite index on `(dept_id, salary)`: a single descent to "dept 2, salary 60000" and then a walk along the leaves.\n\nOn our 15-row table the planner would scan anyway; think of a table with millions of rows.',
      scene: { mode: 'btree', key: 9 },
    },
    {
      label: 'Composite',
      tag: 'concept',
      title: 'A composite index sorts by several columns',
      body:
        'A **composite index** (multi-column index) sorts by the first column, then by the second **within** each first value. In an index on (dept_id, salary), all of department 1 comes first, sorted by salary, then all of department 2, sorted by salary, and so on. So "dept 2, salary over 60,000" is one neat run of neighbouring entries.',
      analogy: 'A phone book sorted by surname, then first name: all the Sharmas sit together, and within them the names go Aarav, Kavya, Priya…',
      deeper:
        '```sql\nCREATE INDEX idx_emp_dept_salary ON employees (dept_id, salary);\n```\n\nThe leaf entries are ordered like tuples: `(1, 90000) < (1, 95000) < (1, 120000) < … < (2, 65000) < (2, 65000) < (2, 110000) < …`.\n\nFor `dept_id = 2 AND salary > 60000` the planner descends once to the first entry ≥ `(2, 60000)` and walks right until `dept_id` changes:\n\n```text\nIndex Scan using idx_emp_dept_salary on employees\n  Index Cond: ((dept_id = 2) AND (salary > 60000))\n```\n\nThe same index also serves `ORDER BY dept_id, salary` without a sort, and `WHERE dept_id = 2 ORDER BY salary DESC` (read backwards).',
      scene: { mode: 'composite' },
    },
    {
      label: 'Leftmost',
      tag: 'concept',
      title: 'The leftmost-prefix rule',
      body:
        'Now ask only `WHERE salary > 60000`. The index is sorted by department **first**, so high salaries are scattered through every department’s section. There is no single place to start. The index can’t be searched, and the database falls back to scanning. This is the **leftmost-prefix rule**: you must use the first column to search a composite index.',
      analogy: 'Try finding every "Priya" in a phone book sorted by surname. They are spread across every letter, so you have to read the whole book.',
      deeper:
        'For an index on `(a, b, c)`, efficient searches need a prefix:\n\n- `WHERE a = ?` ✓\n- `WHERE a = ? AND b = ?` ✓\n- `WHERE a = ? AND b > ? AND c = ?`: `a`, `b` used to search; `c` only filtered\n- `WHERE b = ?` or `WHERE c = ?` ✗ (no leading column)\n\nPostgreSQL 18 adds **skip scan**, which can use `(a, b)` for `WHERE b = ?` when `a` has few distinct values, by jumping between them; MySQL 8 and Oracle have similar tricks. Don’t rely on it: design the index for the query. The toggle in the picture shows both queries side by side.',
      callout: { kind: 'key', text: 'An index on (a, b) helps queries on a, or on a and b. It does not help a query on b alone.' },
      metrics: { 'Pages read': '16 / 16' },
      scene: { mode: 'scan', key: 11 },
    },
    {
      label: 'Column order',
      tag: 'technique',
      title: 'Which column goes first?',
      body:
        'Put columns you test with **equals** (=) first, and the one you use for a **range** (>, <, BETWEEN) or for sorting last. With (dept_id, salary), "dept 2 and salary over 60,000" is one tidy run. With (salary, dept_id), the range on salary comes first and department 2’s rows are scattered inside it.',
      analogy: 'In a phone book, first jump to the exact surname, then scan the first names in order. Not the other way round.',
      deeper:
        'Guidelines for ordering composite index columns:\n\n1. **Equality columns first**, then **one range or ORDER BY column** last. After the first range column, later columns can only filter, not narrow the search.\n2. Match frequent queries: `(customer_id, order_date)` serves `WHERE customer_id = ? ORDER BY order_date DESC LIMIT 10` with no sort.\n3. Among equality columns, order matters less for that query; choose the order that also serves other queries via the leftmost prefix.\n\n```sql\n-- serves: customer_id = ?; customer_id = ? AND order_date > ?; ORDER BY order_date\nCREATE INDEX idx_orders_cust_date ON orders (customer_id, order_date DESC);\n```',
      scene: { mode: 'composite' },
    },
    {
      label: 'Heap cost',
      tag: 'problem',
      title: 'The table trip is often the slow part',
      body:
        'Even a perfect index ends with a jump to the table for each matching row, to fetch columns the index doesn’t have. For a hundred matching rows spread over many pages, that can be a hundred extra reads. What if the index already held every column the query needs?',
      analogy: 'The cookbook index says "pancakes, page 40". If it also listed the ingredients right there, you wouldn’t need to turn to page 40 at all.',
      deeper:
        'In an Index Scan, each matching entry costs a heap visit. When rows are stored in a different order from the index (low **correlation**), those visits are random reads. `EXPLAIN (ANALYZE, BUFFERS)` shows how many pages were touched.\n\nPostgreSQL also visits the heap to check row **visibility** (MVCC: is this version visible to my transaction?). The **visibility map** tracks pages where every row is visible to all transactions; for those pages the heap check can be skipped. `VACUUM` keeps it up to date. That detail matters for index-only scans, coming next.',
      scene: { mode: 'btree', key: 7 },
    },
    {
      label: 'Covering',
      tag: 'concept',
      title: 'Covering indexes and index-only scans',
      body:
        'If an index contains **every** column a query uses, the database can answer from the index alone and never visit the table. That is a **covering index**, and the plan says **Index Only Scan**. Our (dept_id, salary) index covers `SELECT dept_id, salary … WHERE dept_id = 2`. Watch: no table pages are read.',
      analogy: 'It’s like a cookbook index that lists ingredients next to each recipe name. For a shopping list, you never open the recipes.',
      deeper:
        'Two ways to cover a query:\n\n```sql\n-- key columns: usable for searching and sorting\nCREATE INDEX idx_emp_dept_salary ON employees (dept_id, salary);\n\n-- INCLUDE: extra payload columns, stored in leaves only (PG 11+, SQL Server)\nCREATE INDEX idx_emp_dept_inc ON employees (dept_id) INCLUDE (salary, name);\n```\n\n`INCLUDE` columns can’t be searched, but they keep the upper levels small and can be added to a UNIQUE index without changing what is unique.\n\n```text\nIndex Only Scan using idx_emp_dept_salary on employees\n  Index Cond: (dept_id = 2)\n  Heap Fetches: 0\n```\n\n`Heap Fetches` counts rows that still needed a visibility check; it drops to 0 after `VACUUM`. MySQL InnoDB calls this "Using index".',
      callout: { kind: 'tip', text: 'This is a big reason to avoid SELECT *: asking only for indexed columns lets the database skip the table completely.' },
      scene: { mode: 'covering' },
    },
    {
      label: 'Partial',
      tag: 'technique',
      title: 'Partial indexes: only the rows you search',
      body:
        'A **partial index** only includes rows that match a condition. If your app keeps asking for orders that are not yet delivered, index just those: `WHERE status <> \'delivered\'`. The index stays tiny because most orders end up delivered, and that makes it faster to search and cheaper to keep up to date.',
      analogy: 'Instead of indexing every recipe, a "quick weeknight dinners" index lists only the 20 recipes you actually cook on weeknights.',
      deeper:
        '```sql\nCREATE INDEX idx_orders_open\nON orders (order_date)\nWHERE status <> \'delivered\';\n\n-- used when the query’s WHERE implies the index’s WHERE:\nSELECT * FROM orders\nWHERE status <> \'delivered\' AND order_date > DATE \'2024-03-01\';\n```\n\nClassic uses:\n\n- Queues: `WHERE processed = false`\n- Soft deletes: `WHERE deleted_at IS NULL`\n- **Partial unique** rules: `CREATE UNIQUE INDEX ON users (email) WHERE deleted_at IS NULL` (one active account per email).\n\nThe planner must be able to prove the query’s condition implies the index predicate, so write the condition the same way. SQL Server calls these *filtered indexes*; MySQL has no direct equivalent.',
      scene: { mode: 'btree', key: 12 },
    },
    {
      label: 'Expression',
      tag: 'technique',
      title: 'Expression indexes: index a calculation',
      body:
        'Searching emails without caring about capitals means `WHERE lower(email) = \'neha@corp.com\'`. A normal index on email can’t help, because it is sorted by the original text, not the lowercased text. So the database scans. An **expression index** stores the result of `lower(email)`, sorted, and the search becomes fast again.',
      analogy: 'It’s like a second index in the cookbook listing every recipe in lowercase, so "Pancakes" and "pancakes" are found in the same spot.',
      deeper:
        '```sql\nCREATE INDEX idx_emp_email_lower ON employees (lower(email));\n\nSELECT * FROM employees WHERE lower(email) = \'neha@corp.com\';  -- can use it\nSELECT * FROM employees WHERE email = \'neha@corp.com\';         -- cannot\n```\n\nThe query must use exactly the same expression. Other examples: `(date_trunc(\'day\', created_at))`, `((data->>\'customer_id\'))` for a JSONB field. The function must be `IMMUTABLE` (same input → same output forever). Alternatives: store a normalized generated column (`email_lower TEXT GENERATED ALWAYS AS (lower(email)) STORED`) and index that, or use the `citext` type. MySQL 8 supports functional indexes; SQL Server indexes a computed column.',
      scene: { mode: 'scan', key: 6 },
    },
    {
      label: 'Other types',
      tag: 'concept',
      title: 'Beyond B-tree: hash, GIN, BRIN',
      body:
        'B-tree is the default and fits most needs. A few special kinds exist. **Hash**: only equals (=) checks. **GIN**: for columns holding many values, like arrays, JSON or the words of a text. **BRIN**: a tiny summary for huge tables whose rows arrive in order, such as log times. Pick them only when the data calls for it.',
      analogy: 'Most books need a normal index. A recipe site also needs an ingredient index (GIN), and a diary only needs "January is pages 1–30" (BRIN).',
      deeper:
        '- **Hash**: `USING hash (status)`. Equality only; no ranges or sorting. Rarely better than a B-tree.\n- **GIN** (Generalized Inverted Index): maps each element to the rows containing it. For `jsonb @>`, array `&&`/`@>`, full-text `to_tsvector … @@`, and trigram `LIKE \'%abc%\'` (pg_trgm). Fast reads, slower writes.\n- **GiST / SP-GiST**: geometric and range types, nearest-neighbour search, PostGIS.\n- **BRIN** (Block Range Index): stores min/max per range of pages. Tiny (kilobytes for huge tables), great for append-only, time-ordered data; useless if the values are randomly placed.\n\n```sql\nCREATE INDEX ON orders USING brin (order_date);\n```',
      scene: { mode: 'btree', key: 3 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: pick the index for the query',
      body:
        'A **composite** index sorts by several columns; use its **leftmost** column, put equality columns first and the range column last. A **covering** index holds every column a query needs, giving an **Index Only Scan**. **Partial** indexes cover only some rows; **expression** indexes cover a calculation. Hash, GIN and BRIN handle special data.',
      deeper:
        'Interview checklist:\n\n- `(a, b)` serves `a`, `a + b`, `ORDER BY a, b`; not `b` alone (ignoring skip scan).\n- Equality columns first, then one range/sort column.\n- Covering: key columns or `INCLUDE`; Index Only Scan needs a fresh visibility map (VACUUM).\n- Partial: `WHERE` on the index; great for queues, soft deletes, partial uniqueness.\n- Expression: index `lower(email)` to make `WHERE lower(email) = …` sargable.\n- B-tree default; Hash (=), GIN (JSONB, arrays, full text), GiST (geo, ranges), BRIN (huge, naturally ordered).\n- Fewer, well-designed composite indexes beat many single-column ones.',
      scene: { mode: 'covering' },
    },
  ],
  devNotes: [
    'Design indexes from your top queries: list each query’s equality filters, range filter and ORDER BY, then build `(equality…, range/sort)` indexes.',
    'One composite index `(a, b)` usually makes a separate `(a)` index redundant; drop the duplicate to save write cost.',
    'Use `INCLUDE` to turn a frequent query into an Index Only Scan without enlarging the searchable key.',
    'Partial indexes are perfect for job queues (`WHERE status = \'pending\'`) and soft-delete tables (`WHERE deleted_at IS NULL`).',
    'Index JSONB with GIN (`jsonb_path_ops` for `@>` only, smaller), or with an expression index on the one field you filter by.',
  ],
  interview: [
    {
      q: 'Explain the leftmost-prefix rule.',
      a: 'A composite B-tree index on `(a, b, c)` is sorted by `a`, then `b` within each `a`, then `c`. It can be searched efficiently only when the query constrains a leading prefix: `a`, or `a` and `b`, or all three. A query on `b` or `c` alone can’t descend the tree, because matching entries are scattered across every value of `a`, so it falls back to a scan (or, in newer engines, a skip scan if `a` has few distinct values). Also, once a column is used with a range, columns after it only filter.',
    },
    {
      q: 'What is a covering index, and why is it fast?',
      a: 'An index that contains every column a query reads, either as key columns or as `INCLUDE` columns. The database answers from the index alone (an **Index Only Scan**), skipping the heap fetch per row, which is often the most expensive part because those fetches are random reads. In PostgreSQL, heap visits are skipped only for pages marked all-visible in the visibility map, so regular VACUUM matters. Example: `CREATE INDEX ON orders (customer_id, order_date) INCLUDE (status);` covers `SELECT order_date, status FROM orders WHERE customer_id = ?`.',
    },
    {
      q: 'You have the query `WHERE customer_id = ? AND order_date >= ? ORDER BY order_date`. What index would you create?',
      a: '`CREATE INDEX ON orders (customer_id, order_date);`. Equality column first, then the range/sort column. The planner descends to `(customer_id, start_date)` and walks the leaves in date order, so no separate sort is needed, and `LIMIT` can stop early. If the query selects only a few more columns, add them with `INCLUDE` for an index-only scan. `(order_date, customer_id)` would be worse: the range on the leading column means scanning all customers’ orders in that date range.',
    },
    {
      q: 'When would you use GIN or BRIN instead of B-tree?',
      a: '**GIN** for columns holding many values per row: JSONB containment (`@>`), arrays (`@>`, `&&`), full-text search (`tsvector @@ tsquery`), and trigram search for `LIKE \'%x%\'`. It is an inverted index (element → rows), fast to read but slower to update. **BRIN** for very large, append-only tables where the column follows physical order, like timestamps in an event log: it stores min/max per block range, so it is tiny and cheap to maintain, but only useful when the data is naturally clustered.',
    },
  ],
  pitfalls: [
    'Creating `(a, b)` and then querying `WHERE b = ?`, expecting the index to help.',
    'Putting the range column first in a composite index, which makes later equality columns useless for searching.',
    'Writing the query with a different expression than the expression index (`lower(email)` vs `upper(email)`), so the index is ignored.',
    'Expecting an Index Only Scan with no heap fetches on a table that is never vacuumed.',
  ],
};

/* ───────────────────────── Lesson 3: EXPLAIN plans (SqlPlayground) ───────────────────────── */
const explainPlans: Lesson = {
  id: 'sq-explain-plans',
  title: 'Reading EXPLAIN Plans',
  minutes: 16,
  level: 'Advanced',
  summary: 'Ask PostgreSQL how it will run a query, read scan and join nodes, compare estimated with actual rows, and see why statistics matter.',
  bigIdea: 'EXPLAIN is like asking a sat-nav to show the route before you drive; EXPLAIN ANALYZE is driving it with a stopwatch and comparing the real trip with the forecast.',
  learn: [
    'EXPLAIN vs EXPLAIN ANALYZE, and how to read cost, rows and width',
    'Scan nodes: Seq Scan, Index Scan, Index Only Scan, Bitmap scans',
    'Join nodes: Nested Loop, Hash Join, Merge Join',
    'Why a tiny table still gets a Seq Scan',
    'Estimated vs actual rows, and how ANALYZE fixes bad estimates',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'EXPLAIN',
      tag: 'problem',
      title: 'How will the database run my query?',
      body:
        'SQL says **what** you want, not **how** to get it. A part of the database called the **planner** chooses the how: which table to read first, whether to use an index, how to join. Put **EXPLAIN** in front of a query and it shows that plan **without running it**. Here it plans a Seq Scan on employees.',
      analogy: 'It’s like asking the sat-nav for a route preview. You see the roads it will take, but you haven’t driven anywhere yet.',
      deeper:
        'Each line of a plan is a **node**:\n\n```text\nSeq Scan on employees  (cost=0.00..16.50 rows=173 width=128)\n  Filter: (salary > \'100000\'::numeric)\n```\n\n- **cost=startup..total**: estimated work in arbitrary units (1.0 ≈ reading one page sequentially). *Startup* is the cost before the first row comes out; *total* is the cost to return all rows.\n- **rows**: estimated rows this node outputs.\n- **width**: estimated average row size in bytes.\n\nOn a fresh database these estimates can be far off (here the true answer is 8 rows), because the planner has no **statistics** yet. Step 8 shows why. MySQL has `EXPLAIN` / `EXPLAIN ANALYZE` too; SQL Server shows "execution plans".',
      scene: { sql: 'EXPLAIN\nSELECT * FROM employees\nWHERE salary > 100000;' },
    },
    {
      label: 'ANALYZE',
      tag: 'concept',
      title: 'EXPLAIN ANALYZE runs it and times it',
      body:
        '**EXPLAIN ANALYZE** really runs the query and adds what actually happened: how long each step took and how many rows it really produced. Here the Seq Scan really returned 8 rows, and the filter threw away 7. Comparing the guess with the real numbers is how you find a bad plan.',
      analogy: 'Now you actually drive the route with a stopwatch, and write the real time next to the sat-nav’s guess.',
      deeper:
        '```text\nSeq Scan on employees (cost=… rows=… width=…)\n                      (actual time=0.04..0.06 rows=8 loops=1)\n  Filter: (salary > \'100000\'::numeric)\n  Rows Removed by Filter: 7\n  Buffers: shared hit=1\nExecution Time: 0.1 ms\n```\n\n- **actual time=first..last** in milliseconds, **per loop**.\n- **loops**: how many times the node ran; multiply rows and time by loops for totals.\n- **Buffers** (default in PostgreSQL 18, otherwise `EXPLAIN (ANALYZE, BUFFERS)`): pages found in cache (`hit`) or read from disk (`read`).\n\nCareful: `EXPLAIN ANALYZE` executes the statement. For `UPDATE`/`DELETE`, wrap it: `BEGIN; EXPLAIN ANALYZE DELETE …; ROLLBACK;`.',
      callout: { kind: 'warn', text: 'EXPLAIN ANALYZE really runs the query. On an UPDATE or DELETE it really changes data, so wrap it in BEGIN … ROLLBACK.' },
      scene: { sql: 'EXPLAIN ANALYZE\nSELECT * FROM employees\nWHERE salary > 100000;' },
    },
    {
      label: 'Plan tree',
      tag: 'technique',
      title: 'Read the plan from the inside out',
      body:
        'A plan is a **tree**. The most indented lines run first and pass their rows up to the lines above them. Here: the Seq Scan reads every employee, the Sort orders them by salary, and the Limit keeps the top 3. Read from the bottom (innermost) up to the top.',
      analogy: 'It’s like a kitchen line: one cook fetches ingredients, the next one chops them, and the last one plates only three dishes.',
      deeper:
        '```text\nLimit  (cost=21.92..21.93 rows=3 …)\n  ->  Sort  (…)\n        Sort Key: salary DESC\n        ->  Seq Scan on employees  (…)\n```\n\n- Arrows `->` mark child nodes. The top node’s total cost is the whole query’s estimated cost.\n- The Sort’s startup cost is almost its total cost: it must read **all** input before emitting the first row. A Limit above an index scan, by contrast, can stop after 3 rows.\n- With `EXPLAIN ANALYZE`, a Sort also reports `Sort Method: top-N heapsort` or `quicksort`, or `external merge  Disk: …` when it spilled to disk (raise `work_mem` or add an index that provides the order).\n\nTools like explain.depesz.com and explain.dalibo.com draw these trees nicely.',
      scene: { sql: 'EXPLAIN\nSELECT * FROM employees\nORDER BY salary DESC\nLIMIT 3;' },
    },
    {
      label: 'Tiny table',
      tag: 'tradeoff',
      title: 'Why a tiny table gets a Seq Scan',
      body:
        'emp_id has an index (its primary key), yet the plan says **Seq Scan**. Why? All 15 employees fit on **one page**. Reading that single page is cheaper than reading index pages **and** then the table page. The planner isn’t being silly; for tiny tables, scanning really is fastest. **ANALYZE** on the first line refreshes the planner’s facts about the table.',
      analogy: 'For a one-page menu, you just read the page. Looking it up in an index first would be slower.',
      deeper:
        'The planner compares estimated costs:\n\n- Seq Scan: 1 page × `seq_page_cost` (1.0) + 15 rows × `cpu_tuple_cost`, about 1.2.\n- Index Scan: index pages + a heap page at `random_page_cost` (4.0 by default), about 8.\n\nSo with up-to-date statistics a Seq Scan wins. On a big table, the same query flips to an Index Scan because reading thousands of pages would cost far more than about 4 index pages.\n\nTakeaway for interviews and real work: **don’t judge indexes on toy data.** Test with realistic volumes, or at least realistic statistics. Plans depend on table size, value distribution and settings, not just on which indexes exist.',
      callout: { kind: 'key', text: 'An index being available doesn’t mean it is used. The planner picks the cheapest plan it can estimate, and for one page that is a scan.' },
      scene: { sql: 'ANALYZE employees;\nEXPLAIN ANALYZE\nSELECT * FROM employees\nWHERE emp_id = 11;' },
    },
    {
      label: 'Index Scan',
      tag: 'concept',
      title: 'Forcing it: the Index Scan',
      body:
        'To see what an index plan looks like on our small table, we can switch Seq Scans off for this one run with `SET LOCAL enable_seqscan = off`. Now the plan shows an **Index Scan** using employees_pkey. It walks the B-tree to key 11 (the **Index Cond**) and then fetches that row from the table.',
      analogy: 'It’s like telling the sat-nav "avoid the shortcut" just to see the other route. Useful for learning, not for every day.',
      deeper:
        '```text\nIndex Scan using employees_pkey on employees  (cost=0.14..8.15 rows=1 …)\n  Index Cond: (emp_id = 11)\n```\n\n- **Index Cond**: the condition used to search the index (good).\n- **Filter** under an index node: extra conditions checked after fetching rows (rows are read, then discarded).\n\n`enable_seqscan = off` doesn’t forbid Seq Scans; it adds a huge cost penalty so other plans win when possible. `SET LOCAL` applies only to the current transaction, so it doesn’t leak into later queries. Use these switches for **diagnosis** only, never in production code. To steer plans for real, fix statistics, indexes or the query itself (PostgreSQL has no built-in hints; the `pg_hint_plan` extension adds them).',
      scene: { sql: 'SET LOCAL enable_seqscan = off;   -- this run only\nEXPLAIN ANALYZE\nSELECT * FROM employees\nWHERE emp_id = 11;' },
    },
    {
      label: 'Index Only',
      tag: 'concept',
      title: 'Index Only Scan, and Bitmap scans',
      body:
        'This query asks only for emp_id, which is inside the index itself. So the plan becomes an **Index Only Scan**: it answers from the index without needing the table’s columns. When many rows match, you’ll also meet **Bitmap** scans: first collect matching row addresses from the index, then read each needed table page once.',
      analogy: 'Index Only: the index already holds the answer. Bitmap: you list every page number first, then visit the pages in order instead of zig-zagging.',
      deeper:
        '```text\nIndex Only Scan using employees_pkey on employees\n  Index Cond: (emp_id < 5)\n  Heap Fetches: 4\n```\n\n`Heap Fetches: 4` means 4 rows still needed a table visit to check visibility, because the visibility map isn’t set yet (no VACUUM has run). After `VACUUM employees`, it drops to 0.\n\nThe scan family:\n\n- **Seq Scan**: read all pages.\n- **Index Scan**: index, then one heap fetch per row, in index order.\n- **Index Only Scan**: index only (if pages are all-visible).\n- **Bitmap Index Scan → Bitmap Heap Scan**: build a bitmap of matching pages, then read them in physical order; `Recheck Cond` re-tests rows when the bitmap is lossy. It can also combine indexes with BitmapAnd/BitmapOr.',
      scene: { sql: 'SET LOCAL enable_seqscan = off;\nEXPLAIN ANALYZE\nSELECT emp_id FROM employees\nWHERE emp_id < 5;' },
    },
    {
      label: 'Joins',
      tag: 'concept',
      title: 'Three ways to join',
      body:
        'Joins have plan nodes too. **Nested Loop**: for each row on one side, look up matches on the other; great when one side is small. **Hash Join**: build a lookup table (a **hash**) from the smaller side, then stream the other side through it. **Merge Join**: sort both sides by the key and zip them together. Here the planner picks a Hash Join.',
      analogy: 'Nested loop: for each guest, search the whole list for their table. Hash: first make a quick-lookup card box of tables. Merge: sort both lists alphabetically and walk down them together.',
      deeper:
        '```text\nHash Join\n  Hash Cond: (e.dept_id = d.dept_id)\n  ->  Seq Scan on employees e\n  ->  Hash\n        ->  Seq Scan on departments d\n```\n\n- **Nested Loop**: cost ≈ outer rows × inner lookup. Best when the outer side is small and the inner side has an index on the join key.\n- **Hash Join**: one pass over each side; needs equality (`=`) and memory (`work_mem`) for the hash table. The usual choice for big unsorted inputs.\n- **Merge Join**: both inputs sorted on the key (by index or a Sort node); good for large inputs already in order, and works for range-style merges.\n\nTo see the others, add `SET LOCAL enable_hashjoin = off;` before the EXPLAIN (Merge Join), or also `SET LOCAL enable_mergejoin = off;` (Nested Loop).',
      scene: {
        sql: 'ANALYZE employees, departments;\nEXPLAIN ANALYZE\nSELECT e.name, d.name AS dept\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id;',
      },
    },
    {
      label: 'Estimates',
      tag: 'problem',
      title: 'When the guess is wrong',
      body:
        'The planner chooses by **estimating** how many rows each step returns. We build a 100,000-row readings table where 99% of rows say "ok". Before the planner has any facts about it, it guesses only **500** rows will match, but **99,000** actually do. Based on that bad guess, it picks a Bitmap index scan for a query that touches almost every row.',
      analogy: 'The sat-nav thinks the road is empty and sends you down it, straight into a traffic jam it didn’t know about.',
      deeper:
        '```text\nBitmap Heap Scan on readings  (cost=… rows=500 …) (actual … rows=99000 …)\n  Recheck Cond: (status = \'ok\'::text)\n```\n\nWithout statistics, PostgreSQL assumes an equality filter matches about 0.5% of rows (500 of 100,000). The real selectivity is 99%. A mismatch of 10× or more between `rows=` (estimated) and `actual … rows=` is the number-one cause of bad plans: wrong scan type, wrong join type (a Nested Loop that loops 99,000 times instead of 500), or too little memory for a hash.\n\nCommon causes: stale statistics after bulk loads, skewed data, correlated columns (`city` and `zip`), and functions or expressions the planner can’t see into.',
      scene: {
        sql: 'DROP TABLE IF EXISTS readings;\nCREATE TABLE readings AS\nSELECT g AS id, g % 100 AS sensor_id,\n       CASE WHEN g % 100 = 0 THEN \'error\' ELSE \'ok\' END AS status\nFROM generate_series(1, 100000) AS g;\nCREATE INDEX ON readings (status);\nEXPLAIN ANALYZE SELECT * FROM readings WHERE status = \'ok\';',
      },
    },
    {
      label: 'Statistics',
      tag: 'technique',
      title: 'ANALYZE gives the planner real facts',
      body:
        '**ANALYZE** samples the table and saves **statistics**: how many rows there are, the most common values and how often they appear. Run it, and the estimate jumps to about 99,000 rows, matching reality. Now the planner knows nearly every row matches, so it switches to a plain **Seq Scan**, the right choice here. This step uses the table from the previous step.',
      analogy: 'The sat-nav downloads live traffic data. Now its forecast matches the road, and it picks the sensible route.',
      deeper:
        'Statistics live in `pg_statistic` (readable via `pg_stats`): `null_frac`, `n_distinct`, **most common values** with their frequencies, a **histogram** of the rest, and physical **correlation**.\n\n```sql\nSELECT attname, n_distinct, most_common_vals, most_common_freqs\nFROM pg_stats WHERE tablename = \'readings\';\n```\n\n- Autovacuum runs `ANALYZE` automatically after enough changes; run it yourself after bulk loads.\n- Raise detail for skewed columns: `ALTER TABLE readings ALTER COLUMN status SET STATISTICS 1000;`\n- For correlated columns: `CREATE STATISTICS … (dependencies) ON city, zip FROM …`.\n\nTry `status = \'error\'` (1% of rows): the planner now correctly picks an index.',
      callout: { kind: 'tip', text: 'After loading lots of data, run ANALYZE. Fresh statistics fix many "mysteriously slow" queries.' },
      scene: { sql: 'ANALYZE readings;\nEXPLAIN ANALYZE SELECT * FROM readings WHERE status = \'ok\';' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: read the plan, check the rows',
      body:
        '**EXPLAIN** shows the plan; **EXPLAIN ANALYZE** runs it and adds real times and rows. Read the tree inside out. Know the scans (Seq, Index, Index Only, Bitmap) and the joins (Nested Loop, Hash, Merge). Compare estimated and actual rows, and run **ANALYZE** when they disagree. Here the rare "error" value correctly uses the index.',
      deeper:
        'A debugging routine for a slow query:\n\n1. `EXPLAIN (ANALYZE, BUFFERS)` it (in a transaction you roll back if it writes).\n2. Find the node with the biggest actual time (remember × loops).\n3. Compare `rows=` estimated vs `actual rows`; a 10× gap points at statistics.\n4. Look for Seq Scans with large `Rows Removed by Filter`, Sorts spilling to disk, and Nested Loops with huge loop counts.\n5. Fix: an index (right column order), a sargable rewrite, `ANALYZE` or extended statistics, more `work_mem`, or fewer rows earlier.\n\nProduction helpers: `auto_explain` logs plans of slow queries; `pg_stat_statements` finds the queries worth tuning.',
      scene: { sql: 'EXPLAIN ANALYZE\nSELECT * FROM readings\nWHERE status = \'error\';' },
    },
  ],
  devNotes: [
    'Always use `EXPLAIN (ANALYZE, BUFFERS)` on realistic data before and after an optimization; quote actual times and buffers, not costs.',
    'Enable `pg_stat_statements` in production to find the queries with the highest total time, then EXPLAIN those.',
    'Use `auto_explain` (with `log_min_duration`) to capture plans of slow queries as they really ran.',
    'Run `ANALYZE` after bulk loads and big deletes; check `pg_stat_user_tables.last_autoanalyze` when plans suddenly change.',
    'Never leave `enable_*` planner switches in application code; they are diagnostic tools.',
  ],
  interview: [
    {
      q: 'What is the difference between EXPLAIN and EXPLAIN ANALYZE?',
      a: '`EXPLAIN` shows the planner’s chosen plan with **estimates** (cost, rows, width) without running the query. `EXPLAIN ANALYZE` actually executes it and adds **actuals**: time per node, real row counts, loops, and with `BUFFERS` the pages hit or read. Use ANALYZE to compare estimated vs actual rows, which reveals bad statistics. Because it runs the statement, wrap data-changing queries in `BEGIN; … ROLLBACK;`.',
    },
    {
      q: 'Compare Nested Loop, Hash Join and Merge Join.',
      a: '**Nested Loop**: for each outer row, probe the inner side; ideal when the outer side is small and the inner side has an index on the join key; terrible when both are big. **Hash Join**: build a hash table on the smaller input, then probe it with the other; one pass each, equality joins only, needs `work_mem`. **Merge Join**: both inputs sorted on the key (via indexes or sorts), then merged in one pass; good for large pre-sorted inputs. The planner picks among them using row estimates, which is why bad estimates cause bad joins.',
    },
    {
      q: 'Why might PostgreSQL choose a Seq Scan even though an index exists?',
      a: 'Because it estimates the scan to be cheaper. Typical reasons: the table is tiny (one or a few pages); the predicate matches a large fraction of rows, so random heap fetches would cost more than one sequential pass; the predicate isn’t sargable (function on the column, leading wildcard, type cast); a composite index’s leading column isn’t used; or statistics are stale and the estimate is wrong. Check with `EXPLAIN ANALYZE`, run `ANALYZE`, and only use `enable_seqscan = off` to diagnose.',
    },
    {
      q: 'The estimated rows are 50 but the actual rows are 500,000. What do you do?',
      a: 'That gap means the planner is working from bad information, and any plan built on it (a Nested Loop, say) may be awful. First run `ANALYZE` on the table, since statistics may be stale after a bulk load. If the column is skewed, raise its statistics target (`ALTER COLUMN … SET STATISTICS 1000`). If columns are correlated, add `CREATE STATISTICS` (dependencies, ndistinct, MCV). If an expression hides the column, rewrite it or add an expression index (which also gets statistics). Then re-check the plan.',
    },
  ],
  pitfalls: [
    'Running `EXPLAIN ANALYZE` on an `UPDATE` or `DELETE` outside a transaction, which really changes the data.',
    'Reading costs as milliseconds; they are abstract units, so compare plans by actual times with ANALYZE.',
    'Forgetting to multiply per-loop numbers by `loops` in nested plans.',
    'Tuning on a tiny dev database and concluding that an index is useless because the plan shows a Seq Scan.',
  ],
};

/* ───────────────────────── Lesson 4: Query optimization (SqlPlayground) ───────────────────────── */
const queryOptimization: Lesson = {
  id: 'sq-query-optimization',
  title: 'Query Optimization Patterns',
  minutes: 16,
  level: 'Advanced',
  summary: 'The habits that keep queries fast: sargable filters, fewer columns, no N+1 loops, keyset pagination, EXISTS instead of DISTINCT, and batched writes.',
  bigIdea: 'A fast query is like a smart shopping trip: ask for things the way the shop has them shelved, take only what you need, and make one trip instead of fifty.',
  learn: [
    'Write sargable filters that can use an index',
    'Why leading-wildcard LIKE and functions on columns are slow',
    'Select only the columns you need',
    'Spot and fix the N+1 query problem',
    'Keyset pagination, EXISTS instead of DISTINCT, and batched writes',
  ],
  visual: { type: 'custom', widget: 'SqlPlayground' },
  steps: [
    {
      label: 'Big table',
      tag: 'problem',
      title: 'A table big enough to feel slow',
      body:
        'Our company tables are too small to show slowness. So we build **big_orders** with 100,000 rows using `generate_series` (a function that counts 1, 2, 3…). We add indexes on order_date and code, and a primary key on order_id. The later steps in this lesson use this table. If you reset the database, run this step again.',
      analogy: 'You can’t practise packing for a long trip with one sock. We need a full suitcase first.',
      deeper:
        '`generate_series(1, 100000)` returns the numbers 1 to 100,000; each becomes a row:\n\n- `customer_id`: 5,000 customers, 20 orders each\n- `order_date`: spread evenly over the 366 days of 2024\n- `code`: text like `ORD-4242`\n\n`ANALYZE` gives the planner statistics straight away. This is a handy pattern for testing performance on any machine:\n\n```sql\nINSERT INTO t SELECT g, md5(g::text) FROM generate_series(1, 1000000) g;\n```\n\nIn real projects, test against production-sized (anonymized) data; a query that is instant on 1,000 rows can take minutes on 100 million.',
      scene: {
        sql: 'DROP TABLE IF EXISTS big_orders;\nCREATE TABLE big_orders AS\nSELECT g AS order_id, (g % 5000) + 1 AS customer_id,\n       DATE \'2024-01-01\' + (g % 366) AS order_date, \'ORD-\' || g AS code\nFROM generate_series(1, 100000) AS g;\nCREATE INDEX ON big_orders (order_date); CREATE INDEX ON big_orders (code);\nALTER TABLE big_orders ADD PRIMARY KEY (order_id); ANALYZE big_orders;\nSELECT COUNT(*) AS order_rows FROM big_orders;',
      },
    },
    {
      label: 'Not sargable',
      tag: 'problem',
      title: 'A function on the column hides the index',
      body:
        'We want March’s orders, so we write `EXTRACT(MONTH FROM order_date) = 3`. The plan is a **Seq Scan** over all 100,000 rows, throwing away 91,514. Why? The index is sorted by order_date, not by "month of order_date". Wrapping the column in a function means the database must calculate it for **every** row.',
      analogy: 'The shop shelves food by date. Asking "anything made in a March, any year" means checking every shelf, not just walking to one spot.',
      deeper:
        'A predicate is **sargable** (Search ARGument ABLE) when the database can use an index to find matching rows: `indexed_column <operator> constant`.\n\nNot sargable (the column is hidden inside an expression):\n\n```sql\nWHERE EXTRACT(MONTH FROM order_date) = 3\nWHERE lower(email) = \'x\'          -- without an expression index\nWHERE price * 1.18 > 1000\nWHERE customer_id + 0 = 42\nWHERE CAST(code AS INT) = 5       -- casts on the column\n```\n\n```text\nSeq Scan on big_orders\n  Filter: (EXTRACT(month FROM order_date) = \'3\'::numeric)\n  Rows Removed by Filter: 91514\n```\n\nNote also that "month = 3" means March of **every** year, which is rarely what you meant.',
      scene: {
        sql: 'EXPLAIN ANALYZE\nSELECT COUNT(*) FROM big_orders\nWHERE EXTRACT(MONTH FROM order_date) = 3;',
      },
    },
    {
      label: 'Sargable',
      tag: 'technique',
      title: 'Rewrite it as a range on the bare column',
      body:
        'Same question, asked differently: order_date **from** 1 March **up to but not including** 1 April. Now the column stands alone, so the database can jump to 1 March in the index and read forward. The plan switches to a **Bitmap Index Scan** and touches far fewer pages. It finds the same 8,486 rows.',
      analogy: 'Now you say "the March shelf, please". The assistant walks straight to it.',
      deeper:
        '```sql\nWHERE order_date >= DATE \'2024-03-01\'\n  AND order_date <  DATE \'2024-04-01\'   -- half-open range\n```\n\nThe half-open range (`>=` start, `<` next start) is correct for both `DATE` and `TIMESTAMP` columns; `BETWEEN \'2024-03-01\' AND \'2024-03-31\'` silently drops times after midnight on the 31st for timestamps.\n\nMore sargable rewrites:\n\n- `WHERE price * 1.18 > 1000` → `WHERE price > 1000 / 1.18`\n- `WHERE date(created_at) = \'2024-03-05\'` → `created_at >= \'2024-03-05\' AND created_at < \'2024-03-06\'`\n- `WHERE COALESCE(dept_id, 0) = 2` → `WHERE dept_id = 2`\n\nIf you truly need the expression, add an expression index on exactly that expression.',
      callout: { kind: 'key', text: 'Keep the indexed column bare on one side of the comparison. Move the maths to the constant side.' },
      scene: {
        sql: 'EXPLAIN ANALYZE\nSELECT COUNT(*) FROM big_orders\nWHERE order_date >= DATE \'2024-03-01\'\n  AND order_date <  DATE \'2024-04-01\';',
      },
    },
    {
      label: 'LIKE %…',
      tag: 'problem',
      title: 'A leading wildcard can’t use the index',
      body:
        '`LIKE \'%4242\'` means "ends with 4242". The index on code is sorted from the **first** letter, like a dictionary. Words ending in 4242 are scattered everywhere, so it must scan all 100,000 rows. Change the pattern to `\'ORD-4242%\'` ("starts with") and run again: the plan becomes an **Index Scan**.',
      analogy: 'A dictionary helps you find words starting with "cat". It’s no help finding words ending in "cat"; you’d have to read every page.',
      deeper:
        'A B-tree can serve `LIKE \'abc%\'` (a prefix) by turning it into a range: `code >= \'ORD-4242\' AND code < \'ORD-4243\'`. That works here because this database uses the `C` collation; with other collations you need an index built with `text_pattern_ops`.\n\n```sql\nCREATE INDEX ON big_orders (code text_pattern_ops);\n```\n\nFor `%abc` or `%abc%`:\n\n- **Trigram GIN index** (`pg_trgm`): `CREATE INDEX ON t USING gin (code gin_trgm_ops);` makes `LIKE \'%abc%\'` and `ILIKE` indexable.\n- **Full-text search** (`tsvector`) for words in documents.\n- For suffix searches, index `reverse(code)` and search `reverse(code) LIKE \'2424%\'`.\n\n`ILIKE` (case-insensitive) also can’t use a plain B-tree.',
      callout: { kind: 'tip', text: 'Edit the pattern to \'ORD-4242%\' and press Run. Compare the plan and the execution time.' },
      scene: {
        sql: 'EXPLAIN ANALYZE\nSELECT * FROM big_orders\nWHERE code LIKE \'%4242\';',
      },
    },
    {
      label: 'Columns',
      tag: 'technique',
      title: 'Select only the columns you need',
      body:
        '`SELECT *` drags every column back, even ones you never use. Here we ask for just order_id, which is in the primary-key index. The plan is an **Index Only Scan**: the answer comes from the index without needing the table’s other columns. Change `order_id` to `*` and run again: it becomes a normal Index Scan with wider rows.',
      analogy: 'It’s like asking the shop for just the milk instead of "one of everything on aisle 4". Less to carry, quicker at the till.',
      deeper:
        'Why `SELECT *` hurts in production:\n\n- More bytes read, sent over the network and parsed by the app (watch `width=` in the plan).\n- Prevents **Index Only Scans** and covering indexes.\n- Pulls large `TEXT`/`JSONB` values that are stored out of line (TOAST) and must be fetched separately.\n- Breaks or changes app behaviour when someone adds a column.\n\n```text\nIndex Only Scan using big_orders_pkey on big_orders\n  Index Cond: ((order_id >= 1000) AND (order_id <= 1100))\n  Heap Fetches: 101\n```\n\n`Heap Fetches: 101`: the table was never vacuumed, so visibility still had to be checked per row; after `VACUUM big_orders` it drops to 0. `SELECT *` is fine for quick exploration, not for application queries.',
      scene: {
        sql: 'EXPLAIN ANALYZE\nSELECT order_id FROM big_orders\nWHERE order_id BETWEEN 1000 AND 1100;',
      },
    },
    {
      label: 'N+1',
      tag: 'problem',
      title: 'The N+1 problem',
      body:
        'Code often does this: one query fetches 7 customers, then a loop runs **one more query per customer** to fetch their orders. That’s 1 + 7 = 8 trips to the database. With 1,000 customers it is 1,001 trips, each with its own delay. A single **JOIN** gets everything in one trip. This is the **N+1 problem**, very common with ORMs.',
      analogy: 'It’s like driving to the shop once for the shopping list, then once more for every item on it, instead of buying everything in one trip.',
      deeper:
        'An **ORM** (Object-Relational Mapper, like Hibernate, Django ORM, ActiveRecord, Entity Framework, Prisma) makes it easy to write:\n\n```python\nfor c in Customer.objects.all():      # 1 query\n    print(c.name, c.orders.count())   # +1 query per customer\n```\n\nFixes:\n\n- **Join or aggregate in SQL** (this step).\n- **Eager loading**: `select_related` / `prefetch_related` (Django), `includes` (Rails), `JOIN FETCH` / `@EntityGraph` (JPA), `Include` (EF).\n- **Batch by ids**: `SELECT * FROM orders WHERE customer_id = ANY($1)` with all ids at once, as DataLoader does in GraphQL.\n\nDetect it by logging SQL per request and watching for the same query repeated with different ids.',
      callout: { kind: 'warn', text: 'Each query costs a network round trip, often 0.5–2 ms or more. Hundreds of tiny queries per page add up fast, even if each one is "fast".' },
      scene: {
        sql: '-- N+1: SELECT * FROM customers; then, for EACH customer:\n--      SELECT COUNT(*) FROM orders WHERE customer_id = ?;\n-- One round trip instead:\nSELECT c.customer_id, c.name, COUNT(o.order_id) AS orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.name\nORDER BY c.customer_id;',
      },
    },
    {
      label: 'Keyset',
      tag: 'technique',
      title: 'Keyset pagination beats OFFSET',
      body:
        'Showing page 9,001 with `LIMIT 10 OFFSET 90000` makes the database walk past 90,000 rows just to throw them away. **Keyset pagination** remembers the last id you showed and asks for "the next 10 after it": `WHERE order_id > 90000`. The index jumps straight there, and every page is equally fast.',
      analogy: 'OFFSET is counting 90,000 pages from the start of a book every time. Keyset is using a bookmark.',
      deeper:
        'With `OFFSET 90000` the plan reads and discards 90,010 index entries:\n\n```text\nLimit (actual … rows=10)\n  ->  Index Scan using big_orders_pkey (actual … rows=90010)\n```\n\nKeyset (also called *seek* or cursor pagination):\n\n```sql\nSELECT * FROM big_orders\nWHERE order_id > :last_seen_id\nORDER BY order_id\nLIMIT 10;\n\n-- sorting by a non-unique column: add a tiebreaker\nWHERE (order_date, order_id) < (:last_date, :last_id)\nORDER BY order_date DESC, order_id DESC\n```\n\nTrade-offs: you can’t jump to an arbitrary page number, but results stay stable when rows are inserted (OFFSET can skip or repeat rows). Used for infinite scroll and APIs (`?after=cursor`).',
      callout: { kind: 'tip', text: 'Change the query to `ORDER BY order_id LIMIT 10 OFFSET 90000` (no WHERE) and compare the execution times.' },
      scene: {
        sql: 'EXPLAIN ANALYZE\nSELECT * FROM big_orders\nWHERE order_id > 90000\nORDER BY order_id\nLIMIT 10;',
      },
    },
    {
      label: 'DISTINCT',
      tag: 'tradeoff',
      title: 'DISTINCT as a band-aid',
      body:
        'Question: which customers have a delivered order? Joining customers to orders gives a row for **every** delivered order: 9 rows, with Anil three times. Slapping **DISTINCT** on top hides the repeats but still builds them first, then sorts them away. **EXISTS** asks the real question, "is there at least one?", and returns the 5 customers directly.',
      analogy: 'It’s like printing a guest list from every receipt and then crossing out the repeats, instead of just asking "who has a receipt?"',
      deeper:
        '```sql\n-- band-aid: build duplicates, then remove them\nSELECT DISTINCT c.name\nFROM customers c JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = \'delivered\';\n```\n\nA DISTINCT added "because the results had duplicates" often hides a join that is wrong or too wide (a missing join condition, or a 1:N join you didn’t mean). Fixes:\n\n- **Semi-join** with `EXISTS` (or `IN`): stops at the first match per customer; the plan shows a `Semi Join`.\n- Aggregate first, then join: `JOIN (SELECT customer_id, SUM(…) FROM orders GROUP BY 1) t …`.\n- Fix the join condition.\n\nDISTINCT is fine when uniqueness is truly the question (for example, "which cities do customers live in?").',
      scene: {
        sql: 'SELECT c.name\nFROM customers c\nWHERE EXISTS (SELECT 1 FROM orders o\n              WHERE o.customer_id = c.customer_id\n                AND o.status = \'delivered\')\nORDER BY c.name;',
      },
    },
    {
      label: 'Batch writes',
      tag: 'technique',
      title: 'Batch your writes',
      body:
        'Inserting 10,000 rows one at a time means 10,000 statements, 10,000 trips and, in autocommit, 10,000 commits. Each commit waits for the disk to confirm. One statement that inserts all 10,000 rows does the same job in a single trip and a single commit. Here it fills an events table in one go.',
      analogy: 'It’s like carrying shopping in from the car one item per trip, versus loading everything into one big box.',
      deeper:
        'Options, roughly slowest to fastest:\n\n1. Single-row `INSERT`s in autocommit: a round trip and a WAL flush each.\n2. The same inside one transaction (`BEGIN … COMMIT`): one flush.\n3. Multi-row `INSERT … VALUES (…), (…), …` in batches of hundreds to thousands, or `INSERT … SELECT`.\n4. `COPY events FROM STDIN` (or `\\copy` in psql): the bulk-load path.\n\n```sql\nINSERT INTO events (event_id, user_id, kind)\nSELECT * FROM unnest($1::int[], $2::int[], $3::text[]);  -- arrays from the app\n```\n\nFor huge loads: drop or defer non-essential indexes and rebuild them afterwards, and run `ANALYZE` at the end. Batch big UPDATE/DELETE jobs too, but in chunks, to keep locks short.',
      scene: {
        sql: 'DROP TABLE IF EXISTS events;\nCREATE TABLE events (event_id INT PRIMARY KEY, user_id INT, kind TEXT);\n-- one statement, one round trip, one commit (not 10,000 of each):\nINSERT INTO events\nSELECT g, (g % 7) + 1, \'click\' FROM generate_series(1, 10000) AS g;\nSELECT COUNT(*) AS events, COUNT(DISTINCT user_id) AS users FROM events;',
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: put it all together',
      body:
        'Keep indexed columns bare (**sargable**), avoid leading wildcards, select only needed columns, kill **N+1** loops with joins or batching, page with **keysets**, use **EXISTS** instead of DISTINCT band-aids, and **batch** writes. This final query uses a composite index on (customer_id, order_date) to return a customer’s 5 latest orders with no sort at all.',
      deeper:
        '```text\nLimit\n  ->  Index Scan using big_orders_cust_date on big_orders\n        Index Cond: (customer_id = 42)\n```\n\nNo Sort node: the index already returns that customer’s rows newest first, and Limit stops after 5.\n\nOptimization checklist:\n\n1. Measure first (`pg_stat_statements`, `EXPLAIN (ANALYZE, BUFFERS)`).\n2. Reduce rows early: sargable filters, the right composite index.\n3. Reduce columns: no `SELECT *`; aim for index-only scans on hot paths.\n4. Reduce round trips: no N+1, batch reads and writes.\n5. Paginate with keysets; avoid big OFFSETs.\n6. Fix joins rather than adding DISTINCT.\n7. Keep statistics fresh; re-measure after every change.',
      scene: {
        sql: 'CREATE INDEX IF NOT EXISTS big_orders_cust_date\n  ON big_orders (customer_id, order_date DESC);\nEXPLAIN ANALYZE\nSELECT order_id, order_date FROM big_orders\nWHERE customer_id = 42\nORDER BY order_date DESC\nLIMIT 5;',
      },
    },
  ],
  devNotes: [
    'Log the number of SQL queries per request in development; a page making dozens of near-identical queries is an N+1 bug.',
    'Use half-open ranges (`>= start AND < next_start`) for date and timestamp filters; they are sargable and correct for timestamps.',
    'Return cursors (the last seen sort key) from list APIs instead of page numbers, and back them with a matching composite index.',
    'Bulk-load with `COPY` or multi-row inserts inside a transaction; for one-off huge loads, create secondary indexes after loading.',
    'Treat every DISTINCT in a code review as a question: is it the real requirement, or hiding a bad join?',
  ],
  interview: [
    {
      q: 'What does "sargable" mean? Give examples.',
      a: 'A predicate is sargable when the engine can use an index to seek to matching rows, which usually means the indexed column appears bare: `col = 5`, `col > \'2024-03-01\'`, `col LIKE \'abc%\'`. Non-sargable forms hide the column in an expression: `YEAR(order_date) = 2024`, `lower(email) = …`, `price * 1.18 > 1000`, `col LIKE \'%abc\'`, or an implicit cast. Rewrite to put the maths on the constant side (`order_date >= \'2024-01-01\' AND order_date < \'2025-01-01\'`), or create an expression index matching the expression exactly.',
    },
    {
      q: 'What is the N+1 query problem, and how do you fix it?',
      a: 'Fetching a list with one query, then running one extra query per item to load related data, so N items cost N+1 round trips. It typically comes from ORM lazy loading in a loop. Each query may be fast, but the round-trip latency adds up and loads the database. Fixes: a single JOIN or aggregate query; ORM eager loading (`select_related`/`prefetch_related`, `includes`, `JOIN FETCH`, `Include`); or batching by ids (`WHERE customer_id = ANY(:ids)`, DataLoader). Detect it with per-request query counts or APM traces.',
    },
    {
      q: 'Why is OFFSET pagination slow on deep pages, and what is the alternative?',
      a: '`LIMIT 10 OFFSET 90000` must produce and discard 90,000 rows before returning 10, so cost grows linearly with the page number; it can also skip or repeat rows if data changes between requests. **Keyset pagination** remembers the last sort key and asks for `WHERE (sort_key, id) > (:last_key, :last_id) ORDER BY sort_key, id LIMIT 10`. With a matching index, every page is an index seek plus 10 rows, which is constant time. The trade-off: no jumping to arbitrary page numbers.',
    },
    {
      q: 'A query returns duplicates, and a colleague adds DISTINCT. What would you check?',
      a: 'Why the duplicates exist. Usually a join multiplies rows: a 1:N join (customer → orders) when you only wanted to know whether a match exists, a missing join condition, or joining two independent 1:N children (fan-out). DISTINCT hides this but still builds every duplicate and then sorts or hashes them away, and it can hide wrong totals in aggregates. Better: `EXISTS` for "has at least one", aggregate the child table before joining, or fix the join keys. Keep DISTINCT only when unique values are the actual requirement.',
    },
  ],
  pitfalls: [
    'Wrapping indexed columns in functions (`DATE(created_at)`, `lower(email)`) and wondering why the index isn’t used.',
    'Using `BETWEEN \'2024-03-01\' AND \'2024-03-31\'` on a timestamp column, which misses everything after midnight on the 31st.',
    'Fixing duplicate rows with DISTINCT instead of fixing the join, which can also inflate SUM and COUNT results.',
    'Optimizing without measuring: always compare EXPLAIN ANALYZE before and after on realistic data.',
  ],
};

const chapter: Chapter = {
  id: 'sq-index',
  num: 8,
  title: 'Indexes & Query Performance',
  blurb: 'See how B-tree indexes turn full scans into quick lookups, design composite and covering indexes, read EXPLAIN plans and fix the classic slow-query patterns.',
  lessons: [howIndexesWork, compositeCovering, explainPlans, queryOptimization],
  quiz: [
    {
      q: 'Roughly how does the cost of a B-tree index lookup grow as a table grows from n rows to many more?',
      options: ['O(1): it never changes', 'O(log n): it grows very slowly', 'O(n): it doubles when the table doubles', 'O(n log n)'],
      answer: 1,
      explain: 'Each level of the tree multiplies its reach by the fan-out (hundreds of keys per page), so millions of rows need only 3–4 levels.',
    },
    {
      q: 'There is an index on (dept_id, salary). Which query can NOT search it efficiently?',
      options: [
        'WHERE dept_id = 2',
        'WHERE dept_id = 2 AND salary > 60000',
        'WHERE salary > 60000',
        'WHERE dept_id = 2 ORDER BY salary',
      ],
      answer: 2,
      explain: 'The leftmost-prefix rule: the index is sorted by dept_id first, so a filter on salary alone has no single place to start in the tree.',
    },
    {
      q: 'A query reads only columns stored in an index, and the plan shows no table access. What is this plan node called?',
      options: ['Bitmap Heap Scan', 'Seq Scan', 'Index Scan', 'Index Only Scan'],
      answer: 3,
      explain: 'An Index Only Scan answers from a covering index without fetching heap rows (as long as the pages are marked all-visible).',
    },
    {
      q: 'EXPLAIN ANALYZE on our 15-row employees table shows a Seq Scan for `WHERE emp_id = 11`, even though emp_id is the primary key. Why?',
      options: [
        'The whole table fits on one page, so scanning it is cheaper than reading index pages plus the table page',
        'Primary-key indexes are never used for equality lookups',
        'EXPLAIN ANALYZE always disables indexes',
        'The index is corrupted and must be rebuilt',
      ],
      answer: 0,
      explain: 'The planner chooses by estimated cost. One sequential page read beats an index descent followed by a random heap read.',
    },
    {
      q: 'Which WHERE clause is sargable for an index on order_date?',
      options: [
        'WHERE EXTRACT(MONTH FROM order_date) = 3',
        'WHERE order_date >= DATE \'2024-03-01\' AND order_date < DATE \'2024-04-01\'',
        'WHERE order_date::text LIKE \'2024-03%\'',
        'WHERE order_date + 1 = DATE \'2024-03-16\'',
      ],
      answer: 1,
      explain: 'Only the half-open range keeps the column bare, so the index can seek to 1 March and read forward. The others hide the column inside an expression or cast.',
    },
    {
      q: 'A page lists 50 customers, then runs one query per customer to load their orders. What is this, and what is the fix?',
      options: [
        'A deadlock; add a lock timeout',
        'Index bloat; run REINDEX',
        'The N+1 problem; load the orders with one JOIN or one batched query by customer ids',
        'A cartesian product; add DISTINCT',
      ],
      answer: 2,
      explain: 'One list query plus N per-item queries means N+1 round trips. Eager loading, a join, or `WHERE customer_id = ANY(:ids)` turns it into one or two queries.',
    },
    {
      q: 'In EXPLAIN ANALYZE, a node shows rows=500 estimated but actual rows=99000. What is the most likely first fix?',
      options: [
        'Add DISTINCT to the query',
        'Increase the LIMIT',
        'Switch from EXPLAIN ANALYZE to EXPLAIN',
        'Run ANALYZE on the table so the planner has up-to-date statistics',
      ],
      answer: 3,
      explain: 'A large gap between estimated and actual rows usually means missing or stale statistics; ANALYZE refreshes them, and the planner can then pick a better plan.',
    },
  ],
  terms: {
    ORM: { full: 'Object-Relational Mapper', desc: 'A library that maps database rows to objects in code, such as Hibernate, Django ORM or Prisma.' },
    GIN: { full: 'Generalized Inverted Index', desc: 'A PostgreSQL index type mapping each element (JSON key, array item, word) to the rows that contain it.' },
    GiST: { full: 'Generalized Search Tree', desc: 'A PostgreSQL index framework for geometric data, ranges and nearest-neighbour searches.' },
    BRIN: { full: 'Block Range Index', desc: 'A tiny PostgreSQL index storing min/max values per range of table pages; great for huge, naturally ordered tables.' },
    TID: { full: 'Tuple Identifier', desc: 'A row’s physical address in PostgreSQL: page number plus slot within the page.' },
    HOT: { full: 'Heap-Only Tuple', desc: 'A PostgreSQL update that skips index changes because no indexed column changed and the new row fits on the same page.' },
    TOAST: { full: 'The Oversized-Attribute Storage Technique', desc: 'How PostgreSQL stores large column values out of line, compressed, in a separate table.' },
  },
};

export default chapter;
