import type { Chapter, Lesson } from '../types';

const ciStages = ['Checkout', 'Install', 'Lint', 'Unit tests', 'Build image', 'Scan image', 'Push to ACR'];

/* ───────────────────────── Lesson: What is CI? (PipelineRun widget) ───────────────────────── */
const whatIsCi: Lesson = {
  id: 'dv-what-is-ci',
  title: 'What Is Continuous Integration?',
  minutes: 10,
  level: 'Beginner',
  summary: 'Continuous Integration means every change to TaskBoard is automatically built and tested the moment it is pushed, so problems are caught in minutes, not weeks.',
  bigIdea: 'CI is like a quality inspector on a car factory line who checks every single part the moment it arrives, instead of trying to fix a whole broken car at the end.',
  learn: [
    'Why mixing everyone’s code together late is painful',
    'What Continuous Integration (CI) means',
    'How every push or pull request starts an automatic build and test run',
    'Why fast feedback matters',
    'How a red (failed) build stops broken code from being merged',
  ],
  visual: { type: 'custom', widget: 'PipelineRun' },
  steps: [
    {
      label: 'Merge day',
      tag: 'problem',
      title: 'The scary “merge day”',
      body:
        'Three friends work on **TaskBoard**. Asha changes the task list. Ben changes the API. Chen changes the database. Each works alone for three weeks. Then they try to put their code together. Nothing fits! Names clash, tests break, and nobody knows whose change caused what. This painful moment is called **integration hell**.',
      analogy: 'Imagine three workers building parts of one car in separate garages for a month. On the last day they bolt it together and find the doors don’t fit the frame.',
      deeper:
        'Long-lived branches drift apart. When `feature/ui`, `feature/api` and `feature/db` finally merge into `main`, you get textual merge conflicts plus *semantic* conflicts: code that merges cleanly but breaks at runtime (for example, the API renamed `done` to `completed` while the web app still sends `done`).\n\nThe longer the gap between integrations, the bigger the diff, and the harder it is to find which change broke the build.',
      callout: { kind: 'key', text: 'The longer you wait to combine code, the more painful it gets.' },
      scene: { stages: ciStages, upTo: 0 },
    },
    {
      label: 'Integrate often',
      tag: 'concept',
      title: 'The fix: combine code little and often',
      body:
        '**Continuous Integration**, or **CI**, means everyone adds small changes to the shared code many times a day. Each small change is easy to check. If something breaks, you know it was the change you just made. Small and often beats big and rare.',
      analogy: 'It’s like the factory checking each part as it arrives on the line. A bad bolt is spotted right away, not after the whole car is built.',
      deeper:
        'CI is a practice first and a tool second. Developers merge small, short-lived branches (hours or a day or two) into `main` frequently. Each integration is verified by an automated build and test run.\n\nThis pairs naturally with **trunk-based development**: `main` is always releasable, features hide behind flags if they are unfinished, and pull requests stay small enough to review in minutes.',
      scene: { stages: ciStages, upTo: 1 },
    },
    {
      label: 'Trigger',
      tag: 'concept',
      title: 'Every push wakes up the robot',
      body:
        'When you **push** (send your code to GitHub) or open a **pull request** (ask to merge your change), a robot wakes up. It grabs a fresh copy of TaskBoard and starts working. Nobody has to press a button. This list of jobs the robot does is called a **pipeline** (a set of steps that run in order).',
      analogy: 'Think of a conveyor belt that starts by itself the moment a new part is dropped on it.',
      deeper:
        'In GitHub Actions, the trigger lives at the top of `.github/workflows/ci.yml`:\n\n`on: { push: { branches: [main] }, pull_request: {} }`\n\nGitHub sends the event to a **runner** (a fresh virtual machine), which runs the first stage: `actions/checkout@v4` clones the exact commit, for example `3f2a1c9`. In Azure DevOps the same idea is `trigger:` and `pr:` in `azure-pipelines.yml`.',
      scene: { stages: ciStages, upTo: 2 },
    },
    {
      label: 'Build & test',
      tag: 'technique',
      title: 'Install, check and test',
      body:
        'The robot installs the tools TaskBoard needs. Then it runs a **linter** (a spell-checker for code style). Next it runs the **unit tests** (tiny checks that each small piece works). For example, one test checks that adding a task with an empty title is refused. All of this happens on its own.',
      analogy: 'It’s like each part on the line passing through a set of gauges: is it the right size, the right shape, does it turn smoothly?',
      deeper:
        'Typical commands for `taskboard-api`:\n\n- `npm ci` installs the exact versions from `package-lock.json` (reproducible, unlike `npm install`).\n- `npm run lint` runs ESLint.\n- `npm test` runs Jest/Vitest unit tests, such as `POST /api/tasks` rejecting `{ title: "" }` with `400`.\n\nAny command exiting with a non-zero code fails the step, and the stage turns red.',
      scene: { stages: ciStages, upTo: 4 },
    },
    {
      label: 'Package',
      tag: 'technique',
      title: 'Wrap it up as an image',
      body:
        'If the tests pass, the robot packs TaskBoard into an **image** (a sealed box holding the app and everything it needs). It scans the box for known security holes. Then it stores it in **ACR**, our private shelf for images in Azure. Every image gets a name tag from the commit, like `3f2a1c9`.',
      analogy: 'A finished, inspected part gets boxed, labelled with a batch number and put on the warehouse shelf, ready for delivery.',
      deeper:
        'The tail of the CI pipeline:\n\n`docker build -t taskboardacr.azurecr.io/taskboard-api:3f2a1c9 ./api`\n`trivy image --exit-code 1 --severity CRITICAL,HIGH …`\n`docker push taskboardacr.azurecr.io/taskboard-api:3f2a1c9`\n\nTagging by commit SHA makes every image traceable back to exactly one commit. CI ends here; deploying is the job of CD (chapter 8).',
      scene: { stages: ciStages, upTo: 7 },
    },
    {
      label: 'Fast feedback',
      tag: 'concept',
      title: 'Fast answers keep you moving',
      body:
        'The best CI tells you “pass” or “fail” within about **10 minutes**. That way you still remember what you changed. If it takes an hour, you have moved on, and fixing it is slower. So teams keep the quick checks first and make slow ones run side by side.',
      analogy: 'A teacher who marks your homework the same day helps more than one who returns it a month later, after you’ve forgotten the lesson.',
      deeper:
        'Order stages fail-fast: lint (seconds) before unit tests (a minute) before image build (a few minutes). Speed tricks:\n\n- cache `~/.npm` and Docker layers,\n- run `web` and `api` jobs in parallel,\n- split tests across runners (a `matrix` or sharding),\n- only build what changed with `paths:` filters in a monorepo.\n\nTrack pipeline duration as a team metric; slow CI quietly kills the habit of integrating often.',
      callout: { kind: 'tip', text: 'Put the fastest checks first. If the spelling check fails in 20 seconds, you don’t wait 8 minutes to find out.' },
      scene: { stages: ciStages, upTo: 3 },
    },
    {
      label: 'Red build',
      tag: 'example',
      title: 'Oops: a test fails',
      body:
        'Ben changes the API so a task’s `done` field is now called `completed`. He forgets the test. He pushes. The **unit tests** stage turns **red**. Every stage after it is skipped, so no broken image is built. Ben gets a message within minutes saying exactly which test failed.',
      analogy: 'The inspector spots a bent part and pulls it off the line. It never gets boxed or shipped.',
      deeper:
        'The log shows something like:\n\n`FAIL api/tasks.test.js › PATCH /api/tasks/:id marks a task done`\n`Expected: { done: true }  Received: { completed: true }`\n\nBecause the step exits non-zero, the job fails and later steps are skipped (unless marked `if: always()`, which is useful for uploading test reports). The commit status on GitHub becomes a red ✕.',
      scene: { stages: ciStages, failAt: 'Unit tests', upTo: 7 },
    },
    {
      label: 'Gate',
      tag: 'technique',
      title: 'A red build can’t be merged',
      body:
        'The team turns on a rule for the `main` branch: “no merging unless CI is green.” So Ben’s pull request shows a red ✕ and the **Merge** button is locked. He fixes the test, pushes again, and the robot runs again. Only a green ✓ unlocks the button.',
      analogy: 'It’s like a factory gate that only opens for parts with a green “passed inspection” sticker.',
      deeper:
        'On GitHub: *Settings → Rules → Rulesets* (or classic branch protection) for `main`: require a pull request, require status checks `ci / api` and `ci / web` to pass, and require the branch to be up to date. Azure DevOps uses a **build validation** branch policy.\n\nPair it with a rule that the team fixes a red `main` before anything else: “stop the line”.',
      callout: { kind: 'key', text: 'CI only protects you if a red build actually blocks the merge.' },
      scene: { stages: ciStages, failAt: 'Unit tests', upTo: 4, tool: 'github' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Combining code late causes **integration hell**.\n- **CI** = combine small changes often, and check each one automatically.\n- Every push or pull request starts the **pipeline**.\n- Quick answers (about 10 minutes) keep you moving.\n- A **red** build blocks the merge until it is fixed.',
      deeper:
        '- CI = frequent integration into `main` + an automated build and test on every push/PR.\n- The TaskBoard CI pipeline: checkout → `npm ci` → lint → unit tests → `docker build` → Trivy scan → push to ACR tagged with the commit SHA.\n- Fail fast, cache aggressively, parallelise.\n- Required status checks turn CI from advice into a gate.',
      scene: { stages: ciStages, upTo: 7, tool: 'github' },
    },
  ],
  devNotes: [
    'Make the pipeline reproducible: `npm ci` with a committed lockfile, pinned base images, and pinned action versions (`actions/checkout@v4`, or a full commit SHA for third-party actions).',
    'Run the same commands locally as in CI (`npm run lint && npm test`), ideally through one script or `make` target, so “works on my machine” matches the runner.',
    'Required status checks plus “require branch up to date” (or a merge queue) stop two green PRs from producing a red `main` together.',
    'Treat flaky tests as bugs: quarantine and fix them, because a team that reruns red builds “until green” stops trusting CI.',
  ],
  interview: [
    {
      q: 'What is Continuous Integration, and what problem does it solve?',
      a: 'CI is the practice of merging small changes into the shared mainline frequently, with every change verified by an automated build and test run. It solves integration hell: long-lived branches drifting apart and producing large, risky merges. Because each change is small and checked within minutes, a failure points to a specific commit and is cheap to fix. The tooling (GitHub Actions, Azure Pipelines) only enforces a habit the team must already have.',
    },
    {
      q: 'Your CI takes 45 minutes. How would you speed it up?',
      a: 'Measure first: find the slowest jobs. Then cache dependencies and Docker layers, run independent jobs in parallel (web and api), shard the test suite across runners, and use path filters so a change in `/web` doesn’t rebuild the API. Move slow end-to-end suites to a later stage or a nightly run, keeping a quick smoke set on PRs. Bigger runners or self-hosted runners with warm caches also help.',
    },
    {
      q: 'What is the difference between CI, Continuous Delivery and Continuous Deployment?',
      a: '**CI** builds and tests every change and produces a versioned artifact (for TaskBoard, an image in ACR). **Continuous Delivery** keeps that artifact always deployable, with production releases triggered by a human approval. **Continuous Deployment** removes the manual step: every change that passes all checks goes to production automatically. All three depend on a trustworthy automated test suite.',
    },
  ],
  pitfalls: [
    'Running CI but allowing merges on red: the pipeline becomes decoration.',
    'Calling it CI while working on branches that live for weeks; the tool runs, but integration is still late.',
    'Letting the pipeline grow slow and flaky until developers bypass it or rerun it blindly.',
  ],
};

/* ───────────────────────── Lesson: Anatomy of a pipeline (topology) ───────────────────────── */
const pipelineAnatomy: Lesson = {
  id: 'dv-pipeline-anatomy',
  title: 'Anatomy of a CI Pipeline',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Triggers, jobs, steps, runners, caches, artifacts and secrets: the building blocks of TaskBoard’s `ci.yml`, one piece at a time.',
  bigIdea: 'A pipeline file is like a recipe card for a restaurant kitchen: it says when to start cooking, which cooks do which dishes, which steps they follow, and which locked pantry they may open.',
  learn: [
    'What starts a pipeline: push, pull request, schedule or a button',
    'How a pipeline is split into stages, jobs and steps',
    'What runners are, and GitHub-hosted versus self-hosted ones',
    'How caching and artifacts save time and pass results along',
    'How secrets and OIDC let the pipeline reach Azure safely',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dev', kind: 'laptop', x: 80, y: 220, label: 'Developer', sub: 'git push', info: 'A developer pushes a commit or opens a pull request on the taskboard repo.' },
      { id: 'repo', kind: 'git', x: 210, y: 220, label: 'GitHub repo', sub: 'taskboard', info: 'The monorepo: /web, /api, /db/migrations, /helm/taskboard and /.github/workflows.' },
      { id: 'wf', kind: 'pipeline', x: 350, y: 220, label: 'ci.yml', sub: 'workflow', info: 'The workflow file in .github/workflows/ci.yml: triggers, jobs and steps.' },
      { id: 'gh', kind: 'server', x: 500, y: 120, label: 'Hosted runner', sub: 'ubuntu-latest', info: 'A fresh VM provided by GitHub for every job, thrown away afterwards.' },
      { id: 'sh', kind: 'vm', x: 500, y: 330, label: 'Self-hosted', sub: 'runner in VNet', info: 'A runner you operate yourself, e.g. a VM or AKS pod inside vnet-taskboard.' },
      { id: 'cache', kind: 'disk', x: 670, y: 60, label: 'Cache', sub: '~/.npm', info: 'Saved dependency folders keyed by a hash of package-lock.json.' },
      { id: 'art', kind: 'file', x: 670, y: 170, label: 'Artifacts', sub: 'test reports', info: 'Files a job uploads so later jobs or people can download them.' },
      { id: 'idp', kind: 'cert', x: 670, y: 280, label: 'Entra ID', sub: 'OIDC trust', info: 'Microsoft Entra ID trusts GitHub’s OIDC token and hands back a short-lived Azure token.' },
      { id: 'acr', kind: 'registry', x: 670, y: 390, label: 'ACR', sub: 'taskboardacr', info: 'taskboardacr.azurecr.io, where finished images are pushed.' },
    ],
    links: [
      { from: 'dev', to: 'repo' },
      { from: 'repo', to: 'wf' },
      { from: 'wf', to: 'gh' },
      { from: 'wf', to: 'sh', dashed: true },
      { from: 'gh', to: 'cache' },
      { from: 'gh', to: 'art' },
      { from: 'gh', to: 'idp' },
      { from: 'gh', to: 'acr' },
      { from: 'sh', to: 'acr', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Recipe',
      tag: 'problem',
      title: 'The robot needs a recipe',
      body:
        'CI needs to know exactly what to do with TaskBoard. When should it start? What should it run? On which computer? That is all written in one small text file in the repo: `.github/workflows/ci.yml`. It is written in **YAML** (a simple format of names, colons and indents). Let’s read it piece by piece.',
      analogy: 'Think of a recipe card pinned up in a restaurant kitchen. It tells the cooks when to start, what to cook, and in which order.',
      deeper:
        'A GitHub Actions **workflow** is a YAML file under `.github/workflows/`. Its top-level keys are:\n\n- `name:` the display name\n- `on:` triggers\n- `permissions:` what the job’s token may do\n- `jobs:` one or more jobs, each with `runs-on:` and `steps:`\n\nBecause it lives in the repo, the pipeline is versioned, reviewed in PRs and branched with the code (**pipeline as code**).',
      scene: {
        active: ['wf'],
        hide: ['gh', 'sh', 'cache', 'art', 'idp', 'acr'],
        notes: [{ at: 'wf', text: '.github/workflows/ci.yml', pos: 'bottom' }],
      },
    },
    {
      label: 'Triggers',
      tag: 'concept',
      title: 'Triggers: what starts the run',
      body:
        'A **trigger** is the event that starts the pipeline. TaskBoard’s CI starts on a **push** to `main` and on every **pull request**. It also runs every night on a **schedule**, to catch new security problems. And there is a **manual** button for when you just want to run it again.',
      analogy: 'It’s like a kitchen that starts cooking when an order arrives, when the clock says it’s time to prep breakfast, or when the chef shouts “go!”.',
      deeper:
        '```yaml\non:\n  push: { branches: [main] }\n  pull_request: { branches: [main] }\n  schedule: [{ cron: \'0 2 * * *\' }]\n  workflow_dispatch: {}\n```\n\nIn a monorepo add `paths:` filters (e.g. `api/**`) so a docs change doesn’t rebuild everything. Azure DevOps uses `trigger:`, `pr:` and `schedules:`.',
      scene: {
        active: ['dev', 'repo', 'wf'],
        hide: ['gh', 'sh', 'cache', 'art', 'idp', 'acr'],
        hot: ['dev-repo', 'repo-wf'],
        packets: [{ path: ['dev', 'repo', 'wf'], label: 'push 3f2a1c9', tone: 'req' }],
        tables: [
          {
            title: 'Triggers',
            cols: ['Event', 'When'],
            rows: [
              ['push', 'commit lands on main'],
              ['pull_request', 'PR opened or updated'],
              ['schedule', 'nightly 02:00 (cron)'],
              ['workflow_dispatch', 'manual “Run” button'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Jobs & steps',
      tag: 'concept',
      title: 'Stages, jobs and steps',
      body:
        'The pipeline is split into boxes inside boxes. A **job** is a group of work done on one computer, like “test the API.” Each job has **steps** (single commands, like “run the tests”). Some tools also group jobs into **stages**. Jobs can run side by side, or wait for another job to finish first.',
      analogy: 'In the kitchen, each cook is a job: one makes the soup, one bakes the bread. Each cook follows numbered steps on the recipe. Dessert waits until the main course is done.',
      deeper:
        'TaskBoard’s `ci.yml` has three jobs:\n\n- `web`: install, lint, test, build the React app\n- `api`: install, lint, unit + integration tests\n- `image`: `needs: [web, api]`, then build, scan and push both images\n\n`web` and `api` run in **parallel**; `needs:` makes `image` wait. Every job gets a fresh runner, so jobs share files only through artifacts or caches. Azure Pipelines nests them as `stages → jobs → steps`.',
      scene: {
        active: ['wf'],
        hide: ['sh', 'cache', 'art', 'idp', 'acr'],
        notes: [{ at: 'wf', text: 'jobs: web, api\n→ image (needs both)', pos: 'bottom' }],
        tables: [
          {
            title: 'Job “api” steps',
            cols: ['#', 'Step'],
            rows: [
              ['1', 'actions/checkout@v4'],
              ['2', 'actions/setup-node@v4'],
              ['3', 'npm ci'],
              ['4', 'npm run lint'],
              ['5', 'npm test'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Runners',
      tag: 'concept',
      title: 'Runners: the computers that do the work',
      body:
        'A **runner** (or **agent**) is the computer that actually runs a job. GitHub can lend you a fresh one for every job, then throw it away. Or you can run your own, called **self-hosted**. TaskBoard uses GitHub’s runners for normal checks, and a self-hosted one inside its private Azure network for jobs that must reach private things.',
      analogy: 'You can hire a temporary cook for each shift, who brings clean pans every time. Or you can keep your own cook, who knows your kitchen but whose station you must keep clean.',
      deeper:
        '- **GitHub-hosted** (`runs-on: ubuntu-latest`): clean VM per job, zero maintenance, billed per minute; no access to private networks unless you use Azure private networking for hosted runners.\n- **Self-hosted** (`runs-on: [self-hosted, linux]`): a VM, or autoscaling pods on AKS via Actions Runner Controller. Reaches `vnet-taskboard` resources, keeps warm caches, but you patch and secure it.\n\nNever attach self-hosted runners to **public** repos: a fork’s PR could run code on your machine.',
      callout: { kind: 'warn', text: 'A self-hosted runner runs whatever code is in the pipeline. Keep it for private repos you trust.' },
      scene: {
        active: ['gh', 'sh'],
        hide: ['cache', 'art', 'idp', 'acr'],
        hot: ['wf-gh', 'wf-sh'],
        packets: [
          { path: ['wf', 'gh'], label: 'job: api', tone: 'ctrl' },
          { path: ['wf', 'sh'], label: 'job: migrate check', tone: 'ctrl', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Checkout',
      tag: 'technique',
      title: 'Step one: get the code',
      body:
        'A new runner is empty. So the first step always copies TaskBoard’s code onto it. This is called **checkout**. Next, it installs the right version of Node.js. Then it installs the libraries TaskBoard uses, exactly as listed in a lock file, so every run uses the same versions.',
      analogy: 'A new cook arrives to an empty station. First they fetch the ingredients from the store room, exactly as listed on the shopping list.',
      deeper:
        '```yaml\n- uses: actions/checkout@v4\n- uses: actions/setup-node@v4\n  with: { node-version: 22, cache: npm, cache-dependency-path: api/package-lock.json }\n- run: npm ci\n  working-directory: api\n```\n\n`uses:` runs a reusable **action** from the Marketplace; `run:` runs a shell command. Pin third-party actions to a version tag or, better, a full commit SHA, so a compromised tag can’t change your pipeline.',
      scene: {
        active: ['gh'],
        hide: ['sh', 'cache', 'art', 'idp', 'acr'],
        hot: ['repo-wf', 'wf-gh'],
        packets: [{ path: ['repo', 'wf', 'gh'], label: 'checkout 3f2a1c9', tone: 'data' }],
        notes: [{ at: 'gh', text: 'setup-node 22\nnpm ci', pos: 'bottom' }],
      },
    },
    {
      label: 'Cache',
      tag: 'technique',
      title: 'Caching: don’t download twice',
      body:
        'Downloading all of TaskBoard’s libraries takes time. So the pipeline saves them in a **cache** (a stored copy kept for next time). On the next run, if the library list hasn’t changed, the runner grabs the saved copy. Installing drops from a minute to a few seconds.',
      analogy: 'It’s like keeping chopped onions in the fridge from yesterday. If today’s recipe needs the same onions, you skip the chopping.',
      deeper:
        'A cache is keyed by a hash of the lockfile:\n\n`key: npm-${{ hashFiles(\'api/package-lock.json\') }}`\n\nSame lockfile → **cache hit**, restore `~/.npm`. Changed lockfile → **miss**, install and save a new entry. Docker layers can be cached too (`docker/build-push-action` with `cache-from: type=gha`).\n\nCaches are a speed-up only: the build must still work when the cache is empty.',
      scene: {
        active: ['gh', 'cache'],
        hide: ['sh', 'art', 'idp', 'acr'],
        hot: ['gh-cache'],
        packets: [
          { path: ['gh', 'cache'], label: 'key npm-a91f…', tone: 'req' },
          { path: ['cache', 'gh'], label: 'cache hit', tone: 'ok', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Artifacts',
      tag: 'technique',
      title: 'Artifacts: files you keep',
      body:
        'When a runner finishes, everything on it is thrown away. But some results are worth keeping. An **artifact** is a file a job saves, like a test report or the built website files. Later jobs can pick it up, and people can download it to see what happened.',
      analogy: 'It’s like a cook putting the finished sauce in a labelled tub on the pass, so the next cook can use it after the first one goes home.',
      deeper:
        '```yaml\n- uses: actions/upload-artifact@v4\n  if: always()\n  with: { name: api-test-report, path: api/reports/junit.xml }\n```\n\nThe `image` job can `actions/download-artifact@v4` the built `web/dist` folder instead of rebuilding it. Artifacts are for **outputs** of this run (reports, coverage, build output); caches are for **inputs** reused across runs (dependencies). The image itself is a special artifact, stored in ACR rather than in GitHub.',
      callout: { kind: 'tip', text: 'Cache = speed-up for next time. Artifact = a result you want to keep from this run.' },
      scene: {
        active: ['gh', 'art'],
        hide: ['sh', 'idp', 'acr'],
        hot: ['gh-art'],
        packets: [{ path: ['gh', 'art'], label: 'junit.xml', tone: 'data' }],
      },
    },
    {
      label: 'Secrets & OIDC',
      tag: 'technique',
      title: 'Getting into Azure without a password',
      body:
        'To store the image in ACR, the pipeline must prove who it is to Azure. Saving a password in GitHub is risky, because passwords can leak. Instead, TaskBoard uses **OIDC** (a way to swap a signed ID badge for a short-lived pass). GitHub hands the runner a badge. Azure checks it and gives a pass that expires in about an hour.',
      analogy: 'Instead of giving each cook a copy of the pantry key, the manager checks their staff badge at the door and hands them a visitor pass that stops working after the shift.',
      deeper:
        'Set up a **federated credential** on an Entra ID app (or user-assigned managed identity) trusting `repo:org/taskboard:ref:refs/heads/main`, and grant it `AcrPush` on the registry.\n\n```yaml\npermissions: { id-token: write, contents: read }\n- uses: azure/login@v2\n  with: { client-id: ${{ vars.AZURE_CLIENT_ID }}, tenant-id: …, subscription-id: … }\n- run: az acr login -n taskboardacr\n```\n\nNo client secret is stored. Anything that must stay secret goes in **encrypted secrets**, which are masked as `***` in logs.',
      callout: { kind: 'key', text: 'Best secret = no secret. OIDC gives the pipeline short-lived passes instead of saved passwords.' },
      scene: {
        active: ['gh', 'idp', 'acr'],
        hide: ['sh'],
        hot: ['gh-idp', 'gh-acr'],
        packets: [
          { path: ['gh', 'idp'], label: 'OIDC token', tone: 'ctrl' },
          { path: ['idp', 'gh'], label: 'Azure token (1 h)', tone: 'ok', delay: 1.3 },
          { path: ['gh', 'acr'], label: 'push :3f2a1c9', tone: 'data', delay: 2.7 },
        ],
      },
    },
    {
      label: 'Whole file',
      tag: 'example',
      title: 'TaskBoard’s ci.yml, all together',
      body:
        'Now you can read the whole recipe. **When:** on push, pull request, nightly or by hand. **Who:** GitHub’s runners. **What:** check out, install, check style, test, build the image, scan it and push it. **Keys:** a short-lived pass from Azure. Every piece has its own job, and together they keep TaskBoard safe.',
      analogy: 'The full recipe card: when to start, which cook does what, the steps in order, and how to get into the pantry.',
      deeper:
        'Condensed `ci.yml`:\n\n```yaml\nname: ci\non: { push: { branches: [main] }, pull_request: {} }\npermissions: { contents: read, id-token: write }\njobs:\n  api: { runs-on: ubuntu-latest, steps: [checkout, setup-node, npm ci, lint, test] }\n  web: { runs-on: ubuntu-latest, steps: [checkout, setup-node, npm ci, lint, test, build] }\n  image:\n    needs: [api, web]\n    if: github.ref == \'refs/heads/main\'\n    steps: [checkout, azure/login, docker build, trivy, docker push]\n```\n\nThe `if:` means PRs are tested but only `main` pushes images.',
      scene: {
        active: ['repo', 'wf', 'gh', 'cache', 'art', 'idp', 'acr'],
        dim: ['sh'],
        packets: [
          { path: ['dev', 'repo', 'wf', 'gh'], label: 'commit', tone: 'req' },
          { path: ['gh', 'acr'], label: 'image', tone: 'ok', delay: 3.4 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Triggers** start the run: push, pull request, schedule or a button.\n- A pipeline has **jobs**, and jobs have **steps**.\n- **Runners** do the work: GitHub’s or your own.\n- **Caches** save time; **artifacts** keep results.\n- **OIDC** gets into Azure without saved passwords.',
      deeper:
        '- `on:` push / pull_request / schedule / workflow_dispatch, with `paths:` filters for the monorepo.\n- Stages → jobs (parallel unless `needs:`) → steps (`uses:` actions or `run:` commands).\n- GitHub-hosted runners are ephemeral; self-hosted ones reach private networks but must be hardened.\n- Cache inputs (keyed on lockfile hash), upload outputs as artifacts.\n- `id-token: write` + `azure/login` with a federated credential; least-privilege `permissions:`.',
      scene: { active: ['dev', 'repo', 'wf', 'gh', 'sh', 'cache', 'art', 'idp', 'acr'] },
    },
  ],
  devNotes: [
    'Set `permissions:` explicitly at the top of every workflow (`contents: read` by default) and grant extra scopes like `id-token: write` only to the jobs that need them.',
    'Pin third-party actions to a full commit SHA and let Dependabot bump them; tags can be moved by a compromised maintainer.',
    'Use `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }` so a new push cancels the outdated run on the same branch.',
    'Extract repeated logic into **reusable workflows** (`workflow_call`) or composite actions; in Azure DevOps use templates.',
    'Prefer OIDC federated credentials over stored service-principal secrets; scope the federated subject to a branch or environment.',
  ],
  interview: [
    {
      q: 'Explain the difference between a cache and an artifact in GitHub Actions.',
      a: 'A **cache** stores inputs reused across runs, such as `~/.npm` or Docker layers, keyed by a hash like the lockfile; it is best-effort and may be evicted, so builds must work without it. An **artifact** stores outputs of a specific run, such as test reports, coverage or a built `dist` folder, so later jobs in the same run or humans can download them. Images go to a registry like ACR rather than artifacts.',
    },
    {
      q: 'How does OIDC authentication from GitHub Actions to Azure work, and why is it better than a client secret?',
      a: 'The job requests a signed JWT from GitHub’s OIDC provider (needs `id-token: write`). `azure/login` presents it to Entra ID, which checks it against a federated credential whose issuer, audience and subject (e.g. `repo:org/taskboard:environment:prod`) must match, then issues a short-lived Azure access token. No long-lived secret exists to leak or rotate, and the trust can be limited to one repo and branch or environment.',
    },
    {
      q: 'When would you choose a self-hosted runner over a GitHub-hosted one?',
      a: 'When jobs must reach private resources (a database or API inside a VNet), need special hardware or OS images, need large warm caches, or when per-minute costs at high volume justify running your own. The cost is operational: patching, scaling (e.g. Actions Runner Controller on AKS), and security isolation. Use ephemeral self-hosted runners so no state leaks between jobs, and never use them for public repos.',
    },
  ],
  pitfalls: [
    'Leaving the default token with write permissions to everything; a compromised step can then push code or create releases.',
    'Running `pull_request_target` with a checkout of the PR’s code: it gives untrusted fork code access to secrets.',
    'Echoing secrets or writing them to files that get uploaded as artifacts; masking only hides exact matches in the log.',
    'Treating the cache as reliable storage and failing when it is evicted.',
  ],
};

/* ───────────────────────── Lesson: Testing & quality gates (topology) ───────────────────────── */
const testingGates: Lesson = {
  id: 'dv-testing-quality-gates',
  title: 'Testing & Quality Gates',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Unit, integration and end-to-end tests, linting, coverage, code analysis and security scans: the checkpoints TaskBoard must pass before its image is allowed into ACR.',
  bigIdea: 'Quality gates are like the checkpoints at an airport: ID check, bag scanner, metal detector. Fail any one and you don’t get on the plane.',
  learn: [
    'The test pyramid: many unit tests, fewer integration tests, a few end-to-end tests',
    'How to test the API against a real PostgreSQL database in CI',
    'What linting, code coverage and SonarQube check',
    'How security scans (SAST, dependency scans, Trivy, SBOM) find weak spots',
    'How a quality gate fails the build on purpose',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'code', kind: 'code', x: 80, y: 110, label: 'Commit', sub: '3f2a1c9', info: 'The change being checked.' },
      { id: 'lint', kind: 'test', x: 220, y: 110, label: 'Lint', sub: 'ESLint', info: 'Style and simple bug checks, in seconds.' },
      { id: 'unit', kind: 'test', x: 360, y: 110, label: 'Unit tests', sub: 'Jest / Vitest', info: 'Hundreds of tiny, fast tests of single functions.' },
      { id: 'integ', kind: 'test', x: 500, y: 110, label: 'Integration', sub: 'API + DB', info: 'The API tested against a real Postgres database.' },
      { id: 'pg', kind: 'db', x: 500, y: 230, label: 'postgres:16', sub: 'service container', info: 'A throwaway PostgreSQL started next to the job just for the tests.' },
      { id: 'e2e', kind: 'browser', x: 660, y: 110, label: 'End-to-end', sub: 'Playwright', info: 'A real browser clicks through TaskBoard: add a task, tick it off.' },
      { id: 'sonar', kind: 'monitor', x: 660, y: 350, label: 'SonarQube', sub: 'quality gate', info: 'Static analysis: bugs, code smells, coverage on new code, security hotspots.' },
      { id: 'img', kind: 'image', x: 500, y: 350, label: 'Build image', sub: 'taskboard-api', info: 'docker build of the API image.' },
      { id: 'scan', kind: 'firewall', x: 360, y: 350, label: 'Trivy scan', sub: 'CVEs', info: 'Scans OS packages and npm libraries in the image for known vulnerabilities.' },
      { id: 'sbom', kind: 'file', x: 220, y: 350, label: 'SBOM', sub: 'CycloneDX', info: 'A list of every component inside the image.' },
      { id: 'acr', kind: 'registry', x: 80, y: 350, label: 'ACR', sub: 'taskboardacr', info: 'Only images that pass every gate are pushed here.' },
    ],
    links: [
      { from: 'code', to: 'lint' },
      { from: 'lint', to: 'unit' },
      { from: 'unit', to: 'integ' },
      { from: 'integ', to: 'pg', dashed: true },
      { from: 'integ', to: 'e2e' },
      { from: 'e2e', to: 'sonar' },
      { from: 'sonar', to: 'img' },
      { from: 'img', to: 'scan' },
      { from: 'scan', to: 'sbom' },
      { from: 'sbom', to: 'acr' },
    ],
  },
  steps: [
    {
      label: 'Trust',
      tag: 'problem',
      title: 'Green only means something if the checks are good',
      body:
        'A pipeline that only checks “does it build?” will happily ship a TaskBoard that loses your tasks. A green tick is only worth as much as the tests behind it. So CI needs several kinds of checks, each catching a different kind of mistake. Let’s walk through them in order.',
      analogy: 'An airport that only checks you have a ticket would let anything onto the plane. Real airports have several checkpoints, each looking for something different.',
      deeper:
        'Different defects need different detectors:\n\n- logic bugs → unit tests\n- broken SQL or wrong config → integration tests\n- broken user flows → end-to-end tests\n- risky code patterns → static analysis\n- vulnerable dependencies → dependency and image scanning\n\nEach detector becomes a **quality gate**: a check whose failure stops the pipeline.',
      scene: {
        active: ['code'],
        dim: ['lint', 'unit', 'integ', 'pg', 'e2e', 'sonar', 'img', 'scan', 'sbom', 'acr'],
        notes: [{ at: 'code', text: 'Is this safe to ship?', pos: 'bottom' }],
      },
    },
    {
      label: 'Pyramid',
      tag: 'concept',
      title: 'The test pyramid',
      body:
        'Tests come in three sizes. **Unit tests** check one tiny piece, take milliseconds, and you write hundreds. **Integration tests** check that pieces work together, like the API and the database. **End-to-end tests** click through the real app like a user. They are slow and fragile, so you write only a few. Many small at the bottom, few big at the top.',
      analogy: 'It’s like checking a car: test every bolt (unit), test the engine with its fuel pump (integration), then take a short test drive (end-to-end).',
      deeper:
        'The pyramid balances confidence, speed and cost. A healthy TaskBoard ratio might be ~300 unit tests (under 30 s), ~40 integration tests (1–2 min) and ~8 end-to-end journeys (3–5 min).\n\nAn inverted pyramid (mostly E2E) gives slow, flaky pipelines and failures that are hard to locate. Some teams prefer the “testing trophy”, weighting integration tests most; the principle is the same: push checks to the cheapest level that catches the bug.',
      scene: {
        active: ['unit', 'integ', 'e2e'],
        hide: ['sonar', 'img', 'scan', 'sbom', 'acr'],
        tables: [
          {
            title: 'TaskBoard test pyramid',
            cols: ['Level', 'Count', 'Time'],
            rows: [
              ['End-to-end', '~8', '3–5 min'],
              ['Integration', '~40', '1–2 min'],
              ['Unit', '~300', '< 30 s'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Lint & unit',
      tag: 'technique',
      title: 'Lint and unit tests go first',
      body:
        'First, the **linter** reads the code without running it. It spots typos, unused variables and messy style. Then the **unit tests** run. One checks that a task title can’t be empty. Another checks that ticking a task sets `done` to true. These are so fast that they always run first.',
      analogy: 'At the airport, the quick ID check comes before the slow bag scanner. No point scanning bags for someone without a passport.',
      deeper:
        '`npm run lint` (ESLint, plus `tsc --noEmit` if TypeScript) and `npm test -- --coverage`.\n\nA unit test mocks the database layer:\n\n`expect(validateTask({ title: "" })).toEqual({ ok: false })`\n\nThey run in parallel per file and need no network. Prettier formatting can be checked with `prettier --check .` so style debates never reach code review.',
      scene: {
        active: ['lint', 'unit'],
        hide: ['sonar', 'img', 'scan', 'sbom', 'acr'],
        hot: ['code-lint', 'lint-unit'],
        packets: [{ path: ['code', 'lint', 'unit'], label: '312 passed', tone: 'ok' }],
      },
    },
    {
      label: 'Real DB',
      tag: 'technique',
      title: 'Integration tests with a real database',
      body:
        'Some bugs only show up when the API talks to a real database. Maybe the SQL has a typo. So CI starts a fresh **PostgreSQL 16** just for this job, as a **service container** (a helper box that runs next to the tests). The migrations create the `tasks` table. The tests add and tick tasks for real. Then it is thrown away.',
      analogy: 'It’s like testing an engine on a real test bench with real fuel, not just looking at the drawing.',
      deeper:
        '```yaml\nservices:\n  db:\n    image: postgres:16\n    env: { POSTGRES_USER: taskboard, POSTGRES_PASSWORD: test, POSTGRES_DB: taskboard }\n    ports: [\'5432:5432\']\n    options: --health-cmd pg_isready\n```\n\nThen `npx node-pg-migrate up` runs `001_create_tasks.sql`, and tests hit `DATABASE_URL=postgres://taskboard:****@localhost:5432/taskboard`. This also proves the migrations themselves work. Testcontainers is an alternative that starts containers from test code.',
      callout: { kind: 'tip', text: 'A fake database can hide real bugs. A throwaway real one is cheap in CI.' },
      scene: {
        active: ['integ', 'pg'],
        hide: ['sonar', 'img', 'scan', 'sbom', 'acr'],
        hot: ['integ-pg'],
        packets: [
          { path: ['integ', 'pg'], label: 'INSERT INTO tasks', tone: 'req' },
          { path: ['pg', 'integ'], label: 'id = 1', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'End-to-end',
      tag: 'technique',
      title: 'A robot user clicks through TaskBoard',
      body:
        'Now a robot opens a real browser. It visits TaskBoard, types “Buy milk”, clicks **Add** and ticks the box. Then it checks that the task shows as done. This is an **end-to-end test**: it checks the whole trip, from the screen to the database and back. It is slow, so TaskBoard has only a few.',
      analogy: 'It’s the short test drive at the end: does the whole car actually drive, steer and stop?',
      deeper:
        'Run the stack with `docker compose up -d` (web, api, db), then Playwright:\n\n```js\nawait page.goto(\'http://localhost\');\nawait page.getByPlaceholder(\'New task\').fill(\'Buy milk\');\nawait page.getByRole(\'button\', { name: \'Add\' }).click();\nawait expect(page.getByText(\'Buy milk\')).toBeVisible();\n```\n\nKeep E2E to critical journeys, use stable selectors (roles, test ids), and upload traces/screenshots as artifacts on failure.',
      scene: {
        active: ['e2e'],
        hide: ['sonar', 'img', 'scan', 'sbom', 'acr'],
        hot: ['integ-e2e'],
        packets: [{ path: ['unit', 'integ', 'e2e'], label: '8 journeys ✓', tone: 'ok' }],
      },
    },
    {
      label: 'Analysis',
      tag: 'concept',
      title: 'Coverage and SonarQube',
      body:
        '**Code coverage** tells you how much of TaskBoard’s code the tests actually ran, say 82%. **SonarQube** reads the code looking for likely bugs, messy parts and risky patterns. This is **SAST** (checking code for security holes without running it). Its **quality gate** says: new code needs at least 80% coverage and no new serious problems.',
      analogy: 'It’s like an inspector reading the car’s blueprints for weak spots, and checking how many parts were actually tested.',
      deeper:
        'Upload `coverage/lcov.info` and run the scanner (`sonarsource/sonarqube-scan-action`, or SonarCloud for SaaS). A typical gate on **new code**: coverage ≥ 80%, duplication ≤ 3%, reliability and security rating A, all hotspots reviewed. The action can fail the job when the gate fails.\n\nAlternatives for SAST: GitHub CodeQL (`github/codeql-action`), Semgrep. Coverage is a floor, not a goal: 100% coverage with weak assertions proves little.',
      scene: {
        active: ['sonar'],
        hide: ['img', 'scan', 'sbom', 'acr'],
        hot: ['e2e-sonar'],
        packets: [{ path: ['e2e', 'sonar'], label: 'lcov 82%', tone: 'data' }],
        notes: [{ at: 'sonar', text: 'Gate: new code ≥ 80%\nno new criticals', pos: 'left', tone: 'ok' }],
      },
    },
    {
      label: 'Scans',
      tag: 'technique',
      title: 'Scanning for known security holes',
      body:
        'TaskBoard uses hundreds of libraries written by other people. Some have known security holes, each listed with a **CVE** number (an ID for a known weakness). A **dependency scan** checks the library list. After the image is built, **Trivy** scans the whole box, including the base system. An **SBOM** (a list of every ingredient in the image) is saved too.',
      analogy: 'It’s like the bag scanner at the airport, checking every item against a list of banned things, plus keeping a packing list of everything in the bag.',
      deeper:
        '- Dependencies: `npm audit --audit-level=high`, Dependabot alerts, or GitHub dependency review on PRs.\n- Image: `trivy image --severity CRITICAL,HIGH --exit-code 1 --ignore-unfixed taskboardacr.azurecr.io/taskboard-api:3f2a1c9`\n- SBOM: `trivy image --format cyclonedx -o sbom.json …` (or Syft), attached to the image as an attestation.\n\n**DAST** (attacking the running app, e.g. OWASP ZAP) usually runs later against staging.',
      scene: {
        active: ['img', 'scan', 'sbom'],
        hide: ['acr'],
        hot: ['sonar-img', 'img-scan', 'scan-sbom'],
        packets: [{ path: ['sonar', 'img', 'scan', 'sbom'], label: 'taskboard-api:3f2a1c9', tone: 'data' }],
      },
    },
    {
      label: 'Gate fails',
      tag: 'example',
      title: 'The scanner says no',
      body:
        'One day Trivy finds a **critical** security hole in an old library inside the TaskBoard image. The gate fails on purpose. The image is **not** pushed to ACR, so it can never reach users. The team updates the library, pushes again, and the scan comes back clean. Only then does the image get through.',
      analogy: 'The scanner beeps at a banned item. The bag doesn’t board the plane until it’s removed.',
      deeper:
        '`trivy … --exit-code 1` returns non-zero when it finds CRITICAL/HIGH vulnerabilities, so the step and job fail and the push step never runs.\n\n```text\ntaskboard-api:3f2a1c9 (debian 12)\nTotal: 1 (CRITICAL: 1)\n│ libexpat1 │ CVE-2024-45491 │ CRITICAL │ fixed in 2.5.0-1+deb12u1 │\n```\n\nFix by bumping the base image (`node:22-slim`) or the npm package. Accept a risk only via a reviewed `.trivyignore` entry with an expiry date.',
      callout: { kind: 'key', text: 'A quality gate is a check that is allowed to stop the line. That’s the whole point.' },
      scene: {
        active: ['scan'],
        hot: ['img-scan'],
        packets: [{ path: ['img', 'scan', 'sbom', 'acr'], label: 'CRITICAL CVE', tone: 'bad', lost: true }],
        notes: [{ at: 'scan', text: 'exit code 1\nimage blocked', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'All green',
      tag: 'example',
      title: 'Every gate passed: into ACR',
      body:
        'After the fix, the commit passes every checkpoint: lint, unit, integration, end-to-end, SonarQube and the scan. Now, and only now, the image `taskboard-api:3f2a1c9` is pushed into **ACR** with its ingredient list attached. It is ready for the next part of the journey: delivery.',
      analogy: 'Every checkpoint passed, boarding pass stamped. The passenger walks onto the plane.',
      deeper:
        'Order gates by cost: cheap and fast first, expensive last. Push only from `main` after all required jobs succeed, and attach evidence to the image: the SBOM, a build provenance attestation (`actions/attest-build-provenance`), and optionally a signature (Notation or cosign). Later, admission policies on AKS can refuse images without them.',
      scene: {
        active: ['acr'],
        hot: ['code-lint', 'lint-unit', 'unit-integ', 'integ-e2e', 'e2e-sonar', 'sonar-img', 'img-scan', 'scan-sbom', 'sbom-acr'],
        packets: [{ path: ['img', 'scan', 'sbom', 'acr'], label: 'push + SBOM', tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Many **unit** tests, fewer **integration** tests, a few **end-to-end** tests.\n- Integration tests use a real, throwaway PostgreSQL.\n- **Coverage** and **SonarQube** check how well the code is tested and written.\n- **Scans** look for known security holes; the **SBOM** lists every ingredient.\n- A failed **gate** stops the image from reaching ACR.',
      deeper:
        '- Pyramid: fast, isolated unit tests; integration with `services: postgres:16` + migrations; a few Playwright journeys.\n- ESLint/Prettier, coverage thresholds on new code, SonarQube or CodeQL for SAST.\n- `npm audit`/Dependabot for dependencies, Trivy for images, CycloneDX SBOM; DAST against staging.\n- Gates fail with non-zero exit codes; required checks make them binding.',
      scene: { active: ['code', 'lint', 'unit', 'integ', 'pg', 'e2e', 'sonar', 'img', 'scan', 'sbom', 'acr'] },
    },
  ],
  devNotes: [
    'Test the migrations in CI on a real `postgres:16`; a migration that only fails in production is the classic Friday-night incident.',
    'Measure coverage on **new code** rather than the whole repo, so legacy code doesn’t block every PR and new code can’t lower the bar.',
    'Run Trivy with `--ignore-unfixed` on PRs to avoid noise, but rescan images in ACR nightly (or use Defender for Containers), because new CVEs appear for old images.',
    'Upload JUnit XML, coverage and Playwright traces as artifacts with `if: always()` so failures can be debugged without rerunning.',
  ],
  interview: [
    {
      q: 'Explain the test pyramid and why an inverted pyramid is a problem.',
      a: 'The pyramid has many fast, isolated unit tests at the base, fewer integration tests in the middle (real database, real HTTP) and a small number of end-to-end tests at the top. Lower tests are faster, cheaper and pinpoint failures. An inverted pyramid relies on slow, flaky browser tests: pipelines take long, failures are hard to locate, and teams start ignoring red builds.',
    },
    {
      q: 'What is the difference between SAST, DAST, SCA and image scanning?',
      a: '**SAST** analyses source code without running it (SonarQube, CodeQL). **DAST** attacks the running application from outside (OWASP ZAP) and finds issues like missing headers or injection. **SCA** (dependency scanning) checks third-party libraries against CVE databases (`npm audit`, Dependabot). **Image scanning** (Trivy, Defender) inspects the built container, including OS packages from the base image. A mature pipeline uses all of them at different stages.',
    },
    {
      q: 'How would you run integration tests against PostgreSQL in GitHub Actions?',
      a: 'Declare a `services:` container with `image: postgres:16`, set user, password and database env vars, map port 5432 and add a `pg_isready` health check so steps wait for readiness. Run the migrations (`node-pg-migrate up` or Flyway), then the tests with `DATABASE_URL` pointing at `localhost:5432`. Each job gets a clean database, which also proves the migrations apply from scratch.',
    },
  ],
  pitfalls: [
    'Chasing 100% coverage with assertion-free tests: the number goes up while confidence doesn’t.',
    'Mocking the database everywhere, so SQL errors and migration problems only show up in production.',
    'Scanning once at build time and never again; an image that was clean last month may have critical CVEs today.',
    'Making scanners advisory only (`continue-on-error: true`) “for now”, and never turning them back into gates.',
  ],
};

/* ───────────────────────── Lesson: CI tools compared (topology) ───────────────────────── */
const toolsCompared: Lesson = {
  id: 'dv-ci-tools-compared',
  title: 'CI Tools Compared',
  minutes: 13,
  level: 'Intermediate',
  summary: 'GitHub Actions, Azure DevOps Pipelines, Jenkins and GitLab CI all do the same job for TaskBoard; they differ in where they live, who runs them and how they fit your team.',
  bigIdea: 'CI tools are like different delivery companies: they all carry the same parcel from the factory to the warehouse, but they differ in price, vans, tracking and who owns the depot.',
  learn: [
    'Where GitHub Actions fits, and why it is TaskBoard’s main tool',
    'What the Azure DevOps suite includes, and its YAML stages, environments and approvals',
    'Why Jenkins is self-hosted and plugin-based',
    'How GitLab CI fits when code lives in GitLab',
    'How to choose a tool for your team',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'repo', kind: 'git', x: 90, y: 220, label: 'taskboard repo', sub: 'same code', info: 'The same TaskBoard monorepo, built by four different tools.' },
      { id: 'gha', kind: 'pipeline', x: 330, y: 60, label: 'GitHub Actions', sub: 'ci.yml', info: 'Built into GitHub. Workflows in .github/workflows.' },
      { id: 'azdo', kind: 'pipeline', x: 330, y: 170, label: 'Azure Pipelines', sub: 'azure-pipelines.yml', info: 'Part of Azure DevOps: Repos, Boards, Pipelines, Artifacts, Test Plans.' },
      { id: 'jenk', kind: 'server', x: 330, y: 280, label: 'Jenkins', sub: 'Jenkinsfile', info: 'Open-source automation server you host yourself, extended by plugins.' },
      { id: 'glab', kind: 'pipeline', x: 330, y: 390, label: 'GitLab CI', sub: '.gitlab-ci.yml', info: 'Built into GitLab, with GitLab Runners.' },
      { id: 'acr', kind: 'registry', x: 600, y: 220, label: 'ACR', sub: 'taskboard-api:3f2a1c9', info: 'Whatever tool builds it, the result is the same image in the same registry.' },
    ],
    links: [
      { from: 'repo', to: 'gha' },
      { from: 'repo', to: 'azdo' },
      { from: 'repo', to: 'jenk' },
      { from: 'repo', to: 'glab' },
      { from: 'gha', to: 'acr' },
      { from: 'azdo', to: 'acr' },
      { from: 'jenk', to: 'acr' },
      { from: 'glab', to: 'acr' },
    ],
  },
  steps: [
    {
      label: 'Many tools',
      tag: 'problem',
      title: 'Four tools, one job',
      body:
        'There are many CI tools, and job adverts list them all. Don’t panic! They all do the same thing for TaskBoard: get the code, run the checks, build the image and put it in ACR. The ideas you learned (triggers, jobs, steps, runners) are the same in every tool. Only the file name and wording change.',
      analogy: 'Imagine four delivery companies. Different logos and vans, but every one picks up the parcel and drops it at the warehouse.',
      deeper:
        'All four model a pipeline as **code in the repo**, triggered by repo events, executed by **agents/runners**, producing artifacts. The concepts map almost one to one:\n\n- GitHub Actions: workflow → jobs → steps, runners\n- Azure Pipelines: pipeline → stages → jobs → steps, agents\n- Jenkins: pipeline → stages → steps, agents/nodes\n- GitLab CI: pipeline → stages → jobs, runners\n\nLearn one well and the others become a translation exercise.',
      scene: {
        active: ['gha', 'azdo', 'jenk', 'glab'],
        dim: ['acr'],
      },
    },
    {
      label: 'GitHub Actions',
      tag: 'concept',
      title: 'GitHub Actions: right next to the code',
      body:
        'TaskBoard’s code lives on GitHub, so **GitHub Actions** is the easy choice. It is built in, with nothing to install. The recipe is `ci.yml` in the repo. Thousands of ready-made building blocks, called **actions**, do common jobs like “set up Node” or “log in to Azure”. GitHub lends you the computers to run it.',
      analogy: 'It’s like the delivery van that belongs to the factory itself. It’s parked right at the door and ready to go.',
      deeper:
        '- Lives in `.github/workflows/*.yml`, triggered by any GitHub event (push, PR, issue, release).\n- Marketplace actions (`actions/checkout@v4`, `azure/login@v2`, `docker/build-push-action@v6`).\n- GitHub-hosted runners (Linux, Windows, macOS, larger and GPU sizes) or self-hosted / Actions Runner Controller.\n- Deployment `environments:` with required reviewers and environment secrets.\n\nStrengths: tight PR integration, huge ecosystem. Weaknesses: fewer built-in release-management and reporting features than Azure DevOps.',
      scene: {
        active: ['repo', 'gha', 'acr'],
        dim: ['azdo', 'jenk', 'glab'],
        hot: ['repo-gha', 'gha-acr'],
        packets: [{ path: ['repo', 'gha', 'acr'], label: 'image', tone: 'ok' }],
      },
    },
    {
      label: 'Azure DevOps',
      tag: 'concept',
      title: 'Azure DevOps: a whole toolbox',
      body:
        '**Azure DevOps** is Microsoft’s all-in-one kit. It has **Repos** (a home for code), **Boards** (a to-do board for the team’s work), **Pipelines** (the CI/CD robot), **Artifacts** (a shelf for packages) and **Test Plans**. Many big companies use it. Its Pipelines can build code stored on GitHub too.',
      analogy: 'It’s like a delivery company that also sells you the warehouse, the order book and the packing boxes, all under one roof.',
      deeper:
        'Azure DevOps Services is organised as **organisations → projects**. Pipelines use Microsoft-hosted agents (`vmImage: ubuntu-latest`) or self-hosted agent pools / Managed DevOps Pools, and connect to Azure through **service connections**, which support workload identity federation (OIDC), so no secret is stored.\n\nCommon in enterprises because of Boards traceability (work item ↔ commit ↔ build ↔ release), fine-grained permissions and auditing. Microsoft’s strategic investment is shifting to GitHub, but Azure DevOps remains fully supported.',
      scene: {
        active: ['azdo'],
        dim: ['gha', 'jenk', 'glab'],
        hot: ['repo-azdo'],
        tables: [
          {
            title: 'Azure DevOps services',
            cols: ['Service', 'What it does'],
            rows: [
              ['Repos', 'Git hosting, PR policies'],
              ['Boards', 'Work items, sprints'],
              ['Pipelines', 'CI/CD in YAML'],
              ['Artifacts', 'npm / NuGet feeds'],
              ['Test Plans', 'Manual test runs'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'AzDO YAML',
      tag: 'technique',
      title: 'Stages, environments and approvals',
      body:
        'In Azure Pipelines, TaskBoard’s recipe is `azure-pipelines.yml`. Work is grouped into **stages**, like “Build” and “Deploy”. A stage can point to an **environment** (a named place like “prod”). And an environment can need an **approval**: a real person must click “Approve” before the robot goes on. Big teams love this extra safety step.',
      analogy: 'It’s like a parcel that needs a manager’s signature before it leaves the depot for an important customer.',
      deeper:
        '```yaml\ntrigger: [main]\npool: { vmImage: ubuntu-latest }\nstages:\n- stage: Build\n  jobs:\n  - job: api\n    steps:\n    - script: cd api && npm ci && npm test\n    - task: Docker@2\n      inputs: { command: buildAndPush, containerRegistry: taskboardacr-conn, repository: taskboard-api }\n- stage: Deploy\n  jobs: [{ deployment: aks, environment: taskboard-prod }]\n```\n\n(The deployment job’s `strategy: runOnce` steps are omitted.) Approvals and checks (manual approval, business hours, branch control) are set on the `taskboard-prod` environment, not in the YAML, so developers can’t remove them.',
      callout: { kind: 'tip', text: 'Approvals live on the environment, outside the recipe file. So nobody can sneak past them by editing the YAML.' },
      scene: {
        active: ['azdo', 'acr'],
        dim: ['gha', 'jenk', 'glab'],
        hot: ['repo-azdo', 'azdo-acr'],
        packets: [{ path: ['repo', 'azdo', 'acr'], label: 'Docker@2 push', tone: 'data' }],
        notes: [{ at: 'azdo', text: 'stages: Build → Deploy\nenv: taskboard-prod', pos: 'right' }],
      },
    },
    {
      label: 'Jenkins',
      tag: 'concept',
      title: 'Jenkins: the do-it-yourself classic',
      body:
        '**Jenkins** is the oldest of the bunch. It is free, and you run it on your own server. You add features with **plugins** (add-ons), and there are thousands. The recipe is a file called `Jenkinsfile`. Jenkins can do almost anything. But you must look after the server, update it and keep it safe yourself.',
      analogy: 'It’s like owning your own delivery van. You can fit any shelves you like, but you also pay for fuel, repairs and insurance.',
      deeper:
        '```groovy\npipeline {\n  agent { label \'linux\' }\n  stages {\n    stage(\'Test\')  { steps { dir(\'api\') { sh \'npm ci && npm test\' } } }\n    stage(\'Image\') { steps { sh \'docker build -t taskboardacr.azurecr.io/taskboard-api:${GIT_COMMIT[0..6]} api\' } }\n  }\n}\n```\n\nRuns a controller plus agents (often as pods on Kubernetes via the Kubernetes plugin). Strengths: total control, on-prem, any integration. Weaknesses: plugin upgrades breaking things, security patching, controller as a single point of failure; config drift unless you use Configuration as Code (JCasC).',
      scene: {
        active: ['jenk'],
        dim: ['gha', 'azdo', 'glab'],
        hot: ['repo-jenk', 'jenk-acr'],
        packets: [{ path: ['repo', 'jenk', 'acr'], label: 'image', tone: 'data' }],
        notes: [{ at: 'jenk', text: 'self-hosted\n+ plugins', pos: 'right', tone: 'ctrl' }],
      },
    },
    {
      label: 'GitLab CI',
      tag: 'concept',
      title: 'GitLab CI: built into GitLab',
      body:
        'Some companies keep their code in **GitLab** instead of GitHub. GitLab has CI built in, just like GitHub Actions. The recipe is `.gitlab-ci.yml`. It has stages and jobs, and its helpers are called **GitLab Runners**. If TaskBoard lived on GitLab, this would be the natural pick.',
      analogy: 'It’s another factory with its own van at the door. Different company, same idea.',
      deeper:
        '```yaml\nstages: [test, build]\ntest-api:\n  stage: test\n  image: node:22\n  services: [postgres:16]\n  script: [cd api, npm ci, npm test]\nbuild-api:\n  stage: build\n  script: [docker build -t taskboardacr.azurecr.io/taskboard-api:$CI_COMMIT_SHORT_SHA api]\n```\n\nGitLab can be SaaS or self-managed, includes a container registry and security scanners in higher tiers, and supports OIDC (`id_tokens:`) for cloud logins.',
      scene: {
        active: ['glab'],
        dim: ['gha', 'azdo', 'jenk'],
        hot: ['repo-glab', 'glab-acr'],
        packets: [{ path: ['repo', 'glab', 'acr'], label: 'image', tone: 'data' }],
      },
    },
    {
      label: 'Same pipeline',
      tag: 'example',
      title: 'The same TaskBoard pipeline, four ways',
      body:
        'Here is the same TaskBoard pipeline in each tool. The recipe file has a different name. The words are a little different. But the steps are the same: get the code, install, test, build the image, push it to ACR. And the result is the exact same image, `taskboard-api:3f2a1c9`.',
      analogy: 'Four companies, four kinds of delivery note, but the same parcel arrives at the same warehouse.',
      deeper:
        'Translation cheat sheet:\n\n- Reusable unit: Action / Task / Plugin step / CI component or `include:`\n- Secrets: repo or environment secrets / variable groups + Key Vault / Credentials plugin / CI/CD variables\n- Short commit ID: `${GITHUB_SHA::7}` / `$(Build.SourceVersion)` / `GIT_COMMIT` / `$CI_COMMIT_SHORT_SHA`\n- Azure login: `azure/login` OIDC / service connection with workload identity / Azure CLI + credentials / `id_tokens:`',
      scene: {
        active: ['gha', 'azdo', 'jenk', 'glab', 'acr'],
        hot: ['gha-acr', 'azdo-acr', 'jenk-acr', 'glab-acr'],
        packets: [
          { path: ['repo', 'gha', 'acr'], label: 'ci.yml', tone: 'ok' },
          { path: ['repo', 'azdo', 'acr'], label: 'azure-pipelines.yml', tone: 'ok', delay: 0.5 },
          { path: ['repo', 'jenk', 'acr'], label: 'Jenkinsfile', tone: 'ok', delay: 1 },
          { path: ['repo', 'glab', 'acr'], label: '.gitlab-ci.yml', tone: 'ok', delay: 1.5 },
        ],
        tables: [
          {
            title: 'One pipeline, four files',
            cols: ['Tool', 'File', 'Runs on'],
            rows: [
              ['GitHub Actions', '.github/workflows/ci.yml', 'runners'],
              ['Azure Pipelines', 'azure-pipelines.yml', 'agents'],
              ['Jenkins', 'Jenkinsfile', 'agents'],
              ['GitLab CI', '.gitlab-ci.yml', 'runners'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'How to choose',
      body:
        'Pick the tool that sits closest to your code and your team. Code on GitHub? Use **GitHub Actions**. Company already plans work in Azure DevOps? Use **Azure Pipelines**. Must everything stay on your own servers, with odd old systems? **Jenkins**. Code on GitLab? **GitLab CI**. Switching later is work, but the ideas carry over.',
      analogy: 'Choose the delivery company that already serves your street, fits your budget and gives you the tracking you need.',
      deeper:
        'Questions to ask:\n\n- Where does the code live, and where are work items tracked?\n- Hosted or self-hosted (compliance, air-gapped networks)?\n- Who maintains it, and what does it cost at your build volume?\n- Approvals, audit and traceability needs?\n- Existing skills and pipelines worth keeping?\n\nMixing is normal: code on GitHub with Azure Pipelines building it, or Jenkins for legacy apps while new services use Actions.',
      callout: { kind: 'key', text: 'The tool matters less than the habit: small changes, checked automatically, every time.' },
      scene: {
        active: ['repo', 'acr'],
        tables: [
          {
            title: 'Where each fits',
            cols: ['Tool', 'Best when'],
            rows: [
              ['GitHub Actions', 'code on GitHub'],
              ['Azure Pipelines', 'Azure DevOps shop'],
              ['Jenkins', 'self-hosted, custom'],
              ['GitLab CI', 'code on GitLab'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- All CI tools do the same job: get code, check it, build it, store it.\n- **GitHub Actions** lives next to code on GitHub.\n- **Azure DevOps** is a full kit with stages, environments and approvals.\n- **Jenkins** is free and flexible, but you run it yourself.\n- **GitLab CI** is the natural pick for code on GitLab.',
      deeper:
        '- Same concepts everywhere: pipeline as code, triggers, stages/jobs/steps, runners/agents, secrets, artifacts.\n- GitHub Actions: marketplace actions, OIDC, environments with reviewers.\n- Azure Pipelines: stages, deployment jobs, environments with approvals and checks, service connections.\n- Jenkins: `Jenkinsfile`, plugins, self-managed controller and agents.\n- GitLab CI: `.gitlab-ci.yml`, runners, built-in registry and scanners.',
      scene: { active: ['repo', 'gha', 'azdo', 'jenk', 'glab', 'acr'] },
    },
  ],
  devNotes: [
    'Keep build logic in scripts in the repo (`npm run ci`, `make image`) and keep the pipeline YAML thin; migrating tools then becomes a small change.',
    'In Azure Pipelines, put approvals and checks on **environments** and use templates with `extends:` to enforce required steps across teams.',
    'If you run Jenkins, manage it as code (JCasC, pinned plugin versions, agents as ephemeral Kubernetes pods) and patch the controller regularly.',
    'Whatever the tool, authenticate to Azure with workload identity federation (OIDC) rather than stored service-principal secrets.',
  ],
  interview: [
    {
      q: 'Your company uses Azure DevOps Boards but the code is on GitHub. How would you set up CI?',
      a: 'Either is valid. GitHub Actions keeps CI next to the code with the best PR integration, and the Azure Boards app for GitHub links commits and PRs to work items with `AB#123`. Alternatively, Azure Pipelines can build GitHub repos through the GitHub app, which suits teams that rely on environments, approvals and release reporting in Azure DevOps. I’d pick by where the team works daily and avoid running both for the same repo.',
    },
    {
      q: 'What are the main drawbacks of Jenkins compared with hosted CI services?',
      a: 'You own the operations: the controller, agents, Java updates, plugin compatibility and security patching. Plugins vary in quality and upgrades can break pipelines. The controller is a stateful single point of failure unless backed up and configured as code. Hosted services give ephemeral runners, managed scaling and built-in secrets. Jenkins still wins for air-gapped or highly customised on-prem environments.',
    },
    {
      q: 'How do stages, environments and approvals work in Azure Pipelines?',
      a: 'A YAML pipeline is divided into **stages** (Build, Test, Deploy), each with jobs and steps. A `deployment` job targets an **environment** such as `taskboard-prod`, which records deployment history. Owners attach **approvals and checks** to the environment: manual approvers, business-hours windows, branch control, or an Azure Monitor query. The stage pauses until all checks pass, and because checks live on the environment, pipeline authors can’t bypass them.',
    },
  ],
  pitfalls: [
    'Choosing a tool by popularity instead of where the code, the team and the compliance requirements already are.',
    'Copy-pasting hundreds of lines of YAML per service instead of using reusable workflows or templates.',
    'Running two CI systems for the same repo, so developers never know which red ✕ matters.',
  ],
};

const chapter: Chapter = {
  id: 'dv-ci',
  num: 5,
  title: 'Continuous Integration (CI)',
  blurb: 'Every TaskBoard change is built, tested and scanned automatically, and only a green pipeline puts an image into ACR.',
  lessons: [whatIsCi, pipelineAnatomy, testingGates, toolsCompared],
  quiz: [
    {
      q: 'What is the main problem Continuous Integration solves?',
      options: [
        'Servers running out of disk space',
        'Large, risky merges after code has been developed apart for a long time',
        'Users forgetting their passwords',
        'Slow database queries',
      ],
      answer: 1,
      explain: 'CI integrates small changes frequently and verifies each one automatically, avoiding “integration hell” from long-lived branches.',
    },
    {
      q: 'Ben’s PR shows a red ✕ because a unit test failed. With branch protection requiring CI, what happens?',
      options: [
        'The PR merges, and the test is skipped next time',
        'GitHub automatically fixes the test',
        'The Merge button stays blocked until a new push makes the required checks pass',
        'The image is still pushed to ACR, marked as failed',
      ],
      answer: 2,
      explain: 'Required status checks block merging on red, and the failed stage stops later stages like building and pushing the image.',
    },
    {
      q: 'Which GitHub Actions setting is required for a job to log in to Azure with OIDC?',
      options: [
        '`permissions: id-token: write`',
        '`runs-on: self-hosted`',
        'A client secret stored in repository secrets',
        '`concurrency: cancel-in-progress`',
      ],
      answer: 0,
      explain: 'The job must be allowed to request an OIDC token from GitHub; `azure/login` exchanges it with Entra ID through a federated credential, with no stored secret.',
    },
    {
      q: 'What is the difference between a cache and an artifact in a pipeline?',
      options: [
        'They are the same thing with different names',
        'Artifacts are only for Docker images; caches are only for logs',
        'Caches are permanent; artifacts expire immediately',
        'A cache reuses inputs (like dependencies) across runs; an artifact keeps outputs (like test reports) of a run',
      ],
      answer: 3,
      explain: 'Caches speed up future runs and may be evicted; artifacts are the files a run produces that later jobs or people need.',
    },
    {
      q: 'TaskBoard’s integration tests must check real SQL and migrations. What is the best approach in CI?',
      options: [
        'Mock the database layer in every test',
        'Run the tests against the production database',
        'Start a `postgres:16` service container, run the migrations, then run the tests',
        'Skip integration tests and rely on end-to-end tests only',
      ],
      answer: 2,
      explain: 'A throwaway real Postgres per job catches SQL and migration bugs without risking production data.',
    },
    {
      q: 'Trivy reports a CRITICAL CVE in the `taskboard-api` image and exits with code 1. What should happen?',
      options: [
        'The job fails, the image is not pushed to ACR, and the base image or package is updated',
        'The image is pushed anyway because the tests passed',
        'Trivy is removed from the pipeline',
        'The CVE is added to `.trivyignore` with no review',
      ],
      answer: 0,
      explain: 'The scan is a quality gate: its non-zero exit code fails the job before the push step. Fix the vulnerable component, or accept a risk only through a reviewed, time-limited exception.',
    },
    {
      q: 'Which statement about CI tools is most accurate?',
      options: [
        'Only Jenkins supports pipelines written as code',
        'GitLab CI can only build code stored on GitHub',
        'GitHub Actions requires you to host your own servers',
        'Azure Pipelines supports environments with approvals and can build repos hosted on GitHub',
      ],
      answer: 3,
      explain: 'Azure Pipelines connects to GitHub repos and gates deployments with approvals and checks on environments. All four tools support pipeline-as-code.',
    },
  ],
  terms: {
    CI: { full: 'Continuous Integration', desc: 'Merging small changes often, with every change built and tested automatically.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Keeping every passing build releasable (delivery) or releasing it automatically (deployment).' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where code is reviewed and CI checks run.' },
    YAML: { full: 'YAML Ain’t Markup Language', desc: 'An indentation-based text format used for pipelines and Kubernetes manifests.' },
    SHA: { full: 'Secure Hash Algorithm', desc: 'The hash that identifies a git commit; its short form (e.g. 3f2a1c9) tags TaskBoard images.' },
    ACR: { full: 'Azure Container Registry', desc: 'Azure’s private registry for container images, here taskboardacr.azurecr.io.' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Azure’s managed Kubernetes, where TaskBoard runs.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity layer on OAuth 2.0; lets pipelines swap a signed token for short-lived cloud credentials.' },
    SAST: { full: 'Static Application Security Testing', desc: 'Finding security flaws by analysing source code without running it.' },
    DAST: { full: 'Dynamic Application Security Testing', desc: 'Finding security flaws by attacking the running application from outside.' },
    SCA: { full: 'Software Composition Analysis', desc: 'Scanning third-party dependencies for known vulnerabilities and licence issues.' },
    SBOM: { full: 'Software Bill of Materials', desc: 'A list of every component and version inside a piece of software or an image.' },
    CVE: { full: 'Common Vulnerabilities and Exposures', desc: 'Public IDs for known security vulnerabilities, e.g. CVE-2024-45491.' },
    OWASP: { full: 'Open Worldwide Application Security Project', desc: 'A non-profit known for security guides and tools such as ZAP and the Top 10.' },
    VNet: { full: 'Azure Virtual Network', desc: 'A private network in Azure, here vnet-taskboard.' },
    JWT: { full: 'JSON Web Token', desc: 'A signed, compact token carrying claims, used by OIDC.' },
    JCasC: { full: 'Jenkins Configuration as Code', desc: 'Defines a Jenkins controller’s settings in YAML instead of clicking in the UI.' },
    SQL: { full: 'Structured Query Language', desc: 'The language used to query and change relational databases such as PostgreSQL.' },
    E2E: { full: 'End-to-End (testing)', desc: 'Tests that drive the whole app through a real browser, from screen to database.' },
    XML: { full: 'Extensible Markup Language', desc: 'A tag-based text format; JUnit test reports use it.' },
    CLI: { full: 'Command-Line Interface', desc: 'A program you drive by typing commands, such as az or kubectl.' },
    GPU: { full: 'Graphics Processing Unit', desc: 'A processor for highly parallel work such as graphics and machine learning.' },
    DB: { full: 'Database', desc: 'Where an app stores its data; for TaskBoard, PostgreSQL.' },
  },
};

export default chapter;
