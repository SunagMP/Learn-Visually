import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: What is deployment? ───────────────────────── */
const whatIsDeployment: Lesson = {
  id: 'dv-what-is-deployment',
  title: 'What Does “Deploying” Mean?',
  minutes: 10,
  level: 'Beginner',
  summary: 'Code on your laptop helps nobody. Deploying is the journey that takes it to a place where real users can reach it.',
  bigIdea: 'Deploying an app is like running a car factory: parts are designed, assembled, tested, packed, shipped to the showroom and then watched on the road.',
  learn: [
    'Why code on a laptop is not yet a real product',
    'The seven stops of the journey: code, build, test, package, ship, run, watch',
    'Meet TaskBoard, the app we follow through the whole course',
    'Where DevOps, CI and CD fit in the picture',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dev', kind: 'laptop', x: 80, y: 100, label: 'Your laptop', sub: 'TaskBoard code', info: 'Where TaskBoard is written: the React frontend in /web and the Express API in /api.' },
      { id: 'git', kind: 'git', x: 220, y: 100, label: 'Code', sub: 'GitHub · taskboard', info: 'The shared home of the code. Every change is a commit with a short SHA like 3f2a1c9.' },
      { id: 'ci', kind: 'pipeline', x: 360, y: 100, label: 'Build', sub: 'ci.yml', info: 'A GitHub Actions workflow that installs packages and compiles the app on a clean machine.' },
      { id: 'test', kind: 'test', x: 500, y: 100, label: 'Test', sub: 'unit + API tests', info: 'Automatic checks. If one fails, the journey stops here.' },
      { id: 'img', kind: 'image', x: 660, y: 100, label: 'Package', sub: 'taskboard-api:3f2a1c9', info: 'A container image: the app plus everything it needs, sealed into one box.' },
      { id: 'acr', kind: 'registry', x: 660, y: 300, label: 'Ship', sub: 'taskboardacr.azurecr.io', info: 'Azure Container Registry: a warehouse that stores TaskBoard’s images.' },
      { id: 'aks', kind: 'k8s', x: 470, y: 300, label: 'Run', sub: 'aks-taskboard', info: 'Azure Kubernetes Service runs the containers, restarts them when they crash and adds copies when busy.' },
      { id: 'mon', kind: 'monitor', x: 300, y: 220, label: 'Watch', sub: 'Azure Monitor', info: 'Dashboards and alerts that tell the team if TaskBoard is slow or broken.' },
      { id: 'user', kind: 'browser', x: 130, y: 340, label: 'Users', sub: 'taskboard.example.com', info: 'Real people opening TaskBoard in their browser.' },
    ],
    links: [
      { from: 'dev', to: 'git', label: 'push' },
      { from: 'git', to: 'ci' },
      { from: 'ci', to: 'test' },
      { from: 'test', to: 'img' },
      { from: 'img', to: 'acr' },
      { from: 'acr', to: 'aks' },
      { from: 'aks', to: 'mon', dashed: true },
      { from: 'aks', to: 'user' },
    ],
  },
  steps: [
    {
      label: 'Stuck',
      tag: 'problem',
      title: 'It works… but only on your laptop',
      body:
        'You built **TaskBoard**, a small to-do list app. You add tasks and tick them off. It runs on your laptop at `localhost:3000`. But your friends can’t open it. Your laptop sleeps at night. If it breaks, the app is gone. Code that only lives on your laptop is like a toy nobody else can play with.',
      analogy: 'Imagine designing a great car in your garage. Nobody can drive it until it is built properly, tested and delivered to a showroom.',
      deeper:
        '`localhost` resolves to `127.0.0.1`, an address only your own machine can reach. Your laptop has no public IP, no TLS certificate, no backups and no uptime promise.\n\nTo be useful, TaskBoard must run on machines that are always on, reachable at a public name (`taskboard.example.com`), able to survive crashes, and easy to update without downtime. Getting it there, repeatably, is **deployment**.',
      callout: { kind: 'key', text: 'Software is only valuable once users can reach it.' },
      scene: {
        active: ['dev'],
        hide: ['git', 'ci', 'test', 'img', 'acr', 'aks', 'mon'],
        notes: [
          { at: 'dev', text: 'localhost:3000\nonly I can see it', pos: 'bottom' },
          { at: 'user', text: 'Can’t reach it!', tone: 'bad', pos: 'top' },
        ],
      },
    },
    {
      label: 'Journey',
      tag: 'concept',
      title: 'The whole journey in one picture',
      body:
        '**Deploying** means moving your app from your laptop to a place where users can use it. It is a journey with seven stops: write the **code**, **build** it, **test** it, **package** it, **ship** it, **run** it, and **watch** it. Every change to TaskBoard takes this same trip. Watch the little parcel travel!',
      analogy: 'It’s like a car factory assembly line. Design, assemble, inspect, pack, ship to the showroom, hand over the keys, then check how the car drives.',
      deeper:
        'The stages map to real tools:\n\n- **Code**: Git + GitHub (`taskboard` repo)\n- **Build / Test**: GitHub Actions (`ci.yml`) or Azure DevOps (`azure-pipelines.yml`)\n- **Package**: `docker build` makes an image\n- **Ship**: `docker push` to ACR\n- **Run**: Kubernetes on AKS, via Helm\n- **Watch**: Azure Monitor, Prometheus, Grafana\n\nThe rest of this course zooms into each stop.',
      scene: {
        active: ['dev', 'user'],
        hot: ['dev-git', 'git-ci', 'ci-test', 'test-img', 'img-acr', 'acr-aks', 'aks-user'],
        packets: [{ path: ['dev', 'git', 'ci', 'test', 'img', 'acr', 'aks', 'user'], label: 'change', tone: 'data', speed: 0.8 }],
      },
    },
    {
      label: 'Code',
      tag: 'technique',
      title: 'Stop 1: save the code somewhere shared',
      body:
        'First, your code leaves your laptop. You save each change as a **commit** (a snapshot with a note). Then you **push** it to **GitHub**, a website that stores code for a team. Now the code is safe, and everyone can see the latest TaskBoard. Each commit gets a short name, like `3f2a1c9`.',
      analogy: 'Think of it like the car’s blueprints. Instead of keeping them in your drawer, you file them in the factory’s main office, where every engineer can find them.',
      deeper:
        'TaskBoard lives in one GitHub monorepo, `taskboard`, with `/web`, `/api`, `/db/migrations`, `/helm/taskboard` and `/.github/workflows`.\n\n`git checkout -b add-due-dates`\n\n`git commit -am "Add due date field"`\n\n`git push origin add-due-dates`\n\nEvery commit has a SHA; its short form (`3f2a1c9`) will later become the image tag, so you can always trace a running container back to exact code.',
      scene: {
        active: ['dev', 'git'],
        hot: ['dev-git'],
        hide: ['ci', 'test', 'img', 'acr', 'aks', 'mon'],
        packets: [{ path: ['dev', 'git'], label: 'commit 3f2a1c9', tone: 'data' }],
      },
    },
    {
      label: 'Build + test',
      tag: 'technique',
      title: 'Stops 2 and 3: build it and test it',
      body:
        'GitHub now starts a **pipeline** (a list of jobs a robot does in order). It gets a clean computer, installs TaskBoard’s pieces and **builds** the app. Then it runs **tests**: small programs that check your code works. If any test fails, the journey stops right here, before users ever see the bug.',
      analogy: 'It’s like a factory that assembles the car and then sends it to the inspection bay. A car with bad brakes never leaves the building.',
      deeper:
        'A GitHub Actions workflow runs on a fresh **runner** VM:\n\n`on: push` → `actions/checkout@v4` → `npm ci` → `npm run lint` → `npm test`.\n\nBecause every run starts clean, “it works on my machine” bugs show up here. This automatic build-and-test on every push is **CI** (Continuous Integration). A red pipeline blocks the merge.',
      callout: { kind: 'tip', text: 'Tests are cheap to run and expensive to skip. A bug caught here costs minutes. A bug found by users costs much more.' },
      scene: {
        active: ['ci', 'test'],
        hot: ['git-ci', 'ci-test'],
        hide: ['img', 'acr', 'aks', 'mon'],
        packets: [
          { path: ['git', 'ci'], label: 'npm ci + build', tone: 'req' },
          { path: ['ci', 'test'], label: '42 tests ✓', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Package',
      tag: 'concept',
      title: 'Stop 4: pack it into a container image',
      body:
        'Next, TaskBoard is packed into a **container image**. That is a sealed box holding the app and everything it needs: Node.js, libraries and settings. The box runs the same way on any computer. It gets a label with the commit name, like `taskboard-api:3f2a1c9`, so you always know what is inside.',
      analogy: 'Imagine packing the finished car into a standard shipping container. Any ship, train or truck can carry it, and nothing inside gets lost.',
      deeper:
        'A `Dockerfile` describes the image. The pipeline runs:\n\n`docker build -t taskboard-api:3f2a1c9 ./api`\n\nThe image bundles the OS userland, Node 20, `node_modules` and the compiled code. The frontend gets its own image, `taskboard-web`, which is static files served by nginx on port 80. Images are immutable: you never patch one, you build a new tag.',
      scene: {
        active: ['img'],
        hot: ['test-img'],
        hide: ['acr', 'aks', 'mon'],
        packets: [{ path: ['test', 'img'], label: 'docker build', tone: 'data' }],
      },
    },
    {
      label: 'Ship',
      tag: 'concept',
      title: 'Stop 5: ship it to the warehouse',
      body:
        'The image is sent to a **registry**, a warehouse for container images. TaskBoard uses **ACR** (Azure Container Registry). Every version waits there on a shelf. Any server allowed in can pick up the box it needs. Old versions stay too, so you can go back if a new one is bad.',
      analogy: 'It’s like a port warehouse full of shipping containers. Each one has a clear label, and trucks collect exactly the one they were sent for.',
      deeper:
        'The pipeline logs in to Azure with OIDC (no stored password) and pushes:\n\n`az acr login --name taskboardacr`\n\n`docker tag taskboard-api:3f2a1c9 taskboardacr.azurecr.io/taskboard-api:3f2a1c9`\n\n`docker push taskboardacr.azurecr.io/taskboard-api:3f2a1c9`\n\nACR is private. AKS is granted the `AcrPull` role so the cluster can download images without credentials in YAML.',
      scene: {
        active: ['acr'],
        hot: ['img-acr'],
        hide: ['aks', 'mon'],
        packets: [{ path: ['img', 'acr'], label: 'push :3f2a1c9', tone: 'data' }],
      },
    },
    {
      label: 'Run',
      tag: 'concept',
      title: 'Stop 6: run it where users can reach it',
      body:
        'Now the app must actually run. **AKS** (Azure Kubernetes Service) is a team of always-on computers in the cloud. **Kubernetes** is the boss that runs the containers. It starts three copies of TaskBoard’s API, restarts any copy that crashes, and swaps in new versions without stopping the app. Users open `taskboard.example.com` and it works!',
      analogy: 'Think of a showroom with a smart manager. Cars are always on display, a broken one is swapped at once, and new models replace old ones without closing the doors.',
      deeper:
        'The CD pipeline (`cd.yml`) runs:\n\n`helm upgrade --install taskboard ./helm/taskboard -n taskboard --set image.tag=3f2a1c9`\n\nKubernetes creates a Deployment with 3 replicas of `taskboard-api`, pulls the image from ACR and does a rolling update. An Ingress at `taskboard.example.com` with TLS routes traffic in. Check it with `kubectl get pods -n taskboard`.',
      callout: { kind: 'key', text: 'Building a new version and releasing it to users are two different steps. You can build often and release when you’re ready.' },
      scene: {
        active: ['aks', 'user'],
        hot: ['acr-aks', 'aks-user'],
        hide: ['mon'],
        packets: [
          { path: ['acr', 'aks'], label: 'pull image', tone: 'data' },
          { path: ['user', 'aks'], label: 'GET /api/tasks', tone: 'req', delay: 1.4 },
          { path: ['aks', 'user'], label: '200 OK', tone: 'res', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Watch',
      tag: 'concept',
      title: 'Stop 7: keep watching it',
      body:
        'The job isn’t done when the app is live. You must **watch** it. **Monitoring** tools collect numbers, like how fast pages load and how many errors happen. If something goes wrong at 3 a.m., an **alert** wakes someone up. What you learn feeds the next change, and the loop starts again.',
      analogy: 'It’s like a car maker that keeps checking how its cars drive on real roads. If many owners report a rattle, the next model fixes it.',
      deeper:
        'TaskBoard uses Azure Monitor **Container Insights** (pod CPU, memory, restarts), **Managed Prometheus + Grafana** (metrics dashboards) and **Application Insights** (request traces and exceptions).\n\nAn alert rule might be: “5xx rate > 2% for 5 minutes”. Signals to watch: latency, traffic, errors and saturation (the four golden signals). Watching closes the loop back to code.',
      scene: {
        active: ['mon'],
        hot: ['aks-mon'],
        packets: [
          { path: ['aks', 'mon'], label: 'metrics + logs', tone: 'ctrl' },
          { path: ['aks', 'mon'], label: 'errors 0.1%', tone: 'ok', delay: 1.4 },
        ],
        notes: [{ at: 'mon', text: 'p95 latency 120 ms\nall healthy', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'DevOps',
      tag: 'concept',
      title: 'Where DevOps, CI and CD fit',
      body:
        '**DevOps** is a way of working where the people who build the app also help ship and run it. Robots do the boring parts. **CI** (Continuous Integration) is the first half: build and test every change. **CD** (Continuous Delivery or Deployment) is the second half: ship and run it safely. Together they make the journey fast and repeatable.',
      analogy: 'Imagine the designers, builders and delivery drivers working as one team on one assembly line, instead of throwing work over a wall to each other.',
      deeper:
        '- **CI**: on every push, build, lint, test and produce a versioned artifact (image) in ACR.\n- **Continuous Delivery**: every good build *can* go to production with one click or approval.\n- **Continuous Deployment**: every good build *does* go out automatically.\n\nDevOps adds culture and measurement: small batches, shared ownership, and DORA metrics such as deployment frequency, lead time, change failure rate and MTTR.',
      scene: {
        active: ['git', 'ci', 'test', 'img', 'acr', 'aks'],
        zones: [
          { label: 'CI · build + test every change', x: 160, y: 40, w: 580, h: 120, tone: 'req' },
          { label: 'CD · ship + run safely', x: 410, y: 240, w: 320, h: 140, tone: 'ok' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Code on your laptop helps nobody until users can reach it.\n- **Deploying** is the trip: code → build → test → package → ship → run → watch.\n- **CI** builds and tests every change. **CD** ships and runs it.\n- **DevOps** means one team owns the whole trip, with robots doing the repeats.\n- We follow **TaskBoard** on this trip all course long.',
      deeper:
        '- Git/GitHub → GitHub Actions (or Azure DevOps) → Docker image → ACR → AKS via Helm → Azure Monitor.\n- Every artifact is traceable to a commit SHA.\n- CI produces artifacts; CD promotes them through environments.\n- Measure the loop with DORA metrics and shorten it.',
      scene: { active: ['dev', 'git', 'ci', 'test', 'img', 'acr', 'aks', 'mon', 'user'] },
    },
  ],
  devNotes: [
    'Treat the pipeline as the only way to production: if a human runs `kubectl apply` by hand, the next pipeline run may silently overwrite it.',
    'Tag images with the git short SHA (and a semver like `v1.4.0` for releases) so `kubectl describe pod` tells you exactly which commit is live.',
    'Automate the boring, error-prone steps first: build, test, push, deploy. Then add gates (approvals, scans) where risk is high.',
    'Track DORA metrics (deployment frequency, lead time for changes, change failure rate, MTTR) to see if your delivery is improving.',
  ],
  interview: [
    {
      q: 'Explain the difference between Continuous Integration, Continuous Delivery and Continuous Deployment.',
      a: '**CI** merges changes often and automatically builds and tests each one, producing a versioned artifact. **Continuous Delivery** keeps every passing artifact releasable, with production deploys triggered by a person or approval. **Continuous Deployment** removes that manual gate: every change that passes all checks goes to production automatically. Delivery suits regulated teams; Deployment needs strong tests and fast rollback.',
    },
    {
      q: 'What is DevOps, in one minute?',
      a: 'DevOps is a culture and set of practices that joins development and operations so one team owns code from commit to production. It relies on automation (CI/CD, IaC), small frequent changes, shared monitoring and blameless learning from incidents. Success is measured with DORA metrics rather than by a job title or a tool.',
    },
    {
      q: 'Walk me through how a code change reaches production in a typical AKS setup.',
      a: 'A developer opens a PR; CI (GitHub Actions) runs lint and tests. On merge, CI builds a Docker image tagged with the commit SHA, scans it and pushes it to ACR using OIDC auth. CD deploys it with `helm upgrade` or Argo CD to staging, runs smoke tests, then promotes to production with a rolling update. Monitoring and alerts confirm health; rollback is redeploying the previous tag.',
    },
  ],
  pitfalls: [
    'Thinking DevOps is a tool or a job title. Buying Jenkins does not make a team DevOps; shared ownership and automation do.',
    'Using the mutable `latest` tag in production, so nobody knows which code is actually running.',
    'Stopping at “deployed”. Without monitoring and alerts you find out about outages from angry users.',
  ],
};

/* ───────────────────────── Lesson: Meet TaskBoard ───────────────────────── */
const meetTaskboard: Lesson = {
  id: 'dv-meet-taskboard',
  title: 'Meet TaskBoard: How a Web App Works',
  minutes: 11,
  level: 'Beginner',
  summary: 'Follow one click through TaskBoard: from the browser to the frontend, to the API, to the database, and back again.',
  bigIdea: 'A web app is like a restaurant: the dining room (frontend) shows the menu, the waiter (API) takes your order, and the pantry (database) keeps the food.',
  learn: [
    'The four pieces of TaskBoard: browser, frontend, API and database',
    'What each piece does, and which port it listens on',
    'How a request and a response travel, carrying JSON',
    'What “stateless” means and why it matters',
    'Where the data really lives',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'br', kind: 'browser', x: 100, y: 250, label: 'Browser', sub: 'React app runs here', info: 'Chrome, Edge or Safari on the user’s device. After the first load, the TaskBoard React code runs here.' },
      { id: 'web', kind: 'container', x: 300, y: 250, label: 'taskboard-web', sub: 'nginx :80', info: 'An nginx container that serves the built React files and passes /api calls on to the API.' },
      { id: 'api', kind: 'app', x: 500, y: 250, label: 'taskboard-api', sub: 'Express :3000', info: 'Node.js + Express. Holds the rules: who can do what, and how tasks are saved.' },
      { id: 'api2', kind: 'app', x: 500, y: 370, label: 'taskboard-api', sub: 'copy 2 · :3000', info: 'A second, identical copy of the API. It works because the API keeps no data in its own memory.' },
      { id: 'db', kind: 'db', x: 700, y: 250, label: 'PostgreSQL 16', sub: 'db: taskboard', info: 'The only place where tasks are stored for good. Table: tasks(id, title, done, created_at).' },
    ],
    links: [
      { from: 'br', to: 'web', label: 'HTTPS' },
      { from: 'web', to: 'api', label: '/api' },
      { from: 'api', to: 'db', label: 'SQL' },
      { from: 'web', to: 'api2', dashed: true },
      { from: 'api2', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'One click',
      tag: 'problem',
      title: 'What happens when you click “Add task”?',
      body:
        'You type “Buy milk” into TaskBoard and click **Add**. A second later it shows up in your list. It feels like magic, but four pieces worked together to make it happen. Before we can deploy TaskBoard, we need to know what those pieces are and how they talk.',
      analogy: 'It’s like ordering in a restaurant. You only see your plate arrive, but a host, a waiter, a kitchen and a pantry all helped.',
      deeper:
        'TaskBoard is a classic three-tier web app:\n\n- **Presentation**: a React SPA (`/web`)\n- **Application**: a REST API in Node.js + Express (`/api`)\n- **Data**: PostgreSQL 16 (`taskboard` database)\n\nEach tier is deployed, scaled and secured differently, which is why DevOps engineers need a clear mental model of the request path.',
      scene: {
        active: ['br'],
        hide: ['api2'],
        dim: ['web', 'api', 'db'],
        notes: [{ at: 'br', text: '“Buy milk” → Add', pos: 'top' }],
      },
    },
    {
      label: 'Frontend',
      tag: 'concept',
      title: 'The frontend: the part you see',
      body:
        'First, your browser asks for the TaskBoard page. A program called **nginx** (a fast file server) sends back the **frontend**: the buttons, colours and lists you see. It is written in **React**. These files never change while the app runs, so they are called **static files**.',
      analogy: 'Think of the restaurant’s dining room and printed menus. They look nice and are the same for every guest. They don’t cook anything.',
      deeper:
        '`npm run build` in `/web` turns React code into static `index.html`, `.js` and `.css` files. The `taskboard-web` image copies them into nginx, which listens on **port 80**.\n\nBecause TaskBoard is a SPA, nginx returns `index.html` for unknown paths (`try_files $uri /index.html;`) and React handles routing in the browser. Static files can also be cached by a CDN.',
      callout: { kind: 'tip', text: 'The frontend runs in the user’s browser, not on your server. The server only hands out the files.' },
      scene: {
        active: ['br', 'web'],
        hot: ['br-web'],
        hide: ['api2'],
        dim: ['api', 'db'],
        packets: [
          { path: ['br', 'web'], label: 'GET /', tone: 'req' },
          { path: ['web', 'br'], label: 'index.html + app.js', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Request',
      tag: 'concept',
      title: 'Your click becomes a request',
      body:
        'When you click **Add**, the React code in your browser sends a **request** (a message asking for something). It says: “POST /api/tasks, please save this task.” The task is written in **JSON**, a simple text format for data, like `{"title":"Buy milk"}`. nginx sees `/api` and passes the message on to the API.',
      analogy: 'It’s like writing your order on a slip: “one milk, please”. The host at the door sees it is an order and hands it to the waiter.',
      deeper:
        'The browser runs `fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Buy milk" }) })`.\n\nnginx acts as a **reverse proxy** for `/api/`:\n\n`location /api/ { proxy_pass http://api:3000; }`\n\nIn Kubernetes the Ingress does this routing instead. Same-origin `/api` also avoids CORS problems.',
      scene: {
        active: ['web', 'api'],
        hot: ['br-web', 'web-api'],
        hide: ['api2'],
        dim: ['db'],
        packets: [{ path: ['br', 'web', 'api'], label: 'POST {"title":"Buy milk"}', tone: 'req' }],
      },
    },
    {
      label: 'API',
      tag: 'concept',
      title: 'The API: the waiter with the rules',
      body:
        'The **API** (the part that takes orders and follows the rules) is `taskboard-api`. It is written in **Node.js** with **Express** and waits on port **3000**. It checks the task is sensible, like “the title isn’t empty”. It knows only four kinds of orders, shown in the table.',
      analogy: 'Think of the waiter. They take your order, check it makes sense, and know exactly what the kitchen can and can’t do.',
      deeper:
        'The route `app.post("/api/tasks", handler)` validates input (`if (!req.body.title) return res.status(400).json({ error: "title required" })`), runs `INSERT INTO tasks(title) VALUES($1) RETURNING *` through a `pg.Pool`, and replies with `res.status(201).json(row)`. The `$1` placeholder prevents SQL injection.\n\n`GET /healthz` returns 200 so Kubernetes can tell the pod is alive.',
      scene: {
        active: ['api'],
        hide: ['api2'],
        tables: [
          {
            title: 'taskboard-api endpoints',
            cols: ['Method', 'Path', 'Does'],
            rows: [
              ['GET', '/api/tasks', 'list tasks'],
              ['POST', '/api/tasks', 'add a task'],
              ['PATCH', '/api/tasks/:id', 'tick it off'],
              ['GET', '/healthz', 'am I alive?'],
            ],
            hi: [1],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Database',
      tag: 'concept',
      title: 'The database: where tasks are kept',
      body:
        'The API now asks the **database** to save the task. TaskBoard uses **PostgreSQL**, a program that keeps data neatly in tables, like a spreadsheet that never forgets. It speaks **SQL** (a language for asking a database questions). Your task becomes a new row in the `tasks` table.',
      analogy: 'It’s like the restaurant’s pantry with labelled shelves. The waiter puts the order in its spot, and it stays there even when the waiter goes home.',
      deeper:
        'The table is created by the migration `db/migrations/001_create_tasks.sql`:\n\n`CREATE TABLE tasks (id serial PRIMARY KEY, title text NOT NULL, done boolean DEFAULT false, created_at timestamptz DEFAULT now());`\n\nThe API connects with `DATABASE_URL=postgres://taskboard:****@db:5432/taskboard` using a connection pool (`pg.Pool`). Postgres listens on port 5432.',
      scene: {
        active: ['db'],
        hot: ['api-db'],
        hide: ['api2'],
        packets: [{ path: ['api', 'db'], label: 'INSERT INTO tasks', tone: 'data' }],
        tables: [
          {
            title: 'tasks',
            cols: ['id', 'title', 'done', 'created_at'],
            rows: [
              ['1', 'Pay rent', 'true', '09:12'],
              ['2', 'Call mum', 'false', '10:40'],
              ['3', 'Buy milk', 'false', '11:05'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Response',
      tag: 'example',
      title: 'The answer travels back',
      body:
        'The database says “saved, it’s task number 3”. The API turns that into a **response** (the answer to a request) in JSON, with the code **201 Created**. It goes back through nginx to your browser. React adds “Buy milk” to your list. The whole trip took about 50 milliseconds.',
      analogy: 'The waiter comes back and says “your order is in, it’s number 3”, and the dining room updates your table.',
      deeper:
        'Response:\n\n`HTTP/1.1 201 Created`\n\n`Content-Type: application/json`\n\n`{"id":3,"title":"Buy milk","done":false,"created_at":"2026-11-27T11:05:00Z"}`\n\nStatus codes matter for operations: 2xx = success, 4xx = client mistake (400 bad input, 404 not found), 5xx = server fault (500, 502 bad gateway, 503 unavailable). Alerts are usually based on the 5xx rate.',
      callout: { kind: 'tip', text: 'Every response has a number. 200s mean OK. 400s mean “you asked wrong”. 500s mean “we broke”. Remember: the 500s wake engineers up.' },
      scene: {
        active: ['br'],
        hot: ['api-db', 'web-api', 'br-web'],
        hide: ['api2'],
        packets: [{ path: ['db', 'api', 'web', 'br'], label: '201 {"id":3}', tone: 'res' }],
      },
    },
    {
      label: 'Stateless',
      tag: 'concept',
      title: 'Stateless: the API forgets on purpose',
      body:
        'Here is a key idea. The API keeps **nothing** in its own memory between requests. Every task goes to the database. We call that **stateless**. Because of it, we can run two, three or ten identical copies of the API. Any copy can answer any request, because they all read the same database.',
      analogy: 'Think of waiters who write every order on the kitchen board, not in their heads. Any waiter can serve any table, and if one goes home, nothing is lost.',
      deeper:
        'A stateless service stores no session or business data in process memory or on local disk. User sessions go in a signed token (JWT) or a shared store like Redis; files go to blob storage.\n\nThis is what lets Kubernetes run `replicas: 3`, kill and replace pods freely, and let an HPA scale out. If you stored tasks in a JavaScript array, each pod would show a different list.',
      callout: { kind: 'key', text: 'Stateless means: any copy can answer any request. That makes copying, restarting and scaling easy.' },
      scene: {
        active: ['api', 'api2'],
        hot: ['web-api', 'web-api2'],
        packets: [
          { path: ['br', 'web', 'api', 'db'], label: 'GET /api/tasks', tone: 'req' },
          { path: ['br', 'web', 'api2', 'db'], label: 'GET /api/tasks', tone: 'req', delay: 0.8 },
        ],
        notes: [{ at: 'api2', text: 'same answer,\nsame database', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Data home',
      tag: 'tradeoff',
      title: 'So where does the data really live?',
      body:
        'Let’s check each piece. The **browser** only shows a copy of your list. **nginx** holds just the page files. The **API** holds only its code. The **database** holds the real tasks. So the database is the precious part. We back it up, and we never just throw it away like the other pieces.',
      analogy: 'It’s like a restaurant where tables, menus and waiters can all be replaced tomorrow. But if the pantry burns down, the food is gone.',
      deeper:
        'Stateless tiers (`taskboard-web`, `taskboard-api`) are **cattle**: rebuild from an image at any time. The stateful tier is different: in production it is **Azure Database for PostgreSQL – Flexible Server** `taskboard-pg`, with automatic backups, point-in-time restore and optional zone-redundant HA.\n\nRunning Postgres yourself inside Kubernetes is possible (StatefulSet + PersistentVolume) but rarely worth it compared to a managed service.',
      scene: {
        active: ['db'],
        dim: ['br', 'web', 'api', 'api2'],
        notes: [
          { at: 'br', text: 'a copy on screen', pos: 'top' },
          { at: 'web', text: 'page files only', pos: 'top' },
          { at: 'api', text: 'code, no data', pos: 'top' },
          { at: 'db', text: 'the REAL tasks\nback it up!', tone: 'data', pos: 'top' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- The **browser** runs the React app the user sees.\n- **nginx** (`taskboard-web`, port 80) serves the page and passes `/api` on.\n- The **API** (`taskboard-api`, port 3000) follows the rules and speaks JSON.\n- **PostgreSQL** keeps the tasks in the `tasks` table.\n- The API is **stateless**, so we can run many copies.',
      deeper:
        '- Request path: browser → nginx :80 (static + reverse proxy) → Express :3000 → Postgres :5432.\n- REST + JSON with clear status codes.\n- Stateless app tiers scale horizontally; the database is the stateful, backed-up tier.\n- Locally all three run with `docker compose up`; in Azure they become AKS pods plus a managed Flexible Server.',
      scene: { active: ['br', 'web', 'api', 'api2', 'db'] },
    },
  ],
  devNotes: [
    'Keep app tiers stateless: no in-memory sessions, no files on local disk. Use Postgres, Redis or Blob Storage instead.',
    'Use a connection pool (`pg.Pool`) and cap its size; 10 pods × 20 connections can exhaust a small Flexible Server’s `max_connections`.',
    'Return correct status codes (400 vs 500). Your dashboards and alerts depend on them.',
    'Expose a cheap `GET /healthz` that does not hit the database for liveness; check dependencies in a separate readiness check.',
  ],
  interview: [
    {
      q: 'What does it mean for a service to be stateless, and why does it matter for Kubernetes?',
      a: 'A stateless service keeps no client or business state in memory or on local disk between requests; all state lives in external stores such as a database or cache. Any replica can serve any request, so Kubernetes can scale replicas, reschedule pods to other nodes and do rolling updates without losing data or needing sticky sessions.',
    },
    {
      q: 'Explain the role of a reverse proxy in a typical SPA + API deployment.',
      a: 'The reverse proxy (nginx, or an Ingress controller in Kubernetes) is the single entry point. It serves static frontend assets and forwards `/api` paths to backend services. This gives one origin (no CORS), central TLS termination, compression, caching and routing rules, and hides internal service addresses from clients.',
    },
    {
      q: 'Why do teams usually run the database as a managed service rather than in the cluster?',
      a: 'Databases are stateful and need backups, point-in-time restore, patching, failover and careful storage handling. A managed service like Azure Database for PostgreSQL Flexible Server gives these with an SLA. Running Postgres in Kubernetes via StatefulSets is possible but shifts all that operational burden onto your team.',
    },
  ],
  pitfalls: [
    'Storing sessions or uploaded files in API memory or the container filesystem; data disappears on restart and differs between replicas.',
    'Calling the API from the browser on a different origin without a proxy, then fighting CORS errors in every environment.',
    'Treating a 5xx as a client problem, or returning 200 with an error message in the body, which hides failures from monitoring.',
  ],
};

/* ───────────────────────── Lesson: Environments ───────────────────────── */
const environments: Lesson = {
  id: 'dv-environments',
  title: 'Environments: Dev, Test, Staging, Production',
  minutes: 10,
  level: 'Beginner',
  summary: 'Teams run several copies of TaskBoard, each with its own job, so mistakes are caught long before real users see them.',
  bigIdea: 'Environments are like a theatre show: you practise at home, rehearse with the cast, do a full dress rehearsal on the real stage, and only then open to the public.',
  learn: [
    'Why “it works on my machine” is not good enough',
    'The four common environments and what each one is for',
    'How config changes per environment while the code stays the same',
    'How one image is promoted from one environment to the next',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'devapp', kind: 'laptop', x: 100, y: 180, label: 'Dev', sub: 'docker compose', info: 'Your laptop. Fast to change, full of test junk. Only you use it.' },
      { id: 'devdb', kind: 'db', x: 100, y: 300, label: 'postgres:16', sub: 'local container', info: 'A throwaway database in a container. Delete it any time.' },
      { id: 'qaapp', kind: 'container', x: 300, y: 180, label: 'Test (QA)', sub: 'taskboard-qa', info: 'Automatic tests and human testers try every new build here.' },
      { id: 'qadb', kind: 'db', x: 300, y: 300, label: 'QA database', sub: 'fake test data', info: 'Filled with made-up tasks and users. Reset often.' },
      { id: 'stgapp', kind: 'k8s', x: 500, y: 180, label: 'Staging', sub: 'mirror of prod', info: 'Set up exactly like production, but no real users. The final rehearsal.' },
      { id: 'stgdb', kind: 'db', x: 500, y: 300, label: 'Staging DB', sub: 'Flexible Server', info: 'Same database type and version as production, with safe, anonymised data.' },
      { id: 'prodapp', kind: 'k8s', x: 700, y: 180, label: 'Production', sub: 'aks-taskboard', info: 'The real thing. Real users, real data, real consequences.' },
      { id: 'proddb', kind: 'db', x: 700, y: 300, label: 'taskboard-pg', sub: 'real data', info: 'Azure Database for PostgreSQL Flexible Server, private inside the VNet, backed up.' },
      { id: 'users', kind: 'user', x: 560, y: 60, label: 'Real users', info: 'People using TaskBoard every day. They only ever touch production.' },
    ],
    links: [
      { from: 'devapp', to: 'devdb' },
      { from: 'qaapp', to: 'qadb' },
      { from: 'stgapp', to: 'stgdb' },
      { from: 'prodapp', to: 'proddb' },
      { from: 'devapp', to: 'qaapp', dashed: true },
      { from: 'qaapp', to: 'stgapp', dashed: true },
      { from: 'stgapp', to: 'prodapp', dashed: true },
      { from: 'users', to: 'prodapp' },
    ],
  },
  steps: [
    {
      label: 'My machine',
      tag: 'problem',
      title: '“But it works on my machine!”',
      body:
        'You test TaskBoard on your laptop and it works. You put it live, and it crashes! Why? Your laptop is different. It has a different Node.js version, different settings and only five test tasks. Real life has thousands of users and tasks. Testing in only one place hides lots of problems.',
      analogy: 'It’s like practising a play alone in your bedroom. It goes perfectly, then on the real stage the lights, the crowd and the costumes change everything.',
      deeper:
        'Classic causes of “works on my machine”:\n\n- different runtime versions (Node 18 locally, 20 in prod)\n- missing environment variables\n- a local DB with a tiny, clean dataset\n- OS differences (case-insensitive file names on Windows/macOS vs Linux)\n- network rules (private endpoints, firewalls)\n\nContainers fix the first and fourth. Separate, prod-like environments catch the rest.',
      scene: {
        active: ['devapp'],
        hide: ['qaapp', 'qadb', 'stgapp', 'stgdb', 'proddb'],
        dim: ['prodapp'],
        notes: [
          { at: 'devapp', text: 'works for me ✓', tone: 'ok', pos: 'top' },
          { at: 'prodapp', text: 'crashes live ✕', tone: 'bad', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Copies',
      tag: 'concept',
      title: 'Several copies, each with a job',
      body:
        'So teams run several copies of TaskBoard. Each copy is called an **environment** (a full, separate place where the app runs). Usually there are four: **dev**, **test**, **staging** and **production**. Each one is closer to real life than the one before. Bugs get caught early, where they are cheap and safe.',
      analogy: 'Think of a play: practise at home, rehearse with the cast, hold a dress rehearsal on the real stage, then open the doors to the audience.',
      deeper:
        'Each environment has its own app deployment, its own database and its own secrets. In Azure you would typically use separate resource groups or subscriptions (`rg-taskboard-dev`, `rg-taskboard-staging`, `rg-taskboard-prod`) and either separate AKS clusters or at least separate namespaces.\n\nIsolation means a test mistake can never delete production data.',
      scene: {
        active: ['devapp', 'qaapp', 'stgapp', 'prodapp'],
        zones: [
          { label: 'Dev', x: 25, y: 120, w: 150, h: 250, tone: 'data' },
          { label: 'Test / QA', x: 225, y: 120, w: 150, h: 250, tone: 'ctrl' },
          { label: 'Staging', x: 425, y: 120, w: 150, h: 250, tone: 'req' },
          { label: 'Production', x: 625, y: 120, w: 150, h: 250, tone: 'ok' },
        ],
      },
    },
    {
      label: 'Dev',
      tag: 'example',
      title: 'Dev: your own messy workshop',
      body:
        '**Dev** is your laptop. You change code, try ideas and break things. One command, `docker compose up`, starts TaskBoard’s three parts: the web page, the API and a little database. The data is fake, and you can wipe it any time. Speed matters most here.',
      analogy: 'It’s like rehearsing your lines at home. You can stop, laugh, repeat and nobody is watching.',
      deeper:
        '`docker-compose.yml` defines three services:\n\n`services:`\n\n`db:  { image: postgres:16, environment: { POSTGRES_DB: taskboard } }`\n\n`api: { build: ./api, ports: ["3000:3000"], environment: { DATABASE_URL: postgres://taskboard:****@db:5432/taskboard } }`\n\n`web: { build: ./web, ports: ["8080:80"] }`\n\nHot reload (`nodemon`, Vite dev server) keeps the loop fast. Some teams also have a shared cloud `dev` namespace for integration.',
      scene: {
        active: ['devapp', 'devdb'],
        hot: ['devapp-devdb'],
        dim: ['qaapp', 'qadb', 'stgapp', 'stgdb', 'prodapp', 'proddb'],
        packets: [{ path: ['devapp', 'devdb'], label: 'test task', tone: 'data' }],
        notes: [{ at: 'devapp', text: 'docker compose up', pos: 'top' }],
      },
    },
    {
      label: 'Test',
      tag: 'example',
      title: 'Test (QA): checking every build',
      body:
        'When your change is ready, the pipeline sends it to **Test**, also called **QA** (Quality Assurance, meaning “checking it’s good”). Robots run many tests. Human testers click around, trying to break things on purpose. The data is still fake. If they find a bug, the change goes back to dev.',
      analogy: 'It’s like the first rehearsal with the whole cast. The director stops you whenever something is wrong.',
      deeper:
        'The CD pipeline deploys the freshly built image (`taskboard-api:3f2a1c9`) to the `qa` environment and runs integration and end-to-end tests (e.g. Playwright clicking “Add task”).\n\nTest data is seeded by script (`npm run seed`) and reset between runs so tests are repeatable. Some teams spin up a short-lived **preview environment** per PR instead.',
      callout: { kind: 'key', text: 'Each environment has its own database. A test mistake must never touch real users’ tasks.' },
      scene: {
        active: ['qaapp'],
        hot: ['devapp-qaapp', 'qaapp-qadb'],
        dim: ['stgapp', 'stgdb', 'prodapp', 'proddb'],
        packets: [
          { path: ['devapp', 'qaapp'], label: 'image 3f2a1c9', tone: 'data' },
          { path: ['qaapp', 'qadb'], label: 'seed data', tone: 'req', delay: 1.3 },
        ],
        notes: [{ at: 'qaapp', text: '120 tests ✓', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Staging',
      tag: 'example',
      title: 'Staging: the dress rehearsal',
      body:
        '**Staging** is built to look exactly like production. Same kind of servers, same settings, same database type. Only real users are missing. Here you check the last things: does the database update work? Is it fast enough? If staging is happy, production almost always will be too.',
      analogy: 'It’s the dress rehearsal: real stage, real lights, real costumes. The only thing missing is the audience.',
      deeper:
        'Staging should match prod in Kubernetes version, Helm chart, ingress, Key Vault integration and database engine (Flexible Server, PostgreSQL 16). Run DB migrations here first (`node-pg-migrate up`) to catch slow or locking migrations.\n\nUse anonymised or synthetic data, never raw production personal data. Load tests and smoke tests usually run here.',
      callout: { kind: 'warn', text: 'If staging is very different from production, it stops being useful. Keep them as alike as you can.' },
      scene: {
        active: ['stgapp', 'stgdb'],
        hot: ['qaapp-stgapp', 'stgapp-stgdb'],
        dim: ['devapp', 'devdb', 'prodapp', 'proddb'],
        packets: [
          { path: ['qaapp', 'stgapp'], label: 'image 3f2a1c9', tone: 'data' },
          { path: ['stgapp', 'stgdb'], label: 'migrate 002', tone: 'ctrl', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Production',
      tag: 'example',
      title: 'Production: the real show',
      body:
        '**Production** (or “prod”) is the real TaskBoard that real people use. It runs on **AKS** in Azure and keeps real tasks in `taskboard-pg`. Mistakes here hurt real users. So nobody changes prod by hand. Only the pipeline puts tested versions here, carefully and step by step.',
      analogy: 'Opening night. The audience is in their seats, so you only perform what you rehearsed.',
      deeper:
        'Production lives in `rg-taskboard-prod` (region `centralindia`): AKS `aks-taskboard`, namespace `taskboard`, the private Flexible Server `taskboard-pg`, secrets in `kv-taskboard`.\n\nAccess is locked down with Azure RBAC and Entra ID groups; developers usually get read-only `kubectl`. Deploys use rolling updates or canaries, and every release is a known image tag.',
      scene: {
        active: ['prodapp', 'proddb', 'users'],
        hot: ['stgapp-prodapp', 'users-prodapp', 'prodapp-proddb'],
        dim: ['devapp', 'devdb', 'qaapp', 'qadb'],
        packets: [
          { path: ['stgapp', 'prodapp'], label: 'image 3f2a1c9', tone: 'data' },
          { path: ['users', 'prodapp', 'proddb'], label: 'real tasks', tone: 'req', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Config',
      tag: 'concept',
      title: 'Same code, different settings',
      body:
        'Each environment needs different **settings**, like which database to use or how much detail to log. We don’t change the code for that. Instead, each environment hands the app its own **config** (a small list of settings) when it starts. The code stays the same everywhere. Only the settings change.',
      analogy: 'It’s like the same play performed in different theatres. The script is identical, but the stage size and lighting notes change for each building.',
      deeper:
        'TaskBoard reads config from **environment variables**: `DATABASE_URL`, `LOG_LEVEL`, `NODE_ENV`. Locally they come from `docker-compose.yml` or a `.env` file; in AKS from the ConfigMap `taskboard-config` and, for secrets like `DB_PASSWORD`, from Key Vault `kv-taskboard`.\n\nHelm keeps one chart with per-environment values: `values-staging.yaml`, `values-prod.yaml`.',
      callout: { kind: 'key', text: 'Never write passwords or database addresses in the code. Give each environment its own settings from the outside.' },
      scene: {
        hide: ['devdb', 'qadb'],
        active: ['devapp', 'qaapp', 'stgapp', 'prodapp'],
        tables: [
          {
            title: 'config per environment',
            cols: ['env', 'DB host', 'LOG_LEVEL', 'replicas'],
            rows: [
              ['dev', 'db (local)', 'debug', '1'],
              ['qa', 'qa-pg', 'debug', '1'],
              ['staging', 'stg-pg', 'info', '2'],
              ['prod', 'taskboard-pg', 'warn', '3'],
            ],
            hi: [3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Promotion',
      tag: 'technique',
      title: 'Build once, then promote',
      body:
        'Here is the golden rule. You **build the image once**. Then you move that same image from test, to staging, to production. This is called **promotion**. You never rebuild it on the way, because a rebuild could sneak in changes. Before production, a person often has to click **Approve**.',
      analogy: 'It’s like a play moving from rehearsal room to the real stage. You bring the same script and costumes. You don’t rewrite it in the car.',
      deeper:
        'CI builds `taskboard-api:3f2a1c9` once and pushes it to ACR. CD then deploys that exact digest to each environment with only config differing:\n\n`helm upgrade --install taskboard ./helm/taskboard -f values-prod.yaml --set image.tag=3f2a1c9`\n\nGitHub Actions **environments** (or Azure DevOps environment approvals) add required reviewers and wait timers before the prod job runs.',
      scene: {
        active: ['qaapp', 'stgapp', 'prodapp'],
        hot: ['devapp-qaapp', 'qaapp-stgapp', 'stgapp-prodapp'],
        packets: [{ path: ['devapp', 'qaapp', 'stgapp', 'prodapp'], label: 'same 3f2a1c9', tone: 'data', speed: 1.3 }],
        notes: [{ at: 'prodapp', text: 'needs approval ✋', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- “Works on my machine” isn’t enough, because real life is different.\n- **Dev** is your laptop. **Test (QA)** checks every build. **Staging** is the dress rehearsal. **Production** is the real show.\n- The code stays the same. Only the **config** changes per environment.\n- Build the image **once**, then **promote** it.',
      deeper:
        '- Isolate environments: separate resource groups, databases and secrets.\n- Keep staging as close to prod as possible (dev/prod parity).\n- Config via env vars, ConfigMaps and Key Vault; one Helm chart, many values files.\n- Promote one immutable image digest; gate prod with approvals.',
      scene: {
        active: ['devapp', 'qaapp', 'stgapp', 'prodapp'],
        zones: [
          { label: 'Dev', x: 25, y: 120, w: 150, h: 250, tone: 'data' },
          { label: 'Test / QA', x: 225, y: 120, w: 150, h: 250, tone: 'ctrl' },
          { label: 'Staging', x: 425, y: 120, w: 150, h: 250, tone: 'req' },
          { label: 'Production', x: 625, y: 120, w: 150, h: 250, tone: 'ok' },
        ],
      },
    },
  ],
  devNotes: [
    'Build once, deploy many: promote the same image digest through environments; rebuilding per environment breaks traceability.',
    'Keep environment differences in config (Helm values files, ConfigMaps, Key Vault), never in `if (env === "prod")` branches in code.',
    'Use short-lived preview environments per PR (a namespace per branch) when shared QA becomes a bottleneck.',
    'Never copy raw production data into lower environments; use synthetic or masked data to stay compliant.',
  ],
  interview: [
    {
      q: 'Why should you promote the same artifact instead of rebuilding for each environment?',
      a: 'Rebuilding can pull different dependency versions, base images or code, so what you tested is not what you ship. Promoting one immutable image (by tag or digest) guarantees staging and production run identical bits. Only configuration differs, injected at deploy time. It also makes rollback and auditing simple: every environment points at a known SHA.',
    },
    {
      q: 'What makes a good staging environment?',
      a: 'High parity with production: same Kubernetes and Helm chart, same ingress and identity setup, same database engine and version, similar network rules. It runs migrations and smoke or load tests before prod. It uses safe data and is deployed only by the pipeline. Its value drops sharply as it drifts from prod, so manage both with the same IaC.',
    },
    {
      q: 'How would you separate environments in Azure for an AKS app?',
      a: 'Commonly with separate subscriptions or resource groups per environment, each with its own AKS cluster (or at least namespaces for non-prod), database, Key Vault and managed identities. Terraform or Bicep with per-environment variable files keeps them consistent. Production gets stricter RBAC, private endpoints and pipeline approvals.',
    },
  ],
  pitfalls: [
    'Letting staging drift (different Postgres version, no ingress TLS), so it passes while prod fails.',
    'Sharing one database between test and production “to save money”.',
    'Hardcoding environment-specific URLs or secrets into the image, forcing a rebuild per environment.',
  ],
};

const chapter: Chapter = {
  id: 'dv-intro',
  num: 1,
  title: 'The Big Picture',
  blurb: 'See the whole road from your laptop to real users, meet TaskBoard, and learn why teams keep several copies of an app.',
  lessons: [whatIsDeployment, meetTaskboard, environments],
  quiz: [
    {
      q: 'What does “deploying” an application mean?',
      options: [
        'Writing the code on your laptop',
        'Moving the app to a place where real users can reach and use it',
        'Deleting old versions of the code',
        'Running the unit tests once',
      ],
      answer: 1,
      explain: 'Deployment is getting a built, tested version of the app running where users can reach it, such as AKS behind `taskboard.example.com`.',
    },
    {
      q: 'Which order matches the journey of a TaskBoard change?',
      options: [
        'Run → test → code → ship',
        'Package → code → watch → build',
        'Code → build → test → package → ship → run → watch',
        'Ship → build → run → code',
      ],
      answer: 2,
      explain: 'A change is committed, built and tested by CI, packed into an image, pushed to ACR, run on AKS and then monitored.',
    },
    {
      q: 'Your teammate stores the task list in a JavaScript array inside `taskboard-api`. With 3 replicas, users see different lists on each refresh. Why?',
      options: [
        'The API is no longer stateless, so each copy keeps its own data',
        'nginx is caching the wrong page',
        'PostgreSQL is out of disk space',
        'The browser does not support JSON',
      ],
      answer: 0,
      explain: 'Data in process memory belongs to one pod. Keep the API stateless and store tasks in Postgres so every replica sees the same data.',
    },
    {
      q: 'In TaskBoard, what does the `taskboard-web` nginx container do?',
      options: [
        'Stores the tasks table',
        'Runs the Express API on port 3000',
        'Builds Docker images',
        'Serves the built React files on port 80 and forwards `/api` calls to the API',
      ],
      answer: 3,
      explain: 'The frontend is static files served by nginx; `/api` requests are proxied to `taskboard-api` (or routed by the Ingress in Kubernetes).',
    },
    {
      q: 'What is the main difference between CI and CD?',
      options: [
        'CI is for frontend code, CD is for backend code',
        'CI builds and tests every change; CD ships and runs the tested result',
        'CI runs in production, CD runs on laptops',
        'They are two names for the same thing',
      ],
      answer: 1,
      explain: 'Continuous Integration produces a tested artifact on every push. Continuous Delivery or Deployment takes that artifact through environments to production.',
    },
    {
      q: 'A change passed in staging and you are deploying to production. What is the best practice?',
      options: [
        'Rebuild the image from the main branch for production',
        'Edit the code to point at the production database',
        'Deploy the exact same image tag, changing only the configuration',
        'Copy the staging database into production',
      ],
      answer: 2,
      explain: 'Build once, promote many: the same image (for example `taskboard-api:3f2a1c9`) moves forward, and only config such as `values-prod.yaml` differs.',
    },
    {
      q: 'Which environment should look as much like production as possible, but without real users?',
      options: ['Staging', 'Dev', 'Your laptop', 'The container registry'],
      answer: 0,
      explain: 'Staging is the dress rehearsal: same setup as production, used for final checks like migrations and smoke tests.',
    },
  ],
  terms: {
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every code change as soon as it is pushed.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically taking tested builds through environments to production (with or without a manual approval).' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes: Azure runs the control plane, you run your apps on node pools.' },
    ACR: { full: 'Azure Container Registry', desc: 'A private Azure warehouse for container images, such as taskboardacr.azurecr.io.' },
    SPA: { full: 'Single-Page Application', desc: 'A web app that loads one HTML page and updates it with JavaScript instead of loading new pages.' },
    REST: { full: 'Representational State Transfer', desc: 'A style of web API using URLs for resources and HTTP methods like GET, POST and PATCH.' },
    SQL: { full: 'Structured Query Language', desc: 'The language used to read and change data in relational databases like PostgreSQL.' },
    SHA: { full: 'Secure Hash Algorithm', desc: 'In Git, the unique hash that names a commit; its short form (e.g. 3f2a1c9) is used as an image tag.' },
    QA: { full: 'Quality Assurance', desc: 'Checking that software works correctly; also the name of the test environment.' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where teammates review the change and CI checks run.' },
    MTTR: { full: 'Mean Time To Recovery', desc: 'How long, on average, it takes to restore service after a failure.' },
    RBAC: { full: 'Role-Based Access Control', desc: 'Giving permissions to roles (reader, contributor) and assigning people or apps to those roles.' },
    IaC: { full: 'Infrastructure as Code', desc: 'Describing servers, networks and databases in files (Terraform, Bicep) instead of clicking in a portal.' },
    HA: { full: 'High Availability', desc: 'Designing a system so it keeps working when one part fails, e.g. a standby database in another zone.' },
    JWT: { full: 'JSON Web Token', desc: 'A signed token carrying user identity, so a stateless API can check who you are without server sessions.' },
    SLA: { full: 'Service Level Agreement', desc: 'A provider’s formal promise about uptime, e.g. 99.95%, often with refunds if missed.' },
    VNet: { full: 'Virtual Network', desc: 'A private network in Azure where resources like AKS and the database talk without the public Internet.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity standard; pipelines use it to log in to Azure with short-lived tokens instead of stored secrets.' },
  },
};

export default chapter;
