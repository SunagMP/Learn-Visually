import type { Scenario } from '../types';

const scenarios: Scenario[] = [
  // ───────────── sd-foundations ─────────────
  {
    id: 'iv-sd-estimate-photo-service',
    chapter: 'sd-foundations',
    title: 'Back-of-envelope: storage and traffic for a photo app',
    kind: 'design',
    difficulty: 'Beginner',
    minutes: 15,
    prompt:
      'You are designing a photo-sharing app with 50 million monthly active users. Roughly 20% of them upload one photo per day, and every user views about 40 photos per day. An average stored photo (after resizing) is 500 KB. Estimate write and read QPS, daily and 5-year storage, and egress bandwidth. State your assumptions and say what the numbers tell you about the architecture.',
    clarify: [
      'What is the ratio of monthly to daily active users?',
      'Do we store multiple resolutions per photo, and is a CDN in front?',
      'What are the availability and latency targets?',
      'Are videos in scope, or only photos?',
    ],
    hints: [
      'Convert per-day numbers into per-second by dividing by about 100,000 (86,400 rounded).',
      'Peak traffic is commonly 2 to 3 times the average.',
      'Storage is photos per day x size x 365 x years, before replication.',
    ],
    approach: [
      'Pin down assumptions: say DAU is 40% of MAU = 20M DAU; 20% of MAU upload = 10M uploads per day.',
      'Write QPS: 10M / 86,400 ≈ 115/s average; peak at 3x ≈ 350/s.',
      'Read QPS: 20M DAU x 40 views = 800M views/day ≈ 9,300/s average, peak ≈ 28,000/s; read-to-write ratio ≈ 80:1.',
      'Storage: 10M x 500 KB = 5 TB/day; x 365 x 5 ≈ 9.1 PB; with 3x replication ≈ 27 PB.',
      'Egress: 9,300 views/s x 500 KB ≈ 4.6 GB/s average (about 37 Gbps), far more at peak.',
      'Conclude: read-heavy, so CDN and caching are essential; object storage for blobs; metadata in a separate DB.',
    ],
    tradeoffs: [
      'Store several resolutions — faster thumbnails and less bandwidth, but 2-3x more storage.',
      'Serve everything from origin — simplest, but egress cost and latency are unaffordable at 37 Gbps; a CDN is needed.',
      'Over-estimating precisely — false precision wastes time; an order of magnitude is what drives decisions.',
    ],
    answer:
      'I would start by stating assumptions: 50M MAU, **40% daily active = 20M DAU**, **10M uploads/day** (20% of MAU), 40 views per DAU, 500 KB per photo.\n\n**Writes**: 10M / 86,400 ≈ **115 uploads/s** average, about **350/s at peak** (3x).\n\n**Reads**: 20M x 40 = 800M views/day ≈ **9,300 reads/s** average, about **28,000/s at peak**. That is roughly **80:1 read to write**.\n\n**Storage**: 10M x 500 KB = **5 TB/day**, so about 1.8 PB/year and **9 PB over five years**. With 3x replication that is about **27 PB**, which tells me I need **object storage** (like S3) with lifecycle rules, and probably cold tiers for old photos.\n\n**Bandwidth**: 9,300/s x 500 KB ≈ **4.6 GB/s ≈ 37 Gbps** average. No origin should serve that, so a **CDN** is mandatory; with a 90% hit rate, origin egress drops to about 3.7 Gbps.\n\nWhat the numbers say: the system is **read-heavy** and **storage-heavy**, but write QPS is modest. So: blobs in object storage behind a CDN, metadata (owner, caption, URLs) in a database with caching, and uploads going through presigned URLs directly to storage so app servers do not carry the bytes.',
    followUps: [
      'How would the estimate change if 10% of uploads were short videos?',
      'How much metadata storage do you need, and does it fit on one database node?',
    ],
    mistakes: [
      'Starting to draw boxes before estimating, then picking a design the numbers do not justify.',
      'Mixing units (bits versus bytes, MAU versus DAU) and being off by 8x or 2.5x without noticing.',
    ],
  },
  {
    id: 'iv-sd-availability-nines-budget',
    chapter: 'sd-foundations',
    title: 'What does 99.99% actually mean for this system?',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 12,
    prompt:
      'Your product manager wants "five nines" for a checkout service that depends on an authentication service (99.9%), a database (99.95%) and a payment provider (99.9%), all called in sequence on each request. Explain what the nines mean in downtime, compute the availability of the chain, and say what you would do to reach the target.',
    clarify: [
      'Is the target measured per month or per year, and what counts as downtime?',
      'Which dependencies are truly required on the critical path?',
      'What is the cost of an outage versus the cost of redundancy?',
    ],
    hints: [
      'Convert each nine level to minutes of downtime per year (525,600 minutes).',
      'Dependencies in series multiply; redundant copies in parallel multiply the unavailabilities.',
    ],
    approach: [
      'Downtime per year: 99.9% ≈ 8.8 hours, 99.99% ≈ 52.6 minutes, 99.999% ≈ 5.3 minutes.',
      'Series chain: 0.999 x 0.9995 x 0.999 ≈ 0.9975, about 99.75% or roughly 22 hours of downtime per year, before counting your own service.',
      'Conclusion: the chain is below even 99.9%; your service cannot be more available than its hard dependencies.',
      'Parallel redundancy: two independent replicas at 99.9% give 1 - 0.001² = 99.9999%, assuming independence.',
      'Reduce hard dependencies: cache auth tokens, degrade gracefully, queue payments asynchronously.',
      'Be realistic: correlated failures (same region, same deploy) break the independence assumption.',
    ],
    tradeoffs: [
      'Redundancy in multiple zones or regions — much higher availability, but more cost and consistency complexity.',
      'Graceful degradation — keeps core functions alive during partial failure, but needs product decisions on what to drop.',
      'Chasing five nines everywhere — expensive, when a tiered target (99.99% for checkout, 99.9% for reports) is enough.',
    ],
    answer:
      'The nines translate to downtime per year: **99.9%** is about **8.8 hours**, **99.99%** about **52 minutes**, and **99.999%** about **5 minutes**. Five nines leaves almost no room for a human to even respond to a page.\n\nNow the chain. Components in **series** multiply: `0.999 x 0.9995 x 0.999 ≈ 0.9975`, or **99.75%**, which is about **22 hours** of downtime a year before my own code is counted. So the target is unreachable if all three are hard dependencies on the critical path; a system is only as available as the product of the things it needs.\n\nTo improve, I would do three things.\n\n- **Remove hard dependencies**: validate JWTs locally rather than calling auth on every request, and accept payment requests into a **durable queue** with asynchronous confirmation.\n- **Add redundancy**: two independent replicas at 99.9% in **parallel** give `1 - (0.001)^2 = 99.9999%`, but only if failures are independent, so I spread across availability zones.\n- **Degrade gracefully**: for example, allow cash-on-delivery if the payment provider is down.\n\nI would also agree with the PM on the **SLO per user journey** and measure it, since 99.99% for checkout may be enough while the admin tools need only 99.9%.',
    followUps: [
      'What is the difference between an SLA, an SLO and an SLI?',
      'Why does a multi-region deployment not automatically give 99.999%?',
    ],
    mistakes: [
      'Adding the dependency availabilities or averaging them instead of multiplying.',
      'Assuming redundant components fail independently when they share a deploy pipeline or region.',
    ],
  },

  // ───────────── sd-building-blocks ─────────────
  {
    id: 'iv-sd-load-balancer-choice',
    chapter: 'sd-building-blocks',
    title: 'Which load balancing strategy for this fleet?',
    kind: 'scenario',
    difficulty: 'Beginner',
    minutes: 12,
    prompt:
      'A web service runs on 20 identical app servers behind a load balancer. Some requests are cheap (10 ms) and some are heavy report exports (up to 30 seconds). Users stay logged in using server-side sessions held in memory. Which balancing algorithm and layer (L4 or L7) would you choose, how do you deal with the sessions, and how do you handle a server dying?',
    clarify: [
      'Is the traffic HTTP only, or also WebSockets and raw TCP?',
      'Can sessions be moved out of server memory?',
      'Do we need TLS termination, routing by path, or canary releases?',
    ],
    hints: [
      'Round robin assumes each request costs about the same. Is that true here?',
      'What does the load balancer need to know to detect a dead server?',
    ],
    approach: [
      'Compare algorithms: round robin (equal request cost), least connections (uneven request duration), IP or consistent hashing (stickiness).',
      'Choose least connections (or least outstanding requests) because request cost varies from 10 ms to 30 s.',
      'Layer: L7 gives path routing, TLS termination, header-based canaries and retries; L4 is faster and protocol-agnostic. Pick L7 for HTTP.',
      'Sessions: sticky sessions are fragile (uneven load, lost on failure); better to move sessions to Redis or use signed tokens so servers are stateless.',
      'Health checks: active probes to `/health` plus passive failure detection; eject failing nodes and use connection draining on deploys.',
      'Remove the LB itself as a single point of failure with a redundant pair or managed multi-AZ LB; route heavy exports to a separate pool.',
    ],
    tradeoffs: [
      'Least connections — adapts to uneven requests, but needs connection tracking and does not know true CPU load.',
      'Sticky sessions — easy to bolt on, but creates hot servers and loses sessions on a crash.',
      'L7 over L4 — rich routing and observability, but more CPU per request and more to operate.',
    ],
    answer:
      'Round robin treats every request as equal, but mine range from **10 ms to 30 seconds**. A server that happens to receive a few exports would be overloaded while others sit idle. So I would use **least connections** (or least outstanding requests), which sends new traffic to the server with the fewest in-flight requests. Better still, I would route the export endpoint to a **separate worker pool**, or make exports asynchronous jobs.\n\nFor the layer I would choose **L7** since the traffic is HTTP: it terminates TLS, can route by path (`/api/export` to the heavy pool), supports canary releases by header or percentage, and retries idempotent requests. L4 is cheaper and faster, and would be right for raw TCP or extreme throughput.\n\n**Sessions in memory** are the real problem. **Sticky sessions** pin a user to one server, causing uneven load and losing sessions if that server dies. I would externalise sessions into **Redis** (or use signed JWT cookies) so any server can serve any request.\n\nFor failures, the LB runs **active health checks** (`GET /health` every few seconds) plus passive detection of 5xx or timeouts, removes unhealthy nodes, and uses **connection draining** during deployments. The LB itself is deployed as a redundant pair or a managed multi-AZ service so it is not a single point of failure.',
    followUps: [
      'How does consistent hashing at the load balancer help a cache tier?',
      'How would you do a zero-downtime rolling deployment behind this LB?',
    ],
    mistakes: [
      'Using round robin when request durations vary by three orders of magnitude.',
      'Making the load balancer a single point of failure while the app tier is redundant.',
    ],
  },
  {
    id: 'iv-sd-public-api-design',
    chapter: 'sd-building-blocks',
    title: 'Design the public API and gateway for a payments service',
    kind: 'design',
    difficulty: 'Intermediate',
    minutes: 20,
    prompt:
      'You are building the public REST API for a payment service used by thousands of merchants. Merchants create charges, query them and issue refunds. Mobile apps and browsers will call it through an API gateway. Design the endpoints, versioning, pagination, authentication, rate limiting and how you prevent a retried request from charging a customer twice.',
    clarify: [
      'Who are the clients: server-to-server merchants, browsers, or mobile apps?',
      'Do we need webhooks for asynchronous status updates?',
      'What are the expected volumes and what latency do merchants need?',
      'Is the API public and long-lived, so that backward compatibility matters?',
    ],
    hints: [
      'What happens if a merchant’s HTTP call times out after the charge actually succeeded?',
      'Which responsibilities belong in the gateway and which in the service?',
    ],
    approach: [
      'Resources and verbs: `POST /v1/charges`, `GET /v1/charges/{id}`, `GET /v1/charges?limit=50&starting_after=ch_123`, `POST /v1/charges/{id}/refunds`.',
      'Versioning in the URL (`/v1`) or a dated header; only add fields, never remove or repurpose them.',
      'Pagination: cursor-based (stable under inserts) rather than offset, with a maximum page size.',
      'Authentication at the gateway: API keys or OAuth 2 client credentials for merchants; short-lived JWTs for browsers; TLS everywhere.',
      'Rate limiting per merchant key at the gateway, returning `429` with `Retry-After`.',
      'Idempotency: require an `Idempotency-Key` header on POSTs; store key and response for 24 hours so retries return the original result instead of charging twice.',
      'Return structured errors, use async webhooks (signed) for final status, and trace ids for debugging.',
    ],
    tradeoffs: [
      'Cursor pagination — stable and fast on large sets, but no jumping to page N.',
      'Gateway doing auth and rate limiting — protects all services centrally, but becomes a critical, high-availability component.',
      'Synchronous charge response versus async with webhooks — simpler for merchants, but ties latency to the card network.',
    ],
    answer:
      'I would model **resources** and keep verbs in HTTP: `POST /v1/charges`, `GET /v1/charges/{id}`, `GET /v1/charges?limit=50&starting_after=ch_123`, and `POST /v1/charges/{id}/refunds`. The version lives in the path; within a version I only add optional fields, never remove or change meaning.\n\n**Pagination** is **cursor-based** because offsets skip or repeat rows when new charges arrive, and deep offsets are slow. I cap `limit` at 100.\n\nAt the **API gateway** I handle TLS termination, **authentication** (merchant API keys or OAuth client credentials; JWT for browser or mobile sessions), request validation, and **rate limiting** per key, answering `429` with a `Retry-After` header. Services behind it trust only the gateway.\n\nThe critical piece is **idempotency**. If a merchant’s request times out after the bank approved it, the retry must not charge twice. So every `POST` takes an `Idempotency-Key` header. The service stores `(merchant, key) -> request hash and response` for 24 hours; a repeat returns the stored response, and a different payload with the same key returns `409`.\n\nFinally, charge status changes arrive through **signed webhooks** with retries, errors use a stable JSON shape with codes, and every response carries a request id for tracing.',
    followUps: [
      'How would you deprecate and remove v1 after v2 launches?',
      'Where would you enforce authorisation (which merchant owns this charge)?',
    ],
    mistakes: [
      'Designing endpoints but skipping idempotency for money-moving calls.',
      'Using offset pagination on a table that grows constantly.',
    ],
  },

  // ───────────── sd-data-storage ─────────────
  {
    id: 'iv-sd-choose-database',
    chapter: 'sd-data-storage',
    title: 'Pick the right databases for an e-commerce platform',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'An e-commerce platform needs: (1) orders and payments with strong consistency, (2) a product catalogue with flexible attributes and full-text search, (3) shopping carts that are hot, short-lived and keyed by user, and (4) click-stream analytics at 50,000 events per second. Which datastore would you pick for each and why? Where would you accept polyglot persistence and where would you resist it?',
    clarify: [
      'What is the expected data size and growth for each workload?',
      'Which operations must be transactional across entities?',
      'What read and write latency targets does each have?',
      'Does the team have operational experience with these stores?',
    ],
    hints: [
      'Match each workload to its access pattern, not to a trendy technology.',
      'Which workload needs multi-row ACID transactions?',
    ],
    approach: [
      'Orders and payments: relational database (PostgreSQL or MySQL) for ACID transactions, constraints and joins.',
      'Catalogue: document store or relational JSONB for flexible attributes, plus a search engine (Elasticsearch/OpenSearch) fed asynchronously for full-text.',
      'Carts: key-value store (Redis or DynamoDB) with TTL; access is by user id, with sub-millisecond reads.',
      'Click-stream: append-only log into Kafka, then a columnar store (ClickHouse, BigQuery) for analytics; 50,000/s x ~500 B = 25 MB/s, about 2 TB/day.',
      'Keep one source of truth per fact; derive search and analytics stores through change events (CDC), not dual writes.',
      'Limit the number of technologies to what the team can operate; start with Postgres for more than you think.',
    ],
    tradeoffs: [
      'Polyglot persistence — each store fits its workload, but more systems to operate, back up and keep consistent.',
      'Everything in one relational DB — simplest and transactional, but analytics and search workloads hurt the OLTP path.',
      'Redis for carts — very fast, but memory is costly and durability needs careful configuration.',
    ],
    answer:
      'I match each workload to its **access pattern**.\n\n**Orders and payments** need multi-row **ACID** transactions, constraints and joins, so a **relational database** such as PostgreSQL. Money and inventory must not be eventually consistent.\n\n**Catalogue**: attributes vary by product type, so a document model or Postgres `JSONB` works, and for full-text and faceted search I add **Elasticsearch/OpenSearch**. The search index is a **derived** copy, updated asynchronously through change data capture, never a second source of truth.\n\n**Carts** are accessed by user id, are short lived, and need very low latency: a **key-value store** like Redis or DynamoDB with a TTL. Losing a cart on rare failure is tolerable; losing an order is not.\n\n**Click-stream**: 50,000 events/s x about 500 B = **25 MB/s ≈ 2 TB/day**. I would append to **Kafka**, then load into a **columnar** analytics store such as ClickHouse or BigQuery. Running this on the order database would destroy its performance.\n\nI accept polyglot where access patterns differ sharply, but I resist adding a store without an owner who can operate it, and I avoid **dual writes** from the application, using CDC or an outbox so stores stay consistent.',
    followUps: [
      'How do you keep the search index consistent with the catalogue after a failed update?',
      'When would you move orders from a single Postgres instance to a sharded or distributed SQL database?',
    ],
    mistakes: [
      'Choosing NoSQL for orders because "it scales", giving up transactions you actually need.',
      'Writing to the database and the search index from application code in two separate calls.',
    ],
  },
  {
    id: 'iv-sd-shard-and-resharding',
    chapter: 'sd-data-storage',
    title: 'Shard a 20 TB user table and survive adding nodes',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 25,
    prompt:
      'Your single Postgres primary holds 20 TB of user activity (5 billion rows), is at 85% CPU on writes, and is approaching its disk limit. Writes are 20,000 per second and queries are almost always by user id. Design a sharding strategy, explain how you pick the shard key and the placement scheme, and how you add shards without a massive data reshuffle.',
    clarify: [
      'Are there queries that span users (global reports, joins across users)?',
      'Is the key distribution even, or do some users generate far more data (hot keys)?',
      'Can we tolerate a brief write pause during rebalancing?',
      'Do we need strong consistency across shards for any operation?',
    ],
    hints: [
      'Compare hash(user_id) mod N with range partitioning. What happens when N changes?',
      'Could you pre-split into many more logical shards than physical machines?',
    ],
    approach: [
      'Capacity: 20 TB over a node limit of about 2 TB suggests at least 10 shards today; with growth aim for around 16 physical nodes, each ~1.5 TB and ~1,250 writes/s.',
      'Shard key: `user_id`, since most queries are by user, so each request hits one shard. Avoid keys like created_at which create write hotspots.',
      'Naive `hash(id) mod N` forces about (N-1)/N of rows to move when N changes; avoid it.',
      'Use consistent hashing with virtual nodes, or better, a fixed number of logical shards (e.g. 1,024) mapped to physical nodes through a directory table; adding a node moves only some logical shards.',
      'Rebalance: copy a logical shard to the new node (snapshot plus replication stream), switch the routing entry, then drop the old copy.',
      'Handle cross-shard queries through scatter-gather or a separate analytics store; handle hot users by splitting their data or caching.',
      'Keep each shard replicated (primary plus replicas) for failover.',
    ],
    tradeoffs: [
      'Hash sharding — even distribution, but range scans and cross-user queries become scatter-gather.',
      'Range sharding — efficient range queries, but hotspots for monotonic keys and manual split management.',
      'Directory-based logical shards — flexible and cheap to rebalance, but adds a routing lookup that must be highly available and cached.',
    ],
    answer:
      'First the arithmetic. A node comfortably handles about **2 TB** and several thousand writes per second, so 20 TB and 20,000 writes/s means at least **10 shards**. I would plan for about **16 nodes**, each roughly 1.3 TB and **1,250 writes/s**, leaving headroom for growth.\n\n**Shard key**: `user_id`, since nearly every query is per user, so a request hits **one shard**. A time-based key would concentrate all current writes on one shard.\n\n**Placement**: `hash(user_id) mod N` is simple but changing N moves about **(N-1)/N** of the data, which is unacceptable. Instead I create a fixed number of **logical shards**, say **1,024**, assign `hash(user_id) mod 1024` to a logical shard, and map logical shards to physical nodes through a small **directory** (cached in the routers). With 16 nodes each holds 64 logical shards. To add a 17th node I move about 1/17 of the logical shards only. Consistent hashing with **virtual nodes** achieves the same effect.\n\n**Rebalancing a logical shard**: snapshot it to the new node, stream changes (logical replication) until caught up, briefly pause writes, flip the directory entry, then delete the old copy.\n\nCross-user queries become **scatter-gather** or are served from an analytics copy. A **hot user** needs special handling such as caching or splitting their data. Each shard has a primary plus replicas for failover.',
    followUps: [
      'How do you generate globally unique ids across shards?',
      'How would you run a transaction touching two users on different shards?',
    ],
    mistakes: [
      'Using mod N placement and then discovering that adding one node reshuffles nearly everything.',
      'Picking a shard key that does not match the dominant query, forcing scatter-gather on every request.',
    ],
  },

  // ───────────── sd-caching ─────────────
  {
    id: 'iv-sd-cache-strategy-product-page',
    chapter: 'sd-caching',
    title: 'Add caching to a slow product page',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'A product detail page takes 400 ms because each request runs several queries. The service handles 8,000 reads per second and 20 writes per second to products, and the catalogue is 5 million products. The database CPU is at 90%. Design the caching layers, pick a write strategy (cache-aside, write-through, write-behind), estimate the hit rate and memory, and decide how to invalidate.',
    clarify: [
      'How stale may a price or stock level be?',
      'Is the access pattern skewed, with a hot subset of products?',
      'Is personalised content on the page, or is it identical for everyone?',
      'How big is a cached product object?',
    ],
    hints: [
      'Cache what is identical for all users; fetch personalised parts separately.',
      'With 20 writes per second against 8,000 reads, which is cheaper: invalidating or updating?',
    ],
    approach: [
      'Layers: CDN or edge cache for the static page parts and images; application cache (Redis) for product objects; optional in-process cache for the hottest items.',
      'Estimate memory: 5M products x 5 KB = 25 GB for everything; with skew, caching the top 20% (about 1M items, 5 GB) may give a 90%+ hit rate, so size Redis for the full 25 GB if budget allows.',
      'Strategy: cache-aside (read-through): check cache, on miss load from DB and populate with a TTL.',
      'Effect on load: at 90% hit rate, DB reads drop from 8,000/s to about 800/s; at 95% to 400/s.',
      'Invalidation: on a product update, delete (or overwrite) the cache key after the DB commit; use a TTL (for example 5 minutes) as a safety net.',
      'Protect against stampedes on hot expiry with request coalescing and TTL jitter; keep price and stock either uncached or with a short TTL.',
    ],
    tradeoffs: [
      'Cache-aside — simple and resilient to cache failure, but a miss pays full latency and data can be stale until invalidated.',
      'Write-through — cache always fresh, but every write pays for two stores and fills the cache with never-read items.',
      'Write-behind — fastest writes, but risk of data loss if the cache dies before flushing; wrong for orders or prices.',
    ],
    answer:
      'I would use **layered caching**. A **CDN** serves images and cacheable page fragments. A **Redis** cluster caches product objects. For the very hottest items, a small **in-process** cache avoids even the network hop.\n\nFor the write strategy I choose **cache-aside**: on a read, check Redis; on a miss, query the database, populate Redis with a **TTL**, and return. Writes go to the database, then **delete** the cache key. At 20 writes/s against 8,000 reads/s, invalidation is cheap, and deleting is safer than updating because of races between concurrent writers.\n\n**Sizing**: 5M products x 5 KB ≈ **25 GB**, which fits in a small Redis cluster. Access is skewed (a hot minority gets most traffic), so even caching only the top 20%, about 5 GB, should reach a **90% hit rate**. Database reads then fall from 8,000/s to roughly **800/s**, and with 95% to about 400/s, so CPU drops from 90% to well under 20%.\n\nI would keep **price and stock** with a very short TTL, or fetch them separately, so shoppers do not see wrong values at checkout.\n\nRisks: a **stampede** when a hot key expires, handled with request coalescing and **TTL jitter**, and stale data if an invalidation is lost, so the TTL is the safety net. **Write-through** is an alternative if freshness matters more; **write-behind** I avoid for anything monetary.',
    followUps: [
      'What happens to the database when the entire cache is flushed or restarts cold?',
      'How would you handle requests for products that do not exist (cache penetration)?',
    ],
    mistakes: [
      'Caching personalised pages under a shared key and leaking one user’s data to another.',
      'Updating the cache and the database in the wrong order so a stale value overwrites a fresh one.',
    ],
  },
  {
    id: 'iv-sd-cache-stampede-hot-key',
    chapter: 'sd-caching',
    title: 'The cache expired and the database fell over',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 20,
    prompt:
      'During a flash sale, a single hot product key is read 50,000 times per second from Redis. Its 60-second TTL expired and within seconds the database CPU hit 100% and the site timed out. Hours later the same thing happened when a Redis node restarted. Explain what happened, then design mitigations for the hot-key stampede, the cold cache after restart, and the Redis node that gets all the traffic for one key.',
    clarify: [
      'How expensive is the query that rebuilds the value?',
      'How stale may the value be during the sale?',
      'Is the hot key set known in advance (for example a campaign)?',
      'Is Redis clustered, and how is the key mapped to a node?',
    ],
    hints: [
      'How many requests miss between expiry and the first successful refill?',
      'If only one request rebuilt the value, what would the others do?',
    ],
    approach: [
      'Explain the stampede: at expiry, every concurrent request misses and queries the DB; with a 200 ms rebuild at 50,000 req/s, about 10,000 identical queries hit at once.',
      'Request coalescing: use a per-key lock or single-flight so one request rebuilds while the others wait briefly or serve stale data.',
      'Stale-while-revalidate: store a soft TTL and a hard TTL; after the soft TTL one worker refreshes in the background while everyone keeps getting the old value.',
      'Avoid synchronised expiry: add random jitter to TTLs (for example 60 s ± 10%) and pre-warm or refresh known hot keys proactively before expiry.',
      'Cold start: warm the cache before taking traffic, use Redis persistence or replicas for failover, and ramp traffic gradually.',
      'Hot-key load on one node: replicate the key across several cache keys (`product:42#0..7`) and read randomly, or add a local in-process cache with a 1-2 s TTL.',
      'Protect the database with rate limits or a circuit breaker and negative caching for missing keys.',
    ],
    tradeoffs: [
      'Locking or single-flight — protects the DB, but waiting requests add latency and a lock holder crash needs a timeout.',
      'Serving stale data — keeps the site up, but users may briefly see outdated values.',
      'Key replication with a local cache — spreads hot-key load, but adds invalidation complexity and a short staleness window.',
    ],
    answer:
      'What happened is a **cache stampede** (thundering herd). When the key expired, all the in-flight and new requests found nothing and each ran the expensive rebuild query. At 50,000 req/s and a 200 ms rebuild, about **10,000 identical queries** hit the database before the first one refilled the cache. The Redis restart caused the same effect across **all** keys at once: a **cold cache**.\n\nMitigations, from the key level up:\n\n- **Single-flight / coalescing**: only one request per key acquires a short lock (`SET key:lock NX PX 2000`) and rebuilds; the others wait a few milliseconds or serve the **stale** value.\n- **Stale-while-revalidate**: store a soft expiry and a hard expiry. After the soft TTL, one background worker refreshes while everyone continues to read the old value, so the cache never appears empty.\n- **TTL jitter** so thousands of keys do not expire together, and **proactive refresh** of known hot keys before expiry.\n- **Cold start**: warm the cache from a snapshot or a hot-key list before routing traffic, use Redis replicas for failover instead of restarting empty, and ramp traffic up gradually.\n- **Hot node**: a single key at 50,000 req/s can saturate one Redis shard, so I split it into `product:42#0` to `#7` and read a random copy, and add a **local in-process cache** with a 1-2 second TTL.\n- Finally, protect the database with a **circuit breaker** and connection limits.',
    followUps: [
      'How do you invalidate a key that is replicated eight times?',
      'How would you prevent cache penetration from requests for non-existent ids?',
    ],
    mistakes: [
      'Simply increasing the TTL and ignoring the cold-start and hot-key problems.',
      'Using a lock with no timeout, so a crashed rebuilder blocks the key forever.',
    ],
  },

  // ───────────── sd-messaging ─────────────
  {
    id: 'iv-sd-queue-vs-kafka',
    chapter: 'sd-messaging',
    title: 'Queue or log? Choose the messaging backbone',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 15,
    prompt:
      'Two teams ask for messaging. Team A sends 300 order-confirmation emails per second as independent jobs that need retries and a dead-letter queue. Team B wants every user activity event (200,000 events per second) to be consumed by analytics, fraud detection and search indexing, each at its own pace, with the ability to replay the last 7 days. Which technology do you recommend for each, and why?',
    clarify: [
      'Does ordering matter, and if so within what scope (per user, per order)?',
      'How many independent consumers need the same message?',
      'Is replay needed, and for how long?',
      'What is the average message size?',
    ],
    hints: [
      'Does a consumed message disappear, or stay in the system?',
      'Who tracks progress: the broker or the consumer?',
    ],
    approach: [
      'Team A: a classic work queue (SQS, RabbitMQ) where each message is delivered to one worker and deleted after acknowledgement; built-in retries, visibility timeout and DLQ.',
      'Team B: a distributed log (Kafka) where messages are appended to partitions and retained; each consumer group tracks its own offset.',
      'Size Team B: 200,000/s x 1 KB = 200 MB/s ≈ 17 TB/day; 7 days ≈ 120 TB (x3 replication ≈ 360 TB), so size the cluster and consider compression.',
      'Partitioning: key by user id so a user’s events stay ordered; partitions bound consumer parallelism (for example 200 partitions allow up to 200 consumers per group).',
      'Delivery guarantees: at-least-once with idempotent consumers is the practical default.',
      'Operational note: Kafka is more complex to run; use a managed service if the team is small.',
    ],
    tradeoffs: [
      'Work queue — simple per-message ack, retries and DLQ, but a message goes to one consumer and cannot be replayed.',
      'Kafka log — fan-out to many groups and replay, but per-partition ordering only and higher operational complexity.',
      'Using Kafka for everything — one system to learn, but job-style retries and delays need extra design.',
    ],
    answer:
      'The core difference is what happens after a message is consumed. In a **queue**, the broker delivers each message to **one** worker and deletes it after the ack; the broker tracks progress. In a **log** such as Kafka, messages are **appended and retained**; each consumer group tracks its own **offset**, so many groups can read the same stream independently and can **replay**.\n\n**Team A**: 300 independent jobs per second needing retries, a delay and a dead-letter queue is a textbook **work queue**: SQS or RabbitMQ. Workers pull a job, process it, ack it; if the worker dies the **visibility timeout** returns the job; after N failures it goes to the **DLQ**.\n\n**Team B**: three consumers at their own pace plus a **7-day replay** points to **Kafka**. Sizing: 200,000/s x 1 KB = **200 MB/s ≈ 17 TB/day**, so 7 days is about **120 TB**, and about **360 TB** with 3x replication, so I would compress and check cost. I partition by **user id** to keep per-user order, with a partition count (for example 200) that caps consumer parallelism.\n\nDelivery is **at-least-once**, so every consumer must be **idempotent**. If Team B’s team is small, I would use a managed Kafka rather than operate it themselves.',
    followUps: [
      'What happens to ordering when you increase the number of partitions?',
      'How would you handle a poison message that always crashes the consumer?',
    ],
    mistakes: [
      'Recommending Kafka for a simple job queue and ignoring per-message retry and delay needs.',
      'Assuming ordering across all partitions instead of within a partition.',
    ],
  },
  {
    id: 'iv-sd-exactly-once-payment-events',
    chapter: 'sd-messaging',
    title: 'Process payment events without double-charging',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 25,
    prompt:
      'A consumer reads "charge customer" events from Kafka and calls a payment provider, then writes the result to a database. Brokers redeliver messages after consumer crashes, rebalances or timeouts. At 2,000 events per second, a few duplicates are inevitable. Explain why exactly-once delivery is a myth, then design the pipeline so each payment is applied exactly once in effect, including the dual-write problem between the database and the event stream.',
    clarify: [
      'Does the payment provider support idempotency keys?',
      'Does event order matter per customer or per order?',
      'What is the maximum acceptable delay before a payment is processed?',
      'Do downstream services also consume the results?',
    ],
    hints: [
      'What if the consumer crashes after charging but before committing the offset?',
      'Can you make the operation safe to repeat rather than prevent repetition?',
    ],
    approach: [
      'Delivery reality: networks fail between any two steps, so choose at-most-once (may lose) or at-least-once (may duplicate); production systems use at-least-once.',
      'Make processing idempotent: every event carries a unique `event_id` (or a payment id); the consumer inserts it into a `processed_events` table with a unique constraint in the same DB transaction as the business change.',
      'Pass the idempotency key to the provider (`Idempotency-Key: payment_id`) so a retried call returns the original result.',
      'Commit the Kafka offset only after the transaction commits; a crash in between just causes a safe replay.',
      'Dual-write problem: use the transactional outbox, writing the state change and the outgoing event in one DB transaction, then a relay (or CDC) publishes the outbox rows to Kafka.',
      'Partition by payment or customer id for ordering; add a DLQ for poison events and alert on lag.',
      'Kafka transactions (exactly-once semantics) cover consume-transform-produce inside Kafka, but do not extend to external systems like the provider.',
    ],
    tradeoffs: [
      'Idempotent consumer with a dedupe table — simple and robust, but the table grows and needs a retention window.',
      'Kafka transactions — atomic within Kafka, but cannot protect the external payment call.',
      'Outbox with a relay — reliable and consistent, but adds latency and an extra process to operate.',
    ],
    answer:
      'True **exactly-once delivery** is impossible in a distributed system, because any step can fail after the work is done but before the acknowledgement. For example, the consumer charges the card and crashes before committing its offset, so the broker redelivers. We can only choose **at-most-once** (risk of loss) or **at-least-once** (risk of duplicates). For money I use at-least-once and make the **effect** exactly-once through **idempotency**.\n\nPipeline:\n\n- Each event has a stable `payment_id`. The consumer calls the provider with `Idempotency-Key: payment_id`, so a repeated call returns the first result instead of charging again.\n- In one database **transaction**, it inserts `payment_id` into a `processed_events` table (unique constraint) and writes the payment result. If the insert fails on the constraint, it is a duplicate, so it skips.\n- It **commits the Kafka offset only after** the transaction commits. A crash in between just replays safely.\n\nThe **dual-write problem**: writing to the DB and publishing "payment completed" to Kafka are two systems and can diverge. I use the **transactional outbox**: write the event to an `outbox` table in the same transaction, and a relay (or CDC such as Debezium) publishes it to Kafka at-least-once, with downstream consumers also idempotent.\n\nKafka’s **transactions** give exactly-once inside Kafka only; they cannot cover the external provider call. I partition by customer for ordering, add a **DLQ** for poison events, and alert on consumer lag.',
    followUps: [
      'How long must you retain the dedupe records, and how do you bound the table?',
      'What if the provider call times out and you do not know if it succeeded?',
    ],
    mistakes: [
      'Claiming Kafka exactly-once makes the whole payment flow exactly-once.',
      'Committing the offset before the work is durably done, losing payments on a crash.',
    ],
  },

  // ───────────── sd-distributed ─────────────
  {
    id: 'iv-sd-cap-choice-shopping-cart-vs-bank',
    chapter: 'sd-distributed',
    title: 'CAP and quorums: bank balance versus shopping cart',
    kind: 'conceptual',
    difficulty: 'Advanced',
    minutes: 18,
    prompt:
      'A network partition splits your replicated database in two. For a bank account balance and for a shopping cart, what should the system do? Explain CAP properly (what does partition tolerance mean?), then explain how quorum settings `N`, `R`, `W` give you tunable behaviour, with a concrete configuration for each case and how conflicts are resolved if you choose availability.',
    clarify: [
      'Is a stale read acceptable for each case, and for how long?',
      'Are writes mostly single-user or concurrent from several places?',
      'How many replicas and regions are involved?',
    ],
    hints: [
      'Partitions will happen; the real choice is what to give up while one is in progress.',
      'If R + W > N, what do the read set and write set always share?',
    ],
    approach: [
      'CAP: during a network partition you must choose between consistency (reject or block some requests) and availability (answer, maybe with stale data); partition tolerance is not optional in a distributed system.',
      'Bank balance: choose CP: the minority side refuses writes and reads rather than risk a double spend; use consensus or a single leader with synchronous replication.',
      'Shopping cart: choose AP: accept writes on both sides, merge later; losing an add-to-cart is worse than briefly showing a stale cart.',
      'Quorums: with N = 3 replicas, W = 2 and R = 2 gives R + W > N, so every read overlaps the latest successful write (strong consistency, tolerates one failure).',
      'AP tuning: W = 1, R = 1 maximises availability and speed but allows stale reads.',
      'Conflict resolution for AP: last-write-wins (simple, can lose data), vector clocks, or CRDTs; for a cart, merge by union of items.',
      'Mention PACELC: even without a partition there is a latency versus consistency trade-off.',
    ],
    tradeoffs: [
      'CP (quorum or consensus) — correctness for balances, but some requests fail or block during a partition.',
      'AP with eventual consistency — always answers, but clients may see stale or conflicting data that must be merged.',
      'Last-write-wins — trivial to implement, but silently drops concurrent updates.',
    ],
    answer:
      '**CAP** says that when a **network partition** occurs, a replicated system must choose between **consistency** (every read sees the latest write, so some requests must fail or wait) and **availability** (every request gets an answer, possibly stale). Partitions are a fact of life in distributed systems, so **P** is not optional; the choice is C versus A *during* a partition.\n\n**Bank balance**: I choose **CP**. If two sides of a partition both accept withdrawals, the account could be overdrawn twice. So only the side with a **majority** keeps accepting writes (via a leader with consensus such as Raft); the minority returns errors. A refused transaction is better than a wrong balance.\n\n**Shopping cart**: I choose **AP**. Refusing to add an item loses sales, while a temporarily stale cart is harmless. Both sides accept writes, and when the partition heals I **merge**.\n\n**Quorums**: with `N = 3` replicas, choosing `W = 2` and `R = 2` gives `R + W > N`, so every read set overlaps the latest write set and sees it; it tolerates one node failure. Setting `W = 1, R = 1` is faster and always available but can read stale data.\n\nFor AP conflicts, last-write-wins is simple but can drop updates; **vector clocks** detect concurrent writes, and **CRDTs** merge automatically. For a cart, I take the **union** of items. Even without partitions there is a **latency versus consistency** trade-off (PACELC).',
    followUps: [
      'Why does R + W > N still not guarantee linearizability in some Dynamo-style systems?',
      'How does Raft ensure only one leader can commit writes in a partition?',
    ],
    mistakes: [
      'Saying "pick two of three" as if partition tolerance were optional.',
      'Using last-write-wins for a cart and silently deleting items added concurrently.',
    ],
  },
  {
    id: 'iv-sd-saga-order-workflow',
    chapter: 'sd-distributed',
    title: 'Distributed order workflow with a saga and a rate limit',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 30,
    prompt:
      'Placing an order touches three services with separate databases: Inventory (reserve stock), Payment (charge the card) and Shipping (create a shipment). A two-phase commit across them is unacceptable. Design the workflow so that a failure at any step leaves the system consistent, and explain choreography versus orchestration. Also, the public order API must limit each customer to 10 orders per minute across 8 gateway instances; describe how you would enforce that limit.',
    clarify: [
      'Can each step be undone with a compensating action (release stock, refund)?',
      'Are steps required to be strictly sequential?',
      'What is the acceptable end-to-end latency, and may confirmation be asynchronous?',
      'Is the rate limit strict or approximate?',
    ],
    hints: [
      'If payment fails after stock was reserved, what must happen to the reservation?',
      'For a distributed rate limit, where can the shared counter live?',
    ],
    approach: [
      'Why not 2PC: it holds locks across services, blocks on coordinator failure and couples availability; use a saga of local transactions with compensations.',
      'Saga steps: 1) Inventory reserves stock, 2) Payment charges, 3) Shipping creates shipment; compensations: release stock, refund, cancel shipment.',
      'Choreography: services publish events and react to each other; simple for 3 steps, but the flow is implicit and hard to trace as it grows.',
      'Orchestration: a coordinator (workflow engine, for example Temporal or Step Functions) calls each step and on failure runs compensations in reverse; clearer state and retries.',
      'Make every step and compensation idempotent with an order id, persist saga state, and use the outbox pattern to publish events reliably. Handle semantic issues: the order shows as PENDING until all steps complete; a failed refund goes to retry and then human review.',
      'Rate limit: token bucket in Redis keyed by customer, atomic via a Lua script (or `INCR` with `EXPIRE` for a fixed window); returns `429` with `Retry-After`.',
      'Fall back to a local approximate limit (limit / 8 per instance) if Redis is down, trading precision for availability.',
    ],
    tradeoffs: [
      'Orchestration — explicit flow and easy monitoring, but a central component that must itself be reliable.',
      'Choreography — loosely coupled and no central point, but control flow is scattered and cycles are easy to introduce.',
      'Centralised Redis counter — accurate global limit, but adds a network hop and a dependency on Redis.',
    ],
    answer:
      'A **two-phase commit** would hold locks across three databases and block if the coordinator dies, so I use a **saga**: a sequence of **local transactions**, each with a **compensating action**.\n\nFlow: **1)** Inventory reserves stock; **2)** Payment charges the card; **3)** Shipping creates a shipment. If step 2 fails, run the compensation for step 1 (**release stock**); if step 3 fails, **refund** and release stock. Compensations run in reverse order.\n\nI would use **orchestration**: a workflow engine (Temporal, AWS Step Functions) stores the saga state, calls each step, retries transient failures and triggers compensations. With only three steps **choreography** (services reacting to each other’s events) also works, but as the flow grows nobody can see the whole picture. Either way, every step and compensation is **idempotent**, keyed by the `order_id`, and events are published with the **outbox** pattern. The order stays `PENDING` until the saga completes, then becomes `CONFIRMED` or `CANCELLED`; a refund that keeps failing goes to a retry queue and then manual review.\n\n**Rate limit** of 10 orders per minute per customer across 8 gateways: I keep a **token bucket** in **Redis** keyed `rate:order:{customerId}`, updated atomically in a **Lua script** so concurrent gateways cannot race. Over the limit returns **429** with `Retry-After`. If Redis is unavailable I fail open to a local approximate limit (about 10/8 per instance) rather than blocking all orders.',
    followUps: [
      'What happens if the orchestrator crashes in the middle of a saga?',
      'How do you handle a payment that succeeded but whose response was lost?',
    ],
    mistakes: [
      'Skipping compensations, or compensations that are not idempotent and fail on retry.',
      'Implementing the rate limit with a read-then-write in application code, which races across gateways.',
    ],
  },

  // ───────────── sd-reliability ─────────────
  {
    id: 'iv-sd-retry-storm-circuit-breaker',
    chapter: 'sd-reliability',
    title: 'A slow dependency took the whole platform down',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 20,
    prompt:
      'Service A calls Service B, which slowed from 50 ms to 20 seconds after a bad deploy. Service A has 200 threads per instance and retries failed calls three times. Within minutes A, and everything calling A, was down, even though B was only partly degraded. Explain the failure chain and design the protections: timeouts, retries, circuit breaker, bulkheads, load shedding.',
    clarify: [
      'Are the calls to B idempotent, so retries are safe?',
      'What is B’s normal latency and what is the user-facing latency budget?',
      'Is there a fallback or cached result when B is unavailable?',
    ],
    hints: [
      'What happens to a thread waiting 20 seconds, and how many can A afford?',
      'What do three retries do to the load on an already struggling B?',
    ],
    approach: [
      'Failure chain: slow B ties up A’s threads (200 / 20 s = 10 requests per second capacity); queues grow; A times out its own callers, who retry, amplifying load (a retry storm).',
      'Timeouts everywhere: set a timeout near B’s p99 (for example 300 ms), and propagate a deadline so total work never exceeds the caller’s budget.',
      'Retries: only for idempotent calls, limited to 1-2 attempts, with exponential backoff and jitter, plus a retry budget (retries at most 10% of traffic).',
      'Circuit breaker: after a failure-rate threshold the breaker opens and fails fast; after a cool-down, half-open lets a few probe requests through.',
      'Bulkheads: separate thread or connection pools per dependency so B cannot consume all of A’s capacity.',
      'Fallback and load shedding: serve cached or degraded responses; reject low-priority requests early when queues grow.',
      'Observe: alert on latency percentiles and saturation, not only errors; test with chaos experiments.',
    ],
    tradeoffs: [
      'Aggressive timeouts — fail fast and protect resources, but may cut off requests that would have succeeded.',
      'Retries — mask transient errors, but multiply load during an outage unless budgeted and jittered.',
      'Circuit breaker — protects both sides and speeds recovery, but can mask a recovering service if thresholds are tuned badly.',
    ],
    answer:
      'The failure chain is a classic **cascading failure**. B slowed to 20 s, so each of A’s threads blocked for 20 s. With 200 threads, A’s capacity collapsed to about **10 requests per second** (200 / 20). Requests queued, A’s own callers timed out and **retried**, and A’s own retries to B tripled the load on B, a **retry storm**. A went down although B was only degraded.\n\nProtections, layered:\n\n- **Timeouts** on every remote call, set near B’s p99 (say **300 ms**), plus a propagated **deadline** so no step works on a request the user already gave up on.\n- **Retries** only for **idempotent** calls, at most 1-2, with **exponential backoff and jitter**, and a **retry budget** (for example retries capped at 10% of request volume).\n- **Circuit breaker**: when the error or timeout rate passes a threshold the breaker **opens** and calls fail immediately; after a cool-down it goes **half-open**, letting a few probes through to test recovery.\n- **Bulkheads**: a separate thread or connection pool per dependency, so a slow B can only exhaust its own pool.\n- **Fallbacks and load shedding**: return cached or default data, and reject low-priority requests early (`503`) when queues build up, rather than slowing everyone.\n\nI would alert on **latency percentiles and saturation**, not just error rate, and rehearse this with **chaos experiments**.',
    followUps: [
      'How do you choose the circuit breaker threshold and cool-down?',
      'How would you prevent clients from synchronising their retries?',
    ],
    mistakes: [
      'Adding more retries as the fix, which makes the overload worse.',
      'Using one shared thread pool for all downstream calls.',
    ],
  },
  {
    id: 'iv-sd-multi-region-dr-slo',
    chapter: 'sd-reliability',
    title: 'Multi-region disaster recovery with explicit RPO and RTO',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 30,
    prompt:
      'A SaaS company serving 5 million users from one cloud region has agreed a 99.95% availability SLO. After a regional outage that lasted 4 hours, leadership wants a disaster-recovery plan with RTO of 15 minutes and RPO of under 1 minute. Compare the DR strategies, pick one, design data replication and failover, estimate the error budget, and explain how you would test it.',
    clarify: [
      'Which data is critical and how fast does it change (write rate, data volume)?',
      'Is active-active acceptable, or must one region be the single writer?',
      'What is the budget: is a standby region at 20% or 100% capacity affordable?',
      'Are there data residency rules that restrict region choice?',
    ],
    hints: [
      'Compute the monthly error budget of 99.95% and compare it with the 4-hour outage.',
      'RPO is about data replication; RTO is about how fast traffic can move.',
    ],
    approach: [
      'Error budget: 0.05% of a 30-day month (43,200 minutes) ≈ 21.6 minutes; a 4-hour outage consumed more than 11 months of budget.',
      'Strategies: backup and restore (hours RTO), pilot light, warm standby (minutes RTO), active-active (near zero RTO, highest cost and complexity).',
      'Pick warm standby for the compute tier plus continuous cross-region replication, which fits RTO 15 minutes; sync replication across regions adds latency, so use async replication and accept RPO of seconds.',
      'Data: managed database cross-region replica or log shipping (RPO seconds); object storage with cross-region replication; replicate queues or rebuild from the database.',
      'Failover: health checks plus DNS or global load balancer with low TTL (30-60 s), infrastructure as code so the standby scales up automatically, and a promote-replica runbook that is automated and gated.',
      'Avoid split-brain: fence the old primary and require a single decision point to promote. Test: quarterly game days that actually fail over, measure real RTO and RPO, and restore from backups regularly.',
      'Define SLIs (successful requests, latency) per journey and set burn-rate alerts rather than only threshold alerts.',
    ],
    tradeoffs: [
      'Warm standby — meets a 15-minute RTO at moderate cost, but needs a fast scale-up and a practised runbook.',
      'Active-active — near-zero downtime, but requires conflict handling or data partitioning by region and roughly double cost.',
      'Async replication — low write latency and good RPO of seconds, but a failover can lose the last few seconds of writes.',
    ],
    answer:
      'Start with the **error budget**: 99.95% over 30 days allows about **21.6 minutes** of downtime. A 4-hour outage consumed roughly 11 months of budget, so the plan is justified.\n\nDR options, cheapest to most expensive: **backup and restore** (RTO in hours), **pilot light** (data replicated, compute off), **warm standby** (a scaled-down live copy), and **active-active**. An **RTO of 15 minutes** rules out backup and restore, and **RPO under a minute** requires continuous replication. I would choose **warm standby** in a second region: it meets the targets at moderate cost, and active-active can come later for the largest-revenue paths.\n\n**Data**: cross-region **asynchronous** replication of the database (replication lag typically seconds, so RPO is about **seconds**); synchronous cross-region commits would add tens of milliseconds to every write. Object storage uses cross-region replication; the standby holds all infrastructure as code.\n\n**Failover**: a global load balancer or DNS with a **60 s TTL** and health checks shifts traffic; automation scales the standby up and **promotes** the replica. I **fence** the old primary to avoid **split-brain**.\n\n**Testing** is what makes it real: scheduled **game days** where we actually fail over, measure the achieved RTO and RPO, and test restores. I would also set **burn-rate alerts** on the SLO so we react to budget consumption early.',
    followUps: [
      'How do you fail back to the original region without data loss?',
      'What parts of the system are hardest to make active-active?',
    ],
    mistakes: [
      'Having a DR plan that has never been executed, so the real RTO is unknown.',
      'Confusing RPO (data loss window) with RTO (time to restore service).',
    ],
  },

  // ───────────── sd-case-studies ─────────────
  {
    id: 'iv-sd-url-shortener',
    chapter: 'sd-case-studies',
    title: 'Design a URL shortener (bit.ly style)',
    kind: 'design',
    difficulty: 'Intermediate',
    minutes: 35,
    prompt:
      'Design a URL shortening service. Users create short links for long URLs and anyone who visits a short link is redirected. Assume 100 million new URLs per month, a read to write ratio of 100:1, links kept for 5 years by default, and redirects must complete in under 100 ms at p99. Walk through requirements, estimation, API, data model, architecture, a deep dive on key generation, and bottlenecks.',
    clarify: [
      'Can users choose custom aliases, and do links expire?',
      'Do we need click analytics, and must they be real time?',
      'Is the same long URL always mapped to the same short code?',
      'What is the availability target and may redirects be briefly stale?',
      'Do we need to block malicious URLs?',
    ],
    hints: [
      'Estimate QPS and storage first; how long must the short code be to hold the total number of URLs?',
      'How do you generate unique codes across many servers without collisions?',
      'The redirect path is far hotter than creation. What does that suggest?',
    ],
    approach: [
      'Requirements: create, redirect (HTTP 301 or 302), optional custom alias and expiry, analytics; highly available reads, low latency.',
      'Estimate: writes 100M / (30 x 86,400) ≈ 40/s; reads 100x ≈ 4,000/s average, peak about 12,000/s; total URLs over 5 years = 100M x 60 = 6 billion; at ~500 B per record that is ≈ 3 TB.',
      'Code length: base62 with 7 characters gives 62^7 ≈ 3.5 trillion combinations, far more than 6 billion. API: `POST /v1/urls {longUrl, alias?, ttl?}` returns `{shortUrl}`; `GET /{code}` returns a 301/302 redirect with `Location`.',
      'Data model: table `urls(code PK, long_url, user_id, created_at, expires_at)`; key-value or wide-column store, partitioned by code; lookups are only by key.',
      'Architecture: clients to CDN/LB to stateless app servers, with a Redis cache in front of the store; async click events to Kafka then analytics store.',
      'Key generation deep dive: (a) counter-based, with a distributed ID service handing out ranges (for example 1M ids per app server) then base62 encoding; unique and no collisions, but predictable; (b) random 7-char code with collision check and retry; (c) hash of URL truncated, which needs collision handling.',
      'Bottlenecks: hot links (cache and CDN), cache hit rate (a Pareto distribution, 20% of links get 80% of traffic), analytics write volume (batch via a queue), abuse (rate limits, malware checks).',
    ],
    tradeoffs: [
      '301 versus 302 — 301 is cached by browsers and reduces load, but you lose click counts; 302 keeps every hit visible, but costs more traffic.',
      'Counter ranges versus random codes — ranges are collision-free and fast, but predictable; random is non-guessable, but needs collision checks.',
      'Key-value NoSQL versus SQL — NoSQL scales key lookups horizontally, but SQL offers easier ad hoc queries for the small 3 TB scale.',
    ],
    answer:
      '**Requirements**: create short links, redirect with p99 under 100 ms, optional custom alias and expiry, basic click analytics. Redirects must be highly available; creation can be slightly slower.\n\n**Estimation**: 100M writes/month ≈ **40 writes/s**. At 100:1, reads are about **4,000/s**, peaking near **12,000/s**. Over 5 years that is 100M x 60 = **6 billion** URLs; at about 500 bytes each, **≈ 3 TB**, which is small. A **7-character base62** code gives 62^7 ≈ **3.5 trillion** combinations, plenty.\n\n**API**: `POST /v1/urls` with `{longUrl, alias?, ttl?}` returns the short URL; `GET /{code}` answers **302** (or 301) with a `Location` header.\n\n**Data model**: `urls(code PK, long_url, user_id, created_at, expires_at)` in a key-value store (DynamoDB or Cassandra), partitioned by `code`, since the only read is a lookup by code.\n\n**Architecture**: DNS to **CDN**/load balancer to **stateless** app servers; a **Redis** cache in front of the store (20% of links draw about 80% of traffic, so a few GB gives a very high hit rate); a click event goes to **Kafka** and is aggregated into an analytics store asynchronously, so the redirect path never waits on it.\n\n**Deep dive, key generation**: a **range-based ID service** hands each app server a block of, say, 1M sequential ids; the server base62-encodes them locally, so there are no collisions and no per-request coordination. The weakness is predictability, so I can scramble ids with a reversible permutation. The alternative, **random codes with a uniqueness check**, avoids guessability but costs a read per create.\n\n**Trade-offs and bottlenecks**: **301 versus 302** (301 reduces load as browsers cache it, but hides clicks); hot links absorbed by cache and CDN; abuse handled by rate limits and URL reputation checks; expired links removed lazily on read plus a background sweep; multi-region read replicas for availability.',
    followUps: [
      'How would you support analytics such as clicks per country per day at 12,000 redirects per second?',
      'How would you prevent the same long URL from being shortened repeatedly if you wanted deduplication?',
    ],
    mistakes: [
      'Skipping the estimates and picking a sharded, over-engineered store for only 3 TB.',
      'Putting synchronous analytics writes on the redirect path.',
    ],
  },
  {
    id: 'iv-sd-chat-system',
    chapter: 'sd-case-studies',
    title: 'Design a chat system (1:1 and group messaging)',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 45,
    prompt:
      'Design a messaging service like WhatsApp or Slack supporting 1:1 and group chats (up to 500 members), delivery and read receipts, online presence, offline delivery and message history. Assume 100 million daily active users, each sending 40 messages per day, average message 200 bytes, and history kept for 5 years. Cover requirements, estimation, API and protocol, data model, architecture, ordering and delivery guarantees, a deep dive on fan-out and connections, and bottlenecks.',
    clarify: [
      'Is end-to-end encryption required?',
      'Do we need media attachments, or only text in scope?',
      'What ordering guarantee is required (per conversation)?',
      'How long must offline messages be retained, and do we support multiple devices per user?',
      'What delivery latency is expected for online users?',
    ],
    hints: [
      'Start with QPS and storage; the number of concurrent connections is the unusual constraint.',
      'How does a server push a message to a client that is connected to a different server?',
      'Think about how to order messages inside one conversation.',
    ],
    approach: [
      'Requirements: low-latency delivery, per-conversation ordering, at-least-once delivery with dedupe, offline storage, history, presence, groups up to 500.',
      'Estimate: 100M x 40 = 4 billion messages/day ≈ 46,000/s average, peak about 150,000/s; storage 4B x 200 B = 800 GB/day ≈ 290 TB/year ≈ 1.5 PB over 5 years before replication. Connections: assume 30% concurrently online = 30M persistent WebSocket connections; at about 100,000 connections per server that is about 300 gateway servers.',
      'Protocol and API: WebSocket for send and receive (`send {convId, clientMsgId, body}`), HTTP for history `GET /conversations/{id}/messages?before=cursor`, push notifications (APNs/FCM) for offline devices.',
      'Data model: messages in a wide-column store (Cassandra) with partition key `conversation_id` and clustering key `message_id` (time-ordered, for example a snowflake id); conversations and membership in a relational or KV store.',
      'Flow: sender to gateway to chat service, which assigns the sequence id, persists, then routes: a presence/connection registry (Redis: user -> gateway) finds the recipient’s gateway; offline users get a push and fetch on reconnect.',
      'Fan-out: for groups, the chat service writes one message and fans out delivery to each member’s inbox or connection (fan-out on write for groups ≤ 500). Reliability: client sends `clientMsgId` for idempotent retries, server acks, receiver acks; unacked messages are redelivered; per-conversation ordering via sequence numbers from the conversation’s partition.',
      'Bottlenecks and trade-offs: connection servers are stateful (use consistent hashing, graceful drain), presence storms (heartbeat batching and lazy presence), hot large groups, multi-region latency.',
    ],
    tradeoffs: [
      'WebSocket versus long polling — WebSocket is efficient and low latency, but ties up connections and needs sticky routing and a registry; polling is simpler but wasteful.',
      'Fan-out on write for groups — fast reads and simple delivery, but costly for very large groups (500 members means 500 writes); fan-out on read suits huge channels.',
      'Wide-column store by conversation — scales writes and keeps a conversation contiguous, but cross-conversation queries and search need a separate index.',
    ],
    answer:
      '**Requirements**: 1:1 and group chat (≤ 500), low-latency delivery, **ordering within a conversation**, at-least-once delivery with dedupe, offline delivery, history, presence.\n\n**Estimation**: 100M x 40 = **4 billion messages/day ≈ 46,000/s**, peaking near **150,000/s**. Storage: 4B x 200 B = **800 GB/day ≈ 290 TB/year**, so about **1.5 PB** over five years (more with replication). Concurrency: if 30% are online, that is **30M WebSocket connections**; at about 100,000 per server, roughly **300 gateway servers**.\n\n**Protocol and API**: clients keep a **WebSocket** to a gateway and send `{convId, clientMsgId, body}`; history is HTTP `GET /conversations/{id}/messages?before=cursor`; offline devices get **APNs/FCM** pushes.\n\n**Data model**: messages in **Cassandra**, partition key `conversation_id`, clustering key `message_id` (a time-ordered snowflake), so a conversation’s messages are stored contiguously and paged efficiently. Users, conversations and membership live in a smaller relational/KV store.\n\n**Flow**: the sender’s gateway forwards to the **chat service**, which assigns the next **sequence number** for the conversation, persists the message, and acks the sender. It looks up each recipient’s gateway in a **connection registry** (Redis: `user -> gateway`) and pushes the message; if the user is offline it sends a push notification and the message waits in storage until reconnect, when the client syncs from its **last seen id**.\n\n**Deep dive, groups**: for groups of up to 500, **fan-out on write** (one message, up to 500 deliveries) is acceptable; for huge channels I would switch to fan-out on read.\n\n**Reliability**: clients retry with the same `clientMsgId` so the server **dedupes**; recipients ack and unacked messages are redelivered; receipts are small messages in the same path.\n\n**Bottlenecks**: stateful gateways (graceful drain on deploy, reconnect storms with jittered backoff), presence traffic (heartbeat batching, show presence lazily), hot groups, and cross-region latency (route users to the nearest region).',
    followUps: [
      'How would you add end-to-end encryption and what does it break (server-side search, multi-device history)?',
      'How do you keep message order consistent if two users send at nearly the same moment?',
    ],
    mistakes: [
      'Forgetting that WebSocket servers are stateful and need a registry to route messages across servers.',
      'Ordering messages by client timestamps instead of a server-assigned sequence.',
    ],
  },
  {
    id: 'iv-sd-rate-limiter',
    chapter: 'sd-case-studies',
    title: 'Design a distributed rate limiter',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 35,
    prompt:
      'Design a rate limiting service for a public API gateway that handles 200,000 requests per second across 50 gateway instances. Each API key has a limit such as 1,000 requests per minute, different tiers have different limits, and the limiter must add under 2 ms and must not become a single point of failure. Cover requirements, algorithm choice, estimation, API, data model, architecture, race conditions and failure modes.',
    clarify: [
      'Is the limit per API key, per IP, per endpoint, or all of these?',
      'Must the limit be exact or may it be approximate by a few percent?',
      'What should happen if the limiter itself is down: fail open or closed?',
      'Do rules change dynamically and how quickly must changes apply?',
    ],
    hints: [
      'Compare a fixed window counter with a sliding window and a token bucket on boundary bursts.',
      'Two gateways read the counter at the same time. What goes wrong without atomicity?',
    ],
    approach: [
      'Requirements: low latency overhead, accurate enough limits, per-key rules by tier, clear 429 responses, highly available.',
      'Algorithms: fixed window (simple, but allows 2x bursts at window edges), sliding window log (exact, memory heavy), sliding window counter (approximation, cheap), token bucket (allows controlled bursts, smooth refill).',
      'Choose token bucket: state per key is two values (tokens, last refill timestamp). Estimate: 10M active keys x ~50 B ≈ 500 MB, which fits easily in Redis; 200,000 checks/s is well within a small Redis cluster (about 100,000 ops/s per node), so 4-8 shards.',
      'Placement: a middleware in the gateway calling Redis; shard by API key with consistent hashing; rules cached locally from a config store.',
      'Atomicity: a Lua script performs read, refill calculation and decrement in one step, avoiding races across gateways. Response: `429 Too Many Requests` with `Retry-After`, `X-RateLimit-Limit` and `X-RateLimit-Remaining` headers.',
      'Failure modes: if Redis is unreachable, fail open with a local per-instance limit (limit / 50) so protection stays approximate; use replicas for failover.',
      'Optimisation: local token pre-fetching or batch syncing for very hot keys, trading accuracy for fewer network calls.',
    ],
    tradeoffs: [
      'Central Redis counters — accurate global limits, but add a network hop and a dependency.',
      'Local per-instance limits — no extra latency or dependency, but inaccurate when traffic is unevenly balanced.',
      'Fixed window versus token bucket — fixed window is trivial, but a client can send 2x the limit across a boundary; token bucket is slightly more state but smoother.',
    ],
    answer:
      '**Requirements**: enforce per-key limits by tier at the gateway, add under 2 ms, return clear `429` responses, and keep working if the limiter degrades.\n\n**Algorithm**: a **fixed window** counter is trivial but allows a burst of twice the limit across a window boundary. A **sliding window log** is exact but stores every timestamp. A **sliding window counter** approximates cheaply. I would choose the **token bucket**: each key has a bucket with capacity equal to its burst allowance that refills at the limit rate (1,000/min ≈ 16.7 tokens/s); each request takes a token or is rejected. State per key is just `(tokens, lastRefillTime)`.\n\n**Estimation**: 10M active keys x about 50 B = **500 MB**, small. 200,000 checks/s at about 100,000 ops/s per Redis node means **4-8 shards** with headroom; sharding is by API key via consistent hashing.\n\n**Architecture**: a gateway middleware loads rules (tiers, limits) from a config service and caches them locally, then calls Redis. To avoid a race where two gateways read and both allow, the check runs as a single **Lua script**: read tokens and timestamp, compute refill, decrement if available, write back, return allowed and remaining, all **atomically**. The response includes `X-RateLimit-Remaining` and, on rejection, `429` with `Retry-After`.\n\n**Failure modes**: Redis nodes have replicas for failover. If Redis is unreachable, I **fail open** to a local limiter at roughly `limit / 50` per gateway, since blocking all traffic would be worse than a brief loose limit; for sensitive endpoints such as login I would fail closed.\n\n**Bottlenecks**: very hot keys can overload one shard, so gateways take **batches of tokens** locally and sync periodically, trading some accuracy for fewer calls. I would also add per-IP limits for unauthenticated traffic and metrics on rejected requests.',
    followUps: [
      'How would you implement a limit that spans multiple regions?',
      'How do you protect the limiter itself from a flood of requests with random keys?',
    ],
    mistakes: [
      'Implementing check-then-increment as two Redis calls, allowing races.',
      'Defaulting to fail-closed for all traffic so a limiter outage becomes a full outage.',
    ],
  },
  {
    id: 'iv-sd-notification-system',
    chapter: 'sd-case-studies',
    title: 'Design a notification system (push, SMS, email)',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 40,
    prompt:
      'Design a notification platform used by dozens of internal services to send push, SMS and email notifications. Peak load is 50,000 notifications per second during campaigns, with a daily total of about 500 million. Users have preferences and quiet hours, notifications must not be sent twice, critical ones (such as OTP codes) must arrive within seconds, and providers (APNs, FCM, Twilio, an email gateway) rate-limit and fail. Cover requirements, estimation, API, data model, architecture, reliability and trade-offs.',
    clarify: [
      'What are the priority classes (OTP, transactional, marketing) and their latency targets?',
      'Can users opt out per channel or topic, and must opt-outs apply immediately?',
      'Do we need templating and localisation?',
      'Do we need delivery tracking (delivered, opened) and analytics?',
    ],
    hints: [
      'Different priorities should not wait in the same queue behind a marketing campaign.',
      'Providers fail and throttle. What do you do with notifications you cannot deliver yet?',
    ],
    approach: [
      'Requirements: multi-channel, priority classes, user preferences and quiet hours, deduplication, retries, tracking, at-least-once delivery with idempotency.',
      'Estimate: 500M/day ≈ 5,800/s average vs 50,000/s peak (about 9x), so the system must absorb bursts with queues; payload ~1 KB means 50 MB/s at peak; storing 30 days of logs is 500M x 30 x 200 B ≈ 3 TB.',
      'API: `POST /v1/notifications {userId, template, params, channels?, priority, idempotencyKey}`; returns `202 Accepted` with an id; `GET /v1/notifications/{id}` for status.',
      'Data model: `preferences(user_id, channel, topic, opted_in, quiet_hours)`, `devices(user_id, token, platform)`, `templates`, and `notification_log(id, user_id, channel, status, attempts, timestamps)` in a scalable store.',
      'Pipeline: API service validates and dedupes by idempotency key, then publishes to Kafka topics split by priority; a processor enriches (preferences, templates, localisation), filters opted-out or quiet-hours users, and routes per channel queues; channel workers call providers.',
      'Reliability: isolated queues and worker pools for OTP versus marketing; per-provider rate limiting and circuit breakers; retries with exponential backoff and jitter; DLQ; fall back to a secondary provider (SMS provider B) on failure.',
      'Dedupe: idempotency key plus a dedupe store so redelivered messages do not send twice; deliver at-least-once and accept rare duplicates for non-critical, preventing them where provider keys exist. Tracking: provider callbacks and webhooks update status asynchronously; stream events to analytics.',
    ],
    tradeoffs: [
      'Separate queues per priority — protects OTP latency from campaigns, but more infrastructure and capacity to manage.',
      'At-least-once with dedupe versus at-most-once — avoids lost messages, but needs idempotency keys and tolerates rare duplicates.',
      'Fan-out of a campaign at send time versus pre-expanded lists — flexible and fresh preferences, but a burst of 50,000/s against providers requires throttled queues.',
    ],
    answer:
      '**Requirements**: send push, SMS and email on behalf of many services, respect **user preferences and quiet hours**, prioritise **OTP** (seconds) above marketing, never lose critical messages, avoid duplicates, handle provider failures and rate limits.\n\n**Estimation**: 500M/day averages about **5,800/s**, but campaigns peak near **50,000/s**, roughly 9x the average, so **queues** must absorb bursts rather than provisioning for peak end to end. At about 1 KB per payload, peak is **50 MB/s**. A 30-day delivery log at 200 B per record is about **3 TB**.\n\n**API**: `POST /v1/notifications` with `{userId, template, params, priority, idempotencyKey}` returns **202 Accepted** and an id; status is read with `GET /v1/notifications/{id}`.\n\n**Data model**: `preferences`, `devices` (push tokens), `templates` (localised), and a `notification_log` keyed by id with status, attempts and timestamps in a horizontally scalable store.\n\n**Pipeline**: the API service validates, checks the **idempotency key**, and publishes to **Kafka**, in **separate topics per priority**, so a marketing flood cannot delay an OTP. A processor loads preferences, drops opted-out or quiet-hour messages (deferring non-urgent ones), renders the template, and routes to **per-channel queues**. Channel workers call APNs, FCM, Twilio or the email gateway.\n\n**Reliability**: each provider call is wrapped by a **rate limiter** matching the provider quota and a **circuit breaker**; failures retry with **exponential backoff and jitter** and finally land in a **DLQ**. For SMS I keep a **secondary provider** and fail over. Delivery is at-least-once; dedupe via the idempotency key and provider-side keys keeps duplicates rare.\n\n**Tracking**: provider callbacks update status asynchronously, and events stream to analytics. Autoscale workers on **queue depth**, and keep the OTP pool permanently over-provisioned.',
    followUps: [
      'How would you throttle a campaign to 1 million users without overloading the providers?',
      'How do you ensure a user who opts out is not sent a message already sitting in a queue?',
    ],
    mistakes: [
      'Putting all notification types in one queue so a campaign delays OTP codes.',
      'Calling third-party providers synchronously from the API request path with no retries or limits.',
    ],
  },
];

export default scenarios;
