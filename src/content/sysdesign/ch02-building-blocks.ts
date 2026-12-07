import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: The path of a request ───────────────────────── */
const requestPath: Lesson = {
  id: 'sd-request-path',
  title: 'The Path of a Request',
  minutes: 11,
  level: 'Beginner',
  summary: 'Follow one click from the browser through DNS, a CDN and a load balancer to the app servers, and see why each stop exists.',
  bigIdea: 'A web request is like mailing a letter: look up the address, check if a nearby post office already has what you need, then let a sorter hand it to a free clerk.',
  learn: [
    'Each stop on the road: DNS, CDN, load balancer, app tier',
    'How DNS turns a name into an address, and what TTL means',
    'How a CDN serves files from a nearby copy (hit vs miss)',
    'Why a load balancer sits in front of the app servers',
    'Where the time goes in one request',
  ],
  metrics: ['DNS', 'CDN', 'Total'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'client', kind: 'browser', x: 70, y: 220, label: 'Browser', sub: 'shop.example.com', info: 'The user’s browser or phone app. It starts every request.' },
      { id: 'dns', kind: 'dns', x: 240, y: 100, label: 'DNS', sub: 'name → IP', info: 'The phone book of the Internet. Turns shop.example.com into an IP address like 203.0.113.10.' },
      { id: 'cdn', kind: 'cdn', x: 240, y: 340, label: 'CDN edge', sub: 'nearby copy', info: 'A server near the user that keeps copies of images, CSS and JavaScript.' },
      { id: 'lb', kind: 'lb', x: 430, y: 220, label: 'Load balancer', sub: 'front door', info: 'Receives all dynamic requests and spreads them over the app servers.' },
      { id: 'app1', kind: 'server', x: 620, y: 110, label: 'App server 1', sub: 'business logic', info: 'Runs your code. Stateless, so any server can handle any request.' },
      { id: 'app2', kind: 'server', x: 620, y: 330, label: 'App server 2', sub: 'business logic', info: 'An identical copy of the app server.' },
    ],
    links: [
      { from: 'client', to: 'dns' },
      { from: 'client', to: 'cdn' },
      { from: 'client', to: 'lb' },
      { from: 'cdn', to: 'lb', dashed: true },
      { from: 'lb', to: 'app1' },
      { from: 'lb', to: 'app2' },
    ],
  },
  steps: [
    {
      label: 'Click',
      tag: 'problem',
      title: 'You press Enter on a web address',
      body:
        'You type `shop.example.com` and press Enter. Your browser knows a name, but computers talk with numbers called **IP addresses**. It also has no idea where the shop’s servers live. A lot must happen in the next fraction of a second, and each step exists for a reason.',
      analogy: 'It’s like wanting to send a gift to “Sam’s Shop”. You know the name, but the delivery truck needs a street address.',
      deeper:
        'Before any network call, the browser checks its own caches (browser, then the operating system). Only if both miss does it go to the network.\n\nThe journey: **DNS** (find the address) → **CDN** (maybe answer from a nearby copy) → **load balancer** (pick a server) → **app tier** (run the code) → **database** (data). A typical page load finishes in 100 to 500 ms.',
      scene: {
        active: ['client'],
        hide: ['dns', 'cdn', 'lb', 'app1', 'app2'],
        notes: [{ at: 'client', text: 'GET shop.example.com\nwhere is it?', pos: 'top' }],
      },
    },
    {
      label: 'DNS',
      tag: 'concept',
      title: 'Step 1: DNS finds the address',
      body:
        '**DNS** is the Internet’s phone book. Your browser asks, “What is the address of shop.example.com?” and gets back an IP like `203.0.113.10`. The answer is remembered for a while (its **TTL**, say 60 seconds), so the next visit skips this step.',
      analogy: 'You look up “Sam’s Shop” in a phone book and write the number on a sticky note for later.',
      deeper:
        'Lookup chain: browser cache → OS cache → your ISP’s **recursive resolver** → root servers → `.com` servers → the domain’s **authoritative** server. A cold lookup costs roughly 20 to 120 ms; a cached one is near 0.\n\nDNS can also steer traffic: services like Amazon Route 53 return different IPs by region (**geo-DNS**) or by health. A low TTL (30 to 60 s) lets you move traffic quickly during an outage; a high TTL reduces lookups.',
      callout: { kind: 'tip', text: 'Before a planned migration, lower the TTL a day ahead so the switch takes effect fast.' },
      scene: {
        active: ['client', 'dns'],
        hide: ['cdn', 'lb', 'app1', 'app2'],
        hot: ['client-dns'],
        packets: [
          { path: ['client', 'dns'], label: 'shop.example.com?', tone: 'req' },
          { path: ['dns', 'client'], label: '203.0.113.10', tone: 'res', delay: 1.2 },
        ],
        notes: [{ at: 'dns', text: 'TTL 60 s', tone: 'ctrl', pos: 'right' }],
      },
      metrics: { DNS: '~30 ms' },
    },
    {
      label: 'CDN',
      tag: 'concept',
      title: 'Step 2: the CDN answers from nearby',
      body:
        'The address often points to a **CDN**, a worldwide network of helper servers. If the CDN has a copy of the image or script you asked for (a **hit**), it replies right away from a nearby city. If not (a **miss**), it fetches from the real server once, keeps a copy, and serves everyone after you.',
      analogy: 'It’s like a local corner shop stocking popular items. You do not drive to the faraway factory each time you want milk.',
      deeper:
        'CDNs like Cloudflare, Akamai and Amazon CloudFront have hundreds of **edge locations**. Static files (images, video segments, CSS, JS) have `Cache-Control: max-age=...` headers saying how long to keep them. A good hit ratio is 90 to 99 percent.\n\nNetflix goes further: its own **Open Connect** boxes sit inside ISPs, so most video never crosses the open Internet. Distance matters: light needs about 70 ms one way from New York to Singapore, so nearer is faster.',
      callout: { kind: 'key', text: 'A CDN hit is often 10x faster than going to the origin, and it removes load from your servers.' },
      scene: {
        active: ['client', 'cdn'],
        hide: ['dns', 'lb', 'app1', 'app2'],
        hot: ['client-cdn'],
        packets: [
          { path: ['client', 'cdn'], label: 'GET logo.png', tone: 'req' },
          { path: ['cdn', 'client'], label: 'HIT 12 ms', tone: 'ok', delay: 1.1 },
        ],
        notes: [{ at: 'cdn', text: 'cached copy\n20 ms from user', tone: 'ok', pos: 'right' }],
      },
      metrics: { DNS: '~30 ms', CDN: '~12 ms' },
    },
    {
      label: 'Miss',
      tag: 'technique',
      title: 'Cache miss and dynamic requests',
      body:
        'Some answers cannot be copied: your cart, your name, your orders. These are **dynamic**. They go to the real servers (the **origin**). A CDN miss also goes there once. So requests that need fresh, personal data travel on to the next stop: the front door of the servers, the load balancer.',
      analogy: 'The corner shop sells packaged goods, but a custom cake must be ordered from the bakery itself.',
      deeper:
        'Static content: cache at the CDN. Dynamic content: usually bypass the cache or cache briefly (a few seconds) with careful keys.\n\nMany CDNs also terminate **TLS** at the edge, absorb DDoS floods and can run small pieces of code (edge functions). Between edge and origin they keep warm connections open, which saves handshakes.',
      scene: {
        active: ['client', 'cdn', 'lb'],
        hide: ['dns', 'app1', 'app2'],
        hot: ['client-cdn', 'cdn-lb'],
        packets: [
          { path: ['client', 'cdn'], label: 'GET /cart', tone: 'req' },
          { path: ['cdn', 'lb'], label: 'MISS → origin', tone: 'ctrl', delay: 1.0 },
        ],
      },
    },
    {
      label: 'Balancer',
      tag: 'concept',
      title: 'Step 3: the load balancer picks a server',
      body:
        'One server cannot handle millions of visitors, so there are many. The **load balancer** is the front door. It takes each request and hands it to a server that is healthy and not too busy. Users only know one address. They never see how many servers stand behind it.',
      analogy: 'It’s like a host at a restaurant who points each new guest to a free table, so no waiter is swamped.',
      deeper:
        'The load balancer holds the public IP, terminates **HTTPS**, and forwards plain or re-encrypted traffic to the app tier. It checks server health and removes sick servers from rotation. Examples: Nginx, HAProxy, Envoy, AWS ALB/NLB, Google Cloud Load Balancing.\n\nTo avoid making the load balancer itself a single point of failure, run at least two in an active-active or active-standby pair.',
      callout: { kind: 'warn', text: 'A lone load balancer is a single point of failure. Run it as a pair.' },
      scene: {
        active: ['lb', 'app1', 'app2'],
        hide: ['dns', 'cdn'],
        hot: ['client-lb', 'lb-app1', 'lb-app2'],
        packets: [
          { path: ['client', 'lb', 'app1'], label: 'req 1', tone: 'req' },
          { path: ['client', 'lb', 'app2'], label: 'req 2', tone: 'req', delay: 0.8 },
        ],
      },
    },
    {
      label: 'App tier',
      tag: 'concept',
      title: 'Step 4: the app server does the work',
      body:
        'The chosen **app server** runs your code. It checks who you are, reads data from the database or cache, builds the answer and sends it back. Because all app servers are identical and keep no personal data in memory (**stateless**), any one of them can answer any request.',
      analogy: 'The waiter takes your order, asks the kitchen, and brings the food. Any waiter can serve any table, because the order is written on a ticket, not remembered.',
      deeper:
        'The app tier is where horizontal scaling is easiest: add more identical servers or containers (for example pods in Kubernetes) and the balancer includes them. Session data lives in Redis or in a signed token (JWT), not in server memory.\n\nBehind it sit caches (Redis, Memcached), databases (PostgreSQL, Cassandra) and queues (Kafka), which later chapters cover.',
      scene: {
        active: ['app1'],
        hide: ['dns', 'cdn'],
        hot: ['lb-app1'],
        packets: [{ path: ['lb', 'app1'], label: 'run code', tone: 'data' }],
        notes: [{ at: 'app1', text: 'stateless:\nno user data here', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Response',
      tag: 'recap',
      title: 'The answer travels back',
      body:
        'The app server sends the answer to the load balancer, which returns it to your browser. All together: a quick DNS lookup, a CDN hit for files, and a short trip to a server for personal data. Each stop saves time or adds safety. The browser draws the page, and it feels instant.',
      analogy: 'The letter went out, a clerk replied, and the reply came back by the same route. The whole trip took less time than a blink.',
      deeper:
        'Typical budget for a page (illustrative): DNS 30 ms, TCP and TLS 60 ms, CDN static 15 ms, origin dynamic call 80 ms, render 100 ms: about 300 ms. Reduce it by caching (DNS, CDN, Redis), keeping connections alive (HTTP/2), and placing servers near users.',
      callout: { kind: 'key', text: 'Fast systems avoid work: cache the lookup, cache the file, spread the rest across many servers.' },
      scene: {
        active: ['client', 'dns', 'cdn', 'lb', 'app1', 'app2'],
        packets: [
          { path: ['app1', 'lb', 'client'], label: '200 OK', tone: 'res' },
        ],
      },
      metrics: { DNS: '~30 ms', CDN: '~12 ms', Total: '~300 ms' },
    },
  ],
  devNotes: [
    'Put static assets on a CDN with long Cache-Control headers and versioned file names (app.3f2a.js).',
    'Pick a DNS TTL deliberately: 60 s for things you may need to move, hours for stable records.',
    'Terminate TLS at the edge or load balancer and keep connections to backends alive.',
    'Run at least two load balancers and spread app servers across availability zones.',
  ],
  interview: [
    {
      q: 'Walk me through what happens when you type a URL and press Enter.',
      a: 'The browser checks its caches, then resolves the name via DNS (recursive resolver, root, TLD, authoritative server) to an IP. It opens a TCP connection and a TLS handshake. Static files are usually served from a nearby CDN edge; on a miss the CDN fetches from the origin. Dynamic requests reach a load balancer, which forwards to a healthy stateless app server. The app reads from a cache or database, builds the response and sends it back through the same path. The browser then renders the page.',
    },
    {
      q: 'What is a CDN and when would you not use one?',
      a: 'A CDN is a network of edge servers that cache content near users, which cuts latency, offloads the origin and absorbs traffic spikes and attacks. It is ideal for static and rarely changing content. It is less useful for highly personalised or real-time responses, private data that must not be cached, or tiny user bases in a single region where the added cost and complexity is not worth it.',
    },
    {
      q: 'Why are app servers kept stateless?',
      a: 'If a server keeps user data in its memory, a user must keep hitting that same server, and if it dies the data is lost. Stateless servers keep state in a shared store (Redis, database) or in a token, so any server can handle any request. That lets the load balancer pick freely, makes scaling out and replacing servers trivial and improves fault tolerance.',
    },
  ],
  pitfalls: [
    'Setting a very long DNS TTL and then being unable to redirect traffic during an outage.',
    'Caching personal or private responses on a shared CDN by mistake.',
    'Forgetting the load balancer is itself a component that can fail or become a bottleneck.',
  ],
};

/* ───────────────────────── Lesson 2: Load balancers ───────────────────────── */
const loadBalancers: Lesson = {
  id: 'sd-load-balancers',
  title: 'Load Balancers, Reverse Proxies & Gateways',
  minutes: 13,
  level: 'Intermediate',
  summary: 'How traffic is shared fairly and safely: L4 vs L7, balancing algorithms, health checks, sticky sessions and the gateway layer.',
  bigIdea: 'A load balancer is like a supermarket greeter who sends each shopper to the shortest checkout line, and skips any till that is closed.',
  learn: [
    'Why stateless services make balancing easy',
    'Layer 4 vs Layer 7 load balancing',
    'Round robin, least connections and consistent hashing',
    'Health checks and sticky sessions (and why to avoid them)',
    'How a reverse proxy and an API gateway differ',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'client', kind: 'laptop', x: 80, y: 230, label: 'Clients', sub: 'many users', info: 'Thousands of users sending requests at the same time.' },
      { id: 'gw', kind: 'gateway', x: 270, y: 230, label: 'API gateway', sub: 'auth · limits · routes', info: 'The single entry point for APIs. Checks identity, enforces rate limits and routes to the right service.' },
      { id: 'lb', kind: 'lb', x: 450, y: 230, label: 'Load balancer', sub: 'L4 / L7', info: 'Spreads requests over a pool of servers using an algorithm.' },
      { id: 'a1', kind: 'server', x: 650, y: 110, label: 'Server A', sub: '12 conns', info: 'Healthy and moderately busy.' },
      { id: 'a2', kind: 'server', x: 650, y: 230, label: 'Server B', sub: '3 conns', info: 'Healthy and nearly idle.' },
      { id: 'a3', kind: 'server', x: 650, y: 350, label: 'Server C', sub: 'down', info: 'Failed its health checks, so it receives no traffic.' },
      { id: 'mon', kind: 'monitor', x: 450, y: 370, label: 'Health checker', sub: 'GET /health', info: 'Pings every server every few seconds to see who is alive.' },
    ],
    links: [
      { from: 'client', to: 'gw' },
      { from: 'gw', to: 'lb' },
      { from: 'lb', to: 'a1' },
      { from: 'lb', to: 'a2' },
      { from: 'lb', to: 'a3' },
      { from: 'mon', to: 'lb', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Stateless',
      tag: 'concept',
      title: 'First, make the servers stateless',
      body:
        'A load balancer is easiest when every server is a clone. If a server remembers your shopping cart in its own memory, you must always return to it. A **stateless** server keeps nothing personal. The cart lives in a shared place like Redis. Then any server can serve you, and balancing is simple.',
      analogy: 'It’s like a bank where every teller reads your account from the same computer. You can walk up to any teller.',
      deeper:
        'State can move to: a shared cache (Redis), a database, or the client itself (a signed **JWT** token or cookie). Stateless services also restart and autoscale freely: Kubernetes can kill a pod and start another and nobody notices.\n\nStateful pieces (databases, caches, queues) are scaled with different tools: replication and sharding.',
      callout: { kind: 'key', text: 'Stateless servers + load balancer = easy horizontal scaling.' },
      scene: {
        active: ['lb', 'a1', 'a2'],
        hide: ['gw', 'a3', 'mon'],
        packets: [
          { path: ['client', 'lb', 'a1'], label: 'cart #7', tone: 'req' },
          { path: ['client', 'lb', 'a2'], label: 'cart #7', tone: 'req', delay: 0.9 },
        ],
        notes: [{ at: 'a2', text: 'both work:\ncart is in Redis', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'L4 vs L7',
      tag: 'concept',
      title: 'Layer 4 or Layer 7?',
      body:
        'A **Layer 4** balancer looks only at the connection (IP address and port) and forwards it. It is very fast and simple. A **Layer 7** balancer reads the actual web request: the URL, headers and cookies. It is smarter: it can send `/images` to one group and `/api` to another, at some extra cost.',
      analogy: 'L4 is a mail sorter who reads only the zip code. L7 opens the envelope and reads the letter to decide who should get it.',
      deeper:
        '**L4** (TCP/UDP): no need to decrypt traffic; millions of connections per second; examples AWS NLB, HAProxy in TCP mode, Linux IPVS. Cannot route by path.\n\n**L7** (HTTP): can terminate **TLS**, route by host/path/header, rewrite URLs, compress, add auth and do canary splits; examples Nginx, Envoy, AWS ALB, HAProxy in HTTP mode. Costs more CPU per request.\n\nCommon pattern: an L4 balancer in front for raw speed and high availability, with L7 proxies behind it for smart routing.',
      callout: { kind: 'tip', text: 'Need path- or header-based routing? You need L7. Need raw speed or non-HTTP protocols? L4.' },
      scene: {
        active: ['lb', 'a1', 'a2'],
        hide: ['gw', 'a3', 'mon'],
        notes: [
          { at: 'lb', text: 'L4: IP + port only\nL7: URL, headers, cookies', tone: 'ctrl', pos: 'top' },
        ],
        packets: [
          { path: ['client', 'lb', 'a1'], label: '/api/orders', tone: 'req' },
          { path: ['client', 'lb', 'a2'], label: '/images/cat.png', tone: 'data', delay: 0.9 },
        ],
      },
    },
    {
      label: 'Algorithms',
      tag: 'technique',
      title: 'Round robin and least connections',
      body:
        '**Round robin** hands out requests in turn: A, B, C, A, B, C. It is simple and works when requests cost about the same. **Least connections** gives each new request to the server with the fewest open jobs. It is fairer when some requests are slow and others quick.',
      analogy: 'Round robin is dealing cards one by one to each player. Least connections is a cashier line where you pick the shortest queue.',
      deeper:
        'Variants: **weighted** round robin or least connections (a bigger machine gets more), **least response time**, and **power of two choices**: pick two random servers and send to the less loaded one. It performs almost as well as global least-load with far less coordination and is used in Envoy and many service meshes.\n\nRound robin breaks down when requests vary widely (a 5 ms read vs a 5 s report): one server can pile up slow jobs.',
      scene: {
        active: ['lb', 'a1', 'a2'],
        hide: ['gw', 'a3', 'mon'],
        hot: ['lb-a1', 'lb-a2'],
        packets: [
          { path: ['lb', 'a1'], label: 'req 1', tone: 'req' },
          { path: ['lb', 'a2'], label: 'req 2', tone: 'req', delay: 0.6 },
          { path: ['lb', 'a2'], label: 'req 3 → B has fewer', tone: 'ok', delay: 1.2 },
        ],
        notes: [{ at: 'a1', text: '12 open', tone: 'bad', pos: 'right' }, { at: 'a2', text: '3 open', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Hashing',
      tag: 'technique',
      title: 'Consistent hashing for caches and shards',
      body:
        'Sometimes the same key must go to the same server, like a cache that holds user 42’s data. A simple rule, key mod number-of-servers, breaks when you add a server: almost everything moves. **Consistent hashing** places servers on a ring so that adding one moves only a small slice of keys.',
      analogy: 'Servers are seats around a round table, and each key sits at the next seat clockwise. A new seat only steals guests from its neighbour.',
      deeper:
        'With `hash(key) mod N`, changing N from 3 to 4 remaps about 75 percent of keys, causing a cache stampede. On a **hash ring**, adding a node remaps only about 1/N of keys. To spread load evenly, each real server is placed at many points (**virtual nodes**).\n\nUsed by: Amazon DynamoDB and Apache Cassandra (partitioning), Memcached client libraries, Envoy’s ring-hash and Maglev balancing, and content-aware CDNs.',
      callout: { kind: 'key', text: 'Use consistent hashing when the key must stick to a server and servers come and go.' },
      scene: {
        active: ['lb', 'a1', 'a2', 'a3'],
        hide: ['gw', 'mon'],
        packets: [
          { path: ['lb', 'a1'], label: 'user 42', tone: 'data' },
          { path: ['lb', 'a1'], label: 'user 42', tone: 'data', delay: 1.0 },
          { path: ['lb', 'a2'], label: 'user 77', tone: 'data', delay: 1.6 },
        ],
        notes: [{ at: 'lb', text: 'hash(user) → ring\nsame user, same server', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Health',
      tag: 'technique',
      title: 'Health checks: skip the broken ones',
      body:
        'Servers crash. The balancer keeps asking each one, “Are you OK?”, every few seconds, usually with `GET /health`. If a server fails a few checks in a row, it is taken out of the pool and gets no traffic. When it recovers, it is put back. Users never notice.',
      analogy: 'It’s like a greeter who walks past the checkouts and puts a “closed” sign on any till where the cashier left.',
      deeper:
        '**Passive** checks watch real traffic for errors and timeouts. **Active** checks send probes: a TCP connect, or an HTTP call expecting `200`. Typical settings: every 5 s, mark unhealthy after 3 failures, healthy after 2 successes.\n\nA good `/health` endpoint also tests the dependencies the server truly needs (database reachable?), but a too-deep check can make every server look sick at once if one shared dependency blips. Use **graceful draining** so in-flight requests finish before a server is removed.',
      callout: { kind: 'warn', text: 'A /health that always returns 200 is useless; one that checks everything can cause a full outage. Aim for the middle.' },
      scene: {
        active: ['mon', 'lb', 'a3'],
        hide: ['gw'],
        hot: ['mon-lb'],
        packets: [
          { path: ['mon', 'lb', 'a3'], label: 'GET /health', tone: 'ctrl', lost: true },
          { path: ['lb', 'a2'], label: 'real req', tone: 'ok', delay: 1.4 },
        ],
        notes: [{ at: 'a3', text: 'removed from pool', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Sticky',
      tag: 'tradeoff',
      title: 'Sticky sessions: handy, but a trap',
      body:
        '**Sticky sessions** (session affinity) make the balancer send one user to the same server every time, usually using a cookie. They are a quick fix when a server keeps data in memory. The cost: load gets uneven, and if that server dies, the user loses their session.',
      analogy: 'It’s like always sending a customer to the same waiter. That is fine until the waiter goes on break and takes the order details with them.',
      deeper:
        'Stickiness is needed by some legacy apps, WebSockets (one long connection) and per-server caches. But it fights even balancing: a heavy user pins a server, and rolling deploys lose sessions.\n\nPrefer stateless servers with sessions in Redis. If you must be sticky, use short cookies and make the app tolerate losing the session.',
      callout: { kind: 'tip', text: 'Sticky sessions treat a symptom. Moving the state out of the server fixes the cause.' },
      scene: {
        active: ['lb', 'a1'],
        hide: ['gw', 'mon'],
        hot: ['lb-a1'],
        packets: [
          { path: ['client', 'lb', 'a1'], label: 'cookie=A', tone: 'req' },
          { path: ['client', 'lb', 'a1'], label: 'cookie=A', tone: 'req', delay: 1.0 },
        ],
        notes: [{ at: 'a1', text: 'overloaded:\nall heavy users here', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Gateway',
      tag: 'concept',
      title: 'Reverse proxy and API gateway',
      body:
        'A **reverse proxy** sits in front of servers and talks to clients on their behalf. It hides the real servers, can cache, compress and add HTTPS. An **API gateway** is a smarter reverse proxy for APIs. It checks who you are, limits how often you can call, and routes `/orders` and `/users` to different services.',
      analogy: 'A reverse proxy is a company’s front desk. The API gateway is a front desk that also checks your badge and sends you to the right department.',
      deeper:
        '**Reverse proxy**: Nginx, HAProxy, Envoy, Caddy. Functions: load balancing, TLS termination, caching, compression, hiding backend topology.\n\n**API gateway**: Kong, AWS API Gateway, Apigee, Envoy-based gateways. Adds authentication (OAuth/JWT), rate limiting, request transformation, routing to microservices, metrics and versioning. Netflix built Zuul for this role.\n\nDon’t put business logic in the gateway. Keep it thin, and run it redundantly because every request passes through it.',
      scene: {
        active: ['client', 'gw', 'lb'],
        hide: ['mon'],
        hot: ['client-gw', 'gw-lb'],
        packets: [
          { path: ['client', 'gw'], label: 'token + req', tone: 'req' },
          { path: ['gw', 'lb', 'a2'], label: 'checked ✓', tone: 'ok', delay: 1.1 },
        ],
        notes: [{ at: 'gw', text: 'auth · rate limit\nroute by path', tone: 'ctrl', pos: 'top' }],
      },
    },
  ],
  devNotes: [
    'Expose a lightweight /health (process alive) and a separate /ready (dependencies OK) endpoint.',
    'Start with round robin or least connections; reach for consistent hashing only when keys must stick.',
    'Enable connection draining so deploys do not cut off in-flight requests.',
    'Put timeouts, retries (with limits) and circuit breakers at the proxy layer, not only in each service.',
    'Keep gateways thin and replicated; they are on the path of every request.',
  ],
  interview: [
    {
      q: 'Explain Layer 4 vs Layer 7 load balancing.',
      a: 'L4 balancers work on transport-level data (IP and port) and just forward connections, so they are very fast, protocol-agnostic and cheap on CPU, but cannot see URLs or headers. L7 balancers understand HTTP: they can terminate TLS, route by host, path or header, do canary releases, add headers and make smarter decisions, at the cost of more CPU and latency. A common setup is an L4 layer for scale and availability in front of L7 proxies like Envoy or Nginx for routing.',
    },
    {
      q: 'How does consistent hashing work and why use it?',
      a: 'Servers and keys are hashed onto a ring. Each key belongs to the first server clockwise. When a server is added or removed, only the keys between it and its neighbour move, about 1/N of the total, instead of nearly all keys as with hash mod N. Virtual nodes spread each server over many ring points for even load. It is used in distributed caches, Cassandra and DynamoDB partitioning and for session-affinity routing.',
    },
    {
      q: 'What problems do sticky sessions cause and what is the alternative?',
      a: 'They create uneven load because heavy users pin to one server, they lose the session when that server fails or is deployed, and they block clean autoscaling. The alternative is stateless servers: put session data in Redis or a database, or in a signed token such as a JWT, so the balancer can use any server for any request.',
    },
    {
      q: 'What is the difference between a load balancer, reverse proxy and API gateway?',
      a: 'They overlap. A load balancer distributes traffic across servers. A reverse proxy stands in front of servers on behalf of clients, which can include balancing, TLS termination, caching and compression. An API gateway is a reverse proxy specialised for APIs, adding authentication, rate limiting, request routing between microservices, versioning and analytics. One product, such as Envoy or Nginx, can play all three roles.',
    },
  ],
  pitfalls: [
    'Letting the load balancer become the single point of failure by running just one.',
    'Using round robin when request costs vary wildly, so one server drowns in slow jobs.',
    'Health checks that are too shallow (always 200) or so deep that one dependency blip empties the pool.',
    'Putting heavy business logic inside the API gateway.',
  ],
};

/* ───────────────────────── Lesson 3: API design ───────────────────────── */
const apiDesign: Lesson = {
  id: 'sd-api-design',
  title: 'API Design: REST, gRPC, GraphQL & Safe Retries',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Choose the right API style, then make it safe at scale with pagination, idempotency keys, versioning and rate-limit headers.',
  bigIdea: 'An API is a restaurant menu and ordering rules: clear dishes, a way to ask for the next page of the menu, and a promise you will not be charged twice if you repeat an order.',
  learn: [
    'REST vs gRPC vs GraphQL, and when each fits',
    'Pagination: offset vs cursor',
    'Idempotency keys so retries never double-charge',
    'Versioning an API without breaking clients',
    'Rate-limit headers and the 429 status code',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'client', label: 'Client app', kind: 'phone' },
      { id: 'api', label: 'API gateway', kind: 'gateway' },
      { id: 'db', label: 'Orders / payments DB', kind: 'db' },
    ],
    messages: [
      { from: 'client', to: 'api', label: 'GET /v1/orders?limit=2', tone: 'req', detail: 'Version in the path, page size in the query.' },
      { from: 'api', to: 'client', label: '200 {items:[…2], next_cursor:"abc"}', tone: 'res', detail: 'X-RateLimit-Remaining: 99' },
      { from: 'client', to: 'api', label: 'GET /v1/orders?limit=2&cursor=abc', tone: 'req', detail: 'Ask for the next page.' },
      { from: 'api', to: 'client', label: '200 {items:[…2], next_cursor:null}', tone: 'res', detail: 'null means the last page.' },
      { from: 'client', to: 'api', label: 'POST /v1/payments  Idempotency-Key: 7f3a', tone: 'req', detail: '{ "amount": 4999 }' },
      { from: 'api', to: 'db', label: 'charge once + store key 7f3a', tone: 'data' },
      { from: 'api', to: 'client', label: '201 Created  (response lost!)', tone: 'bad', lost: true, detail: 'The network drops the reply.' },
      { from: 'client', to: 'api', label: 'RETRY POST … Idempotency-Key: 7f3a', tone: 'ctrl', detail: 'Same key, same request.' },
      { from: 'api', to: 'client', label: '201 Created  (saved result, no 2nd charge)', tone: 'ok' },
      { from: 'client', to: 'api', label: '… 101st request this minute', tone: 'req' },
      { from: 'api', to: 'client', label: '429 Too Many Requests  Retry-After: 30', tone: 'bad', detail: 'X-RateLimit-Remaining: 0' },
    ],
  },
  steps: [
    {
      label: 'Styles',
      tag: 'concept',
      title: 'Three ways to talk to a server',
      body:
        'An **API** is the set of rules for how programs talk. **REST** uses web addresses and simple verbs (GET, POST) and is easy for everyone. **gRPC** is a fast, compact way for servers to call each other. **GraphQL** lets the app ask for exactly the fields it wants. Pick the one that fits the job.',
      analogy: 'REST is ordering from a fixed menu. gRPC is a kitchen shouting short codes between chefs. GraphQL is telling the chef exactly which ingredients you want on the plate.',
      deeper:
        '**REST** (over HTTP + **JSON**): resources as nouns (`/v1/orders/42`), verbs via HTTP methods, cacheable GETs, huge tooling. Best for public APIs.\n\n**gRPC** (HTTP/2 + Protocol Buffers): binary, strongly typed contracts, streaming, 5 to 10x smaller payloads than JSON. Best for service-to-service calls inside a data centre; used widely at Google, Netflix and Uber. Hard to call straight from a browser.\n\n**GraphQL**: one endpoint, the client picks fields, fixes over-fetching and many round trips (used by GitHub and Shopify). Costs: caching is harder, and expensive queries need limits.',
      callout: { kind: 'tip', text: 'Rule of thumb: REST for public APIs, gRPC between internal services, GraphQL when many different clients need different shapes of data.' },
      scene: { upTo: 0 },
    },
    {
      label: 'REST',
      tag: 'technique',
      title: 'REST: nouns in the URL, verbs in the method',
      body:
        'In REST, the web address names a **thing** (`/orders`) and the method says what to do: GET reads, POST creates, PUT or PATCH changes, DELETE removes. Answers carry a number: 200 means OK, 404 not found, 500 server broke. Keep names plural and simple.',
      analogy: 'It’s like a library: the shelf label says which books, and the action is borrow, return or donate.',
      deeper:
        'Good habits: `GET /v1/orders/42` (not `/getOrder?id=42`), `POST /v1/orders` returns **201** plus a `Location` header, errors return JSON like `{ "error": "invalid_amount" }` with a fitting status (400 client mistake, 401 not signed in, 403 forbidden, 404, 409 conflict, 429 too many, 5xx server fault).\n\n`GET`, `PUT` and `DELETE` are meant to be **idempotent** (repeating has the same effect); `POST` is not by default.',
      scene: { upTo: 2, hi: [0] },
    },
    {
      label: 'Pagination',
      tag: 'technique',
      title: 'Pagination: do not send a million rows',
      body:
        'A user may have a million orders. Sending them all would be slow and heavy. So the API sends a **page** at a time, like 20 items, plus a note about where the next page starts. The client asks again, with that note, until there are no more pages.',
      analogy: 'It’s like a book. You read a page, then use a bookmark to find where to continue, instead of copying the whole book.',
      deeper:
        '**Offset pagination** (`?offset=40&limit=20`): easy, supports “jump to page 7”, but slow on large offsets (the database still skips 40,000 rows) and can show duplicates or skip items when data changes mid-way.\n\n**Cursor pagination** (`?cursor=abc`): the cursor encodes the last item seen (for example its id or timestamp). Stable and fast with an index, used by Twitter, Stripe and Slack. Cost: no random page jumps.\n\nAlways cap `limit` (for example max 100).',
      callout: { kind: 'key', text: 'For feeds and large or changing lists, prefer cursor pagination.' },
      scene: { upTo: 4, hi: [2, 3] },
    },
    {
      label: 'Idempotency',
      tag: 'technique',
      title: 'Idempotency keys: safe retries',
      body:
        'Networks drop messages. If you pay and the reply is lost, you retry, but you must not be charged twice. So the client adds a unique **idempotency key** to the request. The server remembers it. When the same key comes again, the server returns the saved answer instead of doing the work again.',
      analogy: 'It’s like a ticket number at a deli. If you shout your order twice, the server sees the same ticket and gives you one sandwich.',
      deeper:
        '**Idempotent** means doing it many times has the same result as doing it once. Stripe popularised the `Idempotency-Key` header: the client generates a UUID per logical action; the server stores `key → response` for around 24 hours, ideally in the same transaction as the work.\n\nIf a second request with the same key arrives while the first is still running, return `409` or wait. If the key is reused with a different body, return an error.\n\nThis matters for payments, orders, emails and anything run by retries, queues or at-least-once delivery.',
      callout: { kind: 'warn', text: 'Retries without idempotency turn a network blip into a double charge.' },
      scene: { upTo: 9, hi: [4, 5, 7, 8] },
    },
    {
      label: 'Versioning',
      tag: 'technique',
      title: 'Versioning: change without breaking clients',
      body:
        'Apps in the wild cannot all update at once. If you rename a field, old phone apps break. So the API carries a **version**, like `/v1/orders`. When you must make a breaking change, you add `/v2` and keep `/v1` alive for a while. Most small changes, such as adding a field, need no new version.',
      analogy: 'It’s like a plug shape. You cannot change the shape overnight, or every old appliance stops working.',
      deeper:
        '**Safe (non-breaking) changes**: adding optional fields, adding new endpoints. **Breaking changes**: removing or renaming fields, changing types or meanings.\n\nSchemes: URL path (`/v1/`, simplest and most common), header (`Accept: application/vnd.shop.v2+json`) or date-based (Stripe pins each account to a date version). Publish a deprecation timetable, send `Sunset` headers and monitor who still calls old versions before switching them off.\n\ngRPC and Protocol Buffers are designed for **backward compatibility**: never reuse a field number.',
      scene: { upTo: 4, hi: [0] },
    },
    {
      label: 'Rate limit',
      tag: 'technique',
      title: 'Rate limits and the 429 response',
      body:
        'One noisy client could slow everyone down. So the API sets a limit, like 100 requests per minute. Each answer tells the client how many are left in **headers**. If the client goes over, the server replies **429 Too Many Requests** and says how long to wait. Polite clients back off.',
      analogy: 'It’s like a water fountain with a timer. Everyone gets a fair drink, and if you take too many, you must wait a bit.',
      deeper:
        'Common headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and on 429 a `Retry-After: 30` header (the IETF is standardising `RateLimit` headers). Limits are applied per API key, user or IP, usually at the gateway, often using a **token bucket** counted in Redis.\n\nClients should respect `Retry-After`, use **exponential backoff with jitter**, and never retry in a tight loop. GitHub allows 5,000 requests per hour per user; Stripe returns 429 under heavy load.',
      callout: { kind: 'tip', text: 'Return clear rate-limit headers on every response so clients can slow down before they are blocked.' },
      scene: { upTo: 11, hi: [9, 10] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'A well-behaved API',
      body:
        'A good API is predictable and safe. It uses a **style** that fits (REST, gRPC or GraphQL), returns **pages** with cursors, accepts **idempotency keys** on risky actions, carries a **version** and tells clients their **rate limit**. Together these let apps retry, grow and change without breaking users.',
      analogy: 'A well-run restaurant: clear menu, bookmarks in the long wine list, no double bills, old dishes kept while new ones are introduced, and a fair limit per table.',
      deeper:
        'Checklist for any new endpoint: noun-based path, correct verbs and status codes, pagination with a max limit, idempotency for unsafe operations, consistent error format, authentication, rate limits, a version and good documentation (OpenAPI for REST, `.proto` files for gRPC).',
      scene: { upTo: 11, hi: [0, 2, 4, 7, 10] },
    },
  ],
  devNotes: [
    'Use an OpenAPI spec or .proto file as the single source of truth and generate clients from it.',
    'Cap every list endpoint (default 20, max 100) and prefer cursor pagination for big or changing data.',
    'Require Idempotency-Key on POSTs that move money or send messages; store the result with the work in one transaction.',
    'Never break /v1. Add fields, deprecate loudly, and watch usage before removal.',
    'Return a consistent error body and always include Retry-After on 429 and 503.',
  ],
  interview: [
    {
      q: 'REST vs gRPC vs GraphQL: how do you choose?',
      a: 'REST is the default for public APIs: simple, cacheable, works everywhere and has the richest tooling. gRPC suits internal service-to-service calls because it uses HTTP/2 and binary Protocol Buffers for low latency, strict contracts and streaming, but is awkward from browsers. GraphQL fits product APIs with many different clients, such as web and mobile, that need different shapes of data and want to avoid over-fetching and multiple round trips, but needs query cost limits and is harder to cache. Many companies mix them: GraphQL or REST at the edge and gRPC inside.',
    },
    {
      q: 'Offset vs cursor pagination: what are the trade-offs?',
      a: 'Offset is simple and allows jumping to any page, but large offsets are slow because the database scans and discards rows, and results can duplicate or skip items if data is inserted while paging. Cursor pagination encodes the last seen key (id or timestamp) and queries rows after it, which is fast with an index and stable under changes, but cannot jump to arbitrary pages. I use cursors for feeds, timelines and large collections and offsets for small admin lists.',
    },
    {
      q: 'How do you make a payment API safe to retry?',
      a: 'With idempotency keys. The client generates a unique key per logical operation and sends it in a header. The server, in the same transaction that performs the charge, stores the key and the response. A repeat with the same key returns the stored response without a second charge; a concurrent duplicate gets a conflict or waits; the same key with a different payload is rejected. Keys expire after about a day. The same idea protects consumers of at-least-once queues.',
    },
    {
      q: 'How would you implement rate limiting for an API?',
      a: 'At the gateway, keyed by API key, user or IP, using a token bucket or sliding-window counter stored in Redis so all gateway instances share state. Each request atomically decrements a counter, often with a small Lua script. Responses carry X-RateLimit-Limit, Remaining and Reset headers, and rejected requests get 429 with Retry-After. Clients should back off exponentially with jitter. I also set different tiers per customer and stricter limits on expensive endpoints.',
    },
  ],
  pitfalls: [
    'Returning unbounded lists with no pagination or no maximum page size.',
    'Making POST retries unsafe: automatic retries then double-charge or double-send.',
    'Breaking changes in place (renaming a field) instead of adding a new version.',
    'Retrying immediately and forever after a 429, which makes the overload worse.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sd-building-blocks',
  num: 2,
  title: 'Network Building Blocks',
  blurb: 'The path of a request through DNS, CDN, load balancers and gateways, and how to design APIs that scale and survive retries.',
  lessons: [requestPath, loadBalancers, apiDesign],
  quiz: [
    {
      q: 'What does DNS do in the path of a request?',
      options: ['Encrypts the traffic', 'Turns a domain name into an IP address', 'Balances load between servers', 'Stores user sessions'],
      answer: 1,
      explain: 'DNS is the Internet’s phone book: it maps names like shop.example.com to IP addresses.',
    },
    {
      q: 'A CDN “cache miss” means:',
      options: ['The CDN is down', 'The edge has no copy and fetches it from the origin', 'The user is blocked', 'The file was deleted forever'],
      answer: 1,
      explain: 'On a miss the edge asks the origin once, stores the copy and serves later users from it.',
    },
    {
      q: 'Which feature requires a Layer 7 load balancer?',
      options: ['Forwarding raw TCP connections', 'Routing /api and /images to different server pools', 'Balancing by IP address only', 'Forwarding UDP packets'],
      answer: 1,
      explain: 'Routing by URL path needs the balancer to read the HTTP request, which only L7 does.',
    },
    {
      q: 'Why is consistent hashing preferred over hash(key) mod N for a cache cluster?',
      options: ['It uses less memory', 'Adding or removing a server remaps only a small share of keys', 'It is always faster to compute', 'It removes the need for replicas'],
      answer: 1,
      explain: 'With mod N, changing N moves most keys. A hash ring moves only about 1/N of them.',
    },
    {
      q: 'What is the purpose of an Idempotency-Key header on a payment request?',
      options: ['To encrypt the card number', 'To make retries return the same result without charging twice', 'To raise the rate limit', 'To choose the API version'],
      answer: 1,
      explain: 'The server stores the result under the key and replays it for duplicates, so retries are safe.',
    },
    {
      q: 'A client exceeds its rate limit. Which response is correct?',
      options: ['200 OK with an empty body', '404 Not Found', '429 Too Many Requests with Retry-After', '301 Moved Permanently'],
      answer: 2,
      explain: '429 tells the client it is sending too much, and Retry-After says how long to wait.',
    },
  ],
  terms: {
    DNS: { full: 'Domain Name System', desc: 'The Internet’s phone book. It turns names like shop.example.com into IP addresses.' },
    TTL: { full: 'Time To Live', desc: 'How long an answer (like a DNS record or cached file) may be reused before it must be refreshed.' },
    CDN: { full: 'Content Delivery Network', desc: 'Servers around the world that keep copies of files close to users so they load faster.' },
    IP: { full: 'Internet Protocol', desc: 'The system of numeric addresses and packet delivery that lets computers find each other.' },
    TCP: { full: 'Transmission Control Protocol', desc: 'A reliable way to send data between two computers; it numbers and acknowledges every piece.' },
    UDP: { full: 'User Datagram Protocol', desc: 'A fast, no-guarantees way to send data without setting up a connection.' },
    TLS: { full: 'Transport Layer Security', desc: 'The encryption that keeps web traffic private. It is the “S” in HTTPS.' },
    HTTP: { full: 'HyperText Transfer Protocol', desc: 'The language browsers and servers use to exchange web pages and API data.' },
    HTTPS: { full: 'HTTP Secure', desc: 'HTTP carried inside TLS encryption.' },
    L4: { full: 'Layer 4 (transport layer)', desc: 'Load balancing that looks only at IP address and port (TCP/UDP), not at the web request.' },
    L7: { full: 'Layer 7 (application layer)', desc: 'Load balancing that reads the HTTP request (URL, headers, cookies) to route it.' },
    API: { full: 'Application Programming Interface', desc: 'The rules and endpoints that let one program use another.' },
    REST: { full: 'Representational State Transfer', desc: 'An API style where URLs name things and HTTP methods (GET, POST…) say what to do.' },
    gRPC: { full: 'gRPC Remote Procedure Call', desc: 'A fast API framework from Google that uses HTTP/2 and Protocol Buffers, popular between internal services.' },
    GraphQL: { full: 'Graph Query Language', desc: 'An API style where the client asks for exactly the fields it needs from a single endpoint.' },
    JSON: { full: 'JavaScript Object Notation', desc: 'A simple text format for data, like {"name":"Sam"}.' },
    JWT: { full: 'JSON Web Token', desc: 'A signed token that proves who a user is without the server storing a session.' },
    RPS: { full: 'Requests Per Second', desc: 'How many requests arrive each second.' },
    UUID: { full: 'Universally Unique Identifier', desc: 'A long random ID that is practically guaranteed to be unique.' },
    ISP: { full: 'Internet Service Provider', desc: 'The company that connects you to the Internet.' },
    DDoS: { full: 'Distributed Denial of Service', desc: 'An attack that floods a service with traffic from many machines to knock it offline.' },
    OAuth: { full: 'Open Authorization', desc: 'A standard way to let an app act for a user without sharing the password.' },
    CPU: { full: 'Central Processing Unit', desc: 'The chip that runs program instructions.' },
  },
};

export default chapter;
