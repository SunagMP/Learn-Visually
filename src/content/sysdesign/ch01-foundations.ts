import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: What is system design? ───────────────────────── */
const whatIsSystemDesign: Lesson = {
  id: 'sd-what-is-system-design',
  title: 'What Is System Design?',
  minutes: 10,
  level: 'Beginner',
  summary: 'System design is deciding which pieces to build and how they fit together, so a product keeps working when millions of people use it.',
  bigIdea: 'Designing a system is like planning a city: you ask who will live there, how many, and what they need, before you draw a single road.',
  learn: [
    'What “system design” means and why interviews and real teams both use it',
    'Functional vs non-functional requirements',
    'Why scoping (saying what you will NOT build) is a skill',
    'The 4-step framework: scope, high-level design, deep dive, wrap-up',
    'How to talk out loud so the other person can follow your thinking',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'user', x: 110, y: 320, label: 'Interviewer / users', sub: 'who needs what?', info: 'Every design starts with people. Ask what they need before choosing any technology.' },
      { id: 'fr', kind: 'test', x: 300, y: 320, label: 'Functional', sub: 'what it does', info: 'Features the user can see: post a tweet, follow a friend, see a feed.' },
      { id: 'nfr', kind: 'clock', x: 490, y: 320, label: 'Non-functional', sub: 'how well it does it', info: 'Qualities: fast, always on, safe, cheap, able to grow.' },
      { id: 'scope', kind: 'idea', x: 110, y: 120, label: '1 Scope', sub: '5 min', info: 'Ask questions, agree on features and numbers.' },
      { id: 'hld', kind: 'app', x: 300, y: 120, label: '2 High-level', sub: '10 min', info: 'Boxes and arrows: clients, servers, databases, caches.' },
      { id: 'deep', kind: 'db', x: 490, y: 120, label: '3 Deep dive', sub: '20 min', info: 'Pick the hardest parts and go deep: data model, scaling, failures.' },
      { id: 'wrap', kind: 'monitor', x: 680, y: 120, label: '4 Wrap-up', sub: '5 min', info: 'Summarise, name bottlenecks, mention what you would do next.' },
    ],
    links: [
      { from: 'user', to: 'scope' },
      { from: 'scope', to: 'hld' },
      { from: 'hld', to: 'deep' },
      { from: 'deep', to: 'wrap' },
      { from: 'scope', to: 'fr', dashed: true },
      { from: 'scope', to: 'nfr', dashed: true },
    ],
  },
  steps: [
    {
      label: 'What',
      tag: 'concept',
      title: 'Picking the pieces and connecting them',
      body:
        '**System design** is choosing the parts of a product (servers, databases, caches, queues) and deciding how they talk to each other. A small app can live on one computer. A big app like Instagram needs thousands of computers working as a team. System design is the plan for that team.',
      analogy: 'It’s like planning a city. You decide where the roads, power lines and water pipes go before the first house is built.',
      deeper:
        'Coding answers “how do I write this function?”. System design answers “which services and data stores do I need, how do they scale, and what happens when one fails?”.\n\nThere is rarely one right answer. Good designs are **trade-offs** that fit the requirements: more speed may cost more money, more safety may cost more delay.',
      callout: { kind: 'key', text: 'There is no perfect design, only a design that fits the requirements and whose trade-offs you can explain.' },
      scene: {
        active: ['user'],
        hide: ['fr', 'nfr', 'scope', 'hld', 'deep', 'wrap'],
        notes: [{ at: 'user', text: 'Millions of people\nwant one product', pos: 'top' }],
      },
    },
    {
      label: 'Why',
      tag: 'problem',
      title: 'Why interviews ask for it',
      body:
        'Companies like Netflix and Uber live or die by how well their systems grow. So interviewers give an open question, like “design a chat app”. There is no single answer. They want to see how you think, how you ask questions and how you weigh choices. Talking clearly matters as much as the drawing.',
      analogy: 'It’s like a teacher asking you to explain how you solved a puzzle, not just to give the answer.',
      deeper:
        'Interviewers usually score four things: **problem exploration** (do you ask good questions?), **design** (is it sound?), **trade-off reasoning** (do you know the cost of each choice?) and **communication** (can they follow you?).\n\nA candidate who jumps straight to “use Kafka and Cassandra” without asking what the product is will lose points, even if the tools are good.',
      callout: { kind: 'tip', text: 'Think out loud. A silent drawing hides your reasoning, and the reasoning is what they grade.' },
      scene: {
        active: ['user', 'scope'],
        hide: ['fr', 'nfr', 'hld', 'deep', 'wrap'],
        hot: ['user-scope'],
        packets: [{ path: ['user', 'scope'], label: 'Design Twitter', tone: 'req' }],
      },
    },
    {
      label: 'Functional',
      tag: 'concept',
      title: 'Requirements part 1: what should it do?',
      body:
        '**Functional requirements** are the things a user can do. For a Twitter-like app: post a tweet, follow someone, see a feed of tweets. Think of them as the verbs of the product. Write a short list first. If you skip this step you may build the wrong thing very well.',
      analogy: 'It’s like a menu at a restaurant. It lists the dishes you can order.',
      deeper:
        'Turn features into a few clear **use cases**: `postTweet(user, text)`, `follow(a, b)`, `getTimeline(user)`.\n\nAsk the interviewer to rank them. Choose the top 2 or 3 and write them on the board. Everything you design later should trace back to one of these lines.',
      scene: {
        active: ['scope', 'fr'],
        hide: ['nfr', 'hld', 'deep', 'wrap'],
        hot: ['scope-fr'],
        notes: [{ at: 'fr', text: 'post · follow · feed', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Non-functional',
      tag: 'concept',
      title: 'Requirements part 2: how well should it work?',
      body:
        '**Non-functional requirements** describe quality: how fast, how reliable, how big. “Feed loads in under 200 ms.” “Works even if a server dies.” “Handles 100 million daily users.” These numbers decide your design more than the features do.',
      analogy: 'The menu says what dishes exist. Non-functional requirements say how quickly the food arrives and how many guests the restaurant can seat.',
      deeper:
        'Common ones: **scalability**, **availability**, **latency**, **consistency**, **durability**, **security** and **cost**. Always attach numbers, such as “99.9% available” or “p99 latency below 300 ms”.\n\nTwo systems with the same features can have totally different designs if one serves 1,000 users and the other 100 million.',
      callout: { kind: 'key', text: 'Features tell you what to build. Numbers tell you how to build it.' },
      scene: {
        active: ['scope', 'nfr'],
        hide: ['hld', 'deep', 'wrap'],
        hot: ['scope-nfr'],
        notes: [{ at: 'nfr', text: '100M users · 99.9%\nfeed < 200 ms', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Scope',
      tag: 'technique',
      title: 'Scoping: say what you will NOT build',
      body:
        'You cannot design all of Twitter in 45 minutes. So agree on a small slice. Say it out loud: “I’ll skip direct messages and ads. I’ll focus on posting and the home feed.” Ask about numbers too: how many users, how many reads versus writes? This keeps you focused.',
      analogy: 'It’s like packing for a trip. You decide the size of the suitcase first, then choose what fits.',
      deeper:
        'Good clarifying questions:\n\n- Who are the users, and how many (DAU)?\n- Which 2 or 3 features matter most?\n- Is it read-heavy or write-heavy?\n- What are the latency and availability targets?\n- Do we need to support mobile, web, or both?\n\nWrite the agreed scope in a corner of the board and point back to it.',
      callout: { kind: 'warn', text: 'Starting to draw boxes before asking a single question is the number-one beginner mistake.' },
      scene: {
        active: ['scope', 'fr', 'nfr'],
        hide: ['hld', 'deep', 'wrap'],
        hot: ['scope-fr', 'scope-nfr'],
        packets: [
          { path: ['scope', 'user'], label: 'How many users?', tone: 'req' },
          { path: ['user', 'scope'], label: '100M daily', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: '4 steps',
      tag: 'technique',
      title: 'The 4-step framework',
      body:
        'Use the same recipe every time. **1 Scope** (about 5 minutes): ask questions and agree on features and numbers. **2 High-level design** (10 minutes): draw the main boxes. **3 Deep dive** (20 minutes): go deep on the hardest parts. **4 Wrap-up** (5 minutes): summarise and name bottlenecks.',
      analogy: 'It’s like writing an essay: understand the question, outline, write the hard paragraphs, then read it through once more.',
      deeper:
        '**Step 2** gives an end-to-end picture: client, load balancer, app servers, database, cache. Get the interviewer’s nod before going deeper.\n\n**Step 3** is where you shine. Pick the parts with the most risk, like feed generation or storing 10 TB of photos per day, and discuss alternatives and costs.\n\n**Step 4**: recap, point out single points of failure, and say what you would add with more time (monitoring, rate limiting, multi-region).',
      scene: {
        active: ['scope', 'hld', 'deep', 'wrap'],
        hide: ['fr', 'nfr'],
        hot: ['scope-hld', 'hld-deep', 'deep-wrap'],
        packets: [{ path: ['scope', 'hld', 'deep', 'wrap'], label: 'next step', tone: 'ok', speed: 0.9 }],
      },
    },
  ],
  devNotes: [
    'Spend the first minutes of any design doc on requirements and numbers, not on boxes.',
    'Write down explicit non-goals. They save you from endless scope creep.',
    'Keep one running list of assumptions (for example “100M DAU”) so reviewers can challenge them.',
    'Design for today’s load plus a clear path to 10x, not for 1000x on day one.',
  ],
  interview: [
    {
      q: 'How do you start a system design interview?',
      a: 'I start by clarifying, not drawing. I ask who the users are, which two or three features matter most, the scale (daily active users, reads versus writes) and the non-functional targets such as latency and availability. I repeat the scope back and write it on the board. Then I do rough estimates, sketch a high-level design, and only after the interviewer agrees do I dive deep into the riskiest parts.',
    },
    {
      q: 'What is the difference between functional and non-functional requirements?',
      a: 'Functional requirements say what the system does: post a tweet, follow a user, search. Non-functional requirements say how well it does it: latency, availability, scalability, consistency, durability, security, cost. For design, non-functional requirements often matter more: a feed for 1,000 users and a feed for 100 million users have the same features but very different architectures.',
    },
    {
      q: 'What if the interviewer’s question is very vague, like “design YouTube”?',
      a: 'Vague is on purpose. I narrow it: upload and watch videos, maybe search, skip comments and recommendations. I confirm the scale, for example 1 billion daily views, and the targets, such as playback starting in under 2 seconds. By naming what I will not build, I show I can manage scope.',
    },
  ],
  pitfalls: [
    'Jumping straight into tools (“use Kafka!”) before knowing the requirements.',
    'Trying to design everything. A shallow sketch of ten features scores worse than a deep design of three.',
    'Treating the first design as final. State trade-offs and be open to changing it.',
  ],
};

/* ───────────────────────── Lesson 2: Scalability & availability ───────────────────────── */
const scalabilityAvailability: Lesson = {
  id: 'sd-scalability-availability',
  title: 'Scalability, Availability & Reliability',
  minutes: 12,
  level: 'Beginner',
  summary: 'How a system grows, how often it stays up, and how fast it answers: the vocabulary behind every design discussion.',
  bigIdea: 'A shop that gets busy can buy a bigger counter (vertical) or open more counters (horizontal), and a good shop also keeps a spare cashier in case one is sick.',
  learn: [
    'What scalability means, and vertical vs horizontal scaling',
    'Availability measured in nines, and the words SLA, SLO and SLI',
    'The difference between availability and reliability',
    'Latency vs throughput, and why p99 matters more than the average',
    'Why single points of failure must be removed',
  ],
  metrics: ['Servers', 'Capacity', 'Availability'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'users', kind: 'user', x: 100, y: 220, label: 'Users', sub: 'growing crowd', info: 'More users means more requests per second.' },
      { id: 'lb', kind: 'lb', x: 290, y: 220, label: 'Load balancer', sub: 'splits traffic', info: 'Shares requests among identical servers. Added once we scale horizontally.' },
      { id: 's1', kind: 'server', x: 490, y: 100, label: 'Server 1', sub: '1,000 RPS', info: 'One app server that can handle about 1,000 requests per second.' },
      { id: 's2', kind: 'server', x: 490, y: 220, label: 'Server 2', sub: '1,000 RPS', info: 'An identical copy. If Server 1 dies, this one keeps going.' },
      { id: 's3', kind: 'server', x: 490, y: 340, label: 'Server 3', sub: '1,000 RPS', info: 'Another copy. Adding copies adds capacity.' },
      { id: 'db', kind: 'db', x: 680, y: 220, label: 'Database', sub: 'primary + replica', info: 'Stores the data. It can be a bottleneck, so it needs its own scaling plan.' },
    ],
    links: [
      { from: 'users', to: 'lb' },
      { from: 'users', to: 's1', dashed: true },
      { from: 'lb', to: 's1' },
      { from: 'lb', to: 's2' },
      { from: 'lb', to: 's3' },
      { from: 's1', to: 'db' },
      { from: 's2', to: 'db' },
      { from: 's3', to: 'db' },
    ],
  },
  steps: [
    {
      label: 'Scalability',
      tag: 'problem',
      title: 'One server, too many visitors',
      body:
        '**Scalability** means the system can handle more users without falling over. Imagine one server that can answer 1,000 requests per second (**RPS**). On launch day 5,000 people arrive. Requests pile up, pages get slow, and then the server crashes. We must grow somehow.',
      analogy: 'It’s like a lemonade stand with one seller. When a crowd comes, the line gets long and people leave.',
      deeper:
        'Scalability is not “fast”. A system can be fast for 10 users and collapse at 10,000. A scalable system keeps its latency steady as load grows, by adding resources.\n\nSigns of trouble: CPU near 100%, growing request queues, rising error rates and timeouts.',
      metrics: { Servers: '1', Capacity: '1,000 RPS' },
      scene: {
        active: ['s1'],
        hide: ['lb', 's2', 's3', 'db'],
        hot: ['users-s1'],
        packets: [
          { path: ['users', 's1'], label: '5,000 RPS', tone: 'bad', speed: 1.0 },
          { path: ['users', 's1'], label: 'timeout', tone: 'bad', delay: 0.8, lost: true },
        ],
        notes: [{ at: 's1', text: 'Overloaded!', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Vertical',
      tag: 'technique',
      title: 'Option 1: a bigger server (vertical scaling)',
      body:
        '**Vertical scaling** (scale up) means giving the same server more power: more CPU, more memory, faster disks. It is simple, because your code does not change. But there is a limit: the biggest computer you can buy. And if it breaks, everything stops.',
      analogy: 'It’s like giving the lemonade seller a faster blender. Handy, but there is only so fast one blender can go.',
      deeper:
        'Pros: no code changes, no network hops between parts, easy to reason about. Cons: hardware ceilings (for example a 96-core, 768 GB machine), cost rising faster than capacity, and a **single point of failure**.\n\nMany real systems start vertical (a big PostgreSQL box) and go horizontal only when forced.',
      callout: { kind: 'tip', text: 'Vertical first is fine for a young product. It is the quickest win while the team is small.' },
      scene: {
        active: ['s1'],
        hide: ['lb', 's2', 's3', 'db'],
        notes: [{ at: 's1', text: '4 cores → 64 cores\nstill ONE box', tone: 'data', pos: 'top' }],
      },
      metrics: { Servers: '1 (bigger)', Capacity: '8,000 RPS' },
    },
    {
      label: 'Horizontal',
      tag: 'technique',
      title: 'Option 2: more servers (horizontal scaling)',
      body:
        '**Horizontal scaling** (scale out) means adding more machines of the same kind and sharing the work. A **load balancer** sits in front and sends each request to one of them. Need more capacity? Add another box. One box dies? The others carry on.',
      analogy: 'It’s like opening three more lemonade stands. The crowd splits up, and if one seller is sick the others keep serving.',
      deeper:
        'Horizontal scaling has no hard ceiling and gives fault tolerance, but costs complexity: requests must be spread (load balancer), servers should be **stateless** (no user data stored only in memory), and shared data needs a shared store.\n\nNetflix, Instagram and Uber all run fleets of thousands of identical servers behind load balancers.',
      callout: { kind: 'key', text: 'Scale out the stateless tier first. It is the easiest part to copy.' },
      scene: {
        active: ['lb', 's1', 's2', 's3'],
        hot: ['users-lb', 'lb-s1', 'lb-s2', 'lb-s3'],
        hide: ['db'],
        packets: [
          { path: ['users', 'lb', 's1'], label: 'req', tone: 'req' },
          { path: ['users', 'lb', 's2'], label: 'req', tone: 'req', delay: 0.5 },
          { path: ['users', 'lb', 's3'], label: 'req', tone: 'req', delay: 1.0 },
        ],
        notes: [{ at: 's2', text: '3 x 1,000 = 3,000 RPS', tone: 'ok', pos: 'right' }],
      },
      metrics: { Servers: '3', Capacity: '3,000 RPS' },
    },
    {
      label: 'Nines',
      tag: 'concept',
      title: 'Availability: counting the nines',
      body:
        '**Availability** is the share of time a system is up and working. It is written in “nines”. 99% sounds high, but it allows over 3 days of downtime a year! Each extra nine is ten times harder and more expensive. Most good web services aim for 99.9% to 99.99%.',
      analogy: 'It’s like a shop’s opening hours. “Open 99% of the time” still means being closed for several days a year.',
      deeper:
        'Availability = uptime / (uptime + downtime). A **SLA** (agreement) is the promise to customers, often with refunds. A **SLO** (objective) is the internal target, for example 99.95%, set stricter than the SLA. A **SLI** (indicator) is the measured number, such as “share of requests answered successfully”.\n\nChained systems multiply: two 99.9% services in a row give about 99.8%.',
      callout: { kind: 'key', text: 'Downtime per year: 99% = 3.65 days, 99.9% = 8.8 hours, 99.99% = 53 minutes, 99.999% = 5 minutes.' },
      scene: {
        active: ['lb', 's1', 's2', 's3', 'db'],
        tables: [
          {
            title: 'Availability',
            cols: ['Nines', 'Down / year'],
            rows: [['99%', '3.65 days'], ['99.9%', '8.8 hours'], ['99.99%', '52.6 min'], ['99.999%', '5.3 min']],
            hi: [1, 2],
            corner: 'tl',
          },
        ],
      },
      metrics: { Availability: '99.9%' },
    },
    {
      label: 'Reliability',
      tag: 'concept',
      title: 'Reliability and single points of failure',
      body:
        '**Reliability** means the system does the right thing, even when parts break. **Availability** means it is up. A system can be up but give wrong answers, so it is available but not reliable. The cure is **redundancy**: no single part should be able to take everything down.',
      analogy: 'It’s like a plane with two engines. If one fails, the other still flies you home.',
      deeper:
        'A **single point of failure** (**SPOF**) is any component whose failure stops the whole system. Remove them by duplicating: several app servers, a database with a **replica** that can take over (**failover**), two load balancers, multiple data centres.\n\nAlso add health checks, retries with backoff, timeouts and graceful degradation (show cached results instead of an error page).',
      callout: { kind: 'warn', text: 'The load balancer and the database are the usual hidden single points of failure. Always ask “what if this dies?”.' },
      scene: {
        active: ['s2', 'db'],
        packets: [
          { path: ['lb', 's1'], label: 'health ✕', tone: 'bad', lost: true },
          { path: ['lb', 's2'], label: 'req', tone: 'ok', delay: 1.2 },
        ],
        notes: [
          { at: 's1', text: 'Crashed', tone: 'bad', pos: 'top' },
          { at: 'db', text: 'Replica ready to\ntake over', tone: 'ok', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Latency',
      tag: 'concept',
      title: 'Latency vs throughput',
      body:
        '**Latency** is how long one request takes, like 120 ms. **Throughput** is how many requests are done each second, like 3,000 RPS. They are different. A wide highway carries many cars (high throughput), but each car can still take a long time to arrive (high latency).',
      analogy: 'A water pipe: throughput is how much water flows per second. Latency is how long one drop takes to travel from one end to the other.',
      deeper:
        'Do not look only at the average. Use **percentiles**: p50 is the median, **p99** is the time that 99% of requests beat. If p99 is 2 s, one in a hundred users waits 2 s or more, and heavy users make many requests so they hit it often.\n\nAmazon found about 100 ms extra delay cost around 1% in sales. Fast tails matter.',
      callout: { kind: 'tip', text: 'Quote latency as p50 / p95 / p99, never as one average.' },
      scene: {
        active: ['users', 'lb', 's1'],
        hide: ['db'],
        packets: [{ path: ['users', 'lb', 's1', 'lb', 'users'], label: '120 ms', tone: 'data', speed: 0.7 }],
        notes: [{ at: 'lb', text: 'Latency: 1 request\nThroughput: 3,000/s', tone: 'ctrl', pos: 'top' }],
      },
      metrics: { Capacity: '3,000 RPS' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Putting the words together',
      body:
        'To grow, **scale out** the stateless servers and put a load balancer in front. Keep data in a shared database that is itself replicated. Set an **SLO** such as 99.9%, remove **single points of failure**, and watch **p99 latency**. These few words are the vocabulary of every design talk.',
      analogy: 'A busy restaurant: more waiters, a host seating guests, a spare chef on standby, and a timer on every order.',
      deeper:
        'Rule of thumb: stateless tier scales out easily; data tier is harder (replication, sharding). Plan capacity with headroom: run at 50 to 70 percent so that a failed server does not push the rest over the edge.',
      scene: {
        active: ['users', 'lb', 's1', 's2', 's3', 'db'],
        hot: ['users-lb', 'lb-s1', 'lb-s2', 'lb-s3', 's1-db', 's2-db', 's3-db'],
        packets: [{ path: ['users', 'lb', 's2', 'db'], label: 'request', tone: 'ok' }],
      },
      metrics: { Servers: '3', Capacity: '3,000 RPS', Availability: '99.9%' },
    },
  ],
  devNotes: [
    'Keep app servers stateless: store sessions in Redis or a database, not in process memory.',
    'Define an SLO before you build, and measure the SLI from day one.',
    'Run at 50 to 70 percent load so one server failing does not cause a chain reaction.',
    'Always ask of each box: “if this dies, what happens?”',
    'Track p95 and p99 latency, not just averages.',
  ],
  interview: [
    {
      q: 'Vertical vs horizontal scaling: when do you choose each?',
      a: 'Vertical scaling (bigger machine) is simplest, needs no code changes and is great early or for hard-to-split components such as a relational primary. It hits a hardware ceiling, gets expensive and is a single point of failure. Horizontal scaling adds identical machines behind a load balancer, has no hard limit and adds fault tolerance, but needs stateless services and a plan for shared data. In practice I scale the stateless tier horizontally and scale the database vertically first, then add replicas and sharding.',
    },
    {
      q: 'What does 99.99% availability mean and how do you reach it?',
      a: 'About 52 minutes of downtime per year, or roughly 4 minutes per month. To reach it, remove single points of failure: multiple app servers across availability zones, replicated databases with automatic failover, redundant load balancers, health checks, safe deployments (canary, rollback) and fast on-call response. Each dependency counts: the final availability is roughly the product of the chain, so a path of three 99.99% parts is about 99.97%.',
    },
    {
      q: 'What is the difference between SLA, SLO and SLI?',
      a: 'An SLI is a measured indicator, for example the percentage of requests that returned success in under 300 ms. An SLO is the internal target for that indicator, like 99.9% over 30 days. An SLA is the contractual promise to customers, usually looser than the SLO and with penalties such as credits. Teams use the gap between SLO and 100% as an error budget to decide when to slow feature releases.',
    },
    {
      q: 'Why is p99 latency more important than average latency?',
      a: 'Averages hide slow outliers. If 1% of requests take 3 seconds the average still looks fine, but with millions of requests many users are hurt, and a page that makes ten backend calls hits the slow tail often. Percentiles show the experience of unlucky users and expose problems like garbage collection pauses, cold caches and overloaded nodes.',
    },
  ],
  pitfalls: [
    'Confusing “fast” with “scalable”. A quick system for 10 users may fall apart at 10,000.',
    'Forgetting that the database or load balancer can be the single point of failure.',
    'Promising 99.99% in an SLA while the SLO and architecture only support 99.9%.',
    'Quoting only average latency.',
  ],
};

/* ───────────────────────── Lesson 3: Back-of-envelope estimation ───────────────────────── */
const estimation: Lesson = {
  id: 'sd-back-of-envelope',
  title: 'Back-of-the-Envelope Estimation',
  minutes: 14,
  level: 'Beginner',
  summary: 'Quick, rough maths that tells you whether you need one server or a thousand, before you draw anything.',
  bigIdea: 'Estimating is like guessing how many pizzas to order for a party: you do not need the exact number, just the right size of number.',
  learn: [
    'Why rough numbers (powers of ten) are enough in design',
    'Latency numbers every engineer should know',
    'Turning daily users into QPS, storage and bandwidth',
    'A worked example: a Twitter-like service',
    'How the numbers pick the architecture (one box vs a fleet)',
  ],
  metrics: ['Write QPS', 'Read QPS', 'Storage / yr'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'client', kind: 'phone', x: 100, y: 220, label: '100M DAU', sub: 'phones + web', info: '100 million daily active users, each reads about 100 tweets and posts about 2 per day.' },
      { id: 'api', kind: 'server', x: 310, y: 220, label: 'API tier', sub: 'stateless servers', info: 'Receives every read and write. About 115k reads/s at the average.' },
      { id: 'cache', kind: 'cache', x: 520, y: 100, label: 'Cache', sub: 'hot timelines', info: 'Serves most reads from memory (Redis), so the database sees far fewer requests.' },
      { id: 'db', kind: 'db', x: 520, y: 340, label: 'Tweet store', sub: '~22 TB/yr text', info: 'Stores 200M tweets per day, about 60 GB/day of text.' },
      { id: 'media', kind: 'cdn', x: 690, y: 220, label: 'Media store', sub: '~3.6 PB/yr', info: 'Photos and videos in object storage, served through a CDN.' },
    ],
    links: [
      { from: 'client', to: 'api' },
      { from: 'api', to: 'cache' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'media' },
    ],
  },
  steps: [
    {
      label: 'Why',
      tag: 'problem',
      title: 'Why guess numbers at all?',
      body:
        'Before building, you need to know the size of the problem. Will 100 users or 100 million use it? One server can handle a small blog. Facebook needs a whole fleet. A quick estimate, done in a minute, tells you which kind of problem you have. It only needs the right power of ten.',
      analogy: 'It’s like deciding how big a bus you need before a school trip. You count roughly 30 kids, not exactly 29 or 31.',
      deeper:
        'Estimates help you decide: do we need sharding? can it fit in one machine’s RAM? is the network or the disk the bottleneck? They also expose silly designs early, such as “store everything in one MySQL box” for 5 PB of photos.\n\nRound aggressively: 86,400 seconds per day becomes about 100,000 (10^5). State your assumptions out loud.',
      callout: { kind: 'tip', text: 'Say “assume” often. The interviewer wants your method, not a perfect answer.' },
      scene: {
        active: ['client'],
        hide: ['api', 'cache', 'db', 'media'],
        notes: [{ at: 'client', text: 'How big is this?', pos: 'top' }],
      },
    },
    {
      label: 'Latency',
      tag: 'concept',
      title: 'Numbers every engineer should know',
      body:
        'Some speeds are worth remembering. Memory is fast (about 100 nanoseconds). A fast disk (SSD) read is about 100 microseconds, a thousand times slower. A trip inside a data centre is about half a millisecond. A trip across an ocean is about 150 ms. So: memory beats disk, and disk beats network.',
      analogy: 'It’s like travel times: grabbing a pen from your desk (memory), walking to the library (SSD), flying to another country (cross-ocean).',
      deeper:
        'Approximate figures (Jeff Dean’s famous list, rounded):\n\n- L1 cache reference: 1 ns\n- RAM reference: 100 ns\n- SSD random read: 100 µs\n- Round trip in the same data centre: 500 µs\n- Spinning disk seek: 10 ms\n- Send a packet California → Netherlands → California: 150 ms\n\nTake-aways: compress data before sending, avoid disk seeks, keep chatty calls inside one data centre, and cache hot data in memory.',
      callout: { kind: 'key', text: 'RAM is about 1,000x faster than SSD, and SSD is about 100x faster than a disk seek.' },
      scene: {
        active: ['api', 'cache', 'db'],
        hide: ['client', 'media'],
        tables: [
          {
            title: 'Latency',
            cols: ['Operation', 'Time'],
            rows: [['RAM read', '100 ns'], ['SSD read', '100 µs'], ['Same-DC trip', '0.5 ms'], ['Disk seek', '10 ms'], ['Cross-ocean', '150 ms']],
            hi: [0, 1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Shortcuts',
      tag: 'technique',
      title: 'Handy shortcuts: powers and seconds',
      body:
        'Learn a few anchors. A day has about 100,000 seconds (really 86,400). So **1 million requests per day is about 12 per second**. A kilobyte is a thousand bytes, a megabyte a million, a gigabyte a billion, a terabyte a trillion. Dividing by 100,000 turns “per day” into “per second”.',
      analogy: 'It’s like knowing a mile is about 1.6 km. You do not need a calculator to get close.',
      deeper:
        'Cheat sheet:\n\n- 1 day ≈ 10^5 s, 1 month ≈ 2.5 million s, 1 year ≈ 30 million s (about 3 x 10^7)\n- 1 KB = 10^3 B, 1 MB = 10^6, 1 GB = 10^9, 1 TB = 10^12, 1 PB = 10^15\n- **QPS** (queries per second) = requests per day / 100,000\n- Peak QPS is usually 2x to 3x the average\n- A good server handles about 1,000 to 10,000 simple requests per second',
      callout: { kind: 'tip', text: 'Writing units on every line (“200M tweets/day x 300 B”) catches most mistakes.' },
      scene: {
        active: ['client', 'api'],
        hide: ['cache', 'db', 'media'],
        tables: [
          {
            title: 'Quick conversions',
            cols: ['Per day', 'Per second'],
            rows: [['1 M', '~12'], ['100 M', '~1,200'], ['1 B', '~12,000'], ['10 B', '~115,000']],
            hi: [3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'QPS',
      tag: 'example',
      title: 'Example: how many requests per second?',
      body:
        'Our Twitter-like app has **100 million daily users**. Each posts about 2 tweets and reads about 100. Writes: 200 million tweets a day, which is about **2,300 per second**. Reads: 10 billion a day, about **115,000 per second**. Peak is around 3x, so plan for ~350,000 reads per second.',
      analogy: 'It’s like counting how many people walk through a mall door per second by dividing the daily visitors by the seconds in the day.',
      deeper:
        'Writes: 100M users x 2 = 200M/day ÷ 86,400 ≈ 2,300 write QPS (peak about 7,000).\n\nReads: 100M x 100 = 10B/day ÷ 86,400 ≈ 115,000 read QPS (peak about 350,000).\n\nRead : write ≈ 50 : 1, so the system is **read-heavy**. That points straight at caching, read replicas and pre-computed timelines. One server cannot do 350k QPS, so we need dozens of app servers behind a load balancer.',
      callout: { kind: 'key', text: 'Read:write ratio steers the design. 50:1 means cache everything you can.' },
      scene: {
        active: ['client', 'api'],
        hide: ['media'],
        packets: [
          { path: ['client', 'api'], label: '2.3k writes/s', tone: 'data' },
          { path: ['client', 'api'], label: '115k reads/s', tone: 'req', delay: 0.9 },
        ],
        notes: [{ at: 'api', text: 'peak reads ≈ 350k/s', tone: 'bad', pos: 'bottom' }],
      },
      metrics: { 'Write QPS': '2,300', 'Read QPS': '115,000' },
    },
    {
      label: 'Storage',
      tag: 'example',
      title: 'Example: how much storage?',
      body:
        'A tweet with text and details is about **300 bytes**. 200 million a day is **60 GB a day**, or about 22 TB a year. Small! But 10% of tweets have a photo or video of about 500 KB: 20 million x 500 KB is **10 TB a day**, or **3.6 PB a year**. Media is the real storage problem.',
      analogy: 'The text is like postcards. The photos are like a truck full of boxes. You mostly plan for the truck.',
      deeper:
        'Text: 200M x 300 B = 60 GB/day; x 365 ≈ 22 TB/year. Fits comfortably in a sharded database.\n\nMedia: 20M x 500 KB = 10 TB/day; x 365 ≈ 3.6 PB/year. Needs object storage (like Amazon S3) and a CDN, not a database.\n\nMultiply by replication (usually 3 copies) for the real footprint: about 11 PB per year for media. Decide a retention period, such as 5 years, to bound the total.',
      callout: { kind: 'tip', text: 'Do the calculation per day first, then multiply by 365 and by the replication factor.' },
      scene: {
        active: ['db', 'media'],
        hot: ['api-db', 'api-media'],
        notes: [
          { at: 'db', text: '60 GB/day text\n≈ 22 TB/yr', tone: 'data', pos: 'bottom' },
          { at: 'media', text: '10 TB/day media\n≈ 3.6 PB/yr', tone: 'bad', pos: 'bottom' },
        ],
      },
      metrics: { 'Storage / yr': '3.6 PB media' },
    },
    {
      label: 'Bandwidth',
      tag: 'example',
      title: 'Example: bandwidth, servers and the design',
      body:
        'Incoming media is 10 TB a day, about **115 MB per second**, or **1 gigabit per second**. Reading text: 115,000 x 300 bytes is only 35 MB per second. If one server does 5,000 QPS, we need about 25 servers on average and 70 at peak. So: many app servers, a cache for reads, object storage plus a CDN for media.',
      analogy: 'You counted the guests, the food and the road width. Now you know whether you need a house, a hall or a stadium.',
      deeper:
        'Ingress: 10 TB / 86,400 s ≈ 115 MB/s ≈ 0.93 Gbit/s (peak ~3 Gbit/s).\n\nEgress is much bigger, because every uploaded photo is viewed many times; this is exactly why a **CDN** is needed.\n\nServers: 350k peak QPS ÷ 5k per server ≈ 70, plus 30% headroom ≈ 90 servers.\n\nCache: if the hottest 20% of timelines fit in memory (say 1 TB total), a Redis cluster of a few machines absorbs most reads. The numbers have now justified every box on the diagram.',
      callout: { kind: 'key', text: 'Estimation is not trivia. Each number should justify one design decision.' },
      scene: {
        active: ['client', 'api', 'cache', 'db', 'media'],
        hot: ['client-api', 'api-cache', 'api-db', 'api-media'],
        packets: [
          { path: ['client', 'api', 'cache'], label: 'hit ~90%', tone: 'ok' },
          { path: ['api', 'media'], label: '115 MB/s', tone: 'data', delay: 1.0 },
        ],
        notes: [{ at: 'api', text: '~90 servers at peak', tone: 'ctrl', pos: 'bottom' }],
      },
      metrics: { 'Write QPS': '2,300', 'Read QPS': '115,000', 'Storage / yr': '3.6 PB media' },
    },
  ],
  devNotes: [
    'Memorise the anchors: 86,400 s per day, powers of ten for data sizes, and the latency table.',
    'Always write units and state assumptions; interviewers fix your assumptions more happily than your arithmetic.',
    'Use peak = 2x to 3x average for capacity, and add 30 percent headroom.',
    'Compute read:write ratio first. It decides cache, replica and queue choices.',
    'Replace guesses with real metrics (from Prometheus or CloudWatch) once the system exists.',
  ],
  interview: [
    {
      q: 'Estimate the QPS and storage for a service with 100 million daily users.',
      a: 'I state assumptions: each user does 2 writes and 100 reads a day and a write is 300 bytes. Writes are 200M per day divided by about 100,000 seconds, so around 2,000 to 2,300 QPS (about 7,000 at peak). Reads are 10B per day, so about 115,000 QPS (about 350,000 at peak). Text storage is 200M x 300 B = 60 GB per day, roughly 22 TB a year, times 3 for replication. If 10% of posts carry 500 KB of media, that adds about 10 TB a day. The read-heavy ratio suggests caching and read replicas, and the media volume suggests object storage with a CDN.',
    },
    {
      q: 'Why does the read:write ratio matter?',
      a: 'It decides where the bottleneck is. A read-heavy system (50:1 or more) benefits from caches, read replicas, CDNs and pre-computed results. A write-heavy system (logging, metrics, chat) needs sharding, append-only storage like Kafka or Cassandra, batching and queues. Getting this wrong means building the expensive part in the wrong place.',
    },
    {
      q: 'Which latency numbers should you remember, and what do they tell you?',
      a: 'RAM about 100 ns, SSD about 100 µs, a round trip inside a data centre about 0.5 ms, a disk seek about 10 ms and a cross-continent round trip about 150 ms. They tell me to keep hot data in memory, avoid sequential network calls across regions, batch small requests, compress payloads, and place data near users with CDNs and regional replicas.',
    },
  ],
  pitfalls: [
    'Hunting for exact numbers. Powers of ten are enough; spending ten minutes on arithmetic is a loss.',
    'Forgetting peak traffic and replication, which multiply your totals by 3x or more.',
    'Mixing up bits and bytes (network speeds are in bits, storage is in bytes).',
    'Estimating without stating assumptions, so the result cannot be checked.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sd-foundations',
  num: 1,
  title: 'Foundations & Estimation',
  blurb: 'What system design is, how to run a design session, the vocabulary of scale and uptime, and the maths to size a system.',
  lessons: [whatIsSystemDesign, scalabilityAvailability, estimation],
  quiz: [
    {
      q: 'What should you do first when given “design a chat app”?',
      options: ['Draw the database schema', 'Ask clarifying questions and agree on scope', 'Choose Kafka', 'Start estimating storage for 10 years'],
      answer: 1,
      explain: 'Requirements and scope come first. Without them you may design the wrong system, however good the tools.',
    },
    {
      q: 'Which of these is a non-functional requirement?',
      options: ['User can follow another user', 'User can upload a photo', 'The feed must load in under 200 ms', 'User can delete a post'],
      answer: 2,
      explain: 'Non-functional requirements describe how well the system works (speed, uptime, scale). The others are features.',
    },
    {
      q: 'About how much downtime per year does 99.9% availability allow?',
      options: ['3.65 days', '8.8 hours', '52 minutes', '5 minutes'],
      answer: 1,
      explain: '99.9% (“three nines”) allows about 8.8 hours a year. 99.99% allows about 52 minutes.',
    },
    {
      q: 'What is the main drawback of vertical scaling?',
      options: ['It needs a load balancer', 'It needs code changes', 'It has a hardware ceiling and is a single point of failure', 'It cannot use more RAM'],
      answer: 2,
      explain: 'A bigger single machine has a limit and, if it dies, everything stops. Horizontal scaling avoids both.',
    },
    {
      q: '200 million writes per day is roughly how many writes per second?',
      options: ['About 230', 'About 2,300', 'About 23,000', 'About 230,000'],
      answer: 1,
      explain: '200,000,000 divided by about 86,400 seconds is roughly 2,300 per second.',
    },
    {
      q: 'Why look at p99 latency instead of the average?',
      options: ['It is easier to compute', 'It shows how slow the unlucky 1% of requests are', 'It is always lower than the average', 'It measures throughput'],
      answer: 1,
      explain: 'Averages hide slow outliers. p99 shows the experience of the slowest 1%, which matters at large scale.',
    },
  ],
  terms: {
    QPS: { full: 'Queries Per Second', desc: 'How many requests a system handles each second. The basic unit of load.' },
    RPS: { full: 'Requests Per Second', desc: 'Same idea as QPS: how many requests arrive each second.' },
    DAU: { full: 'Daily Active Users', desc: 'How many different people use a product on a typical day.' },
    SLA: { full: 'Service Level Agreement', desc: 'The promise made to customers about uptime or speed, often with refunds if missed.' },
    SLO: { full: 'Service Level Objective', desc: 'The internal target for a service, for example 99.9% of requests succeed. Stricter than the SLA.' },
    SLI: { full: 'Service Level Indicator', desc: 'The measured number an SLO is checked against, like the fraction of successful requests.' },
    SPOF: { full: 'Single Point of Failure', desc: 'One component whose failure would bring down the whole system.' },
    p99: { full: '99th percentile', desc: 'The value that 99% of measurements are below. p99 latency of 2 s means 1 in 100 requests is slower than 2 s.' },
    CDN: { full: 'Content Delivery Network', desc: 'Servers spread around the world that keep copies of files close to users so they load faster.' },
    CPU: { full: 'Central Processing Unit', desc: 'The chip that runs program instructions.' },
    RAM: { full: 'Random Access Memory', desc: 'Fast, temporary memory a computer uses for running programs and hot data.' },
    SSD: { full: 'Solid State Drive', desc: 'A storage drive with no moving parts. Much faster than a spinning disk.' },
    TB: { full: 'Terabyte', desc: 'About one trillion bytes (1,000 gigabytes).' },
    PB: { full: 'Petabyte', desc: 'About one quadrillion bytes (1,000 terabytes).' },
    GB: { full: 'Gigabyte', desc: 'About one billion bytes.' },
    MB: { full: 'Megabyte', desc: 'About one million bytes.' },
    KB: { full: 'Kilobyte', desc: 'About one thousand bytes.' },
  },
};

export default chapter;
