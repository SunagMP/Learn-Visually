import type { Chapter, Lesson } from '../types';

const CD_STAGES = ['Checkout', 'Unit tests', 'Build images', 'Push to ACR', 'Deploy to staging', 'Smoke test', 'Manual approval', 'Deploy to production'];

/* ───────────────────────── Lesson: The CD pipeline ───────────────────────── */
const cdPipeline: Lesson = {
  id: 'dv-cd-pipeline',
  title: 'The CD Pipeline: From Merge to Production',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Every merge to main builds TaskBoard’s images, ships them to staging, tests them, and after a human says yes, puts them in production.',
  bigIdea: 'A CD pipeline is like a car factory’s final line: every car is built, test-driven on the factory track, signed off by an inspector, and only then driven to the showroom.',
  learn: [
    'The difference between continuous delivery and continuous deployment',
    'What TaskBoard’s `cd.yml` does, stage by stage',
    'Why staging and smoke tests come before production',
    'How a manual approval works with GitHub environments or Azure DevOps',
    'Why the same image is promoted, never rebuilt',
  ],
  visual: { type: 'custom', widget: 'PipelineRun' },
  steps: [
    {
      label: 'After CI',
      tag: 'problem',
      title: 'Tested code still has to reach users',
      body:
        'CI has checked TaskBoard’s new code: it builds and the tests pass. But users still have the old version. Someone has to get the new one onto the AKS cluster. Doing that by hand is slow and easy to get wrong. **CD** (continuous delivery) is a robot that carries every good change all the way out.',
      analogy: 'It’s like a car factory where the engine has passed its tests. The car still needs to be finished, test-driven and driven to the showroom.',
      deeper:
        'CI ends with a tested commit (and often an image). Manual releases (“SSH in, `kubectl apply`, hope”) are slow, inconsistent and unaudited, so teams batch changes and releases get scarier.\n\n**CD** automates the path from a merged commit to running software: build once, deploy to staging, verify, promote. TaskBoard’s workflow lives in `.github/workflows/cd.yml` (the Azure DevOps equivalent is a multi-stage `azure-pipelines.yml`).',
      scene: { stages: CD_STAGES, upTo: 2 },
    },
    {
      label: 'Delivery vs deployment',
      tag: 'concept',
      title: 'Continuous delivery vs continuous deployment',
      body:
        'The two words sound the same, but they differ in one place. With **continuous delivery**, every change is ready to go, but a person presses the final button. With **continuous deployment**, there is no button: every change that passes the tests goes straight to users. TaskBoard uses delivery, with one human check before production.',
      analogy: 'Delivery is a factory where every car is ready, but an inspector signs before it leaves. Deployment is a factory where the car drives out the moment it passes the test track.',
      deeper:
        '- **Continuous delivery**: every commit on `main` is releasable and deployed to pre-production automatically; production needs a manual approval.\n- **Continuous deployment**: no manual gate; passing all automated checks is enough.\n\nDeployment requires strong automated tests, progressive delivery (canaries), good monitoring and fast rollback. Many teams start with delivery and remove the gate once their checks are trusted. Either way, deploys should be small and frequent.',
      callout: { kind: 'key', text: 'Delivery = always ready, a human presses go. Deployment = no button, it goes by itself.' },
      scene: { stages: CD_STAGES, upTo: 6 },
    },
    {
      label: 'Trigger',
      tag: 'technique',
      title: 'It starts with a merge to main',
      body:
        'TaskBoard’s `cd.yml` wakes up whenever code is merged into the `main` branch. First it builds the two images, `taskboard-api` and `taskboard-web`. Each one is labelled with the commit’s short code, like `3f2a1c9`. Then they are pushed to the registry `taskboardacr`. The label lets you always trace an image back to its code.',
      analogy: 'It’s like every car getting a serial number stamped on the frame. Months later you can still look up which factory batch it came from.',
      deeper:
        '`on: push: branches: [main]`, then a `build` job:\n\n- `actions/checkout@v4`\n- `azure/login@v2` with `client-id`, `tenant-id`, `subscription-id` (OIDC, `permissions: id-token: write`)\n- `az acr login -n taskboardacr`\n- `docker build -t taskboardacr.azurecr.io/taskboard-api:${{ github.sha }} ./api` (short SHA `3f2a1c9` in practice)\n- `docker push ...`\n\nJob outputs pass the tag to later jobs. Release tags such as `v1.4.0` can be added on top.',
      scene: { stages: CD_STAGES, upTo: 4 },
    },
    {
      label: 'Staging',
      tag: 'concept',
      title: 'A dress rehearsal in staging',
      body:
        '**Staging** is a copy of production that only the team uses. The pipeline deploys the new TaskBoard there first. It has the same setup, the same kind of database and the same settings, just with fake data. If something breaks in staging, no real user notices. It’s the last place to catch surprises.',
      analogy: 'It’s like the factory’s own test track. It has bumps and bends just like real roads, but no customers in the car.',
      deeper:
        'A `deploy-staging` job runs with `environment: staging`. It authenticates via OIDC, runs `az aks get-credentials`, then `helm upgrade --install taskboard ./helm/taskboard -n taskboard-staging -f helm/taskboard/values-staging.yaml --set image.tag=3f2a1c9 --wait --atomic`.\n\nStaging should mirror production: same chart, same Kubernetes version, same ingress and network policies, a separate Flexible Server with realistic (anonymised) data. Differences belong only in the values file.',
      scene: { stages: CD_STAGES, upTo: 5 },
    },
    {
      label: 'Smoke test',
      tag: 'technique',
      title: 'Smoke tests: does it even turn on?',
      body:
        'Right after deploying to staging, the pipeline runs a **smoke test**: a few quick checks to see if the app works at all. Does `/healthz` answer? Can it list tasks? Can it add one? If any check fails, the pipeline stops. Production is never touched, and the team gets an alert.',
      analogy: 'It’s like turning the key in a new car on the test track. If smoke comes out of the engine, it doesn’t go to the showroom.',
      deeper:
        'Smoke tests are fast, shallow end-to-end checks against the deployed environment:\n\n- `curl -fsS https://staging.taskboard.example.com/healthz`\n- `GET /api/tasks` returns 200 and JSON\n- `POST /api/tasks` then `PATCH /api/tasks/:id`, then clean up\n\nRun them as a job step (or a Playwright suite) with retries for warm-up. A failing step fails the job, so `needs:` dependencies skip everything after it. Here `failAt: Smoke test` shows exactly that.',
      callout: { kind: 'warn', text: 'If the smoke test fails, everything after it is skipped. The broken version never reaches users.' },
      scene: { stages: CD_STAGES, failAt: 'Smoke test' },
    },
    {
      label: 'Approval',
      tag: 'technique',
      title: 'A human says “go”',
      body:
        'Staging looks good. Now the pipeline **pauses** and waits. A team lead gets a message: “TaskBoard `3f2a1c9` is ready for production. Approve?” They check the changes and click **Approve**. Only then does the pipeline continue. Every approval is recorded, so you always know who released what, and when.',
      analogy: 'It’s like the quality inspector at the factory gate. The car waits until they sign the form, and the signed form is filed forever.',
      deeper:
        'In GitHub Actions, the `deploy-prod` job declares `environment: production`. In the repo settings, the **production environment** has **required reviewers**, an optional wait timer, and a branch rule (only `main`). Environment secrets/variables and the OIDC subject (`repo:org/taskboard:environment:production`) are scoped to it.\n\nIn Azure DevOps, the same idea is an **Environment** with **Approvals and checks** (approvers, business hours, Azure Monitor alert gate) referenced by a `deployment` job.',
      scene: { stages: CD_STAGES, upTo: 7 },
    },
    {
      label: 'Production',
      tag: 'example',
      title: 'Shipping the same image to production',
      body:
        'After approval, the pipeline deploys to production. It uses the **exact same image**, `3f2a1c9`, that passed in staging. It does not build a new one. A new build might differ in tiny ways. Then a final check confirms that `taskboard.example.com` is healthy. Users get the new TaskBoard without noticing a thing.',
      analogy: 'It’s like driving the very car that passed the test track to the showroom, not building a fresh one and hoping it’s identical.',
      deeper:
        '**Build once, promote everywhere.** Rebuilding per environment risks different dependencies or base-image layers. Promote by tag or, stronger, by digest (`taskboard-api@sha256:…`).\n\n`helm upgrade --install taskboard ./helm/taskboard -n taskboard -f values-prod.yaml --set image.tag=3f2a1c9 --wait --timeout 10m --atomic`\n\nThe Deployment rolls out with readiness probes on `/healthz`; `--atomic` rolls back if it never becomes ready. Record the release (GitHub deployment, release notes, `v1.4.0` tag).',
      scene: { stages: CD_STAGES },
    },
    {
      label: 'Azure DevOps',
      tag: 'tradeoff',
      title: 'Same pipeline, other tools',
      body:
        'GitHub Actions isn’t the only tool. **Azure DevOps Pipelines** does the same job with **stages** and **environments**. **Jenkins** and **GitLab CI** can too. The words and files differ, but the plan is the same: build once, deploy to staging, test, approve, deploy to production. Learn the idea, and any tool will make sense.',
      analogy: 'Different car makers use different machines, but every factory still builds, test-drives, inspects and ships.',
      deeper:
        '`azure-pipelines.yml` sketch: `trigger: [main]`, then `stages:` `Build` (Docker@2 task, `containerRegistry: taskboardacr`), `Staging` and `Production`, each a `deployment:` job with `environment: taskboard-prod` and `strategy: runOnce: deploy: steps:` using `HelmDeploy@0` or `AzureCLI@2`. Authenticate with a **workload identity federation** service connection (no secret).\n\nJenkins uses a `Jenkinsfile` with `stage(...)` and an `input` step for approval; GitLab CI uses `stages:`, `environment:` and `when: manual`.',
      scene: { stages: CD_STAGES, tool: 'azdo', upTo: 6 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Delivery**: always ready, a human approves. **Deployment**: fully automatic.\n- Merge to `main` → build and push images → staging → smoke test → approval → production.\n- A failed smoke test stops the line before users are hit.\n- Approvals are recorded, so you know who released what.\n- Build the image **once** and promote that same image.',
      deeper:
        '- `cd.yml`: `on: push` to `main`, OIDC login, build/push to ACR tagged with the SHA.\n- `environment: staging` then `environment: production` with required reviewers.\n- Smoke tests gate promotion; `needs:` skips later jobs on failure.\n- `helm upgrade --install ... --set image.tag=<sha> --atomic --wait` per environment.\n- Azure DevOps: stages + deployment jobs + environment approvals and checks.',
      scene: { stages: CD_STAGES, tool: 'github' },
    },
  ],
  devNotes: [
    'Use `concurrency: { group: deploy-prod, cancel-in-progress: false }` so two production deploys never run at once.',
    'Scope OIDC federated credentials to the environment (`subject: repo:org/taskboard:environment:production`) so only approved jobs can touch production.',
    'Promote by immutable digest or SHA tag; never deploy `latest`.',
    'Keep a visible deployment history (GitHub Deployments, Azure DevOps environment history) and link it to monitoring dashboards and alerts.',
  ],
  interview: [
    {
      q: 'What is the difference between continuous delivery and continuous deployment?',
      a: 'Continuous delivery keeps every change on main in a releasable state and automates deployment through pre-production, but a human approves the production release. Continuous deployment removes that gate: any change passing the automated pipeline goes to production. Deployment needs strong test coverage, progressive delivery, observability and fast automated rollback to be safe.',
    },
    {
      q: 'Why should you build the image once and promote it, rather than rebuilding per environment?',
      a: 'Rebuilding can produce a different artifact: new base-image patches, different dependency resolutions, different build flags. Then what you tested in staging is not what you ship. Building once and promoting the same tag or digest guarantees binary equivalence, makes rollbacks trivial, and lets you sign and scan the artifact a single time.',
    },
    {
      q: 'How do you implement a manual approval gate for production in GitHub Actions?',
      a: 'Create a `production` environment with required reviewers (and optionally a wait timer and a `main`-only branch rule), then set `environment: production` on the deploy job. The job pauses until approved. Scope production secrets and the Azure OIDC federated credential to that environment so nothing else can deploy to prod.',
    },
  ],
  pitfalls: [
    'Rebuilding images in the production job instead of promoting the tested one.',
    'Smoke tests that only check that the pod is Running, not that the app actually serves requests.',
    'One long-lived service principal secret shared by every pipeline, instead of OIDC per environment.',
  ],
};

/* ───────────────────────── Lesson: Helm charts ───────────────────────── */
const helmCharts: Lesson = {
  id: 'dv-helm-charts',
  title: 'Helm Charts: One Package, Many Environments',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Helm packages all of TaskBoard’s Kubernetes files into one chart, so the same templates deploy to staging and production with different settings.',
  bigIdea: 'A Helm chart is like a recipe with blanks: “bake __ cupcakes with __ icing”. The same recipe makes a small batch for the family or a huge batch for the school fair.',
  learn: [
    'Why copying YAML per environment goes wrong',
    'What is inside a chart: `Chart.yaml`, `values.yaml` and templates',
    'How `values-prod.yaml` and `--set` override the defaults',
    'How `helm upgrade --install` deploys TaskBoard',
    'What a release is, and how `helm rollback` works',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'tpl', kind: 'file', x: 100, y: 90, label: 'templates/', sub: 'deployment.yaml …', info: 'Kubernetes manifests with blanks like `{{ .Values.image.tag }}`.' },
      { id: 'vals', kind: 'file', x: 100, y: 220, label: 'values.yaml', sub: 'defaults', info: 'Default settings: image repository, replicas, ports, probes.' },
      { id: 'prod', kind: 'file', x: 100, y: 350, label: 'values-prod.yaml', sub: 'replicas: 3', info: 'Production overrides: replica counts, resources, host name, HPA limits.' },
      { id: 'chart', kind: 'helm', x: 300, y: 220, label: 'helm/taskboard', sub: 'Chart.yaml 1.4.0', info: 'The chart: a folder with Chart.yaml, values files and templates.' },
      { id: 'cli', kind: 'pipeline', x: 480, y: 220, label: 'helm upgrade', sub: '--install', info: 'Renders templates with values and applies them to the cluster.' },
      { id: 'stg', kind: 'k8s', x: 680, y: 110, label: 'Staging', sub: 'ns taskboard-staging', info: 'Same chart, `values-staging.yaml`: 1 replica, small resources.' },
      { id: 'aks', kind: 'k8s', x: 680, y: 330, label: 'aks-taskboard', sub: 'ns taskboard', info: 'Production: 3 api replicas, 2 web replicas, HPA 2–10.' },
    ],
    links: [
      { from: 'tpl', to: 'chart' },
      { from: 'vals', to: 'chart' },
      { from: 'prod', to: 'chart' },
      { from: 'chart', to: 'cli' },
      { from: 'cli', to: 'stg' },
      { from: 'cli', to: 'aks' },
    ],
  },
  steps: [
    {
      label: 'Copy-paste',
      tag: 'problem',
      title: 'Copying YAML for every environment',
      body:
        'TaskBoard needs about ten Kubernetes files: Deployments, Services, an Ingress, a ConfigMap and more. Staging needs 1 copy of the API, production needs 3. So people copy the whole folder and edit numbers by hand. Soon the copies drift apart. Someone fixes a bug in one and forgets the other.',
      analogy: 'Imagine writing out a whole cupcake recipe again for every party, changing the amounts by hand. Sooner or later one copy says salt instead of sugar.',
      deeper:
        'Plain manifests (`k8s/staging/*.yaml`, `k8s/prod/*.yaml`) duplicate 95% of their content. Every change (a new env var, a probe tweak) must be made N times, and diffs between environments become hard to see. Image tags must be edited on every release.\n\nTwo common fixes: **Helm** (templates + values) and **Kustomize** (a base + patches, built into `kubectl apply -k`). TaskBoard uses Helm, with the chart in `helm/taskboard`.',
      scene: {
        hide: ['chart', 'cli', 'vals', 'prod'],
        active: ['tpl', 'stg', 'aks'],
        notes: [
          { at: 'tpl', text: '10 files × 2 envs\n= 20 to keep in sync', tone: 'bad', pos: 'right' },
        ],
      },
    },
    {
      label: 'Chart',
      tag: 'concept',
      title: 'A chart: one package for TaskBoard',
      body:
        'A **Helm chart** is a folder that packages an app’s Kubernetes files. TaskBoard’s chart lives in `helm/taskboard`. It has a `Chart.yaml` (the name and version), a `values.yaml` (the default settings) and a `templates/` folder (the files with blanks). Helm fills in the blanks and sends the result to the cluster.',
      analogy: 'It’s like a recipe card: a title on top, a list of amounts, and the steps with blanks where the amounts go.',
      deeper:
        '- `helm/taskboard/Chart.yaml`: `apiVersion: v2`, `name: taskboard`, `version: 1.4.0` (chart version), `appVersion: "1.4.0"`\n- `values.yaml`: defaults\n- `values-staging.yaml`, `values-prod.yaml`: per-environment overrides\n- `templates/`: `api-deployment.yaml`, `api-service.yaml`, `web-deployment.yaml`, `ingress.yaml`, `configmap.yaml`, `hpa.yaml`, `migrate-job.yaml`, `_helpers.tpl`\n\nScaffold with `helm create`, check with `helm lint ./helm/taskboard`. Charts can be pushed to ACR as OCI artifacts: `helm push taskboard-1.4.0.tgz oci://taskboardacr.azurecr.io/helm`.',
      scene: {
        active: ['chart'],
        hide: ['cli', 'stg', 'aks'],
        hot: ['tpl-chart', 'vals-chart', 'prod-chart'],
      },
    },
    {
      label: 'Templates',
      tag: 'concept',
      title: 'Templates: YAML with blanks',
      body:
        'A **template** is a normal Kubernetes file with blanks in double curly brackets. Instead of writing `replicas: 3`, it says `replicas: {{ .Values.api.replicas }}`. Instead of a fixed image tag, it says `{{ .Values.image.tag }}`. Helm fills each blank from the settings. One template now works for every environment.',
      analogy: 'It’s the line in the recipe that says “add __ cups of flour”. The number gets written in only when you know the size of the party.',
      deeper:
        'Templates use Go templating plus Sprig functions:\n\n- `replicas: {{ .Values.api.replicas }}`\n- `image: "{{ .Values.image.repository }}/taskboard-api:{{ .Values.image.tag }}"`\n- `{{- if .Values.hpa.enabled }}` … `{{- end }}`\n- `{{ include "taskboard.labels" . | nindent 4 }}`\n\nPreview the result without touching the cluster: `helm template taskboard ./helm/taskboard -f values-prod.yaml --set image.tag=3f2a1c9`. Keep logic light; complex templates are hard to review.',
      scene: {
        active: ['tpl'],
        hide: ['cli', 'stg', 'aks'],
        packets: [{ path: ['tpl', 'chart'], label: '{{ .Values.image.tag }}', tone: 'data' }],
      },
    },
    {
      label: 'Values',
      tag: 'concept',
      title: 'Defaults and overrides',
      body:
        '`values.yaml` holds the normal settings, like 1 API copy and small memory. `values-prod.yaml` changes only what production needs: 3 API copies, more memory and the real web address. Helm stacks them: defaults first, then the production file on top. Anything given on the command line wins over both.',
      analogy: 'It’s like the recipe’s normal amounts, plus a sticky note for the school fair that says “triple everything, use the big tray”.',
      deeper:
        'Merge order (last wins): chart `values.yaml` → `-f values-prod.yaml` → `--set` flags.\n\n`values-prod.yaml`:\n\n- `api.replicas: 3`, `web.replicas: 2`\n- `api.resources.requests: { cpu: 250m, memory: 256Mi }`\n- `hpa: { enabled: true, min: 2, max: 10, cpu: 70 }`\n- `ingress.host: taskboard.example.com`\n\nSee the computed values of a release with `helm get values taskboard -n taskboard --all`. Never put secrets in values files; reference Key Vault via the CSI `SecretProviderClass` instead.',
      callout: { kind: 'tip', text: 'Keep `values-prod.yaml` short. It should only list what is truly different in production.' },
      scene: {
        active: ['vals', 'prod'],
        hide: ['stg', 'aks'],
        hot: ['vals-chart', 'prod-chart', 'chart-cli'],
        packets: [
          { path: ['vals', 'chart', 'cli'], label: 'defaults', tone: 'data' },
          { path: ['prod', 'chart', 'cli'], label: 'replicas: 3', tone: 'req', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Install',
      tag: 'technique',
      title: 'helm upgrade --install',
      body:
        'One command deploys TaskBoard: `helm upgrade --install`. If TaskBoard isn’t installed yet, it installs it. If it is, it upgrades it. The pipeline adds `--set image.tag=3f2a1c9`, so the new image is used. Helm works out the final files and hands them to the cluster, which rolls out the change.',
      analogy: 'It’s like one button on the oven that says “bake”. Empty oven? It starts a batch. Cupcakes already inside? It swaps in the new batch.',
      deeper:
        '`helm upgrade --install taskboard ./helm/taskboard -n taskboard --create-namespace -f helm/taskboard/values-prod.yaml --set image.tag=3f2a1c9 --wait --timeout 10m --atomic`\n\n- `upgrade --install`: idempotent, safe to run every time\n- `--wait`: block until Deployments are ready (readiness probes pass)\n- `--atomic`: roll back automatically if the upgrade fails\n- `--set image.tag`: the only value CI changes per release\n\nAdd `helm diff upgrade` (plugin) in PRs to review the rendered change, just like `terraform plan`.',
      scene: {
        active: ['cli', 'aks'],
        hide: ['stg'],
        hot: ['chart-cli', 'cli-aks'],
        packets: [{ path: ['chart', 'cli', 'aks'], label: 'image.tag=3f2a1c9', tone: 'req' }],
      },
    },
    {
      label: 'Two envs',
      tag: 'example',
      title: 'Same chart, staging and production',
      body:
        'The pipeline uses the same chart twice. For staging it adds `values-staging.yaml`, which asks for 1 API copy. For production it adds `values-prod.yaml`, which asks for 3. The templates are identical, so whatever worked in staging is exactly what goes to production. Only the numbers change.',
      analogy: 'The same recipe card makes 12 cupcakes for the family and 120 for the school fair. Same steps, bigger amounts.',
      deeper:
        '- Staging: `helm upgrade --install taskboard ./helm/taskboard -n taskboard-staging -f values-staging.yaml --set image.tag=3f2a1c9`\n- Production: `helm upgrade --install taskboard ./helm/taskboard -n taskboard -f values-prod.yaml --set image.tag=3f2a1c9`\n\nPin the chart version too: package once (`helm package`), push to `oci://taskboardacr.azurecr.io/helm`, and deploy that exact chart version to both environments. In microservices, each service (`tasks-service`, `users-service`, `notify-service`) has its own chart and its own release.',
      scene: {
        active: ['stg', 'aks'],
        hot: ['cli-stg', 'cli-aks'],
        packets: [
          { path: ['cli', 'stg'], label: 'replicas: 1', tone: 'data' },
          { path: ['cli', 'aks'], label: 'replicas: 3', tone: 'req', delay: 1.0 },
        ],
      },
    },
    {
      label: 'Releases',
      tag: 'concept',
      title: 'Releases and revisions',
      body:
        'Each time Helm installs or upgrades TaskBoard, it saves a numbered **revision** (a snapshot of exactly what was deployed). The installed app is called a **release**, here named `taskboard`. You can list its history and see every version that ever ran, when it ran, and whether it worked.',
      analogy: 'It’s like a baker’s notebook with every batch written down: the date, the recipe version and whether the cupcakes came out right.',
      deeper:
        'A **release** is a named instance of a chart in a namespace. Helm 3 stores each revision as a Secret (`sh.helm.release.v1.taskboard.v7`) in that namespace, containing the rendered manifests and values.\n\n- `helm list -n taskboard`\n- `helm history taskboard -n taskboard`\n- `helm get manifest taskboard -n taskboard --revision 6`\n\nLimit stored history with `--history-max 10` so old revisions don’t pile up.',
      scene: {
        active: ['aks'],
        hide: ['stg'],
        tables: [
          {
            title: 'helm history taskboard',
            cols: ['Rev', 'Image', 'Status'],
            rows: [
              ['5', 'v1.3.2', 'superseded'],
              ['6', '9c1d0e4', 'superseded'],
              ['7', '3f2a1c9', 'deployed'],
            ],
            hi: [2],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Rollback',
      tag: 'technique',
      title: 'helm rollback: back to the last good batch',
      body:
        'Uh-oh: revision 7 has a bug, and users see errors. With Helm, going back is one command: `helm rollback taskboard 6`. Helm re-applies exactly what revision 6 had, old image and all. The fix is live in about a minute. Then the team can calmly find the bug.',
      analogy: 'The new batch tastes wrong, so you open the notebook to yesterday’s page and bake that recipe again while you work out what went wrong.',
      deeper:
        '`helm rollback taskboard 6 -n taskboard --wait`\n\nThis creates a **new** revision (8) whose content equals revision 6, so history is never rewritten. It only rolls back Kubernetes objects, **not** database changes, which is why migrations must stay backward-compatible.\n\nWith `--atomic` on upgrades, a failed rollout rolls back by itself. In GitOps setups, roll back with `git revert` in the config repo instead, or Argo CD will re-sync the bad version.',
      callout: { kind: 'warn', text: 'Helm rollback undoes the app, not the database. Database changes must be safe for the old version too.' },
      scene: {
        active: ['cli', 'aks'],
        hide: ['stg'],
        hot: ['cli-aks'],
        packets: [{ path: ['cli', 'aks'], label: 'rollback → rev 6', tone: 'ok' }],
        tables: [
          {
            title: 'helm history taskboard',
            cols: ['Rev', 'Image', 'Status'],
            rows: [
              ['6', '9c1d0e4', 'superseded'],
              ['7', '3f2a1c9', 'failed'],
              ['8', '9c1d0e4', 'deployed'],
            ],
            hi: [2],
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
        '- Copying YAML per environment leads to mistakes.\n- A **chart** = `Chart.yaml` + `values.yaml` + templates with blanks.\n- `values-prod.yaml` and `--set` change only what differs.\n- `helm upgrade --install` deploys. Each deploy is a numbered **revision**.\n- `helm rollback` returns to a good revision in one command.',
      deeper:
        '- Chart layout: `Chart.yaml`, `values*.yaml`, `templates/`, `_helpers.tpl`; lint and template in CI.\n- Values precedence: chart defaults → `-f` files → `--set`.\n- `helm upgrade --install ... --set image.tag=<sha> --wait --atomic`.\n- Releases stored as Secrets; `helm history`, `helm get`, `helm rollback` (new revision, no DB rollback).\n- Package once, push to ACR as OCI, promote the same chart version.',
      scene: { active: ['tpl', 'vals', 'prod', 'chart', 'cli', 'stg', 'aks'] },
    },
  ],
  devNotes: [
    'Run `helm lint` and `helm template | kubeconform` in CI so broken templates fail before deploy.',
    'Add a checksum annotation (`checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}`) so ConfigMap changes restart pods.',
    'Use `helm diff upgrade` in PRs to review the rendered change, like a `terraform plan` for Kubernetes.',
    'Bump `version` in `Chart.yaml` when the chart changes and `appVersion` when the app changes; they are different things.',
  ],
  interview: [
    {
      q: 'What problem does Helm solve, and how does it compare to Kustomize?',
      a: 'Helm packages Kubernetes manifests as a versioned chart with templates and values, so one chart deploys to many environments with different settings, and it tracks releases with history and rollback. Kustomize is template-free: a base plus overlays and patches, built into kubectl. Helm suits distributable, parameterised apps; Kustomize suits simple env variations. Many teams combine them or use Helm with Argo CD.',
    },
    {
      q: 'Explain Helm values precedence.',
      a: 'The chart’s own `values.yaml` provides defaults; each `-f/--values` file is merged on top in the order given; `--set`, `--set-string` and `--set-file` flags are applied last and win. Parent charts can override subchart values under the subchart’s key. `helm get values --all` shows the merged result for a release.',
    },
    {
      q: 'What does `helm rollback` actually do, and what doesn’t it do?',
      a: 'It re-applies the stored manifests of an earlier revision as a new revision, restoring Deployments, ConfigMaps and other objects to that state. It does not undo database migrations, external resources or data written by the bad version, and in GitOps setups the controller may re-sync the bad version unless git is reverted too.',
    },
  ],
  pitfalls: [
    'Putting secrets (DB passwords) in `values-prod.yaml` committed to git.',
    'Using `--set` for many values in the pipeline, hiding configuration from review; keep only the image tag there.',
    'Changing a ConfigMap and wondering why pods didn’t pick it up (no checksum annotation, no restart).',
    'Manually `kubectl edit`-ing objects owned by a Helm release; the next upgrade silently overwrites them.',
  ],
};

/* ───────────────────────── Lesson: GitOps with Argo CD ───────────────────────── */
const gitopsArgo: Lesson = {
  id: 'dv-gitops-argocd',
  title: 'GitOps with Argo CD',
  minutes: 12,
  level: 'Advanced',
  summary: 'With GitOps, git holds the truth about what should run, and Argo CD inside AKS keeps the cluster matching it.',
  bigIdea: 'GitOps is like a thermostat: you write the temperature you want on the wall dial (git), and the heater (Argo CD) keeps checking the room and fixing it until it matches.',
  learn: [
    'The difference between push-based and pull-based deployment',
    'How Argo CD watches a config repo and syncs AKS to it',
    'How the CI pipeline only updates an image tag in git',
    'What drift is, and how Argo CD detects and heals it',
    'How rollbacks and audits work when git is the source of truth',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'git', x: 80, y: 220, label: 'taskboard', sub: 'app repo', info: 'Source code: `/web`, `/api`, `/db/migrations`, `/helm/taskboard`.' },
      { id: 'ci', kind: 'pipeline', x: 220, y: 220, label: 'CI', sub: 'ci.yml', info: 'Builds, tests, pushes images, then bumps the tag in the config repo.' },
      { id: 'acr', kind: 'registry', x: 220, y: 360, label: 'taskboardacr', sub: '.azurecr.io', info: 'Holds `taskboard-api:3f2a1c9` and `taskboard-web:3f2a1c9`.' },
      { id: 'pushcd', kind: 'pipeline', x: 380, y: 80, label: 'Push CD', sub: 'helm upgrade', info: 'The push model: the pipeline holds cluster credentials and runs helm/kubectl.' },
      { id: 'cfg', kind: 'git', x: 380, y: 220, label: 'taskboard-config', sub: 'values-prod.yaml', info: 'The config repo: the desired state of each environment.' },
      { id: 'argo', kind: 'app', x: 560, y: 220, label: 'Argo CD', sub: 'ns argocd', info: 'Runs inside AKS, polls the config repo and applies differences.' },
      { id: 'kapi', kind: 'k8s', x: 560, y: 80, label: 'AKS API server', sub: 'aks-taskboard', info: 'The cluster’s control plane API.' },
      { id: 'api', kind: 'pod', x: 710, y: 160, label: 'taskboard-api', sub: ':3f2a1c9', info: '3 replicas in namespace `taskboard`.' },
      { id: 'web', kind: 'pod', x: 710, y: 300, label: 'taskboard-web', sub: ':3f2a1c9', info: '2 replicas in namespace `taskboard`.' },
      { id: 'human', kind: 'user', x: 420, y: 360, label: 'Teammate', sub: 'kubectl edit', info: 'Someone changing the cluster by hand.' },
    ],
    links: [
      { from: 'app', to: 'ci' },
      { from: 'ci', to: 'acr', label: 'push' },
      { from: 'ci', to: 'pushcd' },
      { from: 'pushcd', to: 'kapi', label: 'creds!' },
      { from: 'ci', to: 'cfg', label: 'bump tag' },
      { from: 'cfg', to: 'argo', dashed: true, label: 'watch' },
      { from: 'argo', to: 'kapi', label: 'apply' },
      { from: 'kapi', to: 'api' },
      { from: 'kapi', to: 'web' },
      { from: 'human', to: 'kapi', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Push',
      tag: 'problem',
      title: 'The push way: the pipeline drives the cluster',
      body:
        'So far, TaskBoard’s pipeline **pushes** changes: it logs into AKS and runs `helm upgrade` itself. It works, but the pipeline needs the keys to production. If someone steals them, they can change anything. And if someone edits the cluster by hand, nobody notices. The cluster slowly stops matching the code.',
      analogy: 'It’s like a heater that only turns on when someone remembers to flip a switch. Open a window, and nobody notices the room getting cold.',
      deeper:
        'In **push-based** CD the pipeline holds cluster credentials (kubeconfig or an Azure identity with AKS RBAC) and runs `helm upgrade` / `kubectl apply` from outside. Downsides:\n\n- powerful credentials live in CI, which is a juicy attack target\n- the pipeline only acts when it runs; manual changes go unnoticed (**drift**)\n- the cluster’s real state is only “whatever the last run did”\n- cluster API must be reachable from CI runners (hard for private clusters)',
      scene: {
        hide: ['cfg', 'argo', 'human'],
        active: ['pushcd'],
        hot: ['ci-pushcd', 'pushcd-kapi'],
        packets: [{ path: ['app', 'ci', 'pushcd', 'kapi', 'api'], label: 'helm upgrade', tone: 'req' }],
        notes: [{ at: 'pushcd', text: 'pipeline holds the\nkeys to production', tone: 'bad', pos: 'left' }],
        zones: [{ label: 'AKS cluster', x: 500, y: 30, w: 270, h: 320, tone: 'ok' }],
      },
    },
    {
      label: 'Pull',
      tag: 'concept',
      title: 'The pull way: GitOps',
      body:
        '**GitOps** flips it around. You write down what should run in a git repo. A helper living **inside** the cluster, **Argo CD**, reads that repo every few minutes. If the cluster differs, Argo CD fixes it. The pipeline never touches the cluster at all. Git becomes the single place that says what production should look like.',
      analogy: 'It’s like a thermostat. You set 21 degrees on the dial. The heater keeps checking the room and adjusts it until it matches, all by itself.',
      deeper:
        'GitOps principles (OpenGitOps): desired state is **declarative**, **versioned and immutable** in git, **pulled automatically** by an agent, and **continuously reconciled**.\n\nArgo CD runs in the cluster (namespace `argocd`), so credentials never leave it; it only needs read access to the config repo (images are still pulled from ACR by the kubelet, not by Argo CD). Flux is the main alternative with the same model. Push-based CD is still valid for simple setups.',
      callout: { kind: 'key', text: 'Push: the pipeline reaches into the cluster. Pull: the cluster reaches out to git.' },
      scene: {
        hide: ['pushcd', 'human'],
        active: ['argo', 'cfg'],
        hot: ['cfg-argo', 'argo-kapi'],
        packets: [{ path: ['cfg', 'argo', 'kapi'], label: 'desired state', tone: 'ctrl' }],
        zones: [{ label: 'AKS cluster', x: 500, y: 30, w: 270, h: 320, tone: 'ok' }],
      },
    },
    {
      label: 'Config repo',
      tag: 'technique',
      title: 'A separate config repo',
      body:
        'TaskBoard now has two repos. `taskboard` holds the app code. `taskboard-config` holds only the deploy settings, like which image tag runs in production. Argo CD is told: “watch this folder in `taskboard-config` and keep namespace `taskboard` matching it.” That instruction is called an **Application**.',
      analogy: 'It’s like keeping the thermostat settings on a separate card from the heater’s instruction manual. Changing the temperature doesn’t mean rewriting the manual.',
      deeper:
        'An Argo CD `Application` (a **CRD**):\n\n```yaml\nkind: Application\nspec:\n  source:\n    repoURL: https://github.com/org/taskboard-config\n    path: envs/prod\n    helm: { valueFiles: [values-prod.yaml] }\n  destination:\n    server: https://kubernetes.default.svc\n    namespace: taskboard\n  syncPolicy:\n    automated: { prune: true, selfHeal: true }\n```\nSeparating app and config repos stops CI tag bumps from re-triggering CI, and gives config its own reviewers and history. Use an **ApplicationSet** to generate one Application per environment.',
      scene: {
        hide: ['pushcd', 'human'],
        active: ['cfg'],
        tables: [
          {
            title: 'taskboard-config',
            cols: ['Path', 'Holds'],
            rows: [
              ['envs/staging/', 'values-staging.yaml'],
              ['envs/prod/', 'values-prod.yaml'],
              ['apps/', 'Application CRDs'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Bump tag',
      tag: 'technique',
      title: 'CI only changes one line in git',
      body:
        'Here is the new flow. CI builds and tests TaskBoard, then pushes the images to the registry. Its last job is tiny: it changes one line in `taskboard-config`, from the old tag to `3f2a1c9`, and commits it. That’s all. CI never logs into the cluster, so it never needs the keys.',
      analogy: 'The pipeline just turns the thermostat dial to the new number. It never touches the heater.',
      deeper:
        'Final CI step (or a PR for production):\n\n- `git clone https://github.com/org/taskboard-config`\n- `yq -i \'.image.tag = "3f2a1c9"\' envs/prod/values-prod.yaml`\n- `git commit -am "taskboard: 3f2a1c9" && git push` (or open a PR that needs approval)\n\nUse a GitHub App token or deploy key scoped to the config repo only. **Argo CD Image Updater** can do this automatically by watching ACR. For production, a PR gives you the approval gate and the audit trail in one place.',
      scene: {
        hide: ['pushcd', 'human'],
        active: ['ci', 'cfg'],
        hot: ['app-ci', 'ci-acr', 'ci-cfg'],
        packets: [
          { path: ['app', 'ci', 'acr'], label: 'image 3f2a1c9', tone: 'data' },
          { path: ['ci', 'cfg'], label: 'tag: 3f2a1c9', tone: 'req', delay: 2.4 },
        ],
      },
    },
    {
      label: 'Sync',
      tag: 'example',
      title: 'Argo CD notices and syncs',
      body:
        'A few minutes later, Argo CD checks `taskboard-config` and spots the new tag. It shows TaskBoard as **OutOfSync** (the cluster differs from git). Then it **syncs**: it applies the change, and Kubernetes rolls out the new pods. When they are ready, Argo CD shows **Synced** and **Healthy**. Nobody had to run a command.',
      analogy: 'The thermostat sees the dial now says 22, and the room is 21. The heater quietly turns on until the room matches.',
      deeper:
        'Argo CD polls repos every ~3 minutes (or instantly via a webhook), renders the Helm chart, and diffs it against live objects. With `automated` sync it applies the diff; Kubernetes performs the rolling update and Argo CD reports health from probes and resource status.\n\n- `argocd app get taskboard-prod`\n- `argocd app diff taskboard-prod`\n- `argocd app sync taskboard-prod`\n\n**Sync waves** and **hooks** (`argocd.argoproj.io/hook: PreSync`) let the migration Job run before the Deployments update.',
      scene: {
        hide: ['pushcd', 'human'],
        active: ['argo', 'api', 'web'],
        hot: ['cfg-argo', 'argo-kapi', 'kapi-api', 'kapi-web'],
        packets: [
          { path: ['cfg', 'argo', 'kapi', 'api'], label: 'sync 3f2a1c9', tone: 'req' },
          { path: ['argo', 'kapi', 'web'], label: 'sync', tone: 'req', delay: 1.4 },
        ],
        notes: [{ at: 'argo', text: 'OutOfSync → Synced\nHealthy ✓', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Drift',
      tag: 'concept',
      title: 'Drift detection and self-healing',
      body:
        'One day a teammate types `kubectl edit` and changes the API to 1 copy to save money. In the push world, nobody would notice. Argo CD notices within minutes: the cluster no longer matches git. With **self-heal** on, it puts the 3 copies back. The right way to change it is a PR in git.',
      analogy: 'Someone opens a window and the room cools down. The thermostat notices and turns up the heat, because the dial still says 21.',
      deeper:
        '**Drift** = live state differs from desired state. Argo CD continuously compares them and marks the app `OutOfSync`, showing a field-level diff in the UI.\n\n- `selfHeal: true` re-applies git when live objects change.\n- `prune: true` deletes objects removed from git.\n- `ignoreDifferences` handles fields others legitimately own, for example `spec.replicas` managed by the HPA.\n\nCombine with AKS RBAC giving humans read-only access in production, so git is the only write path.',
      callout: { kind: 'tip', text: 'Let the HPA own the replica count: tell Argo CD to ignore `spec.replicas`, or the two will fight.' },
      scene: {
        hide: ['pushcd'],
        active: ['human', 'argo'],
        hot: ['human-kapi', 'argo-kapi'],
        packets: [
          { path: ['human', 'kapi'], label: 'replicas: 1', tone: 'bad' },
          { path: ['argo', 'kapi'], label: 'self-heal: 3', tone: 'ok', delay: 2.0 },
        ],
      },
    },
    {
      label: 'Rollback',
      tag: 'technique',
      title: 'Rollback = git revert',
      body:
        'If version `3f2a1c9` turns out to be buggy, you don’t log into the cluster. You undo the commit in `taskboard-config` with `git revert`. Argo CD sees the old tag again and syncs back. The history shows who rolled back, when and why. Every change to production is just a commit.',
      analogy: 'It’s like turning the dial back to yesterday’s number. The heater follows, and the dial’s logbook remembers who turned it.',
      deeper:
        '- `git revert <sha-of-tag-bump> && git push` in `taskboard-config`\n- Argo CD syncs the previous tag; Kubernetes rolls back the pods.\n\n`argocd app rollback` exists, but with automated sync on, Argo CD would re-sync to git, so the git revert is the durable fix. The audit trail (who, what, when, PR review) comes for free from git. For progressive rollouts with automatic analysis and abort, add **Argo Rollouts** (canary / blue-green CRDs).',
      scene: {
        hide: ['pushcd', 'human'],
        active: ['cfg'],
        hot: ['cfg-argo', 'argo-kapi'],
        packets: [{ path: ['cfg', 'argo', 'kapi', 'api'], label: 'revert → 9c1d0e4', tone: 'ok' }],
      },
    },
    {
      label: 'Flux',
      tag: 'tradeoff',
      title: 'Argo CD, Flux, or plain push?',
      body:
        '**Argo CD** has a friendly web dashboard showing every app and its health. **Flux** does the same job with no big dashboard, and is often set up through AKS’s own GitOps add-on. Plain push pipelines are still fine for small teams. GitOps shines when you have many services, many clusters, or strict audit rules.',
      analogy: 'Some thermostats have a big touchscreen, some are a simple dial. Both keep the room warm. A tiny room might just need a switch.',
      deeper:
        '- **Argo CD** (CNCF graduated): UI, SSO/RBAC, ApplicationSets, sync waves, multi-cluster from one control plane.\n- **Flux v2** (CNCF graduated): GitOps Toolkit controllers (`GitRepository`, `Kustomization`, `HelmRelease`), image automation; AKS offers it as the **GitOps (Flux v2) extension** via `az k8s-configuration flux create`.\n- **Push CD**: simpler, fewer moving parts, but credentials in CI and no drift correction.\n\nFor the microservices version, each of `tasks-service`, `users-service` and `notify-service` gets its own Application.',
      scene: {
        active: ['argo', 'pushcd'],
        hide: ['human'],
        dim: ['acr'],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Push**: the pipeline holds the keys and changes the cluster.\n- **Pull (GitOps)**: Argo CD inside AKS copies what git says.\n- CI only changes the image tag in `taskboard-config`.\n- Argo CD spots **drift** and can heal it.\n- Rolling back is a `git revert`, and git records who did it.',
      deeper:
        '- GitOps = declarative, versioned desired state, pulled and continuously reconciled.\n- Argo CD `Application` (repo, path, Helm values, destination, `automated: { prune, selfHeal }`).\n- CI bumps `image.tag` via commit or PR; Image Updater can automate it.\n- `ignoreDifferences` for HPA-owned replicas; PreSync hooks / sync waves for migrations.\n- Rollback via `git revert`; Flux as the alternative.',
      scene: { hide: ['pushcd', 'human'], active: ['app', 'ci', 'cfg', 'argo', 'kapi', 'api', 'web'] },
    },
  ],
  devNotes: [
    'Keep app code and environment config in separate repos (or at least separate paths with separate CODEOWNERS) so tag bumps don’t trigger CI loops.',
    'Use `ignoreDifferences` for `/spec/replicas` when an HPA manages the Deployment, or Argo CD and the HPA will fight.',
    'Use a PreSync hook or an earlier sync wave for the DB migration Job, so it finishes before the new pods roll out.',
    'Restrict humans to read-only in production namespaces and require PRs to the config repo; break-glass access should be audited.',
  ],
  interview: [
    {
      q: 'Explain push-based versus pull-based (GitOps) deployment.',
      a: 'In push-based CD the pipeline authenticates to the cluster and applies manifests (`helm upgrade`, `kubectl apply`), so CI holds production credentials and the cluster is only correct right after a run. In pull-based GitOps an agent inside the cluster (Argo CD, Flux) watches a git repo and continuously reconciles live state to it. Credentials stay in the cluster, drift is detected and corrected, and git provides audit and rollback.',
    },
    {
      q: 'How does the CI pipeline hand off to Argo CD?',
      a: 'CI builds, tests and pushes the image to ACR tagged with the commit SHA, then commits the new tag into the config repo (directly for staging, via a PR for production). Argo CD detects the commit, renders the Helm chart with the new value, shows OutOfSync and syncs. Alternatively, Argo CD Image Updater watches the registry and writes the tag back to git itself.',
    },
    {
      q: 'Argo CD keeps reverting the replica count your HPA set. Why, and how do you fix it?',
      a: 'The Deployment manifest in git sets `spec.replicas`, the HPA changes it in the live object, and self-heal sees drift and re-applies git. Fix it by removing `replicas` from the manifest when the HPA is enabled, and/or adding `ignoreDifferences` for `/spec/replicas` on that Deployment (with `RespectIgnoreDifferences=true` in sync options).',
    },
  ],
  pitfalls: [
    'Committing image-tag bumps to the same repo and branch that triggers CI, creating an endless build loop.',
    'Using `argocd app rollback` with auto-sync on, then watching Argo CD re-deploy the bad version from git.',
    'Storing plain Kubernetes Secrets in the config repo; use Key Vault + CSI, Sealed Secrets or External Secrets instead.',
  ],
};

/* ───────────────────────── Lesson: Deployment strategies ───────────────────────── */
const deploymentStrategies: Lesson = {
  id: 'dv-deployment-strategies',
  title: 'Deployment Strategies: Rolling, Blue-Green & Canary',
  minutes: 12,
  level: 'Intermediate',
  summary: 'There are several ways to swap TaskBoard v1 for v2, each trading speed, cost and risk, and each with a way back if v2 is bad.',
  bigIdea: 'Changing app versions is like changing the cooks in a busy restaurant: you can close for lunch, swap them one at a time, open a second kitchen, or let one new cook serve a few tables first.',
  learn: [
    'Why “recreate” causes downtime',
    'How a rolling update works, with `maxSurge` and `maxUnavailable`',
    'How readiness probes stop traffic going to pods that aren’t ready',
    'How blue-green and canary releases lower risk',
    'How to roll back with `kubectl rollout undo` or `helm rollback`',
  ],
  visual: { type: 'custom', widget: 'RolloutSim' },
  steps: [
    {
      label: 'The swap',
      tag: 'problem',
      title: 'Swapping versions while people are using it',
      body:
        'TaskBoard v1 is running, and people are adding tasks right now. You want to swap in v2. The simplest way is to stop all the old copies, then start the new ones. That’s called **recreate**. But in between, nothing is running, and every user sees an error page.',
      analogy: 'Imagine a restaurant that sends all its cooks home at lunchtime, then waits for the new cooks to arrive. Every customer in between goes hungry.',
      deeper:
        '`strategy: { type: Recreate }` deletes all old pods before creating new ones. There is a gap where no endpoints are ready, so the Service has nothing to route to and the ingress returns 502/503.\n\nRecreate is still useful when two versions **must not** run side by side: a singleton worker, an app holding an exclusive lock, or an incompatible schema change during a maintenance window.',
      scene: { strategy: 'recreate', replicas: 4 },
    },
    {
      label: 'Recreate',
      tag: 'concept',
      title: 'Recreate: simple, but with a gap',
      body:
        'Watch the bars. With recreate, all four v1 copies stop at once. For a short moment, no copy of TaskBoard is running and users see errors. Then the v2 copies start. It is simple, and only one version ever runs at a time. But for most apps, that gap is not okay.',
      analogy: 'It’s like closing the restaurant for an hour to swap the whole kitchen team. Simple, but the “closed” sign upsets customers.',
      deeper:
        'Downtime ≈ pod termination time + image pull + container start + time until readiness passes. Even if that is 20–40 seconds, it breaks every in-flight request and every SLO.\n\nUse it only for workloads where overlap is dangerous, and schedule it in a maintenance window. For TaskBoard, both API versions can run at the same time (the DB schema is backward-compatible), so a rolling update is the default.',
      scene: { strategy: 'recreate', replicas: 3 },
    },
    {
      label: 'Rolling',
      tag: 'concept',
      title: 'Rolling update: one at a time',
      body:
        'A **rolling update** swaps copies a few at a time. Kubernetes starts one v2 copy, waits until it’s ready, then stops one v1 copy. It repeats until all are v2. Users never see a gap. Two settings control the pace: how many **extra** copies may start, and how many may be **missing** at once.',
      analogy: 'It’s like swapping cooks one at a time during service. A new cook ties their apron and starts cooking before an old one goes home.',
      deeper:
        'The default Deployment strategy:\n\n```yaml\nstrategy:\n  type: RollingUpdate\n  rollingUpdate:\n    maxSurge: 1\n    maxUnavailable: 0\n```\n- **maxSurge**: pods allowed above `replicas` during the rollout (number or %, default 25%).\n- **maxUnavailable**: pods allowed below `replicas` (default 25%). `0` means full capacity at all times.\n\nWatch it: `kubectl rollout status deployment/taskboard-api -n taskboard`. Pause with `kubectl rollout pause`. Both versions serve traffic during the rollout.',
      callout: { kind: 'key', text: 'In a rolling update, old and new versions run at the same time for a while. Both must work with the same database.' },
      scene: { strategy: 'rolling', replicas: 3 },
    },
    {
      label: 'Readiness',
      tag: 'technique',
      title: 'Readiness probes: only send traffic when ready',
      body:
        'How does Kubernetes know a new copy is ready? It asks. Every few seconds it calls TaskBoard’s `/healthz` address. Only when the answer is “OK” does that copy start getting users. If v2 never says OK, the rollout stops, and the old copies keep serving. That’s called a **readiness probe**.',
      analogy: 'It’s like the head chef asking each new cook, “Are you ready?” Only a cook who says yes gets orders. One who is still lost stays in the back.',
      deeper:
        '`readinessProbe: { httpGet: { path: /healthz, port: 3000 }, periodSeconds: 5, failureThreshold: 3 }`\n\nA pod is added to the Service endpoints only while its readiness probe passes. During a rolling update, a new pod counts as available only after it is Ready (plus `minReadySeconds`), so a broken v2 stalls the rollout. `progressDeadlineSeconds` (default 600) then marks it failed.\n\nUse a separate **liveness** probe (restart if stuck) and a **startup** probe for slow boots. Make `/healthz` check the DB connection for readiness, but not for liveness.',
      scene: { strategy: 'rolling', replicas: 4 },
    },
    {
      label: 'Blue-green',
      tag: 'concept',
      title: 'Blue-green: a full second kitchen',
      body:
        'With **blue-green**, you start a whole second set of copies: green (v2) next to blue (v1). Users still use blue. You test green quietly. When it looks good, you flip a switch and **all** users move to green at once. If something goes wrong, you flip back in seconds. It costs double while both run.',
      analogy: 'Imagine building a second kitchen next door, fully staffed. When it’s ready, you send every new order there. Problem? Send orders back to the old kitchen.',
      deeper:
        'In Kubernetes: two Deployments (`taskboard-api-blue`, `taskboard-api-green`) and one Service whose selector points at one colour. The switch is a selector change:\n\n`kubectl patch svc taskboard-api -n taskboard -p \'{"spec":{"selector":{"app":"taskboard-api","color":"green"}}}\'`\n\nOr switch at the ingress / Application Gateway for Containers. **Argo Rollouts** automates this (`strategy: blueGreen` with `activeService` / `previewService`). Costs 2× capacity during the switch; DB changes must work for both colours.',
      scene: { strategy: 'bluegreen', replicas: 3 },
    },
    {
      label: 'Canary',
      tag: 'concept',
      title: 'Canary: let a few users try it first',
      body:
        'A **canary** release sends just a small slice of users, say 10%, to v2. Everyone else stays on v1. You watch the error rate and speed. If v2 looks healthy, you raise it to 25%, 50%, then 100%. If it looks bad, you pull it back, and only a few users were affected.',
      analogy: 'It’s like letting one new cook serve just two tables first. If those guests are happy, the cook gets more tables. If not, only two tables had a bad meal.',
      deeper:
        'The name comes from canaries in coal mines. Ways to split traffic:\n\n- replica ratio: 1 canary pod of 10 (coarse)\n- Gateway API `HTTPRoute` weights (preferred):\n\n```yaml\nkind: HTTPRoute\nspec:\n  rules:\n    - backendRefs:\n        - { name: taskboard-api-stable, port: 80, weight: 90 }\n        - { name: taskboard-api-canary, port: 80, weight: 10 }\n```\n- legacy: `nginx.ingress.kubernetes.io/canary-weight: "10"` annotations, or a service mesh\n- **Argo Rollouts** / **Flagger**: `steps: [setWeight: 10, pause: 5m, analysis, setWeight: 50 …]` with automatic analysis against Prometheus metrics\n\nDefine success by SLOs: error rate, p95 latency.',
      callout: { kind: 'tip', text: 'Decide in advance what “bad” means, for example more than 1% errors. Then the robot can roll back without waiting for a human.' },
      scene: { strategy: 'canary', replicas: 4 },
    },
    {
      label: 'Bad canary',
      tag: 'example',
      title: 'A buggy v2 caught by the canary',
      body:
        'Now imagine v2 has a bug: adding a task throws an error. With a canary, only 10% of users hit v2, and the error rate jumps. The system sees it and sends everyone back to v1 straight away. Most users never noticed anything. The team gets an alert and fixes the bug calmly.',
      analogy: 'The new cook burns the food for two tables. The head chef sees it, sends those orders back to the old cooks, and the rest of the restaurant never knows.',
      deeper:
        'With Argo Rollouts, an `AnalysisTemplate` queries Managed Prometheus, for example the ratio of 5xx to all requests for the canary over 2 minutes. If it exceeds the threshold, the rollout is **aborted**: weight goes back to 0% and canary pods scale down.\n\n`kubectl argo rollouts get rollout taskboard-api -n taskboard --watch`\n\nThe blast radius was ~10% of traffic for a couple of minutes. Without automation, an alert on the canary error rate plus a manual abort gives the same result, more slowly.',
      scene: { strategy: 'canary', replicas: 4, bad: true },
    },
    {
      label: 'Rollback',
      tag: 'technique',
      title: 'Rolling back a bad rolling update',
      body:
        'Without a canary, a buggy v2 can roll out to everyone. If it passes its readiness check but still has errors, you need to go back. One command does it: `kubectl rollout undo`. Kubernetes rolls the old version back in, again one copy at a time. If you deploy with Helm, use `helm rollback` instead.',
      analogy: 'The new cooks are making mistakes, so you call the old cooks back in one by one, the same careful way you swapped them out.',
      deeper:
        'Deployments keep old ReplicaSets (`revisionHistoryLimit`, default 10):\n\n- `kubectl rollout history deployment/taskboard-api -n taskboard`\n- `kubectl rollout undo deployment/taskboard-api -n taskboard` (or `--to-revision=6`)\n- `helm rollback taskboard 6 -n taskboard` when Helm manages it\n\nPrefer the tool that owns the object: undoing with kubectl under Helm or Argo CD creates drift. Rollbacks restore pods, not data, so v2’s database changes must be compatible with v1.',
      scene: { strategy: 'rolling', replicas: 4, bad: true },
    },
    {
      label: 'Choosing',
      tag: 'tradeoff',
      title: 'Which strategy should TaskBoard use?',
      body:
        'Each way has a cost. **Recreate** is simple but has a gap. **Rolling** is free and smooth, and it’s the normal choice. **Blue-green** gives an instant switch back but costs double for a while. **Canary** is the safest for big changes but needs good monitoring. TaskBoard uses rolling updates, with a canary for risky releases.',
      analogy: 'Closing for lunch, swapping cooks one by one, building a second kitchen, or a trial with two tables: each restaurant picks what fits its budget and risk.',
      deeper:
        '- **Recreate**: downtime; no version overlap.\n- **Rolling**: zero downtime, no extra cost; mixed versions; slow rollback.\n- **Blue-green**: instant switch and rollback; 2× resources; all users switch at once.\n- **Canary**: smallest blast radius, metric-driven; needs traffic splitting and observability.\n\nWith a bad blue-green release, everyone is hit until you flip back, which is fast but total. Feature flags complement all four by separating deploy from release.',
      scene: { strategy: 'bluegreen', replicas: 3, bad: true },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Recreate** stops everything, then starts v2: there is a gap.\n- **Rolling** swaps copies a few at a time, with `maxSurge` and `maxUnavailable`.\n- **Readiness probes** keep users away from copies that aren’t ready.\n- **Blue-green** flips everyone at once. **Canary** tries a few users first.\n- Go back with `kubectl rollout undo` or `helm rollback`.',
      deeper:
        '- `Recreate` vs `RollingUpdate` (`maxSurge: 1`, `maxUnavailable: 0` for full capacity).\n- Readiness gates endpoints and rollout progress; liveness restarts; startup protects slow boots.\n- Blue-green via Service selector or ingress switch; canary via ingress weights, Gateway API or Argo Rollouts/Flagger with metric analysis.\n- Rollback with the owning tool; data changes must be backward-compatible.',
      scene: { strategy: 'rolling', replicas: 4 },
    },
  ],
  devNotes: [
    'Set `maxUnavailable: 0` and `maxSurge: 1` (or 25%) for user-facing APIs so capacity never drops during a rollout.',
    'Handle SIGTERM gracefully: stop accepting new requests, finish in-flight ones, and add a short `preStop` sleep so the ingress removes the pod first.',
    'Keep readiness and liveness probes different; a liveness probe that checks the DB can restart every pod during a DB blip.',
    'Write a PodDisruptionBudget (`minAvailable: 2`) for `taskboard-api` so node drains don’t take out all replicas.',
  ],
  interview: [
    {
      q: 'Explain maxSurge and maxUnavailable with an example.',
      a: 'With `replicas: 4`, `maxSurge: 1` and `maxUnavailable: 0`, Kubernetes may run up to 5 pods and must keep 4 available. It starts one v2 pod, waits for readiness, terminates one v1 pod, and repeats. With `maxUnavailable: 1`, `maxSurge: 0`, it kills one v1 first (3 available) and then starts v2: no extra capacity needed, but reduced capacity during the rollout.',
    },
    {
      q: 'Compare blue-green and canary deployments.',
      a: 'Blue-green runs a full parallel environment and switches all traffic at once, giving instant cutover and rollback at the cost of double capacity, but every user is exposed at the moment of the switch. Canary shifts a small percentage of traffic to the new version and increases it as metrics stay healthy, limiting blast radius; it needs traffic splitting (ingress weights, mesh, Argo Rollouts) and good observability.',
    },
    {
      q: 'A rolling update is stuck with new pods at 0/1 Ready. What is happening and what do you do?',
      a: 'The new pods are failing their readiness probe, so the rollout will not proceed and old pods keep serving (with `maxUnavailable: 0`). Check `kubectl describe pod` and `kubectl logs` for the cause: bad config, missing secret, DB unreachable, wrong probe path. Fix forward or run `kubectl rollout undo` / `helm rollback`; after `progressDeadlineSeconds` the Deployment reports `ProgressDeadlineExceeded`.',
    },
  ],
  pitfalls: [
    'No readiness probe: Kubernetes sends traffic to pods that are still starting, causing errors on every deploy.',
    'Assuming rollback undoes database migrations; it only swaps pods.',
    'Running a canary without defined success metrics, so nobody knows when to promote or abort.',
    'Using `kubectl rollout undo` on a Deployment managed by Argo CD, which immediately re-syncs the bad version.',
  ],
};

/* ───────────────────────── Lesson: Database migrations ───────────────────────── */
const dbMigrations: Lesson = {
  id: 'dv-database-migrations',
  title: 'Database Migrations Without Downtime',
  minutes: 12,
  level: 'Advanced',
  summary: 'Changing the `tasks` table safely means versioned migration files, run as a Job before new pods roll out, using backward-compatible “expand and contract” steps.',
  bigIdea: 'Changing a live database is like renovating a busy library: you add the new shelves first, move the books over, and only take down the old shelves once nobody uses them.',
  learn: [
    'What versioned migrations are, and where TaskBoard keeps them',
    'Why you back up before migrating',
    'How a Kubernetes Job runs migrations before the new pods roll out',
    'The “expand and contract” pattern for backward-compatible changes',
    'Why you never drop a column in the same release',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'pipe', label: 'Pipeline', kind: 'pipeline' },
      { id: 'job', label: 'Migrate Job', kind: 'container' },
      { id: 'db', label: 'taskboard-pg', kind: 'db' },
      { id: 'api', label: 'API pods', kind: 'pod' },
    ],
    messages: [
      { from: 'pipe', to: 'db', label: 'backup / restore point', tone: 'ctrl', detail: 'on-demand backup, note the time' },
      { from: 'pipe', to: 'job', label: 'run Job: migrate up', tone: 'req', detail: 'image taskboard-api:3f2a1c9' },
      { from: 'job', to: 'db', label: 'lock + read versions', tone: 'ctrl', detail: 'pgmigrations table' },
      { from: 'job', to: 'db', label: '005: ADD COLUMN priority', tone: 'data', detail: 'nullable, default 0' },
      { from: 'db', to: 'job', label: 'ok, now at 005', tone: 'res' },
      { from: 'job', to: 'pipe', label: 'Job Completed ✓', tone: 'ok' },
      { from: 'pipe', to: 'api', label: 'roll out v1.5.0', tone: 'req', detail: 'new code writes priority' },
      { from: 'pipe', to: 'api', label: 'v1.4 and v1.5 both work', tone: 'ok', note: true },
      { from: 'job', to: 'db', label: '006: backfill + NOT NULL', tone: 'data', detail: 'next release' },
      { from: 'job', to: 'db', label: '007: drop old column', tone: 'ctrl', detail: 'only when no code reads it' },
      { from: 'job', to: 'pipe', label: 'migration failed → stop', tone: 'bad', detail: 'no new pods roll out' },
    ],
  },
  steps: [
    {
      label: 'Live table',
      tag: 'problem',
      title: 'Changing a table people are using',
      body:
        'TaskBoard’s team wants tasks to have a **priority**: high, medium or low. That means changing the `tasks` table while people are adding tasks right now. Change it carelessly and the running app might crash, or worse, lose tasks. And unlike pods, you can’t just throw a database away and start a fresh one.',
      analogy: 'Imagine rearranging a library’s shelves while it’s open. Readers are still borrowing books, and nobody may lose a book while you work.',
      deeper:
        'Schema changes are the riskiest part of a release because the database is **shared state**: during a rolling update, old (v1.4) and new (v1.5) pods use the same `tasks` table at the same time. Rolling back pods is easy, but rolling back data is not.\n\nSome DDL also takes heavy locks: `ALTER TABLE ... ADD COLUMN ... NOT NULL DEFAULT` with a volatile default, or adding an index without `CONCURRENTLY`, can block writes on a big table.',
      scene: { upTo: 0 },
    },
    {
      label: 'Backup',
      tag: 'technique',
      title: 'First: make sure you can go back',
      body:
        'Before touching the table, the pipeline makes sure there is a recent **backup** (a saved copy of the whole database). Flexible Server backs up automatically, so the pipeline notes the exact time as a restore point. If the change goes horribly wrong, the team can bring the database back to that moment.',
      analogy: 'Before rearranging the library, you photograph every shelf. If it goes wrong, you can put every book back exactly where it was.',
      deeper:
        'Flexible Server supports **point-in-time restore** to any second within retention, plus on-demand backups. Record the timestamp in the pipeline log:\n\n- `az postgres flexible-server backup create -g rg-taskboard-prod -n taskboard-pg --backup-name pre-v1.5.0`\n- restore: `az postgres flexible-server restore -g rg-taskboard-prod -n taskboard-pg-restore --source-server taskboard-pg --restore-time 2026-11-27T10:15:00Z`\n\nA restore creates a **new** server and loses writes made after that time, so it is a last resort; backward-compatible migrations are the real safety net.',
      callout: { kind: 'warn', text: 'A restore brings back the old data, but also throws away every task added since. Use it only as a last resort.' },
      scene: { upTo: 1 },
    },
    {
      label: 'Versioned',
      tag: 'concept',
      title: 'Versioned migrations, run as a Job',
      body:
        'Every change to the database is a small numbered file in `db/migrations`, like `001_create_tasks.sql` and now `005_add_priority.sql`. A **migration tool** runs the files in order. The pipeline starts it as a Kubernetes **Job**: a pod that runs once, does its work and stops. It uses the same image as the new API.',
      analogy: 'It’s like a numbered list of renovation jobs in the library’s logbook. The builder does job 5 only after jobs 1 to 4 are ticked off.',
      deeper:
        'With node-pg-migrate: `npx node-pg-migrate up` (Flyway: `flyway migrate`, files `V5__add_priority.sql`). The Job, in `templates/migrate-job.yaml`:\n\n- `kind: Job`, `spec.backoffLimit: 0`, `restartPolicy: Never`\n- `image: taskboardacr.azurecr.io/taskboard-api:3f2a1c9`\n- `command: ["npm", "run", "migrate"]`, env from `taskboard-config` + Key Vault password\n- connect directly on **5432** (not through PgBouncer)\n\nHelm runs it first via `"helm.sh/hook": pre-upgrade,pre-install`; Argo CD via a `PreSync` hook. Or run it as a pipeline step.',
      scene: { upTo: 2 },
    },
    {
      label: 'Tracked',
      tag: 'technique',
      title: 'The database remembers what ran',
      body:
        'How does the tool know which files already ran? It keeps a small table in the database listing every finished file. It also takes a **lock**, so two copies of the Job can’t run the same change twice. It sees 001 to 004 are done, runs 005 and writes it down. Run it again and nothing happens.',
      analogy: 'The logbook is kept in the library itself. Each finished job gets ticked, and only one builder may hold the logbook at a time.',
      deeper:
        'node-pg-migrate records applied migrations in a `pgmigrations` table (Flyway uses `flyway_schema_history` with checksums) and takes a Postgres **advisory lock** while running. That makes migrations **idempotent** and safe if two Jobs start at once.\n\n`005_add_priority.sql`:\n\n`ALTER TABLE tasks ADD COLUMN priority smallint DEFAULT 0;`\n\nIn Postgres 11+, adding a column with a constant default is a fast metadata-only change. Set `lock_timeout = \'5s\'` so a migration waiting on a lock fails fast instead of blocking all writes.',
      scene: { upTo: 5 },
    },
    {
      label: 'Before pods',
      tag: 'concept',
      title: 'Migrate first, then roll out the new pods',
      body:
        'Order matters. The new column is added **before** any new pod starts. Old pods don’t know about `priority`, and they don’t mind: the column has a default value. Then the new pods roll out and start using it. During the rollout, old and new pods both work fine with the same table.',
      analogy: 'You put up the new shelves before telling the librarians about them. The old librarians ignore them, and the new ones start using them.',
      deeper:
        'Rule: **the schema must be compatible with both the current and the next version of the code** at all times, because a rolling update runs both. So:\n\n```bash\n# 1. apply 005 (additive only) via the Job, then wait for it\nkubectl wait --for=condition=complete \\\n  job/taskboard-migrate-3f2a1c9 -n taskboard --timeout=5m\n# 2. only then roll out v1.5.0\nhelm upgrade --install taskboard ./helm/taskboard -n taskboard \\\n  -f values-prod.yaml --set image.tag=3f2a1c9 --wait --atomic\n```\n\nIf you need to roll the pods back to v1.4, that still works: v1.4 ignores the extra column.',
      callout: { kind: 'key', text: 'At every moment, the database must work for both the old and the new version of the app.' },
      scene: { upTo: 8 },
    },
    {
      label: 'Expand/contract',
      tag: 'concept',
      title: 'Expand and contract',
      body:
        'Big changes are split into safe small steps over several releases. **Expand**: add the new thing alongside the old, and make the code write both. **Migrate**: copy old data across. **Contract**: once no code uses the old thing, remove it. Each step is safe for both the old and new app.',
      analogy: 'Add the new shelves, move the books over a few at a time, and only remove the old shelves when the last reader has stopped using them.',
      deeper:
        'Example: rename `done boolean` to `status text` (`todo`/`done`).\n\n- **v1.5 expand**: `ADD COLUMN status text`; code writes both `done` and `status`, reads `done`.\n- **v1.6 migrate**: backfill `UPDATE tasks SET status = CASE WHEN done THEN \'done\' ELSE \'todo\' END` in batches; code reads `status`.\n- **v1.7 contract**: code stops writing `done`; next release drops it.\n\nSame for NOT NULL: add nullable, backfill, then `ADD CONSTRAINT ... NOT VALID` + `VALIDATE CONSTRAINT`. Indexes: `CREATE INDEX CONCURRENTLY` (outside a transaction).',
      scene: { upTo: 9, hi: [3, 6, 8] },
    },
    {
      label: 'Never drop',
      tag: 'tradeoff',
      title: 'Never drop a column in the same release',
      body:
        'Why not drop the old column right away? Because during the rollout, old pods still read it. Drop it, and they crash. And if you roll back to the old version, it crashes too. So the drop always waits for a later release, after no running code uses the column. It is slower, but it’s safe.',
      analogy: 'If you take the old shelves away while librarians still walk to them, they’ll drop the books. Wait until everyone uses the new shelves.',
      deeper:
        'Destructive changes (`DROP COLUMN`, `RENAME COLUMN`, changing a type, adding NOT NULL without a default) break the **previous** code version, which is still running mid-rollout and is your rollback target.\n\nMake “contract” migrations a separate release, at least one full release after the code stopped using the column. Lint for it: tools like Squawk can flag dangerous statements in PRs. Track pending contract steps in the PR template or backlog.',
      callout: { kind: 'tip', text: 'Adding is safe. Removing waits for a later release.' },
      scene: { upTo: 10, hi: [9] },
    },
    {
      label: 'Failure',
      tag: 'example',
      title: 'When a migration fails',
      body:
        'What if migration 005 fails, maybe because a lock times out? The Job stops with an error, and the pipeline sees it. It does **not** roll out the new pods, so v1.4 keeps running as if nothing happened. The team reads the Job’s logs, fixes the migration file and tries again with a new commit.',
      analogy: 'If the new shelves won’t fit, the builder stops and tells the manager. The library stays open with the old shelves while they rethink the plan.',
      deeper:
        'Postgres runs DDL inside a transaction, so a failed migration file rolls back cleanly (except non-transactional statements like `CREATE INDEX CONCURRENTLY`, which need care).\n\n- `kubectl logs job/taskboard-migrate-3f2a1c9 -n taskboard`\n- With a Helm pre-upgrade hook, a failed hook fails the upgrade; with `--atomic` nothing changes.\n- In Argo CD, a failed PreSync hook stops the sync.\n\nFix forward with a new migration; never edit a file that has already run in production (Flyway checksums will refuse it).',
      scene: { upTo: 11, hi: [10] },
    },
    {
      label: 'Job or step?',
      tag: 'tradeoff',
      title: 'Job, pipeline step, or at app start?',
      body:
        'Where should migrations run? A **Job** inside the cluster can reach the private database easily. A **pipeline step** gives clear logs next to the deploy. Running them when each API copy starts sounds easy, but three copies starting at once would all try to change the table. TaskBoard uses a Job, started before the rollout.',
      analogy: 'You hire one builder for the shelves before opening time, rather than asking every librarian to do a bit of building as they arrive.',
      deeper:
        '- **Kubernetes Job / Helm hook / Argo PreSync**: runs inside the VNet with Workload Identity; ordering is handled by the deploy tool.\n- **Pipeline step**: the runner needs network access to the private server (self-hosted runner in the VNet); logs live with the deployment.\n- **On app start / init container**: every replica races (locks help), slows starts, and couples deploys to migrations; avoid for anything slow.\n\nWhatever you pick: one runner at a time, idempotent, ordered before the rollout, with a timeout.',
      scene: { upTo: 11, hi: [1, 5] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Every database change is a numbered file in `db/migrations`.\n- Make sure there is a backup and a restore point first.\n- Run migrations as a **Job before** the new pods roll out.\n- **Expand and contract**: add first, move data, remove last.\n- Never drop a column in the same release. A failed migration stops the deploy.',
      deeper:
        '- Versioned, ordered, idempotent migrations tracked in `pgmigrations` / `flyway_schema_history` with an advisory lock.\n- Pre-migration restore point; PITR as last resort.\n- Helm `pre-upgrade` hook / Argo CD `PreSync` / pipeline step, on port 5432, `lock_timeout` set.\n- Schema must support N and N+1 code; destructive changes a release later.\n- Fail → no rollout; fix forward with a new migration.',
      scene: { upTo: 11 },
    },
  ],
  devNotes: [
    'Set `lock_timeout` and `statement_timeout` in migrations so a blocked `ALTER TABLE` fails fast instead of freezing every write to `tasks`.',
    'Use `CREATE INDEX CONCURRENTLY` (outside a transaction) and batch large backfills (for example 5,000 rows per transaction) to avoid long locks and WAL spikes.',
    'Test migrations in CI against a real `postgres:16` service container, including running `up` on a copy of production-sized data in staging.',
    'Never edit an applied migration file; add a new one.',
  ],
  interview: [
    {
      q: 'How do you deploy a schema change with zero downtime?',
      a: 'Use expand and contract. First, an additive, backward-compatible migration (new nullable column or table) runs before the rollout, so both old and new code work. Then deploy code that writes to both and reads the new structure, backfill in batches, and finally, in a later release once no code uses it, drop the old structure. Keep locks short with `lock_timeout` and concurrent index builds.',
    },
    {
      q: 'Where should database migrations run in a Kubernetes deployment, and why not in the app’s startup?',
      a: 'Run them once per release, before the new pods roll out: a Kubernetes Job as a Helm pre-upgrade hook or Argo CD PreSync hook, or a pipeline step. Running them at app startup makes every replica race for the lock, slows startup and readiness, and ties scaling events to schema changes. The migration tool’s lock table keeps it idempotent either way.',
    },
    {
      q: 'Your release dropped a column and you now need to roll back the API. What happens?',
      a: 'The previous API version still queries that column, so it errors as soon as it runs, and rolling back pods does not bring the column back. You would need to restore data via point-in-time restore (losing later writes) or recreate the column and backfill. That is why destructive changes must ship at least one release after the code stopped using them.',
    },
  ],
  pitfalls: [
    'Dropping or renaming a column in the same release as the code change, breaking old pods mid-rollout and any rollback.',
    'Running migrations through PgBouncer in transaction mode, which can break advisory locks and multi-statement migrations.',
    'Assuming `helm rollback` or `kubectl rollout undo` also reverts the database.',
    'Large `UPDATE` backfills in one transaction that lock the table and bloat WAL.',
  ],
};

const chapter: Chapter = {
  id: 'dv-cd',
  num: 8,
  title: 'Continuous Delivery (CD) to AKS',
  blurb: 'How every merge to main travels safely to AKS: pipelines with approvals, Helm charts, GitOps with Argo CD, rollout strategies and safe database migrations.',
  lessons: [cdPipeline, helmCharts, gitopsArgo, deploymentStrategies, dbMigrations],
  quiz: [
    {
      q: 'TaskBoard deploys every merge to staging automatically, but production needs a team lead’s approval. What is this called?',
      options: ['Continuous integration', 'Continuous deployment', 'Continuous delivery', 'Blue-green deployment'],
      answer: 2,
      explain: 'Continuous delivery keeps every change releasable and automates everything up to production, where a human approves. Continuous deployment has no manual gate.',
    },
    {
      q: 'Why does the production job deploy `taskboard-api:3f2a1c9` from ACR instead of running `docker build` again?',
      options: [
        'So production runs exactly the artifact that was tested in staging',
        'Because AKS cannot pull freshly built images',
        'Because building twice is not allowed by GitHub Actions',
        'To save storage in ACR',
      ],
      answer: 0,
      explain: 'Build once, promote everywhere: a rebuild can pick up different base layers or dependencies, so you would ship something you never tested.',
    },
    {
      q: 'Which command installs TaskBoard if it is missing, or upgrades it if it already exists, with a new image tag?',
      options: [
        '`kubectl create -f helm/taskboard`',
        '`helm install taskboard --force`',
        '`helm template taskboard ./helm/taskboard`',
        '`helm upgrade --install taskboard ./helm/taskboard -n taskboard --set image.tag=3f2a1c9`',
      ],
      answer: 3,
      explain: '`upgrade --install` is idempotent: it installs on the first run and upgrades afterwards. `helm template` only renders YAML locally.',
    },
    {
      q: 'Argo CD keeps setting `taskboard-api` back to 3 replicas a few minutes after the HPA scales it to 7. What is the best fix?',
      options: [
        'Turn off the HPA',
        'Make Argo CD ignore `/spec/replicas` (or remove `replicas` from the manifest) so the HPA owns it',
        'Run `kubectl scale` every few minutes',
        'Switch to push-based deployment',
      ],
      answer: 1,
      explain: 'Self-heal treats the HPA’s change as drift. Let the HPA own the field with `ignoreDifferences` or by not setting replicas in git.',
    },
    {
      q: 'With `replicas: 4`, `maxSurge: 1` and `maxUnavailable: 0`, what happens during a rolling update?',
      options: [
        'All 4 pods are replaced at once',
        'One pod is killed first, then a new one starts',
        'Up to 5 pods run, and 4 stay available at all times',
        'Traffic is split 10% / 90% between versions',
      ],
      answer: 2,
      explain: 'maxSurge 1 allows one extra pod above 4, and maxUnavailable 0 means no drop below 4 ready pods, so each new pod must be Ready before an old one goes.',
    },
    {
      q: 'A canary at 10% shows a jump in 5xx errors. What should happen next?',
      options: [
        'Promote to 50% to collect more data',
        'Abort: send all traffic back to v1 and scale the canary down',
        'Restore the database from backup',
        'Delete the ingress',
      ],
      answer: 1,
      explain: 'Canaries exist to limit blast radius; on bad metrics, abort and investigate. Argo Rollouts or Flagger can do this automatically.',
    },
    {
      q: 'You want to replace the `done boolean` column with `status text`. What is the safe first release?',
      options: [
        'Add `status` alongside `done`, have the code write both, and drop `done` in a later release',
        'Rename `done` to `status` and change its type in one migration',
        'Drop `done` and add `status` in the same migration',
        'Deploy the new code first, then run the migration afterwards',
      ],
      answer: 0,
      explain: 'Expand and contract: additive changes keep the schema compatible with old and new pods during the rollout and with any rollback. The drop comes later.',
    },
  ],
  terms: {
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change pushed to the repo.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing tested builds; delivery keeps a manual approval for production, deployment does not.' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes service.' },
    ACR: { full: 'Azure Container Registry', desc: 'A private registry for container images and Helm charts.' },
    YAML: { full: 'YAML Ain’t Markup Language', desc: 'An indentation-based text format used for Kubernetes manifests and pipeline files.' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where teammates review the change and checks run.' },
    SHA: { full: 'Secure Hash Algorithm', desc: 'Here, a git commit hash; the short form (3f2a1c9) is used as an image tag.' },
    OIDC: { full: 'OpenID Connect', desc: 'Lets a pipeline swap a signed token for an Azure token, with no stored secret.' },
    CRD: { full: 'Custom Resource Definition', desc: 'Adds a new object type to Kubernetes, such as Argo CD’s Application.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Adds or removes pod replicas based on CPU or other metrics.' },
    SLO: { full: 'Service Level Objective', desc: 'An internal reliability target, such as 99.9% of requests succeeding.' },
    CLI: { full: 'Command-Line Interface', desc: 'A text tool you type commands into, such as `helm`, `kubectl` or `argocd`.' },
    OCI: { full: 'Open Container Initiative', desc: 'The standard format for container images and other artifacts (like Helm charts) in registries.' },
    CNCF: { full: 'Cloud Native Computing Foundation', desc: 'The foundation that hosts Kubernetes, Argo, Flux, Helm and other projects.' },
    DDL: { full: 'Data Definition Language', desc: 'SQL statements that change structure, such as CREATE, ALTER and DROP.' },
    SQL: { full: 'Structured Query Language', desc: 'The language used to query and change relational databases like PostgreSQL.' },
    PITR: { full: 'Point-In-Time Restore', desc: 'Restoring a database to any moment within its backup retention period.' },
    WAL: { full: 'Write-Ahead Log', desc: 'Postgres’s log of every change, used for crash recovery and replication.' },
    SSO: { full: 'Single Sign-On', desc: 'Signing in once with a central identity provider (such as Entra ID) to use many tools.' },
    SDK: { full: 'Software Development Kit', desc: 'Libraries and tools for building against a platform, such as the Azure SDK.' },
  },
};

export default chapter;
