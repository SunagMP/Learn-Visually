import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Designing for failure ───────────────────────── */
const f1 = ['user', 'lb', 'a', 'b', 'db', 'cache'];
const hideF = (...keep: string[]) => f1.filter((i) => !keep.includes(i));

const designForFailure: Lesson = {
  id: 'sd-design-for-failure',
  title: 'Designing for Failure',
  minutes: 16,
  level: 'Advanced',
  summary: 'Everything breaks eventually. Reliable systems expect it and are built so one broken part does not take down the whole.',
  bigIdea: 'A reliable system is like a city with spare bridges, traffic lights and fire doors: when one thing fails, traffic reroutes and the fire stays in one room.',
  learn: [
    'Why failure is normal at scale, and how redundancy and failover hide it',
    'Timeouts, retries, exponential backoff and jitter, and why naive retries cause outages',
    'Circuit breakers and bulkheads that stop one failure from spreading',
    'Graceful degradation and load shedding: serving less instead of nothing',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'browser', x: 80, y: 220, label: 'Users', sub: 'web + mobile', info: 'Real people. They do not care which server failed, only that the page loads.' },
      { id: 'lb', kind: 'lb', x: 250, y: 220, label: 'Load balancer', sub: 'health checks', info: 'Sends requests only to healthy servers. It pings each one every few seconds.' },
      { id: 'a', kind: 'server', x: 430, y: 120, label: 'App server A', sub: 'AZ-1', info: 'One copy of the service, in the first availability zone.' },
      { id: 'b', kind: 'server', x: 430, y: 320, label: 'App server B', sub: 'AZ-2', info: 'A second copy in another zone, so one data centre failure cannot stop both.' },
      { id: 'db', kind: 'db', x: 620, y: 200, label: 'Database', sub: 'primary + replica', info: 'The source of truth. A replica takes over if the primary dies.' },
      { id: 'cache', kind: 'cache', x: 620, y: 340, label: 'Cache', sub: 'fallback data', info: 'Holds recent answers. During an outage it can serve slightly old data.' },
    ],
    links: [
      { from: 'user', to: 'lb' },
      { from: 'lb', to: 'a' },
      { from: 'lb', to: 'b' },
      { from: 'a', to: 'db' },
      { from: 'b', to: 'db' },
      { from: 'b', to: 'cache', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Normal',
      tag: 'problem',
      title: 'Failure is not an accident, it is a schedule',
      body:
        'If one disk fails once in three years, a company with 10,000 disks loses about **9 disks every day**. Servers crash, networks drop packets and deployments go wrong. You cannot stop all failures. So good engineers ask a better question: “When this breaks, what do users see?”',
      analogy: 'A single light bulb lasts years. A stadium with 10,000 bulbs always has a few dead ones, and nobody cancels the game.',
      deeper:
        'Availability is multiplied across components in series. Ten dependencies each at **99.9%** give about **99.0%** overall, which is roughly 3.6 days of downtime a year. Parallel redundancy does the opposite: two independent 99.9% copies give 99.9999%.\n\nThat is why reliability work is about removing single points of failure (SPOFs) and limiting blast radius, not chasing perfect parts.',
      callout: { kind: 'key', text: 'Design assuming every component will fail. Your job is to make that boring.' },
      scene: { active: ['user'], hide: hideF('user', 'lb', 'a', 'db'), notes: [{ at: 'a', text: 'Crashes at 3 am', tone: 'bad', pos: 'top' }] },
    },
    {
      label: 'Redundancy',
      tag: 'technique',
      title: 'Redundancy and failover: always have a spare',
      body:
        'Run **two or more copies** of every important part and put a **load balancer** in front. It checks each copy’s health every few seconds. When server A stops answering, the balancer quietly stops sending it traffic and uses B. That switch is called **failover**.',
      analogy: 'Like an airplane with two engines: if one stops, the other keeps flying while the pilot lands calmly.',
      deeper:
        'Health checks are either **shallow** (TCP port open) or **deep** (the app checks its own database connection). Use deep checks carefully: a flaky database can make every server look unhealthy and the balancer empties the pool.\n\nPlace copies in different **availability zones** (AZ) so a power failure in one building does not hit both. Databases use a primary plus replicas with automatic promotion, for example RDS Multi-AZ or Postgres with Patroni.',
      scene: {
        active: ['lb', 'b'],
        hide: hideF('user', 'lb', 'a', 'b', 'db'),
        hot: ['user-lb', 'lb-b', 'b-db'],
        packets: [{ path: ['user', 'lb', 'b', 'db'], label: 'GET /cart', tone: 'req' }, { path: ['lb', 'a'], label: 'health ✕', tone: 'bad', lost: true, delay: 0.4 }],
        notes: [{ at: 'a', text: 'Health check failed\nremoved from pool', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Timeouts',
      tag: 'technique',
      title: 'Timeouts: never wait forever',
      body:
        'A slow server is often worse than a dead one. A dead one fails fast. A slow one makes callers wait, and their threads pile up until they are stuck too. Always put a **timeout** on every network call, such as “give up after 300 ms”, and always decide what to do next.',
      analogy: 'If a shop assistant says “one minute” but never comes back, you leave after five minutes. You do not stand there until closing time.',
      deeper:
        'Choose timeouts from measured latency: slightly above the p99 of the callee. Propagate a **deadline** down the call chain (gRPC does this natively) so a request that has already used 900 of its 1000 ms budget does not start a new 500 ms call.\n\nThe default in many HTTP libraries is **no timeout**, which is one of the most common root causes of cascading outages.',
      callout: { kind: 'warn', text: 'No timeout means a slow dependency can use up all your threads and connections.' },
      scene: {
        active: ['a', 'db'],
        hide: hideF('user', 'lb', 'a', 'b', 'db'),
        hot: ['a-db'],
        packets: [{ path: ['a', 'db'], label: 'query (waiting…)', tone: 'bad', lost: true, speed: 1.6 }],
        notes: [{ at: 'a', text: 'timeout = 300 ms\nthen fail fast', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Retry + jitter',
      tag: 'technique',
      title: 'Retries with exponential backoff and jitter',
      body:
        'Many failures are brief, so trying again helps. But retrying instantly makes things worse. Wait **longer each time**: 100 ms, 200 ms, 400 ms. This is **exponential backoff**. Then add a little random delay, called **jitter**, so thousands of clients do not all retry at the same moment.',
      analogy: 'If a bus is full, you do not keep jumping on it every second. You wait a bit longer each time, and your friends wait different amounts so you do not all crowd the door together.',
      deeper:
        'Formula (AWS “full jitter”): `sleep = random(0, min(cap, base * 2^attempt))`. Always cap attempts (say 3) and use a **retry budget** such as “retries may be at most 10% of traffic”.\n\nRetries multiply across layers: three layers each retrying 3 times turn one request into 27. Only retry **idempotent** operations or use idempotency keys, otherwise you may charge a card twice.',
      callout: { kind: 'tip', text: 'Retry at one layer only, with a cap and jitter. Never retry on 4xx errors: the request itself is wrong.' },
      scene: {
        active: ['a', 'db'],
        hide: hideF('user', 'lb', 'a', 'b', 'db'),
        hot: ['a-db'],
        packets: [
          { path: ['a', 'db'], label: 'try 1 ✕', tone: 'bad', lost: true },
          { path: ['a', 'db'], label: 'try 2 (+120 ms)', tone: 'bad', lost: true, delay: 1.5 },
          { path: ['a', 'db'], label: 'try 3 (+410 ms)', tone: 'ok', delay: 3 },
        ],
        tables: [{ title: 'Backoff with jitter', cols: ['Try', 'Max wait', 'Actual'], rows: [['1', '100 ms', '63 ms'], ['2', '200 ms', '151 ms'], ['3', '400 ms', '347 ms']], corner: 'tr' }],
      },
    },
    {
      label: 'Breaker',
      tag: 'technique',
      title: 'Circuit breaker: stop hammering a broken service',
      body:
        'If a dependency keeps failing, calling it again just wastes time and makes it sicker. A **circuit breaker** counts failures. After too many, it “opens” and fails calls **instantly** without trying. After a pause it lets one test call through. If that works, the circuit closes again.',
      analogy: 'It is the fuse in your house. When too much current flows, the fuse trips to protect the wires, and you reset it once the problem is fixed.',
      deeper:
        'Three states: **closed** (normal), **open** (fail fast for, say, 30 s), **half-open** (allow a few probes). A typical rule: open when more than 50% of the last 20 calls failed. Libraries: Netflix **Hystrix** (now in maintenance), **Resilience4j** for Java, Polly for .NET, and service meshes like Envoy and Istio.\n\nWhen open, return a fallback: cached data, a default value or a clear error.',
      scene: {
        active: ['a', 'db'],
        hide: hideF('user', 'lb', 'a', 'b', 'db'),
        packets: [{ path: ['a', 'db'], label: 'OPEN: fail fast', tone: 'bad', lost: true, speed: 2 }],
        notes: [{ at: 'a', text: 'Breaker: OPEN\n50% of last 20 failed', tone: 'bad', pos: 'top' }, { at: 'db', text: 'Rests, no extra load', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Bulkhead',
      tag: 'technique',
      title: 'Bulkheads: keep one leak from sinking the ship',
      body:
        'Ships have walls inside so water in one room cannot flood the rest. Software does the same. Give each dependency its **own pool** of threads or connections. If the “recommendations” service is slow, it can only use up its own small pool. Checkout keeps working.',
      analogy: 'A ship’s hull is split into sealed rooms. One hole floods one room, and the ship stays afloat.',
      deeper:
        'Implementations: separate thread pools or semaphores per downstream (Hystrix, Resilience4j `Bulkhead`), separate connection pools, separate queues per tenant, or even separate clusters for critical versus best-effort traffic.\n\nExample: Netflix isolated each dependency behind its own bounded pool so a slow ratings call could not take the play button down.',
      callout: { kind: 'key', text: 'Limit the blast radius: failures should be contained, not shared.' },
      scene: {
        active: ['a', 'db', 'cache'],
        hide: hideF('user', 'lb', 'a', 'b', 'db', 'cache'),
        hot: ['a-db'],
        notes: [{ at: 'a', text: 'Pool DB: 20 threads\nPool recs: 5 threads', tone: 'ctrl', pos: 'top' }, { at: 'cache', text: 'Recs pool full:\nonly recs affected', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Degrade',
      tag: 'tradeoff',
      title: 'Graceful degradation and load shedding',
      body:
        'When things go wrong, serve **less** instead of **nothing**. If recommendations are down, show popular items from the cache. If traffic is far too high, **shed load**: quickly reject some low-priority requests with “try later” so that the important ones still finish.',
      analogy: 'When a restaurant is overwhelmed, it stops serving the long menu and offers three simple dishes, rather than letting everyone wait two hours.',
      deeper:
        'Degradation ladder: full feature, cached or stale data, static fallback, read-only mode, maintenance page. Load shedding rejects with **HTTP 429 or 503** plus `Retry-After`, by priority (checkout above search above analytics).\n\nA server at 100% CPU serves everyone badly (latency explodes). Keeping it at 80% by rejecting 20% of requests gives the other 80% fast, correct answers. Netflix shows non-personalised rows when its personalisation service is down.',
      callout: { kind: 'tip', text: 'Decide in advance what to drop first. Write the degradation order down before the incident.' },
      scene: {
        active: ['b', 'cache'],
        hot: ['lb-b', 'b-cache'],
        packets: [{ path: ['user', 'lb', 'b', 'cache'], label: 'popular items (cached)', tone: 'ok' }, { path: ['user', 'lb'], label: 'low priority: 429', tone: 'bad', lost: true, delay: 0.5 }],
        notes: [{ at: 'cache', text: 'Stale but useful', tone: 'ok', pos: 'bottom' }],
      },
    },
  ],
  devNotes: [
    'Set an explicit timeout on every outbound call (HTTP, DB, queue), and make it shorter than the caller’s own timeout.',
    'Retry only idempotent calls, with exponential backoff, jitter, a small cap and a retry budget.',
    'Wrap each remote dependency with a circuit breaker and a fallback (Resilience4j, Polly, or a service mesh).',
    'Use separate pools (bulkheads) for critical and non-critical dependencies.',
    'Practise your degradation modes: a fallback that was never tested is a fallback that does not work.',
  ],
  interview: [
    {
      q: 'Why can retries make an outage worse, and how do you retry safely?',
      a: 'Retries multiply load exactly when a service is struggling. If 1,000 clients each retry 3 times with no delay, the failing service sees up to 4,000 requests, and because all clients fail together they also retry together, causing synchronised spikes (a retry storm). Retries at several layers multiply further: 3 layers of 3 tries is 27 calls per user request. Safe retrying means: retry at one layer, only transient errors (timeouts, 503) never 4xx, cap attempts at 2 or 3, use exponential backoff with full jitter, add a retry budget (for example retries may be at most 10% of requests), respect Retry-After and make operations idempotent with an idempotency key so duplicates are harmless.',
    },
    {
      q: 'Explain the circuit breaker pattern and its states.',
      a: 'A circuit breaker wraps calls to a dependency and tracks the failure rate. In the closed state calls pass through normally. When failures exceed a threshold (say 50% of the last 20 calls) it opens: calls fail immediately, or return a fallback, without touching the dependency, which protects both caller threads and the struggling service. After a cooldown (for example 30 s) it goes half-open and lets a few probe calls through. If they succeed it closes; if they fail it opens again. Benefits are fast failure, load relief and automatic recovery. Pair it with timeouts and a meaningful fallback such as cached data.',
    },
    {
      q: 'What is the difference between a bulkhead and load shedding?',
      a: 'A bulkhead is isolation: you partition resources (thread pools, connection pools, queues, even clusters) so that one slow dependency or noisy tenant can only exhaust its own share. Load shedding is admission control: when total demand exceeds capacity, you deliberately reject some requests early (HTTP 429 or 503), usually the lowest-priority ones, to keep latency good for the rest. Bulkheads limit where damage can spread, shedding limits how much work you accept. They complement each other: bulkheads protect against one bad neighbour, shedding protects against overall overload.',
    },
  ],
  pitfalls: [
    'Using a deep health check that depends on the database: a DB blip then marks every server unhealthy at once.',
    'Retrying without jitter or a cap, which turns a small glitch into a self-inflicted denial of service.',
    'Leaving default (infinite) timeouts in HTTP or database clients.',
    'Adding redundancy but putting all copies in one zone or on one shared dependency, so the SPOF is still there.',
  ],
};

/* ───────────────────────── Lesson: Scaling architectures ───────────────────────── */
const s1 = ['user', 'gslb', 'lbA', 'appA', 'dbA', 'lbB', 'appB', 'dbB'];
const hideS = (...keep: string[]) => s1.filter((i) => !keep.includes(i));

const scalingArchitectures: Lesson = {
  id: 'sd-scaling-architectures',
  title: 'Scaling Architectures',
  minutes: 17,
  level: 'Advanced',
  summary: 'How to grow from one server to a fleet across zones and regions, and how to survive losing a whole data centre.',
  bigIdea: 'Scaling is like opening more checkout lanes and more shops: it only works if any lane can serve any customer and you know where every lane is.',
  learn: [
    'Why stateless services scale and how to move state out of servers',
    'Monolith versus microservices trade-offs, and how services find each other',
    'Autoscaling, multi-AZ and multi-region designs',
    'Active-active versus active-passive, and what RTO and RPO mean for disaster recovery',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'browser', x: 80, y: 220, label: 'Users', sub: 'worldwide', info: 'Users in many countries. They should reach the nearest healthy region.' },
      { id: 'gslb', kind: 'dns', x: 240, y: 220, label: 'Global DNS', sub: 'latency + health routing', info: 'Route 53 or similar: answers with the closest healthy region, and drops a dead one.' },
      { id: 'lbA', kind: 'lb', x: 410, y: 110, label: 'LB (Region A)', sub: 'us-east', info: 'Load balancer in the first region.' },
      { id: 'appA', kind: 'server', x: 570, y: 110, label: 'Stateless app', sub: 'autoscaled 4–40', info: 'Identical, stateless servers. The autoscaler adds or removes them.' },
      { id: 'dbA', kind: 'db', x: 720, y: 190, label: 'DB (A)', sub: 'primary', info: 'Holds the state: the one place data lives.' },
      { id: 'lbB', kind: 'lb', x: 410, y: 330, label: 'LB (Region B)', sub: 'eu-west', info: 'Load balancer in the second region.' },
      { id: 'appB', kind: 'server', x: 570, y: 330, label: 'Stateless app', sub: 'autoscaled 4–40', info: 'The same app, deployed again in region B.' },
      { id: 'dbB', kind: 'db', x: 720, y: 330, label: 'DB (B)', sub: 'replica', info: 'A copy of the data kept up to date by replication.' },
    ],
    links: [
      { from: 'user', to: 'gslb' },
      { from: 'gslb', to: 'lbA' },
      { from: 'gslb', to: 'lbB' },
      { from: 'lbA', to: 'appA' },
      { from: 'lbB', to: 'appB' },
      { from: 'appA', to: 'dbA' },
      { from: 'appB', to: 'dbB' },
      { from: 'dbA', to: 'dbB', label: 'replication', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Stateless',
      tag: 'concept',
      title: 'Stateless services: any server can answer',
      body:
        'A **stateless** server remembers nothing about you between requests. Your login, cart and settings live in a shared database or cache. So any copy can handle any request, and you can add or remove copies freely. That is the secret behind scaling out.',
      analogy: 'Like cashiers who all read the same customer notebook. If one cashier goes home, you simply walk to the next lane.',
      deeper:
        'Move state out of process memory: sessions to Redis or signed tokens (JWT), files to object storage (S3), jobs to a queue. Avoid **sticky sessions** where possible because they make scaling down and failover uneven.\n\n**Vertical scaling** (a bigger machine) is simple but has a ceiling and is a SPOF. **Horizontal scaling** (more machines) needs statelessness and a load balancer.',
      callout: { kind: 'key', text: 'Stateless app tier plus stateful data tier: scale the first by cloning, the second by replication and sharding.' },
      scene: { active: ['lbA', 'appA'], hide: hideS('user', 'gslb', 'lbA', 'appA', 'dbA'), hot: ['lbA-appA', 'appA-dbA'], packets: [{ path: ['user', 'gslb', 'lbA', 'appA', 'dbA'], label: 'session lookup', tone: 'req' }], notes: [{ at: 'appA', text: 'No local state', tone: 'ok', pos: 'top' }] },
    },
    {
      label: 'Mono vs micro',
      tag: 'tradeoff',
      title: 'Monolith or microservices?',
      body:
        'A **monolith** is one program, easy to build and debug. **Microservices** split it into small programs, one per job (orders, payments, search). Teams can ship on their own and scale hot parts alone. But now many things talk over the network, and every call can fail or be slow.',
      analogy: 'A monolith is one big restaurant kitchen. Microservices are a food court: each stall works independently, but you must now coordinate between stalls.',
      deeper:
        'Microservices bring independent deploys, technology choice and fault isolation, but also network latency, distributed transactions (sagas instead of one ACID commit), harder debugging and a need for tracing and service discovery. Amazon and Netflix moved to microservices at huge scale. Many teams (Shopify, Basecamp) keep a **modular monolith** because it is simpler.\n\nRule of thumb: start with a well-structured monolith, split when team size or scaling needs demand it.',
      callout: { kind: 'warn', text: 'Microservices trade code complexity for operational complexity. Do not split before you feel the pain.' },
      scene: { active: ['appA'], hide: hideS('user', 'gslb', 'lbA', 'appA', 'dbA'), notes: [{ at: 'appA', text: 'Monolith: 1 deploy,\nin-process calls (ns)', tone: 'ok', pos: 'top' }, { at: 'dbA', text: 'Microservices: network\ncalls (ms), can fail', tone: 'bad', pos: 'bottom' }] },
    },
    {
      label: 'Discovery',
      tag: 'technique',
      title: 'Service discovery: finding each other',
      body:
        'When servers start and stop all day, their addresses keep changing. A **service registry** keeps a live phone book: each new copy signs up, and each dead copy is removed. When service A needs service B, it asks the registry, or a load balancer or DNS name that the registry keeps current.',
      analogy: 'Like a school directory that is updated every morning. You look up who is in class today instead of remembering fixed seats.',
      deeper:
        '**Client-side discovery**: the caller queries a registry (Netflix Eureka, Consul) and picks an instance. **Server-side discovery**: the caller hits a stable name and a load balancer or proxy chooses (Kubernetes Services plus CoreDNS, AWS ELB). Service meshes (Istio, Linkerd) move this into sidecar proxies that also handle retries, timeouts and mTLS.\n\nInstances register with a TTL heartbeat so crashed ones expire automatically.',
      scene: { active: ['lbA', 'appA'], hide: hideS('user', 'gslb', 'lbA', 'appA', 'dbA'), tables: [{ title: 'Registry', cols: ['Service', 'Instance', 'Status'], rows: [['orders', '10.0.1.5:80', 'up'], ['orders', '10.0.1.9:80', 'up'], ['orders', '10.0.1.7:80', 'expired']], hi: [2], corner: 'tr' }] },
    },
    {
      label: 'Autoscale',
      tag: 'technique',
      title: 'Autoscaling: add servers when busy, remove when quiet',
      body:
        'Traffic is never flat. An **autoscaler** watches a number like CPU use. If average CPU stays above 60%, it starts more copies. When it falls, it removes some. You pay only for what you need, and a sudden rush does not knock you over.',
      analogy: 'A supermarket opens more checkout lanes when the queue gets long and closes them when it is empty.',
      deeper:
        'Policies: **target tracking** (keep CPU at 60%), **step scaling**, **scheduled** (scale up before a known 9 am spike) and **queue-based** (scale workers on queue depth). Kubernetes uses HPA for pods and the cluster autoscaler for nodes.\n\nBeware slow starts: a new instance may take 60 to 120 s to warm up, so scale early and keep headroom. Set a minimum (for failure safety) and a maximum (to cap cost and protect the database).',
      callout: { kind: 'tip', text: 'Autoscaling the app tier is easy. Make sure the database can cope with the extra connections.' },
      scene: { active: ['appA'], hide: hideS('user', 'gslb', 'lbA', 'appA', 'dbA'), notes: [{ at: 'appA', text: 'CPU 85% > 60%\n4 → 8 instances', tone: 'ctrl', pos: 'top' }], tables: [{ title: 'Scaling rule', cols: ['Metric', 'Target'], rows: [['CPU', '60%'], ['Min / Max', '4 / 40'], ['Cooldown', '300 s']], corner: 'tr' }] },
    },
    {
      label: 'Multi-AZ/region',
      tag: 'concept',
      title: 'Multi-AZ and multi-region',
      body:
        'An **availability zone** (AZ) is one data centre, or a group of them, with its own power and network. Spreading servers across 2 or 3 zones survives a building failure. A **region** is a whole city-sized area. Using two regions survives a whole region failing, and also puts servers closer to users.',
      analogy: 'AZs are different buildings on the same campus. Regions are different cities. A fire closes one building, only a disaster closes the city.',
      deeper:
        'Multi-AZ is the default for production: cheap (about 1 ms between zones) and automatic. Multi-region is costly and complex: 60 to 150 ms between regions, data replication, higher bills. AWS us-east-1 outages in 2017 and 2021 hurt companies that ran in just one region.\n\nGlobal DNS (Route 53 latency or failover routing) or anycast steers users to the nearest healthy region.',
      scene: { active: ['gslb', 'lbA', 'lbB'], hide: hideS('user', 'gslb', 'lbA', 'appA', 'dbA', 'lbB', 'appB', 'dbB'), hot: ['user-gslb', 'gslb-lbA', 'gslb-lbB'], packets: [{ path: ['user', 'gslb', 'lbB', 'appB', 'dbB'], label: 'nearest region', tone: 'req' }] },
    },
    {
      label: 'Active modes',
      tag: 'tradeoff',
      title: 'Active-active versus active-passive',
      body:
        'In **active-passive**, region A serves everyone while region B waits, ready to take over. It is simpler but B’s servers sit idle. In **active-active**, both regions serve users at the same time. It uses all your hardware and is faster for users, but keeping the data in sync is much harder.',
      analogy: 'Active-passive is a spare tyre in the boot: unused until needed. Active-active is driving on four good tyres, but all four must stay balanced.',
      deeper:
        'Active-passive failover takes minutes (DNS TTL, promoting the replica, warming caches) and may lose the last few seconds of writes. Active-active needs **conflict resolution** when both regions write the same record: last-writer-wins, CRDTs or routing each user’s writes to a home region. Systems such as DynamoDB Global Tables, Cassandra and Spanner implement multi-region writes.\n\nTest failover regularly: an untested standby usually does not work.',
      callout: { kind: 'warn', text: 'Active-active doubles your hardest problem: data consistency across regions.' },
      scene: { active: ['appA', 'appB', 'dbA', 'dbB'], hot: ['gslb-lbA', 'gslb-lbB', 'dbA-dbB'], packets: [{ path: ['dbA', 'dbB'], label: 'async replication', tone: 'data' }], notes: [{ at: 'dbA', text: 'Passive: B only reads\nActive-active: both write', tone: 'ctrl', pos: 'top' }] },
    },
    {
      label: 'RTO / RPO',
      tag: 'recap',
      title: 'Disaster recovery: RTO and RPO',
      body:
        'Two numbers define disaster recovery. **RTO** (recovery time objective) is how long you can be down. **RPO** (recovery point objective) is how much recent data you can afford to lose. “RTO 15 minutes, RPO 1 minute” means back within 15 minutes, losing at most the last minute of writes.',
      analogy: 'After a flood, RTO is how fast the shop must reopen. RPO is how many of today’s receipts you can afford to lose.',
      deeper:
        'Typical DR tiers, cheapest to fastest:\n\n- **Backup and restore**: RTO hours, RPO hours\n- **Pilot light** (data replicated, servers off): RTO tens of minutes\n- **Warm standby** (small scaled-down copy running): RTO minutes\n- **Active-active**: RTO near zero, RPO near zero, highest cost\n\nSynchronous replication gives RPO 0 but adds write latency. Asynchronous replication is faster but can lose recent writes. Pick targets from business impact, then pay only for what they require.',
      callout: { kind: 'key', text: 'Lower RTO and RPO cost more. Ask the business what an hour of downtime really costs.' },
      scene: { active: ['dbA', 'dbB'], hide: hideS('user', 'gslb', 'lbA', 'appA', 'dbA', 'lbB', 'appB', 'dbB'), tables: [{ title: 'DR tiers', cols: ['Tier', 'RTO', 'RPO'], rows: [['Backup/restore', 'hours', 'hours'], ['Pilot light', '30 min', 'minutes'], ['Warm standby', '5 min', 'seconds'], ['Active-active', '~0', '~0']], hi: [2], corner: 'tr' }] },
    },
  ],
  devNotes: [
    'Keep services stateless: sessions in Redis or JWT, uploads in object storage, long work in queues.',
    'Start with a modular monolith. Split into services along team and scaling boundaries, not on a whim.',
    'Use readiness probes and graceful shutdown so autoscaling and deploys never drop in-flight requests.',
    'Define RTO and RPO per system with the business, then test the restore or failover at least twice a year.',
    'Deploy across at least 2 AZs by default. Go multi-region only when the availability or latency target demands it.',
  ],
  interview: [
    {
      q: 'How would you make a web application horizontally scalable?',
      a: 'First make the app tier stateless: no sessions or files in server memory or disk. Store sessions in Redis or use signed tokens, put uploads in object storage like S3 and move slow work to a queue with workers. Put a load balancer with health checks in front and run N identical instances in several availability zones, scaled by an autoscaler on CPU, request rate or queue depth. Then handle the stateful layer separately: read replicas and caching for reads, then sharding or a distributed database for writes. Finally add a CDN for static content. Watch for the new bottleneck each time, which is usually the database or a shared lock.',
    },
    {
      q: 'Active-active versus active-passive: how do you choose?',
      a: 'Active-passive is simpler: one region takes all writes, the other is a warm or cold standby. Failover takes minutes and may lose a little data (non-zero RPO), but there are no write conflicts and cost is lower. Active-active serves traffic from several regions at once, giving lower latency, full use of capacity and near-zero RTO. The cost is complexity: concurrent writes to the same data require conflict resolution (last writer wins, CRDTs, or pinning each entity to a home region) or a globally consistent database like Spanner at the price of cross-region write latency. Choose active-passive unless the business needs sub-minute failover or users in several continents need local write latency.',
    },
    {
      q: 'Explain RTO and RPO, and how they drive the DR design.',
      a: 'RTO is the maximum acceptable time to restore service; RPO is the maximum acceptable window of data loss. They are business decisions with price tags. RPO decides replication: nightly backups give an RPO of up to 24 hours, asynchronous cross-region replication gives seconds, synchronous replication gives zero but adds latency to every write. RTO decides how ready the standby is: restoring from backup takes hours, a pilot light or warm standby takes minutes, active-active is near zero. I would also stress testing: run game days, because an unrehearsed failover usually reveals missing config, secrets or capacity.',
    },
  ],
  pitfalls: [
    'Sticky sessions or local disk state that quietly make the app tier not really stateless.',
    'Splitting into microservices too early and ending up with a distributed monolith that must be deployed together.',
    'Scaling the app tier while the database stays the same size, so more servers just means a faster collapse.',
    'Declaring a DR plan without ever running a failover test, or having RTO and RPO numbers nobody agreed on.',
  ],
};

/* ───────────────────────── Lesson: Observability & safe delivery ───────────────────────── */
const o1 = ['app', 'prom', 'loki', 'jaeger', 'dash', 'alert', 'oncall', 'canary', 'flag'];
const hideO = (...keep: string[]) => o1.filter((i) => !keep.includes(i));

const observability: Lesson = {
  id: 'sd-observability-delivery',
  title: 'Observability & Safe Delivery',
  minutes: 16,
  level: 'Advanced',
  summary: 'See what your system is doing with metrics, logs and traces, set reliability goals, and ship changes in small, reversible steps.',
  bigIdea: 'Running a big system is like flying a plane: you need instruments, clear limits for alarms, and a way to test changes without risking the passengers.',
  learn: [
    'The three pillars of observability: metrics, logs and traces',
    'SLIs, SLOs, SLAs and error budgets, and how they guide decisions',
    'Good alerting that wakes people only when users are hurt',
    'Canary and blue-green releases, feature flags and chaos engineering',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'flag', kind: 'idea', x: 100, y: 100, label: 'Feature flags', sub: 'on for 5%', info: 'A switch in config that turns a feature on or off without redeploying.' },
      { id: 'app', kind: 'server', x: 100, y: 220, label: 'Service v1', sub: 'stable', info: 'The current production version.' },
      { id: 'canary', kind: 'pod', x: 100, y: 340, label: 'Canary v2', sub: '5% of traffic', info: 'The new version, receiving a small slice of real traffic first.' },
      { id: 'prom', kind: 'monitor', x: 300, y: 100, label: 'Prometheus', sub: 'metrics', info: 'Stores numbers over time: requests per second, error rate, latency percentiles.' },
      { id: 'loki', kind: 'disk', x: 300, y: 220, label: 'Logs', sub: 'Loki / ELK', info: 'Stores event messages with details of what happened.' },
      { id: 'jaeger', kind: 'query', x: 300, y: 340, label: 'Traces', sub: 'Jaeger / OpenTelemetry', info: 'Follows one request across every service it touched, with timings.' },
      { id: 'dash', kind: 'monitor', x: 520, y: 140, label: 'Grafana', sub: 'dashboards', info: 'Graphs built from metrics, logs and traces.' },
      { id: 'alert', kind: 'clock', x: 520, y: 300, label: 'Alert rules', sub: 'SLO burn rate', info: 'Rules that fire when users are being hurt, such as a fast-burning error budget.' },
      { id: 'oncall', kind: 'user', x: 690, y: 300, label: 'On-call', sub: 'PagerDuty', info: 'The human who gets paged and follows the runbook.' },
    ],
    links: [
      { from: 'app', to: 'prom', dashed: true },
      { from: 'app', to: 'loki', dashed: true },
      { from: 'app', to: 'jaeger', dashed: true },
      { from: 'canary', to: 'prom', dashed: true },
      { from: 'prom', to: 'dash' },
      { from: 'prom', to: 'alert' },
      { from: 'alert', to: 'oncall' },
      { from: 'flag', to: 'app' },
    ],
  },
  steps: [
    {
      label: 'Pillars',
      tag: 'concept',
      title: 'Metrics, logs and traces',
      body:
        'To fix what you cannot see, you need three views. **Metrics** are numbers over time, like errors per second. **Logs** are diary entries saying what happened. **Traces** follow one request through every service. Metrics tell you something is wrong, traces show where, and logs show why.',
      analogy: 'A hospital uses a heart monitor (metrics), a patient’s notes (logs) and a scan that follows the blood flow (traces). You need all three to find the problem.',
      deeper:
        'Metrics are cheap and aggregated: **Prometheus** scrapes counters, gauges and histograms (`http_request_duration_seconds`). Logs should be **structured JSON** with a request ID, shipped to Loki, Elasticsearch or Splunk. Traces use IDs propagated through headers (W3C `traceparent`), collected with **OpenTelemetry** and stored in Jaeger or Tempo.\n\nBeware metric **cardinality**: a label like `user_id` creates millions of series and can crash Prometheus.',
      scene: { active: ['app', 'prom', 'loki', 'jaeger'], hide: hideO('app', 'prom', 'loki', 'jaeger'), hot: ['app-prom', 'app-loki', 'app-jaeger'], packets: [{ path: ['app', 'prom'], label: 'errors/s = 12', tone: 'data' }, { path: ['app', 'loki'], label: 'ERROR req=a91', tone: 'bad', delay: 0.3 }, { path: ['app', 'jaeger'], label: 'span 840 ms', tone: 'ctrl', delay: 0.6 }] },
    },
    {
      label: 'SLI / SLO',
      tag: 'concept',
      title: 'SLIs, SLOs and error budgets',
      body:
        'An **SLI** is a measurement of user happiness, like “the share of requests that succeed in under 300 ms”. An **SLO** is the goal for it, like “99.9% over 30 days”. The gap, 0.1%, is your **error budget**: the amount of failure you may spend. If you have budget left, ship faster. If it is gone, slow down and fix reliability.',
      analogy: 'It is like a school attendance target of 95%. The 5% you may miss is your allowance. Spend it all and you must stop skipping.',
      deeper:
        '99.9% over 30 days allows about **43 minutes** of badness; 99.99% allows just 4.3 minutes. An **SLA** is the contract with customers, with refunds if broken, and is usually looser than the internal SLO.\n\nGood SLIs measure what users feel (success rate, latency at p99, freshness), not CPU. Google’s SRE book popularised this model: error budgets turn the fight between “ship features” and “stay stable” into a shared number.',
      callout: { kind: 'key', text: '100% is the wrong target: it is infinitely expensive and users cannot tell the difference.' },
      scene: { active: ['prom', 'dash'], hide: hideO('prom', 'dash', 'app'), hot: ['prom-dash'], tables: [{ title: 'SLO: 99.9% / 30 days', cols: ['Item', 'Value'], rows: [['Budget', '43 min'], ['Used', '12 min'], ['Left', '31 min']], hi: [2], corner: 'br' }] },
    },
    {
      label: 'Alerting',
      tag: 'technique',
      title: 'Alert on symptoms, not on noise',
      body:
        'A page at 3 am should mean users are really hurting and a person must act. Do not alert on “CPU is 80%”. Alert on **symptoms**: errors up, pages slow. If an alert fires and the answer is “ignore it”, delete it. Too many alerts teach people to ignore all of them.',
      analogy: 'A smoke alarm that rings every time you make toast gets its battery taken out. Then it is silent during a real fire.',
      deeper:
        'Use **burn-rate alerts** on the SLO: page when the budget is being consumed 14x faster than allowed over 1 hour (and 5 min to confirm), ticket for a slow burn of 1x over 3 days. Every page needs a **runbook**, a link to a dashboard and a clear owner.\n\nTools: Prometheus Alertmanager, Grafana alerting, PagerDuty and Opsgenie for routing and escalation. Track alert quality: pages per shift, and the share that were actionable.',
      callout: { kind: 'tip', text: 'Page on user pain, ticket on slow trends, and put causes on dashboards for use during triage.' },
      scene: { active: ['prom', 'alert', 'oncall'], hide: hideO('prom', 'alert', 'oncall', 'dash', 'app'), hot: ['prom-alert', 'alert-oncall'], packets: [{ path: ['prom', 'alert', 'oncall'], label: 'burn 14x: PAGE', tone: 'bad' }], notes: [{ at: 'alert', text: '5xx > 2% for 5 min', tone: 'bad', pos: 'bottom' }] },
    },
    {
      label: 'Canary',
      tag: 'technique',
      title: 'Canary and blue-green releases',
      body:
        'Do not give a new version to everybody at once. In a **canary** release, 5% of users get the new version while you watch the graphs. If errors stay flat, grow to 25%, 50%, 100%. If they climb, roll back at once. **Blue-green** keeps two full copies and flips all traffic between them.',
      analogy: 'Miners once carried a canary bird into the cave. If the bird got sick, everyone left before it was too late. A small group tests the danger first.',
      deeper:
        'Canary needs automated analysis: compare canary versus baseline error rate and p99 latency (Argo Rollouts, Flagger, Spinnaker Kayenta) and abort automatically. **Blue-green** gives instant rollback by flipping the load balancer back, but needs double capacity and careful handling of database changes: make schema changes backward compatible (expand, then contract).\n\n**Rolling** updates replace instances gradually and are the Kubernetes default.',
      scene: { active: ['app', 'canary', 'prom'], hide: hideO('app', 'canary', 'prom', 'dash'), hot: ['canary-prom'], packets: [{ path: ['app', 'prom'], label: '95%: err 0.1%', tone: 'ok' }, { path: ['canary', 'prom'], label: '5%: err 0.1%', tone: 'ok', delay: 0.4 }], notes: [{ at: 'canary', text: 'Healthy?\n5% → 25% → 100%', tone: 'ctrl', pos: 'right' }] },
    },
    {
      label: 'Flags',
      tag: 'technique',
      title: 'Feature flags: deploy is not release',
      body:
        'A **feature flag** is an on/off switch in configuration. You can put new code into production turned **off**, then turn it on for staff, then for 1% of users, then for everyone. If something breaks, you flip the switch off in seconds without redeploying anything.',
      analogy: 'Like a light switch wired in before the lamp is hung: you can install the wiring safely and turn the light on whenever you want.',
      deeper:
        'Flag services: LaunchDarkly, Unleash, Flagsmith or a home-grown config table. Types: **release flags** (short-lived), **ops flags / kill switches** (long-lived, disable a heavy feature under load) and **experiment flags** (A/B tests).\n\nThe cost is complexity: every flag doubles the test paths. Remove old flags promptly; Knight Capital’s 2012 loss of about 440 million dollars came partly from stale code activated by a reused flag.',
      callout: { kind: 'warn', text: 'Treat flags as debt: give each one an owner and a removal date.' },
      scene: { active: ['flag', 'app'], hide: hideO('flag', 'app'), hot: ['flag-app'], packets: [{ path: ['flag', 'app'], label: 'new_checkout = 5%', tone: 'ctrl' }], notes: [{ at: 'flag', text: 'Kill switch: OFF in 2 s', tone: 'ok', pos: 'right' }] },
    },
    {
      label: 'Chaos',
      tag: 'recap',
      title: 'Chaos engineering: break it on purpose',
      body:
        'The best way to know your system survives failure is to cause failure, carefully. **Chaos engineering** means turning off a server, adding delay or cutting a network link while watching a normal day’s metrics. If the steady state holds, you were right. If not, you found a bug before a real outage did.',
      analogy: 'It is a fire drill. You practise on a calm Tuesday so everyone knows what to do on the day of a real fire.',
      deeper:
        'Method: define the **steady state** (an SLI), form a hypothesis (“losing one AZ does not change success rate”), inject the fault with a small blast radius, observe, then fix and widen. Netflix pioneered it with **Chaos Monkey** (kills random instances) and Chaos Kong (simulates losing a region). Tools: Gremlin, AWS Fault Injection Service, LitmusChaos, Chaos Mesh.\n\nStart in staging, then production with a kill switch, during working hours, with the team ready.',
      callout: { kind: 'key', text: 'Observability plus SLOs plus safe rollouts plus chaos tests is how you earn the right to move fast.' },
      scene: { active: ['app', 'canary', 'alert'], hot: ['app-prom', 'prom-alert', 'alert-oncall'], packets: [{ path: ['app', 'prom', 'alert'], label: 'instance killed: SLO ok', tone: 'ok' }], notes: [{ at: 'app', text: 'Chaos test:\nkill 1 of 4 instances', tone: 'bad', pos: 'top' }] },
    },
  ],
  devNotes: [
    'Emit structured logs with a request ID, and propagate a trace ID through every service call (OpenTelemetry).',
    'Track the RED metrics for every service: Rate, Errors, Duration (use percentiles, not averages).',
    'Write SLOs per user journey (login, checkout), and alert on error-budget burn rate rather than raw CPU or memory.',
    'Ship every risky change behind a flag and roll it out with a canary and automatic rollback.',
    'Make database migrations backward compatible so rollback and blue-green always stay possible.',
  ],
  interview: [
    {
      q: 'What is the difference between an SLI, an SLO and an SLA?',
      a: 'An SLI (service level indicator) is a measured number that reflects user experience, for example the percentage of HTTP requests answered successfully within 300 ms. An SLO (service level objective) is the internal target for that number, such as 99.9% over a rolling 30 days. An SLA (service level agreement) is the external contract that says what the provider owes the customer (usually credits) if it is missed; it is normally looser than the SLO so there is a safety margin. The gap between 100% and the SLO is the error budget. Teams use it to decide: budget left means ship faster, budget exhausted means freeze risky releases and invest in reliability.',
    },
    {
      q: 'How would you design alerting for a service so that on-call engineers are not overloaded?',
      a: 'Alert on symptoms that users feel, tied to the SLO, not on causes such as CPU. Use multi-window burn-rate alerts: page when the error budget is burning very fast (for example 14x over 1 hour confirmed by 5 minutes), and open a ticket for slow burns. Every page must be actionable, urgent and linked to a runbook and dashboard. Route by ownership, group related alerts to avoid storms, and add inhibition so a downstream alert is silenced when the upstream cause is already paging. Review alerts monthly and delete or demote any that were ignored. Measure pages per shift and the percentage that required action.',
    },
    {
      q: 'Compare canary, blue-green and rolling deployments.',
      a: 'Rolling replaces instances in small batches, needs no extra capacity but is slow to roll back and both versions run at once. Blue-green runs two complete environments and switches traffic all at once, which gives instant rollback and clean cutover, but costs double capacity and needs backward-compatible database changes. Canary exposes the new version to a small percentage of real traffic, compares its error rate and latency with the baseline, then increases gradually; it limits blast radius and finds problems that tests miss, but needs good metrics and automation (Argo Rollouts, Flagger). In practice I combine canary with feature flags and automatic rollback on SLO breach.',
    },
  ],
  pitfalls: [
    'Alerting on every possible cause (CPU, disk, memory) so the team suffers alert fatigue and misses the real incident.',
    'Using averages for latency: a 200 ms average can hide a 5 s p99 that hurts thousands of users.',
    'Putting unbounded values like user IDs into metric labels and blowing up the metrics store.',
    'Running chaos experiments without a defined steady state, abort button or small blast radius.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sd-reliability',
  num: 7,
  title: 'Reliability, Scale & Operations',
  blurb: 'Build systems that survive failure, scale across zones and regions, and ship safely with the metrics to prove it.',
  lessons: [designForFailure, scalingArchitectures, observability],
  quiz: [
    {
      q: 'A service retries a failed call instantly, three times, from 10,000 clients at once. What is the best fix?',
      options: ['Retry more times', 'Exponential backoff with jitter and a retry cap', 'Remove all timeouts', 'Retry at every layer'],
      answer: 1,
      explain: 'Backoff spreads retries out in time, jitter stops clients retrying in lock-step, and the cap limits extra load. Retrying more or at every layer multiplies the storm.',
    },
    {
      q: 'What does an open circuit breaker do?',
      options: ['Retries the call forever', 'Fails calls immediately without contacting the dependency', 'Sends traffic to all servers equally', 'Deletes the failing service'],
      answer: 1,
      explain: 'When open, the breaker fails fast (or returns a fallback) so callers do not waste threads and the struggling service gets time to recover. After a cooldown it probes in half-open state.',
    },
    {
      q: 'Which pattern isolates a slow dependency by giving it its own limited thread or connection pool?',
      options: ['Bulkhead', 'Blue-green', 'Sticky session', 'Canary'],
      answer: 0,
      explain: 'A bulkhead partitions resources so that one failing dependency can exhaust only its own pool, like watertight compartments in a ship.',
    },
    {
      q: 'A company can tolerate being down for 30 minutes and losing at most 5 seconds of data. What are its RTO and RPO?',
      options: ['RTO 5 s, RPO 30 min', 'RTO 30 min, RPO 5 s', 'Both 30 min', 'Both 5 s'],
      answer: 1,
      explain: 'RTO is the time to recover (30 minutes). RPO is the amount of data you can lose (5 seconds). It needs near-continuous replication and a warm standby.',
    },
    {
      q: 'Your SLO is 99.9% success over 30 days. Roughly how much failure does the error budget allow?',
      options: ['About 43 minutes', 'About 4 minutes', 'About 7 hours', 'About 3 days'],
      answer: 0,
      explain: '0.1% of 30 days (43,200 minutes) is about 43 minutes. At 99.99% the budget shrinks to roughly 4.3 minutes.',
    },
    {
      q: 'Which release strategy sends a small share of real traffic to the new version while you compare its metrics with the old one?',
      options: ['Recreate', 'Big-bang', 'Canary', 'Cold standby'],
      answer: 2,
      explain: 'A canary release exposes only a small slice of users first, so a bad version is caught and rolled back before it hurts everyone.',
    },
  ],
  terms: {
    SLI: { full: 'Service Level Indicator', desc: 'A measured number describing user experience, such as the share of requests answered in under 300 ms.' },
    SLO: { full: 'Service Level Objective', desc: 'The target for an SLI over a period, for example 99.9% over 30 days. The gap to 100% is the error budget.' },
    SLA: { full: 'Service Level Agreement', desc: 'A contract with customers that states the promised service level and what is owed (refunds, credits) when it is missed.' },
    RTO: { full: 'Recovery Time Objective', desc: 'The longest time a system may be down after a disaster before service must be restored.' },
    RPO: { full: 'Recovery Point Objective', desc: 'The most data, measured in time, that may be lost in a disaster. RPO of 1 minute means at most the last minute of writes.' },
    AZ: { full: 'Availability Zone', desc: 'An isolated data centre (or group) inside a cloud region with its own power and networking. Spreading across AZs survives a building failure.' },
    SPOF: { full: 'Single Point of Failure', desc: 'A component whose failure stops the whole system because there is no spare.' },
    DR: { full: 'Disaster Recovery', desc: 'The plans and infrastructure used to restore a system after a major failure such as losing a data centre or region.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'A Kubernetes controller that adds or removes pod copies based on metrics such as CPU use.' },
    TTL: { full: 'Time To Live', desc: 'How long a record, cache entry or registration stays valid before it expires.' },
    JWT: { full: 'JSON Web Token', desc: 'A signed token that carries user information, letting servers stay stateless because no session lookup is needed.' },
    RED: { full: 'Rate, Errors, Duration', desc: 'Three key metrics for every service: requests per second, how many fail, and how long they take.' },
    CPU: { full: 'Central Processing Unit', desc: 'The processor that does the computing. High CPU use is a common signal for autoscaling.' },
    HTTP: { full: 'HyperText Transfer Protocol', desc: 'The request/response protocol of the web. Status codes such as 429 and 503 tell clients to slow down or retry later.' },
    DB: { full: 'Database', desc: 'A system that stores data durably. Often the hardest part of a system to scale.' },
    CRDT: { full: 'Conflict-free Replicated Data Type', desc: 'A data structure that can be updated in several places at once and always merges to the same result without conflicts.' },
    ELK: { full: 'Elasticsearch, Logstash, Kibana', desc: 'A popular open-source stack for collecting, searching and visualising logs.' },
    SRE: { full: 'Site Reliability Engineering', desc: 'Google’s approach of running operations as a software engineering problem, built on SLOs and error budgets.' },
    'A/B': { full: 'A/B test', desc: 'An experiment that shows two versions to different groups of users to see which performs better.' },
  },
};

export default chapter;
