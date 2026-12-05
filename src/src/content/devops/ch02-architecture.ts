import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: The monolith ───────────────────────── */
const monolith: Lesson = {
  id: 'dv-monolith',
  title: 'The Monolith: One App, One Box',
  minutes: 9,
  level: 'Beginner',
  summary: 'TaskBoard starts as a monolith: one codebase, one process, one database and one deploy. That is simple and good, until it grows very big.',
  bigIdea: 'A monolith is like a small family restaurant where one kitchen cooks everything: easy to run, but crowded when the menu and the staff get huge.',
  learn: [
    'What a monolith is, using TaskBoard’s API as the example',
    'Why a monolith is simple to build, test, deploy and debug',
    'What starts to hurt as the app and the team grow',
    'Why a tidy “modular monolith” is often the best first choice',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'br', kind: 'browser', x: 80, y: 220, label: 'Browser', info: 'Users of TaskBoard.' },
      { id: 'web', kind: 'container', x: 210, y: 220, label: 'taskboard-web', sub: 'nginx :80', info: 'Serves the React frontend and forwards /api calls.' },
      { id: 'api', kind: 'app', x: 370, y: 220, label: 'taskboard-api', sub: 'Express :3000', info: 'ONE Node.js process with ALL the features inside it.' },
      { id: 'tasks', kind: 'code', x: 530, y: 110, label: 'tasks module', sub: '/api/tasks', info: 'Add, list and tick off tasks.' },
      { id: 'users', kind: 'code', x: 530, y: 220, label: 'users module', sub: '/api/users', info: 'Sign-up, log-in and profiles.' },
      { id: 'notify', kind: 'code', x: 530, y: 330, label: 'notify module', sub: 'emails', info: 'Sends “task done” and reminder emails.' },
      { id: 'db', kind: 'db', x: 700, y: 220, label: 'PostgreSQL', sub: 'db: taskboard', info: 'One database with tables tasks, users and notifications.' },
    ],
    links: [
      { from: 'br', to: 'web' },
      { from: 'web', to: 'api' },
      { from: 'api', to: 'tasks', dashed: true },
      { from: 'api', to: 'users', dashed: true },
      { from: 'api', to: 'notify', dashed: true },
      { from: 'tasks', to: 'db' },
      { from: 'users', to: 'db' },
      { from: 'notify', to: 'db' },
    ],
  },
  steps: [
    {
      label: 'Growing',
      tag: 'problem',
      title: 'TaskBoard is growing up',
      body:
        'At first TaskBoard only handled tasks. Now people want accounts, so they can log in. They also want emails when a task is done. Where should all this new code go? The simplest answer is: put it all in the same app. That shape has a name: a **monolith**.',
      analogy: 'Imagine a small café that adds breakfast, then lunch, then cakes. At first, it just cooks all of them in the same kitchen.',
      deeper:
        'New requirements: user accounts (`/api/users`) and notifications (email on task completion, daily reminders). The default choice in Express is to add more routers to the same app:\n\n`app.use("/api/tasks", tasksRouter); app.use("/api/users", usersRouter);`\n\nand a notifier module called directly from the tasks code. That is a monolithic architecture.',
      scene: {
        active: ['api'],
        hide: ['tasks', 'users', 'notify', 'db'],
        notes: [{ at: 'api', text: 'add log-in?\nadd emails?', pos: 'top' }],
      },
    },
    {
      label: 'One unit',
      tag: 'concept',
      title: 'A monolith is one deployable unit',
      body:
        'A **monolith** is an app where every feature lives together. Tasks, users and emails are just folders in one codebase. They run as one program, `taskboard-api`. They are built into one image and shipped in one go. “Mono” means one. One code, one program, one deploy.',
      analogy: 'It’s like one kitchen with one head chef. Starters, mains and desserts are all cooked in the same room by the same team.',
      deeper:
        'Inside `/api`: `src/tasks/`, `src/users/`, `src/notify/`. Modules call each other with plain function calls, e.g. `await notify.sendTaskDone(task)`.\n\nThe whole thing is one `package.json`, one `Dockerfile`, one image (`taskboard-api:v1.4.0`), one Kubernetes Deployment and one Helm release. Scaling means running more replicas of the entire process.',
      callout: { kind: 'key', text: 'Monolith does not mean messy. It means one unit you build and deploy together.' },
      scene: {
        active: ['api', 'tasks', 'users', 'notify'],
        hide: ['db'],
        zones: [{ label: 'one process · one deploy', x: 310, y: 50, w: 300, h: 350, tone: 'req' }],
      },
    },
    {
      label: 'One DB',
      tag: 'concept',
      title: 'One database for everything',
      body:
        'All the features share one **database**. Tasks, users and emails each get their own table, but in the same place. That makes some jobs very easy. Want “all tasks for user Asha, with her email”? That is one quick question to one database. Everything always agrees, because there is only one copy of the truth.',
      analogy: 'Think of one big pantry for the whole kitchen. Every cook can grab any ingredient, and the stock list is always right.',
      deeper:
        'One Postgres database `taskboard` with tables `tasks`, `users`, `notifications`. A join is trivial:\n\n`SELECT t.title, u.email FROM tasks t JOIN users u ON u.id = t.user_id;`\n\nAnd **ACID transactions** span features: “mark task done and queue a notification row” either both commit or both roll back. No distributed consistency problems.',
      callout: { kind: 'tip', text: 'One database means one place to back up, and answers that always agree.' },
      scene: {
        active: ['db'],
        hot: ['tasks-db', 'users-db', 'notify-db'],
        packets: [
          { path: ['api', 'tasks', 'db'], label: 'tasks', tone: 'data' },
          { path: ['api', 'users', 'db'], label: 'users', tone: 'data', delay: 0.5 },
          { path: ['api', 'notify', 'db'], label: 'notifications', tone: 'data', delay: 1 },
        ],
      },
    },
    {
      label: 'Easy build',
      tag: 'tradeoff',
      title: 'Good news: easy to build and test',
      body:
        'A monolith is wonderful when you start. There is one project to open. One command runs the whole thing. One set of tests checks everything together. A new teammate can understand TaskBoard in a day. For a small team, this is the fastest way to build.',
      analogy: 'In a small café, you can see the whole kitchen at once. New staff learn where everything is on their first morning.',
      deeper:
        '- One repo folder, one `npm ci`, one `npm test` that can run true end-to-end tests in-process.\n- Refactoring across features is one IDE rename, checked by the TypeScript compiler.\n- Local dev: `docker compose up` starts `web`, `api` and `db`. Done.\n\nMost successful products (Shopify, Basecamp, early Netflix) started as monoliths.',
      scene: {
        active: ['api', 'tasks', 'users', 'notify', 'db'],
        notes: [{ at: 'api', text: 'npm test\nall 300 pass ✓', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Easy deploy',
      tag: 'tradeoff',
      title: 'Good news: easy to deploy and debug',
      body:
        'Shipping is simple too. You build **one** image and deploy **one** thing. When there is a bug, you follow it inside one program. Features talk by calling each other directly, which is instant and never “gets lost on the network”. One log file tells the whole story.',
      analogy: 'When a dish comes out wrong, the head chef walks a few steps and checks every station in the same room.',
      deeper:
        'One pipeline, one image, one `helm upgrade --install taskboard ./helm/taskboard`. Rollback is `kubectl rollout undo deploy/taskboard-api -n taskboard`.\n\nDebugging: a single stack trace crosses features (`tasks.complete → notify.sendTaskDone`), one log stream, one debugger session. In-process calls take nanoseconds and cannot time out or fail halfway the way network calls can.',
      scene: {
        active: ['api'],
        hot: ['api-tasks', 'api-notify'],
        packets: [{ path: ['tasks', 'api', 'notify'], label: 'sendTaskDone()', tone: 'ctrl' }],
        notes: [{ at: 'api', text: 'taskboard-api:v1.4.0\none image', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Too big',
      tag: 'tradeoff',
      title: 'Bad news: it gets big and tangled',
      body:
        'Years pass. TaskBoard now has 30 features and 40 developers. The code is huge. Building and testing takes 40 minutes. Features start reaching into each other’s code, like wires all knotted together. A small change in users can break emails. Everyone is scared to touch anything.',
      analogy: 'Imagine the café becomes a huge restaurant, but still has one kitchen. Forty cooks bump into each other and nobody knows whose pan is whose.',
      deeper:
        'Symptoms of an overgrown monolith (a “big ball of mud”):\n\n- CI times balloon; flaky tests block everyone.\n- Tight coupling: modules import each other’s internals and share tables directly.\n- Merge conflicts and release trains: features wait for a fortnightly “big bang” deploy.\n- One framework or Node version upgrade must happen everywhere at once.',
      scene: {
        active: ['tasks', 'users', 'notify'],
        hot: ['api-tasks', 'api-users', 'api-notify', 'tasks-db', 'users-db', 'notify-db'],
        notes: [
          { at: 'users', text: 'touch users →\nemails break ✕', tone: 'bad', pos: 'top' },
          { at: 'api', text: 'build: 40 min', tone: 'bad', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Scale all',
      tag: 'tradeoff',
      title: 'Bad news: grow everything or nothing',
      body:
        'Every morning, thousands of reminder emails go out. Only the **notify** part is busy. But you can’t copy just that part. You must run more copies of the **whole** app, with tasks and users too. One bug can also crash everything. If the email code leaks memory, log-in dies with it.',
      analogy: 'If only the dessert station is busy, you still have to build a whole second kitchen with every station, just to make more cakes.',
      deeper:
        'Scaling is all-or-nothing: an HPA on `taskboard-api` adds full replicas even when only the notifier is CPU-bound, wasting memory. Failure isolation is weak: an unhandled exception or memory leak in `notify` restarts the pod and drops in-flight task requests too.\n\nDifferent parts may also want different tech (a Python ML recommender) but must share one runtime.',
      callout: { kind: 'warn', text: 'In a monolith, one bad part can take down the whole app.' },
      scene: {
        active: ['notify'],
        dim: ['tasks', 'users'],
        notes: [
          { at: 'notify', text: '10,000 emails/min\n🔥 CPU 95%', tone: 'bad', pos: 'right' },
          { at: 'api', text: 'must copy ALL\nof it ×5', tone: 'bad', pos: 'top' },
        ],
      },
    },
    {
      label: 'Modular',
      tag: 'technique',
      title: 'A tidy middle path: the modular monolith',
      body:
        'You don’t have to split the app right away. First, make the monolith **tidy**. Give each feature a clear fence, and let features only talk through a small front door. Each one owns its own tables. This is a **modular monolith**. It stays one deploy, but it is ready to split later if you ever need to.',
      analogy: 'Keep one kitchen, but give each station its own area, tools and shelves. If one day you open a second kitchen, the dessert station can move out in one piece.',
      deeper:
        'Enforce module boundaries: each module exports a public interface (`users/index.ts`) and lint rules (e.g. `eslint-plugin-boundaries` or Nx module rules) block deep imports. Give modules separate schemas (`tasks.*`, `users.*`) and forbid cross-module joins.\n\nThis keeps monolith simplicity while making a later **strangler-fig** extraction of one module into a microservice cheap.',
      scene: {
        active: ['tasks', 'users', 'notify'],
        zones: [
          { label: 'tasks', x: 470, y: 60, w: 120, h: 95, tone: 'ok' },
          { label: 'users', x: 470, y: 170, w: 120, h: 95, tone: 'ctrl' },
          { label: 'notify', x: 470, y: 280, w: 120, h: 95, tone: 'data' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **monolith** is one codebase, one program, one database and one deploy.\n- It is simple to build, test, deploy and debug.\n- As it grows, it gets slow, tangled and hard to scale part by part.\n- One bug can take down everything.\n- Start with a tidy **modular monolith**. Split only when it really hurts.',
      deeper:
        '- Pros: simple ops, in-process calls, ACID transactions, easy refactoring.\n- Cons at scale: long CI, coupling, all-or-nothing scaling, shared failure, slow release trains.\n- A modular monolith with enforced boundaries is the recommended default for small and mid-size teams.',
      scene: { active: ['br', 'web', 'api', 'tasks', 'users', 'notify', 'db'] },
    },
  ],
  devNotes: [
    'Default to a monolith (ideally modular) for new products; you can extract services later once boundaries are proven.',
    'Enforce boundaries with lint rules and separate DB schemas, so modules can’t reach into each other’s tables.',
    'Keep CI fast with test parallelism and build caching; a slow pipeline is usually the first monolith pain.',
    'Scale a monolith horizontally behind a load balancer; it can serve huge traffic if it is stateless.',
  ],
  interview: [
    {
      q: 'What are the advantages of a monolithic architecture?',
      a: 'One codebase and deployable unit means simple local development, end-to-end testing in-process, easy refactoring, one pipeline and one artifact to deploy and roll back. Calls between modules are in-process, so they are fast and cannot fail on the network. A single database gives ACID transactions and easy joins. Operational overhead is low.',
    },
    {
      q: 'When does a monolith start to become a problem?',
      a: 'Typically when many teams work in one codebase: CI becomes slow, coupling makes changes risky, releases batch up into infrequent big-bang deploys, and you cannot scale or upgrade one part independently. Fault isolation is weak, so a leak in one module crashes everything. These are organisational and scaling pains, not a reason to avoid monoliths for small teams.',
    },
    {
      q: 'What is a modular monolith?',
      a: 'A single deployable application split internally into well-bounded modules, each with a public interface and its own data (separate schema or tables), with rules that prevent cross-module internals access. It keeps the operational simplicity of a monolith while reducing coupling, and makes extracting a module into a microservice later much easier.',
    },
  ],
  pitfalls: [
    'Assuming “monolith” means legacy or bad. Many large, successful systems are well-run monoliths.',
    'Letting every module query every table; this is what makes later splitting painful.',
    'Storing state in memory, which prevents scaling the monolith horizontally.',
  ],
};

/* ───────────────────────── Lesson: Microservices ───────────────────────── */
const microservices: Lesson = {
  id: 'dv-microservices',
  title: 'Microservices: Many Small Apps',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Split TaskBoard into tasks, users and notify services that deploy, scale and fail on their own, and learn the price you pay for it.',
  bigIdea: 'Microservices are like a food court: separate stalls with their own cooks and fridges can each open, grow or close alone, but now they must pass orders between stalls.',
  learn: [
    'How TaskBoard splits into tasks-service, users-service and notify-service',
    'Independent deploys, independent scaling and team ownership',
    'Why each service owns its own database',
    'The costs: network calls, harder debugging and data consistency',
    'When you should NOT use microservices',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'br', kind: 'browser', x: 80, y: 220, label: 'Browser', info: 'TaskBoard users.' },
      { id: 'gw', kind: 'gateway', x: 230, y: 220, label: 'Ingress / gateway', sub: 'taskboard.example.com', info: 'One front door. Routes /api/tasks, /api/users… to the right service.' },
      { id: 'tasks', kind: 'pod', x: 420, y: 100, label: 'tasks-service', sub: 'Node.js', info: 'Owns everything about tasks. Its own repo folder, pipeline, image and Helm release.' },
      { id: 'users', kind: 'pod', x: 420, y: 220, label: 'users-service', sub: 'Node.js', info: 'Owns sign-up, log-in and profiles.' },
      { id: 'notify', kind: 'pod', x: 560, y: 340, label: 'notify-service', sub: 'worker', info: 'Sends emails. Busy in the morning, quiet at night.' },
      { id: 'tdb', kind: 'db', x: 620, y: 100, label: 'tasks DB', sub: 'Postgres', info: 'Only tasks-service may read or write this database.' },
      { id: 'udb', kind: 'db', x: 620, y: 220, label: 'users DB', sub: 'Postgres', info: 'Only users-service may read or write this database.' },
      { id: 'mail', kind: 'cloud', x: 720, y: 340, label: 'Email provider', info: 'An outside email service that delivers the messages.' },
    ],
    links: [
      { from: 'br', to: 'gw' },
      { from: 'gw', to: 'tasks' },
      { from: 'gw', to: 'users' },
      { from: 'tasks', to: 'users', label: 'REST' },
      { from: 'tasks', to: 'notify', dashed: true, label: 'events' },
      { from: 'tasks', to: 'tdb' },
      { from: 'users', to: 'udb' },
      { from: 'notify', to: 'mail' },
    ],
  },
  steps: [
    {
      label: 'Pain',
      tag: 'problem',
      title: 'The big app has become too big',
      body:
        'TaskBoard’s monolith now has four teams working in it. They wait for each other to release. A bug in emails breaks log-in. The morning email rush forces you to copy the whole app. The team decides to try another shape: cut the big app into several small apps.',
      analogy: 'The one-kitchen restaurant is jammed. The owner wonders: what if we turned it into a food court, with separate stalls?',
      deeper:
        'Typical triggers for moving to microservices: many teams blocked on one release train, conflicting scaling profiles (bursty email worker vs steady API), weak fault isolation, and parts that want different tech.\n\nThe safe way is the **strangler fig** pattern: route one path at a time (e.g. emails) to a new service, leaving the rest in the monolith until it shrinks away.',
      scene: {
        active: ['gw'],
        hide: ['tasks', 'users', 'notify', 'tdb', 'udb', 'mail'],
        notes: [{ at: 'gw', text: 'one huge app behind here\n4 teams, 1 release', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Split',
      tag: 'concept',
      title: 'Cut it into small services',
      body:
        'Now TaskBoard becomes three small apps called **microservices**. Each one does one job well. **tasks-service** handles tasks. **users-service** handles accounts. **notify-service** sends emails. A front door, the **gateway**, sends each request to the right service. To users, it still looks like one TaskBoard.',
      analogy: 'It’s like a food court. The pizza stall, the drinks stall and the dessert stall each do one thing, but you walk in through one entrance.',
      deeper:
        'Each service is a separate deployable: its own folder (`/services/tasks`), `Dockerfile`, image (`tasks-service:3f2a1c9`), pipeline and Helm release, running as its own Kubernetes Deployment and Service.\n\nThe Ingress (or an API gateway) routes by path: `/api/tasks → tasks-service`, `/api/users → users-service`. Services are split by **business capability**, not by technical layer.',
      callout: { kind: 'key', text: 'Split by job (tasks, users, emails), not by layer (frontend, backend, database).' },
      scene: {
        active: ['tasks', 'users', 'notify'],
        hide: ['tdb', 'udb', 'mail'],
        hot: ['gw-tasks', 'gw-users'],
        packets: [
          { path: ['br', 'gw', 'tasks'], label: '/api/tasks', tone: 'req' },
          { path: ['br', 'gw', 'users'], label: '/api/users', tone: 'req', delay: 0.8 },
        ],
      },
    },
    {
      label: 'Own DB',
      tag: 'concept',
      title: 'Each service keeps its own data',
      body:
        'Here is a strict rule. Each service has its **own database**, and no other service may touch it. If tasks-service needs a user’s name, it must **ask** users-service. It can’t peek into the users database. This keeps every service free to change its own tables without breaking anyone.',
      analogy: 'Each food stall has its own fridge. The pizza cook can’t open the dessert fridge. They have to ask the dessert stall nicely.',
      deeper:
        '**Database per service**: tasks-service owns the tasks DB; users-service owns the users DB (separate databases on Flexible Server, or separate servers). Other services go through the owner’s API or events, never direct SQL.\n\nThis is what makes services independently deployable: a schema migration in users DB can’t break tasks-service. The price: no cross-service joins or ACID transactions.',
      callout: { kind: 'key', text: 'A shared database secretly glues services back together. Each service owns its own data.' },
      scene: {
        active: ['tdb', 'udb'],
        hot: ['tasks-tdb', 'users-udb', 'tasks-users'],
        hide: ['mail'],
        packets: [
          { path: ['tasks', 'tdb'], label: 'tasks', tone: 'data' },
          { path: ['tasks', 'users'], label: 'GET /users/42', tone: 'req', delay: 1.2 },
          { path: ['users', 'udb'], label: 'users', tone: 'data', delay: 2.3 },
        ],
      },
    },
    {
      label: 'Deploy alone',
      tag: 'technique',
      title: 'Ship one service without the others',
      body:
        'Now the tasks team can release a new feature, like due dates, on a Tuesday afternoon. Only tasks-service is rebuilt and redeployed. Users and notify keep running untouched. Each service has its own **pipeline** (its own robot assembly line). Small releases happen many times a day, with less risk.',
      analogy: 'The pizza stall can change its menu today without the drinks stall even noticing.',
      deeper:
        'Path filters keep pipelines independent:\n\n`on: push: paths: ["services/tasks/**"]`\n\nThen `helm upgrade --install tasks-service ./helm/tasks-service --set image.tag=8c41d2e`. A bad release rolls back only that service.\n\nThe catch: APIs between services must stay **backward compatible** (add fields, don’t rename), or use versioned endpoints like `/v2/users`.',
      scene: {
        active: ['tasks'],
        dim: ['users', 'notify', 'udb'],
        hide: ['mail'],
        notes: [
          { at: 'tasks', text: 'v2.1.0 deployed 🚀', tone: 'ok', pos: 'top' },
          { at: 'users', text: 'v1.7.3 untouched', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Scale alone',
      tag: 'technique',
      title: 'Grow only the busy part',
      body:
        'At 8 a.m. thousands of reminder emails go out. Now you can add copies of **just** notify-service. Tasks and users stay small. You only pay for what is busy. And if notify-service crashes, people can still log in and add tasks. The emails simply wait a little.',
      analogy: 'When the dessert stall has a long queue, you add two more dessert cooks. You don’t open a whole new food court.',
      deeper:
        'Each Deployment gets its own HPA and resources: notify-service might scale 1–20 pods on queue length (with KEDA reading the Service Bus queue), while users-service stays at 2–4 pods on CPU.\n\nFailure isolation: a crash-looping notify pod doesn’t restart tasks pods. Combine with async events so the producer doesn’t even notice the consumer is down.',
      scene: {
        active: ['notify', 'mail'],
        hot: ['notify-mail', 'tasks-notify'],
        packets: [
          { path: ['tasks', 'notify', 'mail'], label: 'email', tone: 'data' },
          { path: ['tasks', 'notify', 'mail'], label: 'email', tone: 'data', delay: 0.5 },
          { path: ['tasks', 'notify', 'mail'], label: 'email', tone: 'data', delay: 1 },
        ],
        notes: [{ at: 'notify', text: '×8 copies', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Teams',
      tag: 'concept',
      title: 'One team owns each service',
      body:
        'Each service belongs to one small **team**. That team writes it, tests it, ships it, and gets woken up if it breaks. They know it deeply and decide things quickly. Teams agree on how their services talk, then work without waiting for each other.',
      analogy: 'Each stall has its own owner. They decide their recipes and opening hours, and they clean up their own mess.',
      deeper:
        '“You build it, you run it.” Ownership is recorded in `CODEOWNERS` (`/services/tasks/ @taskboard/tasks-team`) and in the service catalogue (e.g. Backstage).\n\n**Conway’s law**: systems mirror the communication structure of the organisation. Teams often design service boundaries deliberately to match team boundaries (the “inverse Conway manoeuvre”). A rough guide: a service should be small enough for one team of 5–9 to own.',
      scene: {
        zones: [
          { label: 'Tasks team', x: 360, y: 50, w: 320, h: 100, tone: 'ok' },
          { label: 'Users team', x: 360, y: 170, w: 320, h: 100, tone: 'ctrl' },
          { label: 'Notify team', x: 500, y: 290, w: 280, h: 100, tone: 'data' },
        ],
        active: ['tasks', 'users', 'notify'],
      },
    },
    {
      label: 'Network',
      tag: 'tradeoff',
      title: 'The price: calls now go over the network',
      body:
        'In the monolith, features called each other instantly. Now they send messages over the **network**, and networks are slow and sometimes fail. If users-service is down, tasks-service can’t show who owns a task. Every call needs a plan for “what if no answer comes?” More services also mean more pipelines and more things to watch.',
      analogy: 'In one kitchen you shout to the next cook. In a food court you must walk across the hall, and sometimes the other stall is closed.',
      deeper:
        'The **fallacies of distributed computing**: the network is not reliable, latency is not zero, bandwidth is not infinite. Each call adds ~1–5 ms in-cluster and a new failure mode.\n\nYou now need timeouts, retries, circuit breakers, service discovery, mTLS between services, and per-service dashboards. Operational cost grows with the number of services: N pipelines, N Helm charts, N alert sets.',
      callout: { kind: 'warn', text: 'A function call can’t get lost. A network call can. Microservices trade code tangles for network problems.' },
      scene: {
        active: ['tasks', 'users'],
        hot: ['tasks-users'],
        packets: [{ path: ['tasks', 'users'], label: 'GET /users/42', tone: 'req', lost: true }],
        notes: [{ at: 'tasks', text: 'waiting… timeout?', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Debug + data',
      tag: 'tradeoff',
      title: 'The price: harder debugging and data that can disagree',
      body:
        'One click may now touch three services. When something goes wrong, the clues are spread across three sets of logs. You need special tools to follow a request. Data gets tricky too. If tasks-service saves a task but notify-service misses the event, the two disagree for a while. Keeping them in step takes careful work.',
      analogy: 'When a meal order goes wrong in a food court, you must ask three stalls what happened, and each kept its own notes.',
      deeper:
        '**Distributed tracing** (OpenTelemetry → Application Insights) adds a trace ID (W3C `traceparent` header) to every hop so you can see one request across services.\n\nWithout cross-service transactions you get **eventual consistency**. Patterns: the **outbox** (write the event in the same DB transaction, publish it later) and **sagas** (a sequence of local transactions with compensating actions on failure). Design consumers to be idempotent.',
      scene: {
        active: ['tasks', 'notify', 'users'],
        hot: ['gw-tasks', 'tasks-users', 'tasks-notify'],
        packets: [
          { path: ['br', 'gw', 'tasks', 'users'], label: 'trace 7f3a', tone: 'ctrl' },
          { path: ['tasks', 'notify'], label: 'trace 7f3a', tone: 'ctrl', delay: 3.3, lost: true },
        ],
        notes: [{ at: 'notify', text: 'missed event?\ndata disagrees', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'When not',
      tag: 'tradeoff',
      title: 'When NOT to use microservices',
      body:
        'Microservices are not a prize. Skip them if your team is small, your app is new, or you don’t yet know where the clean cuts are. A wrong split is worse than no split. Each piece also needs good automation and monitoring first. Many teams start with a tidy monolith and split only the parts that truly need it.',
      analogy: 'Don’t build a food court for a café with five customers a day. Grow the café first, then add stalls when the queue really demands it.',
      deeper:
        'Avoid microservices when: one team of fewer than ~10 developers; unclear domain boundaries; no mature CI/CD, monitoring and on-call; or tight transactional requirements across the data.\n\nThe worst outcome is a **distributed monolith**: services that must be deployed together, share a database or call each other synchronously in long chains. You pay all the costs and get none of the benefits.',
      scene: {
        active: ['gw'],
        dim: ['tasks', 'users', 'notify', 'tdb', 'udb', 'mail'],
        notes: [{ at: 'gw', text: 'small team? new app?\nstart with a monolith', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Microservices** split TaskBoard into small apps: tasks, users and notify.\n- Each one deploys, scales and fails on its own.\n- Each owns its **own database** and belongs to one **team**.\n- The price: network calls, harder debugging and data that may briefly disagree.\n- Small team or new app? Start with a monolith.',
      deeper:
        '- Split by business capability; database per service; backward-compatible APIs.\n- Independent pipelines, images, Helm releases and HPAs.\n- Needs: timeouts/retries, tracing, centralised logs, mature CI/CD.\n- Beware the distributed monolith (services that must ship together); use the strangler fig pattern to migrate one capability at a time.',
      scene: { active: ['br', 'gw', 'tasks', 'users', 'notify', 'tdb', 'udb', 'mail'] },
    },
  ],
  devNotes: [
    'Give every service its own pipeline with path filters, its own image and its own Helm release; a change to one should never force a redeploy of the others.',
    'Never share a database between services; expose data through APIs or events, and keep APIs backward compatible.',
    'Instrument from day one with OpenTelemetry and propagate trace IDs, or debugging across services becomes guesswork.',
    'Migrate with the strangler fig pattern: carve out one capability behind the ingress at a time, with a rollback path.',
  ],
  interview: [
    {
      q: 'What are the key benefits and costs of microservices?',
      a: 'Benefits: independent deployment and scaling, fault isolation, team autonomy and freedom to choose technology per service. Costs: network latency and partial failures, distributed debugging, eventual consistency instead of ACID transactions, and much more operational work (many pipelines, charts, dashboards, alerts). They mainly solve organisational scaling problems, so they pay off for larger teams with mature DevOps.',
    },
    {
      q: 'Why should each microservice own its own database?',
      a: 'A shared database couples services through the schema: one team’s migration can break another, and services can’t deploy independently. With database per service, the owning service exposes data only via its API or events, so it can change its storage freely. The trade-off is no cross-service joins or transactions, handled with API composition, events, sagas and the outbox pattern.',
    },
    {
      q: 'What is a distributed monolith and how do you avoid it?',
      a: 'It is a system split into services that still must be deployed together, share a database or depend on long synchronous call chains. It has the costs of microservices without the benefits. Avoid it by splitting along business boundaries, owning data per service, using async events where possible, versioning APIs, and checking that each service can be released alone.',
    },
    {
      q: 'How do you handle a business action that spans two services, like “complete task and send email”?',
      a: 'Avoid a distributed transaction. tasks-service updates its DB and, in the same local transaction, writes an event to an outbox table; a relay publishes `TaskCompleted` to Service Bus. notify-service consumes it idempotently and sends the email. If a step fails, retries or compensating actions (a saga) restore consistency eventually.',
    },
  ],
  pitfalls: [
    'Splitting too early, before the domain boundaries are understood, and ending up with chatty services that change together.',
    'Long synchronous chains (A → B → C → D): latency adds up and any one failure breaks the request.',
    'Forgetting the operational cost: each new service needs a pipeline, monitoring, alerts, on-call and security patching.',
  ],
};

/* ───────────────────────── Lesson: Service communication ───────────────────────── */
const serviceCommunication: Lesson = {
  id: 'dv-service-communication',
  title: 'How Services Talk to Each Other',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Services talk by asking and waiting (REST, gRPC) or by leaving messages (Azure Service Bus). Learn when to use each, and how to stay safe when calls fail.',
  bigIdea: 'Services talk like people: a phone call when you need an answer now, a letter in a postbox when the answer can wait.',
  learn: [
    'How an API gateway or ingress is the single front door',
    'Sync calls with REST and gRPC, and their trade-offs',
    'How services find each other by DNS name',
    'Async messaging with the Service Bus queue task-events',
    'Timeouts, retries and circuit breakers in simple words',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'br', kind: 'browser', x: 80, y: 220, label: 'Browser', info: 'A TaskBoard user.' },
      { id: 'gw', kind: 'gateway', x: 220, y: 220, label: 'Ingress', sub: 'NGINX · /api/*', info: 'The front door of the cluster. Reads the path and forwards the request.' },
      { id: 'tasks', kind: 'pod', x: 400, y: 120, label: 'tasks-service', sub: ':3000', info: 'Handles /api/tasks. Calls users-service and publishes events.' },
      { id: 'users', kind: 'pod', x: 400, y: 320, label: 'users-service', sub: ':3000', info: 'Handles /api/users. Answers “who is user 42?”' },
      { id: 'q', kind: 'queue', x: 580, y: 120, label: 'task-events', sub: 'Azure Service Bus', info: 'A durable queue. Messages wait safely here until someone reads them.' },
      { id: 'notify', kind: 'pod', x: 720, y: 120, label: 'notify-service', sub: 'worker', info: 'Reads events from the queue and sends emails.' },
      { id: 'dns', kind: 'dns', x: 580, y: 320, label: 'CoreDNS', sub: 'cluster DNS', info: 'The cluster’s phone book: turns a service name into an address.' },
      { id: 'mail', kind: 'cloud', x: 720, y: 320, label: 'Email provider', info: 'Delivers the emails.' },
    ],
    links: [
      { from: 'br', to: 'gw' },
      { from: 'gw', to: 'tasks', label: '/api/tasks' },
      { from: 'gw', to: 'users', label: '/api/users' },
      { from: 'tasks', to: 'users', label: 'REST / gRPC' },
      { from: 'tasks', to: 'q' },
      { from: 'q', to: 'notify' },
      { from: 'tasks', to: 'dns', dashed: true },
      { from: 'notify', to: 'mail' },
    ],
  },
  steps: [
    {
      label: 'Talking',
      tag: 'problem',
      title: 'Small services must talk',
      body:
        'TaskBoard is now three services. When you open your list, tasks-service needs names from users-service. When you finish a task, notify-service must send an email. But they are separate programs, maybe on different computers. How do they find each other? And what happens when one doesn’t answer?',
      analogy: 'Imagine three shops in a market. They need to phone each other or drop off notes. They need each other’s numbers, and a plan for when nobody picks up.',
      deeper:
        'Inter-service communication has three design questions:\n\n- **Entry**: how outside traffic reaches the right service (ingress / API gateway).\n- **Style**: synchronous request/response (REST, gRPC) or asynchronous messaging (queues, topics).\n- **Resilience**: timeouts, retries, circuit breakers, idempotency.\n\nGetting these right decides whether one slow service becomes a full outage.',
      scene: {
        active: ['tasks', 'users', 'notify'],
        hide: ['q', 'dns', 'mail'],
        dim: ['br', 'gw'],
        notes: [{ at: 'tasks', text: 'who is user 42?\nwho sends email?', pos: 'top' }],
      },
    },
    {
      label: 'Front door',
      tag: 'concept',
      title: 'One front door: the gateway',
      body:
        'Users don’t call each service directly. They all knock on one front door, the **ingress** (an **API gateway**). It looks at the address of each request. `/api/tasks` goes to tasks-service. `/api/users` goes to users-service. It also checks the lock, the **TLS** padlock, so only safe, encrypted traffic gets in.',
      analogy: 'It’s like a market’s main gate with a guide. You say what you want, and the guide points you to the right shop.',
      deeper:
        'In AKS, the NGINX ingress controller (or the Azure-native **Application Gateway for Containers**) reads Ingress rules:\n\n`rules: - host: taskboard.example.com  http: paths: - path: /api/tasks  backend: service: name: tasks-service port: number: 80`\n\nIt terminates TLS (cert-manager + Let’s Encrypt). A full API gateway (Azure API Management, Kong) adds auth, rate limits and API keys.',
      callout: { kind: 'tip', text: 'Only the front door faces the Internet. The services behind it stay private inside the cluster.' },
      scene: {
        active: ['gw'],
        hot: ['br-gw', 'gw-tasks', 'gw-users'],
        hide: ['q', 'dns', 'mail'],
        packets: [
          { path: ['br', 'gw', 'tasks'], label: 'GET /api/tasks', tone: 'req' },
          { path: ['br', 'gw', 'users'], label: 'GET /api/users/me', tone: 'req', delay: 1 },
        ],
      },
    },
    {
      label: 'REST',
      tag: 'technique',
      title: 'Sync call: ask and wait (REST)',
      body:
        'To show who owns a task, tasks-service phones users-service and **waits** for the answer. This is a **synchronous** call (you ask, then wait). It uses **REST**: a normal web request like `GET /users/42`, answered with JSON. It is simple and easy to test, but the caller is stuck until the answer comes.',
      analogy: 'It’s like phoning a shop to ask “do you have milk?” You hold the line until they answer.',
      deeper:
        'REST over HTTP/1.1 or HTTP/2 with JSON:\n\n`const res = await fetch("http://users-service/users/42", { signal: AbortSignal.timeout(2000) });`\n\nPros: human-readable, universal tooling, easy caching. Cons: tight **temporal coupling** (both must be up), latency adds up along call chains, and JSON parsing is slower than binary. Use it for queries that need an immediate answer.',
      scene: {
        active: ['tasks', 'users'],
        hot: ['tasks-users'],
        hide: ['q', 'dns', 'mail'],
        packets: [
          { path: ['tasks', 'users'], label: 'GET /users/42', tone: 'req' },
          { path: ['users', 'tasks'], label: '{"name":"Asha"}', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'gRPC',
      tag: 'technique',
      title: 'A faster phone line: gRPC',
      body:
        '**gRPC** is another way to ask and wait. Instead of text, it sends small, packed messages, so it is faster. Both sides share a strict list of what they can ask, like a printed form. Mistakes are caught early. It is great between services, but browsers can’t easily use it.',
      analogy: 'Think of it like a walkie-talkie with a fixed set of codes. It’s quicker than a long phone chat, but both sides need the same codebook.',
      deeper:
        'gRPC uses HTTP/2 and Protocol Buffers. The contract lives in a `.proto` file:\n\n`service Users { rpc GetUser (GetUserRequest) returns (User); }`\n\nCode is generated for each language, giving type safety and smaller payloads. It supports streaming and deadlines. Downsides: not human-readable, needs gRPC-Web or a gateway for browsers, and HTTP/2 connections need L7 load balancing to spread load evenly.',
      scene: {
        active: ['tasks', 'users'],
        hot: ['tasks-users'],
        hide: ['q', 'dns', 'mail'],
        packets: [
          { path: ['tasks', 'users'], label: 'GetUser(42)', tone: 'ctrl' },
          { path: ['users', 'tasks'], label: 'User{…}', tone: 'res', delay: 1.1 },
        ],
      },
    },
    {
      label: 'Find',
      tag: 'concept',
      title: 'Finding each other by name',
      body:
        'Services move around. Copies start and stop, and their addresses change all the time. So tasks-service never uses an address number. It just calls the name `users-service`. The cluster’s phone book, **DNS** (a system that turns names into addresses), finds where users-service is right now. This is **service discovery**.',
      analogy: 'It’s like calling a shop by its name from a phone book instead of remembering the number. If the shop moves, the phone book is updated for you.',
      deeper:
        'A Kubernetes **Service** gives a stable virtual IP and DNS name for a changing set of pods. CoreDNS resolves:\n\n`users-service.taskboard.svc.cluster.local → 10.0.142.17` (the ClusterIP)\n\nkube-proxy (or Cilium) then forwards to a healthy pod’s IP. From the same namespace, just `http://users-service` works. Only ready pods (passing readiness probes) receive traffic.',
      scene: {
        active: ['dns'],
        hot: ['tasks-dns'],
        hide: ['q', 'mail'],
        packets: [
          { path: ['tasks', 'dns'], label: 'users-service?', tone: 'ctrl' },
          { path: ['dns', 'tasks'], label: '10.0.142.17', tone: 'res', delay: 1.2 },
          { path: ['tasks', 'users'], label: 'GET /users/42', tone: 'req', delay: 2.5 },
        ],
      },
    },
    {
      label: 'Async',
      tag: 'technique',
      title: 'Async: leave a message in a queue',
      body:
        'When you finish a task, tasks-service doesn’t wait for the email to be sent. It drops a note, “task 3 done”, into a **queue** called `task-events`. A queue is a waiting line for messages. notify-service picks notes up when it is ready. This is **asynchronous** (send now, handle later). Nobody waits.',
      analogy: 'It’s like dropping a letter in a postbox. You walk away at once, and the postman delivers it later.',
      deeper:
        'tasks-service publishes to the **Azure Service Bus** queue `task-events`:\n\n`await sender.sendMessages({ body: { type: "TaskCompleted", taskId: 3, userId: 42 } });`\n\nnotify-service uses a receiver in peek-lock mode: it completes the message only after the email is sent, so a crash means redelivery. Use a **topic + subscriptions** if several services need the same event.',
      callout: { kind: 'tip', text: 'Ask and wait when you need the answer now. Leave a message when the work can happen a little later.' },
      scene: {
        active: ['q'],
        hot: ['tasks-q', 'q-notify', 'notify-mail'],
        packets: [
          { path: ['tasks', 'q'], label: 'TaskCompleted', tone: 'data' },
          { path: ['q', 'notify', 'mail'], label: 'send email', tone: 'data', delay: 1.6 },
        ],
      },
    },
    {
      label: 'Why queues',
      tag: 'tradeoff',
      title: 'Queues keep going when someone is down',
      body:
        'Now imagine notify-service crashes for ten minutes. With a phone call, every “task done” would fail. With a queue, the notes simply wait safely. When notify-service comes back, it reads them all and sends the emails. Queues also smooth out rushes. But you can’t get an answer back right away.',
      analogy: 'If the postman is off sick, letters pile up in the postbox. Nothing is lost. They just arrive a bit late.',
      deeper:
        'Async messaging gives **temporal decoupling** (producer and consumer needn’t be up together) and **load levelling** (the queue absorbs bursts; KEDA can scale consumers on queue depth).\n\nCosts: eventual consistency, harder tracing, duplicates (Service Bus is *at-least-once*, so consumers must be **idempotent**, e.g. dedupe on `messageId`), and poison messages that land in the **dead-letter queue** after max delivery attempts.',
      scene: {
        active: ['q'],
        dim: ['notify', 'mail'],
        packets: [
          { path: ['tasks', 'q'], label: 'event 1', tone: 'data' },
          { path: ['tasks', 'q'], label: 'event 2', tone: 'data', delay: 0.6 },
          { path: ['tasks', 'q'], label: 'event 3', tone: 'data', delay: 1.2 },
        ],
        notes: [
          { at: 'q', text: '3 waiting safely', tone: 'ok', pos: 'bottom' },
          { at: 'notify', text: 'down 🔧', tone: 'bad', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Timeouts',
      tag: 'technique',
      title: 'Don’t wait forever: timeouts and retries',
      body:
        'What if users-service is very slow? tasks-service should not wait forever. It sets a **timeout**: “if no answer in 2 seconds, give up.” Then it can **retry**, which means try again, maybe once or twice, waiting a bit longer each time. But only retry things that are safe to repeat, or you might save a task twice!',
      analogy: 'If nobody answers the phone after a few rings, you hang up. You try again in a minute, not 50 times in a row.',
      deeper:
        'Always set a timeout on outbound calls (`AbortSignal.timeout(2000)`); defaults can be minutes. Retry only transient errors (timeouts, 503) and only **idempotent** operations (GET, PUT, or POST with an idempotency key).\n\nUse **exponential backoff with jitter** (200 ms, 400 ms, 800 ms ± random) and cap attempts. Unbounded retries cause **retry storms** that turn a slowdown into an outage.',
      scene: {
        active: ['tasks', 'users'],
        hot: ['tasks-users'],
        packets: [
          { path: ['tasks', 'users'], label: 'try 1', tone: 'req', lost: true },
          { path: ['tasks', 'users'], label: 'try 2 (+400 ms)', tone: 'req', delay: 1.6 },
          { path: ['users', 'tasks'], label: '200 OK', tone: 'res', delay: 2.8 },
        ],
        notes: [{ at: 'tasks', text: 'timeout 2 s', tone: 'ctrl', pos: 'left' }],
      },
    },
    {
      label: 'Breaker',
      tag: 'technique',
      title: 'Circuit breaker: stop calling a broken friend',
      body:
        'If users-service keeps failing, calling it again and again just makes things worse. A **circuit breaker** notices many failures and stops calling for a while. tasks-service shows tasks without the owner’s name instead. After a short rest, it tries one call. If that works, everything goes back to normal.',
      analogy: 'It’s like the fuse box in your house. When something shorts out, the fuse trips so the whole house doesn’t burn. Later you flip it back on.',
      deeper:
        'States: **closed** (calls flow), **open** (fail fast for, say, 30 s after a 50% error rate), **half-open** (let a trial call through). In Node use a library like `opossum`; a service mesh (Istio, Linkerd) can do it without code changes.\n\nPair it with a **fallback** (cached names, or show “unknown”) and **bulkheads** (limit concurrent calls) so one bad dependency can’t exhaust all threads or sockets.',
      callout: { kind: 'key', text: 'Timeouts stop waiting. Retries try again. Circuit breakers stop trying for a while. Together they stop one broken service breaking all of TaskBoard.' },
      scene: {
        active: ['tasks'],
        dim: ['users'],
        packets: [{ path: ['br', 'gw', 'tasks'], label: 'GET /api/tasks', tone: 'req' }],
        notes: [
          { at: 'tasks', text: 'breaker OPEN\nshow names later', tone: 'bad', pos: 'top' },
          { at: 'users', text: 'failing ✕', tone: 'bad', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- The **ingress** is the one front door that sends requests to the right service.\n- **Sync** (REST, gRPC): ask and wait. Good when you need an answer now.\n- **Async** (Service Bus queue `task-events`): leave a message. Good when work can wait.\n- Services find each other by **name**, through DNS.\n- **Timeouts**, **retries** and **circuit breakers** keep failures small.',
      deeper:
        '- Ingress/API gateway for north-south traffic; Kubernetes Services + CoreDNS for east-west discovery.\n- REST for public and simple APIs, gRPC for internal high-throughput calls.\n- Service Bus for durable, at-least-once events; idempotent consumers, DLQ monitoring.\n- Resilience: deadlines, backoff with jitter, circuit breakers, bulkheads, fallbacks.',
      scene: { active: ['br', 'gw', 'tasks', 'users', 'q', 'notify', 'dns', 'mail'] },
    },
  ],
  devNotes: [
    'Set explicit timeouts on every outbound HTTP, gRPC and database call; never rely on library defaults.',
    'Make message consumers idempotent and monitor the Service Bus dead-letter queue; at-least-once delivery means duplicates will happen.',
    'Call services by their Kubernetes DNS name (`http://users-service`), never by pod IP.',
    'Prefer events for “something happened” notifications and sync calls only for queries that need an immediate answer; avoid deep sync chains.',
  ],
  interview: [
    {
      q: 'When would you choose synchronous REST/gRPC over asynchronous messaging?',
      a: 'Use sync calls when the caller needs the result immediately to continue, such as fetching a user profile to render a page. Use async messaging when the work can happen later or fan out to several consumers, such as sending emails after `TaskCompleted`. Async adds resilience and load levelling but brings eventual consistency, duplicates and harder tracing.',
    },
    {
      q: 'Explain the circuit breaker pattern.',
      a: 'A circuit breaker wraps calls to a dependency and tracks failures. While closed, calls pass. When failures exceed a threshold, it opens and fails fast without calling, protecting both sides. After a cool-down it goes half-open and allows a trial call; success closes it, failure reopens it. It is used with timeouts, limited retries and a fallback.',
    },
    {
      q: 'How does service discovery work in Kubernetes?',
      a: 'Each Service gets a stable ClusterIP and a DNS record `name.namespace.svc.cluster.local` served by CoreDNS. Clients resolve the name, and kube-proxy (iptables/IPVS) or an eBPF data plane forwards the connection to one of the ready endpoint pods. Endpoints update automatically as pods start, stop or fail readiness probes.',
    },
    {
      q: 'Why can retries make an outage worse, and how do you prevent it?',
      a: 'If every client retries immediately and multiple layers each retry, a struggling service receives a multiplied load (a retry storm) and cannot recover. Prevent it with capped attempts, exponential backoff with jitter, retrying only idempotent operations on transient errors, retry budgets, and circuit breakers that stop calls during sustained failure.',
    },
  ],
  pitfalls: [
    'No timeout on HTTP calls, so one slow dependency ties up every request thread or socket.',
    'Retrying non-idempotent POSTs without an idempotency key, creating duplicate tasks or double emails.',
    'Treating a queue as exactly-once; Service Bus delivers at least once, so consumers must handle duplicates.',
    'Exposing internal services through the ingress when only the gateway-facing ones should be public.',
  ],
};

/* ───────────────────────── Lesson: Twelve-factor ───────────────────────── */
const twelveFactor: Lesson = {
  id: 'dv-twelve-factor',
  title: 'Making TaskBoard Cloud-Ready (12-Factor)',
  minutes: 11,
  level: 'Intermediate',
  summary: 'A few simple habits, from the Twelve-Factor App, make TaskBoard easy to run, copy, move and replace in the cloud.',
  bigIdea: 'A cloud-ready app is like a good hotel guest: arrives with only a suitcase, follows the house rules, says when it’s OK, and checks out tidily.',
  learn: [
    'Why the cloud needs apps that can be moved and replaced',
    'Config in environment variables and backing services as attached resources',
    'Stateless processes and logs written to stdout',
    'Health endpoints that tell Kubernetes the app is OK',
    'Graceful shutdown so no request is dropped',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'code', kind: 'git', x: 160, y: 220, label: 'taskboard repo', sub: 'one codebase', info: 'One codebase, tracked in Git, deployed to many environments.' },
      { id: 'cfg', kind: 'file', x: 290, y: 90, label: 'ConfigMap', sub: 'taskboard-config', info: 'Plain settings like LOG_LEVEL and PORT, given to the pod as environment variables.' },
      { id: 'kv', kind: 'vault', x: 290, y: 360, label: 'Key Vault', sub: 'kv-taskboard', info: 'Holds DB_PASSWORD. Mounted with the Secrets Store CSI driver using Workload Identity.' },
      { id: 'api', kind: 'pod', x: 440, y: 220, label: 'taskboard-api', sub: 'pod 1', info: 'One copy of the API. It can be killed and replaced at any time.' },
      { id: 'api2', kind: 'pod', x: 440, y: 360, label: 'taskboard-api', sub: 'pod 2', info: 'An identical copy. Works because no data lives inside the pod.' },
      { id: 'db', kind: 'db', x: 640, y: 90, label: 'taskboard-pg', sub: 'backing service', info: 'Azure Database for PostgreSQL Flexible Server, reached through DATABASE_URL.' },
      { id: 'mon', kind: 'monitor', x: 700, y: 220, label: 'Azure Monitor', sub: 'logs from stdout', info: 'Container Insights collects everything the app prints to stdout.' },
      { id: 'kubelet', kind: 'k8s', x: 640, y: 360, label: 'kubelet', sub: 'probes /healthz', info: 'The Kubernetes agent on each node. Checks the pod is alive and ready.' },
    ],
    links: [
      { from: 'code', to: 'api', dashed: true, label: 'image' },
      { from: 'cfg', to: 'api', label: 'env' },
      { from: 'kv', to: 'api', label: 'secret' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'mon', label: 'stdout' },
      { from: 'kubelet', to: 'api' },
      { from: 'api2', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Moving',
      tag: 'problem',
      title: 'In the cloud, your app gets moved around',
      body:
        'On AKS, TaskBoard doesn’t live on one fixed computer. Kubernetes may stop it, move it to another machine, or run five copies. If the app keeps files on its own disk, or has its password typed into the code, it breaks when it moves. It must be ready to be stopped and started anywhere, at any time.',
      analogy: 'Imagine a hotel guest who might be moved to another room at any moment. If they glued their stuff to the walls, moving would be a disaster.',
      deeper:
        'Pods are ephemeral: node upgrades, scale-in, evictions and rolling deploys all kill pods. Pets (hand-tended servers) vs **cattle** (identical, replaceable instances).\n\nThe **Twelve-Factor App** (12factor.net) lists practices for cattle-style services: codebase, dependencies, config, backing services, build/release/run, processes, port binding, concurrency, disposability, dev/prod parity, logs and admin processes. This lesson covers the ones that matter most on AKS.',
      scene: {
        active: ['api'],
        hide: ['cfg', 'kv', 'db', 'mon', 'kubelet', 'api2'],
        notes: [{ at: 'api', text: 'moved to node 3\nat 02:14', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Codebase',
      tag: 'concept',
      title: 'One codebase, built once, run anywhere',
      body:
        'First habit: one **codebase** in Git. It is built once into one **image**, with every library it needs packed inside. Nothing is installed by hand on the server. Then the same image runs in test, staging and production. Only the settings around it change.',
      analogy: 'It’s like a guest who packs everything they need in one suitcase. Any hotel room works, because they never rely on what’s in the wardrobe.',
      deeper:
        'Factors I–II and V: one repo per app, dependencies declared and isolated (`package.json` + `package-lock.json`, installed with `npm ci` inside the Dockerfile), and strict **build → release → run** separation:\n\n- build: `docker build -t taskboard-api:3f2a1c9`\n- release: image + environment config (Helm values)\n- run: pods started by Kubernetes\n\nNever `kubectl exec` in to patch code.',
      scene: {
        active: ['code', 'api'],
        hot: ['code-api'],
        hide: ['cfg', 'kv', 'db', 'mon', 'kubelet', 'api2'],
        packets: [{ path: ['code', 'api'], label: 'taskboard-api:3f2a1c9', tone: 'data' }],
      },
    },
    {
      label: 'Config',
      tag: 'technique',
      title: 'Settings come from outside',
      body:
        'TaskBoard reads its settings from **environment variables** (labelled values handed to a program when it starts), like `LOG_LEVEL=info`. In AKS, a **ConfigMap** holds normal settings. **Key Vault** keeps secrets, like the database password, locked away. The code never contains a password, so you can safely share it.',
      analogy: 'It’s like the hotel handing you a key card and a Wi-Fi code at check-in. They aren’t printed on your suitcase.',
      deeper:
        'Factor III. The Deployment pulls env vars from the ConfigMap:\n\n`envFrom: - configMapRef: { name: taskboard-config }`\n\n`DB_PASSWORD` comes from Key Vault `kv-taskboard` via the Secrets Store CSI driver (a `SecretProviderClass`) with **Workload Identity**, so no credentials live in YAML or Git. The app reads `process.env.DATABASE_URL` and fails fast at startup if it is missing.',
      callout: { kind: 'warn', text: 'Never put passwords in code or in Git. Once pushed, assume a secret is leaked and change it.' },
      scene: {
        active: ['cfg', 'kv'],
        hot: ['cfg-api', 'kv-api'],
        hide: ['db', 'mon', 'kubelet', 'api2'],
        packets: [
          { path: ['cfg', 'api'], label: 'LOG_LEVEL=info', tone: 'ctrl' },
          { path: ['kv', 'api'], label: 'DB_PASSWORD=****', tone: 'ctrl', delay: 1 },
        ],
      },
    },
    {
      label: 'Backing',
      tag: 'concept',
      title: 'The database is a plug-in part',
      body:
        'TaskBoard uses outside helpers like the database or a queue. These are called **backing services**. The app treats them like plug-in parts. It only knows an address, given in a setting called `DATABASE_URL`. Swap the address, and TaskBoard uses a different database. No code change needed.',
      analogy: 'It’s like plugging a lamp into a wall socket. The lamp doesn’t care which power station is behind the socket.',
      deeper:
        'Factor IV: Postgres, Service Bus, Redis and SMTP are **attached resources** located by URL or connection string. Locally `DATABASE_URL=postgres://taskboard:****@db:5432/taskboard` points at the compose container; in prod it points at Flexible Server `taskboard-pg.postgres.database.azure.com` over private access.\n\nSwapping a failed database for a restored one is a config change plus a rolling restart.',
      scene: {
        active: ['db'],
        hot: ['api-db'],
        hide: ['mon', 'kubelet', 'api2'],
        packets: [{ path: ['api', 'db'], label: 'DATABASE_URL', tone: 'req' }],
        notes: [{ at: 'db', text: 'swap me any time', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Stateless',
      tag: 'concept',
      title: 'Keep nothing inside the pod',
      body:
        'Every copy of TaskBoard’s API must be **stateless**: it remembers nothing between requests. Tasks go to the database. Uploaded files go to cloud storage. Log-ins use a token the browser carries. So Kubernetes can start a second copy, or delete the first, and no one loses anything.',
      analogy: 'A good guest leaves nothing behind in the room. If the hotel moves them, there is nothing to pack up or lose.',
      deeper:
        'Factors VI and VIII: processes are stateless and share-nothing; scale by running more processes (`replicas: 3`, HPA 2–10 pods at 70% CPU), not bigger ones.\n\nNo sticky sessions, no in-memory caches that must be correct, no files on the container filesystem (it vanishes with the pod). Use Postgres, Azure Cache for Redis and Blob Storage. Factor VII: the app binds its own port (`PORT=3000`).',
      callout: { kind: 'warn', text: 'Anything written inside a pod disappears when the pod is replaced. Save important things outside it.' },
      scene: {
        active: ['api', 'api2'],
        hot: ['api-db', 'api2-db'],
        hide: ['mon', 'kubelet'],
        packets: [
          { path: ['api', 'db'], label: 'save task', tone: 'data' },
          { path: ['api2', 'db'], label: 'read tasks', tone: 'data', delay: 0.8 },
        ],
      },
    },
    {
      label: 'Logs',
      tag: 'technique',
      title: 'Logs: just print them',
      body:
        'Where should TaskBoard write its notes about what happened, called **logs**? Not into a file inside the pod, because the pod may vanish. It simply **prints** them to the screen, called **stdout** (standard output). Kubernetes collects everything printed, and Azure Monitor stores it where you can search it.',
      analogy: 'It’s like a guest who tells the front desk about any problem, instead of writing it on a note hidden in the room.',
      deeper:
        'Factor XI: treat logs as an event stream. Write one JSON line per event to stdout/stderr:\n\n`{"level":"info","msg":"task created","taskId":3,"traceId":"7f3a…"}`\n\nUse a structured logger (`pino`). The container runtime captures the stream; Container Insights ships it to a Log Analytics workspace, queryable with KQL. `kubectl logs deploy/taskboard-api -n taskboard` shows it live. No log rotation inside the app.',
      scene: {
        active: ['mon'],
        hot: ['api-mon'],
        hide: ['kubelet'],
        packets: [
          { path: ['api', 'mon'], label: 'task created', tone: 'ctrl' },
          { path: ['api', 'mon'], label: 'GET /api/tasks 200', tone: 'ctrl', delay: 1 },
        ],
      },
    },
    {
      label: 'Health',
      tag: 'technique',
      title: 'Saying “I’m OK”: health endpoints',
      body:
        'Kubernetes keeps asking TaskBoard: “Are you alive? Are you ready?” TaskBoard answers at a special address, `GET /healthz`. If the answer is no, Kubernetes stops sending users to that copy. If the copy stays broken, Kubernetes restarts it. Users never notice.',
      analogy: 'Think of the hotel cleaner knocking: “Everything OK in there?” No answer for a while, and they come in to help.',
      deeper:
        'Probes on the Deployment:\n\n`livenessProbe: { httpGet: { path: /healthz, port: 3000 }, periodSeconds: 10 }`\n\n`readinessProbe: { httpGet: { path: /healthz, port: 3000 }, initialDelaySeconds: 5 }`\n\n**Liveness** failing → kubelet restarts the container. **Readiness** failing → the pod is removed from Service endpoints. Keep liveness cheap (no DB call) so a DB blip doesn’t restart every pod; a `startupProbe` protects slow starts.',
      callout: { kind: 'key', text: '“Alive” means don’t restart me. “Ready” means you can send me users. They are two different questions.' },
      scene: {
        active: ['kubelet'],
        hot: ['kubelet-api'],
        packets: [
          { path: ['kubelet', 'api'], label: 'GET /healthz', tone: 'req' },
          { path: ['api', 'kubelet'], label: '200 OK', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Shutdown',
      tag: 'technique',
      title: 'Leaving politely: graceful shutdown',
      body:
        'When Kubernetes wants to stop a copy, it first sends a polite signal: “please finish up.” TaskBoard then stops taking new requests. It finishes the ones already started, closes its database connections and exits. This is a **graceful shutdown**. Nobody’s “Add task” click is lost during an update.',
      analogy: 'It’s like checking out of a hotel: finish your breakfast, pack, return the key, then leave. You don’t jump out of the window.',
      deeper:
        'Factor IX, disposability. On delete, kubelet sends **SIGTERM**, waits `terminationGracePeriodSeconds` (default 30) and then sends SIGKILL.\n\n`process.on("SIGTERM", () => { server.close(async () => { await pool.end(); process.exit(0); }); });`\n\nMark readiness as failing first, and add a short `preStop` sleep so the ingress stops routing before the server closes. Run Node as PID 1 correctly (exec form `CMD ["node","server.js"]`) so signals arrive.',
      scene: {
        active: ['api2'],
        dim: ['api'],
        hot: ['kubelet-api'],
        packets: [
          { path: ['kubelet', 'api'], label: 'SIGTERM', tone: 'ctrl' },
          { path: ['api', 'db'], label: 'finish + close', tone: 'data', delay: 1.3 },
        ],
        notes: [{ at: 'api', text: 'finishing 2 requests…', tone: 'ctrl', pos: 'left' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- One codebase, built once into one image.\n- Settings come from **environment variables**; secrets from **Key Vault**.\n- Databases and queues are **plug-in parts** found by a setting.\n- Keep pods **stateless** and **print** logs to stdout.\n- Answer **health checks** and **shut down gracefully**.',
      deeper:
        '- Codebase, dependencies, build/release/run: one repo, `npm ci` in the image, immutable tags.\n- Config via ConfigMap + Key Vault CSI with Workload Identity.\n- Backing services by URL; stateless, horizontally scaled processes.\n- Logs to stdout → Container Insights; liveness/readiness/startup probes on `/healthz`.\n- Handle SIGTERM, drain connections, keep dev/prod parity.',
      scene: { active: ['code', 'cfg', 'kv', 'api', 'api2', 'db', 'mon', 'kubelet'] },
    },
  ],
  devNotes: [
    'Validate required env vars at startup (e.g. with `zod` or `envalid`) and crash early with a clear message rather than failing on the first request.',
    'Use separate liveness and readiness logic: liveness = the process is not stuck; readiness = it can serve traffic now (DB reachable, warm-up done).',
    'Handle SIGTERM in Node, close the HTTP server and DB pool, and use the exec form of `CMD` so the signal reaches your process.',
    'Log structured JSON to stdout with a trace ID; never write log files inside the container.',
  ],
  interview: [
    {
      q: 'What is the Twelve-Factor App, and which factors matter most for Kubernetes?',
      a: 'It is a methodology for building portable, scalable SaaS services. On Kubernetes the most important are: config in the environment (ConfigMaps, secrets), stateless share-nothing processes (so pods are replaceable and scalable), disposability (fast start, graceful SIGTERM handling), logs as event streams to stdout, backing services as attached resources, and dev/prod parity with build-release-run separation.',
    },
    {
      q: 'What is the difference between liveness and readiness probes?',
      a: 'A liveness probe answers “should this container be restarted?”; failure makes kubelet kill and restart it. A readiness probe answers “should this pod get traffic?”; failure removes it from Service endpoints without restarting. Liveness should be cheap and not depend on external systems, or a database outage will restart every pod and make things worse.',
    },
    {
      q: 'How do you achieve zero-downtime shutdown for a Node.js API in Kubernetes?',
      a: 'On SIGTERM, stop accepting new connections (`server.close`), let in-flight requests finish, close the DB pool, then exit before the grace period ends. Add a short `preStop` sleep so endpoints and ingress stop routing first, keep `terminationGracePeriodSeconds` above your longest request, and run Node with the exec-form `CMD` so signals reach it as PID 1.',
    },
  ],
  pitfalls: [
    'Baking environment-specific config or secrets into the image, forcing rebuilds and leaking credentials.',
    'A liveness probe that queries the database, causing restart loops across all pods during a brief DB outage.',
    'Writing logs to files in the container, which disappear with the pod and can fill the node disk.',
    'Using shell-form `CMD npm start`, so SIGTERM goes to the shell, not Node, and pods are SIGKILLed after 30 s.',
  ],
};

const chapter: Chapter = {
  id: 'dv-arch',
  num: 2,
  title: 'App Architecture: Monolith & Microservices',
  blurb: 'Compare TaskBoard as one big app and as small services, see how services talk, and learn the habits that make an app cloud-ready.',
  lessons: [monolith, microservices, serviceCommunication, twelveFactor],
  quiz: [
    {
      q: 'Which statement best describes a monolith?',
      options: [
        'Many small services, each with its own database',
        'An app that only runs on one laptop',
        'One codebase built and deployed as a single unit, usually with one database',
        'An app with no database at all',
      ],
      answer: 2,
      explain: 'A monolith bundles all features into one deployable unit. That is simple to build and run, and harder to scale part by part as it grows.',
    },
    {
      q: 'tasks-service needs a user’s email. The users table lives in users-service’s database. What is the right approach?',
      options: [
        'Call users-service’s API (or use events it publishes)',
        'Connect directly to the users database with SQL',
        'Copy the users table into the tasks database by hand',
        'Merge both services back into one',
      ],
      answer: 0,
      explain: 'With database per service, only the owner touches its data. Others go through its API or events, so each service can change its own schema safely.',
    },
    {
      q: 'Reminder emails spike every morning. Which architecture lets you scale just the email part?',
      options: [
        'A monolith with more replicas',
        'Microservices, scaling only notify-service',
        'A bigger single VM',
        'Turning off the users feature',
      ],
      answer: 1,
      explain: 'In microservices each service has its own Deployment and HPA, so notify-service can scale out while tasks and users stay small.',
    },
    {
      q: 'When tasks are completed, tasks-service must trigger emails, and notify-service is sometimes down for updates. What fits best?',
      options: [
        'A synchronous REST call with infinite retries',
        'Writing directly to notify-service’s database',
        'Skipping emails when notify-service is down',
        'Publishing a TaskCompleted message to the Service Bus queue `task-events`',
      ],
      answer: 3,
      explain: 'A durable queue decouples the two: messages wait while notify-service is down and are processed when it returns. Consumers must handle duplicates.',
    },
    {
      q: 'users-service is failing badly. What does a circuit breaker in tasks-service do?',
      options: [
        'Restarts users-service automatically',
        'Stops calling users-service for a while and fails fast with a fallback',
        'Sends every request three times',
        'Moves users-service to another node',
      ],
      answer: 1,
      explain: 'After many failures the breaker opens and fails fast, protecting both sides. It later lets a trial call through to check for recovery.',
    },
    {
      q: 'During a brief database outage, every `taskboard-api` pod keeps restarting. What is the most likely cause?',
      options: [
        'The readiness probe path is wrong',
        'The image tag is `latest`',
        'The liveness probe checks the database, so it fails and kubelet restarts the pods',
        'The HPA is set to 70% CPU',
      ],
      answer: 2,
      explain: 'Liveness should only check that the process itself is healthy. Put dependency checks in readiness, which stops traffic without restarting.',
    },
    {
      q: 'Following the Twelve-Factor App, where should TaskBoard’s API write its logs?',
      options: [
        'To stdout, so the platform collects them',
        'To `/var/log/taskboard.log` inside the container',
        'Into the tasks table',
        'Nowhere; logs slow apps down',
      ],
      answer: 0,
      explain: 'Logs are an event stream: print to stdout and let Kubernetes and Container Insights collect, store and search them.',
    },
  ],
  terms: {
    REST: { full: 'Representational State Transfer', desc: 'A style of web API using URLs for resources and HTTP methods like GET, POST and PATCH.' },
    ACID: { full: 'Atomicity, Consistency, Isolation, Durability', desc: 'Guarantees of a database transaction: all-or-nothing, valid, isolated and permanent.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Kubernetes object that adds or removes pods based on metrics such as CPU.' },
    KEDA: { full: 'Kubernetes Event-Driven Autoscaling', desc: 'Scales pods on event sources such as Service Bus queue length; an AKS add-on.' },
    CSI: { full: 'Container Storage Interface', desc: 'Plugin standard; the Secrets Store CSI driver mounts Key Vault secrets into pods.' },
    KQL: { full: 'Kusto Query Language', desc: 'The query language for Azure Monitor Log Analytics.' },
    SIGTERM: { full: 'Signal: terminate', desc: 'The polite “please shut down” signal Kubernetes sends before force-killing a container.' },
    SIGKILL: { full: 'Signal: kill', desc: 'Force-stops a process immediately; it cannot be caught or handled.' },
    PID: { full: 'Process ID', desc: 'The number the OS gives each running process; PID 1 is the first process in a container.' },
    mTLS: { full: 'Mutual TLS', desc: 'TLS where both client and server present certificates, often used between services.' },
    DLQ: { full: 'Dead-Letter Queue', desc: 'Where a message broker parks messages that repeatedly fail processing.' },
    IDE: { full: 'Integrated Development Environment', desc: 'A code editor with tools built in, such as VS Code.' },
    YAML: { full: 'YAML Ain’t Markup Language', desc: 'A human-readable config format used by Kubernetes manifests, Helm values and pipelines.' },
  },
};

export default chapter;
