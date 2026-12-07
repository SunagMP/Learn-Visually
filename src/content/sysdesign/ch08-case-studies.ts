import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Case 1: URL shortener ───────────────────────── */
const u1 = ['user', 'gw', 'app', 'idg', 'cache', 'db', 'q', 'an'];
const hideU = (...keep: string[]) => u1.filter((i) => !keep.includes(i));

const urlShortener: Lesson = {
  id: 'sd-cs-url-shortener',
  title: 'Design a URL Shortener',
  minutes: 18,
  level: 'Advanced',
  summary: 'Turn a long link into a short one like bit.ly/aB3xY9 and redirect millions of clicks fast, the classic first system design problem.',
  bigIdea: 'A URL shortener is a giant coat-check: you hand over a long coat (URL), get a tiny ticket (short code), and later swap the ticket back for the coat in a blink.',
  learn: [
    'How to turn vague requirements into numbers: QPS, storage and read/write ratio',
    'Three ways to generate short IDs: hashing, counter + base62, and pre-generated keys',
    'Schema, cache and the 301 versus 302 redirect trade-off',
    'How to collect click analytics without slowing down redirects',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'browser', x: 80, y: 220, label: 'Client', sub: 'browser / app', info: 'Creates short links and clicks them.' },
      { id: 'gw', kind: 'gateway', x: 240, y: 220, label: 'API gateway', sub: 'LB + rate limit', info: 'Entry point: terminates TLS, rate limits, routes to the service.' },
      { id: 'app', kind: 'server', x: 400, y: 220, label: 'Shortener service', sub: 'stateless', info: 'Creates links and resolves codes. Stateless, so we add copies when traffic grows.' },
      { id: 'idg', kind: 'idea', x: 400, y: 90, label: 'ID generator', sub: 'counter ranges', info: 'Hands each app server a block of numbers (for example 1,000,000 at a time) to turn into base62 codes.' },
      { id: 'cache', kind: 'cache', x: 580, y: 120, label: 'Redis cache', sub: 'hot codes · LRU', info: 'Keeps popular code → URL mappings in memory. A hit costs under 1 ms.' },
      { id: 'db', kind: 'db', x: 580, y: 260, label: 'URL store', sub: 'code → long URL', info: 'A key-value or sharded SQL database holding every mapping.' },
      { id: 'q', kind: 'queue', x: 400, y: 360, label: 'Click queue', sub: 'Kafka', info: 'Click events are dropped here so the redirect never waits.' },
      { id: 'an', kind: 'table', x: 580, y: 380, label: 'Analytics store', sub: 'ClickHouse / OLAP', info: 'Aggregates clicks by link, country and day.' },
    ],
    links: [
      { from: 'user', to: 'gw' },
      { from: 'gw', to: 'app' },
      { from: 'app', to: 'idg' },
      { from: 'app', to: 'cache' },
      { from: 'cache', to: 'db', dashed: true },
      { from: 'app', to: 'db' },
      { from: 'app', to: 'q' },
      { from: 'q', to: 'an' },
    ],
  },
  steps: [
    {
      label: 'Requirements',
      tag: 'problem',
      title: 'Step 1: pin down the requirements',
      body:
        'Never start drawing boxes. Ask first. **Functional:** make a short link from a long one, redirect when clicked, optional custom alias and expiry. **Non-functional:** redirects must be very fast (under 100 ms), links must never break, and the system should stay up even if parts fail. Reads far outnumber writes.',
      analogy: 'A builder asks “how many people will live here?” before drawing a house. The answers decide the whole design.',
      deeper:
        'Clarifying questions: Is the code length fixed (7 chars)? Can codes be guessed (security)? Do links expire? Is analytics required, and how real-time? Custom aliases? Abuse and spam handling?\n\n**Out of scope** is worth stating: user accounts, billing, link editing. Saying it out loud shows judgement.',
      scene: { active: ['user'], hide: hideU('user'), notes: [{ at: 'user', text: 'POST long URL → short\nGET short → redirect\nlow latency, high availability', tone: 'ctrl', pos: 'right' }] },
    },
    {
      label: 'Estimates',
      tag: 'concept',
      title: 'Step 2: back-of-the-envelope estimates',
      body:
        'Say **100 million** new links a month. That is about **40 new links per second**. If each link is clicked 100 times, reads are 100x writes: roughly **4,000 redirects per second**, and perhaps 10,000 at peak. Storage: 100M links x 500 bytes is **50 GB a month**, small enough to be manageable.',
      analogy: 'Counting how many guests, plates and chairs you need before planning a party.',
      deeper:
        'Writes: 100M / (30 x 86,400 s) is about 38 QPS. Reads at 100:1 is about 3,800 QPS, with 3x peak giving ~12k. Storage over 5 years: 100M x 12 x 5 = **6 billion** links x ~500 B = **3 TB**. Code space: base62 with 7 characters gives 62^7, about **3.5 trillion** codes, plenty.\n\nA 20% hot set cached: 20% of 50 GB per month is only gigabytes, so one Redis cluster holds it.',
      scene: { active: ['user'], hide: hideU('user'), tables: [{ title: 'Estimates', cols: ['What', 'Number'], rows: [['New links', '40 / s'], ['Redirects', '4k / s (peak 12k)'], ['Per link', '~500 B'], ['5-year data', '~3 TB'], ['Read : write', '100 : 1']], corner: 'tr' }] },
    },
    {
      label: 'API',
      tag: 'technique',
      title: 'Step 3: define the API',
      body:
        'Two main calls. `POST /api/v1/links` takes the long URL (and an optional alias or expiry) and returns the short URL. `GET /{code}` looks the code up and answers with a **redirect**. Keep the API small. Add an API key and rate limit so nobody floods you with spam links.',
      analogy: 'It is like a restaurant menu: a short list of clear things a customer can ask for.',
      deeper:
        '`POST /api/v1/links {"url": "https://example.com/very/long", "alias": "summer", "ttlDays": 30}` returns `201 {"short": "https://sho.rt/aB3xY9"}`.\n\n`GET /aB3xY9` returns `302 Location: https://example.com/very/long`.\n\n`DELETE /api/v1/links/{code}` for owners. Idempotency: the same long URL from the same user may return the same code. Validate URLs against a block-list (phishing, malware) with Google Safe Browsing before saving.',
      scene: { active: ['user', 'gw'], hide: hideU('user', 'gw'), hot: ['user-gw'], packets: [{ path: ['user', 'gw'], label: 'POST /links {url}', tone: 'req' }], notes: [{ at: 'gw', text: 'auth + 100 req/min limit', tone: 'ctrl', pos: 'bottom' }] },
    },
    {
      label: 'High-level',
      tag: 'concept',
      title: 'Step 4: high-level design, the core',
      body:
        'Start with the smallest thing that works. A **stateless service** behind a gateway stores each mapping in a **database**: key is the short code, value is the long URL. Creating a link writes a row. Clicking reads that row and redirects. Because the service is stateless, we can run many copies.',
      analogy: 'The coat-check desk: a front counter (service) and a back room with numbered hooks (database).',
      deeper:
        'Schema (key-value or one SQL table):\n\n`links(code PK, long_url, user_id, created_at, expires_at)`\n\nLookup is always by primary key, so a key-value store (DynamoDB, Cassandra) or a sharded MySQL/Postgres works well. No joins are needed. Shard by `hash(code)` so each shard gets an even share.',
      callout: { kind: 'key', text: 'Look-up by key only: perfect for a sharded key-value store.' },
      scene: { active: ['gw', 'app', 'db'], hide: hideU('user', 'gw', 'app', 'db'), hot: ['user-gw', 'gw-app', 'app-db'], packets: [{ path: ['user', 'gw', 'app', 'db'], label: 'GET /aB3xY9', tone: 'req' }, { path: ['db', 'app', 'gw', 'user'], label: '302 → long URL', tone: 'res', delay: 3.4 }], tables: [{ title: 'links', cols: ['code', 'long_url'], rows: [['aB3xY9', 'https://example.com/…'], ['k29Zq1', 'https://news.site/…']], corner: 'tr' }] },
    },
    {
      label: 'IDs + cache',
      tag: 'technique',
      title: 'Step 5: deep dive, making codes and going fast',
      body:
        'How do we make unique 7-letter codes? Option 1: **hash** the URL (MD5) and keep 7 characters, but collisions need retries. Option 2: a **counter** turned into **base62** (a-z, A-Z, 0-9), so 125 becomes `21`. No collisions at all. Then add a **cache** so popular links come from memory.',
      analogy: 'Counter plus base62 is like numbering raffle tickets 1, 2, 3 and writing the numbers in a shorter alphabet.',
      deeper:
        '- **Hash + truncate**: simple and stateless, but collisions (birthday problem) need a check-and-retry; identical URLs map to the same code.\n- **Counter + base62**: no collisions; needs a global counter. Give each app server a **range** (say 1M numbers) from ZooKeeper or a DB row, so no per-request coordination. Codes look sequential, so XOR/shuffle the number if guessing must be prevented.\n- **Key generation service**: pre-generate random keys into a pool and hand them out.\n\nCache: Redis with LRU, cache-aside, TTL 24 h. About 20% of links produce 80% of clicks, so a 99% hit rate is realistic.',
      scene: { active: ['app', 'idg', 'cache'], hide: hideU('user', 'gw', 'app', 'db', 'idg', 'cache'), hot: ['app-idg', 'app-cache'], packets: [{ path: ['app', 'idg'], label: 'give me range', tone: 'ctrl' }, { path: ['app', 'cache', 'db'], label: 'miss → read DB', tone: 'data', delay: 1.2 }], notes: [{ at: 'idg', text: 'n = 125 → base62 → "21"', tone: 'data', pos: 'right' }, { at: 'cache', text: 'hit rate ~99%', tone: 'ok', pos: 'right' }] },
    },
    {
      label: 'Redirect + stats',
      tag: 'tradeoff',
      title: 'Step 6: 301 versus 302, and analytics',
      body:
        'A **301** redirect says “moved forever”, so browsers remember it and later clicks skip your servers. That saves load but hides clicks from your analytics. A **302** says “temporary”, so every click hits you and can be counted. Send click events to a **queue** so the redirect never waits for logging.',
      analogy: '301 is a sign saying “shop moved, remember the new address”. 302 is a receptionist who points you every single time and counts the visitors.',
      deeper:
        'bit.ly uses 301-style caching for speed in some cases, but anything that sells analytics needs 302 (or 301 with `Cache-Control: max-age=...` short). Emit `{code, ts, ip, ua, referrer}` to Kafka asynchronously; a consumer enriches (geo-IP, device) and writes to an OLAP store such as ClickHouse, BigQuery or Druid. If Kafka is down, the redirect still succeeds: analytics is best effort.',
      callout: { kind: 'tip', text: 'Never put analytics on the critical path of a redirect.' },
      scene: { active: ['app', 'q', 'an'], hide: hideU('user', 'gw', 'app', 'db', 'idg', 'cache', 'q', 'an'), hot: ['app-q', 'q-an'], packets: [{ path: ['app', 'q', 'an'], label: 'click {code, geo, ua}', tone: 'data' }], tables: [{ title: '301 vs 302', cols: ['', 'Load', 'Stats'], rows: [['301', 'low', 'lost'], ['302', 'higher', 'exact']], corner: 'tr' }] },
    },
    {
      label: 'Bottlenecks',
      tag: 'recap',
      title: 'Step 7: bottlenecks, trade-offs and recap',
      body:
        'Walk through failure. A **hot link** that goes viral? Cache it and replicate. A **cache outage**? The DB must survive the surge, so keep replicas ready. **Expiry**? A background job deletes old rows. **Abuse**? Rate limit and scan URLs. Finally, summarise: stateless app, key-value store, cache, ID ranges, async analytics.',
      analogy: 'After building the model house, you ask “what if it rains?” and add a roof.',
      deeper:
        'Single points of failure: the counter service (use ranges and a standby), the DB (replicas, multi-AZ), the cache (Redis cluster with replicas; cold start protection with request coalescing). Scaling: the app is stateless, the DB is sharded by code hash, reads come from replicas and cache.\n\nTrade-offs to name: **hash vs counter** (stateless vs collision-free), **301 vs 302** (speed vs analytics), **SQL vs NoSQL** (flexibility vs scale), and **eventual consistency** for analytics counts.',
      callout: { kind: 'key', text: 'End every design with the bottlenecks you would watch and the trade-offs you chose.' },
      scene: { active: ['gw', 'app', 'idg', 'cache', 'db', 'q', 'an'], hot: ['user-gw', 'gw-app', 'app-cache', 'cache-db', 'app-q'], packets: [{ path: ['user', 'gw', 'app', 'cache'], label: 'hot link → cache', tone: 'ok' }], notes: [{ at: 'db', text: 'sharded by hash(code)\n+ replicas', tone: 'ctrl', pos: 'right' }, { at: 'cache', text: 'cache down? DB must cope', tone: 'bad', pos: 'top' }] },
    },
  ],
  devNotes: [
    'Do the numbers first: 40 writes/s and 4,000 reads/s tell you a cache matters and sharding barely does at the start.',
    'Use base62 over a counter range (or a key-generation service) to avoid collisions without per-request coordination.',
    'Cache-aside with Redis and LRU; the hot 20% of links gets most clicks.',
    'Use 302 if you need accurate click counts, 301 if load matters more than analytics.',
    'Send analytics through a queue so redirect latency stays low even when analytics is down.',
  ],
  interview: [
    {
      q: 'How do you generate short, unique codes? Compare the options.',
      a: 'Three common approaches. (1) Hash the long URL (MD5 or SHA-256) and take the first 7 base62 characters: stateless and the same URL gives the same code, but collisions occur, so you must check the database and retry with a salt, which costs a read per write. (2) A global counter encoded in base62: collision-free and short, but the counter is a coordination point; solve it by leasing ranges (say 1 million IDs) to each app server from ZooKeeper or a database row, and obfuscate the sequence if codes must not be guessable. (3) A key generation service that pre-creates random unused keys and hands them out, which also hides ordering. With 7 base62 characters we have 62^7, about 3.5 trillion codes, enough for decades at 100M links a month.',
    },
    {
      q: 'How would you scale reads for 10,000 redirects per second?',
      a: 'Redirects are read-heavy and keyed by code, so I would use a cache-aside Redis layer with LRU and a 24-hour TTL; since a small fraction of links gets most traffic, hit rate above 95% is realistic and the database sees only misses. The service is stateless so I scale it horizontally behind a load balancer. The database is a key-value store or sharded SQL partitioned by hash of the code, with read replicas. I would protect against cache stampedes with request coalescing, and for extremely viral links keep a tiny in-process cache. A CDN can also cache 301 responses at the edge if analytics allow.',
    },
    {
      q: '301 or 302 for the redirect, and why?',
      a: 'A 301 (permanent) can be cached by browsers and intermediaries, so repeat clicks never reach our servers, cutting load and latency; but it makes click analytics inaccurate and makes it hard to change or disable a link later. A 302 (temporary) is not cached, so every click reaches us, allowing precise counting, link expiry and takedown of abusive links, at the price of more traffic. Because analytics and abuse control are a core business feature of products like bit.ly, I would default to 302, or a 301 with a short max-age, and rely on the cache and CDN to absorb load.',
    },
  ],
  pitfalls: [
    'Jumping straight to the diagram without asking about scale, expiry, custom aliases or analytics.',
    'Using a plain auto-increment counter from a single database: sequential codes are guessable and the DB becomes a bottleneck.',
    'Doing analytics writes synchronously inside the redirect path.',
    'Forgetting abuse: phishing and malware links, and no rate limiting on link creation.',
  ],
};

/* ───────────────────────── Case 2: News feed ───────────────────────── */
const n1 = ['author', 'reader', 'gw', 'post', 'postdb', 'fan', 'tl', 'feed', 'rank', 'graph'];
const hideN = (...keep: string[]) => n1.filter((i) => !keep.includes(i));

const newsFeed: Lesson = {
  id: 'sd-cs-news-feed',
  title: 'Design a News Feed',
  minutes: 18,
  level: 'Advanced',
  summary: 'Show each user a fast, personalised timeline of posts from the people they follow, like Twitter/X, Instagram or Facebook.',
  bigIdea: 'A news feed is a newspaper printed for each reader: either you assemble it when they ask (slow, fresh) or pre-print it as posts arrive (fast, costly).',
  learn: [
    'Estimating a feed system: followers, fan-out and read-heavy traffic',
    'Fan-out on write versus fan-out on read, and why celebrities need a hybrid',
    'How timelines are stored and cached in memory',
    'Ranking, pagination and the trade-offs behind each choice',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'author', kind: 'phone', x: 80, y: 90, label: 'Author', sub: 'posts a photo', info: 'A user who writes a new post.' },
      { id: 'reader', kind: 'laptop', x: 80, y: 350, label: 'Reader', sub: 'opens the app', info: 'A user who opens their home timeline.' },
      { id: 'gw', kind: 'gateway', x: 250, y: 220, label: 'API gateway', sub: 'auth + routing', info: 'Routes post and feed requests.' },
      { id: 'post', kind: 'server', x: 410, y: 90, label: 'Post service', sub: 'write path', info: 'Validates and saves a post, then announces it.' },
      { id: 'postdb', kind: 'db', x: 410, y: 210, label: 'Post store', sub: 'Cassandra / MySQL', info: 'The permanent home of every post, keyed by post ID.' },
      { id: 'fan', kind: 'queue', x: 580, y: 90, label: 'Fan-out workers', sub: 'Kafka + workers', info: 'Copy a new post ID into every follower’s timeline, in the background.' },
      { id: 'tl', kind: 'cache', x: 580, y: 220, label: 'Timeline cache', sub: 'Redis list per user', info: 'Holds the latest ~800 post IDs for each active user, ready to read.' },
      { id: 'feed', kind: 'server', x: 410, y: 350, label: 'Feed service', sub: 'read path', info: 'Builds the page: reads IDs, fetches posts, merges celebrity posts, ranks.' },
      { id: 'rank', kind: 'cpu', x: 580, y: 350, label: 'Ranker', sub: 'ML scoring', info: 'Scores candidate posts by predicted interest, not just time.' },
      { id: 'graph', kind: 'db', x: 730, y: 90, label: 'Follower graph', sub: 'who follows whom', info: 'Stores the follow relationships, queried to find a post’s followers.' },
    ],
    links: [
      { from: 'author', to: 'gw' },
      { from: 'reader', to: 'gw' },
      { from: 'gw', to: 'post' },
      { from: 'post', to: 'postdb' },
      { from: 'post', to: 'fan' },
      { from: 'fan', to: 'graph', dashed: true },
      { from: 'fan', to: 'tl' },
      { from: 'gw', to: 'feed' },
      { from: 'feed', to: 'tl' },
      { from: 'feed', to: 'postdb', dashed: true },
      { from: 'feed', to: 'rank' },
    ],
  },
  steps: [
    {
      label: 'Requirements',
      tag: 'problem',
      title: 'Step 1: requirements',
      body:
        'Users **publish posts** and **see a timeline** of posts from people they follow. Posts may have text, images and video. The feed must load in a few hundred milliseconds and feel fresh: a friend’s post should show up within seconds. It must stay up even if some servers fail. Ranking can be simple at first: newest first.',
      analogy: 'Like a noticeboard in school: people pin notes, and each student wants to see the notes from their friends, quickly.',
      deeper:
        'Clarify: chronological or ranked? How many friends can one user follow (Twitter has no hard cap; Facebook has 5,000 friends)? Is there a max for followers (celebrities have 100M+)? Media handled by a separate pipeline (CDN + object store). Consistency: **eventual** is fine (a post appearing 5 seconds late is harmless). Availability beats consistency here.',
      scene: { active: ['author', 'reader'], hide: hideN('author', 'reader'), notes: [{ at: 'author', text: 'publish post', tone: 'req', pos: 'right' }, { at: 'reader', text: 'read feed < 300 ms', tone: 'res', pos: 'right' }] },
    },
    {
      label: 'Estimates',
      tag: 'concept',
      title: 'Step 2: estimates',
      body:
        'Imagine **300 million daily users**, each opening the feed 10 times a day: **3 billion feed reads**, about **35,000 per second**. If each user posts once a day, that is only **3,500 writes per second**. Reads dominate 10 to 1. But one post is delivered to every follower, which makes writes multiply.',
      analogy: 'One teacher announcement is read by the whole class. The cost is not writing it once, it is delivering it to 30 desks.',
      deeper:
        'Average followers ~200 means 3,500 posts/s x 200 = **700,000 timeline inserts/s** with fan-out on write. A celebrity with 50M followers would need 50M inserts for one tweet: that is the **celebrity problem**.\n\nStorage: 800 post IDs x 8 B per active user x 300M = about **2 TB** of timelines, which fits in a Redis cluster. Posts themselves: 3,500/s x 1 KB = 300 GB/day of text metadata.',
      scene: { active: ['reader'], hide: hideN('author', 'reader'), tables: [{ title: 'Estimates', cols: ['What', 'Number'], rows: [['DAU', '300 M'], ['Feed reads', '35 k / s'], ['Posts', '3.5 k / s'], ['Followers avg', '200'], ['Timeline inserts', '700 k / s']], corner: 'tr' }] },
    },
    {
      label: 'API',
      tag: 'technique',
      title: 'Step 3: the API',
      body:
        'Two core calls. `POST /posts` publishes a post. `GET /feed?cursor=...&limit=20` returns the next 20 items. Use a **cursor** (like “after post 9137”), not page numbers, because new posts keep arriving and page numbers would show duplicates. Follow and unfollow are small extra calls.',
      analogy: 'A bookmark works better than “page 4” when someone keeps adding pages at the front of the book.',
      deeper:
        '`POST /v1/posts {text, mediaIds[]}` returns `201 {postId}`. Media is uploaded separately by a pre-signed URL to object storage.\n\n`GET /v1/feed?limit=20&cursor=<opaque>` returns `{items:[...], nextCursor}`. The cursor encodes a post ID or timestamp (Snowflake IDs are time-ordered, so sorting by ID sorts by time).\n\n`POST /v1/users/{id}/follow`. All calls are authenticated and rate limited.',
      scene: { active: ['author', 'reader', 'gw'], hide: hideN('author', 'reader', 'gw'), hot: ['author-gw', 'reader-gw'], packets: [{ path: ['author', 'gw'], label: 'POST /posts', tone: 'req' }, { path: ['reader', 'gw'], label: 'GET /feed?cursor', tone: 'req', delay: 0.4 }] },
    },
    {
      label: 'High-level',
      tag: 'concept',
      title: 'Step 4: high-level design, write path first',
      body:
        'When a post is published, the **Post service** saves it, then drops a message on a queue. **Fan-out workers** look up the author’s followers and push the new post ID into each follower’s **timeline cache**. Later, when a follower opens the app, the **Feed service** just reads that ready-made list. Reading becomes very fast.',
      analogy: 'The newspaper is pre-printed: delivery boys drop a copy in every mailbox as soon as it is published.',
      deeper:
        'This is **fan-out on write** (push model). Write path: `Post svc → postdb`, `→ Kafka → workers → graph lookup → LPUSH timeline:{followerId} postId`, then `LTRIM` to the latest 800. Read path: `LRANGE timeline:{me}`, then batch-get the posts by ID (`MGET` from a post cache), then hydrate with author info.\n\nTimelines hold IDs only (8 bytes), not whole posts, which keeps memory small.',
      scene: { active: ['post', 'postdb', 'fan', 'tl', 'graph'], hide: hideN('author', 'gw', 'post', 'postdb', 'fan', 'tl', 'graph'), hot: ['author-gw', 'gw-post', 'post-postdb', 'post-fan', 'fan-graph', 'fan-tl'], packets: [{ path: ['author', 'gw', 'post', 'fan', 'tl'], label: 'post#9137', tone: 'data' }] },
    },
    {
      label: 'Read path',
      tag: 'technique',
      title: 'Step 5: deep dive, reading and the celebrity problem',
      body:
        'Reading is easy: the **Feed service** fetches your timeline IDs, loads the posts and returns them. But a celebrity with 50 million followers would cause 50 million writes per post. So use a **hybrid**: normal people are **pushed** to followers, but celebrity posts are **pulled** and merged in when you open your feed.',
      analogy: 'Mailmen deliver the weekly letter to every house. But a famous magazine is too big, so you collect it from the shop when you want it.',
      deeper:
        '**Fan-out on read** (pull): at read time fetch recent posts of everyone you follow and merge: no write cost, but slow reads (200 queries). **Fan-out on write** (push): fast reads, heavy writes, wasted work for inactive users.\n\n**Hybrid** (Twitter’s actual approach): push for users below a follower threshold (e.g. 100k), pull for celebrities, and only push into timelines of **active** users (seen in last 30 days). At read time: `timeline IDs ∪ recent posts of followed celebrities`.',
      callout: { kind: 'key', text: 'Push for the many, pull for the few: choose by follower count.' },
      scene: { active: ['reader', 'gw', 'feed', 'tl', 'postdb'], hide: hideN('reader', 'gw', 'feed', 'tl', 'postdb', 'post', 'fan', 'graph', 'author'), hot: ['reader-gw', 'gw-feed', 'feed-tl', 'feed-postdb'], packets: [{ path: ['reader', 'gw', 'feed', 'tl'], label: 'my 20 IDs', tone: 'req' }, { path: ['feed', 'postdb'], label: '+ celeb posts', tone: 'ctrl', delay: 1.6 }] },
    },
    {
      label: 'Ranking',
      tag: 'technique',
      title: 'Step 6: ranking and caching',
      body:
        'Newest-first is simple, but busy users miss the best posts. A **ranker** scores each candidate (about 500 recent posts) by how likely you are to care: closeness to the author, likes, post age, media type. The top 20 are returned. Cache each user’s hot results for a few seconds.',
      analogy: 'A good editor puts the most interesting stories on the front page, instead of just the ones printed last.',
      deeper:
        'Pipeline: candidate generation (timeline + celebrities + recommendations), light ranker (cheap model, 500 to 100), heavy ranker (neural net, 100 to 20), then diversity rules and filters (blocked users, already seen). Facebook, Instagram and Twitter all work this way. Features come from a feature store; scoring must stay under about 100 ms.\n\nCaching layers: timeline cache (IDs), post cache (post bodies, ~95% hit), CDN for images.',
      scene: { active: ['feed', 'rank'], hide: hideN('feed', 'rank', 'tl', 'gw', 'reader'), hot: ['feed-rank'], packets: [{ path: ['feed', 'rank'], label: '500 candidates', tone: 'data' }, { path: ['rank', 'feed'], label: 'top 20', tone: 'ok', delay: 1.3 }], notes: [{ at: 'rank', text: 'score = f(affinity,\nengagement, age)', tone: 'ctrl', pos: 'right' }] },
    },
    {
      label: 'Trade-offs',
      tag: 'recap',
      title: 'Step 7: bottlenecks, trade-offs and recap',
      body:
        '**Hot spots:** celebrity posts (solved with pull), huge follower lists (shard the graph). **Failures:** if the timeline cache is lost, rebuild it from the post store on demand (a slower read, not an outage). **Staleness:** a few seconds’ delay is acceptable. Recap: queue-based fan-out, hybrid push/pull, ID-only timelines, a ranker.',
      analogy: 'A good restaurant has a plan for the rush hour, a plan when the oven breaks, and a plan for the VIP table.',
      deeper:
        'Trade-offs to name: **push vs pull** (read speed vs write cost), **consistency vs availability** (eventual wins), **chronological vs ranked** (simplicity vs engagement), **storage of IDs vs full posts** (memory vs extra lookups). Operational: backpressure on the fan-out queue, per-user rate limits, and graceful degradation: if ranking is down, fall back to chronological.\n\nTwitter reports timelines being served in under about 5 ms from Redis for most reads.',
      callout: { kind: 'tip', text: 'Say “if X is down, here is the degraded behaviour” for each component.' },
      scene: { active: ['fan', 'tl', 'feed', 'rank'], hot: ['post-fan', 'fan-tl', 'feed-tl', 'feed-rank'], packets: [{ path: ['fan', 'tl', 'feed'], label: 'push + pull merge', tone: 'ok' }], notes: [{ at: 'fan', text: 'queue lag = key metric', tone: 'bad', pos: 'top' }, { at: 'tl', text: 'lost? rebuild from posts', tone: 'ctrl', pos: 'bottom' }] },
    },
  ],
  devNotes: [
    'Estimate fan-out: posts per second times average followers gives timeline writes per second. That number drives the design.',
    'Store only post IDs in timelines (8 bytes each), then hydrate through a post cache to save memory.',
    'Use cursor-based pagination with time-ordered IDs (Snowflake) so scrolling stays stable while new posts arrive.',
    'Do fan-out asynchronously through a queue, and monitor queue lag as a key health metric.',
    'Always have a fallback: if ranking or the timeline cache fails, serve a chronological feed from the database.',
  ],
  interview: [
    {
      q: 'Explain fan-out on write versus fan-out on read, and when you would use each.',
      a: 'Fan-out on write (push) precomputes timelines: when someone posts, workers insert the post ID into every follower’s timeline list in Redis. Reads are a single cheap lookup, so latency is excellent, but writes are amplified by the follower count and work is wasted on inactive users. Fan-out on read (pull) computes the timeline at request time by fetching recent posts of every followee and merging them: writes are trivial and storage small, but reads are slow and expensive because they touch many shards. Since most feeds are read far more than written, push wins for ordinary users. For celebrities, push is too costly, so a hybrid is used: push for accounts below a follower threshold and for active users only, pull celebrity posts at read time and merge them.',
    },
    {
      q: 'How would you deal with a celebrity who has 50 million followers posting?',
      a: 'A pure push model would create 50 million timeline writes for one post, creating a huge spike and delaying other users’ posts. I would mark accounts above a threshold (for example 100k followers) as celebrities and skip fan-out for them. Their posts are stored once, in a hot cache keyed by author. When a follower reads their feed, the feed service fetches the follower’s precomputed timeline, then fetches the latest posts of the few celebrities they follow and merges them by time or rank score. This bounds write amplification, keeps reads fast because the number of celebrities followed per user is small, and means a celebrity post becomes visible almost instantly without queue backlog.',
    },
    {
      q: 'How do you paginate the feed and keep it consistent as new posts arrive?',
      a: 'Use cursor-based pagination rather than offsets. The cursor is an opaque token containing the ID or timestamp of the last item seen; the next request asks for items older than it. Because post IDs are time-ordered (Snowflake-style 64-bit IDs), the timeline list can be sorted and sliced by ID without duplicates or gaps even when new posts are inserted at the head. For ranked feeds, the ranking result for a session is cached for a short time under a session token so that the second page continues the same ordering instead of being re-ranked, which would reshuffle items. Clients also pull new items to the top with a separate poll or push notification.',
    },
  ],
  pitfalls: [
    'Choosing pure push and ignoring celebrities, which creates huge write spikes and long queue lag.',
    'Storing full post bodies in every follower’s timeline instead of IDs, which multiplies memory by the follower count.',
    'Using offset pagination on a list that changes constantly, which causes duplicate or missing posts.',
    'Treating ranking as mandatory with no fallback: when the ranker is down the feed should still load.',
  ],
};

/* ───────────────────────── Case 3: Chat system ───────────────────────── */
const c1 = ['alice', 'bob', 'lb', 'ws1', 'ws2', 'pres', 'mq', 'store', 'push'];
const hideC = (...keep: string[]) => c1.filter((i) => !keep.includes(i));

const chatSystem: Lesson = {
  id: 'sd-cs-chat-system',
  title: 'Design a Chat System',
  minutes: 19,
  level: 'Advanced',
  summary: 'Deliver messages between people instantly, in order and reliably, one to one and in groups, like WhatsApp or Slack.',
  bigIdea: 'A chat system is a post office with an open phone line to every customer: the line pushes mail instantly, and a mailbox keeps it safe when they are away.',
  learn: [
    'Why chat needs WebSockets (a persistent two-way connection) instead of plain HTTP',
    'How messages stay ordered and how sent, delivered and read receipts work',
    'Presence, storage choices and group chat fan-out',
    'Offline users: push notifications and message sync',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'alice', kind: 'phone', x: 80, y: 100, label: 'Alice', sub: 'sender', info: 'Holds an open WebSocket connection to a chat server.' },
      { id: 'bob', kind: 'phone', x: 80, y: 340, label: 'Bob', sub: 'recipient', info: 'Also connected, possibly to a different server.' },
      { id: 'lb', kind: 'lb', x: 240, y: 220, label: 'WS gateway / LB', sub: 'sticky per connection', info: 'Accepts WebSocket upgrades and spreads connections over chat servers.' },
      { id: 'ws1', kind: 'server', x: 400, y: 110, label: 'Chat server 1', sub: '~500k connections', info: 'Keeps connections open. One tuned server can hold hundreds of thousands (WhatsApp famously did about 2 million).' },
      { id: 'ws2', kind: 'server', x: 400, y: 330, label: 'Chat server 2', sub: 'Bob lives here', info: 'The server that holds Bob’s connection.' },
      { id: 'pres', kind: 'cache', x: 570, y: 110, label: 'Presence + routing', sub: 'Redis', info: 'Maps user → chat server, and stores online/last-seen status with a TTL.' },
      { id: 'mq', kind: 'queue', x: 570, y: 230, label: 'Message queue', sub: 'Kafka', info: 'Passes messages between servers and fans out to groups.' },
      { id: 'store', kind: 'db', x: 570, y: 350, label: 'Message store', sub: 'Cassandra / HBase', info: 'Stores every message, partitioned by conversation, ordered by ID.' },
      { id: 'push', kind: 'cloud', x: 730, y: 230, label: 'Push (APNs / FCM)', sub: 'offline users', info: 'Wakes the phone of an offline user with a notification.' },
    ],
    links: [
      { from: 'alice', to: 'lb' },
      { from: 'bob', to: 'lb' },
      { from: 'lb', to: 'ws1' },
      { from: 'lb', to: 'ws2' },
      { from: 'ws1', to: 'pres', dashed: true },
      { from: 'ws1', to: 'mq' },
      { from: 'mq', to: 'ws2' },
      { from: 'mq', to: 'store' },
      { from: 'mq', to: 'push' },
    ],
  },
  steps: [
    {
      label: 'Requirements',
      tag: 'problem',
      title: 'Step 1: requirements',
      body:
        '**Must have:** one-to-one chat, group chat (up to ~500 people), sent/delivered/read ticks, online status, history on many devices, and push notifications for offline users. **Non-functional:** delivery within about 100 ms when both are online, **no lost messages**, messages in the right order, and very high availability.',
      analogy: 'A good messenger is like a trusted courier: fast, never loses a letter, and keeps them in the right order.',
      deeper:
        'Clarify scope: text only, or media (store in object storage and send a link)? End-to-end encryption (WhatsApp uses the Signal protocol, which complicates server-side search)? Message size limit (say 64 KB)? Retention (forever vs 30 days)? Multi-device sync? Typing indicators are ephemeral and never stored.',
      scene: { active: ['alice', 'bob'], hide: hideC('alice', 'bob'), notes: [{ at: 'alice', text: '1:1 + groups\nordered, never lost', tone: 'ctrl', pos: 'right' }, { at: 'bob', text: 'online or offline', tone: 'ctrl', pos: 'right' }] },
    },
    {
      label: 'Estimates',
      tag: 'concept',
      title: 'Step 2: estimates',
      body:
        'Say **500 million daily users** each send **40 messages a day**: that is **20 billion messages**, or about **230,000 per second**. At 100 bytes each that is **2 TB per day**. Every active user also keeps an **open connection**, so we need to hold hundreds of millions of connections.',
      analogy: 'Counting not only the letters, but also the phone lines that must stay open all day.',
      deeper:
        '20 B / 86,400 s = ~230k msg/s average, ~700k at peak. Storage: 2 TB/day x 365 = **730 TB/year**, so partition and use cheap wide-column storage. Connections: 500M at, say, 500k per server needs about **1,000 chat servers** (more with headroom). A WebSocket server is limited by memory and file descriptors, not CPU; tune the kernel (`ulimit`, epoll) accordingly.',
      scene: { active: ['alice'], hide: hideC('alice', 'bob'), tables: [{ title: 'Estimates', cols: ['What', 'Number'], rows: [['DAU', '500 M'], ['Messages', '230 k / s'], ['Data', '2 TB / day'], ['Open sockets', '~500 M'], ['Chat servers', '~1,000']], corner: 'tr' }] },
    },
    {
      label: 'API',
      tag: 'technique',
      title: 'Step 3: the API and WebSockets',
      body:
        'Plain HTTP asks, then waits for an answer. A chat server must also **talk first**, when a message arrives. So the app opens a **WebSocket**: a long-lived, two-way connection over one TCP socket. Sending, receipts and typing travel over it. Old history and login use ordinary HTTP calls.',
      analogy: 'HTTP is knocking on a door every time you want to speak. A WebSocket is a phone call that stays open, so either side can talk at any time.',
      deeper:
        'Connect: `GET /ws` with `Upgrade: websocket` (an HTTP 101 switch). Frames are JSON or protobuf:\n\n`{"type":"msg","convId":"c42","clientMsgId":"u1-881","text":"hi"}`\n\n`{"type":"ack","msgId":"9f3a","status":"delivered"}`\n\nFallbacks: long polling or SSE where WebSockets are blocked. Send heartbeats every ~30 s so dead connections are detected. HTTP: `GET /v1/conversations/{id}/messages?before=<id>` for history sync.',
      scene: { active: ['alice', 'lb'], hide: hideC('alice', 'bob', 'lb'), hot: ['alice-lb'], packets: [{ path: ['alice', 'lb'], label: 'Upgrade: websocket', tone: 'ctrl' }, { path: ['lb', 'alice'], label: '101 Switching', tone: 'ok', delay: 1.2 }] },
    },
    {
      label: 'High-level',
      tag: 'concept',
      title: 'Step 4: high-level design, 1:1 chat',
      body:
        'Alice and Bob connect to **chat servers** through a gateway. When Alice sends a message, her server needs to find **Bob’s server**. A fast lookup table (Redis) says “Bob is on server 2”. The message is saved, then forwarded to server 2, which pushes it down Bob’s open connection.',
      analogy: 'The operator knows which phone line each person is on, so she can connect your call to the right place.',
      deeper:
        'Flow: Alice → ws1 → assigns a **message ID** → append to the store → look up `route:bob` in Redis → forward to ws2 (via gRPC or a pub/sub topic) → ws2 pushes to Bob → Bob’s client sends `ack` → status `delivered` goes back to Alice. If Bob has no route entry, he is offline and we go to push notification.\n\nSaving **before** acknowledging is what gives “no lost messages”.',
      scene: { active: ['alice', 'lb', 'ws1', 'ws2', 'bob', 'pres', 'mq'], hide: hideC('alice', 'bob', 'lb', 'ws1', 'ws2', 'pres', 'mq'), hot: ['alice-lb', 'lb-ws1', 'ws1-mq', 'mq-ws2', 'lb-ws2', 'bob-lb'], packets: [{ path: ['alice', 'lb', 'ws1', 'mq', 'ws2', 'lb', 'bob'], label: '“hi Bob”', tone: 'req' }], notes: [{ at: 'pres', text: 'bob → ws2', tone: 'data', pos: 'top' }] },
    },
    {
      label: 'Order + receipts',
      tag: 'technique',
      title: 'Step 5: deep dive, ordering, receipts and storage',
      body:
        'Messages must appear in order. Give every message in a conversation an **increasing ID** and sort by it. Receipts work with acknowledgements: ✓ **sent** (server stored it), ✓✓ **delivered** (Bob’s phone got it), blue ✓✓ **read**. Store messages in a **wide-column database**, partitioned by conversation.',
      analogy: 'Like numbering the pages of a letter so the reader can put them in order, and asking the courier to sign at every stop.',
      deeper:
        'IDs: per-conversation sequence, or time-ordered Snowflake / ULID IDs; clients dedupe using `clientMsgId` so retries are idempotent. Cassandra/HBase schema: `PRIMARY KEY ((conv_id), msg_id)` gives a sorted log per conversation, perfect for “last 50 messages”. Slack stores messages in sharded MySQL (Vitess); WhatsApp used Erlang with Mnesia/ejabberd and removes messages once delivered.\n\nPresence: a heartbeat sets `online:{user}` with a 60 s TTL in Redis; a missing key means offline, with `last_seen` stored on disconnect.',
      callout: { kind: 'key', text: 'At-least-once delivery plus client-side dedupe by message ID = effectively exactly once.' },
      scene: { active: ['ws1', 'store', 'pres'], hide: hideC('alice', 'bob', 'lb', 'ws1', 'ws2', 'pres', 'mq', 'store'), hot: ['mq-store'], packets: [{ path: ['ws1', 'mq', 'store'], label: 'append msg#412', tone: 'data' }], tables: [{ title: 'messages', cols: ['conv', 'msg_id', 'text'], rows: [['c42', '410', 'hello'], ['c42', '411', 'you there?'], ['c42', '412', 'hi Bob']], hi: [2], corner: 'tr' }] },
    },
    {
      label: 'Groups + offline',
      tag: 'technique',
      title: 'Step 6: groups and offline users',
      body:
        'In a **group**, one message must reach everyone. The server stores it **once**, then fans it out: online members get it down their connection, offline members get a **push notification** through Apple (APNs) or Google (FCM). When they open the app, it **syncs** all messages they missed.',
      analogy: 'The class teacher announces to everyone present, and sends a text to the kids who are away.',
      deeper:
        'Small groups (under ~500): fan-out on write via the queue, one message per member inbox; large channels (Slack, Telegram): store once and fan-out on read with per-user `last_read` pointers. Offline: enqueue a push (`APNs`/`FCM` payloads should carry no secrets), and on reconnect the client sends its last seen message ID and the server returns everything after it.\n\nMulti-device: each device keeps its own cursor; keys differ per device if end-to-end encrypted.',
      scene: { active: ['mq', 'ws2', 'push', 'bob'], hide: hideC('alice', 'bob', 'lb', 'ws2', 'mq', 'push', 'pres', 'store'), hot: ['mq-ws2', 'mq-push'], packets: [{ path: ['mq', 'ws2'], label: 'online member', tone: 'res' }, { path: ['mq', 'push'], label: 'offline member: push', tone: 'ctrl', delay: 0.5 }], notes: [{ at: 'push', text: 'APNs / FCM wake-up', tone: 'ctrl', pos: 'bottom' }] },
    },
    {
      label: 'Trade-offs',
      tag: 'recap',
      title: 'Step 7: bottlenecks, trade-offs and recap',
      body:
        '**Server crash:** clients reconnect (with backoff and jitter) and sync from their last message ID, so nothing is lost. **Hot group:** store once, fan-out on read. **Connection storms** after an outage: rate limit reconnects. Recap: WebSockets, routing table, queue, ordered per-conversation storage, push for offline.',
      analogy: 'If the phone line drops, you call back and say “where were we?” and the operator tells you what you missed.',
      deeper:
        'Trade-offs: **WebSocket vs long polling** (efficiency vs firewall friendliness), **store-and-forward vs delete after delivery** (history vs privacy and cost), **per-user inbox vs per-conversation log** (fast reads vs storage), **strict ordering vs availability** (order per conversation only, not globally). Operational: shard chat servers by `hash(userId)`, drain connections gracefully on deploy, monitor connection count, message latency p99 and push failure rate.',
      callout: { kind: 'tip', text: 'You only need order within one conversation, never across the whole system.' },
      scene: { active: ['ws1', 'ws2', 'mq', 'store', 'push'], hot: ['ws1-mq', 'mq-ws2', 'mq-store', 'mq-push'], packets: [{ path: ['alice', 'lb', 'ws1', 'mq', 'store'], label: 'store first, then ack', tone: 'ok' }], notes: [{ at: 'ws1', text: 'crash → reconnect + sync', tone: 'bad', pos: 'top' }] },
    },
  ],
  devNotes: [
    'Use WebSockets for the live channel, with heartbeats, automatic reconnect with exponential backoff and jitter, and fallbacks for restrictive networks.',
    'Persist the message before sending the “sent” acknowledgement, and make delivery idempotent with a client-generated message ID.',
    'Order messages per conversation using time-ordered IDs, never rely on client clocks.',
    'Keep a routing table (user to chat server) and presence data in Redis with TTLs and heartbeats.',
    'Use APNs/FCM for offline users and let clients sync missed messages with a “since last ID” request.',
  ],
  interview: [
    {
      q: 'Why WebSockets for chat, and how do you scale them?',
      a: 'Chat needs the server to push messages to clients the moment they arrive. HTTP polling wastes requests and adds latency, while a WebSocket is a single persistent bidirectional TCP connection with tiny frame overhead. Scaling means holding very many idle connections: a tuned server can hold hundreds of thousands (WhatsApp reported about 2 million on one box), limited by memory and file descriptors. Connections are stateful, so the load balancer pins each socket to a chat server, and we need a routing table (user to server, in Redis) so servers can forward messages to each other through a queue or pub/sub. For deploys we drain connections gradually, and clients reconnect with jittered backoff to avoid a thundering herd.',
    },
    {
      q: 'How do you guarantee message ordering and no message loss?',
      a: 'Ordering is only required per conversation. The server assigns each message a monotonically increasing ID (a per-conversation sequence or a time-ordered Snowflake), and clients render by that ID. No loss: the server persists the message durably, with replication, before returning the sent acknowledgement; delivery is at least once with client acks and retries, and the client deduplicates by message ID, which gives effectively exactly-once behaviour. When a client reconnects it asks for everything after its last known ID, so gaps are healed. Wide-column stores like Cassandra with the key (conversation, message_id) make this append-only log pattern cheap.',
    },
    {
      q: 'How would you implement presence (online/last seen) efficiently?',
      a: 'Each client sends a heartbeat every ~30 seconds over its WebSocket. The chat server writes `online:{userId}` to Redis with a TTL of about 60 s, so if heartbeats stop, the key simply expires and the user appears offline without extra logic; on a clean disconnect we also write last_seen. Fan-out of presence to every friend is expensive, so we only subscribe to presence for the contacts currently visible on screen, or poll on conversation open, and for large groups we show nothing or an approximate count. We also debounce flapping connections (for example mobile network changes) by waiting a few seconds before announcing offline.',
    },
  ],
  pitfalls: [
    'Using HTTP polling for the live channel, which wastes bandwidth and adds seconds of latency.',
    'Acknowledging a message before it is stored durably, so a crash silently loses it.',
    'Trying to give messages a global total order instead of per-conversation order.',
    'Fan-out of presence updates to every contact, creating an enormous number of events.',
  ],
};

/* ───────────────────────── Case 4: Video streaming ───────────────────────── */
const v1 = ['creator', 'viewer', 'up', 'raw', 'jobs', 'xcode', 'out', 'cdn', 'meta'];
const hideV = (...keep: string[]) => v1.filter((i) => !keep.includes(i));

const videoStreaming: Lesson = {
  id: 'sd-cs-video-streaming',
  title: 'Design a Video Streaming Service',
  minutes: 19,
  level: 'Advanced',
  summary: 'Accept uploads, convert each video into many qualities, and stream smoothly to millions of viewers, like YouTube or Netflix.',
  bigIdea: 'A video service is a bakery that bakes each loaf in many sizes ahead of time, then delivers it to shops near every customer, so nobody waits for the oven.',
  learn: [
    'Sizing a video platform: upload volume, storage and bandwidth',
    'Resumable uploads and the transcoding pipeline',
    'Adaptive bitrate streaming with HLS and how the player picks a quality',
    'How a CDN serves most traffic from near the viewer, and the cost trade-offs',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'creator', kind: 'laptop', x: 80, y: 110, label: 'Creator', sub: 'uploads a video', info: 'Uploads a large file, often in chunks, from a browser or app.' },
      { id: 'viewer', kind: 'phone', x: 80, y: 340, label: 'Viewer', sub: 'plays a video', info: 'A phone or TV player that picks a quality based on its connection.' },
      { id: 'up', kind: 'gateway', x: 250, y: 110, label: 'Upload API', sub: 'resumable', info: 'Creates an upload, hands out pre-signed URLs so bytes go straight to storage.' },
      { id: 'raw', kind: 'disk', x: 410, y: 110, label: 'Raw storage', sub: 'S3 / blob', info: 'Holds the original upload, untouched.' },
      { id: 'jobs', kind: 'queue', x: 410, y: 240, label: 'Job queue', sub: 'transcode tasks', info: 'One job per video segment and quality, so work spreads over many machines.' },
      { id: 'xcode', kind: 'cpu', x: 570, y: 240, label: 'Transcoder workers', sub: 'FFmpeg fleet', info: 'Convert the video into many resolutions and bitrates, cut into 4–6 second segments.' },
      { id: 'out', kind: 'disk', x: 730, y: 240, label: 'Video store', sub: 'HLS segments', info: 'Holds playlists (.m3u8) and segments for every quality.' },
      { id: 'cdn', kind: 'cdn', x: 730, y: 380, label: 'CDN edge', sub: 'near viewers', info: 'Caches segments in hundreds of locations, so most traffic never reaches the origin.' },
      { id: 'meta', kind: 'db', x: 410, y: 370, label: 'Metadata DB', sub: 'title, status, URLs', info: 'Stores title, owner, processing status and the manifest URL.' },
    ],
    links: [
      { from: 'creator', to: 'up' },
      { from: 'up', to: 'raw' },
      { from: 'raw', to: 'jobs' },
      { from: 'jobs', to: 'xcode' },
      { from: 'xcode', to: 'out' },
      { from: 'out', to: 'cdn' },
      { from: 'up', to: 'meta', dashed: true },
      { from: 'viewer', to: 'meta' },
      { from: 'viewer', to: 'cdn' },
    ],
  },
  steps: [
    {
      label: 'Requirements',
      tag: 'problem',
      title: 'Step 1: requirements',
      body:
        'Creators **upload** videos. Viewers **watch** them with fast start, no stuttering and the right quality for their phone or TV. Videos may be hours long, uploads can fail halfway, and any device or speed must work. We care most about **smooth playback** and **availability**, and less about instant publishing.',
      analogy: 'Like a TV station: filmmakers hand in tapes, the station prepares them, and every home must be able to watch without the picture freezing.',
      deeper:
        'Clarify: live or on-demand only (we choose on-demand; live adds a low-latency ingest path)? Maximum video length and size? Which devices (resolutions up to 4K)? DRM and regions? Recommendations and comments are out of scope. Processing may take minutes: it is **asynchronous**, and the video shows “processing” first.',
      scene: { active: ['creator', 'viewer'], hide: hideV('creator', 'viewer'), notes: [{ at: 'creator', text: 'upload big files', tone: 'req', pos: 'right' }, { at: 'viewer', text: 'fast start, no buffering', tone: 'res', pos: 'right' }] },
    },
    {
      label: 'Estimates',
      tag: 'concept',
      title: 'Step 2: estimates',
      body:
        'Say **1 billion viewers a day** watch **30 minutes**, and creators upload **500 hours of video every minute** (YouTube’s real order of magnitude). Storing a copy at many qualities multiplies the size. Streaming needs enormous **bandwidth**, many terabits per second, which is why a **CDN** is not optional.',
      analogy: 'Mailing out every video by post from one warehouse is impossible. You need many local depots.',
      deeper:
        'Uploads: 500 h/min x 60 = 30,000 h/day. Raw ~1 GB/hour, so **30 TB/day raw**; with ~6 renditions about 2x total, **60 TB/day** and ~22 PB/year. Egress: 1B x 30 min at ~3 Mbps = 1B x 675 MB = **675 PB/day**, around **60 Tbps average**. Netflix reports around 15% of global downstream internet traffic at times. Read to write ratio is millions to 1.',
      scene: { active: ['creator'], hide: hideV('creator', 'viewer'), tables: [{ title: 'Estimates', cols: ['What', 'Number'], rows: [['Uploads', '500 h / min'], ['Stored / day', '~60 TB'], ['Viewers / day', '1 B'], ['Egress', '~60 Tbps'], ['Read:write', 'huge']], corner: 'tr' }] },
    },
    {
      label: 'API',
      tag: 'technique',
      title: 'Step 3: the API',
      body:
        'Big files break often, so uploads must be **resumable** and sent in chunks. The client calls `POST /videos` to start, then uploads straight to storage with a **pre-signed URL**, so video bytes never clog the app servers. Playback is `GET /videos/{id}`, which returns the address of a **manifest** file.',
      analogy: 'The reception desk gives you a ticket and points you to the loading dock. The boxes do not go through the front office.',
      deeper:
        '`POST /v1/videos {title, size}` returns `{videoId, uploadUrl, chunkSize}`. Client PUTs 5–10 MB chunks (S3 multipart or the tus protocol) and can resume from the last good chunk. `POST /v1/videos/{id}/complete` triggers processing. `GET /v1/videos/{id}` returns `{status, manifestUrl}` where `manifestUrl` is a CDN URL ending in `.m3u8`. Viewing never touches the app servers for the heavy bytes.',
      scene: { active: ['creator', 'up'], hide: hideV('creator', 'up', 'viewer'), hot: ['creator-up'], packets: [{ path: ['creator', 'up'], label: 'POST /videos', tone: 'req' }, { path: ['up', 'creator'], label: 'presigned URL', tone: 'res', delay: 1.2 }] },
    },
    {
      label: 'High-level',
      tag: 'concept',
      title: 'Step 4: high-level design, upload to storage',
      body:
        'The creator uploads chunks directly into **raw storage** (object storage like S3). Cheap and nearly unlimited. When the last chunk lands, the **Upload API** records the video in the **metadata database** with status “processing” and puts a **job** on a queue. The big work happens in the background.',
      analogy: 'Drop the tape into the intake box. A ticket goes into the studio’s to-do tray.',
      deeper:
        'Object storage gives 11 nines durability and cheap storage per GB. Metadata (title, owner, status, rendition URLs) lives in a database (MySQL/Postgres sharded, or DynamoDB); YouTube famously used MySQL via Vitess. The completion event goes to a queue (Kafka, SQS). Use content hashing to detect duplicate uploads and a virus/abuse scan stage before publishing.',
      scene: { active: ['creator', 'up', 'raw', 'meta', 'jobs'], hide: hideV('creator', 'up', 'raw', 'meta', 'jobs', 'viewer'), hot: ['creator-up', 'up-raw', 'raw-jobs', 'up-meta'], packets: [{ path: ['creator', 'up', 'raw', 'jobs'], label: 'chunks → job', tone: 'data' }], notes: [{ at: 'meta', text: 'status = processing', tone: 'ctrl', pos: 'right' }] },
    },
    {
      label: 'Transcoding',
      tag: 'technique',
      title: 'Step 5: deep dive, the transcoding pipeline',
      body:
        'A phone video is too big and the wrong shape for most screens. **Transcoder workers** cut the video into short **segments** (about 4 seconds), and each segment is converted in parallel into many **qualities**: 240p, 480p, 720p, 1080p and 4K. Splitting the job lets thousands of machines work on one video at once.',
      analogy: 'One chef bakes one giant cake slowly. A hundred chefs each bake one slice in every flavour and size at the same time.',
      deeper:
        'Pipeline as a **DAG**: split → (video encode, audio encode, thumbnails, captions) → merge → package → quality check. Codecs: H.264 (universal), VP9/AV1 (30–50% smaller, slower to encode), HEVC. Netflix runs per-title and per-shot encoding to pick the best bitrate ladder. Jobs are idempotent and retried; failed segments are re-run alone. Use spot instances for cost, with a priority queue so popular channels are processed first.',
      callout: { kind: 'key', text: 'Parallelise by segment and rendition: it turns hours of work into minutes.' },
      scene: { active: ['jobs', 'xcode', 'out'], hide: hideV('jobs', 'xcode', 'out', 'raw'), hot: ['jobs-xcode', 'xcode-out'], packets: [{ path: ['jobs', 'xcode', 'out'], label: 'seg 7 → 240p…4K', tone: 'data' }], tables: [{ title: 'Ladder', cols: ['Res', 'Bitrate'], rows: [['240p', '0.4 Mbps'], ['480p', '1 Mbps'], ['720p', '2.5 Mbps'], ['1080p', '5 Mbps'], ['4K', '16 Mbps']], corner: 'tr' }] },
    },
    {
      label: 'HLS + CDN',
      tag: 'technique',
      title: 'Step 6: adaptive bitrate streaming and the CDN',
      body:
        'The player downloads a small **manifest** listing every quality, then fetches the video **segment by segment**. If the connection slows, it switches to a lower quality for the next segment; if it speeds up, it goes higher. This is **adaptive bitrate** streaming, in the **HLS** format. Segments are served from a **CDN** near the viewer.',
      analogy: 'A driver who changes gear on hills: low gear when it is steep, high gear on the flat. The player shifts quality to keep moving without stopping.',
      deeper:
        '**HLS** (HTTP Live Streaming, Apple) uses a `.m3u8` playlist and `.ts` or fMP4 segments over plain HTTP; **MPEG-DASH** is the open equivalent. **ABR** logic chooses the rung by measured throughput and buffer level. Because segments are ordinary files, a **CDN** caches them: popular videos are served ~95%+ from the edge. Netflix places its own **Open Connect** appliances inside ISPs. Cache-fill happens at off-peak hours for the expected popular titles.',
      callout: { kind: 'tip', text: 'Short segments start faster and adapt quicker, but add more requests. 4–6 seconds is the usual balance.' },
      scene: { active: ['viewer', 'meta', 'cdn'], hide: hideV('viewer', 'meta', 'cdn', 'out'), hot: ['viewer-meta', 'viewer-cdn', 'out-cdn'], packets: [{ path: ['viewer', 'meta'], label: 'GET manifest', tone: 'req' }, { path: ['cdn', 'viewer'], label: 'seg 1 @ 720p', tone: 'res', delay: 1.4 }, { path: ['cdn', 'viewer'], label: 'seg 2 @ 480p (slow wifi)', tone: 'data', delay: 2.8 }] },
    },
    {
      label: 'Trade-offs',
      tag: 'recap',
      title: 'Step 7: bottlenecks, trade-offs and recap',
      body:
        '**Cost** is the main limit: storage and bandwidth. Delete or archive old rarely watched renditions. Keep hot videos on the CDN and cold ones in cheaper storage. **Failures:** transcode jobs retry; CDN miss falls back to origin. **Viral video:** CDN shields the origin. Recap: chunked upload, queue, parallel transcode, HLS, CDN.',
      analogy: 'A smart shop keeps best-sellers at the front counter and old stock in the back room.',
      deeper:
        'Trade-offs: **more renditions** (better quality choice) vs storage; **newer codecs** (AV1 saves bandwidth) vs encode cost and device support; **pre-transcode everything** vs **lazy transcode on first view** for the long tail; **push** popular content to edges vs **pull** on demand; **longer segments** (less overhead) vs slower adaptation. Add DRM (Widevine, FairPlay), signed URLs to prevent hot-linking, thumbnails and view counting through an async event pipeline.',
      callout: { kind: 'key', text: 'In video, the bill is bandwidth. Every design choice should reduce bytes from origin.' },
      scene: { active: ['up', 'jobs', 'xcode', 'out', 'cdn', 'viewer'], hot: ['raw-jobs', 'jobs-xcode', 'xcode-out', 'out-cdn', 'viewer-cdn'], packets: [{ path: ['xcode', 'out', 'cdn', 'viewer'], label: 'HLS segments', tone: 'ok' }], notes: [{ at: 'cdn', text: '95%+ served from edge', tone: 'ok', pos: 'left' }, { at: 'xcode', text: 'failed job → retry', tone: 'bad', pos: 'top' }] },
    },
  ],
  devNotes: [
    'Never proxy video bytes through app servers: use pre-signed URLs for uploads and a CDN for playback.',
    'Make uploads resumable (multipart or tus) and idempotent per chunk.',
    'Parallelise transcoding by segment and rendition, and retry failed segments individually.',
    'Serve HLS or DASH with short segments and a bitrate ladder, and let the player adapt.',
    'Track cache-hit ratio, time to first frame and rebuffer ratio: these are your streaming SLIs.',
  ],
  interview: [
    {
      q: 'Explain adaptive bitrate streaming and why it is used.',
      a: 'Network speed varies by user and over time, so one fixed file either buffers or wastes quality. In ABR the video is transcoded into several renditions (a bitrate ladder, for example 240p to 4K) and each is cut into 2–6 second segments listed in a manifest (an HLS .m3u8 or DASH MPD). The player downloads the manifest and then fetches one segment at a time over normal HTTP. After each segment it measures throughput and buffer fill and chooses the rendition for the next one: step down if the buffer is draining, step up if there is headroom. Since the segments are plain files, any CDN can cache them, and the same mechanism works on every device. The trade-off is more storage (several copies) and slightly lower quality at the very start.',
    },
    {
      q: 'How would you design the video processing pipeline so it scales?',
      a: 'After upload completes, an event is placed on a queue. An orchestrator splits the source into independent segments at keyframes and creates tasks (segment x rendition) forming a DAG: split, encode video and audio, thumbnails, captions, merge or package, quality check, publish. Stateless workers (FFmpeg on a fleet, often spot instances) pull tasks, so throughput scales with worker count and one long video is processed in parallel. Tasks are idempotent with retries and dead-letter queues, and results are written to object storage with checksums. Priorities favour popular creators, and progress is written to the metadata DB so the UI can show a status. For the long tail, lazy transcoding of rarely watched renditions saves cost.',
    },
    {
      q: 'How does a CDN fit in, and what are the cost trade-offs?',
      a: 'Streaming is dominated by egress bandwidth, and origin servers cannot serve tens of terabits. A CDN caches segments on edge servers near viewers (or inside ISPs, like Netflix Open Connect), giving lower latency and absorbing viral spikes; the origin only sees cache misses, typically a few percent. Cost choices: pre-push (pre-warm) known popular titles to edges during off-peak hours, pull on demand for the long tail, use tiered caching (edge, regional, origin shield) to protect the origin, and set long TTLs because segments are immutable. Third-party CDNs charge per GB, so at large scale companies build their own. We also use signed URLs for access control.',
    },
  ],
  pitfalls: [
    'Sending uploaded or streamed video through the application servers instead of direct-to-storage and CDN.',
    'Transcoding a whole video as one job: it is slow, and any failure restarts everything.',
    'Offering a single bitrate, so slow connections buffer and fast ones get poor quality.',
    'Ignoring cost: storing every rendition of every video forever and serving cold content from origin.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sd-case-studies',
  num: 8,
  title: 'Design Case Studies',
  blurb: 'Four full designs, each built step by step: requirements, estimates, API, architecture, deep dive and trade-offs.',
  lessons: [urlShortener, newsFeed, chatSystem, videoStreaming],
  quiz: [
    {
      q: 'In a URL shortener, which approach gives unique 7-character codes with no collisions and no per-request coordination?',
      options: ['MD5 of the URL, truncated', 'Random 7 characters, no check', 'A counter handed out in ranges per server, encoded in base62', 'The current timestamp in seconds'],
      answer: 2,
      explain: 'A counter encoded in base62 is collision-free by construction. Leasing ranges (for example 1M IDs) means servers do not coordinate on every request. Truncated hashes and random codes can collide.',
    },
    {
      q: 'Why might a URL shortener return 302 instead of 301?',
      options: ['302 is faster for browsers', 'So every click reaches the server and can be counted or the link changed', '301 is not supported by browsers', '302 compresses the response'],
      answer: 1,
      explain: '301 is cached by browsers, so repeat clicks skip your servers and analytics lose them. 302 keeps every click visible, at the price of more load.',
    },
    {
      q: 'In a news feed, why use a hybrid of fan-out on write and fan-out on read?',
      options: ['To save disk space for images', 'Because celebrities with millions of followers make pure push too expensive', 'Because pull is always faster than push', 'To avoid using a cache'],
      answer: 1,
      explain: 'Push gives fast reads but one post from a celebrity would need tens of millions of timeline writes. So normal users are pushed and celebrity posts are pulled and merged at read time.',
    },
    {
      q: 'Why do chat systems use WebSockets rather than plain HTTP requests?',
      options: ['HTTP cannot carry text', 'A persistent two-way connection lets the server push messages instantly', 'WebSockets are encrypted and HTTP is not', 'HTTP is only for images'],
      answer: 1,
      explain: 'A WebSocket stays open, so the server can deliver a new message the moment it arrives. With HTTP the client would have to keep polling.',
    },
    {
      q: 'A chat server crashes while holding 500,000 connections. What guarantees users do not lose messages?',
      options: ['Messages are only kept in server memory', 'Messages are persisted before being acknowledged, and clients reconnect and sync from their last message ID', 'Users must resend everything', 'The message order is rebuilt from client clocks'],
      answer: 1,
      explain: 'Saving before acking means the data is safe. On reconnect (with jittered backoff) the client asks for everything after its last known message ID.',
    },
    {
      q: 'In HLS adaptive streaming, what decides the quality of the next video segment?',
      options: ['The server forces a quality for each user', 'The player, based on measured throughput and its buffer level', 'The CDN picks at random', 'The creator chooses at upload time'],
      answer: 1,
      explain: 'The player reads the manifest of renditions and picks the next segment’s quality from throughput and buffer, stepping down on slow networks and up on fast ones.',
    },
  ],
  terms: {
    QPS: { full: 'Queries Per Second', desc: 'How many requests a system handles each second. The basic unit of capacity estimates.' },
    DAU: { full: 'Daily Active Users', desc: 'The number of distinct users who use a product in a day. Starting number for most estimates.' },
    TTL: { full: 'Time To Live', desc: 'How long a cache entry or record stays valid before it expires.' },
    LRU: { full: 'Least Recently Used', desc: 'A cache eviction rule that removes the entry that has not been used for the longest time.' },
    LB: { full: 'Load Balancer', desc: 'A component that spreads incoming requests or connections across several servers.' },
    CDN: { full: 'Content Delivery Network', desc: 'A worldwide network of edge caches that serve files from a location near the viewer.' },
    HLS: { full: 'HTTP Live Streaming', desc: 'Apple’s streaming format: a playlist (.m3u8) points to short video segments fetched over plain HTTP.' },
    ABR: { full: 'Adaptive Bitrate', desc: 'Streaming where the player switches between lower and higher quality segments to match current network speed.' },
    DASH: { full: 'Dynamic Adaptive Streaming over HTTP', desc: 'An open standard for adaptive bitrate streaming, similar in idea to HLS.' },
    APNs: { full: 'Apple Push Notification service', desc: 'Apple’s service for delivering push notifications to iPhones and iPads, even when the app is closed.' },
    FCM: { full: 'Firebase Cloud Messaging', desc: 'Google’s service for delivering push notifications to Android phones and web browsers.' },
    OLAP: { full: 'Online Analytical Processing', desc: 'Databases built for fast aggregate queries over huge data, like click counts by day and country.' },
    HTTP: { full: 'HyperText Transfer Protocol', desc: 'The request/response protocol of the web. Redirect codes such as 301 and 302 belong to it.' },
    API: { full: 'Application Programming Interface', desc: 'The set of calls a service offers to other programs, such as POST /links.' },
    SSE: { full: 'Server-Sent Events', desc: 'A simple one-way channel where the server keeps an HTTP connection open and streams updates to the browser.' },
    DAG: { full: 'Directed Acyclic Graph', desc: 'A set of tasks with arrows showing which must finish first and no loops. Used to describe pipelines.' },
    DRM: { full: 'Digital Rights Management', desc: 'Technology that encrypts video so only licensed players can play it.' },
    TCP: { full: 'Transmission Control Protocol', desc: 'The reliable, ordered byte stream that WebSocket connections run on.' },
    ISP: { full: 'Internet Service Provider', desc: 'The company that connects homes to the internet. Netflix places cache boxes inside ISPs.' },
    ML: { full: 'Machine Learning', desc: 'Models that learn from data. Feed rankers use them to predict which posts a user will like.' },
    ID: { full: 'Identifier', desc: 'A unique label for an item, such as a message or post.' },
    TLS: { full: 'Transport Layer Security', desc: 'The encryption layer behind HTTPS that protects data in transit.' },
    SQL: { full: 'Structured Query Language', desc: 'The language of relational databases such as MySQL and Postgres.' },
    ULID: { full: 'Universally Unique Lexicographically Sortable Identifier', desc: 'An ID that is unique and also sorts by creation time.' },
    UI: { full: 'User Interface', desc: 'The screen a person interacts with.' },
    AZ: { full: 'Availability Zone', desc: 'An isolated data centre inside a cloud region with its own power and networking.' },
  },
};

export default chapter;
