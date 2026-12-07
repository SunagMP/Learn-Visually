import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Why and where to cache ───────────────────────── */
const whyWhereCache: Lesson = {
  id: 'sd-why-where-cache',
  title: 'Why & Where to Cache',
  minutes: 14,
  level: 'Intermediate',
  summary: 'A cache keeps a nearby copy of data that is slow to fetch. Learn the layers where caches live and the five patterns for reading and writing through them.',
  bigIdea: 'A cache is the snack drawer in your room: you grab a snack in two seconds instead of walking to the kitchen, as long as you remember to refill it and throw out what went stale.',
  learn: [
    'Why caching works: memory is thousands of times faster than disk or network',
    'The layers: browser, CDN, application cache and database cache',
    'Cache-aside and read-through for reads',
    'Write-through, write-back and write-around for writes',
    'The trade-off every pattern makes between speed, freshness and safety',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'br', kind: 'browser', x: 80, y: 225, label: 'Browser', sub: 'local cache', info: 'The first and fastest cache: files and API responses kept on the user’s device.' },
      { id: 'cdn', kind: 'cdn', x: 250, y: 225, label: 'CDN edge', sub: 'near the user', info: 'Servers spread around the world that keep copies of static files close to users.' },
      { id: 'app', kind: 'server', x: 430, y: 225, label: 'App server', sub: 'in-process cache', info: 'The application can keep a small cache in its own memory.' },
      { id: 'cache', kind: 'cache', x: 640, y: 100, label: 'Redis cache', sub: 'shared, in RAM', info: 'A shared in-memory store that all app servers use. Answers in about 1 ms.' },
      { id: 'db', kind: 'db', x: 640, y: 350, label: 'Database', sub: 'source of truth', info: 'The real data. Reads here are slower (5–50 ms) and each one uses precious capacity.' },
    ],
    links: [
      { from: 'br', to: 'cdn' },
      { from: 'cdn', to: 'app' },
      { from: 'app', to: 'cache' },
      { from: 'app', to: 'db' },
      { from: 'cache', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Why',
      tag: 'problem',
      title: 'Why caching works: some trips are very slow',
      body:
        'Reading from memory takes about 100 nanoseconds. Reading from a database across the network takes 5 to 50 milliseconds. That is up to 100,000 times slower! And most users ask for the same popular things again and again. So we keep a copy of popular answers somewhere close and fast. That copy is a **cache**.',
      analogy: 'You use the same few words all day, so you keep them in your head. You do not look each one up in the dictionary every time.',
      deeper:
        'Latency numbers worth remembering: RAM ~100 ns, SSD read ~100 µs, same-datacentre round trip ~0.5 ms, cross-continent round trip ~150 ms.\n\nCaching works because of **locality**: real traffic follows a skewed pattern (often 80% of requests hit 20% of items). A **hit** returns fast. A **miss** costs the slow trip plus a little overhead. The **hit ratio** (hits ÷ requests) decides everything: at 95%, only 1 request in 20 touches the database.',
      callout: { kind: 'key', text: 'A cache trades freshness and memory for speed. Always ask: how stale may this data be?' },
      scene: {
        active: ['app', 'db'],
        hide: ['br', 'cdn', 'cache'],
        packets: [{ path: ['app', 'db'], label: 'query 20 ms', tone: 'bad' }, { path: ['db', 'app'], label: 'rows', tone: 'res', delay: 1.2 }],
        notes: [{ at: 'db', text: 'slow and\nlimited capacity', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Layers',
      tag: 'concept',
      title: 'Caches live in layers, close to the user first',
      body:
        'The closer a cache is to the user, the faster the answer. First is the **browser**. Next is a **CDN** near the user’s city. Then the **app server’s memory**, then a shared cache such as **Redis**. Last, the database keeps its own cache of hot pages. A request stops at the first layer that has the answer.',
      analogy: 'Looking for a pen: first your pocket, then your desk, then the office supply cupboard, then the shop. You stop at the first place that has one.',
      deeper:
        '- **Browser**: controlled by `Cache-Control` headers; zero network cost.\n- **CDN** (CloudFront, Cloudflare, Fastly): static assets and cacheable API responses, 10–50 ms from the user.\n- **Application**: in-process maps (fastest, but each server has its own copy) or a shared **Redis** or **Memcached** cluster (1 ms, one copy).\n- **Database**: buffer pool keeps hot pages in RAM; Postgres and MySQL do this automatically.\n\nEach layer you add makes invalidation harder, so cache at the layer that gives the most benefit.',
      scene: {
        active: ['br', 'cdn', 'app', 'cache', 'db'],
        hot: ['br-cdn', 'cdn-app', 'app-cache'],
        packets: [{ path: ['br', 'cdn', 'app', 'cache'], label: 'look closest first', tone: 'req' }],
        notes: [
          { at: 'br', text: '0 ms', tone: 'ok', pos: 'top' },
          { at: 'cdn', text: '~20 ms', tone: 'ok', pos: 'top' },
          { at: 'cache', text: '~1 ms', tone: 'ok', pos: 'left' },
        ],
      },
    },
    {
      label: 'Cache-aside',
      tag: 'technique',
      title: 'Cache-aside: the app checks the cache first',
      body:
        'With **cache-aside** (also called lazy loading), the app is in charge. It asks the cache. If the answer is there, a **hit**, great. If not, a **miss**, the app asks the database, saves the answer in the cache for next time, and returns it. Only data that is actually requested gets cached.',
      analogy: 'You check the snack drawer first. If it is empty, you go to the kitchen, fetch a snack, and put a few extra in the drawer.',
      deeper:
        'Flow: `GET key` → miss → `SELECT … FROM db` → `SET key value EX 300` → return.\n\nStrengths: simple, resilient (if the cache dies, the app still works, just slower), and the cache only holds useful data. Weaknesses: the first request for each key is slow, and data can go stale if the database changes without the cache being updated. This is the most common pattern, used with Redis in front of Postgres or MySQL at Instagram, Twitter and many others.',
      callout: { kind: 'tip', text: 'Always set a TTL on cache-aside entries. It is your safety net against stale data.' },
      scene: {
        active: ['app', 'cache', 'db'],
        hot: ['app-cache', 'app-db'],
        hide: ['br', 'cdn'],
        packets: [
          { path: ['app', 'cache'], label: 'GET user:7', tone: 'req' },
          { path: ['cache', 'app'], label: 'miss', tone: 'bad', delay: 0.9 },
          { path: ['app', 'db'], label: 'SELECT', tone: 'req', delay: 1.8 },
          { path: ['db', 'app'], label: 'row', tone: 'res', delay: 2.7 },
          { path: ['app', 'cache'], label: 'SET user:7', tone: 'data', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Read-through',
      tag: 'technique',
      title: 'Read-through: the cache fetches for you',
      body:
        'In **read-through**, the app only ever talks to the cache. If the cache has no answer, the **cache itself** goes to the database, stores the result and returns it. The app code gets simpler because loading logic lives in one place. Some cache products and libraries support this out of the box.',
      analogy: 'You ask a helpful shop assistant for an item. If it is not on the shelf, the assistant fetches it from the back room and keeps a few on the shelf for the next customer.',
      deeper:
        'It behaves like cache-aside, but the load logic sits inside the cache layer (for example Amazon DAX in front of DynamoDB, or a library loader such as Caffeine’s `LoadingCache`). Benefits: one place for the loading code and built-in protection against many simultaneous misses on the same key.\n\nCosts: the cache must know how to talk to the database, and a cache outage now blocks reads unless you add a fallback.',
      scene: {
        active: ['app', 'cache', 'db'],
        hot: ['app-cache', 'cache-db'],
        hide: ['br', 'cdn'],
        packets: [
          { path: ['app', 'cache'], label: 'GET user:7', tone: 'req' },
          { path: ['cache', 'db'], label: 'load on miss', tone: 'req', delay: 1 },
          { path: ['db', 'cache'], label: 'row', tone: 'res', delay: 2 },
          { path: ['cache', 'app'], label: 'user:7', tone: 'res', delay: 3 },
        ],
      },
    },
    {
      label: 'Write-through',
      tag: 'technique',
      title: 'Write-through: write to cache and database together',
      body:
        'In **write-through**, every write goes to the cache and the database at the same time, and the write is done only when both have it. The cache is always fresh, so reads are fast and correct. The price is that writes are a bit slower, because they wait for two places.',
      analogy: 'When you buy a new snack, you put it in the drawer and write it on the shopping list before walking away. Both stay in step.',
      deeper:
        'The cache is updated synchronously in the write path, so there are no stale reads after a write and no extra invalidation code. Downsides: higher write latency, and the cache fills with data that may never be read (mitigate with TTL). It pairs naturally with read-through. A failure between the two writes can leave them out of sync, so the database write should happen first and be treated as the truth.',
      scene: {
        active: ['app', 'cache', 'db'],
        hot: ['app-cache', 'cache-db'],
        hide: ['br', 'cdn'],
        packets: [
          { path: ['app', 'cache'], label: 'write x=5', tone: 'data' },
          { path: ['cache', 'db'], label: 'write x=5', tone: 'data', delay: 1 },
          { path: ['db', 'app'], label: 'ack both', tone: 'ok', delay: 2 },
        ],
      },
    },
    {
      label: 'Write-back',
      tag: 'tradeoff',
      title: 'Write-back and write-around',
      body:
        'In **write-back**, the app writes only to the cache and says “done” at once. The cache saves to the database a little later, in batches. It is very fast, but if the cache dies first, those writes are lost. In **write-around**, writes skip the cache and go straight to the database, so rarely read data does not clog the cache.',
      analogy: 'Write-back is jotting notes on a sticky note and copying them into the official book at the end of the day. If you lose the sticky note, the notes are gone. Write-around is writing straight into the book and leaving the sticky notes alone.',
      deeper:
        '**Write-back** (write-behind) absorbs bursts and can merge many updates to the same key into one database write: good for counters, view counts and likes. It risks data loss and needs the cache to be durable or replicated; a CPU write cache works this way too.\n\n**Write-around** suits data that is written once and rarely read (logs, uploads). The catch: the first read after a write is a miss, and an old cached value stays until it expires or is deleted.\n\nChoose: safety first → write-through; speed on bursty writes → write-back; avoid cache pollution → write-around.',
      callout: { kind: 'warn', text: 'Write-back trades durability for speed. Never use it for money or anything you cannot afford to lose.' },
      scene: {
        active: ['app', 'cache', 'db'],
        hot: ['app-cache', 'app-db'],
        hide: ['br', 'cdn'],
        packets: [
          { path: ['app', 'cache'], label: 'WB: write', tone: 'data' },
          { path: ['cache', 'db'], label: 'flush later', tone: 'ctrl', delay: 1.6 },
          { path: ['app', 'db'], label: 'WA: write', tone: 'data', delay: 0.4 },
        ],
        tables: [{
          title: 'Write patterns',
          cols: ['pattern', 'speed', 'safe?'],
          rows: [['Write-through', 'medium', 'yes'], ['Write-back', 'fast', 'risk'], ['Write-around', 'medium', 'yes']],
          corner: 'tl',
        }],
      },
    },
  ],
  devNotes: [
    'Start with cache-aside plus a TTL. It is the simplest pattern and fails gracefully.',
    'Measure the hit ratio. Below about 80%, the cache may not be paying for its complexity.',
    'Cache the most expensive and most repeated reads, such as heavy queries and rendered pages, not everything.',
    'Use a clear key naming scheme with a version, for example `user:7:v3`, so you can change formats safely.',
    'Decide how stale each piece of data may be before you choose the pattern.',
  ],
  interview: [
    {
      q: 'Explain cache-aside versus read-through.',
      a: 'In cache-aside the application owns the logic: check the cache, on a miss query the database, then populate the cache and return. The cache is a dumb store, which makes it flexible and resilient because the app still works if the cache is down. In read-through the cache sits in front of the database and loads data itself on a miss, so application code only talks to the cache and loading logic lives in one place. That also makes it easy to coalesce concurrent misses. The trade-off is that the cache component must know how to fetch from the database, and its outage can block reads. Both populate lazily, so first reads are slow and both need a TTL or invalidation to limit staleness.',
    },
    {
      q: 'Compare write-through, write-back and write-around.',
      a: 'Write-through writes the cache and the database synchronously, so reads after writes are fresh and nothing is lost, at the cost of higher write latency and cache entries that may never be read. Write-back acknowledges after writing only to the cache and persists to the database asynchronously, giving very low write latency and the ability to batch or merge updates, but a cache failure loses unflushed data, so it needs replication or durability. Write-around writes to the database only and lets the cache fill on reads, which avoids polluting the cache with write-once data, but a read right after a write misses and an old cached value must be invalidated. I would use write-through for important data, write-back for high-volume counters, and write-around for logs and uploads.',
    },
    {
      q: 'Where would you cache for a product-detail page with 50k requests per second?',
      a: 'Layer it. Static assets (images, JS, CSS) go on a CDN with long max-age and versioned file names. The product JSON can use short Cache-Control (for example 60 seconds with stale-while-revalidate) at the CDN edge. Behind that, a shared Redis cluster in cache-aside mode holds the product record and rendered fragments with a TTL, and a small in-process cache absorbs the very hottest products. The database then sees only misses, so with a 95% hit ratio, 50k requests per second becomes about 2.5k database reads per second. Price and stock change often, so I would cache them with a short TTL or invalidate on update, separately from slow-changing description data.',
    },
  ],
  pitfalls: [
    'Caching without a TTL or invalidation plan, so users see wrong data for days.',
    'Treating the cache as a database. It can be evicted or restarted at any time, so the source of truth must live elsewhere.',
    'Using write-back for important data and losing writes when the cache node dies.',
    'Caching everything and getting a poor hit ratio, which adds latency and cost for no gain.',
  ],
};

/* ───────────────────────── Lesson: Eviction, invalidation & failure modes ───────────────────────── */
const evictionInvalidation: Lesson = {
  id: 'sd-eviction-invalidation',
  title: 'Eviction, Invalidation & Cache Failures',
  minutes: 16,
  level: 'Intermediate',
  summary: 'A cache is small and data changes. Learn how to decide what to throw out, how to keep data fresh, and how caches fail under heavy load.',
  bigIdea: 'A cache is a small shelf: when it is full you must remove something, and when the shop changes the price you must fix the label, or customers get wrong information.',
  learn: [
    'How LRU, LFU and TTL decide what to evict',
    'Three ways to invalidate: expire, delete on write, and versioned keys',
    'Cache stampede (thundering herd) and how locks and jitter stop it',
    'Hot keys and cache penetration, and the Bloom filter fix',
    'Redis versus Memcached, and why caches can be inconsistent',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'u', kind: 'browser', x: 90, y: 225, label: 'Users', sub: 'many at once', info: 'Thousands of users making requests at the same time.' },
      { id: 'app', kind: 'server', x: 300, y: 225, label: 'App servers', sub: 'cache-aside', info: 'Check the cache first, then the database on a miss.' },
      { id: 'cache', kind: 'cache', x: 500, y: 100, label: 'Cache', sub: 'Redis / Memcached', info: 'Small and fast. When full, it evicts entries using a policy such as LRU.' },
      { id: 'db', kind: 'db', x: 500, y: 350, label: 'Database', sub: 'source of truth', info: 'Slow and easy to overload if too many requests miss the cache.' },
      { id: 'lock', kind: 'lock', x: 690, y: 100, label: 'Single-flight lock', sub: 'one rebuilder', info: 'Only one request rebuilds a missing key. Others wait or use the old value.' },
      { id: 'bloom', kind: 'index', x: 690, y: 350, label: 'Bloom filter', sub: 'does it exist?', info: 'A tiny structure that says “definitely not in the database” or “maybe”.' },
    ],
    links: [
      { from: 'u', to: 'app' },
      { from: 'app', to: 'cache' },
      { from: 'app', to: 'db' },
      { from: 'cache', to: 'lock', dashed: true },
      { from: 'db', to: 'bloom', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Eviction',
      tag: 'concept',
      title: 'Eviction: what to throw out when it is full',
      body:
        'A cache has limited memory. When it fills up, it must remove something. **LRU** throws out the item **least recently used**. **LFU** throws out the one **least frequently used**. **TTL** (time to live) gives each item an expiry time, and old items vanish by themselves. Most caches combine these.',
      analogy: 'A small shelf of toys: you put away the one you have not played with for the longest time (LRU), or the one you play with least overall (LFU).',
      deeper:
        '**LRU** assumes recent use predicts future use, and works well for most web traffic. Weakness: one big scan can flush the useful items. **LFU** keeps genuinely popular items but can hold on to once-popular ones, so real systems age the counts. Redis offers `allkeys-lru`, `allkeys-lfu`, `volatile-ttl` and others, using a cheap **approximated** LRU by sampling a few keys.\n\n**TTL** bounds staleness. Typical TTLs: seconds for prices, minutes for profiles, hours for static content.',
      callout: { kind: 'tip', text: 'Set a memory limit and an eviction policy on Redis. Without one it can grow until the server dies.' },
      scene: {
        active: ['cache'],
        hide: ['u', 'lock', 'bloom'],
        packets: [{ path: ['app', 'cache'], label: 'SET new item', tone: 'data' }],
        notes: [{ at: 'cache', text: 'full → evict least\nrecently used', tone: 'ctrl', pos: 'right' }],
        tables: [{ title: 'LRU order', cols: ['key', 'last used'], rows: [['a', '2 s ago'], ['b', '1 min ago'], ['c', '9 min ago']], hi: [2], corner: 'tl' }],
      },
    },
    {
      label: 'Invalidate',
      tag: 'technique',
      title: 'Invalidation: keeping the cache honest',
      body:
        'When the real data changes, the cached copy becomes wrong. You have three choices. Let it **expire** with a TTL. **Delete** the cached key whenever you update the database. Or put a **version** in the key, such as `user:7:v4`, so a change makes everyone use a new key. There is a famous joke that this is one of the two hard problems in computing.',
      analogy: 'The shop changes a price. You can wait for the old sticker to fall off, peel it off now, or print a new sticker with a new colour so nobody reads the old one.',
      deeper:
        '- **TTL**: simplest, always eventually correct, but stale until expiry.\n- **Delete on write**: update the database, then `DEL key`. Prefer delete over updating the cache, which risks racing writes writing old values last.\n- **Versioned keys / event-driven**: publish “user 7 changed” on a stream (CDC or Kafka) and let consumers evict.\n\nA classic race: reader A misses and reads old data, writer updates and deletes the key, then A writes its old data into the cache. A short TTL is the backstop.',
      callout: { kind: 'key', text: 'Combine delete-on-write with a TTL: the delete keeps data mostly fresh, and the TTL fixes the races.' },
      scene: {
        active: ['app', 'cache', 'db'],
        hot: ['app-db', 'app-cache'],
        hide: ['u', 'lock', 'bloom'],
        packets: [
          { path: ['app', 'db'], label: 'UPDATE price', tone: 'data' },
          { path: ['app', 'cache'], label: 'DEL price:9', tone: 'ctrl', delay: 1 },
        ],
      },
    },
    {
      label: 'Stampede',
      tag: 'problem',
      title: 'Cache stampede: everyone misses at once',
      body:
        'A very popular key expires. In that instant, thousands of requests all miss and all rush to the database to rebuild the same answer. The database is flooded and may crash. This is a **cache stampede**, also called a **thundering herd**. The fix: let only **one** request rebuild while the rest wait or use the old value.',
      analogy: 'A shop opens and every customer runs to the one clerk at the same time. It is far calmer if one clerk gets the item and everyone else waits in line.',
      deeper:
        'Fixes:\n\n- **Single-flight / mutex lock**: `SET lock:key NX EX 5`; the winner rebuilds, others wait briefly or serve stale data.\n- **TTL jitter**: add a random ±10% to TTLs so keys do not all expire together after a warm-up.\n- **Stale-while-revalidate**: keep serving the old value while one worker refreshes in the background.\n- **Early refresh**: refresh a key shortly before it expires.\n\nFacebook’s memcache paper used “leases” to stop herds. A 10,000 requests/s key with a 100 ms rebuild would otherwise send about 1,000 duplicate queries.',
      scene: {
        active: ['u', 'app', 'cache', 'db', 'lock'],
        hot: ['u-app', 'app-db', 'cache-lock'],
        hide: ['bloom'],
        packets: [
          { path: ['u', 'app', 'db'], label: 'miss', tone: 'bad' },
          { path: ['u', 'app', 'db'], label: 'miss', tone: 'bad', delay: 0.3 },
          { path: ['u', 'app', 'db'], label: 'miss', tone: 'bad', delay: 0.6 },
          { path: ['cache', 'lock'], label: 'only one rebuilds', tone: 'ok', delay: 1.6 },
        ],
        notes: [{ at: 'db', text: 'overloaded!', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Hot key',
      tag: 'problem',
      title: 'Hot keys: one item everyone wants',
      body:
        'Sometimes a single key gets huge traffic, such as a celebrity profile or a viral video. Even though it is cached, the one cache server that owns the key is overwhelmed, while other servers sit idle. Fixes: keep a tiny copy in each app server’s memory, or store several copies under slightly different names.',
      analogy: 'One very popular book in a library has a long queue, even though the rest of the library is empty. The fix is to buy ten copies.',
      deeper:
        'In a sharded cache, one key always lives on one node, so a Redis node saturates at about 100k ops/s no matter how many nodes you have. Mitigations: a short-lived **local in-process cache** (even 1–5 s of TTL cuts load massively); **key replication** (`profile:42#0…#9`, read a random one); and detection with `redis-cli --hotkeys` or client-side counters. Large values also matter: a 5 MB hot value saturates the network long before CPU.',
      scene: {
        active: ['cache'],
        hide: ['lock', 'bloom'],
        hot: ['app-cache'],
        packets: [
          { path: ['u', 'app', 'cache'], label: 'GET star:1', tone: 'req' },
          { path: ['u', 'app', 'cache'], label: 'GET star:1', tone: 'req', delay: 0.3 },
          { path: ['u', 'app', 'cache'], label: 'GET star:1', tone: 'req', delay: 0.6 },
        ],
        notes: [{ at: 'cache', text: 'one key = 90%\nof this node’s load', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Penetration',
      tag: 'problem',
      title: 'Cache penetration: asking for things that do not exist',
      body:
        'What if someone asks for `user:-1`, an id that does not exist? Nothing is cached, because there is no value. So **every** such request goes to the database, and attackers can use this to overload it. Fixes: cache the “not found” answer for a short time, or use a **Bloom filter** that says right away if an id cannot exist.',
      analogy: 'A visitor keeps asking the receptionist for “Mr Nobody”. Each time she walks to the records room. A quick list of valid names at the desk saves her the walk.',
      deeper:
        '**Negative caching**: store `null` with a short TTL (30–60 s). Simple, but many random keys still fill the cache.\n\n**Bloom filter**: a bit array plus a few hashes. It answers “definitely not present” or “maybe present” with no false negatives, and needs about 10 bits per item for a 1% false-positive rate, so 100 million ids fit in roughly 120 MB. Also validate input (reject negative or malformed ids) and rate-limit. Do not confuse it with a stampede, which is many misses on one **existing** key.',
      scene: {
        active: ['app', 'bloom', 'db'],
        hot: ['db-bloom'],
        hide: ['lock'],
        packets: [
          { path: ['u', 'app'], label: 'user:-1', tone: 'bad' },
          { path: ['app', 'db'], label: 'blocked by filter', tone: 'ok', delay: 1, lost: true },
        ],
        notes: [{ at: 'bloom', text: '“not in DB” →\nskip the query', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Redis vs Memcached',
      tag: 'concept',
      title: 'Redis or Memcached?',
      body:
        '**Memcached** is simple and focused: a fast, multi-threaded key-value cache for strings. **Redis** does the same and much more: lists, sets, sorted sets, counters, expiry control, saving to disk, copies for safety, and publish and subscribe messaging. Today most teams choose Redis, and Memcached is a good fit for plain big caches.',
      analogy: 'Memcached is a simple, fast locker. Redis is a locker with extra compartments, an alarm and a backup room.',
      deeper:
        '| Feature | Memcached | Redis |\n|---|---|---|\n\nIn plain terms:\n\n- **Data types**: Memcached = strings only; Redis = strings, hashes, lists, sets, sorted sets, streams.\n- **Threading**: Memcached is multi-threaded; Redis commands run on a single thread (scale with many shards or Redis Cluster).\n- **Persistence and replication**: Redis has RDB/AOF snapshots and replicas; Memcached has none.\n- **Eviction**: Memcached is LRU; Redis offers LRU, LFU and TTL policies.\n\nUse Redis for leaderboards (sorted sets), rate limiting (atomic counters), and sessions. Meta uses huge Memcached fleets for simple read caching.',
      scene: {
        active: ['cache'],
        hide: ['u', 'lock', 'bloom'],
        tables: [{
          title: 'Redis vs Memcached',
          cols: ['', 'Redis', 'Memcached'],
          rows: [['Types', 'rich', 'strings'], ['Threads', '1 per node', 'many'], ['Persist', 'yes', 'no'], ['Replicas', 'yes', 'no']],
          corner: 'tr',
        }],
      },
    },
    {
      label: 'Consistency',
      tag: 'tradeoff',
      title: 'Consistency: the cache and the database can disagree',
      body:
        'The cache and the database are two copies of the truth, and they can disagree for a short while. A user may update their name and still see the old one. Often that is fine, for example a like count that is off by two. It is not fine for money. So decide **how stale is acceptable** for each kind of data.',
      analogy: 'A shop’s price sticker and its computer system can briefly show different prices. For a sticker on cheap candy it does not matter, but at the pharmacy it does.',
      deeper:
        'Sources of inconsistency: lagging invalidation, the read-modify-write race from the invalidation step, replica lag feeding the cache with old data, and a cache failover that loses recent entries. Techniques: short TTLs, delete-on-write, version numbers in values, reading your own write directly from the database, and idempotent refreshes.\n\nFor strongly consistent data (balances, inventory counts at checkout), read from the database or the leader. Cache aggressively only where staleness is acceptable.',
      callout: { kind: 'warn', text: 'If a wrong answer costs money or trust, do not serve it from a cache that can lag.' },
      scene: {
        active: ['u', 'app', 'cache', 'db'],
        hot: ['u-app', 'app-cache'],
        hide: ['lock', 'bloom'],
        packets: [
          { path: ['app', 'db'], label: 'name=“Bo”', tone: 'data' },
          { path: ['cache', 'app'], label: 'name=“Ana”', tone: 'bad', delay: 1 },
          { path: ['app', 'u'], label: 'stale!', tone: 'bad', delay: 2 },
        ],
      },
    },
  ],
  devNotes: [
    'Add TTL jitter (random ±10%) when you warm many keys at once so they do not all expire together.',
    'Protect expensive rebuilds with a short lock (`SET key NX EX`) or stale-while-revalidate.',
    'Use `maxmemory` plus an eviction policy in Redis, and alert when the eviction rate rises.',
    'Cache “not found” for a short time and validate ids at the edge to block penetration.',
    'Watch the hot keys. One key can saturate one node even when the cluster is mostly idle.',
  ],
  interview: [
    {
      q: 'What is a cache stampede and how do you prevent it?',
      a: 'A stampede (thundering herd) happens when a hot key expires or is evicted and many concurrent requests all miss and hit the database to rebuild the same value, which can overload or crash it. Prevention: a per-key lock or single-flight so one request rebuilds and others wait or serve the stale value; stale-while-revalidate, where a background refresh replaces the value while old data is served; proactive refresh before expiry; TTL jitter so related keys do not expire together; and request coalescing in a read-through cache. For known hot items I would also pre-warm the cache after deploys or restarts.',
    },
    {
      q: 'Compare LRU and LFU eviction. When is each better?',
      a: 'LRU evicts the entry that was used longest ago and is cheap to implement (hash map plus linked list, or sampling in Redis). It adapts quickly to shifting popularity but a one-time large scan can pollute the cache and push out genuinely hot items. LFU tracks how often each item is used and evicts the least frequent, so stable popular items survive scans, but it adapts slowly to change and needs counter decay so old favourites eventually leave; Redis uses a logarithmic counter with decay. I choose LRU as the default for general web workloads, LFU when there is a stable hot set and occasional scans, and always combine with TTL to bound staleness.',
    },
    {
      q: 'How do you keep a cache consistent with the database?',
      a: 'Perfect consistency is not free, so I match the technique to the data. Use cache-aside with TTLs as the baseline. On writes, update the database then delete the cache key rather than updating it, which avoids racing writers storing stale values; add a short TTL as a backstop for the remaining races. For stronger needs, publish change events (CDC to Kafka) so every cache layer invalidates, or version keys. Reads that must be fresh, such as a user seeing their own update or checking inventory at checkout, bypass the cache or go to the leader. I would document the acceptable staleness per data type with the product team.',
    },
    {
      q: 'Cache penetration versus cache stampede: what is the difference?',
      a: 'A stampede is many simultaneous misses on a key that does exist, which is expensive to rebuild: solved by locks, jitter and stale-while-revalidate. Penetration is repeated requests for keys that do not exist anywhere, so they can never be cached normally and each one reaches the database, often from buggy clients or attackers: solved by caching a null result with a short TTL, a Bloom filter in front of the database, input validation and rate limiting. Both overload the database but need different fixes.',
    },
  ],
  pitfalls: [
    'Letting thousands of keys share the same TTL so they all expire at once and stampede the database.',
    'Updating the cache on write instead of deleting it, so a racing request writes old data back in.',
    'Running Redis without a memory limit and eviction policy, then crashing when it fills up.',
    'Forgetting that a cache miss on a non-existent key never gets cached and always hits the database.',
  ],
};

/* ───────────────────────── Lesson: CDN and performance toolbox ───────────────────────── */
const cdnToolbox: Lesson = {
  id: 'sd-cdn-performance',
  title: 'CDN & the Performance Toolbox',
  minutes: 15,
  level: 'Intermediate',
  summary: 'Beyond caching: push content to the edge, send fewer bytes, make fewer trips and shape your data and queries so the slow parts disappear.',
  bigIdea: 'Making an app fast is like running a delivery shop: open branches near customers, pack parcels smaller, bring many items per trip, and keep the popular goods already on the shelf.',
  learn: [
    'How a CDN serves content from a nearby edge and what makes it cacheable',
    'Compression, connection pooling and batching: fewer bytes and fewer trips',
    'Pagination and denormalisation to keep queries small and cheap',
    'Read replicas for spreading read load',
    'How to measure first, and pick the biggest win',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'browser', x: 80, y: 225, label: 'User', sub: 'Mumbai', info: 'A user far away from the main data centre in Virginia.' },
      { id: 'cdn', kind: 'cdn', x: 260, y: 225, label: 'CDN edge', sub: 'Mumbai PoP', info: 'A nearby point of presence that caches static files and some API responses.' },
      { id: 'app', kind: 'server', x: 440, y: 225, label: 'Origin app', sub: 'us-east', info: 'The origin server. It does the real work only when the edge has no copy.' },
      { id: 'db', kind: 'db', x: 650, y: 110, label: 'Primary DB', sub: 'writes', info: 'The primary database takes all writes.' },
      { id: 'rep', kind: 'db', x: 650, y: 340, label: 'Read replica', sub: 'reads', info: 'A copy used only for reads, to take load off the primary.' },
    ],
    links: [
      { from: 'user', to: 'cdn', label: '20 ms' },
      { from: 'cdn', to: 'app', label: '200 ms' },
      { from: 'app', to: 'db' },
      { from: 'app', to: 'rep' },
      { from: 'db', to: 'rep', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Edge',
      tag: 'concept',
      title: 'CDN: put copies near your users',
      body:
        'Light is fast, but a trip across the world still takes about 200 milliseconds. A **CDN** (Content Delivery Network) has many servers around the planet, called **edges**. The first user to ask gets the file from your server, and the edge keeps a copy. The next users nearby get it from the edge, which is much faster.',
      analogy: 'Instead of shipping every parcel from one far-away warehouse, you stock small local shops. Most customers walk to the shop around the corner.',
      deeper:
        'The sequence: DNS routes the user to the nearest edge (anycast); on a **miss** the edge fetches from the **origin**, stores the file per its `Cache-Control: max-age` and serves it; on a **hit** the origin is never touched. CloudFront, Cloudflare, Akamai and Fastly run hundreds of locations.\n\nTypical results: static files 90–99% hit ratio, page load times cut from ~800 ms to ~100 ms for distant users, and far less origin traffic and cost. Netflix places its own caches (Open Connect) inside ISPs.',
      scene: {
        active: ['user', 'cdn', 'app'],
        hot: ['user-cdn', 'cdn-app'],
        hide: ['db', 'rep'],
        packets: [
          { path: ['user', 'cdn', 'app'], label: '1st: miss', tone: 'bad' },
          { path: ['app', 'cdn', 'user'], label: 'logo.png', tone: 'res', delay: 2 },
          { path: ['user', 'cdn'], label: '2nd: hit', tone: 'ok', delay: 4 },
          { path: ['cdn', 'user'], label: 'logo.png', tone: 'res', delay: 5 },
        ],
      },
    },
    {
      label: 'Compression',
      tag: 'technique',
      title: 'Compression: send fewer bytes',
      body:
        'Text such as HTML, CSS, JavaScript and JSON has lots of repeated patterns, so it squeezes down a lot. With **gzip** or **Brotli**, a 500 KB file can shrink to about 100 KB. Smaller files travel faster. The browser unpacks them at once. Images use special formats like WebP and AVIF that are much smaller than old PNGs.',
      analogy: 'It is like vacuum-packing clothes before a trip. The suitcase is much smaller to carry, and you shake the clothes out on arrival.',
      deeper:
        'The browser sends `Accept-Encoding: gzip, br`; the server replies `Content-Encoding: br`. Brotli is typically 15–20% smaller than gzip for text but slower to compress, so CDNs pre-compress static files. Do not compress already compressed formats (JPEG, MP4, ZIP). Gains are largest on slow mobile networks. API payloads can shrink further by dropping unused fields or using a binary format such as Protocol Buffers instead of JSON.',
      callout: { kind: 'tip', text: 'Turn on Brotli or gzip at the CDN or reverse proxy. It is often the cheapest 70% bandwidth win.' },
      scene: {
        active: ['cdn', 'user'],
        hide: ['db', 'rep'],
        hot: ['user-cdn'],
        packets: [{ path: ['cdn', 'user'], label: '100 KB (was 500)', tone: 'data' }],
        notes: [{ at: 'cdn', text: 'gzip / Brotli', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Pooling',
      tag: 'technique',
      title: 'Connection pooling: reuse the expensive link',
      body:
        'Opening a database connection is slow: it needs a network handshake, a login and memory on the server. If every request opens a new one, the database spends its time shaking hands. A **connection pool** keeps a set of open connections that requests borrow and return. Same idea works for HTTP calls between services.',
      analogy: 'A taxi rank: cabs wait with engines running. You do not have to build a new cab for each passenger.',
      deeper:
        'A Postgres connection costs roughly 5–10 MB of RAM and a process, so a server handles only a few hundred. With 50 app servers × 20 connections each, you already have 1,000. Use a pooler such as **PgBouncer** or RDS Proxy in front of the database, and size app pools to about `cores × 2` per DB server rather than “as many as possible”.\n\nAlso reuse HTTP connections with keep-alive and HTTP/2, which avoid repeating the TCP and TLS handshakes (often 2–3 round trips).',
      scene: {
        active: ['app', 'db'],
        hide: ['user', 'cdn', 'rep'],
        hot: ['app-db'],
        packets: [
          { path: ['app', 'db'], label: 'reuse conn #3', tone: 'ok' },
          { path: ['db', 'app'], label: 'rows', tone: 'res', delay: 1 },
        ],
        notes: [{ at: 'app', text: 'pool: 20 open\nconnections', pos: 'bottom' }],
      },
    },
    {
      label: 'Batching',
      tag: 'technique',
      title: 'Batching: carry many things per trip',
      body:
        'Every trip over the network has a fixed cost. Asking for 100 users in 100 separate requests is slow. Asking for all 100 in **one** request is quick. This is **batching**. It also fixes the “N+1 problem”, where code loads a list and then runs one extra query for each item.',
      analogy: 'Doing the grocery shopping in one trip with a long list is far quicker than driving to the shop once for each item.',
      deeper:
        'The **N+1 query problem**: 1 query for 50 posts, then 50 queries for their authors = 51 round trips. Fix with a join or `WHERE id IN (…)` (2 queries), or a loader such as GraphQL DataLoader that collects ids and fetches them together.\n\nBatching applies to writes too: bulk inserts, Kafka producer batching (`linger.ms`), Redis `MGET` and pipelining, and DynamoDB `BatchGetItem`. The trade-off is a little added latency while waiting to fill a batch.',
      scene: {
        active: ['app', 'db'],
        hide: ['user', 'cdn', 'rep'],
        hot: ['app-db'],
        packets: [
          { path: ['app', 'db'], label: 'id IN (1..100)', tone: 'req' },
          { path: ['db', 'app'], label: '100 rows', tone: 'res', delay: 1.2 },
        ],
        notes: [{ at: 'db', text: '1 trip instead of 100', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Pagination',
      tag: 'technique',
      title: 'Pagination: never send the whole list',
      body:
        'A user does not need ten thousand comments at once. **Pagination** sends them in small pages of, say, 20. The server does less work, sends fewer bytes, and the screen appears sooner. Better still, use a **cursor** such as “comments after id 8421”, which stays fast on huge lists.',
      analogy: 'A restaurant serves your meal course by course, not all one thousand dishes at once.',
      deeper:
        '**Offset pagination** (`LIMIT 20 OFFSET 100000`) forces the database to read and discard 100,000 rows, so deep pages become slow. **Keyset / cursor pagination** (`WHERE id < 8421 ORDER BY id DESC LIMIT 20`) uses an index and stays fast at any depth, and does not skip or repeat items when new rows arrive. Return a `next_cursor` token to the client. Twitter, Slack and Stripe APIs use cursors.',
      callout: { kind: 'warn', text: 'Deep OFFSET pages get slower the further you go. Prefer cursors for large or fast-changing lists.' },
      scene: {
        active: ['app', 'db'],
        hide: ['user', 'cdn', 'rep'],
        hot: ['app-db'],
        packets: [
          { path: ['app', 'db'], label: 'id<8421 LIMIT 20', tone: 'req' },
          { path: ['db', 'app'], label: '20 rows + cursor', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Denormalise',
      tag: 'tradeoff',
      title: 'Denormalisation: store the answer ready to serve',
      body:
        'In a normal design, data is split into many tables, and a page needs many joins to put it back together. **Denormalisation** stores some data more than once, already combined, so a read needs just one lookup. It makes reads much faster, but every copy must be kept up to date when something changes.',
      analogy: 'A recipe book lists ingredients once in a shop catalogue. Writing the ingredient list on each recipe card is a bit repetitive, but cooking is much faster.',
      deeper:
        'Example: store `author_name` and `like_count` directly on each post row, or keep a pre-built “timeline” per user. Instagram and Twitter pre-compute home timelines (fan-out on write) so opening the app is a single read.\n\nCosts: more storage, slower and more complex writes, and a risk of copies drifting apart. Use it when reads vastly outnumber writes. Materialised views and cached aggregates are structured forms of the same idea.',
      scene: {
        active: ['db'],
        hide: ['user', 'cdn', 'rep'],
        tables: [{
          title: 'posts (denormalised)',
          cols: ['id', 'text', 'author', 'likes'],
          rows: [['1', 'hello', 'Ana', '42'], ['2', 'sunset', 'Bo', '7']],
          hi: [0],
          corner: 'tr',
        }],
        notes: [{ at: 'db', text: 'no join needed', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Replicas',
      tag: 'recap',
      title: 'Read replicas, and where to start',
      body:
        'Most apps read far more than they write. So you add **read replicas**, copies of the database that answer reads while the main one handles writes. Combine everything: CDN at the edge, compression, pooling, batching, pagination and good data design. And always **measure first**. Fix the biggest delay, not the one you guessed.',
      analogy: 'A bakery has one oven (writes) but many counters selling bread (reads). More counters serve more people without needing more ovens.',
      deeper:
        'Replicas multiply read capacity but copy lag means data may be a little old (see replication lag). They do not help write throughput or storage limits. Many managed databases (Amazon RDS and Aurora, up to 15 replicas) make this easy.\n\nA sensible order: (1) measure with profiling and p95/p99 latency, (2) add missing indexes, (3) cache and CDN, (4) cut payload and round trips, (5) read replicas, (6) only then shard. Each step is cheaper and less risky than the next.',
      callout: { kind: 'key', text: 'Measure, find the bottleneck, fix it, measure again. Guessing is the slowest optimisation.' },
      scene: {
        active: ['user', 'cdn', 'app', 'db', 'rep'],
        hot: ['app-rep', 'app-db', 'db-rep'],
        packets: [
          { path: ['app', 'rep'], label: 'SELECT (read)', tone: 'req' },
          { path: ['app', 'db'], label: 'INSERT (write)', tone: 'data', delay: 0.6 },
          { path: ['db', 'rep'], label: 'replicate', tone: 'ctrl', delay: 1.6 },
        ],
      },
    },
  ],
  devNotes: [
    'Set `Cache-Control` and file name hashing (`app.3f2a1c.js`) so static files can be cached for a year safely.',
    'Enable Brotli or gzip for text responses and use modern image formats (WebP, AVIF).',
    'Use a connection pool, and a pooler such as PgBouncer when you have many app servers.',
    'Search your code for N+1 queries: a loop that runs a query per item is a red flag.',
    'Use cursor pagination for large lists, and never return an unbounded result set.',
  ],
  interview: [
    {
      q: 'How does a CDN work and what can you put on it?',
      a: 'A CDN is a network of edge servers worldwide. DNS or anycast routes each user to a nearby edge. On a request the edge checks its cache; on a hit it responds directly, on a miss it fetches from the origin, stores the object according to Cache-Control headers such as max-age and s-maxage, and returns it. This cuts latency, offloads the origin and absorbs traffic spikes and some DDoS. Ideal content is static: images, JS, CSS, video segments. With care it also handles semi-static API responses with short TTLs and stale-while-revalidate. Use versioned file names to avoid purging, purge explicitly for urgent changes, and never cache personalised responses without a proper Vary or key design.',
    },
    {
      q: 'An endpoint is slow because of many small database queries. What do you do?',
      a: 'First profile to confirm: look at the query count per request and the slowest queries. A classic cause is the N+1 problem, one query for a list then one per item. I would replace it with a join or an IN batch query, or use a dataloader pattern, so the request makes a small constant number of queries. Then check indexes with EXPLAIN, add a connection pool if connection setup is significant, cache stable results in Redis, and paginate results. If the data is read-heavy, consider denormalising or a materialised view, and route reads to a replica, remembering replication lag.',
    },
    {
      q: 'Offset versus cursor pagination?',
      a: 'Offset pagination uses LIMIT and OFFSET. It is easy and supports jumping to page N, but the database must scan and discard all skipped rows, so deep pages are slow, and inserts or deletes between page loads cause skipped or duplicated items. Cursor (keyset) pagination remembers the last seen sort key, for example WHERE id < last_id ORDER BY id DESC LIMIT 20. With an index it is constant time at any depth and stable under concurrent writes, but you cannot jump to an arbitrary page and the sort key must be unique and indexed. For feeds and large tables I choose cursors, and keep offsets for small admin tables.',
    },
  ],
  pitfalls: [
    'Optimising without measuring first, and fixing a part that was never the bottleneck.',
    'Caching personalised or private responses at a CDN, so one user sees another user’s data.',
    'Opening a new database connection per request and exhausting the server’s connection limit.',
    'Using deep OFFSET pagination on big tables, which gets slower with every page.',
  ],
};

const chapter: Chapter = {
  id: 'sd-caching',
  num: 4,
  title: 'Caching & Performance',
  blurb: 'Keep hot data close and fast with caches and CDNs, understand how caches fail, and use compression, pooling, batching and smart data shapes to cut latency.',
  lessons: [whyWhereCache, evictionInvalidation, cdnToolbox],
  quiz: [
    {
      q: 'In cache-aside, what does the application do on a cache miss?',
      options: [
        'Returns an error to the user',
        'Reads from the database, stores the result in the cache, and returns it',
        'Waits for the cache to fill itself',
        'Deletes the key from the database',
      ],
      answer: 1,
      explain: 'The app owns the logic: check the cache, on a miss load from the database, populate the cache with a TTL, and return the value.',
    },
    {
      q: 'Which write pattern risks losing data if the cache node crashes before flushing?',
      options: ['Write-through', 'Write-around', 'Write-back', 'Read-through'],
      answer: 2,
      explain: 'Write-back acknowledges after writing only to the cache and persists later, so unflushed writes are lost if the cache dies.',
    },
    {
      q: 'A popular key expires and thousands of requests simultaneously hit the database to rebuild it. This is called:',
      options: ['Cache penetration', 'Cache stampede (thundering herd)', 'Hot partition', 'Replication lag'],
      answer: 1,
      explain: 'Many concurrent misses on the same existing key overload the database. Locks, jittered TTLs and stale-while-revalidate prevent it.',
    },
    {
      q: 'Attackers request thousands of random IDs that do not exist, and each request reaches the database. What helps most?',
      options: [
        'A longer TTL on existing keys',
        'A Bloom filter and short-lived caching of “not found”',
        'Switching from LRU to LFU',
        'Adding more app servers',
      ],
      answer: 1,
      explain: 'This is cache penetration. A Bloom filter says an ID definitely does not exist, and negative caching avoids repeated database lookups.',
    },
    {
      q: 'Why is cursor (keyset) pagination faster than OFFSET for deep pages?',
      options: [
        'It sends fewer columns',
        'It uses an index to start right after the last seen key instead of scanning and discarding skipped rows',
        'It compresses the response',
        'It caches every page at the CDN',
      ],
      answer: 1,
      explain: 'OFFSET 100000 makes the database read and throw away 100,000 rows. A cursor condition such as id < last_id jumps straight to the right place via the index.',
    },
    {
      q: 'Which is the best way to reduce 100 separate database lookups in one request (the N+1 problem)?',
      options: [
        'Add more replicas',
        'Batch them into a single query such as WHERE id IN (...) or use a join',
        'Increase the TTL',
        'Use write-back caching',
      ],
      answer: 1,
      explain: 'Batching replaces many network round trips with one, which removes the fixed per-trip cost.',
    },
  ],
  terms: {
    LRU: { full: 'Least Recently Used', desc: 'An eviction rule that removes the item that has not been used for the longest time.' },
    LFU: { full: 'Least Frequently Used', desc: 'An eviction rule that removes the item used the fewest times overall.' },
    TTL: { full: 'Time To Live', desc: 'How long a cached item may be kept before it expires and must be fetched again.' },
    CDN: { full: 'Content Delivery Network', desc: 'A worldwide set of edge servers that keep copies of content close to users.' },
    PoP: { full: 'Point of Presence', desc: 'One edge location of a CDN, usually in a major city.' },
    RAM: { full: 'Random Access Memory', desc: 'Fast, temporary memory where caches such as Redis keep their data.' },
    CPU: { full: 'Central Processing Unit', desc: 'The processor that runs instructions. A single Redis thread can become CPU-bound.' },
    SSD: { full: 'Solid State Drive', desc: 'Fast flash storage, about 100 times quicker to read than a spinning disk.' },
    DB: { full: 'Database', desc: 'The system that stores the source-of-truth data of an application.' },
    DNS: { full: 'Domain Name System', desc: 'The internet’s phone book. CDNs use it to point users to the nearest edge.' },
    HTTP: { full: 'HyperText Transfer Protocol', desc: 'The protocol browsers and servers use to exchange web pages and API data.' },
    TCP: { full: 'Transmission Control Protocol', desc: 'The reliable connection protocol under HTTP. Opening one costs a handshake round trip.' },
    TLS: { full: 'Transport Layer Security', desc: 'The encryption layer behind HTTPS. Its handshake adds extra round trips to a new connection.' },
    JSON: { full: 'JavaScript Object Notation', desc: 'A text format for structured data used by most web APIs.' },
    SQL: { full: 'Structured Query Language', desc: 'The language used to query relational databases.' },
    KB: { full: 'Kilobyte', desc: 'About one thousand bytes.' },
    MB: { full: 'Megabyte', desc: 'About one million bytes.' },
    CDC: { full: 'Change Data Capture', desc: 'Streaming each database change as an event so caches and other systems can react to it.' },
    RDS: { full: 'Relational Database Service', desc: 'Amazon’s managed database service for Postgres, MySQL and others.' },
    ISP: { full: 'Internet Service Provider', desc: 'The company that gives users internet access. Netflix places caches inside them.' },
    DDoS: { full: 'Distributed Denial of Service', desc: 'An attack that floods a site with traffic from many machines so real users cannot get in.' },
    API: { full: 'Application Programming Interface', desc: 'A defined way for programs to ask other programs for data or actions.' },
    RDB: { full: 'Redis Database snapshot', desc: 'A point-in-time snapshot file of Redis memory written to disk.' },
    AOF: { full: 'Append-Only File', desc: 'A Redis log of every write command, replayed after a restart to restore data.' },
    NX: { full: 'Not eXists', desc: 'A Redis option for SET that only writes the key if it does not already exist, used to build locks.' },
    EX: { full: 'EXpire', desc: 'A Redis option for SET that sets an expiry time in seconds.' },
    LB: { full: 'Load Balancer', desc: 'A server that spreads incoming requests across several backends.' },
  },
};

export default chapter;
