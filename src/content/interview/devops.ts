import type { Scenario } from '../types';

const scenarios: Scenario[] = [
  // ───────── dv-intro ─────────
  {
    id: 'iv-dv-env-promotion',
    chapter: 'dv-intro',
    lesson: 'dv-environments',
    title: 'Works in staging, breaks in production',
    kind: 'scenario',
    difficulty: 'Beginner',
    minutes: 5,
    prompt:
      'A release passed QA in staging on Tuesday. After the production deploy on Wednesday, 15% of checkout requests return HTTP 500. The same container image tag was used in both environments. Your manager asks: how can this happen, and how do you stop it happening again?',
    clarify: [
      'What exactly differs between staging and production: config, data volume, secrets, network rules, instance sizes?',
      'Is the failure on every pod or only some, and does it start at deploy time or later?',
      'Do we have logs or traces from the failing requests?',
      'Is production reachable by a rollback within minutes if we decide to revert?',
    ],
    hints: [
      'The artifact was identical, so look at what is not inside the image.',
      'Think about environment variables, feature flags, third-party endpoints and data shape.',
      'Ask how closely staging mirrors production and who owns that parity.',
    ],
    approach: [
      'Stabilise first: roll back or reduce traffic to the new version if the error rate breaches the SLO.',
      'Diff the runtime config of both environments: env vars, ConfigMaps, secrets, feature flags, connection strings.',
      'Compare data and scale: production has bigger tables, real payment-provider sandboxes vs live, different TLS or firewall rules.',
      'Reproduce with production-like data or a canary slice and read the stack trace of the 500s.',
      'Fix the root cause, then add a guard: config validation at startup, smoke tests after deploy, and a promotion pipeline that deploys the same image through each stage.',
      'Write a short post-incident note listing the parity gap that allowed it.',
    ],
    tradeoffs: [
      'Full production clone for staging — highest fidelity, but costs money and needs sanitised data.',
      'Smaller staging with synthetic data — cheap and fast, but misses scale and data-shape bugs.',
      'Test in production behind feature flags and canaries — real signal, but needs good observability and a fast rollback.',
    ],
    answer:
      'Same image does not mean same behaviour, because an image is only one input. The rest is **configuration, secrets, data, and infrastructure**.\n\nMy first move is to **stabilise**: if the error rate is above the SLO, I roll back with `kubectl rollout undo deployment/checkout` and then investigate calmly.\n\nThen I diff what is different:\n- **Config and secrets**: env vars, ConfigMaps, feature flags, a payment-provider URL pointing to a sandbox in staging and live in production.\n- **Data**: production tables are larger or contain values staging never saw, such as nulls, unicode, or huge carts.\n- **Network and limits**: firewall rules, TLS versions, connection pool sizes, CPU and memory limits.\n\nA 15% failure rate suggests a subset of inputs or pods, so I check whether the 500s correlate with a pod, a customer segment or a code path using logs and traces.\n\nTo prevent a repeat I **promote the same immutable image** dev to staging to production, keep config in version control, validate config at startup, run **post-deploy smoke tests**, and release via **canary** so only a small slice sees a bad change. Staging parity is a standing goal, not a one-off.',
    followUps: [
      'How would you detect this within two minutes rather than after customer reports?',
      'Should staging use production data? What are the privacy implications?',
      'How would you design a canary for this checkout service?',
    ],
    mistakes: [
      'Blaming the code without comparing environment configuration.',
      'Debugging live while errors continue instead of rolling back first.',
      'Rebuilding the image per environment so the tested artifact is not what ships.',
    ],
  },
  {
    id: 'iv-dv-first-deploy-plan',
    chapter: 'dv-intro',
    lesson: 'dv-what-is-deployment',
    title: 'Replace the manual Friday deploy',
    kind: 'design',
    difficulty: 'Beginner',
    minutes: 8,
    prompt:
      'A team of 6 deploys a web app by SSH-ing into a VM every Friday evening, copying a zip and restarting the service. Releases take 90 minutes, one in four breaks something, and nobody wants to go on leave on Fridays. Outline how you would modernise this over a quarter.',
    clarify: [
      'What does the app need: database, queue, cache, file storage?',
      'Is there any automated test suite today?',
      'What downtime is acceptable and how often does the business want releases?',
      'Which cloud or on-prem platform are we limited to?',
    ],
    hints: [
      'Start with what hurts most: repeatability and fear.',
      'You do not need Kubernetes on day one.',
      'Automate build, test and deploy in that order, and make each step visible.',
    ],
    approach: [
      'Put everything in Git and define a single branch strategy so every release is a known commit.',
      'Add CI: build, unit tests and a linter on every pull request so breakage is found before Friday.',
      'Build one versioned artifact (container image) per commit and store it in a registry.',
      'Script deployment (pipeline job) so the same steps run for every environment, with config injected rather than baked in.',
      'Add a staging environment, smoke tests and a one-click rollback to the previous artifact.',
      'Move to small, frequent weekday releases and measure lead time and change-failure rate.',
    ],
    tradeoffs: [
      'Lift-and-shift script on the VM first — quick win, but keeps snowflake servers.',
      'Containers plus a managed platform — repeatable and scalable, but a learning curve and cost.',
      'Big-bang rewrite of the pipeline — clean result, but risk and a long freeze.',
    ],
    answer:
      'I would attack the pain in order: **repeatability, feedback, then safety**.\n\nWeek 1 to 2: everything in **Git**, trunk-based or short-lived branches, and a **CI** pipeline that builds and runs tests on every pull request. Even a thin test suite plus a linter catches a lot.\n\nWeek 3 to 5: produce an **immutable artifact**, ideally a Docker image tagged with the commit SHA and pushed to a registry. Replace the SSH steps with a pipeline job that deploys that artifact, with config and secrets injected per environment.\n\nWeek 6 to 8: add a **staging** environment that gets every merge automatically, **smoke tests** after each deploy, and a **rollback** that redeploys the previous tag in under five minutes.\n\nAfter that, release smaller changes on weekdays. Smaller batches are the real fix for the 25% failure rate.\n\nI would track the four DORA metrics: **deployment frequency, lead time, change-failure rate, and time to restore**. I would not start with Kubernetes. A single VM or managed app service running containers is enough until scale demands more.',
    followUps: [
      'What would you automate first if you only had one week?',
      'How do you handle database schema changes in this new flow?',
      'When would Kubernetes become justified?',
    ],
    mistakes: [
      'Proposing a full platform rewrite before fixing the basic pipeline.',
      'Automating deployment without any tests or smoke checks.',
      'Ignoring rollback and measuring nothing.',
    ],
  },

  // ───────── dv-arch ─────────
  {
    id: 'iv-dv-split-monolith',
    chapter: 'dv-arch',
    lesson: 'dv-microservices',
    title: 'Should we split the monolith?',
    kind: 'design',
    difficulty: 'Intermediate',
    minutes: 10,
    prompt:
      'A 7-year-old monolith serves 3,000 requests per second. Deploys take 45 minutes and every team blocks on one release train. The CTO wants “microservices by Q3”. You have 25 engineers in 4 teams. Decide whether and how to split.',
    clarify: [
      'What is the actual bottleneck: deploy coupling, scaling a hot path, team autonomy, or code quality?',
      'Is the codebase modular internally, or one big ball of mud?',
      'Do we have CI/CD, observability and on-call maturity to run many services?',
      'How is data shared: one database, many schemas?',
    ],
    hints: [
      'Name the problem microservices would solve and check that it is the real problem.',
      'Consider a modular monolith as a stepping stone.',
      'Extract along business boundaries and data ownership, not technical layers.',
    ],
    approach: [
      'Quantify the pain: deploy frequency, lead time, which modules change together, which one needs independent scaling.',
      'Modularise inside the monolith first, with clear module boundaries and no cross-module table access.',
      'Pick one candidate with high change rate or scale needs and a clean data boundary, using the strangler pattern behind a gateway or router.',
      'Give the new service its own datastore and communicate via APIs or events; avoid a shared database.',
      'Invest in platform needs: per-service CI/CD, tracing, central logging, contract tests, and an on-call model.',
      'Review after each extraction and stop when the original pain is gone.',
    ],
    tradeoffs: [
      'Modular monolith — simple operations and fast refactoring, but a single deploy unit and shared fate.',
      'Microservices — independent deploys and scaling, but distributed-systems complexity and operational cost.',
      'Few coarse-grained services — most of the autonomy at far less overhead, but boundaries must still be chosen well.',
    ],
    answer:
      'I would push back on “microservices by Q3” as a target and instead target the **outcome**: faster, independent, safer deploys.\n\nFirst I measure where the pain is. If 45-minute deploys and a release train are the problem, the cause may be a slow pipeline or a lack of **modularity**, not the monolith itself. I would start by making a **modular monolith** with enforced boundaries.\n\nThen I use the **strangler fig** pattern: put a gateway in front, and extract one service whose domain is cohesive, changes often, or needs separate scaling, for example notifications or search. It gets its **own database**; a shared database turns services into a distributed monolith.\n\nWith 25 engineers I would aim for a handful of services aligned to team ownership, not dozens. Each needs:\n- its own **CI/CD pipeline**\n- **distributed tracing** and central logs\n- **contract tests** and versioned APIs\n- timeouts, retries and circuit breakers\n\nI would review after each extraction. If deploys are fast and teams are unblocked, I stop. Microservices are a means, and the cost is real: network failures, data consistency and operational load.',
    followUps: [
      'How do you handle a transaction that spans the old monolith and the new service?',
      'How would you split the shared database safely?',
      'What signals would tell you that you split too far?',
    ],
    mistakes: [
      'Splitting by technical layer (UI service, DB service) instead of business capability.',
      'Keeping a shared database between services.',
      'Starting without tracing, centralised logging or CI/CD.',
    ],
  },
  {
    id: 'iv-dv-cascading-timeouts',
    chapter: 'dv-arch',
    lesson: 'dv-service-communication',
    title: 'One slow service takes everything down',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'At 10:02 the recommendations service starts responding in 20 seconds instead of 80 ms. By 10:05 the whole storefront is timing out although only the product page calls recommendations. Threads in the product service are all in WAITING state and CPU is near zero. Explain what is happening and how to harden the design.',
    clarify: [
      'What timeout and retry settings does the product service use for the call?',
      'Is the call synchronous in the request path?',
      'Is there any bulkhead, circuit breaker or fallback today?',
      'Did a deploy or traffic spike precede the slowdown?',
    ],
    hints: [
      'Low CPU plus all threads waiting points to resource exhaustion by blocking calls.',
      'Ask what happens to each incoming request while the dependency is slow.',
      'Which patterns limit the blast radius of a slow dependency?',
    ],
    approach: [
      'Confirm in metrics: thread pool or connection pool saturation, rising request queue, latency of the downstream call.',
      'Mitigate now: disable or short-circuit recommendations via a feature flag, or scale the failing service if it is capacity-bound.',
      'Explain the cascade: each product request holds a thread for 20 s, the pool fills, and unrelated requests queue behind it.',
      'Add a hard timeout (for example 200 ms) and limited retries with backoff and jitter.',
      'Add a circuit breaker with a fallback (cached or generic recommendations) and a bulkhead that caps concurrency to that dependency.',
      'Make non-critical calls asynchronous or lazy-loaded so the page renders without them.',
    ],
    tradeoffs: [
      'Aggressive timeouts — fail fast and protect threads, but may cut off legitimately slow responses.',
      'Retries — smooth over transient errors, but amplify load on an already struggling service without backoff.',
      'Async events instead of sync calls — decouple availability, but add eventual consistency and complexity.',
    ],
    answer:
      'This is a classic **cascading failure** from a slow dependency, not a crash. Because each product-page request blocks a thread waiting up to 20 seconds, the **thread pool fills**, CPU stays idle, and every other endpoint of that service starves too.\n\nImmediate mitigation: flip a **feature flag** to stop calling recommendations, or serve cached results. Then I look at why recommendations slowed down, but that is a separate investigation.\n\nHardening:\n- A strict **timeout** on every remote call, here around 200 ms, because the feature is optional.\n- **Retries** limited to one or two, with **exponential backoff and jitter**, so we do not create a retry storm.\n- A **circuit breaker** that opens after a failure rate threshold and returns a **fallback** such as popular items.\n- A **bulkhead**: a separate small pool or semaphore for this dependency so it cannot consume all threads.\n- Load shedding and rate limits in the failing service.\n\nI would also alert on **latency percentiles of downstream calls** and on pool saturation, not just error rates, since slow is the new down.',
    followUps: [
      'How do you pick a timeout value?',
      'What does a retry storm look like and how do you prevent it?',
      'How would you test this behaviour before production?',
    ],
    mistakes: [
      'Increasing the timeout or the thread pool, which only delays the collapse.',
      'Retrying immediately without backoff.',
      'Treating an optional dependency as critical to page rendering.',
    ],
  },

  // ───────── dv-git ─────────
  {
    id: 'iv-dv-bad-merge-prod',
    chapter: 'dv-git',
    lesson: 'dv-branches-prs',
    title: 'A bad merge is on main',
    kind: 'scenario',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'A teammate merged a PR into main 20 minutes ago; the pipeline already deployed it, and error rates have doubled. Main now has 4 more commits on top of the bad one. How do you recover safely without losing the other commits?',
    clarify: [
      'Can we roll back the deployment independently of Git?',
      'Is main protected, and are history rewrites disallowed?',
      'Was it a merge commit, squash or rebase merge?',
      'Does the change include a database migration?',
    ],
    hints: [
      'Restore service first, repair Git second.',
      'Shared history should not be rewritten.',
      'There is a Git command that creates a new commit undoing an old one.',
    ],
    approach: [
      'Roll back the running deployment to the last good artifact to restore service quickly.',
      'Identify the offending commit or merge commit using the deploy and error timeline.',
      'Run `git revert <sha>` (for a merge commit `git revert -m 1 <sha>`) on a branch and open a fast-tracked PR.',
      'Verify with tests and a canary, then redeploy so main matches what is running.',
      'If a migration shipped, assess whether it is reversible or needs a forward fix.',
      'Do a blameless review: why did CI and review not catch it, and what gate is missing?',
    ],
    tradeoffs: [
      '`git revert` — safe on shared branches and keeps history, but adds a commit and a later re-merge needs care.',
      '`git reset --hard` plus force-push — clean history, but destroys teammates’ work and breaks everyone’s clones.',
      'Forward fix — keeps momentum if the fix is trivial, but prolongs the outage if you guess wrong.',
    ],
    answer:
      'Priority one is **restoring service**: I roll back the deployment to the previous image, for example `kubectl rollout undo` or redeploying the last good tag, so users are fine while I fix Git.\n\nFor main I would **not rewrite history**. Four commits are already on top, and others may have pulled them. I use **`git revert`**: for a merge commit that is `git revert -m 1 <merge-sha>`, which creates a new commit undoing the change. I raise it as a quick PR, let CI pass, and redeploy so the branch and production agree.\n\nI check whether the change included a **database migration**. If so, a code rollback may not be enough, and I need a backward-compatible migration or forward fix.\n\nAfterwards, in a blameless review I ask what should have caught it: missing tests, a weak review, no canary, or no **branch protection** requiring status checks. Note that re-applying the original change later requires reverting the revert, otherwise Git thinks it is already undone.',
    followUps: [
      'What is the difference between revert and reset?',
      'How do you re-land the feature after reverting?',
      'How can branch protection reduce this risk?',
    ],
    mistakes: [
      'Force-pushing to main to remove the commit.',
      'Fixing Git but leaving the bad build running in production.',
      'Reverting with the wrong parent (-m) on a merge commit.',
    ],
  },
  {
    id: 'iv-dv-release-versioning',
    chapter: 'dv-git',
    lesson: 'dv-versioning-releases',
    title: 'Versioning and hotfixing a release',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 7,
    prompt:
      'Your product is at v2.4.0 in production while main already contains work for v2.5.0. A security bug needs a fix in production within hours. Explain your branching, tagging and versioning approach, and how the fix reaches both production and main.',
    clarify: [
      'Do we support several versions at once (for example on-prem customers) or only one SaaS version?',
      'Are releases cut from main or from release branches?',
      'Does the pipeline build from tags?',
      'Is the bug present in main too?',
    ],
    hints: [
      'Semantic versioning has a slot for fixes.',
      'You must not ship the unfinished v2.5.0 work.',
      'Think about merging the fix in both directions so it is not lost.',
    ],
    approach: [
      'Use semantic versioning: MAJOR.MINOR.PATCH, so the fix becomes v2.4.1.',
      'Branch `hotfix/2.4.1` from the `v2.4.0` tag, not from main.',
      'Apply the minimal fix with tests, get an expedited review, and merge.',
      'Tag `v2.4.1`; the pipeline builds the immutable artifact from that tag and deploys it through staging to production.',
      'Merge or cherry-pick the fix into main so v2.5.0 includes it.',
      'Publish release notes and a security advisory if customers are affected.',
    ],
    tradeoffs: [
      'Release branches — stable hotfix path, but extra merging overhead.',
      'Trunk-based with feature flags — simple flow and fast releases, but needs flag discipline and strong CI.',
      'Hotfix directly from main — fewer branches, but risks shipping half-done work.',
    ],
    answer:
      'I would use **semantic versioning**: the security fix is a **patch**, so v2.4.1.\n\nBecause main contains unfinished v2.5.0 work, I do not ship from main. I create `hotfix/2.4.1` from the **`v2.4.0` tag**, make the smallest safe fix with a regression test, and run it through the normal pipeline with an expedited review. Skipping the pipeline is exactly when mistakes happen.\n\nOnce merged I **tag `v2.4.1`**. The pipeline builds an **immutable image** from that tag and promotes it through staging to production, using the same process as any release.\n\nThen I make sure the fix is not lost: **cherry-pick or merge** it into main so v2.5.0 contains it. Forgetting this is the classic regression where a bug returns in the next release.\n\nFinally, I write **release notes**, and if the vulnerability is exploitable I notify customers and rotate any exposed credentials. If we practised trunk-based development with flags, the same fix would go on main and be released immediately, with the incomplete feature dark.',
    followUps: [
      'How would trunk-based development with feature flags change this?',
      'How do you decide MAJOR vs MINOR vs PATCH for a database change?',
      'What goes into an image tag: version, SHA, or both?',
    ],
    mistakes: [
      'Shipping main to production including unreleased features.',
      'Forgetting to port the fix back to main.',
      'Using a mutable `latest` tag so nobody knows what is deployed.',
    ],
  },

  // ───────── dv-containers ─────────
  {
    id: 'iv-dv-bloated-image',
    chapter: 'dv-containers',
    lesson: 'dv-dockerfile',
    title: 'Shrink a 1.4 GB image and speed up builds',
    kind: 'coding',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'A Node API image is 1.4 GB, builds take 9 minutes because dependencies reinstall on every code change, and a security scan reports 140 vulnerabilities, mostly from OS packages. The Dockerfile is `FROM node:latest`, `COPY . .`, `RUN npm install`, `CMD npm start`. Improve it.',
    clarify: [
      'Does the app need a compile step such as TypeScript or a bundler?',
      'Which registry and CI cache support do we have?',
      'Does anything in the image need a shell or debugging tools at runtime?',
      'Are there native modules that need a build toolchain?',
    ],
    hints: [
      'Layer order determines cache hits.',
      'Build tools are not needed at runtime.',
      'A smaller base image means fewer packages to be vulnerable.',
    ],
    approach: [
      'Pin a specific slim or distroless base image instead of `latest` for reproducibility and a smaller attack surface.',
      'Copy `package*.json` first and run `npm ci` so the dependency layer is cached until the lockfile changes.',
      'Use a multi-stage build: compile in a builder stage, copy only `dist` and production dependencies into the final stage.',
      'Add a `.dockerignore` for `node_modules`, `.git` and test files so the build context is small.',
      'Run as a non-root user and set `NODE_ENV=production`; use exec-form `CMD ["node","dist/server.js"]` so signals reach the process.',
      'Scan in CI and fail on high severity with a rebuild schedule for base-image patches.',
    ],
    tradeoffs: [
      'Alpine base — very small, but musl libc can break native modules.',
      'Distroless — minimal attack surface, but no shell for debugging.',
      'Full Debian slim — easy to debug, but larger and more CVEs.',
    ],
    answer:
      'I would fix four things: the base, the layering, the stages, and the runtime user.\n\nFirst, replace `node:latest` with a **pinned slim tag**, for example `node:22-slim`, so builds are reproducible and carry fewer OS packages.\n\nSecond, **order layers for caching**: `COPY package*.json ./` then `RUN npm ci`, and only afterwards `COPY . .`. Now a code change reuses the dependency layer and the build drops from minutes to seconds. A `.dockerignore` keeps `node_modules` and `.git` out of the context.\n\nThird, a **multi-stage build**: the builder stage runs `npm ci` and `npm run build`; the final stage copies `dist` and installs only `npm ci --omit=dev`. Compilers and dev dependencies never ship.\n\nFourth, run as **non-root** with `USER node`, and use exec-form `CMD ["node","dist/server.js"]` so SIGTERM reaches Node and shutdown is graceful.\n\nIn CI I run a scanner such as Trivy and rebuild regularly to pick up base-image patches. A typical result is an image around 150 to 200 MB with a handful of findings.',
    followUps: [
      'Why use `npm ci` instead of `npm install`?',
      'How do you keep secrets out of image layers?',
      'How do you use BuildKit cache mounts or CI layer caching?',
    ],
    mistakes: [
      'Copying the whole source before installing dependencies, which kills the cache.',
      'Baking secrets or `.env` files into the image.',
      'Using shell-form CMD so the app does not receive SIGTERM.',
    ],
  },
  {
    id: 'iv-dv-compose-db-not-ready',
    chapter: 'dv-containers',
    lesson: 'dv-docker-compose',
    title: 'Compose stack: API starts before Postgres is ready',
    kind: 'debug',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'In docker-compose, the `api` service has `depends_on: [db]`. About one run in three, the API crashes with “connection refused” on startup, and it works if you restart it. Another developer says data disappears every time they run `docker compose down -v`. Diagnose both.',
    clarify: [
      'Does the db service define a healthcheck?',
      'Which `depends_on` form is used: list or condition?',
      'Is the database data on a named volume or only in the container?',
      'Does the API retry connections on startup?',
    ],
    hints: [
      '`depends_on` in its basic form controls start order, not readiness.',
      'Containers are ephemeral; something must hold the data.',
      'What does the `-v` flag do?',
    ],
    approach: [
      'Explain that started is not ready: Postgres takes seconds to accept connections after its container starts.',
      'Add a `healthcheck` on db using `pg_isready` and set `depends_on: db: condition: service_healthy`.',
      'Make the API resilient anyway: retry with backoff on startup, as it must in Kubernetes too.',
      'Use a named volume mounted at `/var/lib/postgresql/data` so data survives container recreation.',
      'Explain `down -v` removes named volumes, so use plain `down` normally and `-v` only to reset deliberately.',
      'Move credentials to an env file not committed to Git.',
    ],
    tradeoffs: [
      'Healthcheck gating — reliable ordering locally, but only helps in Compose, not in production orchestrators.',
      'Application-level retry — works everywhere, but needs code changes.',
      'Wait-for scripts in entrypoint — simple, but add hacks and hide real failures.',
    ],
    answer:
      'Two separate issues.\n\nFirst, the **race**. Plain `depends_on` only guarantees the db container has been **started**, not that Postgres is **accepting connections**. On some runs the API is faster than database initialisation. The fix is a **healthcheck** on db, for example `test: ["CMD-SHELL","pg_isready -U app"]` with interval and retries, plus `depends_on` with `condition: service_healthy`.\n\nBut I would not rely on that alone. The API should **retry its connection with backoff** at startup, because in Kubernetes or after a database restart the same problem appears and there is no Compose to help.\n\nSecond, the **disappearing data**. Container filesystems are ephemeral. If the db has a **named volume** mapped to `/var/lib/postgresql/data`, data survives `docker compose down`, but **`down -v` deliberately deletes volumes**. So either the volume is missing or the developer is using `-v`. I would define the named volume, document that `-v` resets state, and seed data with an init script for repeatable local setups.\n\nCredentials go in a git-ignored `.env` file.',
    followUps: [
      'How is this different in Kubernetes with init containers or readiness probes?',
      'Bind mount vs named volume: which and why?',
      'How would you run integration tests against this stack in CI?',
    ],
    mistakes: [
      'Using `sleep 10` in the entrypoint as the fix.',
      'Assuming depends_on waits for readiness.',
      'Storing database data inside the container layer.',
    ],
  },

  // ───────── dv-ci ─────────
  {
    id: 'iv-dv-monorepo-pipeline',
    chapter: 'dv-ci',
    lesson: 'dv-pipeline-anatomy',
    title: 'Design CI for a monorepo with 8 services',
    kind: 'design',
    difficulty: 'Intermediate',
    minutes: 12,
    prompt:
      'A monorepo holds 8 services and 3 shared libraries. The current pipeline builds and tests everything on every PR: 35 minutes, and engineers merge without waiting. Design a pipeline that runs in under 10 minutes for typical changes while staying safe.',
    clarify: [
      'How are dependencies between services and shared libraries declared?',
      'Which CI platform and runner capacity do we have?',
      'Are builds deterministic and cacheable?',
      'Do all services deploy independently?',
    ],
    hints: [
      'Do only the work that the change affects.',
      'Caching and parallelism both matter.',
      'The shared libraries are the tricky part: who depends on them?',
    ],
    approach: [
      'Detect changed paths against the merge base and map them to affected services using a dependency graph (path filters, Nx, Bazel or similar).',
      'Run lint, unit tests and builds for affected targets in parallel jobs, with a fast fail-first stage for lint and type checks.',
      'Cache dependencies and build outputs keyed by lockfile and source hash; use remote cache for cross-runner reuse.',
      'If a shared library changes, treat all its dependants as affected and test them.',
      'Build and push one image per affected service tagged with the commit SHA, then run integration or contract tests.',
      'Make the check required for merge, and run a full nightly build to catch missed dependencies.',
    ],
    tradeoffs: [
      'Path-based filters — simple, but miss transitive dependencies unless carefully maintained.',
      'Graph-aware tools like Nx or Bazel — accurate and cacheable, but setup and learning cost.',
      'Run everything always — safest, but slow and expensive.',
    ],
    answer:
      'The goal is **do only affected work, and do it in parallel with caching**.\n\nStep one is **change detection**. Compare against the merge base, map changed files to services, and expand through a **dependency graph** so a change to a shared library triggers all its consumers. Tools like Nx, Turborepo or Bazel do this; simple path filters work but need maintenance.\n\nStep two is the **stages**. A quick first stage runs lint, formatting and type checks. Then per-service jobs run **in parallel**: unit tests, build, container image build. Failing fast gives developers feedback in minutes.\n\nStep three is **caching**: dependency caches keyed by lockfile hash, build caches keyed by source hash, and Docker layer caching. A remote cache lets one runner reuse another’s results.\n\nStep four is the **gate**: required status checks on PRs, then on merge build and push images tagged with the **commit SHA** and deploy only the services that changed.\n\nSafety net: a scheduled **full build** nightly to catch gaps in the dependency graph, and flaky-test tracking so engineers trust red builds. Success is measured by median PR pipeline time and by escaped defects.',
    followUps: [
      'How do you handle a change to the CI config itself?',
      'How would you deal with flaky tests slowing the pipeline?',
      'Would you version shared libraries or always build from source?',
    ],
    mistakes: [
      'Path filters that ignore shared library changes.',
      'No caching, so every run reinstalls everything.',
      'Letting developers bypass failing checks instead of fixing flakiness.',
    ],
  },
  {
    id: 'iv-dv-flaky-tests',
    chapter: 'dv-ci',
    lesson: 'dv-testing-quality-gates',
    title: 'Flaky tests are eroding trust in CI',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 7,
    prompt:
      'About 12% of CI runs fail and pass on retry with no code change. Engineers now habitually click “re-run”, and last month a real regression slipped through because the red build was assumed to be flaky. How do you fix this culturally and technically?',
    clarify: [
      'Do we know which tests fail intermittently?',
      'Are failures concentrated in integration or UI tests?',
      'Do tests share state, databases or ports, or depend on time and ordering?',
      'Are tests run in parallel on shared runners?',
    ],
    hints: [
      'You cannot fix what you do not measure.',
      'Common causes include shared state, time, ordering, network and resource contention.',
      'Quarantine is a stopgap, not a solution.',
    ],
    approach: [
      'Measure: record pass/fail per test across runs and rank the top offenders by flake rate.',
      'Quarantine the worst tests into a non-blocking job with an owner and a deadline, so the main gate is trustworthy again.',
      'Fix root causes: isolate state per test, use fake clocks, avoid sleeps and use explicit waits, use unique ports and test databases.',
      'Run suspected flakes repeatedly (for example 50 times) locally or in CI to reproduce.',
      'Make the rule explicit: a red main build blocks merges and is fixed first.',
      'Track flake rate as a team metric and review it weekly.',
    ],
    tradeoffs: [
      'Auto-retry failed tests — hides noise quickly, but masks real intermittent bugs.',
      'Quarantine — restores trust fast, but quarantined tests rot if nobody owns them.',
      'Delete the test — removes noise, but loses coverage for real risk.',
    ],
    answer:
      'Flaky tests are dangerous because they teach the team to **ignore red**, which is what happened with the missed regression. So I treat it as a reliability problem for the pipeline.\n\nFirst I **measure**. The CI system should record per-test outcomes, so I can rank tests by flake rate instead of guessing. Usually a handful cause most of the noise.\n\nSecond I **quarantine** the worst offenders: move them to a separate non-blocking job, each with a named owner and a deadline. The main gate becomes trustworthy again, and a red build means something.\n\nThird I fix **root causes**:\n- shared state or test ordering: isolate data per test, use transactions or unique schemas\n- time: inject a fake clock\n- async races: wait on conditions, not `sleep`\n- resource contention: unique ports, enough runner CPU\n\nI reproduce by running a suspect test many times, for example 100 in a loop.\n\nI would allow limited automatic retry only while reporting every retry as a flake signal. Finally I make the rule cultural: **red main is the top priority**, and flake rate is a tracked metric.',
    followUps: [
      'How do you decide whether to delete or fix a flaky test?',
      'How does the test pyramid reduce flakiness?',
      'Should retries be allowed at all?',
    ],
    mistakes: [
      'Adding blanket retries with no reporting.',
      'Blaming individual developers rather than fixing systemic causes.',
      'Leaving quarantined tests without owners.',
    ],
  },

  // ───────── dv-k8s ─────────
  {
    id: 'iv-dv-crashloop-triage',
    chapter: 'dv-k8s',
    lesson: 'dv-pods-deployments',
    title: 'Pods in CrashLoopBackOff after a deploy',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 10,
    prompt:
      'You deploy version 1.8.0 of the orders API (3 replicas). Two minutes later `kubectl get pods` shows the new pods as `CrashLoopBackOff` with 6 restarts, while the old pods are still serving traffic. Walk through your triage from first command to resolution.',
    clarify: [
      'Is the rolling update still in progress and is traffic still healthy?',
      'What changed in this release: code, config, secrets, resources or migrations?',
      'What is the pod’s last termination reason and exit code?',
      'Do liveness or startup probes exist, and what are their timings?',
    ],
    hints: [
      'First protect users; the old pods are still serving, so there is time.',
      'Look at the previous container’s logs, not just the current one.',
      'Exit codes and the reason (OOMKilled, Error) distinguish the usual causes.',
    ],
    approach: [
      'Check rollout state: `kubectl rollout status deployment/orders`. With default maxUnavailable the old pods keep serving, so no outage yet.',
      'Run `kubectl describe pod` and read Last State, reason, exit code and Events (for example OOMKilled exit 137, probe failures, missing secret).',
      'Read `kubectl logs <pod> --previous` to see the crash stack trace, often a missing env var or failed DB connection.',
      'Check config: `kubectl get cm,secret`, env references, image tag and any new required setting.',
      'If the cause is not quickly fixable, `kubectl rollout undo deployment/orders` to return to the last revision.',
      'Fix forward in a branch with a regression test or config validation, then redeploy and watch the rollout.',
    ],
    tradeoffs: [
      'Immediate rollback — fastest recovery, but delays learning and needs the fix redone.',
      'Debug in place with `kubectl debug` — more insight, but holds the incident longer.',
      'Raising limits or probe delays as a quick patch — may work for OOM or slow start, but can hide a real leak.',
    ],
    answer:
      'I start by confirming the **blast radius**: `kubectl rollout status deployment/orders`. With a rolling update the old replicas keep serving, so users should be fine and I have time to diagnose rather than panic.\n\nThen I look at why containers die:\n- `kubectl describe pod <new-pod>`: I read **Last State**, the **reason and exit code**, and the Events. **OOMKilled, exit 137** points at memory limits; **exit 1** is an application error; probe failures show as “Liveness probe failed”; `CreateContainerConfigError` means a missing ConfigMap or Secret key.\n- `kubectl logs <pod> --previous` gives the logs of the crashed container, which usually shows the real exception, such as a missing env var, bad DB URL or failed migration.\n\nI compare the release diff for new config requirements. If the fix is not obvious within a few minutes I run **`kubectl rollout undo deployment/orders`**, which returns to the previous ReplicaSet, and continue debugging off the critical path.\n\nFor prevention: **startup config validation**, a proper **readiness probe** so a bad pod never receives traffic, `maxUnavailable: 0` for safety, and a staging smoke test that would have caught the missing setting.',
    followUps: [
      'How is CrashLoopBackOff different from ImagePullBackOff or Pending?',
      'What would you do if the logs are empty?',
      'How do probes interact with a slow-starting app?',
    ],
    mistakes: [
      'Running `kubectl logs` without `--previous` and seeing nothing useful.',
      'Deleting pods repeatedly instead of reading the termination reason.',
      'Increasing liveness delay without checking whether the app actually fails.',
    ],
  },
  {
    id: 'iv-dv-k8s-secrets',
    chapter: 'dv-k8s',
    lesson: 'dv-config-secrets-probes',
    title: 'A database password was committed to Git',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'An audit finds a Kubernetes Secret manifest with the production Postgres password, base64-encoded, committed in a private repo 8 months ago. 40 people have read access. Describe your immediate response and a long-term design for secrets handling.',
    clarify: [
      'Is the repository mirrored anywhere, and who has cloned it?',
      'Which workloads and teams use this credential?',
      'Is there database audit logging to detect misuse?',
      'Do we use Azure Key Vault or another secret manager already?',
    ],
    hints: [
      'Base64 is encoding, not encryption.',
      'Deleting the file from Git does not remove it from history or clones.',
      'Rotation is the real remedy.',
    ],
    approach: [
      'Treat the secret as compromised: rotate the Postgres password immediately and update dependent workloads without downtime (dual credentials or rolling restart).',
      'Check database audit logs and network logs for suspicious use since the commit date.',
      'Remove the secret from Git history only as hygiene (git filter-repo), but never rely on it; also invalidate mirrors and caches.',
      'Adopt an external secret store (Azure Key Vault) with the Secrets Store CSI driver or External Secrets Operator, authenticated through workload identity.',
      'Enable encryption at rest for etcd secrets, restrict RBAC on Secrets, and avoid exposing them as env vars if file mounts are possible.',
      'Add pre-commit and CI secret scanning (gitleaks, push protection) and prefer short-lived or managed-identity credentials.',
    ],
    tradeoffs: [
      'Sealed Secrets — encrypted secrets safe in Git, but the key must be managed and rotation is manual.',
      'External secret store with sync operator — central rotation and audit, but a runtime dependency and added tooling.',
      'Managed identity with no password — nothing to leak, but only works where the database supports AAD authentication.',
    ],
    answer:
      'First principle: **base64 is not encryption**, so this is a leaked production credential. Anyone with repo access, any clone, and any CI cache has it. Rewriting Git history is hygiene only.\n\nImmediate response:\n- **Rotate the password now** and roll the new value to all consumers, ideally by creating a second DB user, switching workloads, then dropping the old one to avoid downtime.\n- Review **database audit and connection logs** since the commit for unknown IPs or users.\n- Tell the owners of the audit finding what we did.\n\nLong-term design:\n- Keep secrets in **Azure Key Vault** and deliver them using the **Secrets Store CSI driver** or **External Secrets Operator**, authenticated by **workload identity** so no bootstrap secret exists in Git.\n- Turn on **etcd encryption at rest**, tight **RBAC** on `secrets`, and prefer mounted files to env vars, which leak into logs and crash dumps.\n- **Secret scanning** with push protection and pre-commit hooks.\n- Move toward **passwordless** auth, for example managed identity to Azure Database for PostgreSQL, and **rotate on a schedule**.\n\nThe lesson is that prevention beats cleanup: make the secure path the easy path.',
    followUps: [
      'How do you rotate without downtime when many pods hold the old password?',
      'Why can env-var secrets be riskier than mounted files?',
      'What is the difference between Sealed Secrets and External Secrets?',
    ],
    mistakes: [
      'Deleting the file and force-pushing without rotating the credential.',
      'Believing base64 provides confidentiality.',
      'Rotating the password but forgetting to update a consumer, causing an outage.',
    ],
  },

  // ───────── dv-azure ─────────
  {
    id: 'iv-dv-aks-cost',
    chapter: 'dv-azure',
    lesson: 'dv-aks-architecture',
    title: 'AKS bill doubled: find the savings',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'The monthly AKS spend rose from 8,000 to 16,000 USD in a quarter. The cluster has 30 nodes (Standard_D8s_v5), average CPU utilisation is 18%, and development namespaces run 24/7. Present a plan to cut at least 35% without hurting reliability.',
    clarify: [
      'How do pod resource requests compare with actual usage?',
      'Which workloads are production, and what are their SLOs?',
      'Do we use autoscaling, reserved instances or spot nodes?',
      'What else contributes: storage, egress, Log Analytics ingestion, load balancers?',
    ],
    hints: [
      'Low utilisation with many nodes suggests over-requested resources.',
      'Cost often hides in logging and orphaned disks, not just VMs.',
      'Different workload classes can use different node pools.',
    ],
    approach: [
      'Break down cost by resource and namespace with Azure Cost Management and a tool such as OpenCost or the AKS cost analysis add-on.',
      'Right-size: compare requests and limits with real usage (VPA recommendations, Prometheus) and reduce padded requests so more pods fit per node.',
      'Enable the cluster autoscaler and HPA so nodes scale with demand, and set sane minimums.',
      'Shut down dev and test namespaces or node pools outside working hours, and use the free or cheaper tier for non-production.',
      'Use spot node pools for tolerant batch and CI workloads, and reserved instances or savings plans for the steady baseline.',
      'Trim logging ingestion, delete orphaned disks and unused public IPs, and review egress; then track cost per service monthly.',
    ],
    tradeoffs: [
      'Spot nodes — up to 60 to 90% cheaper, but can be evicted at any time.',
      'Reserved instances — large discount for steady load, but a commitment that reduces flexibility.',
      'Tighter requests — better bin packing, but risk of throttling or OOM if set too low.',
    ],
    answer:
      'I would work in order of **visibility, right-sizing, elasticity, then pricing**.\n\nFirst I need to see where the money goes: compute is usually 70% of the bill, but **Log Analytics ingestion, premium disks and egress** often hide extra. Cost Management and **OpenCost** give per-namespace numbers.\n\nWith **18% average CPU** on 30 nodes the biggest lever is **right-sizing**. Pods typically request far more than they use. I compare requests with real usage from Prometheus or **VPA recommendations** and lower them gradually, with limits that avoid throttling. That alone may let the cluster shrink to 18 or 20 nodes.\n\nNext, **elasticity**: the **cluster autoscaler** plus **HPA** so capacity follows load, and **scheduled scale-down** of dev and test node pools at night and on weekends, which is roughly 65% of the hours.\n\nThen **pricing**: a **spot** pool for CI and batch jobs, and **reserved instances or a savings plan** for the stable production baseline.\n\nI would validate each change with SLO dashboards and make changes one at a time. Target: around 40% reduction while production keeps headroom and PodDisruptionBudgets.',
    followUps: [
      'How do you choose between VPA and HPA for a service?',
      'What are the risks of putting production workloads on spot nodes?',
      'How would you stop cost from creeping up again?',
    ],
    mistakes: [
      'Cutting node counts before lowering pod requests, causing unschedulable pods.',
      'Putting stateful or latency-critical services on spot nodes.',
      'Ignoring logging and storage costs.',
    ],
  },
  {
    id: 'iv-dv-iac-drift',
    chapter: 'dv-azure',
    lesson: 'dv-infrastructure-as-code',
    title: 'Terraform drift after a manual portal change',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'During an incident an engineer widened a network security group rule in the Azure Portal to port 0–65535 to debug. A week later, `terraform plan` shows a diff, and someone suggests simply running `apply` on Friday afternoon. How do you handle drift, and how do you stop manual changes in future?',
    clarify: [
      'Was the portal change an intentional improvement or just a debug leftover?',
      'Is the Terraform state stored remotely with locking?',
      'Who can modify resources in the portal today?',
      'What does the plan change besides the NSG rule?',
    ],
    hints: [
      'Read the plan carefully before applying anything.',
      'Drift is a symptom: ask about access and process.',
      'A debug rule opening all ports is also a security issue.',
    ],
    approach: [
      'Read the full plan; identify every changed resource and check no destructive changes (destroy or replace) are hidden.',
      'Decide per change whether the code or the cloud is right: if the portal change was useful, codify it by updating the Terraform; if it was debug, let apply revert it.',
      'Apply through the pipeline after review, in a low-risk window rather than Friday evening, and confirm the NSG is tight again.',
      'Reduce portal write access with RBAC, use break-glass elevation with audit, and alert on out-of-band changes via Azure Activity Log or Policy.',
      'Run scheduled `terraform plan` in CI to detect drift early.',
      'Use remote state with locking and keep plans reviewed as PR artefacts.',
    ],
    tradeoffs: [
      'Auto-apply on drift — keeps cloud aligned with code, but could revert an urgent legitimate fix.',
      'Alert-only on drift — safe, but drift lingers if nobody acts.',
      'Importing portal changes into code — preserves intent, but requires judgement and review.',
    ],
    answer:
      'Drift means reality and **code disagree**. I would not blindly apply, and I would not ignore it either.\n\nFirst I read the **full plan**. I want to see exactly what Terraform wants to change and make sure there are no surprise **destroys or replacements** hidden alongside the NSG rule.\n\nThen I decide who is right. A rule opening ports 0 to 65535 is almost certainly a **debug leftover and a security exposure**, so Terraform reverting it is correct. If instead the portal change fixed something real, I would **codify it** in the Terraform and review it as a normal PR.\n\nThe apply goes through the **pipeline**, reviewed, and not at 5 pm on Friday, then I verify the effective NSG rules.\n\nPrevention is about process:\n- **RBAC**: most engineers get read-only on production; changes happen via PRs. A **break-glass** role with audit for incidents.\n- **Azure Policy** and Activity Log alerts for out-of-band changes.\n- A **scheduled `terraform plan`** job that reports drift.\n- **Remote state with locking** to avoid concurrent applies.\n\nDrift is a symptom of missing trust in the pipeline during incidents, so I would also make emergency changes via code fast.',
    followUps: [
      'What does `terraform import` do and when would you use it?',
      'How do you protect against accidental destroys of a database?',
      'Why remote state with locking?',
    ],
    mistakes: [
      'Applying without reading the plan.',
      'Leaving the all-ports rule in place because it is “working”.',
      'Granting everyone portal contributor rights permanently.',
    ],
  },

  // ───────── dv-cd ─────────
  {
    id: 'iv-dv-zero-downtime-release',
    chapter: 'dv-cd',
    lesson: 'dv-deployment-strategies',
    title: 'Zero-downtime release plan for a payments API',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'You are releasing a new version of a payments API handling 800 requests per second on AKS (12 replicas). Any failed payment costs money and trust. Design the release so users see no downtime, a bad version is detected within minutes, and rollback is fast.',
    clarify: [
      'Does the release include a database schema change?',
      'Can two versions run side by side, and are the APIs backward compatible?',
      'Do we have per-version metrics and a traffic-splitting capability (ingress, service mesh, Argo Rollouts)?',
      'How long do in-flight requests take to finish?',
    ],
    hints: [
      'Think about the three phases: start safely, shift traffic gradually, finish cleanly.',
      'Old and new versions will coexist, so compatibility matters.',
      'Connection draining and probes are part of zero-downtime.',
    ],
    approach: [
      'Make changes backward compatible, using expand and contract for the database so v1 and v2 both work against the same schema.',
      'Configure readiness probes, `maxUnavailable: 0`, `maxSurge` of a few pods, and a PodDisruptionBudget so capacity never drops.',
      'Handle shutdown: `preStop` delay and `terminationGracePeriodSeconds` so in-flight requests drain after SIGTERM.',
      'Canary: route 1%, then 5%, 25%, 50%, 100% of traffic, with automated analysis on error rate, latency and payment success rate; abort and roll back on threshold breach.',
      'Keep the previous ReplicaSet or Helm revision ready for instant rollback; feature flags decouple deploy from release.',
      'After full rollout and a soak period, run the contract step of the migration and clean up.',
    ],
    tradeoffs: [
      'Rolling update — simple and built in, but little control over exposure and slower detection.',
      'Blue-green — instant switch and rollback, but doubles capacity during release.',
      'Canary with analysis — smallest blast radius, but needs traffic splitting and good metrics.',
    ],
    answer:
      'For payments I want **small blast radius, automatic detection and instant rollback**. I would use a **canary** with automated analysis, for example Argo Rollouts or a mesh-based split.\n\nFirst, **compatibility**: while versions coexist, both must work with the same database. Schema changes follow **expand and contract**: add nullable columns or new tables first, deploy code that writes both, and remove the old structure only after the rollout is complete.\n\nSecond, **capacity safety** in the Deployment: `maxUnavailable: 0`, a small `maxSurge`, **readiness probes** so pods only get traffic when ready, a **PodDisruptionBudget**, and graceful shutdown with a `preStop` sleep plus a grace period longer than the slowest request so in-flight payments **drain**.\n\nThird, the rollout: shift **1%, 5%, 25%, 50%, 100%**, pausing at each step while analysis compares the canary against baseline on **error rate, p99 latency and payment success rate**. Breach means automatic abort and rollback within a minute.\n\nFourth, **feature flags** so risky behaviour can be switched off without redeploying, and the previous revision kept warm for `rollout undo`. I would finish with a soak period before the contract migration.',
    followUps: [
      'How do you handle a non-backward-compatible schema change?',
      'What metrics define a failing canary, and how do you avoid false alarms at 1% traffic?',
      'How does blue-green differ in cost and risk?',
    ],
    mistakes: [
      'Dropping or renaming a column in the same release as the code change.',
      'Ignoring graceful shutdown, so in-flight payments fail on pod termination.',
      'Canary without automated metrics, relying on someone watching a dashboard.',
    ],
  },
  {
    id: 'iv-dv-gitops-rollback',
    chapter: 'dv-cd',
    lesson: 'dv-gitops-argocd',
    title: 'GitOps: someone kubectl-edited production',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'You run Argo CD with auto-sync and self-heal enabled. During an incident an on-call engineer scales a Deployment to 10 replicas with `kubectl scale`, and a minute later it returns to 4. They are confused and annoyed. Explain what happened, and how you would handle emergency changes and rollbacks in a GitOps workflow.',
    clarify: [
      'Is self-heal enabled for this application?',
      'Is there an HPA also managing replicas?',
      'How fast can an emergency change be merged to the config repo?',
      'Who has direct kubectl write access to production?',
    ],
    hints: [
      'Argo CD continually compares live state with Git.',
      'Git is the source of truth, including for rollbacks.',
      'Replica count can be owned by Git or by an autoscaler, but not both.',
    ],
    approach: [
      'Explain that Argo CD detected drift between live and Git, and **self-heal** reverted it to the declared 4 replicas.',
      'For emergencies, change the value in Git (a fast-tracked PR, or pause auto-sync on that app temporarily with a record of who and why).',
      'If an HPA owns replicas, remove `replicas` from the manifest or ignore that field in Argo CD to avoid a fight.',
      'For rollback, revert the commit in the config repo rather than `kubectl rollout undo`, so Git remains the truth and history shows the event.',
      'Restrict direct write access with RBAC and use audit logs; give a documented break-glass procedure.',
      'Review the incident to keep the emergency path fast enough that nobody wants to bypass it.',
    ],
    tradeoffs: [
      'Self-heal on — enforces consistency and removes drift, but fights legitimate emergency actions.',
      'Self-heal off — flexible in incidents, but drift can accumulate silently.',
      'Pull-based GitOps — secure with no cluster credentials in CI, but changes are only as fast as the sync and review.',
    ],
    answer:
      'What happened is GitOps working as designed. Argo CD continuously compares **live cluster state with Git**; `kubectl scale` created **drift**, and **self-heal** reconciled it back to the 4 replicas declared in the repo. Git is the single source of truth, which gives auditability and consistent environments.\n\nFor emergencies I give on-call an explicit path:\n- Change the value in the **config repo** through a fast-tracked PR; with auto-sync it applies in a minute or two.\n- If seconds matter, **pause auto-sync** for that application, make the change, and re-enable it afterwards, with a note of who and why. That is the documented **break-glass** step.\n\nIf an **HPA** manages replicas, the manifest should not hard-code `replicas`, or Argo CD and the HPA fight; I would remove the field or configure `ignoreDifferences`.\n\nFor **rollbacks** I **revert the commit** in the config repo, so the history shows the rollback and Git matches the cluster. `kubectl rollout undo` would just be undone by self-heal.\n\nI would also restrict direct production `kubectl` write access via RBAC, so Git is the normal path.',
    followUps: [
      'What is the difference between push-based CD and GitOps pull-based CD?',
      'How do you manage secrets in a GitOps repo?',
      'How would you structure repos for multiple environments?',
    ],
    mistakes: [
      'Fighting Argo CD with repeated kubectl commands.',
      'Hard-coding replicas while also using an HPA.',
      'Disabling sync permanently and forgetting to turn it back on.',
    ],
  },

  // ───────── dv-prod ─────────
  {
    id: 'iv-dv-slo-alerting',
    chapter: 'dv-prod',
    lesson: 'dv-observability',
    title: 'Define SLOs and stop paging for noise',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'On-call receives 140 alerts a week, 85% are non-actionable (CPU above 80%, a single pod restart, disk at 70%). People mute channels. A customer-facing API has no defined SLO. Redesign monitoring and alerting.',
    clarify: [
      'What do users actually care about: availability, latency, correctness?',
      'Which alerts historically led to real action?',
      'What is the current on-call rotation and escalation process?',
      'Do we have request-level metrics (rate, errors, duration)?',
    ],
    hints: [
      'Alert on symptoms users feel, not on every cause.',
      'An error budget turns reliability into a measurable number.',
      'Every page should be actionable and have a runbook.',
    ],
    approach: [
      'Define SLIs for the key user journeys (success ratio, p99 latency) and set SLOs, for example 99.9% success over 30 days.',
      'Compute the error budget and alert on burn rate with multi-window rules (fast burn pages, slow burn creates a ticket).',
      'Audit existing alerts: delete or demote any that nobody acted on; cause-based metrics (CPU, restarts) become dashboards or low-priority tickets.',
      'Keep a few cause alerts only where they predict imminent failure (disk will fill in 4 hours, certificate expiring).',
      'Attach a runbook, owner and severity to every paging alert; route by severity and service.',
      'Review alerts monthly: page count per week, actionable percentage, and time to acknowledge.',
    ],
    tradeoffs: [
      'Symptom-based SLO alerts — fewer, meaningful pages, but need good instrumentation to find the cause.',
      'Cause-based threshold alerts — easy to set up, but noisy and often not user-impacting.',
      'Tighter SLO (99.99%) — better user experience, but little error budget and high cost.',
    ],
    answer:
      'The principle is **page on user-visible symptoms, not on every possible cause**.\n\nI start by defining **SLIs and SLOs** for the API with product input. For example the SLI is the ratio of successful requests under 500 ms, and the SLO is **99.9% over 30 days**. That yields an **error budget** of about 43 minutes of failure per month.\n\nThen I alert on **burn rate**. A fast burn, for example consuming budget at 14x for 5 minutes and 1 hour together, **pages** someone. A slow burn at 2x to 3x over several hours creates a **ticket**. Multi-window rules cut false positives.\n\nNext I clean up existing alerts. If an alert has not led to action in the last quarter, I delete it or turn it into a **dashboard panel**. CPU above 80% and a single pod restart are not user impact. I keep a few **predictive** alerts: disk full in 4 hours, certificate expiry, queue backlog growing.\n\nEvery page needs an **owner, severity and runbook**. I would track pages per week and the percentage actionable, aiming for fewer than 2 pages per on-call shift. When the budget is burned, feature work yields to reliability work.',
    followUps: [
      'What is the difference between an SLI, SLO and SLA?',
      'What does burn rate mean?',
      'How do you pick an SLO number for a new service?',
    ],
    mistakes: [
      'Setting SLOs at 100% or without any link to user experience.',
      'Keeping every old alert “just in case”.',
      'Paging without a runbook or clear owner.',
    ],
  },
  {
    id: 'iv-dv-autoscale-spike',
    chapter: 'dv-prod',
    lesson: 'dv-scaling',
    title: 'Flash-sale traffic and slow autoscaling',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'A flash sale sends traffic from 200 to 3,000 requests per second within 90 seconds. HPA scales on CPU at 70%, but pods need 40 seconds to start and new nodes take 4 minutes. Users saw 6 minutes of errors last time. Make the system survive the next sale.',
    clarify: [
      'Is the sale time known in advance?',
      'What is the capacity of one pod and the bottleneck: CPU, database connections, a downstream API?',
      'Can some functions degrade gracefully (queue, cache, static pages)?',
      'What are the budget limits for pre-scaling?',
    ],
    hints: [
      'Reactive autoscaling is slower than the spike; use predictable knowledge.',
      'Scaling the app tier may just move the bottleneck to the database.',
      'Consider ways to absorb load instead of serving it live.',
    ],
    approach: [
      'Pre-scale for planned events: raise HPA `minReplicas` and node pool minimum (or scheduled scaling with KEDA cron) before the sale.',
      'Cut startup time: smaller image, lighter initialisation, startup probes, pre-pulled images, and over-provisioned “pause pods” that give headroom nodes.',
      'Scale on a better signal such as requests per second or queue length (KEDA) instead of lagging CPU, and use a faster scale-up policy.',
      'Protect the bottleneck: connection pooling, read replicas or caching, rate limiting and load shedding with 429 plus Retry-After.',
      'Absorb bursts: CDN for static content, queue for non-immediate work such as order emails, and a waiting-room page for extreme peaks.',
      'Load test the plan beforehand at 1.5x expected peak and rehearse rollback of the pre-scale.',
    ],
    tradeoffs: [
      'Pre-scaling — reliable for known events, but pays for idle capacity.',
      'Overprovisioning pause pods — nodes ready in seconds, but a constant cost.',
      'Load shedding — protects the core system, but some users get rejected.',
    ],
    answer:
      'The failure is simple arithmetic: traffic grows in **90 seconds**, while HPA reaction, pod start of 40 seconds and a **4-minute node provisioning** take over 5 minutes. **Reactive scaling cannot win here**, so I combine foreknowledge and absorption.\n\nFirst, because the sale is **scheduled**, I **pre-scale**: raise `minReplicas` and the node pool minimum shortly before, or use a **KEDA cron scaler**, then scale back afterwards.\n\nSecond, make reactive scaling faster for the unexpected: scale on **requests per second or queue depth** instead of CPU, set aggressive scale-up policy, shrink pod start time with a lighter image and a startup probe, and keep **low-priority pause pods** that reserve spare node capacity and are evicted instantly when real pods need room.\n\nThird, find the **real bottleneck**. If it is the database, adding pods makes it worse. I would use **connection pooling**, a **cache** and read replicas.\n\nFourth, **absorb and shed**: a **CDN** for static content, a **queue** for non-urgent work, and **rate limiting with 429 and Retry-After** to protect the core checkout path.\n\nFinally a **load test at 1.5x** expected peak, before the event, to prove the plan.',
    followUps: [
      'HPA vs KEDA: when do you choose each?',
      'What is the cluster autoscaler waiting on when a pod is Pending?',
      'How do you test autoscaling behaviour safely?',
    ],
    mistakes: [
      'Scaling only the stateless tier and ignoring the database limit.',
      'Relying purely on CPU-based HPA for a sharp spike.',
      'Never load testing before the event.',
    ],
  },

  // ───────── dv-observe ─────────
  {
    id: 'iv-dv-latency-investigation',
    chapter: 'dv-observe',
    lesson: 'dv-tracing-opentelemetry',
    title: 'p99 latency tripled: which signal first?',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'Since 14:10 the checkout p99 rose from 400 ms to 1.3 s; p50 is unchanged and error rate is flat. The request passes through an ingress, checkout, inventory, pricing and Postgres. You have Prometheus, Grafana, Loki and Jaeger. Describe how you find the cause using metrics, logs and traces.',
    clarify: [
      'What was deployed or changed around 14:10 (code, config, traffic, infrastructure)?',
      'Are all endpoints and all pods affected, or a subset?',
      'Is the slowness in one downstream hop?',
      'Did traffic volume or request mix change?',
    ],
    hints: [
      'p50 unchanged and p99 up means a subset of requests is slow.',
      'Metrics tell you where and when, traces tell you which hop, logs tell you why.',
      'Start by correlating with changes.',
    ],
    approach: [
      'Check the change timeline: deploys, config, scaling events, and infrastructure alerts around 14:10.',
      'In Grafana, slice latency by endpoint, pod, version and status to see whether the slowness is concentrated.',
      'Look at saturation metrics (CPU throttling, memory, connection pool wait, GC, DB active connections) for the affected component.',
      'Open slow traces in Jaeger (filter duration above 1 s) and compare spans with a normal trace to find which hop grew, for example an inventory DB query.',
      'Use trace IDs to jump to Loki logs for that service and read the slow query, retries or timeouts.',
      'Confirm with a fix or rollback, then add the missing metric, alert or index to detect it sooner.',
    ],
    tradeoffs: [
      'Head-based trace sampling at 1% — cheap, but may miss rare slow requests.',
      'Tail-based sampling — keeps slow and error traces, but needs a collector with buffering.',
      'Higher-cardinality labels — finer slicing, but expensive and can overwhelm Prometheus.',
    ],
    answer:
      'A p99 jump with a stable p50 tells me **a minority of requests got much slower**, probably one code path, one pod, or a lock or queue effect. I use the three signals in order: **metrics for where, traces for which hop, logs for why**.\n\nFirst, the **timeline**: anything deployed, scaled or reconfigured at 14:10. Changes explain most incidents.\n\nSecond, **metrics**: in Grafana I break checkout latency down by endpoint, pod and version. If one pod is slow, I suspect node or noisy neighbour; if one endpoint, a code path. I check **saturation**: CPU throttling, connection pool wait, DB active connections and lock waits, GC pauses.\n\nThird, **traces**: in Jaeger I filter for duration over a second and compare to a healthy trace. The wide span, say a **200 ms to 900 ms inventory query**, identifies the hop. Exemplars or trace IDs link the dashboard point directly to a trace.\n\nFourth, **logs** in Loki, queried by that trace ID, show the slow SQL, retry loops or timeouts.\n\nThen I fix or roll back, and add the missing alert, for example on **p99 per dependency**. For future incidents I would use **tail-based sampling** so slow traces are always kept.',
    followUps: [
      'What are exemplars in Prometheus?',
      'Why can averages hide this problem?',
      'How do you propagate trace context across services and queues?',
    ],
    mistakes: [
      'Looking at averages or p50 only.',
      'Jumping to logs without narrowing down by metrics and traces first.',
      'Adding high-cardinality labels such as user ID to metrics.',
    ],
  },
  {
    id: 'iv-dv-log-cost',
    chapter: 'dv-observe',
    lesson: 'dv-logging-stack',
    title: 'Logging costs 9,000 USD a month',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'Cluster logs ingested into a managed log workspace cost 9,000 USD per month at 1.5 TB per day. Engineers complain that searches are slow and they still cannot find the relevant lines. Reduce cost and make logs more useful.',
    clarify: [
      'Which namespaces and services produce the most volume?',
      'What is the retention requirement for compliance versus debugging?',
      'Are logs structured, and do they carry trace IDs?',
      'Which logs have ever been used in an investigation?',
    ],
    hints: [
      'Find the top producers before changing anything.',
      'Not all logs need the same tier or retention.',
      'Structure beats volume.',
    ],
    approach: [
      'Measure volume by namespace, service and level to find the top 5 sources; debug logs and health-check noise are usual suspects.',
      'Set log levels sensibly in production (info or warn) and drop known noise at the agent (health probes, repetitive lines) with filtering.',
      'Use structured JSON logs with consistent fields (service, level, trace_id) so queries are precise.',
      'Tier retention: short hot retention (7 to 14 days) for search, cheaper archive or object storage for compliance, with different rules per log type.',
      'Consider a label-indexed system like Loki for cheaper storage, or sampling for very high-volume, low-value logs.',
      'Convert frequently queried counts to metrics, which are far cheaper than logs, and review volume monthly.',
    ],
    tradeoffs: [
      'Sampling logs — large savings, but may drop the one line you need.',
      'Loki-style label indexing — cheap storage and ingestion, but full-text search is slower.',
      'Short retention — lower cost, but limits long-tail investigations and audits.',
    ],
    answer:
      'I would start with **measurement**: ingestion by namespace, service and log level. Usually a few noisy sources, such as debug logging left on, access logs for health probes, or a retry loop spewing errors, account for most of the 1.5 TB.\n\nSavings, in order of safety:\n- **Fix the producers**: production level at info or warn, remove log-in-a-loop, and drop **health-check and probe** lines at the collector.\n- **Tier retention**: 7 to 14 days hot and searchable, longer in **cheap archive storage** to meet compliance. Audit logs have their own policy.\n- **Cheaper backend** for bulk application logs, for example Loki, which indexes labels not full text.\n- **Sampling** only for very high-volume, low-value logs, and never for errors.\n\nFor usefulness: **structured JSON logs** with `service`, `level`, `trace_id`, so a trace in Jaeger links straight to its logs. Repeated questions like “how many 5xx per minute?” should be **metrics**, not log queries.\n\nI would set a **per-team volume budget** with a monthly report, so cost stays visible. A realistic target is a 50 to 70% reduction without losing diagnosability.',
    followUps: [
      'What would you never sample or drop?',
      'How do you avoid logging personal data or secrets?',
      'Loki vs Elasticsearch: when would you pick each?',
    ],
    mistakes: [
      'Cutting retention to a day with no thought for compliance.',
      'Logging unstructured strings that cannot be queried reliably.',
      'Using logs to compute metrics that Prometheus should hold.',
    ],
  },

  // ───────── dv-scale ─────────
  {
    id: 'iv-dv-hpa-not-scaling',
    chapter: 'dv-scale',
    lesson: 'dv-hpa-vpa',
    title: 'HPA shows <unknown> and never scales',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      '`kubectl get hpa` shows `TARGETS: <unknown>/70%` with MINPODS 2, MAXPODS 10, and the deployment is stuck at 2 replicas while CPU is clearly high. Another HPA in the same cluster works fine. Diagnose.',
    clarify: [
      'Is metrics-server installed and healthy?',
      'Do the pods define CPU requests?',
      'Is the HPA targeting the right Deployment and namespace?',
      'What does `kubectl describe hpa` say in the Conditions and Events?',
    ],
    hints: [
      'Utilisation is a percentage of something.',
      'The HPA needs a source of metrics.',
      'Compare with the working HPA to find the difference.',
    ],
    approach: [
      'Run `kubectl describe hpa` and read the Conditions: AbleToScale, ScalingActive, and the event message (for example “missing request for cpu”).',
      'Check that the pods set `resources.requests.cpu`; percentage utilisation is relative to the request, so without it HPA cannot compute a target.',
      'Verify metrics-server with `kubectl top pods` and `kubectl get apiservice v1beta1.metrics.k8s.io`.',
      'Confirm `scaleTargetRef` kind, name and namespace match, and that all containers (including sidecars) have requests.',
      'Fix and watch the HPA compute a value; then tune thresholds and behaviour (stabilisation window, scale-up policy).',
      'Add a policy or admission check so workloads cannot be deployed without requests.',
    ],
    tradeoffs: [
      'Scale on CPU utilisation — simple and built in, but lags and misleads for IO-bound apps.',
      'Scale on custom metrics (RPS, queue length) — closer to real demand, but needs an adapter or KEDA.',
      'Fixed replicas — predictable, but wasteful or unsafe under variable load.',
    ],
    answer:
      'An `<unknown>` target means the HPA **cannot compute the metric**. I would go through three causes.\n\nFirst, `kubectl describe hpa` shows **Conditions and Events**. A message like “failed to get cpu utilization: missing request for cpu” is the most common culprit: **CPU utilisation is a percentage of the pod’s request**, so if the Deployment has no `resources.requests.cpu` the HPA has nothing to divide by. With a sidecar, **every container** must declare requests, and the missing one is often the sidecar.\n\nSecond, **metrics-server**: `kubectl top pods` should return numbers, and the `v1beta1.metrics.k8s.io` APIService should be Available. If not, HPA has no data at all.\n\nThird, check `scaleTargetRef` for a typo or wrong namespace.\n\nSince the other HPA works, comparing the two Deployment specs would quickly expose the difference, probably the missing request.\n\nAfter the fix I tune behaviour: a short scale-up stabilisation and a longer scale-down window to avoid flapping. Long term I would enforce **requests via admission policy** and consider **KEDA** for event-driven or RPS-based scaling when CPU is a poor signal.',
    followUps: [
      'Why shouldn’t HPA and VPA both act on CPU for the same workload?',
      'What does the stabilisation window do?',
      'How would you scale a queue-consumer on backlog length?',
    ],
    mistakes: [
      'Raising maxReplicas without checking why metrics are unavailable.',
      'Forgetting that sidecar containers need requests too.',
      'Setting requests equal to limits blindly, which wastes capacity.',
    ],
  },
  {
    id: 'iv-dv-chaos-experiment',
    chapter: 'dv-scale',
    lesson: 'dv-chaos-resilience',
    title: 'Plan a chaos experiment for a zone failure',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'Your AKS cluster spans three availability zones. Leadership claims “we survive a zone outage” but it has never been tested. Plan an experiment that proves or disproves it with minimal risk to customers.',
    clarify: [
      'What is the steady-state definition: which SLIs must hold?',
      'Are pods, nodes and storage actually spread across zones?',
      'Can we run the first experiment in staging, and is there a production-safe blast radius?',
      'Who is on call and what is the abort mechanism?',
    ],
    hints: [
      'A chaos experiment starts with a hypothesis and steady state.',
      'Check the design assumptions first: spread constraints, PDBs, zonal disks.',
      'Start small and have a stop button.',
    ],
    approach: [
      'State a hypothesis: with one zone lost, p99 latency stays under 500 ms and error rate under 0.1% after a recovery window.',
      'Review readiness: topology spread constraints, anti-affinity, enough capacity (N+1 zone) and replicated or zone-redundant data stores.',
      'Run in staging first with a load generator; simulate loss by cordoning and draining all nodes in one zone or using a fault-injection tool (Azure Chaos Studio, Chaos Mesh).',
      'Then run a production game day during low traffic with an agreed time window, observers, and an abort button that restores the zone.',
      'Observe SLIs, rescheduling time, autoscaler behaviour, DNS and load balancer health, and data store failover.',
      'Record findings, fix gaps (for example PVCs pinned to one zone), and repeat; automate smaller experiments in CI or on a schedule.',
    ],
    tradeoffs: [
      'Staging experiments — safe, but may not mirror production scale and traffic.',
      'Production game day — real evidence, but needs guardrails and stakeholder buy-in.',
      'Continuous automated chaos — builds lasting resilience, but requires mature observability and rollback.',
    ],
    answer:
      'I would run it as a proper **experiment: hypothesis, steady state, controlled blast radius, abort condition, learning**.\n\nThe hypothesis: “With one of three zones lost, user-facing **error rate stays below 0.1% and p99 below 500 ms** after at most two minutes of recovery.”\n\nBefore breaking anything I review the design. Are pods spread with **topology spread constraints**? Do we have **N+1 zone capacity**, meaning the two remaining zones can carry 100% of traffic? Are **PodDisruptionBudgets** sane? Are disks and databases **zone-redundant**? A single-zone PVC or a one-zone Redis would already disprove the claim.\n\nThen I run it in **staging with synthetic load** by cordoning and draining one zone’s nodes, or using **Azure Chaos Studio** or Chaos Mesh. Fix what we find, then repeat as a **production game day** at low traffic with observers, a communication plan and a clear **abort switch**.\n\nI watch the SLIs, reschedule time, autoscaler behaviour, load balancer health probes and database failover.\n\nEvery finding becomes a ticket. Over time I automate smaller experiments, because resilience that is not exercised decays.',
    followUps: [
      'How do you pick the blast radius for the first production experiment?',
      'What are common hidden single points of failure on AKS?',
      'How does this relate to error budgets?',
    ],
    mistakes: [
      'Running chaos without a hypothesis or abort condition.',
      'Skipping observability, so the result is unclear.',
      'Assuming multi-zone nodes means multi-zone application and data.',
    ],
  },

  // ───────── dv-journey ─────────
  {
    id: 'iv-dv-end-to-end-pipeline',
    chapter: 'dv-journey',
    lesson: 'dv-end-to-end',
    title: 'Design the full path from commit to production',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 15,
    prompt:
      'Design the end-to-end delivery pipeline for a team of 20 shipping 10 microservices to AKS with a PostgreSQL backend: from commit to live customers. Requirements: several releases a day, audit trail, security scanning, no manual steps for normal releases, and quick rollback.',
    clarify: [
      'Compliance needs: approvals, separation of duties, retention of evidence?',
      'Environments needed: dev, staging, production, ephemeral preview?',
      'Where do secrets live and how are they accessed?',
      'How do database migrations fit in the release?',
    ],
    hints: [
      'Walk through the journey in stages and name the gate at each.',
      'Build once, promote the same artifact.',
      'Separate CI (artifact) from CD (deployment state).',
    ],
    approach: [
      'Source: trunk-based development with short-lived branches, PRs with review, required checks and branch protection.',
      'CI on each PR: lint, unit tests, SAST and dependency scan, build image once, scan it, sign it, push to ACR tagged with the commit SHA.',
      'Config repo (GitOps): a pipeline bumps the image tag in a manifest or Helm values per environment via PR or automated commit.',
      'CD: Argo CD syncs dev automatically, staging after integration and smoke tests, production through a canary with automated analysis; approvals only where compliance requires.',
      'Database: backward-compatible migrations run as a pre-deploy job using expand and contract.',
      'Operate: secrets from Key Vault via workload identity, observability with SLO alerts, rollback by reverting the config commit, and audit trail from Git plus pipeline logs.',
    ],
    tradeoffs: [
      'Fully automated production deploys — fast, but need strong tests, canary and observability.',
      'Manual approval gate — satisfies auditors, but slows delivery and encourages bigger batches.',
      'Monorepo vs polyrepo for services — shared tooling vs team independence, each with CI complexity.',
    ],
    answer:
      'I would build it around one rule: **build once, promote the same immutable artifact, and let Git describe what runs**.\n\n**Source**: trunk-based development, short-lived branches, PRs with review and required status checks.\n\n**CI**: on every PR run lint, unit tests, **SAST and dependency scanning**. On merge, build the image **once**, scan it for CVEs, **sign** it, and push to ACR tagged with the **commit SHA**. No rebuilds later.\n\n**CD via GitOps**: the pipeline updates the image tag in a **config repo**. **Argo CD** syncs dev automatically, staging after smoke and integration tests, and production via a **canary** with automated analysis on error rate and latency. Approvals appear only where compliance demands them.\n\n**Database**: migrations are **backward compatible (expand and contract)** and run as a pre-sync job, so old and new versions coexist.\n\n**Operations**: secrets from **Key Vault via workload identity**, **SLO-based alerting**, and **rollback by reverting the config commit**. The **audit trail** is Git history plus pipeline logs and image signatures.\n\nI would track the four **DORA metrics** to confirm that several releases a day are safe, and review the pipeline itself regularly as a product.',
    followUps: [
      'Where would you put manual approvals and why?',
      'How do you ensure only signed images can run?',
      'How do you handle a hotfix that must skip staging soak?',
    ],
    mistakes: [
      'Rebuilding the image for each environment.',
      'Letting CI hold broad cluster credentials instead of pull-based deploys.',
      'Treating the database migration as an afterthought.',
    ],
  },
  {
    id: 'iv-dv-incident-troubleshoot',
    chapter: 'dv-journey',
    lesson: 'dv-troubleshooting',
    title: 'Users get 502s after the ingress upgrade',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'After upgrading the ingress controller, about 20% of requests to `api.example.com` return 502 Bad Gateway. `kubectl get pods` shows all backend pods Running and Ready. The failures started exactly at the upgrade and affect all services. How do you systematically find the cause?',
    clarify: [
      'Which controller version changed, and are there release notes about breaking changes?',
      'Do all ingress controller pods show the same behaviour?',
      'What do the controller logs report for the failing requests (upstream errors, timeouts, resets)?',
      'Does hitting a backend Service directly from inside the cluster work?',
    ],
    hints: [
      'Walk the request path hop by hop: client, load balancer, ingress, service, endpoints, pod.',
      'The upgrade is the key change; what defaults might have changed?',
      'Partial failure often means one of several replicas or a connection-reuse issue.',
    ],
    approach: [
      'Confirm scope and timeline, and consider rolling back the controller immediately if impact is significant (Helm rollback).',
      'Read ingress controller logs for the 502s: “upstream prematurely closed connection”, “connection reset”, or “no live upstreams”.',
      'Check Service endpoints (`kubectl get endpoints`) and selectors, and curl the Service and pod directly from a debug pod to isolate whether backends are fine.',
      'Compare controller pods: if only some replicas fail, check the node, version and config for each.',
      'Review changed defaults and annotations in the new version: upstream keepalive, timeouts, backend protocol, or stricter config validation; compare keep-alive timeouts of the app with the proxy.',
      'Apply the fix (align keep-alive, set annotations), verify with a controlled test, then add synthetic checks and a canary for controller upgrades.',
    ],
    tradeoffs: [
      'Immediate rollback of the controller — fastest mitigation, but delays the planned upgrade.',
      'Fix forward by config tuning — keeps the upgrade, but risks prolonging the impact.',
      'Blue-green ingress controllers — safer upgrades, but twice the load balancer and operational overhead.',
    ],
    answer:
      'I would work hop by hop along the request path, but first reduce impact: if 20% of production requests fail since the upgrade, a **Helm rollback of the controller** is a legitimate first step, and I debug afterwards.\n\nDiagnosis:\n- **Ingress controller logs** for the failing requests. “**upstream prematurely closed connection**” or “connection reset” suggests keep-alive or timeout mismatch; “**no live upstreams**” or 503 hints at endpoints; a pure 502 with connect errors points to the backend.\n- **Isolate the layer**: from a debug pod curl the Service and an individual pod IP. If direct calls are fine, the problem lies in the proxy layer. `kubectl get endpoints` confirms the Service has addresses.\n- **Partial failure** suggests either a subset of controller replicas, or connection reuse: the new controller reuses upstream keep-alive connections longer than the app’s **idle timeout**, so occasionally it sends a request on a connection the app has already closed. The cure is aligning the **app keep-alive timeout** to exceed the proxy’s.\n- Compare **release notes**: changed defaults, annotation behaviour, stricter validation.\n\nAfterwards I add **synthetic probes** and roll out controller upgrades **canary-style** on a second ingress class.',
    followUps: [
      'What is the difference between a 502, 503 and 504 from an ingress?',
      'How would you do a safe, staged ingress controller upgrade?',
      'What is the effect of readiness probes on endpoint membership?',
    ],
    mistakes: [
      'Restarting pods at random instead of tracing the request path.',
      'Not rolling back while customers are failing.',
      'Ignoring release notes of the component that just changed.',
    ],
  },
];

export default scenarios;
