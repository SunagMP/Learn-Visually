import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Observability (topology) ───────────────────────── */
const observability: Lesson = {
  id: 'dv-observability',
  title: 'Observability: Logs, Metrics & Traces',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Once TaskBoard is live, you need to see inside it: what it says, how busy it is, and where each request spends its time.',
  bigIdea: 'Observability is like a hospital monitor for your app: a diary of what happened (logs), a heart-rate screen (metrics) and an X-ray of one visit (traces).',
  learn: [
    'The three signals: logs, metrics and traces',
    'Where TaskBoard’s logs go and how to search them',
    'How metrics turn into Grafana dashboards',
    'How a trace follows one request through the system',
    'What alerts, SLOs and error budgets are',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'user', x: 70, y: 110, label: 'Users', info: 'People using TaskBoard in their browser.' },
      { id: 'ing', kind: 'gateway', x: 180, y: 110, label: 'Ingress', sub: 'Gateway', info: 'The ingress controller (AKS application routing with Gateway API, or Application Gateway for Containers) at taskboard.example.com. Its access logs are a goldmine too.' },
      { id: 'api', kind: 'pod', x: 290, y: 110, label: 'taskboard-api', sub: ':3000', info: 'The Node.js API pods. They write logs to stdout, expose /metrics and send traces.' },
      { id: 'db', kind: 'db', x: 400, y: 110, label: 'taskboard-pg', sub: 'PostgreSQL 16', info: 'Azure Database for PostgreSQL – Flexible Server. It has its own metrics (CPU, connections, storage).' },
      { id: 'logs', kind: 'monitor', x: 200, y: 320, label: 'Log Analytics', sub: 'Container Insights', info: 'Container Insights collects every pod’s stdout/stderr into a Log Analytics workspace. You search it with KQL.' },
      { id: 'prom', kind: 'monitor', x: 330, y: 320, label: 'Prometheus', sub: 'Azure Managed', info: 'Azure Monitor managed service for Prometheus scrapes numbers like CPU, request count and latency.' },
      { id: 'ai', kind: 'monitor', x: 460, y: 320, label: 'App Insights', sub: 'traces', info: 'Application Insights receives OpenTelemetry traces and shows each request as a timeline.' },
      { id: 'graf', kind: 'monitor', x: 600, y: 320, label: 'Grafana', sub: 'Azure Managed', info: 'Azure Managed Grafana draws dashboards from Prometheus, Log Analytics and App Insights.' },
      { id: 'oncall', kind: 'phone', x: 730, y: 320, label: 'On-call', info: 'The engineer whose phone buzzes when an alert fires.' },
    ],
    links: [
      { from: 'user', to: 'ing' },
      { from: 'ing', to: 'api' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'logs', label: 'stdout', dashed: true },
      { from: 'api', to: 'prom', label: '/metrics', dashed: true },
      { from: 'api', to: 'ai', label: 'traces', dashed: true },
      { from: 'prom', to: 'graf' },
      { from: 'graf', to: 'oncall', label: 'alert' },
    ],
  },
  steps: [
    {
      label: 'Blind',
      tag: 'problem',
      title: 'Is TaskBoard OK right now?',
      body:
        'TaskBoard is live on AKS. People are adding tasks. But a user writes: “It’s slow!” Is it the API? The database? Just their Wi-Fi? Right now you cannot tell. The app is a closed box. You need ways to **see inside** it while it runs.',
      analogy: 'Imagine a patient in hospital with no heart monitor and no notes. The doctor can only guess. Apps in production need monitors too.',
      deeper:
        '**Monitoring** answers “is it broken?” for problems you predicted. **Observability** is the wider ability to ask *new* questions of a running system from the data it emits, without shipping new code.\n\nIn production you can’t attach a debugger to a pod serving real users. Everything you learn comes from the **telemetry** the app and platform send out: logs, metrics and traces.',
      scene: {
        hide: ['logs', 'prom', 'ai', 'graf', 'oncall'],
        active: ['api'],
        packets: [{ path: ['user', 'ing', 'api', 'db'], label: 'GET /api/tasks', tone: 'req' }],
        notes: [{ at: 'api', text: 'Slow? Broken?\nWho knows?', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: '3 signals',
      tag: 'concept',
      title: 'Three ways to see inside',
      body:
        'There are three kinds of clues. **Logs** are written diary lines: “task 42 created”. **Metrics** are numbers over time, like requests per second or CPU use. **Traces** follow one single request from start to finish. Each answers a different question. Together they show you what is going on.',
      analogy: 'Think of the hospital again: the nurse’s notes are logs, the heart-rate screen is metrics, and an X-ray of one patient’s visit is a trace.',
      deeper:
        '- **Logs**: timestamped events, ideally structured JSON. High detail, expensive at volume. Answer “what exactly happened?”\n- **Metrics**: numeric time series with labels (`http_requests_total{route="/api/tasks",status="500"}`). Cheap, great for dashboards and alerts. Answer “how much / how fast?”\n- **Traces**: a tree of timed **spans** for one request across services. Answer “where did the time go?”\n\nOpenTelemetry is the vendor-neutral standard for producing all three.',
      callout: { kind: 'key', text: 'Logs say what happened. Metrics say how much. Traces say where the time went.' },
      scene: {
        hide: ['graf', 'oncall'],
        active: ['logs', 'prom', 'ai'],
        hot: ['api-logs', 'api-prom', 'api-ai'],
      },
    },
    {
      label: 'Logs',
      tag: 'technique',
      title: 'Logs: the app’s diary',
      body:
        'The TaskBoard API just prints its diary lines to the screen, called **stdout** (standard output). It does not write files. AKS collects those lines from every pod with **Container Insights**. They land in **Log Analytics**, a big searchable store. There you type a search, in a language called **KQL**, to find the lines you need.',
      analogy: 'It’s like every nurse dropping their notes into one central folder. Later, anyone can search the folder for “room 42” instead of running from ward to ward.',
      deeper:
        'Containers should log to **stdout/stderr**; the node agent (Azure Monitor Agent) ships them to the workspace table `ContainerLogV2`. Log JSON so fields are queryable:\n\n`{"level":"error","msg":"insert failed","taskId":42,"traceId":"4bf9…"}`\n\nKQL example:\n\n```kql\nContainerLogV2\n| where PodNamespace == "taskboard"\n| where ContainerName == "taskboard-api"\n| where LogMessage has "error"\n| summarize count() by bin(TimeGenerated, 5m)\n```\n\nQuick look without Azure: `kubectl logs deploy/taskboard-api -n taskboard --since=10m`.',
      callout: { kind: 'tip', text: 'Never log passwords, tokens or personal data. Logs are read by many people and kept for a long time.' },
      scene: {
        hide: ['graf', 'oncall'],
        active: ['logs'],
        dim: ['prom', 'ai'],
        hot: ['api-logs'],
        packets: [
          { path: ['user', 'ing', 'api'], label: 'POST /api/tasks', tone: 'req' },
          { path: ['api', 'logs'], label: 'log: task created', tone: 'data', delay: 2.2 },
        ],
      },
    },
    {
      label: 'Metrics',
      tag: 'technique',
      title: 'Metrics: numbers over time',
      body:
        'A **metric** is a number measured again and again. How many requests per second? How long did they take? How busy is the CPU? TaskBoard shows its numbers on a page called `/metrics`. Every 30 seconds **Prometheus** (a tool that collects numbers) reads them and stores them as a timeline.',
      analogy: 'It’s like the heart-rate screen by the bed. It doesn’t say why, but one glance shows if things are normal or racing.',
      deeper:
        'The API uses `prom-client` to expose counters and histograms:\n\n`http_requests_total{route,method,status}` and `http_request_duration_seconds_bucket{le="0.25"}`.\n\n**Azure Monitor managed service for Prometheus** runs the scraper in AKS (enabled with `az aks update --enable-azure-monitor-metrics`) and stores samples in an Azure Monitor workspace. You query with **PromQL**, e.g. p95 latency:\n`histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`.\n\nKeep label values low-cardinality: never put user ids or task ids in labels.',
      scene: {
        hide: ['oncall'],
        active: ['prom'],
        dim: ['logs', 'ai'],
        hot: ['api-prom', 'prom-graf'],
        packets: [
          { path: ['api', 'prom'], label: 'cpu 63% · 120 req/s', tone: 'data' },
          { path: ['prom', 'graf'], label: 'time series', tone: 'data', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Traces',
      tag: 'technique',
      title: 'Traces: follow one request',
      body:
        'A **trace** follows one request all the way through. It gets an ID number at the ingress. The API and the database call keep that same ID. Each part records how long it took. In **Application Insights** you see a timeline: 20 ms in the API, 400 ms waiting for the database. Now you know where it was slow!',
      analogy: 'It’s like a parcel with a tracking number. Every depot scans it, so you can see exactly where it sat waiting.',
      deeper:
        'A **trace** is a tree of **spans** sharing one trace id, passed between hops in the W3C `traceparent` header.\n\nAdd the OpenTelemetry Node SDK (or the Azure Monitor OpenTelemetry Distro, `@azure/monitor-opentelemetry`) to `taskboard-api`; auto-instrumentation creates spans for Express routes and `pg` queries. Export over OTLP or straight to Application Insights using its connection string (from Key Vault, not git).\n\nPut the `traceId` in every log line too, so you can jump from a slow span to its logs.',
      callout: { kind: 'tip', text: 'Logs, metrics and traces are strongest when linked: a spike on the graph → the slow traces → their log lines.' },
      scene: {
        hide: ['oncall'],
        active: ['ai'],
        dim: ['logs', 'prom'],
        hot: ['ing-api', 'api-db', 'api-ai'],
        packets: [
          { path: ['user', 'ing', 'api', 'db'], label: 'trace 4bf9…', tone: 'req' },
          { path: ['api', 'ai'], label: 'spans: api 20ms, db 400ms', tone: 'data', delay: 3.4 },
        ],
      },
    },
    {
      label: 'Dashboards',
      tag: 'example',
      title: 'One screen to see TaskBoard’s health',
      body:
        'Numbers in a database are hard to read. **Grafana** turns them into a **dashboard**: a screen of charts. The TaskBoard dashboard shows requests per second, errors, response time and how many pods are running. The team keeps it on a big screen. A quick look says “all good” or “something’s wrong”.',
      analogy: 'It’s like the car dashboard: speed, fuel and engine warning lights, all in one glance while you drive.',
      deeper:
        '**Azure Managed Grafana** connects to the Azure Monitor workspace (Prometheus), Log Analytics and App Insights using its managed identity. Start from the built-in Kubernetes dashboards, then add a TaskBoard one built around the **RED** method for request-driven services: **R**ate, **E**rrors, **D**uration.\n\nFor infrastructure use **USE**: Utilisation, Saturation, Errors (CPU, memory, DB connections). Keep dashboards as JSON in git (`/monitoring/dashboards`) so they’re reviewed and versioned like code.',
      scene: {
        hide: ['oncall'],
        active: ['graf'],
        hot: ['prom-graf'],
        tables: [
          {
            title: 'TaskBoard dashboard',
            cols: ['Panel', 'Now'],
            rows: [
              ['Requests/s', '120'],
              ['Errors', '0.2%'],
              ['p95 time', '180 ms'],
              ['API pods', '3'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Alerts',
      tag: 'technique',
      title: 'Alerts: wake someone only when it matters',
      body:
        'Nobody can stare at a dashboard all night. So you set **alerts**: rules that watch the numbers for you. For example: “if more than 2% of requests fail for 5 minutes, ping the on-call engineer.” Good alerts are about what users feel, like errors and slowness. Not every tiny blip.',
      analogy: 'It’s like a smoke alarm. You don’t watch the kitchen all night; the alarm rings only when there’s real smoke.',
      deeper:
        'Use **Prometheus alert rules** (managed rule groups in Azure Monitor) or log-search alerts, routed through **Action Groups** to email, SMS, Teams or PagerDuty.\n\n`sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.02` for `5m` → severity 1.\n\nAlert on **symptoms** (errors, latency, saturation users will feel), not on every cause. Each alert should be actionable and link to a runbook. Noisy alerts cause alert fatigue and real pages get ignored.',
      callout: { kind: 'warn', text: 'Too many alerts are as bad as none. People start ignoring them.' },
      scene: {
        active: ['oncall'],
        hot: ['prom-graf', 'graf-oncall'],
        packets: [
          { path: ['api', 'prom'], label: '5xx 3%', tone: 'bad' },
          { path: ['prom', 'graf', 'oncall'], label: 'ALERT: errors > 2%', tone: 'bad', delay: 1.3 },
        ],
      },
    },
    {
      label: 'SLOs',
      tag: 'concept',
      title: 'SLOs and error budgets',
      body:
        'How good is “good enough”? The team makes a promise called an **SLO** (a reliability goal). For TaskBoard: “99.9% of requests succeed each month.” That leaves 0.1% that may fail. This allowance is the **error budget**. Budget left? Ship new features. Budget used up? Pause and fix reliability first.',
      analogy: 'Think of a monthly allowance of “oops” moments. Spend it wisely on trying new things. When it runs out, you stop and tidy up.',
      deeper:
        '- **SLI**: the measured indicator, e.g. good requests ÷ all requests (non-5xx, under 500 ms).\n- **SLO**: the target for that SLI over a window, e.g. 99.9% over 30 days.\n- **SLA**: a contract with customers, with penalties; set it looser than the SLO.\n\n99.9% over 30 days ≈ **43 minutes** of full outage. Track the **burn rate**: alert when the budget is being spent, say, 14× faster than sustainable (fast burn) or 6× over 6 h (slow burn). SRE teams use the budget to balance release speed against stability.',
      scene: {
        active: ['graf'],
        tables: [
          {
            title: 'SLO · last 30 days',
            cols: ['Item', 'Value'],
            rows: [
              ['SLO', '99.9% OK'],
              ['Budget', '43 min'],
              ['Used', '12 min'],
              ['Left', '31 min'],
            ],
            hi: [3],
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
        '- **Logs**: diary lines from stdout, searched in Log Analytics.\n- **Metrics**: numbers over time, collected by Prometheus.\n- **Traces**: one request’s journey, shown in Application Insights.\n- **Grafana** draws dashboards; **alerts** call for help.\n- An **SLO** is the goal; the **error budget** is how much failure you can afford.',
      deeper:
        '- stdout → Container Insights → Log Analytics (`ContainerLogV2`, KQL).\n- `/metrics` → Azure Managed Prometheus (PromQL) → Azure Managed Grafana.\n- OpenTelemetry SDK → Application Insights (distributed traces, `traceparent`).\n- Alert on user-facing symptoms via Action Groups, each with a runbook.\n- SLI → SLO → error budget → burn-rate alerts; SLA is the external contract.',
      scene: { active: ['logs', 'prom', 'ai', 'graf', 'oncall'] },
    },
  ],
  devNotes: [
    'Log structured JSON to stdout with a `traceId` field; let the platform ship it. Never write log files inside the container.',
    'Enable Container Insights and Managed Prometheus with `az aks update --enable-azure-monitor-metrics` plus the monitoring add-on, and link a Managed Grafana instance.',
    'Keep metric label cardinality low: no user ids, task ids or raw URLs as label values.',
    'Use Basic/Auxiliary log tiers and data collection rules to filter noisy namespaces; Log Analytics ingestion is billed per GB.',
    'Write SLOs for the user journeys that matter (load tasks, create task) and alert on burn rate, not raw thresholds.',
  ],
  interview: [
    {
      q: 'What is the difference between monitoring and observability?',
      a: 'Monitoring checks known failure modes with predefined dashboards and alerts: “is CPU high, is the site up?” Observability is a property of the system: it emits rich enough telemetry (logs, metrics, traces with shared context) that you can answer questions you didn’t anticipate, like “why are only Android users in India seeing slow task saves?”, without deploying new code.',
    },
    {
      q: 'How would you find why one API endpoint got slow in AKS?',
      a: 'Start with metrics: p95 latency by route in Grafana to confirm which route and when. Then open traces for slow requests in Application Insights to see which span grows, for example the `pg` query. Jump via `traceId` to the logs for errors or retries, and check DB metrics (CPU, connections, locks) and recent deploys. Correlate the start time with a release.',
    },
    {
      q: 'Explain SLI, SLO, SLA and error budget.',
      a: 'An SLI is a measurement, such as the ratio of successful requests under 500 ms. An SLO is the internal target, say 99.9% over 30 days. An SLA is an external contract with penalties, usually looser than the SLO. The error budget is 100% minus the SLO; while budget remains, the team ships features, and when it is burned, it prioritises reliability work.',
    },
    {
      q: 'Why alert on symptoms rather than causes?',
      a: 'Users feel symptoms such as errors and latency, while causes like high CPU on one node may not hurt anyone. Symptom alerts are fewer, more actionable and catch unknown causes too. Cause-level signals belong on dashboards for diagnosis. This reduces alert fatigue and lowers MTTR because each page means real user impact.',
    },
  ],
  pitfalls: [
    'Putting high-cardinality values (user id, full URL) into Prometheus labels, which explodes storage and cost.',
    'Collecting every log at debug level forever, then being surprised by the Log Analytics bill.',
    'Paging on every CPU spike, so the on-call learns to ignore alerts.',
    'Traces that stop at the first service because the `traceparent` header is not propagated.',
  ],
};

/* ───────────────────────── Lesson: Scaling (ScalingSim) ───────────────────────── */
const scaling: Lesson = {
  id: 'dv-scaling',
  title: 'Scaling Up and Out',
  minutes: 12,
  level: 'Intermediate',
  summary: 'When more people use TaskBoard, AKS can add pods and even whole machines automatically, and shrink again when it’s quiet.',
  bigIdea: 'Scaling is like a restaurant at lunchtime: hire more cooks when the queue grows (pods), open another kitchen when cooks run out of room (nodes), and send them home when it’s quiet.',
  learn: [
    'Vertical vs horizontal scaling',
    'How the HPA adds and removes `taskboard-api` pods',
    'How the cluster autoscaler adds nodes for pending pods',
    'How KEDA scales on queue length instead of CPU',
    'How to scale the PostgreSQL database',
  ],
  visual: { type: 'custom', widget: 'ScalingSim' },
  steps: [
    {
      label: 'Rush hour',
      tag: 'problem',
      title: 'Monday morning: everyone opens TaskBoard',
      body:
        'On Sunday night, few people use TaskBoard. On Monday at 9 am, everyone plans their week at once. Traffic jumps ten times. If you only have the same few copies of the API, they get swamped. Pages load slowly or fail. You need TaskBoard to grow when it’s busy.',
      analogy: 'Imagine a café with one cook. Fine at 3 pm. At lunchtime the queue goes out the door and food gets cold.',
      deeper:
        'Load is rarely flat: daily peaks, weekly cycles, marketing spikes. Sizing for the peak all the time wastes money; sizing for the average fails at the peak.\n\nKubernetes gives you **autoscaling** at three levels: pods (HPA, VPA, KEDA), nodes (cluster autoscaler / node auto-provisioning) and, outside the cluster, managed services like the database. Try the slider: low traffic keeps 2 pods idle at low CPU.',
      scene: { rps: 100, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
    {
      label: 'Up vs out',
      tag: 'concept',
      title: 'Bigger, or more?',
      body:
        'There are two ways to grow. **Vertical scaling** (scaling up) gives one copy more power: a bigger machine with more CPU and memory. **Horizontal scaling** (scaling out) adds more copies of the same app. Vertical has a limit and often needs a restart. Horizontal can keep going and survives one copy failing.',
      analogy: 'Vertical is giving your one cook a bigger stove. Horizontal is hiring more cooks. Bigger stoves run out; more cooks just need more kitchen space.',
      deeper:
        '- **Vertical**: raise a pod’s `resources.requests/limits`, or move to a bigger VM size. Simple, but bounded by the largest machine, and changing it usually restarts the pod (in-place pod resize is maturing in Kubernetes 1.33+). The **VPA** can recommend or apply sizes.\n- **Horizontal**: more replicas behind the Service. Needs a **stateless** app: `taskboard-api` keeps no session in memory and stores everything in PostgreSQL, so any pod can serve any request.',
      callout: { kind: 'key', text: 'Horizontal scaling only works if the app is stateless: no important data kept inside one copy.' },
      scene: { rps: 300, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
    {
      label: 'HPA',
      tag: 'technique',
      title: 'The HPA adds pods for you',
      body:
        'The **HPA** (Horizontal Pod Autoscaler) is a robot that watches how busy the API pods are. TaskBoard’s rule says: keep between **2 and 10** pods, and aim for **70% CPU**. When the pods get busier than that, the HPA adds more. Drag the traffic slider up and watch new pods appear.',
      analogy: 'It’s like a café manager watching the cooks. When they’re all rushing, the manager calls in extra cooks from the staff list.',
      deeper:
        'An `autoscaling/v2` HorizontalPodAutoscaler named `taskboard-api` in namespace `taskboard`:\n\n```yaml\napiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nspec:\n  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: taskboard-api }\n  minReplicas: 2\n  maxReplicas: 10\n  metrics:\n  - type: Resource\n    resource:\n      name: cpu\n      target: { type: Utilization, averageUtilization: 70 }\n```\n\nCPU % is measured against the pod’s **CPU request**, so requests must be set. Check it with `kubectl get hpa -n taskboard`.',
      scene: { rps: 600, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
    {
      label: 'The math',
      tag: 'concept',
      title: 'How the HPA decides how many',
      body:
        'Every 15 seconds the HPA does a small sum. If 4 pods are at 105% CPU and the goal is 70%, it needs about 1.5 times more pods. So 4 becomes 6. Then the work spreads out and each pod calms down. It never goes above 10 or below 2.',
      analogy: 'If 4 cooks are each doing one and a half cooks’ worth of work, you need 6 cooks to bring everyone back to a comfortable pace.',
      deeper:
        'The formula: `desired = ceil(current × currentMetric / target)` → `ceil(4 × 105 / 70) = 6`, clamped to `[minReplicas, maxReplicas]`.\n\nThe metrics-server supplies CPU/memory every ~15 s. A 10% tolerance avoids flapping. Scale-up is fast by default; scale-down waits a **5-minute stabilization window**. Tune with `spec.behavior`, e.g. allow doubling every 60 s on the way up but removing only 1 pod per minute on the way down.',
      scene: { rps: 900, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
    {
      label: 'Pending',
      tag: 'tradeoff',
      title: 'No room left on the nodes',
      body:
        'Pods need a place to run: a **node** (one of the virtual machines in the cluster). TaskBoard starts with 2 nodes that fit 4 API pods each. When the HPA asks for a 9th pod, there is no room. That pod waits in a state called **Pending**. Adding pods is not enough. You need more machines.',
      analogy: 'You called in more cooks, but the kitchen only has room for eight. The extra cook waits at the door.',
      deeper:
        'The scheduler places pods by their **requests** (CPU/memory reserved), not actual use. If no node has enough free allocatable capacity, the pod stays `Pending` with an event like `0/2 nodes are available: 2 Insufficient cpu`.\n\nSee it with `kubectl get pods -n taskboard --field-selector=status.phase=Pending` and `kubectl describe pod <name>`. The HPA did its job; the cluster is now the bottleneck.',
      scene: { rps: 1400, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
    {
      label: 'Nodes',
      tag: 'technique',
      title: 'The cluster autoscaler adds machines',
      body:
        'The **cluster autoscaler** watches for Pending pods. When it sees one, it asks Azure for a new node in TaskBoard’s user pool. After a minute or two the new machine joins, and the waiting pods move in. When it’s quiet again, it removes empty nodes to save money. TaskBoard’s pool can grow from 2 up to 5.',
      analogy: 'When cooks are stuck at the door, the owner opens the spare kitchen next door. When lunch is over, the spare kitchen closes.',
      deeper:
        'Enable it per node pool:\n`az aks nodepool update -g rg-taskboard-prod --cluster-name aks-taskboard -n userpool --enable-cluster-autoscaler --min-count 2 --max-count 5`\n\nIt grows the pool’s **VMSS** when pods are unschedulable and removes nodes that stay underused (default ~10 min) if their pods fit elsewhere. A new node takes ~1–3 min, so keep some headroom. AKS **node auto-provisioning** (Karpenter-based) is the newer option that picks VM sizes for you.',
      callout: { kind: 'tip', text: 'Pods scale in seconds. Nodes take minutes. Keep a little spare room so a sudden rush doesn’t wait for new machines.' },
      scene: { rps: 1800, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
    {
      label: 'KEDA',
      tag: 'technique',
      title: 'KEDA: scale on the queue, not the CPU',
      body:
        'Some work is not web requests. When a task is completed, a message goes into a **queue** (a waiting line of jobs) in Azure Service Bus. A worker sends the emails. CPU says little here. What matters is how long the line is. **KEDA** watches the queue and adds workers when it grows, even down to zero when it’s empty.',
      analogy: 'It’s like counting order tickets on the kitchen rail. Ten tickets waiting? Bring in another cook, no matter how calm the cooks look.',
      deeper:
        '**KEDA** (an AKS add-on: `az aks update --enable-keda`) feeds external metrics into an HPA via a `ScaledObject`:\n\n```yaml\nkind: ScaledObject\nspec:\n  scaleTargetRef: { name: notify-service }\n  minReplicaCount: 0\n  maxReplicaCount: 20\n  triggers:\n  - type: azure-servicebus\n    metadata: { queueName: task-events, messageCount: "50" }\n    authenticationRef: { name: sb-workload-identity }\n```\n\nScalers exist for Service Bus, Kafka, Prometheus queries, cron schedules and more.',
      scene: { rps: 700, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Scale down',
      tag: 'concept',
      title: 'Shrinking when it’s quiet',
      body:
        'At night traffic drops. The HPA slowly removes extra pods, but never below 2. It waits a few minutes first, in case the rush comes back. Then the cluster autoscaler removes nodes that are empty. You pay for busy hours only. Keeping 2 pods means one can fail and TaskBoard still works.',
      analogy: 'After lunch the manager sends extra cooks home, but always keeps two on shift in case one gets sick.',
      deeper:
        'Scale-down is deliberately slower than scale-up (stabilization window, default 300 s) to prevent **flapping**. Pods are removed gracefully: they get `SIGTERM`, are taken out of Service endpoints, and have `terminationGracePeriodSeconds` to finish in-flight requests, so handle `SIGTERM` in Express.\n\nA **PodDisruptionBudget** (`minAvailable: 1`) stops node scale-down or upgrades from evicting all API pods at once. `minReplicas: 2` plus spreading across zones keeps TaskBoard highly available.',
      scene: { rps: 150, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Database',
      tag: 'tradeoff',
      title: 'The database is harder to scale',
      body:
        'You can run 10 API copies, but they all share one database. If it gets too busy, everything slows. The easy fix is **vertical**: pick a bigger database size. You can also add **read replicas**: copies that only answer reading questions, like “list my tasks”. All writes still go to the main one.',
      analogy: 'More cooks don’t help if there’s one fridge and everyone queues at it. Get a bigger fridge, or put copies of the common ingredients in extra fridges.',
      deeper:
        'Options for `taskboard-pg` (Flexible Server):\n\n- **Scale compute**: change SKU, e.g. General Purpose D4ds → D8ds (`az postgres flexible-server update --sku-name Standard_D8ds_v5`); a short restart.\n- **Storage/IOPS**: grow storage or use Premium SSD v2.\n- **Read replicas**: `az postgres flexible-server replica create`; route `GET /api/tasks` to the replica (asynchronous, so slightly stale reads).\n- **Connection pooling**: enable built-in **PgBouncer**; 10 pods × 10 connections adds up fast.\n\nAdd indexes and cache before buying bigger hardware.',
      callout: { kind: 'warn', text: 'Scaling out the API can make the database the bottleneck. Watch its CPU and connections too.' },
      scene: { rps: 1200, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Vertical** = bigger copy. **Horizontal** = more copies.\n- The **HPA** keeps `taskboard-api` between 2 and 10 pods at about 70% CPU.\n- **Pending** pods make the **cluster autoscaler** add nodes (2 to 5).\n- **KEDA** scales workers by queue length.\n- The database scales with a bigger size, replicas and pooling.',
      deeper:
        '- HPA `autoscaling/v2`: `desired = ceil(current × metric / target)`, needs CPU requests.\n- Scale-up fast, scale-down after a 5-min stabilization window; handle `SIGTERM`, add a PDB.\n- Cluster autoscaler grows the VMSS for unschedulable pods; node auto-provisioning picks VM sizes.\n- KEDA `ScaledObject` for event-driven scaling, including to zero.\n- PostgreSQL: bigger SKU, read replicas, PgBouncer, indexes.',
      scene: { rps: 500, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 2, podsPerNode: 4 },
    },
  ],
  devNotes: [
    'Always set CPU/memory `requests` on Deployments: the HPA percentage and the scheduler both depend on them.',
    'Make the API stateless (no in-memory sessions, no local files) so any replica can serve any request.',
    'Handle `SIGTERM` in Express (`server.close()`) and set a `preStop` sleep of a few seconds so scale-down doesn’t drop requests.',
    'Load-test before launch (k6, Azure Load Testing) to find the real bottleneck, often DB connections, not API CPU.',
    'Set `--max-count` on the cluster autoscaler and budget alerts so a bug or attack can’t scale your bill without limit.',
  ],
  interview: [
    {
      q: 'How does the Horizontal Pod Autoscaler work?',
      a: 'The HPA controller polls metrics (CPU/memory from metrics-server, or custom/external metrics) about every 15 s, computes `desired = ceil(current × current/target)`, clamps it to min/max replicas, and updates the Deployment’s replica count. Utilisation is relative to resource requests. Scale-down uses a stabilization window (default 5 minutes) to avoid flapping, tunable via `behavior`.',
    },
    {
      q: 'HPA vs cluster autoscaler: what is the difference?',
      a: 'The HPA changes the number of pods in a workload based on load. The cluster autoscaler changes the number of nodes in a node pool: it adds nodes when pods are Pending because no node has room for their requests, and removes underused nodes whose pods can move. They work together: HPA creates demand, the cluster autoscaler supplies capacity.',
    },
    {
      q: 'When would you use KEDA instead of a plain CPU-based HPA?',
      a: 'When load is driven by events rather than CPU: queue depth in Service Bus or Kafka, a Prometheus query, or a cron schedule. KEDA turns those into external metrics for an HPA and can scale to zero, which CPU-based HPA cannot. A queue worker can sit at low CPU while thousands of messages wait, so queue length is the right signal.',
    },
    {
      q: 'Your API scales to 10 pods but latency still climbs. What do you check?',
      a: 'Look downstream: database CPU, IOPS, locks and connection count (10 pods × pool size may exceed `max_connections`). Check for slow queries and missing indexes, external API limits, and whether pods are CPU-throttled by low limits. Fixes include PgBouncer, read replicas, caching, query tuning or a bigger SKU. Adding API pods can make a DB bottleneck worse.',
    },
  ],
  pitfalls: [
    'No CPU requests set, so the HPA shows `<unknown>` and never scales.',
    'Setting `minReplicas: 1`: a single node drain or crash takes the API offline.',
    'Scaling the API wide without connection pooling, exhausting PostgreSQL connections.',
    'Expecting new nodes instantly; a node takes minutes, so spikes need headroom.',
  ],
};

/* ───────────────────────── Lesson: Security & DevSecOps (topology with zones) ───────────────────────── */
const security: Lesson = {
  id: 'dv-security-devsecops',
  title: 'Security & DevSecOps',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Security is built into every step of TaskBoard’s journey, from the first commit to the running pods, not bolted on at the end.',
  bigIdea: 'DevSecOps is like securing a bank: check people at the door, keep cash in a vault, give each worker only the keys they need, and watch the cameras all day.',
  learn: [
    'What “shift-left” security means',
    'Why secrets never go in git, and how Key Vault + Workload Identity work',
    'Least-privilege RBAC in Kubernetes and Azure',
    'How network policies keep the database private',
    'Image scanning, signed images, Defender and private clusters',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dev', kind: 'laptop', x: 80, y: 80, label: 'Developer', info: 'Writes TaskBoard code. Pre-commit hooks scan for secrets before anything leaves the laptop.' },
      { id: 'git', kind: 'git', x: 220, y: 80, label: 'GitHub', sub: 'taskboard', info: 'Branch protection, required reviews, secret scanning with push protection, Dependabot alerts.' },
      { id: 'ci', kind: 'pipeline', x: 360, y: 80, label: 'CI pipeline', sub: 'scan + sign', info: 'Runs SAST, dependency audit, image scan (Trivy / Defender) and signs the image (Notation / cosign).' },
      { id: 'acr', kind: 'registry', x: 500, y: 80, label: 'ACR', sub: 'taskboardacr', info: 'Stores signed images. Only the CI identity can push; only the AKS kubelet identity can pull.' },
      { id: 'kv', kind: 'vault', x: 660, y: 80, label: 'Key Vault', sub: 'kv-taskboard', info: 'Holds DB_PASSWORD and other secrets. Access by Azure RBAC role “Key Vault Secrets User”.' },
      { id: 'att', kind: 'attacker', x: 80, y: 285, label: 'Attacker', info: 'Scans the Internet for open dashboards, public API servers and leaked keys.' },
      { id: 'ing', kind: 'gateway', x: 230, y: 225, label: 'Ingress', sub: 'TLS :443', info: 'The only public door into the cluster. TLS from cert-manager; can sit behind a WAF.' },
      { id: 'api', kind: 'pod', x: 400, y: 225, label: 'taskboard-api', sub: 'workload identity', info: 'Runs as non-root, read-only filesystem, with its own service account federated to an Azure identity.' },
      { id: 'def', kind: 'monitor', x: 230, y: 345, label: 'Defender', sub: 'for Containers', info: 'Microsoft Defender for Containers: runtime threat detection, vulnerability assessment, posture checks.' },
      { id: 'web', kind: 'pod', x: 400, y: 345, label: 'taskboard-web', sub: 'nginx :80', info: 'The frontend pod. It has no reason to talk to the database, so a network policy blocks it.' },
      { id: 'db', kind: 'db', x: 620, y: 285, label: 'taskboard-pg', sub: 'private access', info: 'Flexible Server with private access in the VNet: no public IP at all.' },
    ],
    links: [
      { from: 'dev', to: 'git', label: 'push' },
      { from: 'git', to: 'ci' },
      { from: 'ci', to: 'acr', label: 'signed' },
      { from: 'acr', to: 'api', label: 'pull', dashed: true },
      { from: 'kv', to: 'api', label: 'secret', dashed: true },
      { from: 'att', to: 'ing' },
      { from: 'ing', to: 'api' },
      { from: 'ing', to: 'web' },
      { from: 'api', to: 'db', label: ':5432' },
      { from: 'web', to: 'db', dashed: true },
      { from: 'def', to: 'api', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Many doors',
      tag: 'problem',
      title: 'TaskBoard has many doors to guard',
      body:
        'Attackers don’t only attack the website. They look for a password left in git, an old library with a known hole, a database open to the Internet, or a pod that can do too much. Every step of TaskBoard’s journey is a door. Each one needs a lock.',
      analogy: 'Imagine a bank. Robbers might try the front door, a back window, a staff key left on a bus, or a worker with too many keys. A good bank guards all of them.',
      deeper:
        'The **attack surface** of a cloud-native app spans the whole supply chain: source code, dependencies, the pipeline and its credentials, the registry, images, the Kubernetes API, workloads, the network and the data store.\n\nFrameworks like **SLSA** (supply-chain levels) and the CIS Kubernetes Benchmark map these risks. The goal is **defense in depth**: several independent layers, so one mistake isn’t a breach.',
      scene: {
        active: ['att'],
        packets: [{ path: ['att', 'ing'], label: 'probe', tone: 'bad' }],
        notes: [{ at: 'att', text: 'Leaked keys? Open DB?\nOld libraries?', tone: 'bad', pos: 'bottom' }],
        zones: [
          { label: 'GitHub', x: 160, y: 28, w: 260, h: 120, tone: 'ctrl' },
          { label: 'Azure services', x: 445, y: 28, w: 290, h: 120, tone: 'req' },
          { label: 'AKS cluster', x: 165, y: 170, w: 305, h: 245 },
          { label: 'VNet · DB subnet', x: 545, y: 225, w: 160, h: 130, tone: 'data' },
        ],
      },
    },
    {
      label: 'Shift left',
      tag: 'concept',
      title: 'Shift left: check early, not at the end',
      body:
        '**Shift left** means doing security checks early, near the start of the journey. On the map, the start is on the left. The pipeline scans TaskBoard’s code and libraries on every pull request. A problem found in minutes is cheap to fix. One found in production is costly and scary.',
      analogy: 'It’s like checking ingredients when they arrive at the kitchen, not after the meal has been served to 500 guests.',
      deeper:
        'Typical checks in `ci.yml`:\n\n- **SAST** (static code analysis): GitHub CodeQL, Semgrep.\n- **Dependency scanning**: `npm audit`, Dependabot, flagging known **CVEs**.\n- **Secret scanning**: GitHub push protection, gitleaks.\n- **IaC scanning**: Checkov/tfsec on Terraform and Helm.\n- **Image scanning** + an **SBOM** (Syft) for every image.\n- **DAST** (dynamic testing like OWASP ZAP) against staging.\n\nFail the build on high/critical findings, with a time-boxed exception process.',
      callout: { kind: 'key', text: 'DevSecOps = security is everyone’s job, built into the pipeline, every day.' },
      scene: {
        active: ['dev', 'git', 'ci'],
        hot: ['dev-git', 'git-ci'],
        packets: [{ path: ['dev', 'git', 'ci'], label: 'PR #42', tone: 'req' }],
        notes: [{ at: 'ci', text: 'SAST · deps · secrets\nIaC · image scan', tone: 'ctrl', pos: 'bottom' }],
        zones: [
          { label: 'GitHub', x: 160, y: 28, w: 260, h: 120, tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'No secrets',
      tag: 'technique',
      title: 'Never put secrets in git',
      body:
        'A **secret** is something like the database password. Never write it in TaskBoard’s code or config files. Git remembers everything forever, even after you delete a line. Many people and tools can read the repo. GitHub’s **push protection** spots passwords and blocks the push. If one ever leaks, change it right away.',
      analogy: 'Writing a password in git is like taping the bank vault code to the front window. Even if you peel it off later, someone may have taken a photo.',
      deeper:
        'Keep `.env` in `.gitignore`; commit only `.env.example` with `DATABASE_URL=postgres://taskboard:****@db:5432/taskboard`.\n\nEnable **secret scanning + push protection** in GitHub; add a `gitleaks` pre-commit hook locally. Pipelines use **OIDC federated credentials** (`azure/login@v2` with `client-id`, `tenant-id`, `subscription-id`), so there is no Azure secret stored at all.\n\nIf a secret leaks: **rotate first**, then scrub history (`git filter-repo`). Deleting the commit alone does not make it safe.',
      callout: { kind: 'warn', text: 'Deleting a leaked password from git is not enough. Change the password.' },
      scene: {
        active: ['git'],
        packets: [{ path: ['dev', 'git'], label: 'DB_PASSWORD=****', tone: 'bad', lost: true }],
        notes: [{ at: 'git', text: 'Push blocked:\nsecret detected', tone: 'bad', pos: 'bottom' }],
        zones: [
          { label: 'GitHub', x: 160, y: 28, w: 260, h: 120, tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'Key Vault',
      tag: 'technique',
      title: 'Secrets live in Key Vault',
      body:
        'So where does the password go? Into **Azure Key Vault** `kv-taskboard`, a locked safe for secrets. The API pod gets its own ID badge, called **Workload Identity**. Azure checks the badge and lets that pod read just the DB password. No password is stored in the pod setup or the pipeline.',
      analogy: 'It’s like a bank vault with a guard. Each worker shows their own badge, and the guard hands over only the one key that worker is allowed.',
      deeper:
        '- AKS with `--enable-oidc-issuer --enable-workload-identity`.\n- A user-assigned managed identity `id-taskboard-api`, granted **Key Vault Secrets User** on `kv-taskboard`.\n- A federated credential trusting `system:serviceaccount:taskboard:taskboard-api`.\n- The ServiceAccount annotated with `azure.workload.identity/client-id`.\n- A `SecretProviderClass` for the **Secrets Store CSI driver** mounts `DB_PASSWORD` as a file (optionally synced to a K8s Secret).\n\nThe pod exchanges its service-account token for an Azure token. No client secrets anywhere.',
      scene: {
        active: ['kv', 'api'],
        hot: ['kv-api'],
        packets: [{ path: ['kv', 'api'], label: 'DB_PASSWORD', tone: 'ok' }],
        notes: [{ at: 'api', text: 'Badge: service account\ntaskboard-api', tone: 'ok', pos: 'bottom' }],
        zones: [
          { label: 'Azure services', x: 445, y: 28, w: 290, h: 120, tone: 'req' },
          { label: 'AKS cluster', x: 165, y: 170, w: 305, h: 245 },
        ],
      },
    },
    {
      label: 'Least privilege',
      tag: 'technique',
      title: 'Give each one only the keys it needs',
      body:
        '**Least privilege** means everyone gets the smallest power that still lets them do their job. **RBAC** (role-based access control) is how you hand out those powers. The CI pipeline may push images but not delete the cluster. The API pod may read one secret. Developers may look at pods but not change production by hand.',
      analogy: 'In a bank, the cleaner has a key to the corridors, the teller to the till, and only two managers to the vault. Nobody carries every key.',
      deeper:
        '**Azure RBAC**: CI identity gets `AcrPush` on the registry; the AKS kubelet identity gets `AcrPull` (`az aks update --attach-acr taskboardacr`); the API identity gets `Key Vault Secrets User` on one vault.\n\n**Kubernetes RBAC**: use Microsoft Entra ID integration with Azure RBAC for Kubernetes; give devs `view` in namespace `taskboard`, Argo CD a scoped Role, and disable local accounts (`--disable-local-accounts`). Pods: `automountServiceAccountToken: false` unless needed, run as non-root, `readOnlyRootFilesystem: true`, drop all capabilities.',
      scene: {
        hide: ['att', 'def'],
        active: ['ci', 'acr', 'api', 'kv'],
        tables: [
          {
            title: 'Who may do what',
            cols: ['Who', 'Allowed'],
            rows: [
              ['CI pipeline', 'AcrPush only'],
              ['AKS nodes', 'AcrPull only'],
              ['api pod', 'read 1 secret'],
              ['Developers', 'view taskboard ns'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Net policy',
      tag: 'technique',
      title: 'Only the API may talk to the database',
      body:
        'Inside the cluster, every pod can talk to every other pod by default. That’s risky. A **network policy** is a rule that says who may talk to whom. TaskBoard’s rule: only `taskboard-api` may reach PostgreSQL on port 5432. The web pod has no reason to, so it’s blocked. The database has no public address at all.',
      analogy: 'It’s like a bank where only tellers can walk into the vault corridor. Visitors in the lobby can’t even open that door.',
      deeper:
        'With Azure CNI powered by Cilium (or Calico), enforce `NetworkPolicy`, on top of a default-deny egress policy for the namespace:\n\n```yaml\nkind: NetworkPolicy\nmetadata: { name: db-egress-api-only, namespace: taskboard }\nspec:\n  podSelector: { matchLabels: { app: taskboard-api } }\n  policyTypes: [Egress]\n  egress:\n  - to: [{ ipBlock: { cidr: 10.20.3.0/24 } }]   # DB subnet\n    ports: [{ port: 5432 }]\n```\n\nNow `taskboard-web` has no path to 5432. On the Azure side, the Flexible Server uses **private access** (VNet integration) and an NSG on its subnet.',
      scene: {
        active: ['api', 'db'],
        hot: ['api-db'],
        packets: [
          { path: ['api', 'db'], label: 'SELECT tasks', tone: 'ok' },
          { path: ['web', 'db'], label: ':5432', tone: 'bad', lost: true, delay: 1.2 },
        ],
        notes: [{ at: 'web', text: 'Denied by\nnetwork policy', tone: 'bad', pos: 'right' }],
        zones: [
          { label: 'AKS cluster', x: 165, y: 170, w: 305, h: 245 },
          { label: 'VNet · DB subnet', x: 545, y: 225, w: 160, h: 130, tone: 'data' },
        ],
      },
    },
    {
      label: 'Images',
      tag: 'technique',
      title: 'Scan and sign every image',
      body:
        'Every TaskBoard image is checked for known security holes in its libraries. Then the pipeline **signs** it, like a wax seal on a letter. AKS checks the seal before running it. If someone sneaks an unsigned or changed image into the registry, the cluster refuses it.',
      analogy: 'It’s like a bank only accepting cash bags with the security company’s unbroken seal. A bag with a broken or missing seal is turned away.',
      deeper:
        'In CI: `trivy image --severity HIGH,CRITICAL --exit-code 1 taskboardacr.azurecr.io/taskboard-api:3f2a1c9`, generate an SBOM, then sign with **Notation** (key in Key Vault) or **cosign**.\n\nIn AKS: **Image Integrity** / Ratify with Azure Policy (or Kyverno/Gatekeeper) rejects unsigned images and images not from `taskboardacr.azurecr.io`. Pin images by tag + digest (`@sha256:…`), use small base images (distroless or `node:22-alpine`), and rebuild regularly to pick up patches.',
      scene: {
        active: ['ci', 'acr', 'api'],
        hot: ['ci-acr', 'acr-api'],
        packets: [
          { path: ['ci', 'acr'], label: 'api:3f2a1c9 ✓ signed', tone: 'ok' },
          { path: ['acr', 'api'], label: 'verify signature', tone: 'ctrl', delay: 1.4 },
        ],
        zones: [
          { label: 'Azure services', x: 445, y: 28, w: 290, h: 120, tone: 'req' },
          { label: 'AKS cluster', x: 165, y: 170, w: 305, h: 245 },
        ],
      },
    },
    {
      label: 'Defender',
      tag: 'example',
      title: 'Cameras that watch all day',
      body:
        'Even with good locks, you watch for trouble. **Microsoft Defender for Containers** keeps an eye on the running cluster. It spots strange behaviour, like someone opening a command shell inside the API pod or a pod talking to a known bad server. It also finds new holes in images that are already running.',
      analogy: 'Locks keep most robbers out. The security cameras catch the one who sneaks in anyway, and the guard gets an alert.',
      deeper:
        '**Defender for Containers** gives: agentless vulnerability assessment of ACR and running images, runtime threat detection via its sensor (e.g. “a shell was spawned in a container”, crypto-mining, suspicious API server calls), Kubernetes posture recommendations through Azure Policy, and alerts into Defender for Cloud / Microsoft Sentinel.\n\nCombine with Azure Policy initiatives (no privileged pods, no `hostPath`, required limits) and AKS **automatic upgrades** for node images and Kubernetes patches.',
      callout: { kind: 'tip', text: 'New security holes are found in old libraries every day. Scanning once at build time isn’t enough.' },
      scene: {
        active: ['def'],
        hot: ['def-api'],
        packets: [{ path: ['def', 'api'], label: 'watch', tone: 'ctrl' }],
        notes: [{ at: 'def', text: 'Alert: shell opened\nin taskboard-api', tone: 'bad', pos: 'right' }],
        zones: [{ label: 'AKS cluster', x: 165, y: 170, w: 305, h: 245 }],
      },
    },
    {
      label: 'Private',
      tag: 'technique',
      title: 'A private cluster: one public door',
      body:
        'The cluster’s control room, the **API server**, is where commands like “deploy” are sent. In a **private cluster** it has no Internet address. Only machines inside TaskBoard’s private network can reach it. The only public door is the ingress on port 443, protected by TLS. The attacker finds nothing else to knock on.',
      analogy: 'The bank has one public front door with guards. The manager’s office isn’t even on the street; you reach it only from inside the building.',
      deeper:
        '`az aks create … --enable-private-cluster` gives the API server a private endpoint in `vnet-taskboard`. CI reaches it via a self-hosted runner in the VNet, `az aks command invoke`, or a GitOps agent (Argo CD runs inside the cluster and pulls, so no inbound access is needed).\n\nAlternatives: **API server VNet integration**, or a public endpoint with `--api-server-authorized-ip-ranges`. Put a **WAF** (Application Gateway for Containers or Front Door) in front of the ingress, and keep node pools without public IPs.',
      scene: {
        active: ['ing'],
        hot: ['att-ing'],
        packets: [{ path: ['att', 'ing'], label: 'HTTPS only', tone: 'req' }],
        notes: [{ at: 'att', text: 'API server: private\nDB: private', tone: 'ok', pos: 'bottom' }],
        zones: [
          { label: 'AKS cluster · private', x: 165, y: 170, w: 305, h: 245 },
          { label: 'VNet · DB subnet', x: 545, y: 225, w: 160, h: 130, tone: 'data' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Shift left**: scan code, libraries and images on every pull request.\n- **No secrets in git**: they live in Key Vault, read via Workload Identity.\n- **Least privilege** with RBAC in Azure and Kubernetes.\n- **Network policies**: only the API may reach PostgreSQL.\n- Signed images, Defender watching, and a private cluster.',
      deeper:
        '- CI: CodeQL/Semgrep, `npm audit`, gitleaks, Checkov, Trivy, SBOM, sign with Notation/cosign.\n- OIDC for pipelines; Workload Identity + Secrets Store CSI for pods.\n- `AcrPush`/`AcrPull`/`Key Vault Secrets User`; Entra ID + K8s RBAC, local accounts disabled.\n- Default-deny `NetworkPolicy`; Flexible Server private access.\n- Image integrity policy, Defender for Containers, private API server, WAF in front.',
      scene: {
        active: ['git', 'ci', 'acr', 'kv', 'api', 'db', 'def'],
        zones: [
          { label: 'GitHub', x: 160, y: 28, w: 260, h: 120, tone: 'ctrl' },
          { label: 'Azure services', x: 445, y: 28, w: 290, h: 120, tone: 'req' },
          { label: 'AKS cluster · private', x: 165, y: 170, w: 305, h: 245 },
          { label: 'VNet · DB subnet', x: 545, y: 225, w: 160, h: 130, tone: 'data' },
        ],
      },
    },
  ],
  devNotes: [
    'Use OIDC federated credentials for GitHub Actions → Azure and Workload Identity for pods; aim for zero long-lived secrets.',
    'Add a default-deny NetworkPolicy per namespace, then allow only the flows you need (ingress → web/api, api → DB, DNS).',
    'Run containers as non-root with `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false` and `capabilities: { drop: [ALL] }`.',
    'Fail CI on HIGH/CRITICAL CVEs that have a fix; track the rest with an expiry date instead of ignoring them forever.',
    'Turn on GitHub branch protection: required reviews, required status checks, signed commits for `main`.',
  ],
  interview: [
    {
      q: 'How do you give a pod in AKS access to Azure Key Vault without storing credentials?',
      a: 'Use Microsoft Entra Workload Identity. Enable the OIDC issuer and workload identity on the cluster, create a user-assigned managed identity with the Key Vault Secrets User role, and add a federated credential that trusts the pod’s Kubernetes service account. The pod exchanges its projected service-account token for an Entra token. Mount secrets with the Secrets Store CSI driver or read them via the SDK.',
    },
    {
      q: 'What does “shift left” mean in DevSecOps, and what would you put in a pipeline?',
      a: 'Shift left means moving security checks earlier in the delivery lifecycle where fixes are cheapest. In the pipeline: SAST (CodeQL), dependency/CVE scanning, secret scanning, IaC scanning (Checkov), container image scanning (Trivy), SBOM generation and image signing, plus DAST against staging. Gate merges on high-severity findings and keep feedback fast so developers don’t bypass it.',
    },
    {
      q: 'A developer committed the database password to GitHub. What do you do?',
      a: 'Treat it as compromised: rotate the password immediately in PostgreSQL and Key Vault, and restart pods so they pick up the new value. Check database and audit logs for misuse. Then remove it from history with `git filter-repo`, force-push and ask forks/clones to re-sync. Finally enable push protection and pre-commit scanning so it can’t happen again.',
    },
    {
      q: 'How do you restrict which pods can reach the database in AKS?',
      a: 'Enable a network policy engine (Azure CNI powered by Cilium, or Calico), add a default-deny policy in the namespace and an egress rule allowing only pods labelled `app: taskboard-api` to reach the DB subnet on 5432. On the Azure side, use Flexible Server private access with no public endpoint and an NSG on the delegated subnet. Defense in depth: both layers must allow the flow.',
    },
  ],
  pitfalls: [
    'Thinking a Kubernetes Secret is encrypted: by default it is only base64-encoded; use Key Vault and RBAC.',
    'Giving the pipeline Owner or Contributor on the subscription “to make it work”.',
    'Scanning images only at build time and never re-scanning what is already running.',
    'Creating NetworkPolicies on a cluster with no policy engine, so they silently do nothing.',
  ],
};

const chapter: Chapter = {
  id: 'dv-prod',
  num: 9,
  title: 'Running in Production',
  blurb: 'Keep TaskBoard healthy once it’s live: watch it with logs, metrics and traces, scale it with traffic, and lock it down end to end.',
  lessons: [observability, scaling, security],
  quiz: [
    {
      q: 'You want to know exactly where the 2 seconds of one slow `POST /api/tasks` request were spent. Which signal fits best?',
      options: ['Metrics', 'A distributed trace', 'Container logs', 'An uptime check'],
      answer: 1,
      explain: 'A trace breaks one request into timed spans (ingress, API, database query), so you can see which part was slow. Metrics show aggregates, not one request.',
    },
    {
      q: 'Where do `taskboard-api` logs written to stdout end up when Container Insights is enabled?',
      options: [
        'In a file inside the container image',
        'In the ACR registry',
        'In a Log Analytics workspace, searchable with KQL',
        'Only in the developer’s terminal',
      ],
      answer: 2,
      explain: 'The monitoring agent collects container stdout/stderr and sends it to Log Analytics (table `ContainerLogV2`), where you query it with KQL.',
    },
    {
      q: 'TaskBoard’s SLO is 99.9% successful requests over 30 days. Roughly how much full downtime does the error budget allow?',
      options: ['About 43 minutes', 'About 7 hours', 'About 4 seconds', 'Zero; any failure breaks the SLO'],
      answer: 0,
      explain: '0.1% of 30 days (43,200 minutes) is about 43 minutes. That is the error budget the team can “spend”.',
    },
    {
      q: '`kubectl get hpa -n taskboard` shows TARGETS `<unknown>/70%` and the API never scales. What is the most likely cause?',
      options: [
        'The cluster autoscaler is disabled',
        'The Deployment has no CPU requests set (or metrics-server is missing)',
        'The image tag is wrong',
        'The Ingress has no TLS certificate',
      ],
      answer: 1,
      explain: 'CPU utilisation is calculated relative to each pod’s CPU request. Without requests (or without metrics), the HPA can’t compute a percentage.',
    },
    {
      q: 'The HPA wants 9 API pods but only 8 fit on the 2 nodes. The 9th pod is Pending. What adds capacity?',
      options: ['KEDA', 'A read replica', 'Argo CD', 'The cluster autoscaler adding a node to the pool'],
      answer: 3,
      explain: 'The cluster autoscaler watches for unschedulable (Pending) pods and grows the node pool’s VM Scale Set, up to its max count.',
    },
    {
      q: '`notify-service` reads email jobs from the Service Bus queue `task-events`. Its CPU is low but 5,000 messages are waiting. What should scale it?',
      options: [
        'A CPU-based HPA at 70%',
        'A bigger PostgreSQL SKU',
        'KEDA with an Azure Service Bus trigger on queue length',
        'Vertical scaling of the ingress controller',
      ],
      answer: 2,
      explain: 'KEDA scales on event sources like queue length, which reflects the real backlog, and can even scale to zero when the queue is empty.',
    },
    {
      q: 'How should `taskboard-api` get `DB_PASSWORD` in AKS?',
      options: [
        'Hard-coded in `values.yaml` in the git repo',
        'As a GitHub Actions secret baked into the image',
        'From Key Vault, mounted via the Secrets Store CSI driver using Workload Identity',
        'Typed into the pod with `kubectl exec` after each deploy',
      ],
      answer: 2,
      explain: 'Key Vault holds the secret, and Workload Identity lets the pod’s service account fetch it without any stored credentials. Nothing secret lives in git or the image.',
    },
  ],
  terms: {
    SLO: { full: 'Service Level Objective', desc: 'An internal reliability goal, e.g. 99.9% of requests succeed over 30 days.' },
    SLI: { full: 'Service Level Indicator', desc: 'The measured number behind an SLO, such as the share of successful, fast requests.' },
    SLA: { full: 'Service Level Agreement', desc: 'A contract with customers about reliability, usually with penalties if it is missed.' },
    SRE: { full: 'Site Reliability Engineering', desc: 'A practice (and role) that applies software engineering to running reliable production systems.' },
    KQL: { full: 'Kusto Query Language', desc: 'The query language for Azure Monitor Log Analytics and Application Insights.' },
    PromQL: { full: 'Prometheus Query Language', desc: 'The language for querying Prometheus metrics, e.g. rates and percentiles.' },
    SDK: { full: 'Software Development Kit', desc: 'A library and tools for using a platform or service from your code.' },
    OTLP: { full: 'OpenTelemetry Protocol', desc: 'The standard wire format for sending logs, metrics and traces to a backend.' },
    RED: { full: 'Rate, Errors, Duration', desc: 'A dashboard method for request-driven services.' },
    USE: { full: 'Utilisation, Saturation, Errors', desc: 'A dashboard method for resources such as CPU, memory and disks.' },
    MTTR: { full: 'Mean Time To Recovery', desc: 'The average time it takes to restore service after an incident.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Kubernetes controller that changes the number of pods based on CPU, memory or custom metrics.' },
    VPA: { full: 'Vertical Pod Autoscaler', desc: 'Kubernetes add-on that recommends or sets CPU/memory requests for pods.' },
    KEDA: { full: 'Kubernetes Event-Driven Autoscaling', desc: 'Scales workloads on event sources such as queue length, including down to zero.' },
    VMSS: { full: 'Virtual Machine Scale Set', desc: 'An Azure group of identical VMs that can grow or shrink; AKS node pools use one.' },
    SKU: { full: 'Stock Keeping Unit', desc: 'In Azure, the size or tier of a resource, e.g. a database compute size.' },
    IOPS: { full: 'Input/Output Operations Per Second', desc: 'How many disk reads/writes storage can do each second.' },
    PDB: { full: 'PodDisruptionBudget', desc: 'A Kubernetes rule that limits how many pods of an app can be taken down at once during maintenance.' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes service.' },
    ACR: { full: 'Azure Container Registry', desc: 'Azure’s private registry for container images.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change as it is pushed.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing tested changes to environments.' },
    RBAC: { full: 'Role-Based Access Control', desc: 'Granting permissions through roles assigned to users, groups or identities.' },
    CSI: { full: 'Container Storage Interface', desc: 'A standard plugin interface for storage in Kubernetes; the Secrets Store CSI driver mounts vault secrets as files.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity layer on OAuth 2.0; lets pipelines and pods swap short-lived tokens instead of storing secrets.' },
    SAST: { full: 'Static Application Security Testing', desc: 'Scanning source code for security bugs without running it.' },
    DAST: { full: 'Dynamic Application Security Testing', desc: 'Testing a running app from the outside for security holes.' },
    SBOM: { full: 'Software Bill of Materials', desc: 'A list of every component and library inside an image or app.' },
    CVE: { full: 'Common Vulnerabilities and Exposures', desc: 'The public ID system for known security holes, e.g. CVE-2024-1234.' },
    IaC: { full: 'Infrastructure as Code', desc: 'Describing servers, networks and services in files (Terraform, Bicep) instead of clicking.' },
    SLSA: { full: 'Supply-chain Levels for Software Artifacts', desc: 'A framework of levels for securing how software is built and delivered.' },
    CIS: { full: 'Center for Internet Security', desc: 'Publishes security benchmarks, e.g. for Kubernetes.' },
    NSG: { full: 'Network Security Group', desc: 'Azure firewall rules attached to a subnet or network card.' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where code is reviewed and checks run.' },
    DB: { full: 'Database', desc: 'Where an app stores its data; TaskBoard uses PostgreSQL.' },
  },
};

export default chapter;
