import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: Load balancers ───────────────────────── */
const loadBalancers: Lesson = {
  id: 'load-balancers',
  title: 'Load Balancers',
  minutes: 13,
  level: 'Intermediate',
  summary: 'One server can only do so much. A load balancer shares the work among many servers, so your site stays fast and keeps working.',
  bigIdea: 'A load balancer is like the host at a busy restaurant door: it greets every guest and sends them to a waiter who is free.',
  learn: [
    'Why sharing work between servers makes a site faster and harder to break',
    'The difference between L4 and L7 load balancers (how much of a message they read)',
    'Simple ways to pick a server: taking turns, least busy, and “same key, same server”',
    'How health checks, sticky sessions and TLS termination work',
    'Why a load balancer is a reverse proxy, and the extra jobs it can do',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'c1', kind: 'laptop', x: 80, y: 110, label: 'Web users', info: 'Thousands of browsers, all connecting to one name: shop.example.com.' },
      { id: 'c2', kind: 'phone', x: 80, y: 230, label: 'Mobile app', info: 'The mobile app calls the same API through the same load balancer.' },
      { id: 'lb', kind: 'lb', x: 250, y: 170, label: 'Load balancer', sub: 'VIP 203.0.113.10', info: 'The only address clients see. It picks a backend for every connection or request.' },
      { id: 's1', kind: 'server', x: 450, y: 90, label: 'app-1', sub: '10.0.1.11', info: 'Identical copy of the application. Any server can handle any request if the app is stateless.' },
      { id: 's2', kind: 'server', x: 450, y: 210, label: 'app-2', sub: '10.0.1.12', info: 'Identical copy of the application.' },
      { id: 's3', kind: 'server', x: 450, y: 330, label: 'app-3', sub: '10.0.1.13', info: 'Identical copy of the application.' },
      { id: 'db', kind: 'db', x: 650, y: 210, label: 'Shared state', sub: 'Postgres + Redis', info: 'Sessions and data live here, not on the app servers, so any server can serve any user.' },
    ],
    links: [
      { from: 'c1', to: 'lb' },
      { from: 'c2', to: 'lb' },
      { from: 'lb', to: 's1' },
      { from: 'lb', to: 's2' },
      { from: 'lb', to: 's3' },
      { from: 's1', to: 'db', dashed: true },
      { from: 's2', to: 'db', dashed: true },
      { from: 's3', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'One server',
      tag: 'problem',
      title: 'One server can’t do it all',
      body: 'Imagine your online shop runs on just **one server** (a computer that answers visitors). On a sale day, three times more people show up. The server gets so busy that pages take 4 seconds instead of a blink. And if that one server breaks, the whole shop closes. A bigger computer helps for a while, but it is still just one.',
      analogy: 'It’s like a restaurant with only one waiter. On a busy night everyone waits, and if the waiter gets sick, nobody eats.',
      deeper:
        'Your shop runs on one server. On a sale day traffic triples, the CPU hits 98% and response times go from 80 ms to 4 s. Worse, when you deploy or the disk fails, the whole site is down.\n\nA bigger machine (**vertical scaling**) helps for a while, but it has a ceiling and is still one box. You need several servers, and something to share the work between them.',
      scene: {
        hide: ['lb', 's2', 's3'],
        active: ['s1'],
        packets: [
          { path: ['c1', 's1'], label: 'GET /', tone: 'req' },
          { path: ['c2', 's1'], label: 'GET /api', tone: 'req', delay: 0.5 },
        ],
        notes: [{ at: 's1', text: 'CPU 98%\nsingle point of failure', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Balance',
      tag: 'concept',
      title: 'One door, many servers',
      body: 'So you set up three identical servers. In front of them you put a **load balancer** (a helper that shares out the work). Visitors only ever see one address: the load balancer’s. It sends each visitor to one of the servers. Busy? Add a fourth server. One breaks? The others keep going. This works best when servers don’t keep private notes about visitors.',
      analogy: 'Think of the host at the restaurant door. Guests only talk to the host, who sends each group to a free waiter. When it gets busy, you just hire more waiters.',
      deeper:
        'Put a **load balancer** in front of three identical servers. DNS points `shop.example.com` at the balancer’s **VIP** `203.0.113.10`; clients never see the servers’ private IPs.\n\nThe balancer spreads connections across the pool. Need more capacity? Add `app-4` (**horizontal scaling**). One server dies? The others carry on. This only works cleanly if the servers are **stateless** and keep sessions in a shared store.',
      callout: { kind: 'key', text: 'A load balancer gives you more power (more servers) and fewer breakdowns (one can fail), all behind one address that never changes.' },
      scene: {
        active: ['lb'],
        hot: ['c1-lb', 'c2-lb'],
        packets: [
          { path: ['c1', 'lb', 's1'], label: 'req A', tone: 'req' },
          { path: ['c2', 'lb', 's2'], label: 'req B', tone: 'req', delay: 0.6 },
        ],
      },
    },
    {
      label: 'L4 vs L7',
      tag: 'concept',
      title: 'L4 vs L7: a quick peek or a full read?',
      body: 'Load balancers come in two kinds. An **L4** balancer only looks at the address and **port** (the door number for a program) on each message. It is very fast. An **L7** balancer opens the message and reads what you asked for, like `/api` or `/images`. That lets it make smarter choices, like sending picture requests to picture servers. Reading takes more work, so it is a bit slower.',
      analogy: 'An L4 host just counts heads: “Table for two? Go to waiter 3.” An L7 host reads your order first: “Pizza? Go to the pizza counter.”',
      deeper:
        '- **L4** (transport) balancers see only IPs and ports. They forward whole TCP or UDP connections without reading the data: very fast, protocol-agnostic. Examples: AWS NLB, HAProxy in TCP mode, Linux IPVS.\n- **L7** (application) balancers read the HTTP request. They can route `/api/*` to one pool and `/images/*` to another, by host header or cookie, and rewrite headers. Examples: AWS ALB, nginx, Envoy, HAProxy in HTTP mode.\n\nL7 costs more CPU because it must parse (and usually decrypt) every request.',
      scene: {
        active: ['lb'],
        packets: [
          { path: ['c1', 'lb', 's1'], label: '/api/cart', tone: 'req' },
          { path: ['c2', 'lb', 's3'], label: '/images/1.png', tone: 'data', delay: 0.6 },
        ],
        tables: [
          {
            title: 'L4 vs L7',
            cols: ['', 'L4', 'L7'],
            rows: [
              ['Sees', 'IP + port', 'HTTP: path, headers'],
              ['Routes by', 'connection', 'request'],
              ['TLS', 'passes through', 'terminates'],
              ['Speed', 'very high', 'high'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Algorithms',
      tag: 'technique',
      title: 'Taking turns, or picking the least busy',
      body: 'How does the balancer choose a server? The simplest way is **round robin**: server 1, then 2, then 3, then back to 1. It is fair when every job is about the same size. But some jobs take a moment and others take ages. Then **least connections** works better: send the next visitor to the server with the fewest people right now.',
      analogy: 'Round robin is like dealing cards: one each, in order. Least connections is like a supermarket, where you join the checkout with the shortest line.',
      deeper:
        '- **Round robin**: 1 → 2 → 3 → 1 … Simple and fair when every request costs about the same.\n- **Weighted round robin**: a server twice as big gets twice the share.\n- **Least connections**: send the next request to the server with the fewest active connections. Better when some requests take 10 ms and others 10 s, such as uploads or reports.\n\nOther options include least response time and “power of two random choices”: pick two at random, use the less busy one.',
      scene: {
        active: ['s1', 's2', 's3'],
        packets: [
          { path: ['c1', 'lb', 's1'], label: '#1', tone: 'req' },
          { path: ['c1', 'lb', 's2'], label: '#2', tone: 'req', delay: 0.8 },
          { path: ['c2', 'lb', 's3'], label: '#3', tone: 'req', delay: 1.6 },
        ],
        tables: [
          {
            title: 'Active connections',
            cols: ['Server', 'Conns', 'Next?'],
            rows: [
              ['app-1', '42', ''],
              ['app-2', '17', '← least conns'],
              ['app-3', '39', ''],
            ],
            hi: [1],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Hashing',
      tag: 'technique',
      title: 'Same key, same server',
      body: 'Sometimes one server keeps the notes for a certain user, say user 42. Then user 42 should always go to that same server. A **hash** (a math trick that turns a name into a number) can pick the server. **Consistent hashing** is a clever kind: when you add or remove a server, only a few users move. Most keep their usual server.',
      analogy: 'It’s like regulars who always sit in the same waiter’s section, because that waiter knows their usual order. Hire a new waiter, and only a few tables move over.',
      deeper:
        'Sometimes you want a given key to always land on the same server, for example a cache shard for `user:42`. Plain `hash(key) % N` breaks badly: change N from 3 to 4 and about 75% of keys move.\n\n**Consistent hashing** places servers and keys on a ring; each key goes to the next server clockwise. Adding or removing a server moves only about **1/N** of the keys. It powers memcached clients, Envoy’s ring hash and Maglev.',
      callout: { kind: 'tip', text: 'Use consistent hashing when servers keep their own notes (like caches). If servers keep no notes, “least busy” is usually better.' },
      scene: {
        active: ['s2'],
        packets: [
          { path: ['c1', 'lb', 's2'], label: 'user:42', tone: 'data' },
          { path: ['c2', 'lb', 's2'], label: 'user:42', tone: 'data', delay: 1.4 },
        ],
        tables: [
          {
            title: 'hash(key) on the ring',
            cols: ['Key', 'Server'],
            rows: [
              ['user:42', 'app-2'],
              ['user:7', 'app-1'],
              ['user:99', 'app-3'],
            ],
            hi: [0],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Health',
      tag: 'technique',
      title: 'Health checks: skip the sick server',
      body: 'The balancer checks on every server every few seconds. It asks “Are you OK?” by visiting a page like `/healthz`. If a server fails to answer 3 times in a row, it is marked **unhealthy** and gets no more visitors. Once it answers properly again, it is let back in. This way visitors never get sent to a broken server.',
      analogy: 'It’s like the restaurant host glancing at each waiter. If one has gone home sick, the host stops sending guests to that section.',
      deeper:
        'The balancer probes every backend, for example `GET /healthz` every 5 s with a 2 s timeout. After 3 failures in a row, `app-3` is marked **unhealthy** and taken out of rotation; after 2 successes it comes back.\n\nA good health endpoint checks that the app can actually serve, but should not fail just because a shared dependency is slow, or every server fails at once.',
      callout: { kind: 'warn', text: 'When you update a server, let it finish with its current visitors before you take it away. This is called **draining**.' },
      scene: {
        dim: ['s3'],
        active: ['s1', 's2'],
        packets: [
          { path: ['lb', 's1'], label: '/healthz 200', tone: 'ok' },
          { path: ['lb', 's2'], label: '/healthz 200', tone: 'ok', delay: 0.4 },
          { path: ['lb', 's3'], label: '/healthz', tone: 'bad', lost: true, delay: 0.8 },
        ],
        notes: [{ at: 's3', text: '3 failed checks\n→ out of rotation', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Sticky',
      tag: 'tradeoff',
      title: 'Sticky sessions: handy, but risky',
      body: 'Some apps keep your shopping cart in one server’s memory. Then you must go back to that same server every time. **Sticky sessions** do this, often with a **cookie** (a small note your browser carries). The downside: one server can end up with all the busy shoppers. And if it breaks, those carts are lost. It is safer to keep carts in a shared store every server can read.',
      analogy: 'Imagine your waiter keeps your order in their head. You must always get the same waiter, and if they leave, your order is gone. Writing orders on a shared board is safer.',
      deeper:
        'If an app keeps the user’s session in its own memory, the next request must return to the same server. **Sticky sessions** do this with a cookie (for example `AWSALB`) or by hashing the client IP.\n\nThe costs: load becomes uneven (one server gets the heavy users), and when that server dies, its users lose their sessions. The better fix is to make servers stateless and keep sessions in Redis or a signed token.',
      scene: {
        active: ['s1', 'db'],
        hot: ['lb-s1'],
        packets: [
          { path: ['c1', 'lb', 's1'], label: 'cookie: srv=app-1', tone: 'ctrl' },
          { path: ['s1', 'db'], label: 'session lookup', tone: 'data', delay: 2.4 },
        ],
      },
    },
    {
      label: 'TLS',
      tag: 'technique',
      title: 'Unlocking messages at the door',
      body: 'Web messages are usually locked with **TLS** (encryption that keeps them secret). The load balancer can hold the key and unlock each message at the door. This is called **TLS termination**. Now it can read the request and pick the right server, and the servers do less work. It also adds a note called `X-Forwarded-For` saying who the visitor really was.',
      analogy: 'It’s like the host opening sealed envelopes at the door, reading each order, and pinning on a note saying who sent it before passing it to the kitchen.',
      deeper:
        'An L7 balancer usually **terminates TLS**: it holds the certificate, decrypts the request, makes its routing decision and forwards it. Certificates live in one place and backends are spared the crypto work.\n\nThe backend then sees the balancer’s IP, so the original client is passed in headers: `X-Forwarded-For: 49.36.10.7` and `X-Forwarded-Proto: https`. For compliance, many teams **re-encrypt** to the backend (TLS end to end); an L4 balancer can also simply pass TLS through.',
      scene: {
        active: ['lb'],
        packets: [
          { path: ['c1', 'lb'], label: 'TLS (encrypted)', tone: 'ctrl' },
          { path: ['lb', 's2'], label: 'HTTP + X-Forwarded-For', tone: 'req', delay: 1.3 },
        ],
        notes: [{ at: 'lb', text: 'certificate lives here', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Proxy',
      tag: 'concept',
      title: 'A helper with extra jobs',
      body: 'A **reverse proxy** is a helper that stands in front of servers and talks to visitors for them. A load balancer is one. Since every message passes through it, it can do extra jobs: shrink pages, stop people sending too many requests, keep logs, and try a new app version on just 5 of every 100 visitors. But it must never become the one thing that breaks everything.',
      analogy: 'The restaurant host can also keep a guest list, turn away troublemakers and seat a few guests at the new-menu table. Big restaurants keep a second host ready, just in case.',
      deeper:
        'A forward proxy acts for clients; a **reverse proxy** acts for servers. An L7 load balancer is a reverse proxy, so it is the natural place for:\n\n- response compression and caching\n- rate limiting and a WAF\n- request IDs, logging and metrics\n- blue/green and canary deploys (send 5% to the new version)\n\nThe balancer must not become the new single point of failure. Cloud balancers run as a redundant fleet; self-hosted ones run in pairs with a floating VIP (keepalived) or behind DNS or anycast.',
      scene: {
        active: ['lb', 's1', 's2', 's3'],
        hot: ['lb-s1', 'lb-s2', 'lb-s3'],
        packets: [
          { path: ['c1', 'lb', 's3'], label: 'canary 5%', tone: 'data' },
          { path: ['c2', 'lb', 's1'], label: 'stable 95%', tone: 'req', delay: 0.6 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- A load balancer shares visitors between many servers behind **one address**.\n- **L4** looks only at addresses and ports; **L7** reads each request.\n- Take turns (**round robin**), pick the **least busy**, or keep the **same key on the same server**.\n- **Health checks** skip broken servers.\n- Keep user notes in a **shared store**, not on one server.\n- The balancer can unlock **TLS** and pass on the real visitor’s address.',
      deeper:
        '- A load balancer gives **capacity and availability** behind one VIP.\n- **L4** forwards connections by IP and port; **L7** routes each HTTP request by path, host or header.\n- **Round robin** for uniform work, **least connections** for uneven work, **consistent hashing** for stateful shards.\n- **Health checks** remove dead servers; **draining** protects deploys.\n- Prefer **stateless** servers over sticky sessions.\n- TLS often **terminates** at the balancer; read the client IP from `X-Forwarded-For`.',
      scene: { active: ['lb', 's1', 's2', 's3', 'db'] },
    },
  ],
  devNotes: [
    'Behind a proxy, read the client IP from `X-Forwarded-For` only if you trust the proxy; configure it explicitly (Express `app.set("trust proxy", 1)`, Django `SECURE_PROXY_SSL_HEADER`).',
    'Expose a cheap `/healthz` (liveness) and a separate `/ready` (readiness) endpoint; do not make them depend on every downstream service.',
    'Match timeouts: the load balancer’s idle timeout (60 s on AWS ALB by default) should be shorter than your server’s keep-alive timeout, or you get random 502s.',
    'Handle `SIGTERM` gracefully: stop accepting new connections, finish in-flight requests, then exit, so draining actually works.',
  ],
  interview: [
    {
      q: 'What is the difference between an L4 and an L7 load balancer?',
      a: 'An L4 balancer works on TCP/UDP connections using IPs and ports; it does not read the payload, so it is fast and works for any protocol. An L7 balancer parses HTTP, so it can route by path, host or header, terminate TLS, rewrite headers and retry requests, at the cost of more CPU and latency per request.',
    },
    {
      q: 'Why use consistent hashing instead of hash mod N?',
      a: 'With hash mod N, changing the number of servers remaps almost every key, which invalidates caches and causes a stampede on the backend. Consistent hashing puts servers and keys on a ring, so adding or removing a server only moves the keys in its neighbouring segment, about 1/N of the total. Virtual nodes smooth out the distribution.',
    },
    {
      q: 'What are the downsides of sticky sessions?',
      a: 'Load becomes uneven because heavy users stay pinned to one server. Scaling out does not help existing users, since they stay on old servers. If a server fails, the sessions in its memory are lost. Deploys and draining are harder. Storing sessions in a shared store or in signed tokens makes servers interchangeable and removes the need for stickiness.',
    },
  ],
  pitfalls: [
    'Logging the load balancer’s IP as the client IP because `X-Forwarded-For` was never read.',
    'Health checks that call the database: one slow query marks the whole fleet unhealthy at once.',
    'Assuming the load balancer cannot fail; a single self-hosted nginx box is just a new single point of failure.',
  ],
};

/* ───────────────────────── Lesson: CDNs & anycast ───────────────────────── */
const cdnAnycast: Lesson = {
  id: 'cdn-anycast',
  title: 'CDNs & Anycast',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Messages can’t travel faster than light, so a CDN keeps copies of your site in cities all over the world, close to every visitor.',
  bigIdea: 'A CDN is like a library with branches in every town: instead of travelling to the big main library, you borrow a copy from the branch down the street.',
  learn: [
    'Why distance makes websites slow, and how nearby copies fix it',
    'What a cache hit and a cache miss are, and how an origin shield helps',
    'How Cache-Control labels tell the CDN what to keep and for how long',
    'How anycast sends everyone to the nearest copy using one address',
    'How CDNs soak up attacks, and how to replace old copies',
  ],
  metrics: ['RTT', 'Cache', 'Origin load'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'u1', kind: 'laptop', x: 80, y: 100, label: 'User, Mumbai', info: 'About 200 ms round trip from the origin in Virginia.' },
      { id: 'bot', kind: 'attacker', x: 80, y: 215, label: 'Botnet', info: 'Hundreds of thousands of compromised devices flooding the site.' },
      { id: 'u2', kind: 'laptop', x: 80, y: 330, label: 'User, London', info: 'About 80 ms round trip from the origin.' },
      { id: 'e1', kind: 'cdn', x: 260, y: 100, label: 'Edge PoP', sub: 'Mumbai', info: 'One of hundreds of CDN points of presence. About 8 ms from users in the city.' },
      { id: 'e2', kind: 'cdn', x: 260, y: 330, label: 'Edge PoP', sub: 'London', info: 'Another PoP announcing the same anycast IP.' },
      { id: 'sh', kind: 'cdn', x: 470, y: 215, label: 'Origin shield', sub: 'Virginia', info: 'A designated mid-tier cache. Edges ask it instead of the origin.' },
      { id: 'org', kind: 'server', x: 660, y: 215, label: 'Origin', sub: 'us-east-1', info: 'Your real servers. With a good CDN they see only a small fraction of requests.' },
    ],
    links: [
      { from: 'u1', to: 'e1' },
      { from: 'u2', to: 'e2' },
      { from: 'bot', to: 'e1', dashed: true },
      { from: 'bot', to: 'e2', dashed: true },
      { from: 'e1', to: 'sh' },
      { from: 'e2', to: 'sh' },
      { from: 'sh', to: 'org' },
    ],
  },
  steps: [
    {
      label: 'Distance',
      tag: 'problem',
      title: 'Your visitors are very far away',
      body: 'Your servers are in Virginia, USA. A visitor in Mumbai, India, is about 13,000 km away. Even at the speed of light, a message there and back takes about **200 ms** (a fifth of a second). Loading one page needs many trips, so the waiting adds up to 1 or 2 seconds. A bigger internet pipe can’t fix that. The only fix is to get closer.',
      analogy: 'Imagine every book you want is kept at one giant library in another country. Each time you need a page, someone has to fly there and back.',
      deeper:
        'Your servers are in Virginia. A user in Mumbai has a round trip of about **200 ms**, set by the speed of light in fibre (about 200,000 km/s) plus routing detours. A page needing DNS, TCP, TLS and several sequential requests easily pays 1–2 s just in waiting.\n\nMore bandwidth does not help: this is **latency**. The only fix is to shorten the distance.',
      scene: {
        hide: ['e1', 'e2', 'sh', 'bot'],
        active: ['org'],
        packets: [
          { path: ['u1', 'org'], label: 'GET /logo.png', tone: 'req' },
          { path: ['org', 'u1'], label: '200 OK', tone: 'res', delay: 1.4 },
        ],
      },
      metrics: { RTT: '200 ms', 'Origin load': '100%' },
    },
    {
      label: 'Edges',
      tag: 'concept',
      title: 'Copies in hundreds of cities',
      body: 'A **CDN** (a network of servers spread around the world) keeps copies of your files in hundreds of cities. Each spot is called a **PoP** (point of presence). It stores things like pictures, styles, code and videos. Now the Mumbai visitor talks to a server in Mumbai, just 8 ms away. Most files never have to cross the ocean.',
      analogy: 'It’s like opening a branch library in every town. Each branch keeps copies of the popular books, so you just walk down the street.',
      deeper:
        'A **CDN** (Cloudflare, Akamai, Fastly, CloudFront…) runs servers in hundreds of cities called **PoPs** (points of presence). Each PoP keeps a copy of your cacheable content: images, CSS, JavaScript, video segments, even whole HTML pages.\n\nThe user’s TCP and TLS handshakes now terminate at a PoP about 8 ms away, and cached responses never touch the ocean.',
      scene: {
        hide: ['sh', 'bot'],
        active: ['e1', 'e2'],
        hot: ['u1-e1', 'u2-e2'],
      },
      metrics: { RTT: '8 ms (to edge)' },
    },
    {
      label: 'Anycast',
      tag: 'concept',
      title: 'One address, many places',
      body: 'How does the Mumbai visitor find the Mumbai branch? Many CDNs use **anycast**: every branch uses the **same address**. The Internet’s **routers** (boxes that pass messages along) pick the shortest road, which is usually the nearest branch. If one branch closes, it stops announcing the address, and visitors flow to the next nearest one. Some CDNs use DNS tricks instead.',
      analogy: 'Imagine every branch library has the exact same address on its sign. Your map app always takes you to the closest one. If one closes, the map sends you to the next.',
      deeper:
        'How does a Mumbai user reach the Mumbai PoP? Many CDNs use **anycast**: every PoP announces the *same* IP prefix, such as `104.16.0.0/13`, over BGP. Internet routers simply pick the shortest path, which is usually the nearest PoP.\n\nOther CDNs use DNS steering instead, returning a different IP per region. Anycast is also self-healing: if a PoP goes offline, its announcement is withdrawn and traffic flows to the next-nearest one.',
      callout: { kind: 'key', text: 'A normal address is in one place. An anycast address is in many places at once, and the roads lead you to the closest one.' },
      scene: {
        hide: ['sh', 'bot'],
        active: ['e1', 'e2'],
        packets: [
          { path: ['u1', 'e1'], label: '→ 104.16.1.1', tone: 'req' },
          { path: ['u2', 'e2'], label: '→ 104.16.1.1', tone: 'req' },
        ],
        notes: [
          { at: 'e1', text: 'announces 104.16.0.0/13', tone: 'ctrl', pos: 'right' },
          { at: 'e2', text: 'announces 104.16.0.0/13', tone: 'ctrl', pos: 'right' },
        ],
      },
    },
    {
      label: 'Miss',
      tag: 'example',
      title: 'The first visitor waits',
      body: 'The first person in Mumbai asks for `/logo.png`. The Mumbai branch doesn’t have it yet. That is a **cache miss** (the copy isn’t stored here). So the branch fetches it from your main servers far away, keeps a copy, and hands it over. This first visitor waits for the full long trip. Clues in the reply, like `x-cache: MISS`, tell you what happened.',
      analogy: 'The first kid to ask the town branch for a new book has to wait while it is sent from the main library. The branch then keeps that copy on its shelf.',
      deeper:
        'The first user in Mumbai asks for `/logo.png`. The edge does not have it: a **MISS**. It fetches it from the origin (through the shield, next step), stores a copy and returns it.\n\nThis user pays the full trip. The response carries headers that tell you what happened, such as `x-cache: MISS` or `cf-cache-status: MISS`, and `age: 0`.',
      scene: {
        hide: ['bot'],
        active: ['e1'],
        hot: ['u1-e1', 'e1-sh', 'sh-org'],
        packets: [
          { path: ['u1', 'e1', 'sh', 'org'], label: 'GET /logo.png', tone: 'req' },
          { path: ['org', 'sh', 'e1', 'u1'], label: '200 · MISS', tone: 'res', delay: 3.6 },
        ],
        tables: [
          {
            title: 'Mumbai edge cache',
            cols: ['Object', 'Status', 'TTL'],
            rows: [['/logo.png', 'MISS → stored', '86400 s']],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
      metrics: { Cache: 'MISS', RTT: '≈ 210 ms' },
    },
    {
      label: 'Hit',
      tag: 'example',
      title: 'Everyone after gets it fast',
      body: 'The next 10,000 Mumbai visitors get the logo straight from the Mumbai branch. That is a **cache hit** (the copy was already there). It takes about 8 ms. Usually 90 to 99 out of every 100 requests for files like this are hits. So your main servers handle only a tiny share of the work, and you need far fewer of them.',
      analogy: 'Now the book is on the town shelf. Every kid after that just walks in and borrows it. The main library hardly gets asked at all.',
      deeper:
        'The next ten thousand Mumbai users get `/logo.png` straight from the edge: a **HIT** in about 8 ms, with `age: 312` showing how long it has been cached.\n\nA typical static-asset **cache hit ratio** is 90–99%. That means the origin handles only a few percent of the traffic, and you need far fewer origin servers.',
      scene: {
        hide: ['bot'],
        active: ['e1'],
        dim: ['sh', 'org'],
        packets: [
          { path: ['u1', 'e1'], label: 'GET /logo.png', tone: 'req' },
          { path: ['e1', 'u1'], label: '200 · HIT', tone: 'ok', delay: 1.2 },
        ],
        tables: [
          {
            title: 'Mumbai edge cache',
            cols: ['Object', 'Status', 'TTL'],
            rows: [
              ['/logo.png', 'HIT', '86088 s'],
              ['/app.3f9a.js', 'HIT', '1 year'],
              ['/cart', 'BYPASS', 'private'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
      metrics: { Cache: 'HIT', RTT: '8 ms', 'Origin load': '≈ 3%' },
    },
    {
      label: 'Shield',
      tag: 'technique',
      title: 'A storeroom in the middle',
      body: 'With 300 branches, one new file could cause 300 trips to your main servers. An **origin shield** is a middle storeroom near your main servers. Every branch asks the shield first, not your main servers. So London misses at its own branch but finds the file at the shield. Your main servers get asked once instead of hundreds of times.',
      analogy: 'Think of a regional warehouse between the branches and the main library. Branches ask the warehouse, so the main library sends each book out only once.',
      deeper:
        'With 300 PoPs, a new file could cause 300 separate misses at your origin. An **origin shield** is a designated mid-tier cache, usually in a region near the origin. Every edge asks the shield instead of the origin.\n\nNow London misses at its edge but **hits at the shield**, and the origin sees one request instead of hundreds. Shields also collapse simultaneous misses for the same object into a single fetch.',
      scene: {
        hide: ['bot'],
        active: ['sh'],
        hot: ['u2-e2', 'e2-sh'],
        dim: ['org'],
        packets: [
          { path: ['u2', 'e2', 'sh'], label: 'MISS at edge', tone: 'req' },
          { path: ['sh', 'e2', 'u2'], label: 'HIT at shield', tone: 'ok', delay: 2.4 },
        ],
        notes: [{ at: 'org', text: 'not contacted', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Headers',
      tag: 'technique',
      title: 'Labels that say how long to keep it',
      body: 'Your server puts a label on each file called `Cache-Control`. It tells the CDN what it may keep and for how long. A picture that never changes can be kept for a whole year. A home page might be kept for one minute. Your private account page must **never** be kept, so other people can’t see it.',
      analogy: 'It’s like stickers on library books: “keep for a year,” “return tomorrow,” or “private letter, do not put on the shelf.”',
      deeper:
        'Your origin tells caches what to do with the `Cache-Control` header:\n\n- `public, max-age=31536000, immutable`: hashed assets, cache for a year.\n- `s-maxage=60`: CDN may cache for 60 s (browsers use `max-age`).\n- `stale-while-revalidate=30`: serve stale while refreshing in the background.\n- `private` or `no-store`: personal data, never cached by the CDN.\n\n`ETag` and `Last-Modified` allow cheap revalidation with `304 Not Modified`.',
      callout: { kind: 'warn', text: 'If a logged-in page is missing the `private` label, the CDN might show one person’s account page to someone else. When in doubt, don’t cache personal pages.' },
      scene: {
        hide: ['bot'],
        active: ['org'],
        packets: [{ path: ['org', 'sh', 'e1'], label: 'Cache-Control', tone: 'ctrl' }],
        tables: [
          {
            title: 'Typical policies',
            cols: ['Content', 'Cache-Control'],
            rows: [
              ['app.3f9a.js', 'max-age=1y, immutable'],
              ['index.html', 's-maxage=60, swr=30'],
              ['/api/cart', 'private, no-store'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Invalidate',
      tag: 'tradeoff',
      title: 'Swapping out old copies',
      body: 'You fixed a bug in `app.js`, but 300 branches still hold the old copy. You have two choices. You can **purge**: tell the CDN to throw the old copies away. Or you can give the new file a **new name**, like `app.3f9a.js`. A new name means nobody has an old copy to throw away. Most teams use new names for their files.',
      analogy: 'If a book has a mistake, you can phone every branch and ask them to bin it. Or you print a “2nd edition” with a new title, so nobody mixes them up.',
      deeper:
        'You fixed a bug in `app.js`, but 300 PoPs have the old one for a year. Options:\n\n- **Purge** via the CDN’s API or dashboard, by URL, tag or everything. Fast (seconds on modern CDNs) but easy to forget.\n- **Versioned filenames**: build tools emit `app.3f9a.js`; new code means a new name, so nothing needs purging.\n\nThe usual pattern: hashed assets cached forever, HTML with a short TTL that points at the new hashes.',
      scene: {
        hide: ['bot'],
        active: ['e1', 'e2', 'sh'],
        packets: [
          { path: ['org', 'sh', 'e1'], label: 'PURGE /app.js', tone: 'bad' },
          { path: ['org', 'sh', 'e2'], label: 'PURGE /app.js', tone: 'bad', delay: 0.4 },
        ],
      },
    },
    {
      label: 'DDoS',
      tag: 'concept',
      title: 'A shield against floods',
      body: 'In a **DDoS attack**, thousands of hijacked computers flood a site with junk all at once. Your own servers would be swamped. But with anycast, each attacking computer hits its nearest branch, so the flood is split across hundreds of cities. The branches throw the junk away. This only works if attackers can’t find your main servers’ real address.',
      analogy: 'Imagine a million pranksters calling the library. With branches everywhere, each branch gets only a few calls and hangs up on them. The main library’s private number stays secret.',
      deeper:
        'A botnet floods your site with 2 Tbps. Your origin’s 10 Gbps link would collapse instantly. But with anycast, the attack is **split across every PoP** nearest to each bot, and the CDN’s total capacity is hundreds of Tbps.\n\nThe edge drops junk packets, rate-limits abusive clients and runs a **WAF**. The trick only works if the origin’s real IP stays hidden, so firewall the origin to accept traffic from the CDN’s IP ranges only.',
      scene: {
        active: ['e1', 'e2'],
        dim: ['u1', 'u2'],
        packets: [
          { path: ['bot', 'e1'], label: 'flood', tone: 'bad', lost: true },
          { path: ['bot', 'e2'], label: 'flood', tone: 'bad', lost: true, delay: 0.3 },
          { path: ['sh', 'org'], label: 'normal traffic', tone: 'ok', delay: 0.6 },
        ],
        notes: [{ at: 'org', text: 'origin IP hidden,\nonly CDN allowed', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- Far away means slow; a **CDN** keeps copies close to visitors.\n- **Anycast** gives every branch the same address, and roads lead to the nearest one.\n- A **miss** fetches and stores a copy; a **hit** serves it right away.\n- An **origin shield** protects your main servers.\n- `Cache-Control` labels say what to keep; never keep private pages.\n- New file names beat throwing copies away.\n- Branches everywhere soak up attack floods.',
      deeper:
        '- Latency is distance; a **CDN** moves content to PoPs a few milliseconds from users.\n- **Anycast** announces one IP from every PoP; BGP routes each user to the nearest.\n- **MISS** fetches from origin and stores; **HIT** serves from the edge; the **shield** protects the origin.\n- `Cache-Control` controls caching; never cache personalised pages.\n- Prefer **versioned filenames** to purges.\n- Anycast spreads DDoS traffic across the whole network.',
      scene: { active: ['e1', 'e2', 'sh', 'org'], hide: ['bot'] },
    },
  ],
  devNotes: [
    'Check caching with `curl -sI https://example.com/logo.png` and read `cache-control`, `age` and the CDN’s status header (`cf-cache-status`, `x-cache`).',
    'Let your bundler (Vite, webpack) hash filenames and serve them with `Cache-Control: public, max-age=31536000, immutable`.',
    'Mark personalised or authenticated responses `Cache-Control: private, no-store`, and be careful with `Vary`: varying on `Cookie` effectively disables caching.',
    'Lock down the origin: allow inbound traffic only from the CDN’s published IP ranges or use an authenticated origin connection.',
  ],
  interview: [
    {
      q: 'How does a CDN reduce latency?',
      a: 'It places caches in PoPs close to users. Cached content is served from a few milliseconds away instead of crossing continents, and even uncached requests benefit because TCP and TLS handshakes finish at the nearby edge, which then uses warm, optimised connections to the origin. It also offloads most requests from the origin.',
    },
    {
      q: 'What is anycast and why do CDNs and DNS providers use it?',
      a: 'Anycast means announcing the same IP prefix from many locations via BGP. Each router picks the shortest path, so users reach the nearest site automatically. If a site fails, its route is withdrawn and traffic moves elsewhere. It also spreads DDoS traffic across all sites. Public resolvers such as 1.1.1.1 and 8.8.8.8 use it too.',
    },
    {
      q: 'You deployed a CSS fix but users still see the old styles. Why, and how do you prevent it?',
      a: 'The old file is cached in browsers and CDN edges under the same URL with a long `max-age`. You can purge the CDN, but browsers keep their copy. The durable fix is content-hashed filenames (`app.3f9a.css`) referenced from HTML with a short TTL, so a new deploy changes the URL and caches never need invalidating.',
    },
    {
      q: 'What is origin shielding?',
      a: 'A designated mid-tier cache that all edge PoPs query on a miss instead of going straight to the origin. It turns hundreds of edge misses into one origin fetch, improves the overall hit ratio and protects the origin during traffic spikes and cache purges.',
    },
  ],
  pitfalls: [
    'Caching authenticated HTML at the CDN and leaking one user’s page to others.',
    'Leaving the origin IP publicly reachable, so attackers simply bypass the CDN.',
    'Relying on purges for every deploy instead of versioned asset names.',
    'Thinking a CDN only helps static files; dynamic requests still gain from closer TLS termination and optimised routes to the origin.',
  ],
};

/* ───────────────────────── Lesson: Real-time communication ───────────────────────── */
const realtime: Lesson = {
  id: 'realtime-communication',
  title: 'Real-Time: Polling, SSE, WebSockets, WebRTC',
  minutes: 14,
  level: 'Advanced',
  summary: 'Normally a website only answers when you ask. Chat, live scores and video calls need news to arrive the moment it happens.',
  bigIdea: 'Getting live updates is like waiting for news from a friend: you can keep phoning to ask, stay on the line, tune in to their radio show, or have a real two-way call.',
  learn: [
    'Why the normal web can’t send you news on its own, and what asking again and again costs',
    'How long polling and Server-Sent Events work',
    'How a WebSocket starts, and lets both sides talk at any time',
    'What WebRTC adds: talking straight to another browser',
    'How to pick the right tool, and how to keep millions of connections open',
  ],
  metrics: ['Latency', 'Overhead', 'Direction'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'c', label: 'Browser', kind: 'laptop' },
      { id: 's', label: 'Server', kind: 'server' },
      { id: 'p', label: 'Peer', kind: 'laptop' },
    ],
    messages: [
      { from: 'c', to: 's', label: 'GET /msgs (every 5 s)', tone: 'req', detail: 'short polling' },
      { from: 's', to: 'c', label: '200 []  nothing new', tone: 'res', detail: 'most polls come back empty' },
      { from: 'c', to: 's', label: 'GET /msgs?wait=30', tone: 'req', detail: 'long polling: server holds the request' },
      { from: 's', to: 'c', label: '200 [msg]  when ready', tone: 'res', detail: 'client immediately asks again' },
      { from: 'c', to: 's', label: 'GET /events (SSE)', tone: 'req', detail: 'Accept: text/event-stream' },
      { from: 's', to: 'c', label: 'data: {...} (stream)', tone: 'data', detail: 'one response that never ends; server to client only' },
      { from: 'c', to: 's', label: 'GET /ws  Upgrade', tone: 'ctrl', detail: 'Connection: Upgrade, Sec-WebSocket-Key' },
      { from: 's', to: 'c', label: '101 Switching Protocols', tone: 'ctrl', detail: 'Sec-WebSocket-Accept' },
      { from: 'c', to: 's', label: 'WebSocket frames, both ways', tone: 'ok', note: true },
      { from: 'c', to: 's', label: 'SDP offer (signaling)', tone: 'ctrl', detail: 'relayed to the peer over the WebSocket' },
      { from: 'c', to: 'p', label: 'P2P media (SRTP/UDP)', tone: 'data', detail: 'direct, or via a TURN relay' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'The web only answers questions',
      body: 'On the web, your browser always speaks first. It asks, the server answers, and that’s it. That’s great for loading a page. But a chat message can arrive at any moment. A stock price can change 10 times a second. The server can’t say “Hey, news!” unless your browser is already asking. Every live trick solves this problem in a different way.',
      analogy: 'It’s like a friend who may only speak when you ask them a question. If big news happens, they have to wait until you ask.',
      deeper:
        'In HTTP the **client** always starts: request, response, done. That is perfect for loading a page and useless for a chat message that arrives at an unknown moment, a stock price that changes 10 times a second, or a video call.\n\nThe server has no way to say “hey, something happened” unless the client is already waiting. Every real-time technique is a different answer to that problem.',
      scene: { upTo: 0 },
    },
    {
      label: 'Polling',
      tag: 'technique',
      title: 'Asking “anything new?” again and again',
      body: 'The easiest trick is **polling**: your browser asks “Anything new?” every 5 seconds. It works everywhere and is easy to build. But news can wait up to 5 seconds. And most answers are “nothing new,” yet each question still costs work. With 100,000 users, that’s 20,000 mostly empty questions every second.',
      analogy: 'It’s like phoning your friend every 5 minutes to ask, “Any news?” Most of the time they say “No,” and you both waste the call.',
      deeper:
        'The simplest trick: the client asks on a timer. It works everywhere and is trivial to build.\n\nThe costs: a message waits up to 5 s (average 2.5 s), and most requests return nothing, yet each one carries hundreds of bytes of headers, cookies and auth checks. With 100,000 users polling every 5 s, the server handles 20,000 mostly empty requests per second.',
      scene: { upTo: 2 },
      metrics: { Latency: 'up to 5 s', Overhead: 'very high', Direction: 'client → server' },
    },
    {
      label: 'Long poll',
      tag: 'technique',
      title: 'The server waits before answering',
      body: 'With **long polling**, your browser asks, and the server holds on to the question until there is news. Then it answers, and the browser asks again right away. News now arrives almost instantly, with far fewer empty answers. But the server must keep lots of waiting questions open, and each message still needs a full ask-and-answer.',
      analogy: 'Now you phone your friend and they stay quietly on the line until something happens. Then they tell you, hang up, and you call straight back.',
      deeper:
        'With **long polling** the server holds the request open until there is news (or a timeout, say 30 s), then replies. The client immediately sends the next request.\n\nLatency drops to near zero and empty responses mostly disappear. But each message still costs a full HTTP round trip, and the server must hold many idle requests open. It was the trick behind early Gmail and Facebook chat, and is still a fallback in libraries like Socket.IO.',
      scene: { upTo: 4, hi: [2, 3] },
      metrics: { Latency: '≈ 1 RTT', Overhead: 'medium' },
    },
    {
      label: 'SSE',
      tag: 'technique',
      title: 'A news stream that never ends',
      body: 'With **SSE** (Server-Sent Events), your browser asks once, and the server’s answer just keeps going. Whenever there is news, the server adds another line. If the connection drops, the browser reconnects by itself. The catch: it only goes **one way**, from the server to you. It’s perfect for news feeds, alerts and chatbots typing out their answers.',
      analogy: 'It’s like tuning in to your friend’s radio show. You hear every update as it happens, but you can’t talk back through the radio.',
      deeper:
        'With **SSE** the client opens `new EventSource("/events")` and the server replies with `Content-Type: text/event-stream`, then keeps writing lines like `data: {"price": 101.2}` whenever it likes.\n\nIt is plain HTTP, so proxies, HTTP/2 and auth work as usual. The browser **reconnects automatically** and resumes with `Last-Event-ID`. The limit: it is **one-way**, server to client, and text only. Ideal for feeds, notifications and streaming LLM tokens.',
      callout: { kind: 'tip', text: 'On older HTTP/1.1, browsers allow only about 6 open connections to one site, so many SSE tabs can block each other. HTTP/2 lets them share one connection.' },
      scene: { upTo: 6, hi: [4, 5] },
      metrics: { Latency: 'instant', Overhead: 'low', Direction: 'server → client' },
    },
    {
      label: 'Upgrade',
      tag: 'technique',
      title: 'A WebSocket starts with a polite ask',
      body: 'A **WebSocket** is a connection where both sides can talk freely. It starts as a normal web request that says, “Can we switch to WebSocket?” The server replies with a special code, **101 Switching Protocols**, which means “Yes, let’s switch.” Because it starts like a normal web request, it gets through most firewalls. Always use the locked version, `wss://`.',
      analogy: 'It’s like texting your friend, “Can I call you?” They reply “Yes,” and you switch from texting to a real phone call.',
      deeper:
        'A WebSocket begins as an ordinary `GET` with `Connection: Upgrade`, `Upgrade: websocket` and a random `Sec-WebSocket-Key`. The server answers **`101 Switching Protocols`** with `Sec-WebSocket-Accept`, a hash of the key proving it understood the request.\n\nFrom that moment the TCP connection stops speaking HTTP. Because it starts on port 80/443 as HTTP, it passes through most firewalls and proxies. Use `wss://` (TLS) in production.',
      scene: { upTo: 8, hi: [6, 7] },
    },
    {
      label: 'Frames',
      tag: 'concept',
      title: 'Both sides talk any time',
      body: 'Now the browser and server send small messages called **frames**, in both directions, whenever they like. Each frame has only a tiny bit of extra wrapping. That makes WebSockets great for chat, games and shared documents. But you lose some built-in help: if the line drops, your own code must reconnect, and you decide what your messages look like.',
      analogy: 'Now you’re on a real phone call. You and your friend can both talk whenever you want, without waiting to be asked.',
      deeper:
        'Now client and server exchange **frames** over the same connection in both directions, with as little as 2–14 bytes of framing per message. Text or binary, any time, no request needed.\n\nThat makes WebSockets the default for chat, multiplayer games, collaborative editors and trading screens. You give up HTTP’s built-ins: no automatic reconnect, no caching and no status codes per message, so you design your own message protocol, heartbeats and reconnect logic.',
      callout: { kind: 'key', text: 'SSE: the server talks, you listen. WebSocket: both sides talk, any time.' },
      scene: { upTo: 9, hi: [8] },
      metrics: { Latency: 'instant', Overhead: 'tiny', Direction: 'both ways' },
    },
    {
      label: 'WebRTC',
      tag: 'concept',
      title: 'Talking straight to the other browser',
      body: 'For video calls, sending everything through a server is slow and costly. **WebRTC** lets two browsers talk **directly**. First they swap connection details through a go-between, often a WebSocket. A **STUN** server tells each browser its public address, so they can find each other. If a direct path is blocked, a **TURN** server passes the video along instead.',
      analogy: 'It’s like two friends with walkie-talkies. A third friend first passes notes saying which channel to use. Then the two talk straight to each other.',
      deeper:
        'For voice and video, sending everything through your server adds latency and bandwidth cost. **WebRTC** connects browsers **peer to peer** over UDP with encrypted media (SRTP) and data channels.\n\nThe peers first swap connection details (an **SDP** offer and answer) through a **signaling** channel you provide, often a WebSocket. **STUN** servers tell each peer its public address so they can punch through NAT; when that fails, a **TURN** server relays the traffic.',
      scene: { upTo: 11, hi: [9, 10] },
      metrics: { Latency: '≈ 1 path, no server hop', Direction: 'peer ↔ peer' },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'Which one should you pick?',
      body: 'Pick the simplest tool that does the job:\n\n- **Polling**: updates are rare and a short wait is fine.\n- **SSE**: the server sends news to you, like alerts or live scores.\n- **WebSocket**: lots of back-and-forth, like chat or games.\n- **WebRTC**: live voice and video between people.\n\n**Long polling** is mostly a backup for when nothing else works.',
      analogy: 'Choose the way you’d choose to reach a friend: the odd phone call, their radio show, a long chat on the phone, or a walkie-talkie straight to them.',
      deeper:
        '- **Polling**: rare updates, simplicity matters, a few seconds of delay is fine (job status).\n- **Long polling**: a fallback where nothing else works.\n- **SSE**: server-to-client streams: notifications, dashboards, LLM token streaming.\n- **WebSocket**: frequent two-way messages: chat, games, collaboration.\n- **WebRTC**: real-time audio, video or low-latency peer data. For group calls, an **SFU** forwards streams instead of a full mesh.\n\nPick the simplest one that meets your latency and direction needs.',
      scene: { upTo: 11 },
    },
    {
      label: 'Scale',
      tag: 'tradeoff',
      title: 'Keeping a million lines open',
      body: 'Live connections stay open, so each one uses a little server memory. With a million users, that adds up. If your message lands on server 1 but your friend is connected to server 3, the servers need a shared noticeboard, called **pub/sub**, to pass it along. Servers also send tiny “still there?” pings, called **heartbeats**, to spot dropped lines.',
      analogy: 'Think of a giant call centre with a million phone lines open. Operators pin messages on a shared board for each other, and every so often ask, “Still there?”',
      deeper:
        'Persistent connections change the scaling game. Each one costs a file descriptor and some memory (tens of KB), so raise `ulimit -n` and prefer event-loop servers (Node, Go, Netty).\n\n- Load balancers need long **idle timeouts** and WebSocket support; connections pin to one server.\n- A message for user B may arrive on server 1 while B is connected to server 3, so fan out through **pub/sub** (Redis, NATS, Kafka).\n- Send **heartbeats** (ping/pong every 30 s) to detect dead peers.\n- Reconnect with **exponential backoff and jitter** to avoid a thundering herd after a deploy.',
      callout: { kind: 'warn', text: 'An update restarts servers and drops every connection at once. Make users reconnect after a small random wait, so they don’t all rush back together.' },
      scene: { upTo: 9, hi: [6, 7, 8] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- The normal web only answers when asked.\n- **Polling** asks again and again; **long polling** waits for news.\n- **SSE** is a never-ending stream from the server to you.\n- A **WebSocket** switches to a two-way line after a `101` reply.\n- **WebRTC** connects two browsers directly, with help from STUN and TURN.\n- At big scale: shared noticeboards (pub/sub), heartbeats and gentle reconnects.',
      deeper:
        '- HTTP is request–response; real-time needs another pattern.\n- **Short polling**: simple, wasteful, delayed. **Long polling**: the server holds the request.\n- **SSE**: one long HTTP response, server → client, auto-reconnect.\n- **WebSocket**: HTTP `Upgrade` → `101`, then full-duplex frames.\n- **WebRTC**: peer-to-peer media over UDP, with signaling, STUN and TURN.\n- At scale: pub/sub fan-out, heartbeats, long LB timeouts, backoff with jitter.',
      scene: { upTo: 11 },
    },
  ],
  devNotes: [
    'For one-way streams (notifications, LLM output), try SSE first: `new EventSource(url)` in the browser and `text/event-stream` on the server, with no extra protocol to design.',
    'Behind nginx, WebSockets need `proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";` and a long `proxy_read_timeout`.',
    'Authenticate WebSockets during the upgrade (cookie or short-lived token) and check the `Origin` header to prevent cross-site WebSocket hijacking.',
    'For WebRTC in production, run or rent a TURN server (coturn, or a managed service); a noticeable share of users sit behind NATs that STUN alone cannot traverse.',
  ],
  interview: [
    {
      q: 'Compare WebSockets and Server-Sent Events.',
      a: 'SSE is a long-lived HTTP response carrying text events from server to client, with built-in reconnection and event IDs, and it works naturally with HTTP/2 and existing auth. WebSockets upgrade the connection to a full-duplex framed protocol supporting binary data in both directions, but you must handle reconnection, heartbeats and message semantics yourself. Choose SSE for one-way streams, WebSockets for interactive two-way traffic.',
    },
    {
      q: 'Explain the WebSocket handshake.',
      a: 'The client sends an HTTP/1.1 GET with `Connection: Upgrade`, `Upgrade: websocket`, `Sec-WebSocket-Version: 13` and a random base64 `Sec-WebSocket-Key`. The server responds `101 Switching Protocols` with `Sec-WebSocket-Accept`, the base64 SHA-1 hash of the key plus a fixed magic string. After that, the same TCP (or TLS) connection carries WebSocket frames instead of HTTP.',
    },
    {
      q: 'How would you scale a chat service to millions of WebSocket connections?',
      a: 'Use event-driven servers tuned for many file descriptors, behind a load balancer that supports long-lived connections. Keep a connection registry and route messages between servers via pub/sub such as Redis or NATS. Add heartbeats to clean up dead connections, graceful draining on deploys, and client reconnects with exponential backoff and jitter. Shard by room or user ID if fan-out gets heavy.',
    },
    {
      q: 'Why does WebRTC need STUN and TURN servers?',
      a: 'Most peers sit behind NAT and do not know their public address. STUN lets a peer discover its public IP and port so both sides can try a direct UDP path (hole punching). When NATs or firewalls block that, such as symmetric NAT or UDP-blocking networks, a TURN server relays the media. Signaling to exchange the SDP and candidates is separate and up to you.',
    },
  ],
  pitfalls: [
    'Reaching for WebSockets when the data only flows server to client; SSE is simpler and works with standard HTTP tooling.',
    'Forgetting load balancer and proxy idle timeouts, so connections silently die after 60 s.',
    'Assuming WebRTC needs no servers; it needs signaling, STUN and often TURN.',
    'Storing connection state only in one server’s memory without pub/sub, so messages never reach users on other servers.',
  ],
};

const chapter: Chapter = {
  id: 'scale',
  num: 9,
  title: 'Performance & Scale',
  blurb: 'Spread load across servers, move content to the edge, and keep millions of real-time connections alive.',
  lessons: [loadBalancers, cdnAnycast, realtime],
  quiz: [
    {
      q: 'You need to route `/api/*` to one server pool and `/static/*` to another. What kind of load balancer do you need?',
      options: ['An L4 load balancer', 'An L7 load balancer', 'DNS round robin', 'An anycast router'],
      answer: 1,
      explain: 'Routing by URL path requires reading the HTTP request, which only an L7 (application-layer) balancer does.',
    },
    {
      q: 'Requests to your service vary from 5 ms to 30 s. Which algorithm spreads load most evenly across identical servers?',
      options: ['Round robin', 'Source IP hash', 'Least connections', 'Random with no weighting'],
      answer: 2,
      explain: 'Least connections accounts for how many requests are still in progress, so long requests do not pile up on one server.',
    },
    {
      q: 'Your app logs show every request coming from `10.0.1.5`, the load balancer. How do you get the real client IP?',
      options: ['Read the `X-Forwarded-For` header set by the trusted proxy', 'Disable TLS termination', 'Use sticky sessions', 'Switch to round robin'],
      answer: 0,
      explain: 'The proxy opens a new connection to the backend, so the original client IP is passed in `X-Forwarded-For` (or the PROXY protocol for L4).',
    },
    {
      q: 'What does anycast do?',
      options: [
        'Sends one packet to every host on the network',
        'Encrypts traffic between CDN edges',
        'Assigns each user a different IP address',
        'Announces the same IP from many locations so routing picks the nearest',
      ],
      answer: 3,
      explain: 'With anycast, many sites announce one prefix via BGP, and each router forwards to the topologically closest one.',
    },
    {
      q: 'A logged-in user sees another user’s account page, served from the CDN. What is the most likely cause?',
      options: ['The CDN uses anycast', 'The origin shield was disabled', 'The page was cached because it lacked `Cache-Control: private` or `no-store`', 'The TLS certificate expired'],
      answer: 2,
      explain: 'Personalised responses must be marked private/no-store; otherwise a shared cache may store one user’s page and serve it to others.',
    },
    {
      q: 'Your dashboard only needs the server to push price updates to browsers. Which is the simplest fit?',
      options: ['Server-Sent Events', 'WebRTC', 'Short polling every 100 ms', 'Raw TCP sockets'],
      answer: 0,
      explain: 'SSE is designed for one-way server-to-client streams over plain HTTP, with automatic reconnection built in.',
    },
    {
      q: 'Which HTTP status code does a server return to accept a WebSocket upgrade?',
      options: ['200 OK', '204 No Content', '301 Moved Permanently', '101 Switching Protocols'],
      answer: 3,
      explain: 'The server replies `101 Switching Protocols` with `Sec-WebSocket-Accept`, after which the connection carries WebSocket frames.',
    },
  ],
  terms: {
    LLM: { full: 'Large Language Model', desc: 'An AI model that generates text token by token; chat UIs often stream its output to the browser with SSE.' },
    VIP: { full: 'Virtual IP address', desc: 'An IP address not tied to one machine, for example a load balancer address that fronts many servers or floats between two.' },
    PoP: { full: 'Point of Presence', desc: 'A CDN or network location (a data centre in a city) where edge servers handle users nearby.' },
    SDP: { full: 'Session Description Protocol', desc: 'Text format WebRTC peers exchange to describe media formats, codecs and network candidates.' },
    STUN: { full: 'Session Traversal Utilities for NAT', desc: 'A server that tells a client its public IP and port so peers behind NAT can connect directly.' },
    TURN: { full: 'Traversal Using Relays around NAT', desc: 'A relay server that forwards WebRTC media when a direct peer-to-peer path cannot be established.' },
    SFU: { full: 'Selective Forwarding Unit', desc: 'A media server that receives each participant’s stream once and forwards it to the others in a group call.' },
    SRTP: { full: 'Secure Real-time Transport Protocol', desc: 'Encrypted RTP used by WebRTC to carry audio and video.' },
  },
};

export default chapter;
