import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Choosing a database ───────────────────────── */
const chooseDatabase: Lesson = {
  id: 'sd-choosing-a-database',
  title: 'Choosing the Right Database',
  minutes: 14,
  level: 'Intermediate',
  summary: 'There is no best database, only the best one for your data shape and your access pattern. Learn the seven families and when each one wins.',
  bigIdea: 'Databases are like containers in a kitchen: a fridge, a pantry, a freezer and a spice rack all store food, but you would be unhappy if you put soup in the spice rack.',
  learn: [
    'Why one database rarely fits every job in a large system',
    'Relational, key-value, document and wide-column stores, and what each is best at',
    'When graph, search and blob stores are the right tool',
    'ACID versus BASE, and how to choose by access pattern',
    'Why real companies use several stores side by side (polyglot persistence)',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'server', x: 90, y: 225, label: 'App servers', sub: 'your code', info: 'The application decides which store each piece of data goes to.' },
      { id: 'sql', kind: 'db', x: 330, y: 60, label: 'Relational', sub: 'Postgres · MySQL', info: 'Tables, rows, joins and strong ACID transactions. The safe default for most apps.' },
      { id: 'kv', kind: 'cache', x: 330, y: 160, label: 'Key-value', sub: 'Redis · DynamoDB', info: 'Look up one value by one key, extremely fast and easy to scale.' },
      { id: 'doc', kind: 'db', x: 330, y: 260, label: 'Document', sub: 'MongoDB', info: 'Stores whole JSON-like documents with flexible fields.' },
      { id: 'wide', kind: 'db', x: 330, y: 360, label: 'Wide-column', sub: 'Cassandra · Bigtable', info: 'Built for huge write volumes spread over many machines.' },
      { id: 'graph', kind: 'db', x: 600, y: 110, label: 'Graph', sub: 'Neo4j', info: 'Stores things and the relationships between them, great for friends-of-friends questions.' },
      { id: 'search', kind: 'index', x: 600, y: 225, label: 'Search', sub: 'Elasticsearch', info: 'An inverted index for fast text search and filtering.' },
      { id: 'blob', kind: 'disk', x: 600, y: 340, label: 'Blob store', sub: 'Amazon S3', info: 'Cheap, durable storage for big files such as photos and videos.' },
    ],
    links: [
      { from: 'app', to: 'sql' },
      { from: 'app', to: 'kv' },
      { from: 'app', to: 'doc' },
      { from: 'app', to: 'wide' },
      { from: 'app', to: 'graph' },
      { from: 'app', to: 'search' },
      { from: 'app', to: 'blob' },
    ],
  },
  steps: [
    {
      label: 'No winner',
      tag: 'problem',
      title: 'Why one database is not enough',
      body:
        'Imagine your app stores bank balances, profile photos, a search box and a friend list. Each job needs something different. Balances must never be wrong. Photos are huge. Search must be fast on words. A single database that is perfect at all of these does not exist, so engineers pick by **how the data is used**.',
      analogy: 'A kitchen has a fridge, a freezer, a pantry and a spice rack. Each stores food, but each is shaped for a different kind of food.',
      deeper:
        'The choice is driven by the **access pattern**: read-heavy or write-heavy, point lookups or range scans, joins or none, size of each item, consistency needs, and growth (GB or PB). Start with questions, not product names: what are the top five queries, how many per second, and how wrong is it allowed to be?',
      callout: { kind: 'key', text: 'Pick a database from your access patterns and consistency needs, not from what is trending.' },
      scene: {
        active: ['app'],
        hide: ['sql', 'kv', 'doc', 'wide', 'graph', 'search', 'blob'],
      },
    },
    {
      label: 'Relational',
      tag: 'concept',
      title: 'Relational: tables, joins and safe transactions',
      body:
        'A **relational database** keeps data in tables with rows and columns, like a spreadsheet, and tables can be linked. You ask it questions in **SQL**. Its superpower is the **transaction**: moving money from Ana to Bo either fully happens or does not happen at all. It is the safe default.',
      analogy: 'It is like a very careful bank clerk with ledgers. Every entry follows strict rules, and nothing is ever half written.',
      deeper:
        'Postgres and MySQL give **ACID** guarantees: Atomicity, Consistency, Isolation, Durability. They support joins, constraints and secondary indexes. A single well-tuned Postgres node handles roughly 10–50k simple queries per second and terabytes of data. Instagram ran on Postgres for years. Scaling writes beyond one machine is the hard part (see sharding).',
      callout: { kind: 'tip', text: 'If you are unsure, start with Postgres. You can still split data out later when a real need appears.' },
      scene: {
        active: ['sql'],
        hot: ['app-sql'],
        hide: ['kv', 'doc', 'wide', 'graph', 'search', 'blob'],
        packets: [{ path: ['app', 'sql'], label: 'BEGIN…COMMIT', tone: 'req' }],
        tables: [{ title: 'accounts', cols: ['id', 'owner', 'balance'], rows: [['1', 'Ana', '90'], ['2', 'Bo', '110']], hi: [0, 1], corner: 'tr' }],
      },
    },
    {
      label: 'Key-value',
      tag: 'concept',
      title: 'Key-value: the giant fast dictionary',
      body:
        'A **key-value store** is the simplest idea: give it a key, get back a value. No joins, no fancy questions. Because it is so simple, it is extremely fast and easy to spread over many machines. Use it for sessions, shopping carts, counters and caches. **Redis** and **DynamoDB** are famous examples.',
      analogy: 'It is a coat check. You hand over a ticket number and get your coat back instantly. Nobody asks what colour the coat is.',
      deeper:
        'Redis keeps data in RAM and answers in well under 1 ms, about 100k operations per second per node. DynamoDB is a managed store that scales horizontally with single-digit millisecond reads at almost any size, but you must design around the partition key and cannot do ad hoc joins.\n\nThe cost of simplicity: you can only ask what you planned for.',
      scene: {
        active: ['kv'],
        hot: ['app-kv'],
        hide: ['doc', 'wide', 'graph', 'search', 'blob'],
        dim: ['sql'],
        packets: [{ path: ['app', 'kv'], label: 'GET cart:42', tone: 'req' }, { path: ['kv', 'app'], label: '3 items', tone: 'res', delay: 1.2 }],
      },
    },
    {
      label: 'Document',
      tag: 'concept',
      title: 'Document: one flexible JSON blob per thing',
      body:
        'A **document database** stores a whole thing, like a product with all its details, as one JSON-like document. Different products can have different fields. You read the entire product in one go, with no joins. **MongoDB** is the best known. It suits catalogs, content and user profiles that change shape often.',
      analogy: 'Each product has its own folder holding every paper about it. Open the folder and everything is there, even if another folder has different papers.',
      deeper:
        'Documents are usually 16 MB or less (MongoDB’s cap). Reading one document touches one place, which is fast. The downside appears when data is shared across documents: updating a seller name copied into a million products is hard.\n\nModern MongoDB and Postgres `jsonb` both support transactions and indexing inside JSON, so the gap with relational has narrowed.',
      scene: {
        active: ['doc'],
        hot: ['app-doc'],
        hide: ['wide', 'graph', 'search', 'blob'],
        dim: ['sql', 'kv'],
        packets: [{ path: ['app', 'doc'], label: 'find product', tone: 'req' }, { path: ['doc', 'app'], label: 'JSON doc', tone: 'data', delay: 1.2 }],
        notes: [{ at: 'doc', text: '{ name, price,\n  specs:{…} }', pos: 'right' }],
      },
    },
    {
      label: 'Wide-column',
      tag: 'concept',
      title: 'Wide-column: built for oceans of writes',
      body:
        'A **wide-column store** such as **Cassandra** spreads data across hundreds of machines with no single boss, and writing is very cheap. It is perfect for things that arrive non-stop: messages, sensor readings, activity logs. The price: you must design your tables around your exact queries.',
      analogy: 'Think of a huge mailroom with hundreds of clerks. Any clerk can accept a letter at once, so it never jams. But finding a letter by anything other than its address takes work.',
      deeper:
        'Cassandra and Bigtable use an **LSM** storage engine (writes go to memory and an append-only log first), so writes are sequential and very fast. Data is partitioned by a partition key and sorted inside a partition by clustering columns.\n\nDiscord stored trillions of messages in Cassandra (later ScyllaDB), partitioned by channel and time bucket. Cassandra is **BASE**-style: tunable consistency, no joins.',
      callout: { kind: 'warn', text: 'Wide-column stores force query-first design. If your questions change often, you will fight the model.' },
      scene: {
        active: ['wide'],
        hot: ['app-wide'],
        hide: ['graph', 'search', 'blob'],
        dim: ['sql', 'kv', 'doc'],
        packets: [
          { path: ['app', 'wide'], label: 'msg 1', tone: 'data' },
          { path: ['app', 'wide'], label: 'msg 2', tone: 'data', delay: 0.4 },
          { path: ['app', 'wide'], label: 'msg 3', tone: 'data', delay: 0.8 },
        ],
        notes: [{ at: 'wide', text: '1M+ writes/s\nacross the cluster', pos: 'right' }],
      },
    },
    {
      label: 'Specialists',
      tag: 'concept',
      title: 'Graph, search and blob: the specialists',
      body:
        '**Graph** databases store things and their links, so “friends of friends who like jazz” is easy. **Search** engines like **Elasticsearch** find words fast, even with typos. **Blob** stores such as **Amazon S3** keep big files, like photos and videos, cheaply and safely. Each does one job very well.',
      analogy: 'A graph database is a map of who knows whom. A search engine is the index at the back of a book. A blob store is a giant warehouse with numbered boxes.',
      deeper:
        'Search engines build an **inverted index** (word → list of documents) and rank by relevance. They are usually a secondary copy fed from the main database, never the source of truth.\n\nS3 stores objects up to 5 TB at 11 nines of durability (99.999999999%). Databases should hold the file’s URL and metadata, not the bytes. Graph stores shine at 3+ hop traversals, which become painfully slow as SQL self-joins.',
      scene: {
        active: ['graph', 'search', 'blob'],
        hot: ['app-graph', 'app-search', 'app-blob'],
        dim: ['sql', 'kv', 'doc', 'wide'],
        packets: [
          { path: ['app', 'graph'], label: 'friends of', tone: 'req' },
          { path: ['app', 'search'], label: 'q=“jazz”', tone: 'req', delay: 0.5 },
          { path: ['app', 'blob'], label: 'PUT photo', tone: 'data', delay: 1 },
        ],
      },
    },
    {
      label: 'Polyglot',
      tag: 'recap',
      title: 'Use several stores, and sync them',
      body:
        'Real systems mix stores. An online shop might keep orders in Postgres, carts in Redis, product pages in MongoDB, search in Elasticsearch and images in S3. The main database is the **source of truth**. The others are copies shaped for speed. Choose by access pattern, then keep copies in sync.',
      analogy: 'A chef uses a knife, a whisk and an oven. Using only one tool for every job makes a mess.',
      deeper:
        'This is **polyglot persistence**. Keep one authoritative store per fact and derive the rest through events or change data capture. The cost is real: more systems to run, and copies can briefly disagree.\n\nQuick guide: money and orders need ACID (relational). Huge write streams need wide-column. Lookups by key at huge scale need key-value. Text needs search. Files need blobs.',
      callout: { kind: 'key', text: 'ACID = safe and strict. BASE = available and fast, with data that becomes consistent soon.' },
      scene: {
        active: ['app', 'sql', 'kv', 'doc', 'wide', 'graph', 'search', 'blob'],
        hot: ['app-sql', 'app-kv', 'app-doc', 'app-wide', 'app-graph', 'app-search', 'app-blob'],
      },
    },
  ],
  devNotes: [
    'Write down your top five queries and their rates before comparing databases.',
    'Default to Postgres. Move data out only when you can name the limit you hit (write volume, latency, text search, file size).',
    'Never store large files in your main database. Put them in S3 and store the key.',
    'Treat Elasticsearch and caches as rebuildable copies, not as the source of truth.',
    'Check the managed option first: DynamoDB, Aurora or Atlas saves a lot of on-call pain.',
  ],
  interview: [
    {
      q: 'How do you choose between SQL and NoSQL for a new service?',
      a: 'I start from access patterns and consistency needs. If the data is relational, needs joins, multi-row transactions or ad hoc queries, and fits on one node or a few replicas, I pick a relational database such as Postgres. If I need massive write throughput, predictable single-key latency or horizontal scaling from day one, and my queries are known up front, I consider DynamoDB or Cassandra and design tables around the queries. I would also mention that the lines blur: Postgres has jsonb and MongoDB has transactions. I would justify with numbers, for example 5k QPS at 200 GB is comfortably relational.',
    },
    {
      q: 'Explain ACID versus BASE.',
      a: 'ACID is the transactional guarantee of classic relational databases: Atomicity (all or nothing), Consistency (rules such as constraints are preserved), Isolation (concurrent transactions do not see each other’s partial work) and Durability (committed data survives a crash, usually via a write-ahead log). BASE (Basically Available, Soft state, Eventually consistent) describes many distributed NoSQL systems that favour availability and partition tolerance: replicas may briefly disagree but converge. ACID suits money and inventory. BASE suits feeds, counters and activity logs where a brief inconsistency is acceptable.',
    },
    {
      q: 'You are designing a chat app with billions of messages. Which store?',
      a: 'Messages are append-heavy, read by conversation and time, and need to scale across many machines. A wide-column store like Cassandra or ScyllaDB fits: partition by channel plus a time bucket so one partition stays bounded, cluster by message id for ordering. Discord took this route. User accounts and billing would stay in a relational store, attachments in S3, and a search index such as Elasticsearch would be fed asynchronously for message search. I would also flag hot partitions for very active channels.',
    },
    {
      q: 'Why not store images directly in the database?',
      a: 'Large blobs bloat tables and backups, evict useful pages from the buffer cache, make replication slow and cost far more per GB than object storage. S3 gives cheap, durable (11 nines) storage with CDN integration and pre-signed uploads. The database stores only the object key, size and metadata. The trade-off is that the file and its row can drift apart, so write the file first, then the row, and run a cleanup job for orphans.',
    },
  ],
  pitfalls: [
    'Choosing a trendy NoSQL database for a small, relational problem, then rebuilding joins by hand in application code.',
    'Treating a search index or cache as the source of truth, then losing data when it is rebuilt.',
    'Picking a key-value or wide-column store without listing the queries first. You cannot add new query shapes cheaply later.',
    'Putting big files in the database and wondering why backups take hours.',
  ],
};

/* ───────────────────────── Lesson: Indexing & replication ───────────────────────── */
const indexingReplication: Lesson = {
  id: 'sd-indexing-replication',
  title: 'Indexing & Replication',
  minutes: 15,
  level: 'Intermediate',
  summary: 'Indexes make reads fast, and copies of the data make them safe and scalable. Both come with trade-offs you must be able to explain.',
  bigIdea: 'An index is the table of contents of a book, and replication is photocopying the book and handing copies to other libraries. Fast to find, and safe if one burns down.',
  learn: [
    'How B-tree and LSM engines store data, and when each is better',
    'Leader-follower replication, and why followers are used for reads',
    'Replication lag and how read-your-writes fixes a confusing bug',
    'What failover is and why split-brain is dangerous',
    'When multi-leader replication helps and what conflicts it creates',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'server', x: 90, y: 225, label: 'App', sub: 'writes + reads', info: 'The application sends writes to the leader and (often) reads to followers.' },
      { id: 'idx', kind: 'index', x: 330, y: 90, label: 'Index', sub: 'B-tree or LSM', info: 'A sorted structure that lets the database jump straight to the right rows.' },
      { id: 'leader', kind: 'db', x: 330, y: 225, label: 'Leader', sub: 'accepts writes', info: 'The primary copy. All writes are applied here first.' },
      { id: 'wal', kind: 'file', x: 330, y: 360, label: 'WAL', sub: 'append-only log', info: 'Write-ahead log: every change is written here first so a crash cannot lose it.' },
      { id: 'f1', kind: 'db', x: 600, y: 90, label: 'Follower A', sub: 'read replica', info: 'A copy kept up to date by replaying the leader’s log.' },
      { id: 'f2', kind: 'db', x: 600, y: 225, label: 'Follower B', sub: 'read replica', info: 'Another copy. More followers = more read capacity.' },
      { id: 'f3', kind: 'db', x: 600, y: 360, label: 'Leader EU', sub: 'second region', info: 'In multi-leader setups a second region also accepts writes.' },
    ],
    links: [
      { from: 'app', to: 'leader' },
      { from: 'leader', to: 'idx' },
      { from: 'leader', to: 'wal' },
      { from: 'leader', to: 'f1' },
      { from: 'leader', to: 'f2' },
      { from: 'leader', to: 'f3', dashed: true },
      { from: 'app', to: 'f1', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Slow scan',
      tag: 'problem',
      title: 'Without an index, the database reads everything',
      body:
        'Say a table holds 100 million users and you ask for the user with email `ana@x.com`. With no help, the database checks every row, one by one. That is a **full table scan**, and it can take many seconds. An **index** is a shortcut that lets it jump straight to the right row.',
      analogy: 'Finding one word in a book by reading every page is slow. The index at the back tells you page 212 at once.',
      deeper:
        'A scan of 100M rows reads gigabytes from disk. With an index on `email`, the same lookup touches about 3–4 pages. The trade-off: every index costs extra disk space and slows each write, because the index must be updated too. Index the columns you filter, join and sort on, not everything.',
      scene: {
        active: ['leader'],
        hide: ['idx', 'wal', 'f1', 'f2', 'f3'],
        notes: [{ at: 'leader', text: '100M rows\nscan = seconds', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'B-tree',
      tag: 'concept',
      title: 'B-tree: the sorted tree that most databases use',
      body:
        'A **B-tree** keeps keys in sorted order inside a tree of pages. To find a key, you start at the top and pick a branch a few times, like guessing a number with “higher or lower”. Even for a billion rows you only hop about four times. Postgres and MySQL use B-trees.',
      analogy: 'It is a phone book where the top page says “A–M this way, N–Z that way”, and each next page narrows it down.',
      deeper:
        'Each B-tree node is a disk page (often 8–16 KB) holding hundreds of keys, so the tree is very shallow: height 3–4 covers billions of rows. Reads are fast, and range queries (`BETWEEN`) are cheap because leaves are sorted and linked.\n\nWrites update pages **in place**, which means random disk writes, so heavy write loads can be slower.',
      callout: { kind: 'tip', text: 'A composite index on `(user_id, created_at)` serves both “this user’s posts” and “this user’s newest posts”.' },
      scene: {
        active: ['leader', 'idx'],
        hot: ['leader-idx'],
        hide: ['wal', 'f1', 'f2', 'f3'],
        packets: [{ path: ['leader', 'idx'], label: 'find ana@x', tone: 'req' }, { path: ['idx', 'leader'], label: 'row 8231', tone: 'res', delay: 1.2 }],
        notes: [{ at: 'idx', text: '4 hops for\n1 billion keys', pos: 'right' }],
      },
    },
    {
      label: 'LSM tree',
      tag: 'technique',
      title: 'LSM tree: make writes fast by only appending',
      body:
        'An **LSM tree** takes the opposite approach. New writes go first into a log and a small sorted table in memory, which is very fast. When it fills, it is saved to disk as a sorted file. A background job later merges the files. **Cassandra**, **RocksDB** and many NoSQL stores work this way.',
      analogy: 'You drop letters into an inbox tray quickly, then tidy and file them in bulk later, instead of walking to the filing cabinet for each one.',
      deeper:
        'The path: **WAL** append (durability) → in-memory **memtable** → flush to an immutable SSTable → background **compaction** merges tables. Writes are sequential and fast.\n\nReads may have to check several files, softened by **Bloom filters** (a cheap test that says “definitely not here”). The cost is **write amplification** from compaction. Rule of thumb: B-tree for read-heavy workloads, LSM for write-heavy ones.',
      scene: {
        active: ['leader', 'wal', 'idx'],
        hot: ['leader-wal'],
        hide: ['f1', 'f2', 'f3'],
        packets: [{ path: ['leader', 'wal'], label: 'append', tone: 'data' }, { path: ['leader', 'idx'], label: 'memtable', tone: 'data', delay: 0.8 }],
        notes: [{ at: 'wal', text: 'crash-safe: log first', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Replication',
      tag: 'concept',
      title: 'Leader and followers: copies for safety and speed',
      body:
        'One machine can die or get too busy. So we keep **copies**. In **leader-follower** replication, all writes go to one leader. The leader sends each change to its followers, which replay it. If one machine is lost, another still has the data. Followers can also answer reads, which spreads the load.',
      analogy: 'A teacher writes on the board (leader), and students copy it into their notebooks (followers). Questions about the notes can go to any student.',
      deeper:
        'The leader streams its WAL (Postgres streaming replication) or binlog (MySQL) to followers. **Synchronous** replication waits for a follower to confirm: safer but slower, and a slow follower blocks writes. **Asynchronous** does not wait: fast, but recent writes can be lost if the leader dies. Many systems use one sync follower plus several async ones.\n\nA read-heavy app can add followers to multiply read capacity. Writes still all hit one leader.',
      scene: {
        active: ['leader', 'f1', 'f2'],
        hot: ['leader-f1', 'leader-f2', 'app-leader'],
        hide: ['f3'],
        packets: [
          { path: ['app', 'leader'], label: 'write x=5', tone: 'req' },
          { path: ['leader', 'f1'], label: 'x=5', tone: 'data', delay: 1.1 },
          { path: ['leader', 'f2'], label: 'x=5', tone: 'data', delay: 1.1 },
        ],
      },
    },
    {
      label: 'Lag',
      tag: 'tradeoff',
      title: 'Replication lag and read-your-writes',
      body:
        'Followers are a little behind, often by milliseconds but sometimes by seconds. You post a comment, the page reloads from a follower, and your comment is missing! That is **replication lag**. A fix is **read-your-writes**: right after you write, send your reads to the leader, or to a follower known to be caught up.',
      analogy: 'You tell a friend a secret and then ask their sibling about it a second later. The sibling has not heard yet.',
      deeper:
        'Typical lag is under 100 ms, but it spikes with heavy writes or network problems. Tactics: route a user’s reads to the leader for ~10 s after they write; pass a **log position token** and read only from followers that have reached it; or use sticky sessions.\n\nRelated anomalies: **monotonic reads** (a user must not see data go back in time when hopping between followers) and consistent prefix reads.',
      callout: { kind: 'warn', text: 'Read replicas silently serve stale data. Never use them for checks like “is this username taken?” right before a write.' },
      scene: {
        active: ['app', 'f1'],
        hot: ['app-f1'],
        hide: ['f3'],
        packets: [
          { path: ['app', 'f1'], label: 'read x', tone: 'req' },
          { path: ['f1', 'app'], label: 'x=4 (stale)', tone: 'bad', delay: 1.1 },
        ],
        tables: [{ title: 'Replica lag', cols: ['node', 'x', 'lag'], rows: [['Leader', '5', '0 ms'], ['Follower A', '4', '350 ms'], ['Follower B', '5', '20 ms']], hi: [1], corner: 'tr' }],
      },
    },
    {
      label: 'Failover',
      tag: 'technique',
      title: 'Failover: promoting a follower when the leader dies',
      body:
        'If the leader crashes, the system must pick a new one. Tools notice the leader stopped answering, choose the follower with the most data, and **promote** it. Apps then send writes to the new leader. This is called **failover**. The danger is two nodes both thinking they are the leader.',
      analogy: 'If the team captain gets sick, the team picks a new captain. Chaos begins if two players both think they are in charge.',
      deeper:
        'Steps: detect via heartbeat timeouts (typically 10–30 s) → elect the most up-to-date follower → reconfigure clients → make the old leader rejoin as a follower. With async replication, writes the old leader had not shipped are lost.\n\n**Split-brain** (two leaders) can corrupt data. Prevent it with consensus (Raft, Paxos), a quorum, and **fencing** that blocks the old leader. Managed services like Amazon RDS Multi-AZ automate failover in ~60 s.',
      scene: {
        active: ['f1'],
        hot: ['app-f1'],
        dim: ['leader', 'idx', 'wal'],
        hide: ['f3'],
        notes: [
          { at: 'leader', text: 'crashed', tone: 'bad', pos: 'top' },
          { at: 'f1', text: 'promoted to leader', tone: 'ok', pos: 'right' },
        ],
        packets: [{ path: ['app', 'f1'], label: 'writes now here', tone: 'ok' }],
      },
    },
    {
      label: 'Multi-leader',
      tag: 'tradeoff',
      title: 'Multi-leader: many places accept writes',
      body:
        'With **multi-leader** replication, several leaders each accept writes, say one per region. A user in Europe writes to the nearby EU leader, so it is fast, and the leaders exchange changes. The catch: two people can edit the same thing at the same time. This is a **write conflict** that must be resolved.',
      analogy: 'Two offices both keep a copy of the same shared calendar. If each books the same room at the same time, someone must decide who wins.',
      deeper:
        'Used for multi-region apps, offline-capable clients and collaborative editing. Conflict handling options: **last-write-wins** by timestamp (simple, but silently drops data), merge rules, **CRDTs** (data types that always merge cleanly), or asking the user. Cassandra and DynamoDB Global Tables are leaderless or multi-region designs with similar trade-offs.\n\nIf you can avoid it, route each user to one home region so conflicts rarely happen.',
      callout: { kind: 'key', text: 'Single leader = simple and consistent. Multi-leader = low latency across regions, but you must handle conflicts.' },
      scene: {
        active: ['leader', 'f3'],
        hot: ['leader-f3'],
        packets: [
          { path: ['leader', 'f3'], label: 'x=5', tone: 'data' },
          { path: ['f3', 'leader'], label: 'x=7 !', tone: 'bad', delay: 0.6 },
        ],
        notes: [{ at: 'f3', text: 'conflict: x=5 or 7?', tone: 'bad', pos: 'right' }],
      },
    },
  ],
  devNotes: [
    'Run EXPLAIN on slow queries. A “Seq Scan” on a big table usually means a missing index.',
    'Every extra index speeds reads but slows writes and uses disk. Drop unused ones.',
    'Send reads that must be fresh (right after the user wrote) to the leader. Everything else can use followers.',
    'Monitor replication lag as a metric and alert when it passes your tolerance.',
    'Practise failover in staging. An untested failover plan is not a plan.',
  ],
  interview: [
    {
      q: 'B-tree versus LSM tree: when would you choose each?',
      a: 'B-trees update sorted pages in place, so point reads and range scans are predictable and fast with about 3-4 page reads, but writes cause random IO and page splits. They are the default in Postgres, MySQL InnoDB and most OLTP systems. LSM trees buffer writes in a memtable plus a WAL, flush sorted immutable files and compact in the background. Writes are sequential and fast, and compression is good, but reads may touch several files (mitigated by Bloom filters) and compaction causes write amplification and latency spikes. I pick B-tree for read-heavy, latency-predictable workloads and LSM for write-heavy ingestion such as Cassandra, RocksDB or time-series data.',
    },
    {
      q: 'A user posts a comment and does not see it after refresh. What is happening and how do you fix it?',
      a: 'It is almost certainly replication lag: the write went to the leader but the next read hit a follower that has not yet applied it. Fixes include read-your-writes consistency: for a short window after a write (say 10 seconds), pin that user’s reads to the leader; or return a log sequence number with the write and only read from replicas that have reached it. For monotonic reads, use sticky routing so a user always hits the same replica. The trade-off is more load on the leader, so apply it only where staleness is visible to the user.',
    },
    {
      q: 'Explain synchronous versus asynchronous replication.',
      a: 'In synchronous replication the leader waits for at least one follower to confirm before acknowledging the write. No acknowledged write is lost if the leader fails, but write latency includes a network round trip and an unavailable follower can stall writes. In asynchronous replication the leader acknowledges immediately and ships changes later. It is faster and more available, but recent writes can be lost on failover and followers are stale. A common compromise is semi-synchronous: one sync follower and the rest async, so there is always at least one fully up-to-date copy.',
    },
    {
      q: 'What is split-brain and how do you prevent it?',
      a: 'Split-brain is when a network partition or a false failure detection leaves two nodes both acting as leader, each accepting writes, so the data diverges and may be impossible to merge. Prevention: use a consensus protocol (Raft, Paxos, ZooKeeper or etcd) so a new leader needs a majority quorum; use leases and epoch or term numbers so stale leaders are rejected; use fencing tokens or STONITH to cut off the old leader; and run an odd number of voters across failure domains.',
    },
  ],
  pitfalls: [
    'Adding an index for every column, then wondering why inserts got slow.',
    'Reading your own write from a replica and treating the stale answer as a bug in the app.',
    'Failing over to a follower that was far behind, which silently loses recent writes.',
    'Using last-write-wins in a multi-leader setup for data you cannot afford to lose.',
  ],
};

/* ───────────────────────── Lesson: Partitioning / sharding ───────────────────────── */
const sharding: Lesson = {
  id: 'sd-partitioning-sharding',
  title: 'Partitioning & Sharding',
  minutes: 16,
  level: 'Intermediate',
  summary: 'When data or writes outgrow one machine, split them across many. How you split decides whether the system is smooth or lopsided.',
  bigIdea: 'Sharding is a library that outgrew one building: you split the books into several buildings, and need a clear rule to know which building holds which book.',
  learn: [
    'Why replication does not solve write or storage limits, but sharding does',
    'Range, hash and directory partitioning with their trade-offs',
    'What a hot partition is and how to tame it',
    'Consistent hashing with virtual nodes, and why it makes resharding cheap',
    'Why secondary indexes and cross-shard queries are hard',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'server', x: 90, y: 225, label: 'App', sub: 'sends queries', info: 'The application, or a client library, that needs to find the right shard.' },
      { id: 'router', kind: 'router', x: 300, y: 225, label: 'Shard router', sub: 'maps key to shard', info: 'Looks at the shard key and forwards the query to the right shard (for example Vitess or mongos).' },
      { id: 's1', kind: 'db', x: 520, y: 90, label: 'Shard 1', sub: 'users A–H', info: 'Holds one slice of the data.' },
      { id: 's2', kind: 'db', x: 520, y: 225, label: 'Shard 2', sub: 'users I–P', info: 'Holds another slice.' },
      { id: 's3', kind: 'db', x: 520, y: 360, label: 'Shard 3', sub: 'users Q–Z', info: 'Holds the last slice.' },
      { id: 's4', kind: 'db', x: 700, y: 225, label: 'Shard 4 (new)', sub: 'added later', info: 'A new shard added when the cluster grows.' },
    ],
    links: [
      { from: 'app', to: 'router' },
      { from: 'router', to: 's1' },
      { from: 'router', to: 's2' },
      { from: 'router', to: 's3' },
      { from: 's2', to: 's4', dashed: true, label: 'split' },
    ],
  },
  steps: [
    {
      label: 'Too big',
      tag: 'problem',
      title: 'One machine cannot hold or write it all',
      body:
        'Your app grows to 5 TB of data and 40,000 writes per second. One server runs out of disk and CPU. Copies (replicas) help with reads, but every copy still holds **all** the data and all writes hit one leader. The fix is to cut the data into pieces, called **shards**, and put each piece on its own machine.',
      analogy: 'One library building is full. Adding photocopies of every book does not make room. You need more buildings, each holding different books.',
      deeper:
        'Vertical scaling (a bigger box) works until it does not: the biggest cloud instances top out around a few TB of RAM and tens of thousands of IOPS, and cost grows faster than capacity. **Partitioning** splits data inside one system; **sharding** usually means the pieces live on different machines. Instagram, Pinterest and Slack all sharded MySQL or Postgres.',
      callout: { kind: 'tip', text: 'Delay sharding. Replicas, caching, indexes and a bigger machine are much simpler. Shard when you can name the limit you have hit.' },
      scene: {
        active: ['app'],
        hide: ['router', 's1', 's2', 's3', 's4'],
      },
    },
    {
      label: 'Range',
      tag: 'concept',
      title: 'Range partitioning: slices in order',
      body:
        'In **range** partitioning, each shard owns a continuous slice of the key, like users A–H on shard 1. Finding a range, such as all orders from last week, is cheap because the data sits together. The danger: if everyone writes to the newest slice, one shard does all the work.',
      analogy: 'It is like encyclopedia volumes: volume 1 is A–C, volume 2 is D–F. Looking up all words from D to F means opening just one volume.',
      deeper:
        'Range sharding keeps keys sorted, so range scans stay on one or few shards. HBase and Bigtable use it, and CockroachDB and Spanner split ranges automatically.\n\nThe weakness is **hotspots**: keys like timestamps or auto-increment ids send all new writes to the last range. Fix by prefixing keys with something spread out, such as a user id or a hash bucket.',
      scene: {
        active: ['router', 's1', 's2', 's3'],
        hot: ['app-router', 'router-s1', 'router-s2', 'router-s3'],
        hide: ['s4'],
        packets: [{ path: ['app', 'router', 's2'], label: 'user=“Mia”', tone: 'req' }],
        tables: [{ title: 'Range map', cols: ['shard', 'keys'], rows: [['1', 'A – H'], ['2', 'I – P'], ['3', 'Q – Z']], hi: [1], corner: 'tr' }],
      },
    },
    {
      label: 'Hash + dir',
      tag: 'concept',
      title: 'Hash and directory partitioning',
      body:
        'With **hash** partitioning, you run the key through a hash function and use the answer to choose a shard. Keys spread out evenly, but neighbours end up far apart, so range queries must ask every shard. With **directory** partitioning, a lookup table says exactly where each key lives. It is flexible, but the table must be kept safe and fast.',
      analogy: 'Hashing is dealing cards into piles at random: very even, but you cannot find “all the hearts” in one pile. A directory is a map on the wall that says which pile holds what.',
      deeper:
        '`shard = hash(user_id) % N` balances load well, but changing `N` remaps almost every key, so everything must move. That is why real systems use consistent hashing or a fixed number of many small partitions.\n\nDirectory (lookup-service) sharding lets you move one big tenant to its own shard. Slack and many multi-tenant SaaS products do this. The directory itself is a new single point of failure, so cache it and replicate it.',
      scene: {
        active: ['router'],
        hot: ['router-s1', 'router-s2', 'router-s3'],
        hide: ['s4'],
        packets: [
          { path: ['app', 'router'], label: 'user 4817', tone: 'req' },
          { path: ['router', 's3'], label: 'hash%3=2', tone: 'ctrl', delay: 1.1 },
        ],
        notes: [{ at: 'router', text: 'hash(4817) % 3 = 2', pos: 'top' }],
      },
    },
    {
      label: 'Hot spot',
      tag: 'problem',
      title: 'Hot partitions: when one shard gets all the love',
      body:
        'Even with a good rule, traffic can be lopsided. When a celebrity posts, millions hit the same key, and one shard overheats while the others sit idle. That is a **hot partition**. Fixes include splitting that key into several sub-keys, caching it, or giving the busy key its own dedicated shard.',
      analogy: 'A shop with ten checkout lanes is useless if all the customers queue at lane 3.',
      deeper:
        'Choose a **shard key** with high cardinality and even access: `user_id` is usually good, `country` or `created_date` usually is not. For a single very hot key, **salting** helps: write to `post:42#0 … post:42#9` and merge on read, trading read cost for write spread.\n\nDynamoDB adaptively splits hot partitions, but a single key is still capped at about 1,000 writes/s, so salting or caching is needed for extreme keys.',
      callout: { kind: 'warn', text: 'A great hash cannot save a bad shard key. Check the real access distribution, not just the key distribution.' },
      scene: {
        active: ['s2'],
        dim: ['s1', 's3'],
        hot: ['router-s2'],
        hide: ['s4'],
        packets: [
          { path: ['router', 's2'], label: 'celeb post', tone: 'bad' },
          { path: ['router', 's2'], label: 'celeb post', tone: 'bad', delay: 0.3 },
          { path: ['router', 's2'], label: 'celeb post', tone: 'bad', delay: 0.6 },
        ],
        notes: [{ at: 's2', text: '90% of traffic', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Consistent',
      tag: 'technique',
      title: 'Consistent hashing with virtual nodes',
      body:
        'Imagine a circle (a **ring**) of numbers. Servers and keys are both placed on it, and each key belongs to the next server clockwise. Adding a server only steals keys from its neighbour, so little data moves. Each server sits on the ring many times, called **virtual nodes**, which keeps the load even.',
      analogy: 'Picture houses along a circular road, each owning the road up to the next house. When a new house is built, it takes over only a short stretch from its neighbour.',
      deeper:
        'With `hash % N`, going from 3 to 4 servers moves about 75% of keys. With consistent hashing it moves only about `1/N` (25%).\n\nA server with a single ring position can get an unlucky big arc. Using 100–256 **vnodes** per server evens out load, and lets stronger machines own more vnodes. Cassandra, DynamoDB’s original design (Dynamo), Riak and many CDNs use this. Vnodes also speed recovery, since a dead node’s load spreads over many peers.',
      scene: {
        active: ['router', 's1', 's2', 's3'],
        hide: ['s4'],
        hot: ['router-s1', 'router-s2', 'router-s3'],
        tables: [{ title: 'Ring (vnodes)', cols: ['position', 'owner'], rows: [['10', 'S1'], ['25', 'S3'], ['40', 'S2'], ['55', 'S1'], ['70', 'S3'], ['85', 'S2']], hi: [2], corner: 'tr' }],
        notes: [{ at: 'router', text: 'each server owns\nmany small arcs', pos: 'top' }],
      },
    },
    {
      label: 'Resharding',
      tag: 'technique',
      title: 'Resharding: growing without stopping the world',
      body:
        'When shards fill up, you add a new one and move some data to it, while users keep working. Systems copy the data in the background, keep both copies in sync, and then switch traffic over. Using many small partitions from the start, more than machines, makes each move small and safe.',
      analogy: 'It is like moving some books to a new library building while the old one stays open, and changing the signs only once the books have arrived.',
      deeper:
        'A safe online reshard: (1) create the target and copy a snapshot, (2) stream ongoing changes (CDC), (3) verify, (4) briefly pause writes and flip the routing map, (5) delete the old data later. Tools: Vitess (YouTube), Citus, MongoDB balancer.\n\nKafka and Elasticsearch pre-split into many partitions (for example 256 shards for 4 nodes) so adding nodes only moves whole partitions. Changing the number of partitions itself is the painful part, so overshoot early.',
      scene: {
        active: ['s2', 's4'],
        hot: ['s2-s4', 'router-s2'],
        packets: [{ path: ['s2', 's4'], label: 'copy half', tone: 'data' }, { path: ['s2', 's4'], label: 'live changes', tone: 'ctrl', delay: 0.8 }],
        notes: [{ at: 's4', text: 'takes over I–L', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Scatter',
      tag: 'tradeoff',
      title: 'Secondary indexes and cross-shard queries',
      body:
        'Sharding by `user_id` is great for “show this user’s data”. But “find users by email” does not know which shard to ask, so the router must ask **all** shards and combine the answers: **scatter-gather**. It is slow and gets worse with more shards. Also, joins and transactions across shards are costly.',
      analogy: 'Looking someone up by phone number in phone books sorted by name means checking every book in the city.',
      deeper:
        'Two index styles. A **local index** (document-partitioned) lives with each shard: writes are cheap, reads scatter to all shards. A **global index** (term-partitioned) is itself sharded by the indexed value: reads hit one shard, but a write must update another shard, usually asynchronously, so it can lag. DynamoDB global secondary indexes work this way.\n\nCross-shard transactions need two-phase commit or sagas. Better: choose a shard key so most queries and transactions stay inside one shard.',
      callout: { kind: 'key', text: 'Design around the shard key: queries that include it hit one shard, queries that do not hit them all.' },
      scene: {
        active: ['router', 's1', 's2', 's3'],
        hot: ['router-s1', 'router-s2', 'router-s3'],
        hide: ['s4'],
        packets: [
          { path: ['router', 's1'], label: 'email=?', tone: 'req' },
          { path: ['router', 's2'], label: 'email=?', tone: 'req' },
          { path: ['router', 's3'], label: 'email=?', tone: 'req' },
          { path: ['s2', 'router'], label: 'found', tone: 'ok', delay: 1.3 },
        ],
      },
    },
  ],
  devNotes: [
    'Choose the shard key from your top queries. Most requests should name it so they hit exactly one shard.',
    'Pick a key with many distinct values and even traffic. Avoid timestamps and low-cardinality fields as the only key.',
    'Create far more logical partitions than machines (for example 256 for 8 nodes) so you can move them later.',
    'Keep joins and transactions within a shard. Cross-shard work needs sagas or two-phase commit and is slow.',
    'Do not shard until simpler fixes are exhausted. It makes every query, migration and backup harder.',
  ],
  interview: [
    {
      q: 'Compare range, hash and directory partitioning.',
      a: 'Range partitioning gives each shard a contiguous key interval, so range scans are efficient and data stays ordered, but sequential keys such as timestamps create hotspots on the last range. Hash partitioning applies a hash to the key, giving even distribution and few hotspots, but range queries need scatter-gather and adding nodes with plain modulo reshuffles most data (fix with consistent hashing or fixed partitions). Directory partitioning uses a lookup service that maps keys or tenants to shards. It is the most flexible, and you can move a big tenant alone, but the directory is another component that must be fast and highly available. I choose by query shape: ranges for time-ordered scans, hash for point lookups at scale, directory for multi-tenant isolation.',
    },
    {
      q: 'What is consistent hashing and why use virtual nodes?',
      a: 'Consistent hashing maps both servers and keys onto a ring using the same hash function, and each key is owned by the first server clockwise. When a server joins or leaves, only the keys in its arc move, roughly 1/N of the data, instead of nearly all keys as with hash modulo N. Plain consistent hashing can give uneven arcs and, when a node dies, dumps all its load on one neighbour. Virtual nodes place each physical server at many ring positions, which evens the distribution, lets heterogeneous machines take proportional shares, and spreads a failed node’s load across many peers. Cassandra, Dynamo and many CDNs and caches use it.',
    },
    {
      q: 'Your sharded database has one shard at 95% CPU while others are at 10%. What do you do?',
      a: 'First confirm it is a hot partition by looking at per-key traffic, not just per-shard. Short term: cache the hot keys, rate-limit abusive callers, and add read replicas for that shard. If a single key is hot (a celebrity), split it using salting (write to key#0 to key#N and merge on read) or give it a dedicated shard. Medium term: if the shard key causes skew (for example country or date), re-key by a higher-cardinality field or add a hash prefix, and split the overloaded range into smaller partitions with an online reshard. Long term: add adaptive splitting or load-based rebalancing and monitor per-partition metrics.',
    },
    {
      q: 'How do you handle queries on a non-shard-key field, such as email?',
      a: 'Options: scatter-gather to all shards (simple, but latency is that of the slowest shard and cost grows with shard count); a local secondary index per shard (cheap writes, scatter reads); a global secondary index partitioned by email (single-shard reads, but writes touch two shards and the index is usually eventually consistent); or a separate lookup table, email to user_id, sharded by email, which is then used to route to the right user shard. For heavy text search, feed an Elasticsearch cluster asynchronously. I choose by read-versus-write ratio and how stale the lookup may be.',
    },
  ],
  pitfalls: [
    'Sharding too early, then paying the complexity tax for years on a database that one machine could have handled.',
    'Using `hash(key) % N` and then discovering that adding one node reshuffles nearly all the data.',
    'Picking a shard key like date or country that sends most traffic to one shard.',
    'Designing cross-shard joins and transactions into the core flow instead of keeping them within one shard.',
  ],
};

const chapter: Chapter = {
  id: 'sd-data-storage',
  num: 3,
  title: 'Data Storage & Scaling Data',
  blurb: 'Choose the right database, speed it up with indexes, copy it with replication and split it with sharding when one machine is no longer enough.',
  lessons: [chooseDatabase, indexingReplication, sharding],
  quiz: [
    {
      q: 'You need to store billions of chat messages with very high write throughput, spread over many machines. Which family fits best?',
      options: ['Relational with joins', 'Wide-column store such as Cassandra', 'Graph database', 'Blob store'],
      answer: 1,
      explain: 'Wide-column stores use LSM storage and a masterless design, so writes are cheap and scale across many nodes. Discord used Cassandra for messages.',
    },
    {
      q: 'Which statement about indexes is true?',
      options: [
        'Indexes make reads and writes both faster',
        'Indexes speed up reads but add cost to every write and use extra space',
        'Indexes are only useful for text search',
        'You should index every column',
      ],
      answer: 1,
      explain: 'Each index must be updated on every write and takes disk space, so index only the columns you filter, join or sort on.',
    },
    {
      q: 'A user posts a comment and it does not appear on reload, but shows up a second later. The most likely cause is:',
      options: ['A cache TTL that is too long', 'Replication lag on a follower', 'A full table scan', 'Too many shards'],
      answer: 1,
      explain: 'The write went to the leader but the read hit a follower that had not applied it yet. Read-your-writes routing fixes it.',
    },
    {
      q: 'Why is a plain hash(key) % N a poor choice when you expect to add servers?',
      options: [
        'It spreads keys unevenly',
        'It cannot be computed quickly',
        'Changing N remaps almost every key, forcing huge data movement',
        'It only works with range queries',
      ],
      answer: 2,
      explain: 'Going from N to N+1 changes the result for most keys. Consistent hashing moves only about 1/N of them.',
    },
    {
      q: 'What problem do virtual nodes solve in consistent hashing?',
      options: [
        'They encrypt data on the ring',
        'They make range queries cheaper',
        'They make load more even and spread a failed node’s keys across many peers',
        'They remove the need for replication',
      ],
      answer: 2,
      explain: 'Placing each server at many ring positions evens out arc sizes and spreads a failed node’s load over many peers, instead of dumping it all on one neighbour.',
    },
    {
      q: 'You shard users by user_id. Which query is the most expensive?',
      options: ['Get user by user_id', 'Get all orders of one user_id', 'Find a user by email when email is not the shard key', 'Insert a new user'],
      answer: 2,
      explain: 'Without the shard key the router does not know where to look, so it must scatter the query to all shards and gather the answers.',
    },
  ],
  terms: {
    SQL: { full: 'Structured Query Language', desc: 'The standard language for asking relational databases questions and changing their data.' },
    ACID: { full: 'Atomicity, Consistency, Isolation, Durability', desc: 'The four guarantees of a reliable database transaction: all or nothing, rules kept, no interference, and survives crashes.' },
    BASE: { full: 'Basically Available, Soft state, Eventually consistent', desc: 'A looser model used by many distributed NoSQL stores. They stay available and let replicas disagree briefly before converging.' },
    NoSQL: { full: 'Not only SQL', desc: 'A broad name for databases that are not classic relational tables: key-value, document, wide-column and graph stores.' },
    JSON: { full: 'JavaScript Object Notation', desc: 'A simple text format for structured data made of keys and values, used by document databases and APIs.' },
    LSM: { full: 'Log-Structured Merge tree', desc: 'A storage design that buffers writes in memory and a log, flushes sorted files and merges them later. Very fast for writes.' },
    WAL: { full: 'Write-Ahead Log', desc: 'An append-only file where each change is recorded before it is applied, so a crash cannot lose committed data.' },
    CPU: { full: 'Central Processing Unit', desc: 'The chip that executes instructions. A database server can run out of CPU before it runs out of disk.' },
    RAM: { full: 'Random Access Memory', desc: 'Fast, temporary memory. Redis keeps all its data here for sub-millisecond answers.' },
    S3: { full: 'Simple Storage Service', desc: 'Amazon’s object storage for files of any size, with very high durability and low cost per gigabyte.' },
    IOPS: { full: 'Input/Output Operations Per Second', desc: 'How many reads and writes a disk can perform each second.' },
    TB: { full: 'Terabyte', desc: 'About one thousand gigabytes of data.' },
    KB: { full: 'Kilobyte', desc: 'About one thousand bytes. Database pages are often 8 to 16 KB.' },
    MB: { full: 'Megabyte', desc: 'About one million bytes.' },
    QPS: { full: 'Queries Per Second', desc: 'How many database requests arrive each second.' },
    OLTP: { full: 'Online Transaction Processing', desc: 'Workloads with many small, fast reads and writes, such as orders and payments.' },
    CDC: { full: 'Change Data Capture', desc: 'Streaming every change made in a database so other systems or new shards can stay in sync.' },
    CRDT: { full: 'Conflict-free Replicated Data Type', desc: 'A data structure designed so that copies edited at the same time can always be merged without conflict.' },
    CAP: { full: 'Consistency, Availability, Partition tolerance', desc: 'A theorem saying that during a network partition a distributed system must choose between consistency and availability.' },
    AZ: { full: 'Availability Zone', desc: 'A separate data centre inside a cloud region, used so one failure does not take everything down.' },
    RDS: { full: 'Relational Database Service', desc: 'Amazon’s managed service that runs databases such as Postgres and MySQL, including backups and failover.' },
    STONITH: { full: 'Shoot The Other Node In The Head', desc: 'A fencing technique that forcibly shuts down a suspected-dead leader so it cannot cause split-brain.' },
    HBase: { full: 'Hadoop Database', desc: 'An open-source wide-column store modelled on Google Bigtable, using range partitioning.' },
  },
};

export default chapter;
