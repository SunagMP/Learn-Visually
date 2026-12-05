import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Transactions & ACID (sequence) ───────────────────────── */
const transactionsAcid: Lesson = {
  id: 'sq-transactions-acid',
  title: 'Transactions & ACID',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A transaction bundles several changes so they all happen together, or none of them happen at all.',
  bigIdea: 'A transaction is like a bank transfer: money leaves one account and lands in the other, or the whole thing is cancelled. Never half.',
  learn: [
    'Why several changes sometimes have to succeed or fail together',
    'How BEGIN, COMMIT and ROLLBACK group statements into one unit',
    'What the four ACID promises mean',
    'How SAVEPOINT undoes just part of a transaction',
    'What autocommit and the write-ahead log do behind the scenes',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'app', label: 'Your app', kind: 'app' },
      { id: 'pg', label: 'PostgreSQL', kind: 'db' },
      { id: 'wal', label: 'WAL on disk', kind: 'disk' },
    ],
    messages: [
      { from: 'app', to: 'pg', label: 'BEGIN', tone: 'ctrl', detail: 'Start one all-or-nothing unit' },
      { from: 'app', to: 'pg', label: 'INSERT INTO orders … (113, 7, …)', tone: 'req', detail: 'Gita places her first order' },
      { from: 'app', to: 'pg', label: 'INSERT INTO order_items … (113, 2, 1, 3000)', tone: 'req', detail: 'One pair of headphones' },
      { from: 'app', to: 'pg', label: 'Other sessions cannot see order 113 yet', tone: 'data', note: true },
      { from: 'app', to: 'pg', label: 'COMMIT', tone: 'ctrl' },
      { from: 'pg', to: 'wal', label: 'append WAL record + fsync', tone: 'data', detail: 'Write the change log first' },
      { from: 'wal', to: 'pg', label: 'safely on disk', tone: 'ok' },
      { from: 'pg', to: 'app', label: 'COMMIT ✓', tone: 'ok', detail: 'Now everyone can see it, and a crash cannot undo it' },
      { from: 'app', to: 'pg', label: 'BEGIN', tone: 'ctrl', detail: 'A second transaction: pay rises' },
      { from: 'app', to: 'pg', label: 'UPDATE employees SET salary = salary * 1.10 WHERE dept_id = 2', tone: 'req' },
      { from: 'app', to: 'pg', label: 'SAVEPOINT before_fix', tone: 'ctrl', detail: 'A bookmark inside the transaction' },
      { from: 'app', to: 'pg', label: 'UPDATE employees SET salary = 0 WHERE emp_id = 9', tone: 'req', detail: 'Oops: a typo' },
      { from: 'pg', to: 'app', label: 'ERROR: violates check constraint "employees_salary_check"', tone: 'bad' },
      { from: 'app', to: 'pg', label: 'ROLLBACK TO SAVEPOINT before_fix', tone: 'ctrl', detail: 'Undo only the typo' },
      { from: 'app', to: 'pg', label: 'COMMIT', tone: 'ok', detail: 'The 10% raise for Sales is kept' },
    ],
  },
  steps: [
    {
      label: 'Half done',
      tag: 'problem',
      title: 'What if the power cuts out halfway?',
      body:
        'Gita places an order. The app must save two things: the order itself, and the item inside it. What if the server crashes after the first save but before the second? Now there is an order with nothing in it. The data is **broken**. We need a way to say: “these changes belong together.”',
      analogy: 'Imagine moving money between two bank accounts. If the money leaves your account but never arrives in your friend’s, it has simply vanished. A bank can never allow that.',
      deeper:
        'Real business actions touch several rows or tables. Placing order 113 means one row in `orders` **and** one or more rows in `order_items`. Without protection, a crash, an error or a network drop between the statements leaves the database in a state no business rule allows: an order with no items, or money debited but not credited.\n\nA **transaction** is the database’s answer: a group of statements that the database treats as one indivisible unit of work.',
      scene: { upTo: 0 },
    },
    {
      label: 'BEGIN',
      tag: 'concept',
      title: 'BEGIN opens a transaction',
      body:
        'You type **BEGIN** to start a **transaction**, a bundle of changes. Then you run your statements as usual. PostgreSQL does the work, but keeps it “in pencil” for now. Nothing is final yet. Either every change in the bundle will stick, or none of them will.',
      analogy: 'It’s like the bank clerk writing both lines of the transfer on a draft slip. Nothing has moved yet. The clerk can still tear the slip up.',
      deeper:
        '```sql\nBEGIN;\nINSERT INTO orders VALUES (113, 7, \'2024-05-25\', \'placed\');\nINSERT INTO order_items VALUES (113, 2, 1, 3000);\nCOMMIT;\n```\n\n`BEGIN` (or `START TRANSACTION`, the SQL-standard spelling) opens an explicit transaction block. Every statement until `COMMIT` or `ROLLBACK` is part of it. This is the **A** in ACID: **Atomicity**, all or nothing. If anything fails, PostgreSQL can discard all of the block’s changes as if they never happened.\n\nSQL Server uses `BEGIN TRANSACTION` / `BEGIN TRAN`; MySQL accepts `START TRANSACTION` or `BEGIN`.',
      scene: { upTo: 3 },
    },
    {
      label: 'Hidden',
      tag: 'concept',
      title: 'Nobody else sees it yet',
      body:
        'While your transaction is open, other users looking at the `orders` table do not see order 113. They only see it after you finish. This keeps them from reading half-finished work. Each transaction feels like it is alone with the data. That is called **isolation**.',
      analogy: 'Other bank customers cannot see your draft slip. They only see the account balances change once the clerk stamps it.',
      deeper:
        'This is the **I** in ACID: **Isolation**. Concurrent transactions should not see each other’s uncommitted changes. In PostgreSQL a session running `SELECT * FROM orders` while you are between `BEGIN` and `COMMIT` simply does not see row 113.\n\nHow strict isolation is depends on the **isolation level**, covered in the next lesson. PostgreSQL never shows uncommitted data to anyone (no dirty reads), at any level.',
      callout: { kind: 'key', text: 'Inside your own transaction you DO see your own changes. Only other sessions are kept in the dark until COMMIT.' },
      scene: { upTo: 4 },
    },
    {
      label: 'COMMIT',
      tag: 'technique',
      title: 'COMMIT makes it permanent',
      body:
        '**COMMIT** means “I’m done, make it real.” Before saying yes, PostgreSQL writes a note about the change to a special log file on disk, the **write-ahead log** (WAL). Only when that note is safely saved does it answer “COMMIT ✓”. Now even a power cut cannot undo the order.',
      analogy: 'The clerk stamps the slip and files a copy in a fireproof cabinet before telling you “done”. Even if the bank burns down, the copy proves the transfer happened.',
      deeper:
        'This is the **D** in ACID: **Durability**. **Write-ahead logging** means every change is first appended to the WAL (sequential, fast) and flushed with `fsync` *before* the commit is acknowledged; the actual table pages are written to disk later, in the background. After a crash, PostgreSQL replays the WAL from the last checkpoint to redo committed work. Uncommitted work is simply ignored.\n\nThe same WAL stream is what powers **replication**: replicas replay it to stay in sync.\n\n`synchronous_commit = off` trades a tiny window of durability for speed: the commit returns before the flush.',
      callout: { kind: 'tip', text: 'Writing a short log first is much faster than rewriting whole table pages on every commit. That is why almost every serious database uses a WAL.' },
      scene: { upTo: 8 },
    },
    {
      label: 'ACID',
      tag: 'concept',
      title: 'The four ACID promises',
      body:
        '**ACID** is a short name for four promises. **Atomicity**: all or nothing. **Consistency**: the rules of the data (like “salary must be above zero”) always hold. **Isolation**: transactions do not trip over each other. **Durability**: once committed, it stays, even after a crash.',
      analogy: 'A good bank transfer is complete (atomic), never creates or loses money (consistent), is not muddled by other customers (isolated), and is still there tomorrow (durable).',
      deeper:
        '- **Atomicity**: a transaction is indivisible. On error or `ROLLBACK`, all of its changes are discarded.\n- **Consistency**: each transaction moves the database from one valid state to another, respecting constraints (`PRIMARY KEY`, `FOREIGN KEY`, `CHECK`, `NOT NULL`, `UNIQUE`). The database enforces declared rules; business rules you did not declare are your job.\n- **Isolation**: concurrent transactions behave as if run one after another, to a degree set by the isolation level.\n- **Durability**: committed data survives crashes (WAL + fsync).\n\nInterview tip: Consistency in ACID is not the same “C” as in the CAP theorem, which is about replicas agreeing.',
      scene: { upTo: 8, hi: [0, 4, 5, 7] },
    },
    {
      label: 'Error',
      tag: 'example',
      title: 'An error inside a transaction',
      body:
        'Now a second job: give the Sales team a 10% raise. That works. Then a typo sets Divya’s salary to 0. The table has a rule (a **constraint**) that salary must be more than zero, so PostgreSQL refuses with an error. The rule protected the data. But what happens to the raise we already did?',
      analogy: 'The clerk tries to write a negative balance on the slip and the bank’s rules stop the pen. The earlier lines on the slip are still there, waiting.',
      deeper:
        '```sql\nBEGIN;\nUPDATE employees SET salary = salary * 1.10 WHERE dept_id = 2;\nSAVEPOINT before_fix;\nUPDATE employees SET salary = 0 WHERE emp_id = 9;\n-- ERROR: new row for relation "employees" violates\n--        check constraint "employees_salary_check"\n```\n\nThe `CHECK (salary > 0)` constraint is **Consistency** in action. In PostgreSQL, after any error the whole transaction becomes **aborted**: every further statement fails with *“current transaction is aborted, commands ignored until end of transaction block”* until you roll back (fully, or to a savepoint).',
      callout: { kind: 'warn', text: 'In PostgreSQL one error poisons the whole transaction. You must ROLLBACK (or roll back to a savepoint) before you can do anything else.' },
      scene: { upTo: 13 },
    },
    {
      label: 'SAVEPOINT',
      tag: 'technique',
      title: 'SAVEPOINT: undo just a part',
      body:
        'Before the risky step we set a **SAVEPOINT**, a bookmark inside the transaction. Now we roll back only to the bookmark. The typo disappears, but the raise for Sales stays. Then we COMMIT. Meera ends up on 187,000 and Arjun on 121,000.',
      analogy: 'It’s like pressing undo in a game back to your last save point, instead of starting the whole level again.',
      deeper:
        '```sql\nROLLBACK TO SAVEPOINT before_fix;\nCOMMIT;\nSELECT emp_id, salary FROM employees WHERE dept_id = 2 ORDER BY emp_id;\n-- 3 187000.00 | 8 121000.00 | 9 71500.00 | 10 71500.00\n```\n\n`SAVEPOINT name` marks a point; `ROLLBACK TO SAVEPOINT name` discards work after it and clears the aborted state; `RELEASE SAVEPOINT name` forgets the marker. Savepoints are how ORMs implement **nested transactions** (Django `atomic()` inside `atomic()`, Spring `PROPAGATION_NESTED`).\n\nThey are not free: many savepoints per transaction add overhead, so do not wrap every single row in one.',
      scene: { upTo: 15 },
    },
    {
      label: 'ROLLBACK',
      tag: 'technique',
      title: 'ROLLBACK throws it all away',
      body:
        'Sometimes you want to cancel everything. **ROLLBACK** undoes every change since BEGIN, as if it never happened. Your app should do this whenever something goes wrong: an error, a failed check, or a lost connection. If the connection drops, PostgreSQL rolls back for you.',
      analogy: 'The clerk tears up the draft slip. Neither account changes. You can start a fresh transfer later.',
      deeper:
        'The usual application pattern:\n\n```python\nwith conn:              # psycopg: BEGIN … COMMIT, or ROLLBACK on exception\n    with conn.cursor() as cur:\n        cur.execute("INSERT INTO orders VALUES (%s, %s, %s, %s)", (113, 7, "2024-05-25", "placed"))\n        cur.execute("INSERT INTO order_items VALUES (%s, %s, %s, %s)", (113, 2, 1, 3000))\n```\n\nIf the client disconnects or crashes mid-transaction, the server rolls back automatically. **Keep transactions short**: an open transaction holds locks and stops cleanup of old row versions. Never wait for a user to click something while a transaction is open (state `idle in transaction`).',
      scene: { upTo: 15, hi: [12, 13] },
    },
    {
      label: 'Autocommit',
      tag: 'tradeoff',
      title: 'No BEGIN? Then every statement is its own transaction',
      body:
        'If you never type BEGIN, PostgreSQL wraps **each statement** in its own tiny transaction and commits it straight away. This is called **autocommit**. One UPDATE is always all or nothing by itself. But two separate statements are not joined together, so a crash between them can still leave half the work done.',
      analogy: 'Without a draft slip, the clerk moves each coin the moment you ask. Fine for one coin, risky for a two-part transfer.',
      deeper:
        'PostgreSQL, MySQL and SQL Server all default to **autocommit**: a statement outside an explicit block runs in an implicit transaction that commits when it ends. A single `UPDATE employees SET salary = salary * 1.10 WHERE dept_id = 2` is atomic on its own: all four rows change or none do.\n\nDrivers differ: Python’s `psycopg` and JDBC with `setAutoCommit(false)` open a transaction implicitly and you must call `commit()`; forgetting it loses your writes when the connection closes. Oracle does not autocommit by default in most clients.\n\nGrouping many small inserts into one transaction is also much faster, because only one WAL flush is needed at COMMIT.',
      callout: { kind: 'tip', text: 'Loading 10,000 rows? One transaction around them can be many times faster than 10,000 autocommitted inserts.' },
      scene: { upTo: 15, hi: [0, 4, 14] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'All or nothing, and safe on disk',
      body:
        '**BEGIN** opens a bundle of changes. **COMMIT** makes them permanent, after first writing them to the write-ahead log. **ROLLBACK** throws them away. **SAVEPOINT** lets you undo just part. Together they give the four ACID promises: all or nothing, rules always hold, no tripping over others, and nothing lost in a crash.',
      deeper:
        '- `BEGIN … COMMIT` groups statements; `ROLLBACK` discards them; errors abort the whole block in PostgreSQL.\n- `SAVEPOINT` / `ROLLBACK TO SAVEPOINT` give partial undo (nested transactions in ORMs).\n- ACID = Atomicity, Consistency (constraints), Isolation (levels), Durability (WAL + fsync).\n- Autocommit wraps each statement on its own; group related writes explicitly.\n- Keep transactions short: they hold locks and block cleanup of old row versions.',
      scene: { upTo: 15, hi: [] },
    },
  ],
  devNotes: [
    'Wrap every multi-statement business action (place order, transfer, sign-up with profile) in one transaction, and use your framework’s helper (`with conn:`, `@Transactional`, `atomic()`) so ROLLBACK on exception is automatic.',
    'Keep transactions short and never hold one open across a network call or user think-time; watch for `idle in transaction` sessions in `pg_stat_activity` and set `idle_in_transaction_session_timeout`.',
    'Batch bulk inserts into one transaction (or use `COPY`): it saves one WAL flush per row.',
    'Know your driver’s default: psycopg and JDBC (with autocommit off) need an explicit `commit()`, or the work is silently rolled back when the connection closes.',
  ],
  interview: [
    {
      q: 'Explain ACID with an example.',
      a: 'Take a bank transfer of 500 from A to B. **Atomicity**: the debit and the credit both happen or neither does. **Consistency**: constraints hold, e.g. `CHECK (balance >= 0)`, so the transfer cannot overdraw A. **Isolation**: another transaction reading both balances never sees the money “in flight”. **Durability**: once COMMIT returns, the transfer survives a crash, because PostgreSQL flushed it to the write-ahead log before acknowledging.',
    },
    {
      q: 'What is a write-ahead log and why does it make commits fast and durable?',
      a: 'The WAL is an append-only log of every change. On COMMIT, PostgreSQL only has to flush the WAL records (sequential I/O) to disk; the modified table and index pages are written later by the background writer and checkpointer. After a crash, recovery replays the WAL from the last checkpoint, redoing committed changes. The same log stream feeds streaming replication and point-in-time recovery.',
    },
    {
      q: 'What happens in PostgreSQL if one statement in a transaction fails?',
      a: 'The transaction enters an **aborted** state: every later statement fails with “current transaction is aborted, commands ignored until end of transaction block”. You must `ROLLBACK`, which discards everything, or `ROLLBACK TO SAVEPOINT x` if you set one, which discards only the work after it. Note that MySQL behaves differently: by default only the failing statement is rolled back and the transaction continues.',
    },
    {
      q: 'Is a single UPDATE statement atomic without BEGIN?',
      a: 'Yes. In autocommit mode each statement runs in its own implicit transaction, so `UPDATE employees SET salary = salary * 1.10 WHERE dept_id = 2` changes all matching rows or none. What autocommit does **not** give you is atomicity across **several** statements: a crash between two autocommitted statements leaves the first one applied. Group them with `BEGIN … COMMIT`.',
    },
  ],
  pitfalls: [
    'Forgetting to COMMIT when the driver is not in autocommit mode: the work looks fine in your session but disappears when the connection closes.',
    'Long-running transactions that hold locks for minutes and stop VACUUM from cleaning up old row versions (table bloat).',
    'Catching an exception in application code and carrying on with the same aborted PostgreSQL transaction instead of rolling back.',
    'Thinking ACID “Consistency” means replicas agree. That is the C in CAP; ACID’s C is about constraints and valid states.',
  ],
};

/* ───────────────────────── Lesson: Isolation levels (IsolationViz) ───────────────────────── */
const isolationLevels: Lesson = {
  id: 'sq-isolation-levels',
  title: 'Isolation Levels & Read Anomalies',
  minutes: 14,
  level: 'Advanced',
  summary: 'When two transactions run at the same time, strange things can happen; isolation levels decide which ones are allowed.',
  bigIdea: 'Isolation levels are like the rules for two people editing one shared notebook: the stricter the rules, the fewer surprises, but the more often someone has to wait or start over.',
  learn: [
    'The four classic anomalies: dirty read, non-repeatable read, phantom and lost update',
    'The four SQL isolation levels and what each one prevents',
    'What PostgreSQL actually does at each level (it is stricter than the standard)',
    'Why REPEATABLE READ and SERIALIZABLE can fail and must be retried',
    'How to pick a level for a real app',
  ],
  visual: { type: 'custom', widget: 'IsolationViz' },
  steps: [
    {
      label: 'Two at once',
      tag: 'problem',
      title: 'Two people change the same salary',
      body:
        'Two managers open Karan’s record at the same moment. Both see 90,000. One adds a 5,000 bonus. The other adds 10,000. Each saves their new number. The second save wipes out the first, so one bonus is simply lost. Nobody got an error. This is called a **lost update**.',
      analogy: 'Two people copy the same page from a shared notebook, each edit their copy, and then glue their copy back in. Whoever glues last wins, and the other person’s edit is gone.',
      deeper:
        'Classic **read-modify-write** race:\n\n1. T1 reads salary = 90000.\n2. T2 reads salary = 90000.\n3. T1 writes 95000 and commits.\n4. T2 writes 100000 (computed from its stale 90000) and commits.\n\nFinal value 100000; T1’s +5000 vanished. At PostgreSQL’s default level, **READ COMMITTED**, this happens when the app computes the new value itself and sends `SET salary = 100000`.\n\nIsolation is the **I** in ACID, and it is a dial, not a switch. Stricter levels prevent more anomalies but cost waiting or retries.',
      scene: { level: 'read_committed', anomaly: 'lost_update' },
    },
    {
      label: 'Dirty read',
      tag: 'concept',
      title: 'Dirty read: seeing work that is not saved yet',
      body:
        'A **dirty read** means reading another person’s change before they have committed it. If they then cancel, you acted on a number that never really existed. The SQL rules allow this at the loosest level, **READ UNCOMMITTED**. PostgreSQL refuses to ever do it, even at that level.',
      analogy: 'It’s like reading a friend’s notebook while they are still scribbling, then they rub it all out. You saw something that was never real.',
      deeper:
        'Scenario: T2 runs `UPDATE employees SET salary = 0 …` (not committed); T1 reads it; T2 rolls back. T1 read a value that never existed.\n\n```sql\nBEGIN ISOLATION LEVEL READ UNCOMMITTED;\nSELECT salary FROM employees WHERE emp_id = 6;\n```\n\nIn PostgreSQL, `READ UNCOMMITTED` is accepted but behaves exactly like `READ COMMITTED`. Thanks to **MVCC** (multi-version concurrency control), readers always see committed row versions, so dirty reads are impossible in Postgres. SQL Server does allow them (`WITH (NOLOCK)` hints are the infamous example), and MySQL/InnoDB too at READ UNCOMMITTED.',
      callout: { kind: 'key', text: 'PostgreSQL has only three real levels. READ UNCOMMITTED is silently treated as READ COMMITTED.' },
      scene: { level: 'read_uncommitted', anomaly: 'dirty' },
    },
    {
      label: 'Non-repeatable',
      tag: 'concept',
      title: 'Non-repeatable read: same question, new answer',
      body:
        'At **READ COMMITTED**, PostgreSQL’s default, each statement sees everything committed before it started. So if you read Karan’s salary twice inside one transaction, and someone commits a raise in between, your second read shows a different number. Reading the same row twice gave two answers. That is a **non-repeatable read**.',
      analogy: 'You check a price in the shared notebook, look away, and check again. Someone changed it in between, so the page now says something else.',
      deeper:
        '```sql\n-- T1 (READ COMMITTED)\nBEGIN;\nSELECT salary FROM employees WHERE emp_id = 6;  -- 90000\n--   T2: UPDATE employees SET salary = 95000 WHERE emp_id = 6; COMMIT;\nSELECT salary FROM employees WHERE emp_id = 6;  -- 95000\nCOMMIT;\n```\n\nAt READ COMMITTED each **statement** takes a fresh snapshot. That is usually fine for single-statement work, but a report that reads the same data twice (say, a total and then the detail rows) can disagree with itself.',
      scene: { level: 'read_committed', anomaly: 'nonrepeatable' },
    },
    {
      label: 'Phantom',
      tag: 'concept',
      title: 'Phantom: new rows appear',
      body:
        'A **phantom** is a whole new row that pops up. You count the Sales team twice inside one transaction. In between, someone hires a new salesperson and commits. Your second count is one higher. The rows you saw did not change, but a new one appeared out of nowhere, like a ghost.',
      analogy: 'You count the names on a page of the notebook, and while you blink someone adds a new line at the bottom.',
      deeper:
        '```sql\n-- T1 (READ COMMITTED)\nBEGIN;\nSELECT COUNT(*) FROM employees WHERE dept_id = 2;  -- 4\n--   T2: INSERT INTO employees VALUES (16, \'New Hire\', …, 2, 8, 60000, …); COMMIT;\nSELECT COUNT(*) FROM employees WHERE dept_id = 2;  -- 5\nCOMMIT;\n```\n\nA non-repeatable read is about an **existing row changing**; a phantom is about the **set of rows matching a condition changing** (inserts or deletes). Classic lock-based databases needed range or predicate locks to stop phantoms.',
      scene: { level: 'read_committed', anomaly: 'phantom' },
    },
    {
      label: 'Four levels',
      tag: 'concept',
      title: 'The four isolation levels',
      body:
        'The SQL standard defines four levels, from loosest to strictest: **READ UNCOMMITTED**, **READ COMMITTED**, **REPEATABLE READ** and **SERIALIZABLE**. Each stricter level blocks more anomalies. PostgreSQL starts every transaction at READ COMMITTED unless you ask for more. The matrix on the left shows what each level allows.',
      analogy: 'Think of four house rules for the shared notebook, from “anything goes” to “only one person may touch it, and everyone else waits their turn”.',
      deeper:
        'What the **SQL standard** requires:\n\n- **READ UNCOMMITTED**: may allow dirty, non-repeatable and phantom reads.\n- **READ COMMITTED**: no dirty reads.\n- **REPEATABLE READ**: also no non-repeatable reads.\n- **SERIALIZABLE**: no anomalies at all.\n\n```sql\nSHOW default_transaction_isolation;          -- read committed\nBEGIN ISOLATION LEVEL REPEATABLE READ;\nSET TRANSACTION ISOLATION LEVEL SERIALIZABLE; -- first statement in a block\n```\n\nDefaults differ: PostgreSQL, Oracle and SQL Server use READ COMMITTED; **MySQL InnoDB uses REPEATABLE READ**.',
      callout: { kind: 'tip', text: 'The standard only says what a level must prevent. A database may prevent more, and PostgreSQL does.' },
      scene: { level: 'read_committed', anomaly: 'dirty' },
    },
    {
      label: 'Repeatable',
      tag: 'technique',
      title: 'REPEATABLE READ: one frozen picture',
      body:
        'At **REPEATABLE READ**, PostgreSQL takes one **snapshot**, a frozen picture of the data, when your transaction runs its first query. Every read after that uses the same picture. So Karan’s salary reads 90,000 both times, even though someone else committed a raise. Your view stays steady until you finish.',
      analogy: 'You photocopy the whole notebook at the start and work only from your copy. Other people’s edits don’t appear on it.',
      deeper:
        '```sql\n-- T1\nBEGIN ISOLATION LEVEL REPEATABLE READ;\nSELECT salary FROM employees WHERE emp_id = 6;  -- 90000\n--   T2 commits salary = 95000\nSELECT salary FROM employees WHERE emp_id = 6;  -- still 90000\nCOMMIT;\n```\n\nPostgreSQL implements REPEATABLE READ as **snapshot isolation**: the snapshot is taken at the first statement, not at `BEGIN`. It is ideal for consistent reports and exports (`pg_dump` uses it), because every query in the transaction sees the same moment in time.',
      scene: { level: 'repeatable_read', anomaly: 'nonrepeatable' },
    },
    {
      label: 'No phantoms',
      tag: 'concept',
      title: 'PostgreSQL blocks phantoms here too',
      body:
        'The standard lets REPEATABLE READ show phantoms. PostgreSQL does not. Because you read from one frozen snapshot, a newly hired salesperson stays invisible to you until your transaction ends. Both counts say 4. This is one of the places where PostgreSQL is stricter than the rulebook.',
      analogy: 'New lines added to the real notebook don’t magically appear on your photocopy.',
      deeper:
        'Under snapshot isolation, rows inserted by transactions that committed after your snapshot are not visible, so **phantom reads do not occur at PostgreSQL REPEATABLE READ** (the docs list them as “allowed, but not in PG”).\n\nMySQL InnoDB’s REPEATABLE READ also avoids phantoms for plain `SELECT` via its snapshot, but uses **gap / next-key locks** for locking reads (`SELECT … FOR UPDATE`) and writes, which behaves differently: a locking read there can see newer rows than a plain read in the same transaction.',
      scene: { level: 'repeatable_read', anomaly: 'phantom' },
    },
    {
      label: 'Retry',
      tag: 'tradeoff',
      title: 'Lost update? PostgreSQL says “start again”',
      body:
        'Back to the two bonuses, now at REPEATABLE READ. The first manager commits. When the second manager tries to update the same row, PostgreSQL sees it was changed after their snapshot. Instead of silently overwriting, it stops them with an error: **could not serialize access**. Their app must start the transaction again, now reading the new salary.',
      analogy: 'You try to glue your photocopied page back in, but the notebook keeper notices the page changed since you copied it. “Copy it again and redo your edit,” they say.',
      deeper:
        '```sql\n-- T2 (REPEATABLE READ), after T1 committed its update to emp 6\nUPDATE employees SET salary = 100000 WHERE emp_id = 6;\n-- ERROR: could not serialize access due to concurrent update\n-- SQLSTATE 40001 (serialization_failure)\n```\n\nThe fix in code is a **retry loop**: on SQLSTATE `40001`, roll back and rerun the whole transaction. At READ COMMITTED you avoid lost updates differently: make the update **atomic** (`SET salary = salary + 5000`, which re-reads the latest committed row), or lock first with `SELECT … FOR UPDATE` (next lesson).',
      callout: { kind: 'warn', text: 'If you use REPEATABLE READ or SERIALIZABLE, your code MUST retry on serialization errors. Otherwise users just see failures.' },
      scene: { level: 'repeatable_read', anomaly: 'lost_update' },
    },
    {
      label: 'Serializable',
      tag: 'technique',
      title: 'SERIALIZABLE: as if one at a time',
      body:
        '**SERIALIZABLE** is the strictest level. PostgreSQL promises the result is the same as if the transactions had run one after another, never overlapping. It watches for any risky pattern and, if one appears, cancels a transaction with an error so you can retry. It is the safest choice, with a bit more cost.',
      analogy: 'It’s as if the notebook keeper hands the notebook to one person at a time. In fact they let people work together, but cancel anyone whose edits would clash.',
      deeper:
        'PostgreSQL uses **Serializable Snapshot Isolation (SSI)**: snapshot reads plus tracking of read/write dependencies. It does not block more than REPEATABLE READ; it **aborts** a transaction when a dangerous cycle appears (*“could not serialize access due to read/write dependencies among transactions”*, SQLSTATE `40001`).\n\nIt catches **write skew**, which snapshot isolation misses: two on-call doctors each check “is someone else on call?”, both see yes, both go off call, and nobody is left. Each wrote a different row, so REPEATABLE READ allows it; SERIALIZABLE does not.\n\n```sql\nBEGIN ISOLATION LEVEL SERIALIZABLE;\n```',
      scene: { level: 'serializable', anomaly: 'phantom' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Choose the rules for the shared notebook',
      body:
        'Four surprises can happen when transactions overlap: dirty reads, non-repeatable reads, phantoms and lost updates. Four levels decide which are allowed. PostgreSQL never allows dirty reads, its REPEATABLE READ also blocks phantoms, and its strict levels cancel clashing work so you can retry. Most apps use READ COMMITTED plus careful updates.',
      deeper:
        'What PostgreSQL actually does:\n\n- **READ UNCOMMITTED = READ COMMITTED** in PG: no dirty reads; non-repeatable, phantom and lost update possible.\n- **REPEATABLE READ**: snapshot per transaction; no non-repeatable, no phantom; concurrent update → error 40001.\n- **SERIALIZABLE** (SSI): also prevents write skew; may abort with 40001.\n- Retry on 40001. Prefer atomic updates (`salary = salary + x`) or `FOR UPDATE` at READ COMMITTED.',
      scene: { level: 'serializable', anomaly: 'dirty' },
    },
  ],
  devNotes: [
    'Stay on READ COMMITTED for most OLTP work, and remove read-modify-write races with atomic SQL (`UPDATE … SET stock = stock - 1 WHERE stock > 0`) or `SELECT … FOR UPDATE`.',
    'Use REPEATABLE READ for consistent multi-query reports and exports; use SERIALIZABLE when correctness depends on invariants across rows (write skew), and accept retries.',
    'Wrap REPEATABLE READ / SERIALIZABLE transactions in a retry loop on SQLSTATE `40001` (and `40P01` deadlock), with a small randomized back-off and a retry limit.',
    'Remember defaults differ: PostgreSQL READ COMMITTED vs MySQL REPEATABLE READ. Porting code between them can change behaviour.',
  ],
  interview: [
    {
      q: 'Name the read anomalies and which isolation level prevents each.',
      a: '**Dirty read** (reading uncommitted data) is prevented from READ COMMITTED up. **Non-repeatable read** (the same row read twice gives different values) is prevented from REPEATABLE READ up. **Phantom read** (a repeated range query returns new rows) is prevented by SERIALIZABLE in the standard. In PostgreSQL there are no dirty reads at any level, and REPEATABLE READ also prevents phantoms because it is snapshot isolation.',
    },
    {
      q: 'What is a lost update and how do you prevent it?',
      a: 'Two transactions read the same value, both compute a new one and write it; the later write overwrites the earlier. Fixes: (1) an **atomic update** (`SET balance = balance - 100`), which at READ COMMITTED re-reads the latest committed row; (2) **pessimistic locking** with `SELECT … FOR UPDATE` before computing; (3) **optimistic locking** with a version column (`WHERE id = ? AND version = ?`, retry if 0 rows); or (4) REPEATABLE READ / SERIALIZABLE, where PostgreSQL raises a serialization error you retry.',
    },
    {
      q: 'What is write skew, and which level catches it in PostgreSQL?',
      a: 'Two transactions read an overlapping set of rows, then each updates a **different** row based on what it read, breaking an invariant that spans rows. Example: two doctors each see that another doctor is on call and both sign off. No row is written by both, so snapshot isolation (PG REPEATABLE READ) allows it. Only **SERIALIZABLE** (SSI) detects the read/write dependency cycle and aborts one transaction. Alternatives: lock the rows you read with `FOR UPDATE`, or materialise the invariant in a constraint.',
    },
    {
      q: 'Why does PostgreSQL say READ UNCOMMITTED but behave like READ COMMITTED?',
      a: 'The standard only defines the minimum guarantees. PostgreSQL’s MVCC always keeps committed versions of rows available, so it never needs to show uncommitted data to avoid waiting; readers simply see the last committed version. Allowing dirty reads would gain nothing, so PostgreSQL maps READ UNCOMMITTED to READ COMMITTED. Effectively it has three levels.',
    },
  ],
  pitfalls: [
    'Raising the isolation level without adding a retry loop: the app starts throwing “could not serialize access” errors at users.',
    'Assuming READ COMMITTED protects read-modify-write in application code. It does not; two sessions can both read 90000 and overwrite each other.',
    'Quoting the textbook matrix for PostgreSQL: its REPEATABLE READ prevents phantoms, and it never allows dirty reads.',
    'Believing a higher level makes queries block more in PostgreSQL. SSI mostly aborts rather than blocks; readers still never block writers.',
  ],
};

/* ───────────────────────── Lesson: Locks, MVCC & deadlocks (sequence of two sessions) ───────────────────────── */
const locksMvcc: Lesson = {
  id: 'sq-locks-mvcc-deadlocks',
  title: 'Locks, MVCC & Deadlocks',
  minutes: 14,
  level: 'Advanced',
  summary: 'How PostgreSQL lets many people read and write at once, when someone has to wait, and how two waiters can get stuck forever.',
  bigIdea: 'A database is like a library with a photocopier: readers get copies and never wait, but only one person at a time may hold the pen for a page.',
  learn: [
    'How MVCC lets readers and writers work without blocking each other',
    'What a row lock is and when one session waits for another',
    'Pessimistic locking with SELECT … FOR UPDATE',
    'Optimistic locking with a version column',
    'What a deadlock is, how PostgreSQL breaks it, and how to avoid it',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'a', label: 'Session A', kind: 'app' },
      { id: 'pg', label: 'PostgreSQL', kind: 'db' },
      { id: 'b', label: 'Session B', kind: 'app' },
    ],
    messages: [
      { from: 'a', to: 'pg', label: 'BEGIN; UPDATE employees SET salary = salary + 5000 WHERE emp_id = 6', tone: 'req', detail: 'A now holds a row lock on emp 6' },
      { from: 'b', to: 'pg', label: 'SELECT salary FROM employees WHERE emp_id = 6', tone: 'req' },
      { from: 'pg', to: 'b', label: '90000 (old committed version, no waiting)', tone: 'res', detail: 'MVCC: readers never block' },
      { from: 'b', to: 'pg', label: 'UPDATE employees SET salary = salary + 10000 WHERE emp_id = 6', tone: 'req' },
      { from: 'b', to: 'pg', label: 'B waits for A’s row lock…', tone: 'bad', note: true },
      { from: 'a', to: 'pg', label: 'COMMIT', tone: 'ok', detail: 'Lock released' },
      { from: 'pg', to: 'b', label: 'UPDATE 1 (95000 → 105000)', tone: 'res', detail: 'B re-reads the new row, both raises kept' },
      { from: 'a', to: 'pg', label: 'BEGIN; SELECT salary FROM employees WHERE emp_id = 7 FOR UPDATE', tone: 'ctrl', detail: 'Pessimistic: lock before reading' },
      { from: 'b', to: 'pg', label: 'SELECT … WHERE emp_id = 7 FOR UPDATE → waits', tone: 'bad' },
      { from: 'a', to: 'pg', label: 'UPDATE … SET salary = 100000, version = version + 1 WHERE emp_id = 7 AND version = 1', tone: 'req', detail: 'Optimistic: check the version' },
      { from: 'pg', to: 'a', label: 'UPDATE 1 ✓ (a stale version would give UPDATE 0 → retry)', tone: 'ok' },
      { from: 'a', to: 'pg', label: 'BEGIN; UPDATE … WHERE emp_id = 4', tone: 'req', detail: 'A locks Rohan' },
      { from: 'b', to: 'pg', label: 'BEGIN; UPDATE … WHERE emp_id = 5', tone: 'req', detail: 'B locks Priya' },
      { from: 'a', to: 'pg', label: 'UPDATE … WHERE emp_id = 5 → waits for B', tone: 'bad' },
      { from: 'b', to: 'pg', label: 'UPDATE … WHERE emp_id = 4 → waits for A', tone: 'bad' },
      { from: 'pg', to: 'b', label: 'ERROR: deadlock detected (B rolled back)', tone: 'bad', detail: 'After deadlock_timeout (1 s)' },
      { from: 'a', to: 'pg', label: 'Fix: always lock rows in the same order (ORDER BY emp_id FOR UPDATE)', tone: 'ok', note: true },
    ],
  },
  steps: [
    {
      label: 'Crowd',
      tag: 'problem',
      title: 'Many people, one table',
      body:
        'Hundreds of users hit the database at the same time. Some only read. Some change things. If everyone had to wait in one line, the app would crawl. If nobody waited, changes would crash into each other. The database needs smart rules for **who waits for whom**, and when.',
      analogy: 'Picture a busy library. If only one person could be inside at a time, the queue would go round the block. If anyone could scribble in any book, the books would be ruined.',
      deeper:
        'Concurrency control has two goals that pull against each other: **correctness** (no lost updates, no broken invariants) and **throughput** (as little waiting as possible).\n\nClassic databases used **two-phase locking**: readers take shared locks, writers take exclusive locks, so readers and writers block each other. PostgreSQL, Oracle, MySQL InnoDB and SQL Server (with snapshot isolation on) use **MVCC** instead, so plain reads never wait for writes. Locks are still used, but only between writers.',
      scene: { upTo: 0 },
    },
    {
      label: 'MVCC',
      tag: 'concept',
      title: 'MVCC: readers get the old copy',
      body:
        'Session A is changing Karan’s salary but has not committed. Session B reads it at the same moment. B does not wait! PostgreSQL keeps the **old version** of the row and hands it to B: 90,000. This trick is called **MVCC**, multi-version concurrency control: several versions of a row can exist at once.',
      analogy: 'The librarian gives readers a photocopy of the page while someone else is still editing the original. Readers never stand in line.',
      deeper:
        'In PostgreSQL an `UPDATE` never overwrites a row in place. It writes a **new row version** (a *tuple*) and marks the old one as expired. Each version carries `xmin` (the transaction that created it) and `xmax` (the one that deleted or replaced it). A query’s **snapshot** decides which versions it may see.\n\n```sql\nSELECT xmin, xmax, emp_id, salary FROM employees WHERE emp_id = 6;\n```\n\nResult: **readers don’t block writers and writers don’t block readers**. The cost is that old versions pile up and must be cleaned later.',
      callout: { kind: 'key', text: 'In PostgreSQL a plain SELECT never waits for a lock held by an UPDATE. Only writers wait for writers.' },
      scene: { upTo: 3 },
    },
    {
      label: 'Row lock',
      tag: 'concept',
      title: 'Writers wait for writers',
      body:
        'Now B tries to **change** the same row. That is different. Two people cannot hold the pen for the same row at once. A already holds a **row lock**, an invisible “in use” sign on that row. So B must wait. Other rows are not affected: B could change Sneha’s row with no wait at all.',
      analogy: 'Only one person may hold the pen for a page. The next writer waits at the desk until the pen is handed back.',
      deeper:
        'Every `UPDATE`, `DELETE` or `SELECT … FOR UPDATE` takes a **row-level lock** on the rows it touches, held until the transaction ends (COMMIT or ROLLBACK). A second writer on the same row blocks. PostgreSQL stores row locks in the row header, not in a lock table, so locking millions of rows costs no extra memory.\n\nSee who waits for whom:\n\n```sql\nSELECT pid, state, wait_event_type, pg_blocking_pids(pid) AS blocked_by, query\nFROM pg_stat_activity\nWHERE wait_event_type = \'Lock\';\n```\n\n`lock_timeout` stops a statement from waiting forever.',
      scene: { upTo: 5 },
    },
    {
      label: 'Released',
      tag: 'example',
      title: 'COMMIT hands over the pen',
      body:
        'A commits, and its lock is released. B wakes up. At READ COMMITTED, B now looks at the **newest** version of the row (95,000) and adds its own 10,000 to that. Final salary: 105,000. Both raises survive, because the update was written as “salary + 10,000”, not as a fixed number.',
      analogy: 'The second writer gets the pen, reads what the first one just wrote, and adds their edit on top instead of rubbing it out.',
      deeper:
        'When a blocked `UPDATE` at READ COMMITTED wakes up, PostgreSQL re-evaluates its `WHERE` clause against the **latest committed version** of the row and applies the expression to it (the “EvalPlanQual” recheck). That is why atomic updates like `SET salary = salary + 10000` are safe from lost updates even at the default level.\n\nAt REPEATABLE READ the same situation raises *could not serialize access due to concurrent update* instead, because B’s snapshot is older than the row it wants to change.',
      scene: { upTo: 7 },
    },
    {
      label: 'FOR UPDATE',
      tag: 'technique',
      title: 'Pessimistic locking: lock it before you read it',
      body:
        'Sometimes the app must read a value, think, then write. To stop anyone sneaking in between, A reads with **SELECT … FOR UPDATE**. That locks the row straight away. B’s identical request must wait until A is done. This is **pessimistic locking**: assume a clash will happen and lock early.',
      analogy: 'You put a “reserved” sign on the library book the moment you pick it up, so nobody else can borrow it while you decide.',
      deeper:
        '```sql\nBEGIN;\nSELECT salary FROM employees WHERE emp_id = 7 FOR UPDATE;  -- 95000, row locked\n-- app logic computes the new salary\nUPDATE employees SET salary = 100000 WHERE emp_id = 7;\nCOMMIT;\n```\n\nVariants: `FOR SHARE` (others may read-lock but not change it), `FOR UPDATE NOWAIT` (error instead of waiting), and `FOR UPDATE SKIP LOCKED` (skip rows others hold: the standard way to build a **job queue**, e.g. `SELECT order_id FROM orders WHERE status = \'placed\' ORDER BY order_id LIMIT 1 FOR UPDATE SKIP LOCKED`). MySQL has the same syntax; SQL Server uses `WITH (UPDLOCK, ROWLOCK)` hints.',
      scene: { upTo: 9 },
    },
    {
      label: 'Version',
      tag: 'technique',
      title: 'Optimistic locking: check a version number',
      body:
        'Locks make people wait. Another way is to give each row a **version** number. You read the row and remember its version, say 1. When you save, you say: “update it only if the version is still 1, and bump it to 2”. If someone else saved first, nothing changes, and your app knows to retry. This is **optimistic locking**.',
      analogy: 'Each library page has an edition number. You may only paste in your edit if the edition is still the one you copied. If it moved on, you copy the new edition and try again.',
      deeper:
        '```sql\nALTER TABLE employees ADD COLUMN version INT NOT NULL DEFAULT 1;\n\nUPDATE employees\nSET salary = 100000, version = version + 1\nWHERE emp_id = 7 AND version = 1;   -- UPDATE 1: we won\n-- the same statement again now matches 0 rows: someone changed it, so retry\n```\n\nNo lock is held while the user thinks, so it suits **web forms** and long “edit then save” flows, and low-contention data. Under heavy contention many retries waste work; pessimistic locks win there. ORMs support it built in: JPA `@Version`, Rails `lock_version`, EF Core `[ConcurrencyCheck]`/rowversion.',
      callout: { kind: 'tip', text: 'Rule of thumb: rare clashes → optimistic (version column). Frequent clashes on hot rows → pessimistic (FOR UPDATE).' },
      scene: { upTo: 11 },
    },
    {
      label: 'Deadlock',
      tag: 'problem',
      title: 'Deadlock: two people waiting for each other',
      body:
        'A locks Rohan’s row, then wants Priya’s. At the same time B locks Priya’s row, then wants Rohan’s. A waits for B. B waits for A. Neither can ever move. This is a **deadlock**: a circle of waiting that never ends on its own.',
      analogy: 'Two library visitors each hold one volume of a two-book set and refuse to let go until they get the other. They could stand there forever.',
      deeper:
        'A deadlock needs a **cycle** in the “waits-for” graph: A → B → A. Typical causes are two code paths that update the same tables or rows **in a different order** (transfer A→B while another transfer runs B→A), or a parent/child update done in opposite orders.\n\n```sql\n-- Session A                          -- Session B\nUPDATE employees … WHERE emp_id = 4;  UPDATE employees … WHERE emp_id = 5;\nUPDATE employees … WHERE emp_id = 5;  UPDATE employees … WHERE emp_id = 4;\n```\n\nThe same four conditions as in operating systems apply: mutual exclusion, hold-and-wait, no preemption, circular wait.',
      scene: { upTo: 15 },
    },
    {
      label: 'Detected',
      tag: 'technique',
      title: 'PostgreSQL breaks the circle, and you prevent it',
      body:
        'PostgreSQL checks for circles after a short wait (one second by default). When it finds one, it cancels one of the transactions with **deadlock detected**, so the other can finish. The cancelled one should be retried. Better still, avoid deadlocks: always lock rows **in the same order**, for example lowest ID first.',
      analogy: 'The librarian notices the stand-off and takes one book back from one visitor. The fix for next time: everyone always picks up volume 1 before volume 2.',
      deeper:
        'After `deadlock_timeout` (default 1 s) a waiting backend runs the detector; if it finds a cycle it aborts one transaction with `ERROR: deadlock detected` (SQLSTATE `40P01`). Retry it.\n\nPrevention:\n- **Consistent lock order**: lock all rows up front, sorted.\n\n```sql\nBEGIN;\nSELECT emp_id FROM employees WHERE emp_id IN (4, 5) ORDER BY emp_id FOR UPDATE;\n-- now update 4 and 5 in any order\nCOMMIT;\n```\n- Keep transactions short and touch fewer rows.\n- Use one statement where possible (`UPDATE … WHERE emp_id IN (4, 5)`).\n- Add indexes so updates do not lock more rows than needed (in MySQL, missing indexes widen gap locks).',
      callout: { kind: 'warn', text: 'Deadlocks are not bugs in the database. They come from your code locking things in different orders. Retrying hides them; ordering fixes them.' },
      scene: { upTo: 17 },
    },
    {
      label: 'VACUUM',
      tag: 'tradeoff',
      title: 'Cleaning up old copies',
      body:
        'MVCC leaves old row versions behind, like used photocopies on the floor. Once no running transaction can still need them, PostgreSQL’s **VACUUM** sweeps them up so the space can be reused. It runs automatically (**autovacuum**). A transaction left open for hours stops the sweeping, and tables grow fat.',
      analogy: 'A cleaner collects the old photocopies at night, but only those nobody is still reading.',
      deeper:
        '**VACUUM** removes dead tuples that no snapshot can see, updates the visibility map (enabling index-only scans) and freezes old transaction IDs to prevent wraparound. Autovacuum triggers it per table based on the number of dead rows. `VACUUM FULL` rewrites the table to give space back to the OS but takes an exclusive lock.\n\nThe long-running-transaction problem: dead tuples newer than the oldest open snapshot cannot be removed, so an `idle in transaction` session for hours causes **bloat** and slower scans. Watch `n_dead_tup` in `pg_stat_user_tables`.',
      scene: { upTo: 17, hi: [2] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Copies for readers, one pen per row',
      body:
        '**MVCC** gives readers an old copy, so reads never wait. Writers take **row locks** and wait for each other. **FOR UPDATE** locks early (pessimistic). A **version** column checks late and retries (optimistic). A **deadlock** is a circle of waiting; PostgreSQL cancels one side, and locking in a fixed order prevents it. **VACUUM** clears old copies.',
      deeper:
        '- MVCC: new tuple per UPDATE, visibility by `xmin`/`xmax` and snapshot; readers never block writers.\n- Row locks are held to the end of the transaction; blocked READ COMMITTED updates recheck the latest row.\n- Pessimistic: `SELECT … FOR UPDATE [NOWAIT | SKIP LOCKED]`. Optimistic: `WHERE version = ?`, retry on 0 rows.\n- Deadlocks: detected after `deadlock_timeout`, error `40P01`; prevent with consistent ordering and short transactions.\n- Autovacuum removes dead tuples; long transactions cause bloat.',
      scene: { upTo: 17, hi: [] },
    },
  ],
  devNotes: [
    'Use `SELECT … FOR UPDATE SKIP LOCKED` to build a reliable job/outbox queue in Postgres without double-processing.',
    'For “edit then save” UI flows, use optimistic locking (a `version` column or the ORM’s `@Version`) and show a “someone else changed this” message on conflict.',
    'Sort the keys you are about to lock (`ORDER BY id FOR UPDATE`) in every code path that touches several rows; it removes most deadlocks.',
    'Set `lock_timeout` and `statement_timeout` for app sessions so one stuck lock cannot freeze the whole request pool, and alert on long `idle in transaction` sessions.',
    'Wrap transactions in a retry helper for SQLSTATE `40001` and `40P01`.',
  ],
  interview: [
    {
      q: 'What is MVCC and what problem does it solve?',
      a: 'Multi-Version Concurrency Control keeps several versions of a row. An UPDATE writes a new version instead of overwriting; each transaction reads the versions visible to its **snapshot** (in PostgreSQL via `xmin`/`xmax`). So **readers never block writers and writers never block readers**, unlike two-phase locking where shared and exclusive locks conflict. Costs: old versions must be garbage-collected (VACUUM in PostgreSQL, undo logs in MySQL/Oracle), and long transactions cause bloat.',
    },
    {
      q: 'Optimistic vs pessimistic locking: how do they work and when would you use each?',
      a: '**Pessimistic**: lock the row before reading it (`SELECT … FOR UPDATE`), so others wait; good for hot rows with frequent conflicts and short transactions (stock decrement, seat booking). **Optimistic**: no lock; read a `version`, then `UPDATE … SET …, version = version + 1 WHERE id = ? AND version = ?`; if 0 rows change, someone else won, so reload and retry. Good for low contention and long user think-time (web forms), and it scales across stateless services.\n\n```sql\nUPDATE employees SET salary = 100000, version = version + 1\nWHERE emp_id = 7 AND version = 1;\n```',
    },
    {
      q: 'What is a deadlock and how do you prevent one?',
      a: 'Two or more transactions each hold a lock the other needs, forming a cycle, so none can proceed. PostgreSQL detects the cycle after `deadlock_timeout` and aborts one with `40P01`; the app should retry. Prevention: acquire locks in a **consistent global order** (e.g. sort IDs and `SELECT … ORDER BY id FOR UPDATE`), keep transactions short, update many rows in one statement, and avoid user interaction inside transactions.',
    },
    {
      q: 'Does a SELECT ever block in PostgreSQL?',
      a: 'A plain `SELECT` does not wait for row locks taken by UPDATE or DELETE, thanks to MVCC. It can still wait for **table-level** locks that conflict with `ACCESS SHARE`, i.e. an `ACCESS EXCLUSIVE` lock from `ALTER TABLE`, `DROP`, `TRUNCATE`, `VACUUM FULL` or `LOCK TABLE`. That is why a long migration taking an exclusive lock can stall all reads. `SELECT … FOR UPDATE/SHARE` does wait for conflicting row locks.',
    },
  ],
  pitfalls: [
    'Doing read-modify-write in application code without FOR UPDATE, a version check or an atomic UPDATE: lost updates under load.',
    'Locking rows in different orders in different code paths, which produces intermittent deadlocks that only show up in production.',
    'Holding a FOR UPDATE lock while calling an external API or waiting for a user: everyone else queues behind you.',
    'Forgetting that optimistic locking requires checking the affected row count; ignoring “UPDATE 0” silently drops the user’s change.',
  ],
};

const chapter: Chapter = {
  id: 'sq-txn',
  num: 9,
  title: 'Transactions & Concurrency',
  blurb: 'Group changes into all-or-nothing transactions, and learn what really happens when many users read and write the same rows at once.',
  lessons: [transactionsAcid, isolationLevels, locksMvcc],
  quiz: [
    {
      q: 'A transaction inserts an order, then fails while inserting its items, and the app runs ROLLBACK. What is in the database?',
      options: [
        'The order without items',
        'Neither the order nor the items',
        'The order and the items that were inserted before the error',
        'It depends on the isolation level',
      ],
      answer: 1,
      explain: 'Atomicity: ROLLBACK discards every change since BEGIN, so the order is undone too. Isolation level has nothing to do with it.',
    },
    {
      q: 'In PostgreSQL, why is COMMIT durable even though table pages are written to disk later?',
      options: [
        'Because COMMIT waits for every changed table page to be written',
        'Because replicas keep a copy in memory',
        'Because the change was flushed to the write-ahead log first, and recovery replays it after a crash',
        'Because autovacuum saves the data every second',
      ],
      answer: 2,
      explain: 'Write-ahead logging flushes the WAL record before acknowledging COMMIT. After a crash, PostgreSQL replays the WAL to redo committed changes.',
    },
    {
      q: 'T1 runs `BEGIN ISOLATION LEVEL READ UNCOMMITTED` in PostgreSQL. T2 has updated a row but not committed. What does T1 see when it reads that row?',
      options: [
        'The old committed value: PostgreSQL treats READ UNCOMMITTED as READ COMMITTED',
        'T2’s uncommitted value',
        'An error, because the row is locked',
        'It waits until T2 commits or rolls back',
      ],
      answer: 0,
      explain: 'PostgreSQL never allows dirty reads. Thanks to MVCC the reader gets the last committed version without waiting.',
    },
    {
      q: 'Which anomaly is prevented by PostgreSQL’s REPEATABLE READ even though the SQL standard allows it at that level?',
      options: ['Dirty read', 'Phantom read', 'Write skew', 'Deadlock'],
      answer: 1,
      explain: 'PostgreSQL’s REPEATABLE READ is snapshot isolation, so newly inserted rows stay invisible: no phantoms. Write skew is only prevented by SERIALIZABLE.',
    },
    {
      q: 'Two sessions run this at READ COMMITTED on the same row at the same time: `UPDATE employees SET salary = salary + 5000 WHERE emp_id = 6`. Starting from 90000, what is the final salary after both commit?',
      options: ['95000', '90000', 'One session gets “could not serialize access”', '100000'],
      answer: 3,
      explain: 'The second UPDATE waits for the first one’s row lock, then re-reads the latest committed row (95000) and adds 5000. Atomic updates do not lose updates.',
    },
    {
      q: 'Your web app shows an edit form for an employee and saves several minutes later. Which approach best prevents one user silently overwriting another’s changes?',
      options: [
        'SELECT … FOR UPDATE when the form opens, held until Save',
        'Run everything at READ UNCOMMITTED',
        'Optimistic locking: `UPDATE … WHERE emp_id = ? AND version = ?` and handle 0 rows updated',
        'Disable autocommit',
      ],
      answer: 2,
      explain: 'Holding a lock during user think-time blocks everyone. A version check detects the conflict at save time without holding locks.',
    },
    {
      q: 'Two code paths both update employees 4 and 5, one in order 4→5 and the other 5→4, and you see occasional “deadlock detected” errors. What is the real fix?',
      options: [
        'Increase deadlock_timeout',
        'Lock the rows in one consistent order in both paths, e.g. `ORDER BY emp_id FOR UPDATE`',
        'Switch to SERIALIZABLE',
        'Run VACUUM more often',
      ],
      answer: 1,
      explain: 'Deadlocks come from a cycle of waits caused by different lock orders. A consistent order removes the cycle; retries only hide it.',
    },
  ],
  terms: {
    ACID: { full: 'Atomicity, Consistency, Isolation, Durability', desc: 'The four guarantees a database transaction gives: all-or-nothing, valid states, no interference, survives crashes.' },
    WAL: { full: 'Write-Ahead Log', desc: 'A log of changes written to disk before the data pages, so committed work survives a crash.' },
    MVCC: { full: 'Multi-Version Concurrency Control', desc: 'Keeps several versions of each row so readers see a consistent snapshot without blocking writers.' },
    SSI: { full: 'Serializable Snapshot Isolation', desc: 'PostgreSQL’s SERIALIZABLE implementation: snapshot reads plus detection of dangerous read/write dependencies.' },
  },
};

export default chapter;
