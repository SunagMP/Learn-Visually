import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: End to end (topology + metrics) ───────────────────────── */
const endToEnd: Lesson = {
  id: 'dv-end-to-end',
  title: 'One Feature, Idea to Users',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Follow one small TaskBoard feature, “add due dates to tasks”, through every tool you have met, from a new branch to happy users.',
  bigIdea: 'Shipping a feature is like a parcel’s journey: packed at home, checked at the depot, loaded on a truck, delivered to a few houses first, then to the whole town, with tracking all the way.',
  learn: [
    'The full path: branch → PR → CI → review → merge → CD',
    'How the image `taskboard-api:<sha>` is built and pushed to ACR',
    'Why the database migration runs before the new pods',
    'How Argo CD and Helm roll it out as a canary on AKS',
    'How monitoring confirms the release is healthy',
  ],
  metrics: ['Stage', 'Elapsed', 'Version'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dev', kind: 'laptop', x: 70, y: 80, label: 'Developer', sub: 'feat/due-dates', info: 'Your laptop, running TaskBoard locally with docker compose up.' },
      { id: 'git', kind: 'git', x: 190, y: 80, label: 'GitHub', sub: 'PR #42', info: 'The taskboard repo. Branch protection on main: PR, 1 review and green checks required.' },
      { id: 'ci', kind: 'pipeline', x: 320, y: 80, label: 'CI', sub: 'ci.yml', info: 'GitHub Actions: lint, unit tests, integration tests with postgres:16, build and scan the image.' },
      { id: 'rev', kind: 'user', x: 70, y: 200, label: 'Reviewer', info: 'A teammate who reads the code and approves the pull request.' },
      { id: 'cd', kind: 'pipeline', x: 320, y: 200, label: 'CD', sub: 'cd.yml', info: 'Runs on merge to main: builds, scans, signs and pushes the image, then bumps the Helm values tag.' },
      { id: 'acr', kind: 'registry', x: 450, y: 200, label: 'ACR', sub: 'api:3f2a1c9', info: 'taskboardacr.azurecr.io stores taskboard-api:3f2a1c9 (also tagged v1.5.0).' },
      { id: 'argo', kind: 'helm', x: 580, y: 200, label: 'Argo CD', info: 'Runs inside AKS, watches the repo, and renders the helm/taskboard chart with the new tag.' },
      { id: 'mon', kind: 'monitor', x: 710, y: 200, label: 'Azure Monitor', info: 'Managed Prometheus, Grafana and Application Insights: errors, latency and traces per version.' },
      { id: 'users', kind: 'user', x: 70, y: 330, label: 'Users', info: 'People using taskboard.example.com.' },
      { id: 'ing', kind: 'gateway', x: 190, y: 330, label: 'Ingress', sub: 'taskboard.example.com', info: 'The ingress / Gateway API front door, with TLS from cert-manager.' },
      { id: 'api', kind: 'pod', x: 320, y: 330, label: 'taskboard-api', sub: 'v1.4.0', info: 'The API Deployment in namespace taskboard. During the canary, old and new pods run side by side.' },
      { id: 'db', kind: 'db', x: 450, y: 330, label: 'taskboard-pg', sub: 'PostgreSQL 16', info: 'Flexible Server, private access. Gets a new nullable column due_date.' },
      { id: 'job', kind: 'pod', x: 580, y: 330, label: 'migrate Job', sub: '002_add_due_date', info: 'A Kubernetes Job (Argo CD PreSync hook) that runs node-pg-migrate up before the new pods start.' },
    ],
    links: [
      { from: 'dev', to: 'git', label: 'push' },
      { from: 'git', to: 'ci' },
      { from: 'rev', to: 'git', label: 'approve' },
      { from: 'git', to: 'cd', label: 'merge' },
      { from: 'cd', to: 'acr', label: 'push' },
      { from: 'acr', to: 'argo', dashed: true },
      { from: 'argo', to: 'job' },
      { from: 'argo', to: 'api', label: 'sync' },
      { from: 'job', to: 'db' },
      { from: 'users', to: 'ing' },
      { from: 'ing', to: 'api' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'mon', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Idea',
      tag: 'problem',
      title: 'Users want due dates',
      body:
        'Users love TaskBoard, but they keep asking: “Can I set a date when a task is due?” That’s our feature. It needs a new column in the database, a small API change and a date box on the web page. You start by making a **branch**: your own safe copy of the code to work on.',
      analogy: 'It’s like deciding to send a gift. Before anything ships, you pick it out and start packing it at home, away from everyone else’s parcels.',
      deeper:
        '`git switch main && git pull`\n`git switch -c feat/due-dates`\n\nThe change touches three places in the monorepo:\n\n- `/db/migrations/002_add_due_date.sql`: `ALTER TABLE tasks ADD COLUMN due_date date NULL;`\n- `/api`: accept `dueDate` in `POST` and `PATCH /api/tasks/:id`, return it in `GET /api/tasks`.\n- `/web`: a date picker in the task form.\n\nYou test it locally with `docker compose up` against `postgres:16`.',
      scene: {
        active: ['dev'],
        notes: [{ at: 'dev', text: 'Add due dates\nto tasks', tone: 'data', pos: 'bottom' }],
      },
      metrics: { Stage: 'Idea', Elapsed: '0 min', Version: 'v1.4.0 live' },
    },
    {
      label: 'Commit',
      tag: 'technique',
      title: 'Save the work and push it',
      body:
        'You write the code and test it on your laptop. Then you **commit**: save a snapshot with a short message. Git gives the snapshot an ID, `3f2a1c9`. You **push** it to GitHub so the team can see it. Nothing has reached users yet. It’s only on your branch.',
      analogy: 'It’s like sealing the box and writing a label on it, then dropping it at the local post office. It’s on its way, but nowhere near the customer yet.',
      deeper:
        '`git add db/migrations api web`\n`git commit -m "feat(tasks): add optional due date"`\n`git push -u origin feat/due-dates`\n\nThe short **SHA** `3f2a1c9` identifies this exact commit and will become the image tag, so every running pod can be traced back to the code it came from. Small, focused commits make review and rollback easier.',
      scene: {
        active: ['git'],
        hot: ['dev-git'],
        packets: [{ path: ['dev', 'git'], label: 'commit 3f2a1c9', tone: 'data' }],
      },
      metrics: { Stage: 'Commit', Elapsed: '2 h' },
    },
    {
      label: 'PR + CI',
      tag: 'technique',
      title: 'Open a PR; the robots check it',
      body:
        'You open a **pull request** (PR): a request to add your branch to the main code. At once, **CI** (the robot that builds and tests every change) starts. It checks code style, runs the tests, builds a test image and scans it. After a few minutes GitHub shows green ticks. Red would mean: fix it first.',
      analogy: 'At the depot, machines weigh and X-ray every parcel. A parcel that fails the check doesn’t get onto the truck.',
      deeper:
        '`gh pr create --fill --base main`\n\n`ci.yml` runs `on: pull_request`: `actions/checkout@v4`, `actions/setup-node@v4`, `npm ci`, `npm run lint`, `npm test`, integration tests against a `postgres:16` service container (which also runs the migration), `docker build`, and a Trivy scan.\n\nBranch protection makes these **required status checks**, so the merge button stays disabled until they pass. In Azure DevOps the same is a build-validation policy on `main`.',
      scene: {
        active: ['ci'],
        hot: ['git-ci'],
        packets: [
          { path: ['git', 'ci'], label: 'PR #42', tone: 'req' },
          { path: ['ci', 'git'], label: '✓ 6 checks', tone: 'ok', delay: 1.6 },
        ],
      },
      metrics: { Stage: 'CI checks', Elapsed: '2 h 9 min' },
    },
    {
      label: 'Review',
      tag: 'technique',
      title: 'A teammate reviews the code',
      body:
        'Robots catch a lot, but people catch other things. A teammate reads the change. They ask: “What happens to old tasks with no date?” You explain the column is optional, so old tasks just show no date. They click **Approve**. Two pairs of eyes are better than one.',
      analogy: 'It’s like a second person checking the address before the parcel leaves. The machine checked the weight; a person spots that the street name is spelled wrong.',
      deeper:
        'Reviewers look for correctness, a **backward-compatible migration** (nullable column, no table rewrite, no rename), API compatibility (old clients that don’t send `dueDate` still work), tests, and security.\n\nUse `CODEOWNERS` to request the right reviewers (e.g. `/db/ @taskboard-dba`). Keep PRs small: review quality drops sharply on huge diffs. After approval, **squash merge** keeps `main` history tidy.',
      callout: { kind: 'tip', text: 'Small pull requests get faster, better reviews.' },
      scene: {
        active: ['rev'],
        hot: ['rev-git'],
        packets: [{ path: ['rev', 'git'], label: 'Approved ✓', tone: 'ok' }],
      },
      metrics: { Stage: 'Review', Elapsed: '3 h' },
    },
    {
      label: 'Build',
      tag: 'technique',
      title: 'Merge: CD builds the real image',
      body:
        'You click **Merge**. The change is now part of `main`. That starts **CD** (the robot that delivers changes). It builds the final **image**: a sealed package of the API and everything it needs. The image is named after the commit: `taskboard-api:3f2a1c9`. Every copy that runs anywhere will be this exact one.',
      analogy: 'It’s like the factory making the final, shrink-wrapped product with a serial number. Every shop gets exactly that product.',
      deeper:
        '`cd.yml` runs `on: push: branches: [main]`. It logs in to Azure with **OIDC** (`azure/login@v2`, no stored secret), then:\n\n`docker build -t taskboardacr.azurecr.io/taskboard-api:3f2a1c9 -t …:v1.5.0 ./api`\n\nBuild once, promote everywhere: the same image goes to staging and production; only config changes. Record the image **digest** (`sha256:…`), generate an SBOM and sign it.',
      scene: {
        active: ['cd'],
        hot: ['git-cd'],
        packets: [{ path: ['git', 'cd'], label: 'merge → main', tone: 'req' }],
        notes: [{ at: 'cd', text: 'build api:3f2a1c9', tone: 'data', pos: 'left' }],
      },
      metrics: { Stage: 'Build', Elapsed: '3 h 4 min', Version: 'taskboard-api:3f2a1c9' },
    },
    {
      label: 'Push',
      tag: 'technique',
      title: 'Push the image to ACR',
      body:
        'The new image goes to **ACR** (Azure Container Registry), TaskBoard’s private warehouse for images. Then the pipeline changes one line in the deploy settings: “use tag `3f2a1c9` now”. It doesn’t touch the cluster itself. It only writes down what should be running.',
      analogy: 'The parcel is placed in the regional warehouse, and the delivery list is updated: “tomorrow, deliver box 3f2a1c9”.',
      deeper:
        '`az acr login -n taskboardacr`\n`docker push taskboardacr.azurecr.io/taskboard-api:3f2a1c9`\n\nThen the GitOps step: a commit to the deploy config, e.g. `helm/taskboard/values-prod.yaml`: `api.image.tag: 3f2a1c9` (or Argo CD Image Updater does it). The pipeline needs only `AcrPush` and write access to that file, not cluster credentials.',
      scene: {
        active: ['acr'],
        hot: ['cd-acr'],
        packets: [{ path: ['cd', 'acr'], label: 'image 3f2a1c9', tone: 'data' }],
      },
      metrics: { Stage: 'Push to ACR', Elapsed: '3 h 8 min' },
    },
    {
      label: 'Migrate',
      tag: 'technique',
      title: 'Update the database first',
      body:
        '**Argo CD** lives inside the cluster and notices the new tag. Before it starts any new pods, it runs a one-time **Job** (a task that runs once and stops). The Job adds the `due_date` column to the database. Old pods ignore the new column, so nothing breaks while it runs.',
      analogy: 'Before the new furniture arrives, the movers make sure the room is ready. The old furniture still fits fine while they prepare.',
      deeper:
        'The chart has a Job annotated `argocd.argoproj.io/hook: PreSync` (or `helm.sh/hook: pre-upgrade`). It runs the new image with `npx node-pg-migrate up`, connecting with `DATABASE_URL` built from the Key Vault password.\n\n`ALTER TABLE tasks ADD COLUMN due_date date NULL;` is instant in PostgreSQL 16 and **backward compatible**. Use **expand → migrate → contract**: never drop or rename a column in the same release that stops using it. If the Job fails, the sync stops and v1.4.0 keeps running.',
      callout: { kind: 'key', text: 'Database changes go first and must work with both the old and the new app.' },
      scene: {
        active: ['argo', 'job', 'db'],
        hot: ['acr-argo', 'argo-job', 'job-db'],
        packets: [
          { path: ['acr', 'argo'], label: 'new tag', tone: 'ctrl' },
          { path: ['argo', 'job', 'db'], label: 'ADD COLUMN due_date', tone: 'data', delay: 1.3 },
        ],
      },
      metrics: { Stage: 'Migrate DB', Elapsed: '3 h 11 min' },
    },
    {
      label: 'Canary',
      tag: 'technique',
      title: 'Try it on a few users first',
      body:
        'Argo CD now starts the new pods, but carefully. This is a **canary**: only about 10% of users get the new version at first. Everyone else stays on the old one. Monitoring compares the two. Are errors low? Is it fast? If something looks wrong, traffic goes back to the old version automatically.',
      analogy: 'It’s like delivering the new product to one street first. If those neighbours are happy, you deliver to the whole town.',
      deeper:
        'Argo Rollouts (or Flagger) replaces the Deployment strategy: `setWeight: 10 → pause 10m → analysis → 50 → 100`. An **AnalysisTemplate** queries Managed Prometheus, e.g. 5xx rate for `version="3f2a1c9"` < 1% and p95 < 300 ms. A failed analysis aborts and shifts traffic back.\n\nPlain Helm alternative: `helm upgrade --install taskboard ./helm/taskboard -n taskboard --set api.image.tag=3f2a1c9 --atomic` with a rolling update; check with `kubectl rollout status deploy/taskboard-api -n taskboard`.',
      scene: {
        active: ['api', 'mon'],
        hot: ['argo-api', 'api-mon'],
        packets: [
          { path: ['argo', 'api'], label: 'canary 10%', tone: 'ctrl' },
          { path: ['users', 'ing', 'api'], label: '10% → v1.5.0', tone: 'req', delay: 1.3 },
          { path: ['api', 'mon'], label: 'errors 0.1%', tone: 'ok', delay: 3.6 },
        ],
        notes: [{ at: 'api', text: 'v1.4.0 90%\nv1.5.0 10%', tone: 'ctrl', pos: 'left' }],
      },
      metrics: { Stage: 'Canary 10%', Elapsed: '3 h 15 min', Version: 'v1.5.0 (10%)' },
    },
    {
      label: 'Live',
      tag: 'example',
      title: 'Everyone gets due dates',
      body:
        'The canary looked healthy, so traffic moves to 50%, then 100%. The old pods shut down calmly. Now every user sees the date box. They add “Pay bills, due Friday”. The dashboards stay green. The whole trip from idea to users took one afternoon, and only a few minutes of it were the actual release.',
      analogy: 'The whole town has its parcels, and the tracking page shows “delivered” with no complaints.',
      deeper:
        'Post-release checks: Grafana RED panels per version, Application Insights failures, and the SLO burn rate stay flat. Tag the release (`git tag v1.5.0`, GitHub Release notes generated from PR titles).\n\nThis loop measures the **DORA** metrics: lead time for changes (commit → production ≈ 1.5 h of pipeline time here), deployment frequency, change failure rate and time to restore. Rollback, if needed, is a git revert of the values commit or `argo rollouts abort`.',
      scene: {
        active: ['users', 'api', 'mon'],
        hot: ['users-ing', 'ing-api', 'api-db', 'api-mon'],
        packets: [
          { path: ['users', 'ing', 'api', 'db'], label: 'PATCH dueDate', tone: 'req' },
          { path: ['api', 'mon'], label: 'all green', tone: 'ok', delay: 3.4 },
        ],
      },
      metrics: { Stage: 'Live 100%', Elapsed: '3 h 40 min', Version: 'v1.5.0 (100%)' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Branch, commit, push, then open a **pull request**.\n- **CI** tests it; a teammate **reviews** it.\n- Merge starts **CD**: build `taskboard-api:3f2a1c9`, push to **ACR**.\n- **Argo CD** runs the database **Job**, then a **canary**.\n- Monitoring says all good, so everyone gets the feature.',
      deeper:
        '- `git switch -c` → commit → `gh pr create` → required checks (`ci.yml`) → review (`CODEOWNERS`) → squash merge.\n- `cd.yml`: OIDC login → build → scan/sign → `docker push` to `taskboardacr.azurecr.io` → bump `values-prod.yaml`.\n- Argo CD sync: PreSync migration Job (expand/contract) → Argo Rollouts canary with Prometheus analysis.\n- Verify with dashboards and SLOs; roll back via git revert or `kubectl rollout undo`.',
      scene: { active: ['dev', 'git', 'ci', 'cd', 'acr', 'argo', 'job', 'api', 'users', 'mon'] },
    },
  ],
  devNotes: [
    'Tag images with the commit SHA (immutable) and optionally a semver; never deploy `latest` to production.',
    'Build once, promote the same digest through staging and production; only Helm values differ.',
    'Run migrations as a separate, idempotent step before the rollout and keep them backward compatible (expand → contract).',
    'Make the deploy declarative: the pipeline commits the new tag, Argo CD applies it, so cluster state always matches git.',
    'Automate the go/no-go with canary analysis on real metrics rather than someone watching a dashboard.',
  ],
  interview: [
    {
      q: 'Walk me through how a code change reaches production in your setup.',
      a: 'A developer branches, commits and opens a PR. CI runs lint, unit and integration tests, builds and scans the image. After review and green required checks, it is squash-merged. CD logs in with OIDC, builds the image tagged with the SHA, signs it and pushes to ACR, then updates the image tag in the GitOps repo. Argo CD syncs: a PreSync migration Job, then a canary analysed against Prometheus metrics, then full rollout.',
    },
    {
      q: 'How do you handle database migrations with zero downtime?',
      a: 'Use the expand–contract pattern. First release adds things in a backward-compatible way (nullable columns, new tables), run as a Job before new pods start. The app then writes both or reads the new shape. Only a later release, once no old version runs, drops or renames the old columns. Migrations must be idempotent and safe while old and new pods run side by side.',
    },
    {
      q: 'Why tag images with the git SHA rather than `latest`?',
      a: 'A SHA tag is unique and traceable: you know exactly which code is running, rollbacks point at a known image, and Kubernetes actually rolls pods when the tag changes. `latest` is mutable, so nodes may cache different images, `kubectl rollout undo` can’t restore old code, and audit trails break. Pinning by digest adds tamper-proofing on top.',
    },
  ],
  pitfalls: [
    'Running the migration after the new pods start, so v2 crashes looking for a column that isn’t there yet.',
    'Rebuilding the image for each environment, so production runs something that was never tested.',
    'A destructive migration (drop/rename) in the same release, which breaks the old pods during the rollout and makes rollback impossible.',
    'Letting the pipeline `kubectl apply` directly in GitOps setups, so Argo CD and the cluster fight over state.',
  ],
};

/* ───────────────────────── Lesson: Microservices on AKS (topology with zones) ───────────────────────── */
const microservices: Lesson = {
  id: 'dv-microservices-on-aks',
  title: 'TaskBoard as Microservices on AKS',
  minutes: 14,
  level: 'Advanced',
  summary: 'See TaskBoard split into three services on AKS, how they find and talk to each other, and how that changes deploys compared with the monolith.',
  bigIdea: 'Microservices are like a food court instead of one big restaurant: each stall has its own cooks, fridge and opening hours, and a shared hallway and noticeboard connect them.',
  learn: [
    'Three Deployments behind one Ingress',
    'How services call each other by DNS name',
    'Why each service owns its own database',
    'Async events with Azure Service Bus and separate pipelines',
    'What a service mesh adds, and how this compares with the monolith',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'users', kind: 'user', x: 70, y: 220, label: 'Users', info: 'Browsers loading taskboard.example.com.' },
      { id: 'ing', kind: 'gateway', x: 200, y: 220, label: 'Ingress', sub: 'one front door', info: 'One ingress / Gateway API route table sends traffic by path: /api/tasks → tasks-service, /api/users → users-service.' },
      { id: 'mono', kind: 'pod', x: 360, y: 220, label: 'taskboard-api', sub: 'monolith', info: 'The original single API: tasks, users and notifications in one Deployment.' },
      { id: 'tasks', kind: 'pod', x: 360, y: 100, label: 'tasks-service', sub: '3 pods', info: 'Owns tasks: create, list, complete. Publishes task.completed events.' },
      { id: 'usersvc', kind: 'pod', x: 360, y: 220, label: 'users-service', sub: '2 pods', info: 'Owns user accounts and profiles.' },
      { id: 'notify', kind: 'pod', x: 360, y: 340, label: 'notify-service', sub: 'KEDA 0–20', info: 'Reads events from Service Bus and sends emails. Scales on queue length.' },
      { id: 'pg', kind: 'db', x: 640, y: 160, label: 'taskboard-pg', sub: 'one shared DB', info: 'The monolith’s single database.' },
      { id: 'tasksdb', kind: 'db', x: 640, y: 100, label: 'tasks DB', sub: 'tasks', info: 'Database tasks on Flexible Server. Only tasks-service has credentials.' },
      { id: 'usersdb', kind: 'db', x: 640, y: 220, label: 'users DB', sub: 'users', info: 'Database users on Flexible Server. Only users-service has credentials.' },
      { id: 'sb', kind: 'queue', x: 540, y: 340, label: 'Service Bus', sub: 'task-events', info: 'Azure Service Bus queue task-events: a durable line of messages between services.' },
    ],
    links: [
      { from: 'users', to: 'ing' },
      { from: 'ing', to: 'mono' },
      { from: 'mono', to: 'pg' },
      { from: 'ing', to: 'tasks', label: '/api/tasks' },
      { from: 'ing', to: 'usersvc', label: '/api/users' },
      { from: 'tasks', to: 'usersvc', label: 'REST' },
      { from: 'tasks', to: 'tasksdb' },
      { from: 'usersvc', to: 'usersdb' },
      { from: 'tasks', to: 'sb', label: 'event', dashed: true },
      { from: 'sb', to: 'notify', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Monolith',
      tag: 'problem',
      title: 'One big API is getting crowded',
      body:
        'So far TaskBoard’s API is a **monolith**: one program that does everything. Tasks, user accounts and emails all live in `taskboard-api`, with one shared database. As the team grows, everyone edits the same code. One slow email bug can slow down saving tasks. Every small change means redeploying the whole thing.',
      analogy: 'Imagine one restaurant kitchen making pizza, sushi and desserts. When the dessert oven breaks, the whole kitchen grinds to a halt.',
      deeper:
        'The monolith is one Deployment (`taskboard-api`, 3 replicas), one Service, one Helm release, one pipeline and one database. That is **simpler** and often the right start.\n\nPain appears with scale: many teams in one codebase, long CI runs, a deploy of any part redeploys all of it, and you can only scale everything together. Splitting should follow clear **bounded contexts** (tasks, users, notifications), not a fashion.',
      scene: {
        hide: ['tasks', 'usersvc', 'notify', 'tasksdb', 'usersdb', 'sb'],
        active: ['mono'],
        packets: [{ path: ['users', 'ing', 'mono', 'pg'], label: 'everything', tone: 'req' }],
        notes: [{ at: 'mono', text: 'tasks + users\n+ emails', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Split',
      tag: 'concept',
      title: 'Three services, one front door',
      body:
        'Now TaskBoard is split into three small services: `tasks-service`, `users-service` and `notify-service`. Each one is its own **Deployment** (a set of identical pods). Users still visit one address. The **Ingress** reads the web path and sends each request to the right service.',
      analogy: 'It’s like a food court. There’s one entrance, and signs send you to the pizza stall, the sushi stall or the drinks stall.',
      deeper:
        'Each service has its own Deployment and ClusterIP Service in namespace `taskboard`. One Ingress routes by path:\n\n- `/api/tasks` → `tasks-service:80`\n- `/api/users` → `users-service:80`\n- `/` → `taskboard-web:80`\n\n`notify-service` has no route at all; it’s internal only. For richer needs (auth, rate limits, header routing) use the **Gateway API** (`HTTPRoute`) or Application Gateway for Containers as the API gateway.',
      scene: {
        hide: ['mono', 'pg', 'tasksdb', 'usersdb', 'sb'],
        active: ['tasks', 'usersvc', 'notify'],
        hot: ['ing-tasks', 'ing-usersvc'],
        packets: [
          { path: ['users', 'ing', 'tasks'], label: 'GET /api/tasks', tone: 'req' },
          { path: ['users', 'ing', 'usersvc'], label: 'GET /api/users/me', tone: 'req', delay: 1.2 },
        ],
        zones: [{ label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 }],
      },
    },
    {
      label: 'DNS calls',
      tag: 'technique',
      title: 'Services call each other by name',
      body:
        'Sometimes one service needs another. To show who owns a task, `tasks-service` asks `users-service` for the user’s name. It doesn’t need an address that might change. It just calls the service by name: `http://users-service`. The cluster’s built-in **DNS** (its phone book) finds the right pods.',
      analogy: 'It’s like a stall in the food court shouting “Drinks stall, one lemonade!” It doesn’t need to know which worker is on shift there.',
      deeper:
        'CoreDNS resolves `users-service` (same namespace) or the full name `users-service.taskboard.svc.cluster.local` to the Service’s ClusterIP; kube-proxy / Cilium load-balances to ready pods.\n\nCalls are synchronous **REST** (`GET /users/7`), so add timeouts (e.g. 2 s), retries with backoff, and a circuit breaker. Avoid long chains of sync calls: availability multiplies (three services at 99.9% each ≈ 99.7%). Pass the `traceparent` header so traces span services.',
      scene: {
        hide: ['mono', 'pg', 'tasksdb', 'usersdb', 'sb'],
        active: ['tasks', 'usersvc'],
        hot: ['tasks-usersvc'],
        packets: [
          { path: ['tasks', 'usersvc'], label: 'GET /users/7', tone: 'req' },
          { path: ['usersvc', 'tasks'], label: '{ name: "Asha" }', tone: 'res', delay: 1.3 },
        ],
        notes: [{ at: 'usersvc', text: 'users-service.taskboard\n.svc.cluster.local', tone: 'ctrl', pos: 'right' }],
        zones: [{ label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 }],
      },
    },
    {
      label: 'Own DB',
      tag: 'concept',
      title: 'Each service owns its own data',
      body:
        'Each service keeps its own **database**. `tasks-service` owns the tasks DB. `users-service` owns the users DB. No service reads another’s tables directly. If it needs that data, it asks the owner through its API. That way, one team can change its tables without breaking the others.',
      analogy: 'Each stall has its own fridge. The pizza stall never digs through the sushi fridge; it asks the sushi stall if it needs something.',
      deeper:
        'On one **Azure Database for PostgreSQL – Flexible Server** you can host separate databases (`tasks`, `users`) with separate roles, or use separate servers for strong isolation and independent scaling. Each service has its own migrations folder and its own Key Vault secret.\n\nThe cost: no cross-service joins or transactions. Use API composition for reads, and **sagas** / the **outbox pattern** (write the event in the same DB transaction, then publish) for consistency across services.',
      callout: { kind: 'key', text: 'Shared database = hidden coupling. A service owns its data and shares it only through its API or events.' },
      scene: {
        hide: ['mono', 'pg', 'sb'],
        active: ['tasksdb', 'usersdb'],
        hot: ['tasks-tasksdb', 'usersvc-usersdb'],
        packets: [
          { path: ['tasks', 'tasksdb'], label: 'tasks', tone: 'data' },
          { path: ['usersvc', 'usersdb'], label: 'users', tone: 'data', delay: 0.6 },
        ],
        zones: [
          { label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 },
          { label: 'Flexible Server', x: 560, y: 45, w: 165, h: 250, tone: 'data' },
        ],
      },
    },
    {
      label: 'Events',
      tag: 'technique',
      title: 'Events: “a task was completed!”',
      body:
        'When a user ticks off a task, `tasks-service` doesn’t send the email itself. It drops a message, “task completed”, into a **queue** called `task-events` in Azure Service Bus. `notify-service` picks it up and sends the email. If email is slow or down, ticking tasks still works. Messages just wait in line.',
      analogy: 'It’s like pinning an order slip on the food court noticeboard. The drinks stall picks it up when it’s ready, and the pizza stall keeps cooking.',
      deeper:
        '`tasks-service` publishes `{ type: "task.completed", taskId: 42, userId: 7 }` with `@azure/service-bus`, authenticating via Workload Identity (role **Azure Service Bus Data Sender**). `notify-service` receives with peek-lock, completes on success, and failures go to the **dead-letter queue** after max delivery count.\n\nDelivery is at-least-once, so consumers must be **idempotent** (dedupe on message id). Use a **topic** with subscriptions if several services need the same event. KEDA scales `notify-service` on queue length.',
      scene: {
        hide: ['mono', 'pg'],
        active: ['sb', 'notify'],
        hot: ['tasks-sb', 'sb-notify'],
        packets: [
          { path: ['tasks', 'sb'], label: 'task.completed', tone: 'data' },
          { path: ['sb', 'notify'], label: 'send email', tone: 'data', delay: 1.6 },
        ],
        zones: [
          { label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 },
          { label: 'Flexible Server', x: 560, y: 45, w: 165, h: 250, tone: 'data' },
        ],
      },
    },
    {
      label: 'Pipelines',
      tag: 'technique',
      title: 'Each service ships on its own',
      body:
        'Every service has its own **pipeline**, its own image and its own **Helm release** (its own install of a packaged app). Fix a typo in an email? Only `notify-service` is rebuilt and redeployed. The tasks and users teams don’t even notice. Small teams can ship many times a day without waiting for each other.',
      analogy: 'Each stall can change its menu or open late without asking the whole food court to close.',
      deeper:
        'In the monorepo, path filters trigger only the right workflow: `on: push: paths: [services/notify/**]`. Each produces `notify-service:<sha>` in ACR and updates its own values file. Argo CD has one `Application` per service (or an ApplicationSet), each a separate Helm release: `helm list -n taskboard` shows `tasks`, `users`, `notify`.\n\nKeep a shared chart library for common bits (probes, HPA, labels). Version APIs and events so services stay **independently deployable**, and add contract tests.',
      scene: {
        hide: ['mono', 'pg', 'tasksdb'],
        active: ['tasks', 'usersvc', 'notify'],
        tables: [
          {
            title: 'One release per service',
            cols: ['Service', 'Image', 'Release'],
            rows: [
              ['tasks', 'tasks-service:9b1e4d2', 'tasks'],
              ['users', 'users-service:3f2a1c9', 'users'],
              ['notify', 'notify-service:7c0aa51', 'notify'],
            ],
            hi: [2],
            corner: 'tr',
          },
        ],
        zones: [{ label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 }],
      },
    },
    {
      label: 'Mesh',
      tag: 'concept',
      title: 'A service mesh: a helper next to each pod',
      body:
        'With many services talking, you want every call to be safe and measured. A **service mesh** adds a tiny helper next to each pod. The helpers lock every call with encryption, retry failed calls, and count how calls are going. AKS offers one as an add-on, based on **Istio**. Nice to have, but it adds work.',
      analogy: 'It’s like giving every stall a runner who carries orders in locked boxes, notes the time of every delivery and tries again if a stall doesn’t answer.',
      deeper:
        'The **Istio-based service mesh add-on** for AKS (`az aks mesh enable`) injects Envoy sidecars (label the namespace with the revision, e.g. `istio.io/rev=asm-1-24`). You get **mTLS** between services, traffic splitting for canaries (`VirtualService` weights), retries/timeouts, and per-call metrics and traces without code changes.\n\nCosts: extra CPU/memory per pod, more moving parts and upgrades. Many teams start with NetworkPolicies plus app-level retries, and add a mesh when they truly need mTLS or fine traffic control.',
      callout: { kind: 'tip', text: 'Don’t start with a mesh. Add one when you have many services and a clear need.' },
      scene: {
        hide: ['mono', 'pg'],
        hot: ['ing-tasks', 'ing-usersvc', 'tasks-usersvc', 'tasks-sb', 'sb-notify'],
        active: ['tasks', 'usersvc', 'notify'],
        notes: [{ at: 'tasks', text: 'mTLS · retries\nmetrics on every call', tone: 'ctrl', pos: 'right' }],
        zones: [
          { label: 'AKS · Istio mesh', x: 150, y: 45, w: 270, h: 370, tone: 'ctrl' },
          { label: 'Flexible Server', x: 560, y: 45, w: 165, h: 250, tone: 'data' },
        ],
      },
    },
    {
      label: 'Compare',
      tag: 'tradeoff',
      title: 'Monolith vs microservices: which one?',
      body:
        'Microservices are not always better. The monolith had one thing to build, deploy and watch. Now there are three of everything, plus a queue and network calls that can fail. For a small team, a monolith is often the smart choice. Split only when the pain of one big app is real.',
      analogy: 'A food court suits a busy mall. For a small village, one good restaurant is easier to run.',
      deeper:
        'Microservices trade code complexity for **operational** complexity: distributed tracing, network failures, eventual consistency, versioned contracts, more pipelines and dashboards.\n\nA good middle path is a **modular monolith**: clear module boundaries in one deployable, extracting a service (often the async part, like notifications) when a module needs independent scaling or release speed. Conway’s law: your service boundaries will mirror your team boundaries.',
      scene: {
        hide: ['tasksdb', 'mono', 'pg'],
        tables: [
          {
            title: 'How it’s deployed',
            cols: ['', 'Monolith', 'Microservices'],
            rows: [
              ['Deployments', '1', '3'],
              ['Pipelines', '1', '3'],
              ['Helm releases', '1', '3'],
              ['Databases', '1 shared', '1 each'],
              ['Talk via', 'function calls', 'REST + events'],
            ],
            corner: 'tr',
          },
        ],
        zones: [{ label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Three services, three Deployments, one **Ingress** in front.\n- Services call each other by **name**, using the cluster’s DNS.\n- Each service owns its **own database**.\n- Events go through **Service Bus** to `notify-service`.\n- Separate pipelines and Helm releases. A mesh is optional. A monolith is simpler.',
      deeper:
        '- Path-based Ingress (or Gateway API `HTTPRoute`) → ClusterIP Services.\n- CoreDNS names: `users-service.taskboard.svc.cluster.local`; timeouts, retries, circuit breakers.\n- Database per service on Flexible Server; sagas/outbox for cross-service consistency.\n- Service Bus queue `task-events`, at-least-once, idempotent consumers, DLQ, KEDA scaling.\n- One pipeline, image and Helm release per service; Istio add-on for mTLS and traffic control.',
      scene: {
        hide: ['mono', 'pg'],
        active: ['ing', 'tasks', 'usersvc', 'notify', 'sb', 'tasksdb', 'usersdb'],
        zones: [
          { label: 'AKS · namespace taskboard', x: 150, y: 45, w: 270, h: 370 },
          { label: 'Flexible Server', x: 560, y: 45, w: 165, h: 250, tone: 'data' },
        ],
      },
    },
  ],
  devNotes: [
    'Draw service boundaries around business capabilities (tasks, users, notifications), not technical layers.',
    'Give each service its own database user and Key Vault secret; block cross-service DB access with NetworkPolicies and DB roles.',
    'Every sync call needs a timeout, bounded retries with jitter and a fallback; propagate `traceparent` everywhere.',
    'Make event consumers idempotent and monitor the dead-letter queue; at-least-once delivery means duplicates will happen.',
    'Use path filters so each service’s pipeline runs only when its code changes, and keep shared Helm templates in a library chart.',
  ],
  interview: [
    {
      q: 'How do microservices discover and call each other in Kubernetes?',
      a: 'Each service is exposed by a Kubernetes Service with a stable ClusterIP and DNS name via CoreDNS, e.g. `users-service.taskboard.svc.cluster.local`. Callers use that name; kube-proxy or the CNI load-balances to ready pod endpoints. No external registry is needed. A service mesh can add mTLS, retries and traffic splitting on top of the same names.',
    },
    {
      q: 'Why “database per service”, and how do you keep data consistent?',
      a: 'It keeps services decoupled: each can change its schema, scale and deploy independently, and no one depends on another’s tables. The trade-off is no cross-service transactions or joins. You use API composition or read models for queries, and sagas with the outbox pattern for multi-step workflows, accepting eventual consistency.',
    },
    {
      q: 'When would you use a queue like Service Bus instead of a REST call between services?',
      a: 'When the caller doesn’t need an immediate answer and the work can happen later: sending emails, generating reports, fan-out to several consumers. A queue decouples availability (the producer works if the consumer is down), smooths spikes, and allows retries and dead-lettering. REST fits queries needing a response now. Queues imply at-least-once delivery, so consumers must be idempotent.',
    },
    {
      q: 'What does a service mesh like Istio give you, and what does it cost?',
      a: 'It injects sidecar proxies that provide mutual TLS between services, fine-grained traffic management (weighted canaries, retries, timeouts, fault injection), and uniform metrics and traces without app changes. The costs are extra CPU and memory per pod, added latency, more components to upgrade and debug, and a learning curve. On AKS the Istio add-on reduces the upgrade burden.',
    },
  ],
  pitfalls: [
    'A “distributed monolith”: services that share a database or must be deployed together.',
    'Long chains of synchronous calls, where one slow service takes everything down.',
    'Splitting too early, before boundaries are clear, and paying microservice costs for a small app.',
    'Forgetting idempotency, so a redelivered event sends the same email twice.',
  ],
};

/* ───────────────────────── Lesson: Troubleshooting (topology + symptom table) ───────────────────────── */
const SYMPTOMS: string[][] = [
  ['ImagePullBackOff', 'wrong tag / no AcrPull'],
  ['CrashLoopBackOff', 'app crashes: config, DB'],
  ['Running, not Ready', 'readiness probe fails'],
  ['502 / 504', 'no ready pods / timeout'],
  ['Pending', 'no room on nodes'],
];

const troubleshooting: Lesson = {
  id: 'dv-troubleshooting',
  title: 'When Deploys Go Wrong',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Learn the five most common ways a TaskBoard deploy breaks on AKS, what each one means, and the commands that find the cause fast.',
  bigIdea: 'Troubleshooting is like being a doctor: read the symptom, ask the right questions, run the right test, and only then treat the cause.',
  learn: [
    'What ImagePullBackOff and CrashLoopBackOff mean',
    'Why a pod can run but not be Ready',
    'What 502/504 errors and Pending pods tell you',
    'The toolkit: `kubectl get/describe/logs/events`',
    'How to roll back with `kubectl rollout undo` and `helm history`',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dev', kind: 'laptop', x: 80, y: 100, label: 'You', sub: 'kubectl · helm', info: 'Your terminal, connected with az aks get-credentials -g rg-taskboard-prod -n aks-taskboard.' },
      { id: 'k8s', kind: 'k8s', x: 240, y: 100, label: 'API server', sub: 'aks-taskboard', info: 'The cluster control plane. It stores events and the status of every pod.' },
      { id: 'acr', kind: 'registry', x: 400, y: 100, label: 'ACR', sub: 'taskboardacr', info: 'Where the node pulls taskboard-api images from.' },
      { id: 'mon', kind: 'monitor', x: 620, y: 100, label: 'Azure Monitor', info: 'Container Insights logs, Managed Prometheus metrics and App Insights traces.' },
      { id: 'users', kind: 'user', x: 80, y: 300, label: 'Users', info: 'They see the error first.' },
      { id: 'ing', kind: 'gateway', x: 240, y: 300, label: 'Ingress', sub: 'Gateway', info: 'Returns 502/503/504 when it can’t get a good answer from the pods behind it.' },
      { id: 'api', kind: 'pod', x: 400, y: 300, label: 'taskboard-api', sub: '3f2a1c9', info: 'The new version that is misbehaving.' },
      { id: 'db', kind: 'db', x: 620, y: 300, label: 'taskboard-pg', sub: ':5432', info: 'Flexible Server, private access only.' },
    ],
    links: [
      { from: 'dev', to: 'k8s', label: 'kubectl' },
      { from: 'k8s', to: 'api', label: 'schedule' },
      { from: 'acr', to: 'api', label: 'pull', dashed: true },
      { from: 'users', to: 'ing' },
      { from: 'ing', to: 'api' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'mon', label: 'logs', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Uh-oh',
      tag: 'problem',
      title: 'The deploy finished, but TaskBoard is broken',
      body:
        'You shipped a new version. Minutes later, users see an error page. Don’t panic, and don’t guess. First, look. Ask the cluster how the pods are doing with `kubectl get pods`. The **status** column is a big clue. Each kind of trouble has its own name, like a doctor’s diagnosis.',
      analogy: 'A doctor doesn’t hand out medicine the moment you say “I feel bad”. First they take your temperature and ask questions.',
      deeper:
        '`az aks get-credentials -g rg-taskboard-prod -n aks-taskboard`\n`kubectl get pods -n taskboard -o wide`\n\nRead `STATUS`, `READY` (e.g. `0/1`) and `RESTARTS`. Then `kubectl get events -n taskboard --sort-by=.lastTimestamp` for the cluster’s own story.\n\nFirst decide: is it **new** (correlates with the deploy → consider rolling back now and debugging later) or unrelated? Restoring service beats finding the root cause in the moment.',
      callout: { kind: 'tip', text: 'If users are hurting and the problem started with your deploy, roll back first. Investigate after.' },
      scene: {
        dim: ['mon'],
        packets: [
          { path: ['users', 'ing', 'api'], label: 'GET /api/tasks', tone: 'req' },
          { path: ['ing', 'users'], label: '502 Bad Gateway', tone: 'bad', delay: 2.4 },
          { path: ['dev', 'k8s'], label: 'kubectl get pods', tone: 'ctrl', delay: 3.6 },
        ],
      },
    },
    {
      label: 'ImagePull',
      tag: 'example',
      title: 'ImagePullBackOff: can’t fetch the image',
      body:
        '**ImagePullBackOff** means the node could not download the app’s image. Maybe the tag is wrong, like `3f2a1c9x` instead of `3f2a1c9`. Or AKS isn’t allowed to read from ACR. The pod never even starts. Kubernetes keeps retrying, waiting longer each time. That waiting is the “back-off”.',
      analogy: 'It’s like a delivery driver sent to collect box “3f2a1c9x” from the warehouse. There’s no such box, or the driver has no pass for the gate.',
      deeper:
        '`kubectl describe pod taskboard-api-7d9c-abcde -n taskboard` → Events: `Failed to pull image "taskboardacr.azurecr.io/taskboard-api:3f2a1c9x": not found` or `401 Unauthorized`.\n\nFixes:\n\n- Wrong tag: check `az acr repository show-tags -n taskboardacr --repository taskboard-api`, fix the Helm value.\n- Auth: `az aks check-acr -g rg-taskboard-prod -n aks-taskboard --acr taskboardacr.azurecr.io`, then `az aks update --attach-acr taskboardacr` (grants `AcrPull` to the kubelet identity).\n- Private ACR: check private endpoint DNS.',
      scene: {
        hide: ['mon'],
        active: ['acr', 'api'],
        hot: ['acr-api'],
        packets: [{ path: ['acr', 'api'], label: 'pull api:3f2a1c9x', tone: 'bad', lost: true }],
        tables: [{ title: 'Symptom → likely cause', cols: ['Symptom', 'Likely cause'], rows: SYMPTOMS.slice(0, 1), hi: [0], corner: 'tr' }],
      },
    },
    {
      label: 'CrashLoop',
      tag: 'example',
      title: 'CrashLoopBackOff: starts, then falls over',
      body:
        '**CrashLoopBackOff** means the image downloaded fine, but the app crashes right after starting. Kubernetes restarts it, it crashes again, and again. Common reasons: a missing setting, like `DATABASE_URL`, or the app can’t reach the database. The app’s own **logs** usually say why.',
      analogy: 'It’s like a car that starts, then stalls straight away, every time you turn the key. You need to look under the bonnet, not just keep turning the key.',
      deeper:
        '`kubectl logs deploy/taskboard-api -n taskboard --previous` shows the crashed container’s output, e.g. `Error: connect ETIMEDOUT 10.20.3.4:5432` or `DATABASE_URL is not defined`.\n\nCheck: the ConfigMap `taskboard-config` and Key Vault mount (`kubectl describe pod` → `FailedMount` from the CSI driver?), NetworkPolicy and NSG rules for 5432, private DNS for `taskboard-pg.postgres.database.azure.com`. Also `Last State: Terminated, Reason: OOMKilled` means the memory limit is too low; exit code 137 confirms it.',
      scene: {
        hide: ['mon'],
        active: ['api', 'db'],
        hot: ['api-db'],
        packets: [{ path: ['api', 'db'], label: 'connect :5432', tone: 'bad', lost: true }],
        notes: [{ at: 'api', text: 'RESTARTS: 7', tone: 'bad', pos: 'bottom' }],
        tables: [{ title: 'Symptom → likely cause', cols: ['Symptom', 'Likely cause'], rows: SYMPTOMS.slice(0, 2), hi: [1], corner: 'tr' }],
      },
    },
    {
      label: 'Not Ready',
      tag: 'example',
      title: 'Running, but not Ready',
      body:
        'Sometimes the pod is **Running** but shows `0/1` Ready. Kubernetes asks each pod “are you ready?” by calling `/healthz`. That check is the **readiness probe**. If the answer is bad, the pod gets no visitors. It’s a safety net: unready pods never get real traffic. But if none are ready, users get errors.',
      analogy: 'It’s like a shop that’s unlocked but has its “Closed” sign up. The lights are on, but nobody is sent in until the sign flips.',
      deeper:
        '`kubectl describe pod …` → `Readiness probe failed: HTTP probe failed with statuscode: 500` (or `connection refused` if the app listens on the wrong port, e.g. 8080 instead of 3000).\n\nCheck the probe config: `readinessProbe: { httpGet: { path: /healthz, port: 3000 }, initialDelaySeconds: 5, periodSeconds: 10 }`. Is `/healthz` failing because a dependency check is too strict or slow? A failing **liveness** probe instead causes restarts, often wrongly, so keep liveness simple. `kubectl get endpointslices -n taskboard` shows no ready endpoints.',
      scene: {
        hide: ['mon'],
        active: ['k8s', 'api'],
        hot: ['k8s-api'],
        packets: [
          { path: ['k8s', 'api'], label: 'GET /healthz', tone: 'ctrl' },
          { path: ['api', 'k8s'], label: '500', tone: 'bad', delay: 1.3 },
        ],
        notes: [{ at: 'api', text: 'READY 0/1', tone: 'bad', pos: 'bottom' }],
        tables: [{ title: 'Symptom → likely cause', cols: ['Symptom', 'Likely cause'], rows: SYMPTOMS.slice(0, 3), hi: [2], corner: 'tr' }],
      },
    },
    {
      label: '502 / 504',
      tag: 'example',
      title: '502 and 504 from the front door',
      body:
        'The ingress is TaskBoard’s front door. If it finds no healthy pod to pass the request to, it answers **502 Bad Gateway** or **503**. If a pod takes too long to reply, it gives up and sends **504 Gateway Timeout**. So these errors point behind the door: at the pods, the Service or a slow database.',
      analogy: 'It’s like a receptionist saying “nobody in that department is answering” (502), or “I waited ages and gave up” (504).',
      deeper:
        '- **502/503**: no ready endpoints, the Service `selector` doesn’t match the pod labels, or `targetPort` is wrong (Service :80 → 3000). Check `kubectl get endpointslices -l kubernetes.io/service-name=taskboard-api -n taskboard`.\n- **504**: upstream too slow; default `proxy-read-timeout` is 60 s. Look for slow DB queries.\n\nIngress controller logs: `kubectl logs -n app-routing-system deploy/nginx` (legacy NGINX add-on) or the Gateway proxy pods (Gateway API) show `upstream prematurely closed` or `upstream timed out`.',
      scene: {
        hide: ['mon'],
        active: ['ing'],
        hot: ['ing-api'],
        packets: [
          { path: ['users', 'ing', 'api'], label: 'GET /api/tasks', tone: 'req', lost: true },
          { path: ['ing', 'users'], label: '504 Timeout', tone: 'bad', delay: 2.6 },
        ],
        tables: [{ title: 'Symptom → likely cause', cols: ['Symptom', 'Likely cause'], rows: SYMPTOMS.slice(0, 4), hi: [3], corner: 'tr' }],
      },
    },
    {
      label: 'Pending',
      tag: 'example',
      title: 'Pending: no room to run',
      body:
        'A **Pending** pod has not started at all. The cluster can’t find a node with enough free CPU or memory for it. Maybe the new version asks for much more memory. Or the node pool is already at its biggest size. The pod waits until room appears, or until you fix the request.',
      analogy: 'It’s like a guest waiting in the hotel lobby because every room is full. They’re not sick; there’s just no bed.',
      deeper:
        '`kubectl describe pod …` → `0/3 nodes are available: 3 Insufficient memory` or `node(s) didn’t match Pod’s node affinity/selector` or `had untolerated taint`.\n\nFixes: lower unrealistic `resources.requests` (did a values change set `memory: 8Gi`?), check the cluster autoscaler (`--max-count` reached? `kubectl get events -A | grep -i scale`), fix nodeSelectors, taints and tolerations, or a PVC that can’t bind. `kubectl top nodes` shows real usage.',
      scene: {
        hide: ['mon'],
        dim: ['users', 'ing'],
        active: ['k8s', 'api'],
        hot: ['k8s-api'],
        packets: [{ path: ['k8s', 'api'], label: 'schedule?', tone: 'ctrl', lost: true }],
        notes: [{ at: 'api', text: '0/3 nodes:\nInsufficient memory', tone: 'bad', pos: 'bottom' }],
        tables: [{ title: 'Symptom → likely cause', cols: ['Symptom', 'Likely cause'], rows: SYMPTOMS, hi: [4], corner: 'tr' }],
      },
    },
    {
      label: 'Toolkit',
      tag: 'technique',
      title: 'Your detective toolkit',
      body:
        'Four commands solve most mysteries. `get` shows the status of everything. `describe` tells the full story of one pod, with events at the bottom. `logs` shows what the app itself printed. `events` lists what the cluster did and when. Start wide with `get`, then zoom in.',
      analogy: 'A doctor’s kit: a thermometer for a quick check, a full examination, the patient’s own story, and the hospital’s record of what happened.',
      deeper:
        '- `kubectl get pods,svc,ingress -n taskboard` for an overview.\n- `kubectl describe pod <pod> -n taskboard` for spec, state, last termination and events.\n- `kubectl logs <pod> -c taskboard-api --previous -f` for app output (add `--since=15m`).\n- `kubectl get events -n taskboard --sort-by=.lastTimestamp` for scheduling, pulls, probe failures.\n- Extras: `kubectl exec -it <pod> -- sh`, `kubectl debug` (ephemeral container), `kubectl port-forward svc/taskboard-api 8080:80` to test past the ingress.',
      callout: { kind: 'key', text: 'Status → describe → logs → events. Look before you change anything.' },
      scene: {
        active: ['dev', 'k8s'],
        hot: ['dev-k8s'],
        packets: [
          { path: ['dev', 'k8s'], label: 'get', tone: 'ctrl' },
          { path: ['dev', 'k8s'], label: 'describe', tone: 'ctrl', delay: 0.8 },
          { path: ['dev', 'k8s', 'api'], label: 'logs', tone: 'ctrl', delay: 1.6 },
          { path: ['k8s', 'dev'], label: 'events', tone: 'res', delay: 3.4 },
        ],
        tables: [
          {
            title: 'Command → shows',
            cols: ['Command', 'Shows'],
            rows: [
              ['get', 'status, restarts'],
              ['describe', 'events, reasons'],
              ['logs', 'app errors'],
              ['events', 'cluster timeline'],
            ],
            corner: 'tr',
          },
        ],
        hide: ['mon'],
      },
    },
    {
      label: 'Roll back',
      tag: 'technique',
      title: 'Undo: go back to the last good version',
      body:
        'If the new version is bad, the fastest fix is often to go back. Kubernetes and Helm both remember earlier versions. One command returns TaskBoard to the version that worked, `v1.4.0`, in under a minute. Users are happy again, and you can find the real bug calmly.',
      analogy: 'It’s like a doctor stopping a new medicine that caused a rash and going back to the old one that worked, while they work out what went wrong.',
      deeper:
        '- `kubectl rollout status deploy/taskboard-api -n taskboard` waits for or reports a stuck rollout.\n- `kubectl rollout history deploy/taskboard-api -n taskboard`, then `kubectl rollout undo deploy/taskboard-api -n taskboard` (or `--to-revision=4`).\n- Helm: `helm history taskboard -n taskboard`, then `helm rollback taskboard 12 -n taskboard`. Use `helm upgrade --atomic` to auto-rollback failed upgrades.\n\nWith Argo CD, revert the values commit in git; a `kubectl` undo would be reverted by self-heal. Database migrations don’t roll back automatically, another reason to keep them backward compatible.',
      callout: { kind: 'warn', text: 'With GitOps, roll back in git. Otherwise Argo CD will put the bad version straight back.' },
      scene: {
        dim: ['mon'],
        active: ['api'],
        hot: ['dev-k8s', 'k8s-api'],
        packets: [{ path: ['dev', 'k8s', 'api'], label: 'rollout undo → v1.4.0', tone: 'ok' }],
        notes: [{ at: 'api', text: 'back on v1.4.0', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Monitor',
      tag: 'technique',
      title: 'Azure Monitor: the history book',
      body:
        '`kubectl` shows what’s happening now. But crashed pods are gone and their logs with them. **Azure Monitor** keeps the history. You can search logs from last night, see when errors started, and spot that they began right at the deploy. Then you know which change to blame.',
      analogy: 'It’s like the patient’s medical file. The doctor sees your temperature now, and the file shows when the fever began and what changed that day.',
      deeper:
        'KQL in Log Analytics:\n\n```kql\nKubePodInventory\n| where Namespace == "taskboard" and ContainerRestartCount > 0\n| summarize max(ContainerRestartCount) by Name\n\nContainerLogV2\n| where PodNamespace == "taskboard" and LogLevel == "error"\n| summarize count() by bin(TimeGenerated, 1m)\n```\n\nAdd deploy annotations to Grafana dashboards, use Application Insights **Failures** to group exceptions by type, and enable AKS diagnostic settings for control-plane logs (`kube-audit`). A blameless postmortem then records the cause and the fix, lowering MTTR next time.',
      scene: {
        active: ['mon'],
        hot: ['api-mon'],
        packets: [{ path: ['api', 'mon'], label: 'logs · metrics · traces', tone: 'data' }],
        notes: [{ at: 'mon', text: 'Errors began 14:02\n= deploy 3f2a1c9', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **ImagePullBackOff**: wrong tag, or AKS can’t read from ACR.\n- **CrashLoopBackOff**: the app crashes; read its logs.\n- **Not Ready**: the `/healthz` check fails. **502/504**: no healthy or fast pod.\n- **Pending**: no room on the nodes.\n- Use `get`, `describe`, `logs`, `events`; roll back first if users are hurting.',
      deeper:
        '- Pull errors: `describe` events, `az aks check-acr`, `--attach-acr`.\n- CrashLoop: `logs --previous`, config/secret mounts, DB reachability, OOMKilled (137).\n- Readiness: probe path/port, EndpointSlices; liveness should not depend on the DB.\n- 502/503 = no endpoints or selector/port mismatch; 504 = upstream timeout.\n- Pending: requests vs allocatable, autoscaler max, taints/affinity.\n- Rollback: `kubectl rollout undo`, `helm rollback`, or git revert with Argo CD; history in Azure Monitor (KQL).',
      scene: {
        active: ['dev', 'k8s', 'api'],
        tables: [{ title: 'Symptom → likely cause', cols: ['Symptom', 'Likely cause'], rows: SYMPTOMS, corner: 'tr' }],
        hide: ['mon'],
      },
    },
  ],
  devNotes: [
    'Alias the basics (`k=kubectl`, default namespace via `kubectl config set-context --current --namespace=taskboard`) and learn `-o wide`, `-o yaml` and `--previous`.',
    'Keep liveness probes trivial (process is alive); put dependency checks in readiness only, or a DB blip will restart every pod.',
    'Use `helm upgrade --atomic --wait --timeout 5m` or Argo Rollouts analysis so bad releases roll back automatically.',
    'Write runbooks for each symptom (pull errors, crash loops, 5xx spikes) and link them from the alerts.',
    'Annotate dashboards with deploy events; “what changed?” is the fastest path to the cause.',
  ],
  interview: [
    {
      q: 'A pod is in CrashLoopBackOff. How do you debug it?',
      a: 'Run `kubectl describe pod` to see the last state, exit code and events (OOMKilled/137, failed mounts). Then `kubectl logs <pod> --previous` to read the crashed container’s output. Common causes are missing config or secrets, bad command/args, failing DB connection, or a memory limit too low. If needed, run `kubectl debug` with a shell, or start the image locally with the same env.',
    },
    {
      q: 'What is the difference between liveness and readiness probes, and how can they cause outages?',
      a: 'Readiness decides whether a pod receives traffic; failing removes it from Service endpoints. Liveness decides whether the container is restarted. If liveness checks a dependency like PostgreSQL, a brief DB outage restarts every pod and turns a blip into a full outage. Slow-starting apps with aggressive liveness settings can crash-loop; use a startup probe for slow starts.',
    },
    {
      q: 'Users get 502 from the ingress after a deploy, but pods look Running. What do you check?',
      a: 'Check READY counts and EndpointSlices for the Service: if there are no ready endpoints, readiness is failing. Verify the Service selector matches the pod labels and `targetPort` matches the container port (3000). Then read the ingress controller logs for upstream errors, and test the Service directly with `kubectl port-forward` to separate ingress problems from app problems.',
    },
    {
      q: 'How do you roll back a bad release on AKS?',
      a: 'With plain Deployments: `kubectl rollout undo deploy/taskboard-api` (or `--to-revision`). With Helm: `helm history` then `helm rollback <release> <revision>`. With GitOps (Argo CD), revert the commit that changed the image tag so the desired state in git matches, otherwise self-heal reapplies the bad version. Database changes need to be backward compatible because they are not rolled back automatically.',
    },
  ],
  pitfalls: [
    'Restarting or deleting pods repeatedly instead of reading `describe` and `logs --previous`.',
    'Liveness probes that check the database, turning a DB hiccup into restarts everywhere.',
    'Rolling back with `kubectl` while Argo CD self-heal is on, so the bad version comes straight back.',
    'Using a mutable tag like `latest`, so you can’t tell which code is running or roll back reliably.',
  ],
};

const chapter: Chapter = {
  id: 'dv-journey',
  num: 12,
  title: 'The Full Journey',
  blurb: 'Put it all together: ship one TaskBoard feature end to end, run TaskBoard as microservices on AKS, and fix deploys when they go wrong.',
  lessons: [endToEnd, microservices, troubleshooting],
  quiz: [
    {
      q: 'In TaskBoard’s flow, what happens right after a pull request is merged into `main`?',
      options: [
        'The developer runs `kubectl apply` from their laptop',
        'The CD workflow builds `taskboard-api:<sha>` and pushes it to ACR',
        'Argo CD deletes the old database',
        'Users are moved to the new version immediately',
      ],
      answer: 1,
      explain: 'Merging to `main` triggers `cd.yml`, which builds the image tagged with the commit SHA and pushes it to `taskboardacr.azurecr.io`. Rollout happens later, through Argo CD.',
    },
    {
      q: 'Why does the migration Job adding `due_date` run before the new API pods start?',
      options: [
        'Because Jobs are faster than Deployments',
        'So the new version finds the column it needs, while the old version still works with it',
        'Because Kubernetes can’t run Jobs and Deployments at the same time',
        'To delete old tasks first',
      ],
      answer: 1,
      explain: 'A backward-compatible migration (a nullable column) is safe for the old pods and required by the new ones, so it runs first (expand → contract).',
    },
    {
      q: 'In the microservices version, how does `tasks-service` call `users-service` inside AKS?',
      options: [
        'Through the public Ingress URL',
        'By reading the users table directly',
        'By its Service DNS name, e.g. `http://users-service`',
        'By the pod’s IP address, hard-coded in config',
      ],
      answer: 2,
      explain: 'Kubernetes Services get stable DNS names via CoreDNS. Pod IPs change, and reading another service’s tables breaks database-per-service.',
    },
    {
      q: 'A user ticks off a task. Why does `tasks-service` put a message on the Service Bus queue `task-events` instead of calling `notify-service` directly?',
      options: [
        'So ticking tasks still works even if email is slow or down',
        'Because REST calls are not allowed in Kubernetes',
        'So the message is encrypted with TLS',
        'Because Service Bus is cheaper than a database',
      ],
      answer: 0,
      explain: 'The queue decouples the two services: the producer carries on, and messages wait until `notify-service` is ready. Consumers must be idempotent because delivery is at-least-once.',
    },
    {
      q: 'Your new pods show `ImagePullBackOff`. `describe` says `401 Unauthorized` from `taskboardacr.azurecr.io`. What is the likely fix?',
      options: [
        'Increase the memory limit',
        'Fix the readiness probe path',
        'Grant AKS pull access, e.g. `az aks update --attach-acr taskboardacr`',
        'Add another node to the pool',
      ],
      answer: 2,
      explain: '401 means the kubelet identity isn’t allowed to pull. Attaching the ACR grants it the `AcrPull` role. A “not found” error would point at a wrong tag instead.',
    },
    {
      q: 'Pods are Running but show `READY 0/1`, and the ingress returns 502. What is the most likely cause?',
      options: [
        'The image tag doesn’t exist',
        'The node pool is full',
        'Git push protection blocked the commit',
        'The readiness probe on `/healthz` is failing, so the Service has no ready endpoints',
      ],
      answer: 3,
      explain: 'Unready pods are removed from the Service’s endpoints, so the ingress has nowhere to send traffic and returns 502/503.',
    },
    {
      q: 'TaskBoard is deployed with Argo CD (self-heal on). The new release is bad. What is the right way to roll back?',
      options: [
        'Revert the git commit that bumped the image tag',
        'Run `kubectl rollout undo` and leave git as it is',
        'Delete the namespace',
        'Restart the ingress controller',
      ],
      answer: 0,
      explain: 'In GitOps, git is the source of truth. A manual `kubectl` undo would be reverted by self-heal, so revert in git and let Argo CD sync.',
    },
  ],
  terms: {
    SHA: { full: 'Secure Hash Algorithm', desc: 'Git names each commit with a SHA hash; its short form (e.g. 3f2a1c9) tags TaskBoard’s images.' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where code is reviewed and checks run.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change as it is pushed.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing tested changes to environments.' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes service.' },
    ACR: { full: 'Azure Container Registry', desc: 'Azure’s private registry for container images.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity layer on OAuth 2.0; lets pipelines log in to Azure with short-lived tokens instead of stored secrets.' },
    SBOM: { full: 'Software Bill of Materials', desc: 'A list of every component and library inside an image or app.' },
    REST: { full: 'Representational State Transfer', desc: 'A style of web API using HTTP verbs on resources, like GET /api/tasks.' },
    mTLS: { full: 'Mutual TLS', desc: 'TLS where both sides present certificates, so each service proves who it is.' },
    DLQ: { full: 'Dead-Letter Queue', desc: 'A side queue holding messages that could not be processed after several tries.' },
    DB: { full: 'Database', desc: 'Where an app stores its data; TaskBoard uses PostgreSQL.' },
    OOM: { full: 'Out Of Memory', desc: 'When a container uses more memory than its limit, the kernel kills it (OOMKilled, exit code 137).' },
    PVC: { full: 'PersistentVolumeClaim', desc: 'A pod’s request for durable storage in Kubernetes.' },
    PDB: { full: 'PodDisruptionBudget', desc: 'A Kubernetes rule that limits how many pods of an app can be taken down at once during maintenance.' },
    SLO: { full: 'Service Level Objective', desc: 'An internal reliability goal, e.g. 99.9% of requests succeed over 30 days.' },
    KQL: { full: 'Kusto Query Language', desc: 'The query language for Azure Monitor Log Analytics and Application Insights.' },
    KEDA: { full: 'Kubernetes Event-Driven Autoscaling', desc: 'Scales workloads on event sources such as queue length, including down to zero.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Kubernetes controller that changes the number of pods based on CPU, memory or custom metrics.' },
    MTTR: { full: 'Mean Time To Recovery', desc: 'The average time it takes to restore service after an incident.' },
    RED: { full: 'Rate, Errors, Duration', desc: 'A dashboard method for request-driven services.' },
    NSG: { full: 'Network Security Group', desc: 'Azure firewall rules attached to a subnet or network card.' },
  },
};

export default chapter;
