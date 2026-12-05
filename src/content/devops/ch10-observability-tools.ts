import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: Metrics collection (topology) ───────────────────────── */
const metricsCollection: Lesson = {
  id: 'dv-metrics-collection',
  title: 'Collecting Metrics in AKS',
  minutes: 11,
  level: 'Beginner',
  summary: 'Before you can draw a graph of TaskBoard, something has to gather the numbers: from the app, the nodes and Kubernetes itself.',
  bigIdea: 'Collecting metrics is like a car’s dashboard: little sensors all over the car measure speed, fuel and heat, and wires carry the readings to one screen.',
  learn: [
    'How `taskboard-api` shows its own numbers at `/metrics`',
    'What exporters, node-exporter and kube-state-metrics measure',
    'Where container CPU and memory numbers come from (kubelet, cAdvisor, metrics-server)',
    'The difference between pulling (scraping) and pushing metrics',
    'How the Azure Monitor agent collects the same numbers for you',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'api', kind: 'pod', x: 120, y: 100, label: 'taskboard-api', sub: '/metrics :3000', info: 'The Node.js API. The prom-client library serves http_requests_total, http_request_duration_seconds and default Node.js metrics at GET /metrics.' },
      { id: 'job', kind: 'pod', x: 260, y: 100, label: 'db-migrate', sub: 'Job', info: 'The migration Job runs for a few seconds before each rollout. It is gone before a scraper could visit it.' },
      { id: 'pushgw', kind: 'server', x: 400, y: 100, label: 'Pushgateway', sub: ':9091', info: 'A small Prometheus component that holds metrics pushed by short-lived jobs, so Prometheus can scrape them later.' },
      { id: 'nodeexp', kind: 'vm', x: 120, y: 230, label: 'node-exporter', sub: ':9100 per node', info: 'A DaemonSet pod on every node. Reports the machine’s CPU, memory, disk and network.' },
      { id: 'kubelet', kind: 'k8s', x: 260, y: 230, label: 'kubelet', sub: 'cAdvisor :10250', info: 'The node agent. Its built-in cAdvisor measures CPU and memory used by every container on the node.' },
      { id: 'ksm', kind: 'k8s', x: 400, y: 230, label: 'kube-state-metrics', sub: 'object state', info: 'Reads the Kubernetes API and turns object state into metrics: desired vs ready replicas, pod restarts, HPA status.' },
      { id: 'ms', kind: 'server', x: 120, y: 360, label: 'metrics-server', sub: 'live CPU/memory', info: 'Collects current CPU and memory from each kubelet for kubectl top and the HPA. Keeps no history.' },
      { id: 'hpa', kind: 'k8s', x: 260, y: 360, label: 'HPA', sub: 'taskboard-api', info: 'The Horizontal Pod Autoscaler on taskboard-api (2–10 pods at 70% CPU) reads metrics-server.' },
      { id: 'prom', kind: 'monitor', x: 560, y: 160, label: 'Prometheus', sub: 'ns monitoring', info: 'From kube-prometheus-stack. Scrapes every target on a timer and stores the samples as time series.' },
      { id: 'graf', kind: 'monitor', x: 710, y: 160, label: 'Grafana', sub: 'dashboards', info: 'Draws the stored numbers as charts.' },
      { id: 'ama', kind: 'app', x: 560, y: 330, label: 'Azure Monitor agent', sub: 'ama-metrics', info: 'The managed collector AKS installs when you enable Managed Prometheus. It scrapes the same targets as an in-cluster Prometheus.' },
      { id: 'amw', kind: 'cloud', x: 710, y: 330, label: 'Monitor workspace', sub: 'Azure-managed', info: 'The Azure Monitor workspace stores the Prometheus samples for you, with no disks to manage.' },
    ],
    links: [
      { from: 'api', to: 'prom', label: 'scrape 30s', dashed: true },
      { from: 'job', to: 'pushgw', label: 'push' },
      { from: 'pushgw', to: 'prom', dashed: true },
      { from: 'nodeexp', to: 'prom', dashed: true },
      { from: 'kubelet', to: 'prom', dashed: true },
      { from: 'ksm', to: 'prom', dashed: true },
      { from: 'kubelet', to: 'ms' },
      { from: 'ms', to: 'hpa' },
      { from: 'prom', to: 'graf' },
      { from: 'ksm', to: 'ama', dashed: true },
      { from: 'kubelet', to: 'ama', dashed: true },
      { from: 'ama', to: 'amw', label: 'remote write' },
    ],
  },
  steps: [
    {
      label: 'No numbers',
      tag: 'problem',
      title: 'A graph needs numbers first',
      body:
        'You want a graph that shows how busy TaskBoard is. But a graph is only a picture of **numbers**. Where do those numbers come from? Nobody types them in. Something must measure the app, the machines and Kubernetes, again and again, and bring the readings to one place.',
      analogy: 'Imagine a car with a lovely dashboard screen but no sensors. The speedometer would show nothing. Sensors and wires come first, then the screen.',
      deeper:
        'A **metric** is a number sampled over time: a counter (only goes up, like total requests), a gauge (goes up and down, like memory in use) or a histogram (counts values in buckets, like request durations).\n\nIn AKS the numbers come from three places: the **app itself**, the **nodes** (machines) and the **Kubernetes control plane / objects**. This lesson covers who measures each, and how the readings travel to a store such as Prometheus.',
      scene: {
        hide: ['job', 'pushgw', 'nodeexp', 'kubelet', 'ksm', 'ms', 'hpa', 'ama', 'amw'],
        active: ['graf'],
        dim: ['prom'],
        notes: [{ at: 'graf', text: 'Empty charts.\nNo data yet!', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: '/metrics',
      tag: 'concept',
      title: 'TaskBoard reports its own numbers',
      body:
        'The best sensor is inside the app. `taskboard-api` uses a small library called **prom-client**. It counts every request and times how long each one takes. It shows these numbers as plain text on a web page: `/metrics`. Anyone allowed can read the page and see the latest totals.',
      analogy: 'It’s like the car’s own speed sensor in the wheel. The engine knows best how fast it is going, so it reports that itself.',
      deeper:
        'In `api/src/metrics.js`:\n\n```js\nconst client = require(\'prom-client\');\nclient.collectDefaultMetrics();\nconst reqs = new client.Counter({\n  name: \'http_requests_total\', labelNames: [\'route\',\'method\',\'status\'] });\nconst dur = new client.Histogram({\n  name: \'http_request_duration_seconds\', labelNames: [\'route\'] });\napp.get(\'/metrics\', async (_req, res) => res.type(\'text/plain\').send(await client.register.metrics()));\n```\n\nThe output looks like `http_requests_total{route="/api/tasks",method="GET",status="200"} 18342`. Record the duration in middleware with `dur.startTimer()` and use the Express route template (`req.route.path`), not the raw URL, as the label. Check it locally with `curl localhost:3000/metrics`.',
      callout: { kind: 'key', text: 'This is called instrumenting the app: adding code that measures what the app does.' },
      scene: {
        hide: ['job', 'pushgw', 'nodeexp', 'kubelet', 'ksm', 'ms', 'hpa', 'ama', 'amw'],
        active: ['api'],
        dim: ['prom', 'graf'],
        notes: [{ at: 'api', text: 'http_requests_total 18342\nduration buckets…', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Scrape',
      tag: 'technique',
      title: 'Prometheus comes and reads the page',
      body:
        '**Prometheus** is a tool that collects and stores numbers. Every 30 seconds it visits `taskboard-api` and reads `/metrics`. This visit is called a **scrape**. Prometheus writes down each number with the time it saw it. After a while it has a long timeline for every number.',
      analogy: 'Think of a meter reader who walks past each house every half hour and writes down the electricity meter. The houses don’t send anything; the reader comes to them.',
      deeper:
        'Prometheus uses a **pull** model: it sends `GET http://<pod-ip>:3000/metrics` to each target on an interval (30s for TaskBoard, via the `ServiceMonitor` covered next lesson). It finds targets through Kubernetes **service discovery**, so new pods are picked up automatically.\n\nEvery scrape also records `up{job="taskboard-api"}`: 1 if the scrape worked, 0 if not. That makes “is the target even alive?” a free alert. Check targets in the Prometheus UI: `kubectl port-forward -n monitoring svc/prometheus-operated 9090`, then open Status → Targets.',
      scene: {
        hide: ['job', 'pushgw', 'nodeexp', 'kubelet', 'ksm', 'ms', 'hpa', 'ama', 'amw'],
        active: ['api', 'prom'],
        hot: ['api-prom'],
        packets: [
          { path: ['prom', 'api'], label: 'GET /metrics', tone: 'req' },
          { path: ['api', 'prom'], label: '120 samples', tone: 'data', delay: 1.3 },
          { path: ['prom', 'graf'], label: 'time series', tone: 'data', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Exporters',
      tag: 'concept',
      title: 'Exporters: translators for things that can’t speak',
      body:
        'Some things can’t serve a `/metrics` page themselves, like a Linux machine or a database. An **exporter** is a small helper program that reads their numbers and shows them in Prometheus style. **node-exporter** runs on every AKS node. It reports the machine’s CPU, memory, disk and network.',
      analogy: 'It’s like adding an aftermarket fuel sensor to an old car. The car can’t report fuel itself, so the add-on reads the tank and sends the number to the dashboard.',
      deeper:
        '**node-exporter** runs as a DaemonSet (one pod per node) on port 9100 and exposes `node_cpu_seconds_total`, `node_memory_MemAvailable_bytes`, `node_filesystem_avail_bytes` and more.\n\nThere are exporters for almost everything: `postgres_exporter` (connections, locks, replication lag), `blackbox_exporter` (probes `https://taskboard.example.com` from outside, like a robot user), Redis, NGINX and so on. For Azure PaaS like `taskboard-pg`, Azure already collects platform metrics in Azure Monitor, so an exporter is optional.',
      scene: {
        hide: ['job', 'pushgw', 'ms', 'hpa', 'ama', 'amw', 'kubelet', 'ksm'],
        active: ['nodeexp'],
        hot: ['nodeexp-prom'],
        packets: [{ path: ['nodeexp', 'prom'], label: 'node CPU 41%', tone: 'data' }],
      },
    },
    {
      label: 'Kubernetes',
      tag: 'technique',
      title: 'Numbers about containers and objects',
      body:
        'Two more sensors watch Kubernetes. The **kubelet** (the agent on each node) has a built-in part called **cAdvisor**. It measures how much CPU and memory each container uses. **kube-state-metrics** reads Kubernetes itself. It answers questions like “how many TaskBoard pods should run, and how many are ready?”',
      analogy: 'cAdvisor is like the sensor on each seat that knows who is sitting there. kube-state-metrics is the trip plan: it knows how many passengers were booked, so you can spot who is missing.',
      deeper:
        '- **cAdvisor** (inside the kubelet, `/metrics/cadvisor`): `container_cpu_usage_seconds_total`, `container_memory_working_set_bytes`, labelled by namespace, pod and container.\n- **kube-state-metrics**: `kube_deployment_spec_replicas` vs `kube_deployment_status_replicas_available`, `kube_pod_container_status_restarts_total`, `kube_horizontalpodautoscaler_status_current_replicas`.\n\nA classic alert: `kube_deployment_status_replicas_available{deployment="taskboard-api"} < 2`. kube-state-metrics reports *state*, not usage, so it pairs with cAdvisor numbers.',
      scene: {
        hide: ['job', 'pushgw', 'ms', 'hpa', 'ama', 'amw'],
        active: ['kubelet', 'ksm'],
        hot: ['kubelet-prom', 'ksm-prom'],
        packets: [
          { path: ['kubelet', 'prom'], label: 'container CPU', tone: 'data' },
          { path: ['ksm', 'prom'], label: '3 desired, 3 ready', tone: 'ok', delay: 1 },
        ],
      },
    },
    {
      label: 'metrics-server',
      tag: 'technique',
      title: 'metrics-server: right now, for the autoscaler',
      body:
        '**metrics-server** is a small helper that asks every kubelet: “how much CPU and memory is each pod using right now?” It keeps only the latest answer, no history. The **HPA** (the robot that adds TaskBoard pods when busy) reads it. So does the command `kubectl top`.',
      analogy: 'It’s like the live fuel needle. It tells you how much fuel you have this second, but it doesn’t keep a log of your whole trip.',
      deeper:
        'metrics-server serves the `metrics.k8s.io` API. AKS installs it for you.\n\n```bash\nkubectl top pods -n taskboard\nkubectl get hpa taskboard-api -n taskboard\n```\n\nIt is **not** a monitoring system: no storage, no queries, no dashboards. For HPA scaling on custom numbers (like requests per second per pod) you need Prometheus plus **Prometheus Adapter** or **KEDA**, which serve `custom.metrics.k8s.io` / `external.metrics.k8s.io`. That’s covered in the scaling tools chapter.',
      callout: { kind: 'warn', text: 'metrics-server is not Prometheus. It forgets everything except the latest reading.' },
      scene: {
        hide: ['job', 'pushgw', 'ama', 'amw'],
        active: ['ms', 'hpa'],
        dim: ['prom', 'graf', 'nodeexp', 'ksm', 'api'],
        hot: ['kubelet-ms', 'ms-hpa'],
        packets: [
          { path: ['kubelet', 'ms'], label: 'pod CPU 72%', tone: 'data' },
          { path: ['ms', 'hpa'], label: 'avg 72% > 70%', tone: 'req', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Pull vs push',
      tag: 'tradeoff',
      title: 'Pull or push?',
      body:
        'Prometheus usually **pulls**: it goes to each app. But the `db-migrate` Job lives for only a few seconds. It finishes before Prometheus visits. So it **pushes** its numbers to a **Pushgateway**, a mailbox that keeps them. Prometheus then scrapes the mailbox. Other tools, like OpenTelemetry, push by default.',
      analogy: 'The meter reader can’t read a house that’s only there for five minutes. So that visitor leaves a note in the mailbox, and the reader picks it up on the next round.',
      deeper:
        '**Pull** pros: Prometheus controls the rate, knows when a target is down (`up == 0`), and apps need no address for the collector. Cons: the collector must reach every target over the network.\n\n**Push** pros: works for short-lived jobs, through firewalls, and from serverless. Cons: a dead sender just goes quiet.\n\nUse the Pushgateway only for batch jobs, not long-running services. OpenTelemetry SDKs push metrics over **OTLP** to a Collector, and Prometheus itself can accept pushes via `remote_write` or the OTLP receiver.',
      scene: {
        hide: ['ms', 'hpa', 'ama', 'amw'],
        active: ['job', 'pushgw'],
        dim: ['nodeexp', 'kubelet', 'ksm'],
        hot: ['job-pushgw', 'pushgw-prom'],
        packets: [
          { path: ['job', 'pushgw'], label: 'migrate: 3.2 s, ok', tone: 'data' },
          { path: ['pushgw', 'prom'], label: 'scraped later', tone: 'data', delay: 1.6 },
        ],
        notes: [{ at: 'job', text: 'Lives 5 seconds,\nthen it’s gone', pos: 'top' }],
      },
    },
    {
      label: 'Azure agent',
      tag: 'example',
      title: 'Let Azure run the collector',
      body:
        'On AKS you can skip running Prometheus yourself. Turn on **Managed Prometheus** and AKS adds the **Azure Monitor agent**. It scrapes the same sensors: kubelet, kube-state-metrics and your app. Then it sends the numbers to an **Azure Monitor workspace**. Azure stores them, so you don’t look after disks.',
      analogy: 'It’s like a car that sends its dashboard readings to the garage over the phone network. The garage keeps your car’s history; you don’t keep a notebook in the glovebox.',
      deeper:
        '```bash\naz aks update -g rg-taskboard-prod -n aks-taskboard \\\n  --enable-azure-monitor-metrics \\\n  --azure-monitor-workspace-resource-id <amw-id> \\\n  --grafana-resource-id <grafana-id>\n```\n\nThis deploys `ama-metrics` pods in `kube-system` (plus node-exporter and kube-state-metrics), which scrape and **remote-write** to the workspace. Custom targets like `taskboard-api` are added with a `ServiceMonitor`/`PodMonitor` using the `azmonitoring.coreos.com` API group, or the `ama-metrics-prometheus-config` ConfigMap. **Container Insights** (the `ama-logs` agent) adds logs and node/pod inventory into Log Analytics.',
      callout: { kind: 'tip', text: 'Same sensors, different collector. The numbers look identical; only who runs the store changes.' },
      scene: {
        hide: ['job', 'pushgw', 'ms', 'hpa', 'nodeexp'],
        active: ['ama', 'amw'],
        dim: ['prom', 'graf'],
        hot: ['kubelet-ama', 'ksm-ama', 'ama-amw'],
        zones: [
          { label: 'AKS cluster · aks-taskboard', x: 70, y: 50, w: 560, h: 340, tone: 'ctrl' },
          { label: 'Azure Monitor', x: 650, y: 270, w: 130, h: 130, tone: 'ok' },
        ],
        packets: [
          { path: ['kubelet', 'ama'], label: 'scrape', tone: 'req' },
          { path: ['ama', 'amw'], label: 'remote write', tone: 'data', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- `taskboard-api` shows its own numbers at `/metrics`.\n- Exporters translate for machines and databases.\n- kubelet/cAdvisor measures containers; kube-state-metrics knows what should be running.\n- metrics-server is a live reading for the HPA, with no history.\n- Prometheus pulls; short jobs push. Azure’s agent can do the collecting for you.',
      deeper:
        'Sources: app instrumentation (`prom-client`), node-exporter (`:9100`), kubelet/cAdvisor (`:10250`), kube-state-metrics, optional exporters. Collectors: in-cluster Prometheus (kube-prometheus-stack in `monitoring`) or `ama-metrics` → Azure Monitor workspace. metrics-server feeds only the resource-metrics API (`kubectl top`, HPA). Pull by default; Pushgateway or OTLP push for short-lived work.',
      scene: {
        zones: [
          { label: 'AKS cluster · aks-taskboard', x: 70, y: 50, w: 560, h: 340, tone: 'ctrl' },
          { label: 'Azure Monitor', x: 650, y: 270, w: 130, h: 130, tone: 'ok' },
        ],
        active: ['api', 'prom', 'ama'],
      },
    },
  ],
  devNotes: [
    'Instrument with a standard library (`prom-client`, or the OpenTelemetry metrics SDK) and expose histograms, not pre-computed averages, so percentiles can be calculated later.',
    'Keep labels low-cardinality: `route="/api/tasks/:id"`, never the real task id or user id. Every unique label combination is a new time series.',
    'Don’t expose `/metrics` through the public ingress. Serve it on the pod port only, or a separate port, and let the scraper reach it in-cluster.',
    'Alert on `up == 0` and on `absent()` of key series. A target that silently stops reporting looks exactly like “everything is quiet”.',
  ],
  interview: [
    {
      q: 'What is the difference between metrics-server and Prometheus in Kubernetes?',
      a: 'metrics-server collects current CPU and memory from each kubelet and serves the `metrics.k8s.io` API for `kubectl top` and the HPA. It keeps no history and has no query language. Prometheus scrapes many targets (apps, exporters, kubelet, kube-state-metrics), stores time series, supports PromQL, recording rules and alerting. You usually run both: metrics-server for basic autoscaling, Prometheus (or Azure Managed Prometheus) for monitoring.',
    },
    {
      q: 'What does kube-state-metrics give you that cAdvisor does not?',
      a: 'cAdvisor (inside the kubelet) reports resource usage per container: CPU seconds, memory working set, network. kube-state-metrics reads the Kubernetes API and exposes object state: desired vs available replicas, pod phase, restart counts, HPA current and desired replicas, job success. You need state metrics to alert on “Deployment has fewer ready replicas than desired” or “pod is crash-looping”, which usage numbers alone can’t tell you.',
    },
    {
      q: 'When would you use the Pushgateway, and why not for everything?',
      a: 'Use it for short-lived batch jobs, like a DB migration or a nightly cleanup, that finish before a scrape. The job pushes its final metrics and Prometheus scrapes the gateway. It isn’t for services because the gateway never forgets: if a pusher dies, its last values stay forever, you lose the automatic `up` health signal, and the gateway becomes a single bottleneck. Long-running services should be scraped directly.',
    },
  ],
  pitfalls: [
    'Putting ids, emails or full URLs in metric labels. Cardinality explodes, memory use soars and queries crawl.',
    'Assuming `kubectl top` history exists. metrics-server only knows the last reading.',
    'Running both the in-cluster kube-prometheus-stack and Azure Managed Prometheus scraping the same targets without meaning to, paying twice for the same data.',
  ],
};

/* ───────────────────────── Lesson 2: Prometheus (MetricsDashboard) ───────────────────────── */
const prometheus: Lesson = {
  id: 'dv-prometheus',
  title: 'Prometheus and PromQL',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Prometheus stores TaskBoard’s numbers as labelled timelines, and PromQL lets you ask questions like “how many errors per second?” and “how slow is the slowest 5%?”.',
  bigIdea: 'Prometheus is like a car’s trip computer: it records every sensor reading with a timestamp, so you can ask “what was my average speed on the motorway?”',
  learn: [
    'What a time series and its labels are',
    'How a `ServiceMonitor` tells Prometheus to scrape TaskBoard',
    'PromQL basics: `rate`, `sum by` and `histogram_quantile` for p95',
    'Why recording rules and retention limits matter',
    'What Azure Managed Prometheus changes, and what stays the same',
  ],
  visual: { type: 'custom', widget: 'MetricsDashboard' },
  steps: [
    {
      label: 'Too many numbers',
      tag: 'problem',
      title: 'Thousands of numbers, every 30 seconds',
      body:
        'Every 30 seconds, TaskBoard and the cluster report thousands of numbers. Storing them is the easy part. The hard part is asking good questions: “Are we getting more errors than yesterday?” You need a store that is built for numbers over time, and a language to ask it things. That is **Prometheus**.',
      analogy: 'Imagine a car that logs its speed every second for a year. Without a trip computer to add it up, you’d have millions of numbers and no answers.',
      deeper:
        'Prometheus is a CNCF graduated project: a pull-based scraper, a local **TSDB** (time-series database), a query engine (**PromQL**) and a rule evaluator for recording and alerting rules. Alerts are sent to **Alertmanager**, which handles routing.\n\nTaskBoard installs it with **kube-prometheus-stack** in namespace `monitoring`:\n\n```bash\nhelm upgrade --install kps prometheus-community/kube-prometheus-stack -n monitoring --create-namespace\n```\n\nThe dashboard here shows live TaskBoard numbers. Drag the traffic slider to see the panels respond.',
      scene: { rps: 300, view: 'red', alert: 'errors' },
    },
    {
      label: 'Time series',
      tag: 'concept',
      title: 'A name, some labels, and a timeline',
      body:
        'Prometheus stores each number as a **time series**: a name, some **labels**, and a list of (time, value) points. A label is a sticky note like `status="500"` or `route="/api/tasks"`. Each different set of sticky notes is its own timeline. Labels let you slice the numbers any way you like.',
      analogy: 'Think of a trip log with columns: which road, which driver, which day. The same speed reading can be grouped by road or by driver because each row has those labels.',
      deeper:
        'One series is identified by its metric name plus label set:\n\n`http_requests_total{namespace="taskboard", pod="taskboard-api-7d9f-x2k", route="/api/tasks", method="POST", status="201"}`\n\nPrometheus adds `job`, `instance`, `namespace` and `pod` from service discovery. **Cardinality** is the number of unique series. Routes × methods × statuses × pods is fine (hundreds). Adding `user_id` would make millions. The counter only ever goes up (it resets to 0 when a pod restarts), which is why you almost never graph it raw.',
      callout: { kind: 'warn', text: 'Every new label value makes a new timeline. Never use ids or emails as labels.' },
      scene: { rps: 450, view: 'red', alert: 'errors' },
    },
    {
      label: 'ServiceMonitor',
      tag: 'technique',
      title: 'Telling Prometheus what to scrape',
      body:
        'How does Prometheus know TaskBoard exists? With the **Prometheus Operator**, you add a small file called a **ServiceMonitor**. It says: “Find the Service labelled `app: taskboard-api`, and read `/metrics` every 30 seconds.” New pods are found automatically. You don’t edit Prometheus’s settings by hand.',
      analogy: 'It’s like adding a new sensor to the car’s wiring plan. Once it’s on the plan, the trip computer starts reading it on every loop.',
      deeper:
        'The Operator turns `ServiceMonitor` CRDs into Prometheus `scrape_configs`. It lives in the `taskboard` Helm chart:\n\n```yaml\napiVersion: monitoring.coreos.com/v1\nkind: ServiceMonitor\nmetadata: { name: taskboard-api, namespace: taskboard,\n  labels: { release: kps } }\nspec:\n  selector: { matchLabels: { app: taskboard-api } }\n  namespaceSelector: { matchNames: [taskboard] }\n  endpoints:\n    - port: http\n      path: /metrics\n      interval: 30s\n```\n\nThe `release: kps` label matters: Prometheus only picks up ServiceMonitors matching its selector. `PodMonitor` does the same for pods without a Service.',
      scene: { rps: 600, view: 'red', alert: 'errors' },
    },
    {
      label: 'rate()',
      tag: 'technique',
      title: 'rate(): turning totals into speed',
      body:
        'A counter only grows: 18,000 requests, 18,300, 18,600… That is not very useful. **PromQL** (Prometheus’s question language) has `rate()`. It works out how fast the counter grows each second. So “18,300 total” becomes “10 requests per second”. Most TaskBoard graphs start with `rate()`.',
      analogy: 'The odometer says 52,340 km. That doesn’t tell you how fast you’re driving. Speed is how fast the odometer number is climbing, and that’s what `rate()` gives you.',
      deeper:
        '```promql\nrate(http_requests_total{namespace="taskboard"}[5m])\n```\n\n`[5m]` is a **range vector**: the last 5 minutes of samples. `rate()` gives the per-second average increase over that window and handles counter resets after pod restarts. Use a window at least 4× the scrape interval (30s → `[2m]` minimum).\n\n`irate()` uses only the last two samples: spiky, good for zoomed-in debugging. `increase(x[1h])` gives “how many in the last hour”. Never `rate()` a gauge like memory.',
      scene: { rps: 900, view: 'red', alert: 'errors' },
    },
    {
      label: 'sum by',
      tag: 'technique',
      title: 'sum by: add up the pods, keep what matters',
      body:
        'TaskBoard has 3 API pods, so each number comes in 3 pieces. `sum` adds them into one. `sum by (status)` adds them up but keeps the status apart. Now try turning on **errors**. The 5xx line jumps. Dividing errors by all requests gives the **error rate**, the share of requests that failed.',
      analogy: 'It’s like adding up fuel used by all the cars in a delivery fleet, then splitting the total by route to see which route burns the most.',
      deeper:
        '```promql\n# requests per second by status\nsum by (status) (rate(http_requests_total{namespace="taskboard"}[5m]))\n\n# error ratio (the TaskBoardHighErrorRate expression)\nsum(rate(http_requests_total{status=~"5.."}[5m]))\n  / sum(rate(http_requests_total[5m]))\n```\n\n`=~` is a regex match. `sum by (x)` keeps label `x`; `sum without (pod)` drops only `pod`. Always `rate()` first, then `sum`: summing raw counters across pods breaks when one pod restarts.',
      callout: { kind: 'key', text: 'The recipe for almost every graph: rate() the counter, then sum by the labels you care about.' },
      scene: { rps: 900, errors: true, view: 'red', alert: 'errors' },
    },
    {
      label: 'p95',
      tag: 'technique',
      title: 'How slow is the slow 5%?',
      body:
        'An average hides pain. If most requests take 50 ms but some take 3 seconds, the average still looks fine. So we use **p95**: 95% of requests are faster than this, 5% slower. Turn on **slow database** and watch p95 climb while traffic stays the same. Slow users show up here first.',
      analogy: 'If you drive mostly on clear roads but sit in one traffic jam, your average speed looks OK. The jam is what made you late. p95 shows the jams.',
      deeper:
        'The histogram `http_request_duration_seconds` counts requests into buckets (`le="0.1"`, `le="0.25"`, `le="0.5"`…). PromQL estimates a percentile from them:\n\n```promql\nhistogram_quantile(0.95,\n  sum by (le) (rate(http_request_duration_seconds_bucket[5m])))\n```\n\nKeep `le` in the `sum by`, or it can’t work. Add `route` to see p95 per endpoint. Accuracy depends on bucket boundaries, so put buckets near your target (e.g. 0.3 s). Newer Prometheus versions support **native histograms**, with automatic fine-grained buckets.',
      scene: { rps: 600, slowDb: true, view: 'red', alert: 'latency' },
    },
    {
      label: 'Recording rules',
      tag: 'technique',
      title: 'Recording rules: pre-cooked answers',
      body:
        'Some questions are asked all the time, by every dashboard and every alert. Working them out again and again is slow. A **recording rule** tells Prometheus to work out the answer every minute and save it as a new, small number. Dashboards then read the ready answer. They load fast, even when traffic is high.',
      analogy: 'It’s like the trip computer keeping a running “average speed today” figure, instead of re-adding every reading each time you glance at it.',
      deeper:
        'Rules live in a `PrometheusRule` CRD:\n\n```yaml\nspec:\n  groups:\n    - name: taskboard.rules\n      interval: 1m\n      rules:\n        - record: route:http_requests:rate5m\n          expr: sum by (route) (rate(http_requests_total[5m]))\n        - record: taskboard:error_ratio:rate5m\n          expr: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))\n```\n\nThe naming style is `level:metric:operations`. Recording rules also cut cardinality before long-term storage and make SLO burn-rate alerts cheap.',
      scene: { rps: 1200, view: 'red', alert: 'errors' },
    },
    {
      label: 'Retention',
      tag: 'tradeoff',
      title: 'How long do we keep the numbers?',
      body:
        'Prometheus keeps its numbers on a disk inside the cluster. By default it keeps about 15 days. Keeping a year would need a huge disk, and one Prometheus can break or fill up. For long-term history, teams add a separate long-term store. Or they let Azure keep the numbers for them.',
      analogy: 'The trip computer only remembers the last few weeks. For a full service history of the car, you send the data to the garage’s big filing system.',
      deeper:
        'Set `--storage.tsdb.retention.time=15d` (or `prometheus.prometheusSpec.retention` in kube-prometheus-stack) and give it a PersistentVolume.\n\nFor longer and highly-available storage, Prometheus `remote_write`s to a scalable backend: **Thanos** (sidecar uploads blocks to object storage and gives a global query view) or **Grafana Mimir** (a horizontally-scalable, multi-tenant Prometheus store). Both keep PromQL. This view switches to USE-style panels, which show node health that you’d compare across months for capacity planning.',
      callout: { kind: 'tip', text: 'Short history in Prometheus, long history in a cheaper store. PromQL works on both.' },
      scene: { rps: 300, view: 'use', alert: 'cpu' },
    },
    {
      label: 'Managed',
      tag: 'example',
      title: 'Azure Managed Prometheus',
      body:
        'Running Prometheus yourself means disks, upgrades and backups. **Azure Monitor managed service for Prometheus** does that for you. An agent in AKS scrapes the same `/metrics`. Azure stores the numbers in an **Azure Monitor workspace** for 18 months. You still write the same PromQL. Try the CPU spike: the CPU alert reacts the same way.',
      analogy: 'It’s like leasing a car with servicing included. You still drive it the same way, but the garage handles oil changes.',
      deeper:
        'Managed Prometheus: the `ama-metrics` collector in `kube-system` remote-writes to an Azure Monitor workspace (18-month retention, scaled by Azure, billed per samples ingested and queried). Alerting and recording rules are **Prometheus rule groups** (Azure resources, deployable with Bicep/Terraform), and alerts go to **Azure Monitor action groups**.\n\nScrape custom targets with ServiceMonitor/PodMonitor in the `azmonitoring.coreos.com/v1` group. Query with PromQL from Azure Managed Grafana or the workspace’s query API. Trade-off: less control (no arbitrary Prometheus flags or exporters inside the server), but no servers to run.',
      scene: { rps: 500, cpuSpike: true, view: 'red', alert: 'cpu' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Each number is a time series: a name plus labels.\n- A `ServiceMonitor` tells Prometheus to scrape TaskBoard every 30 s.\n- `rate()` turns counters into per-second speed; `sum by` groups them.\n- `histogram_quantile(0.95, …)` gives p95 latency.\n- Recording rules pre-compute; long history goes to Thanos/Mimir or Azure.',
      deeper:
        'Core PromQL: `rate(counter[5m])`, `sum by (label)(…)`, error ratio = 5xx rate / total rate, `histogram_quantile(0.95, sum by (le)(rate(…_bucket[5m])))`. Operator CRDs: `ServiceMonitor`, `PodMonitor`, `PrometheusRule`. Local retention ~15 days; `remote_write` to Thanos/Mimir or an Azure Monitor workspace for long-term storage.',
      scene: { rps: 300, view: 'red', alert: 'errors' },
    },
  ],
  devNotes: [
    'Always `rate()` before `sum()`; never sum raw counters across pods or you’ll get false drops whenever a pod restarts.',
    'Use a `rate()` window of at least 4× the scrape interval; with 30s scrapes, `[2m]` is the minimum and `[5m]` is the safe default.',
    'Check cardinality with `topk(10, count by (__name__)({__name__=~".+"}))` before it hurts. Drop noisy series with `metricRelabelings` in the ServiceMonitor.',
    'Version your `ServiceMonitor` and `PrometheusRule` in the Helm chart next to the Deployment, so monitoring ships with the code it watches.',
  ],
  interview: [
    {
      q: 'Explain `histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`.',
      a: 'The histogram exposes cumulative bucket counters labelled `le` (less-or-equal). `rate(...[5m])` turns each bucket counter into per-second increases over 5 minutes. `sum by (le)` adds all pods and routes together while keeping the bucket boundaries. `histogram_quantile(0.95, …)` then interpolates within buckets to estimate the value below which 95% of requests fell. Result: the p95 latency in seconds. Dropping `le` from the `by` clause breaks it.',
    },
    {
      q: 'What is high cardinality and how do you deal with it?',
      a: 'Cardinality is the number of unique label combinations, and each one is a separate series in memory and on disk. Labels like user id, request id or raw URL create millions of series, which blows up Prometheus memory and query time and raises managed-service bills. Fix it by using templated routes, removing or relabelling labels (`metricRelabelings`, `labeldrop`), aggregating with recording rules before remote write, and moving high-detail data into logs or traces instead.',
    },
    {
      q: 'Self-hosted Prometheus vs Azure Managed Prometheus: what changes?',
      a: 'Instrumentation, exporters, ServiceMonitors and PromQL stay the same. With managed, Azure runs the collector agent and the storage (Azure Monitor workspace, 18-month retention, scaling and HA), and rules become Azure rule-group resources wired to action groups. You lose some knobs, such as arbitrary server flags or custom Alertmanager config, and pay per ingested sample. Self-hosted gives full control and no per-sample bill, but you own upgrades, disks, HA and long-term storage via Thanos or Mimir.',
    },
  ],
  pitfalls: [
    'Graphing a raw counter. It just climbs forever; you almost always want `rate()` or `increase()`.',
    'Averaging latency (`rate(sum)/rate(count)`) and calling it healthy while p95 or p99 users are suffering.',
    'A ServiceMonitor missing the label the Prometheus instance selects on (e.g. `release: kps`), so TaskBoard is silently never scraped.',
    'Treating local Prometheus storage as permanent; a lost PersistentVolume means lost history unless you remote-write.',
  ],
};

/* ───────────────────────── Lesson 3: Grafana & alerting (MetricsDashboard) ───────────────────────── */
const grafanaAlerting: Lesson = {
  id: 'dv-grafana-alerting',
  title: 'Grafana Dashboards and Alerting',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Grafana turns TaskBoard’s numbers into a dashboard people can read at a glance, and alert rules wake the right person only when users are really hurting.',
  bigIdea: 'Alerting is like a smoke alarm that calls the fire brigade: it stays quiet for burnt toast, but when there’s real smoke it rings and phones the one person on duty.',
  learn: [
    'How Grafana dashboards are built, and the RED, USE and four golden signals methods',
    'Grafana vs Azure Managed Grafana vs Azure Monitor workbooks',
    'The alert path: PrometheusRule → Alertmanager → PagerDuty and Teams',
    'Grouping, silencing, inhibition and SLO burn-rate alerts',
    'How to avoid alert fatigue and what on-call means',
  ],
  visual: { type: 'custom', widget: 'MetricsDashboard' },
  steps: [
    {
      label: 'Nobody watching',
      tag: 'problem',
      title: 'Nobody stares at graphs at 3 am',
      body:
        'Prometheus now holds all of TaskBoard’s numbers. That’s great, but two problems remain. Numbers are hard to read, so you need pictures. And nobody watches pictures all night. If TaskBoard breaks at 3 am, something must **notice** and **tell a person**. That is what dashboards and **alerts** are for.',
      analogy: 'A house full of smoke is easy to spot if you’re awake in the kitchen. A smoke alarm is for when everyone is asleep.',
      deeper:
        'Two separate jobs:\n\n- **Dashboards** (Grafana) are for humans who are already looking: during a deploy, an incident, or a weekly review.\n- **Alerts** (Prometheus rules → Alertmanager, or Azure Monitor alerts) watch continuously and notify someone only when a condition holds for long enough.\n\nThe dashboard here has both: four panels on top and an alert rule underneath that moves OK → Pending → Firing → notified.',
      scene: { rps: 300, view: 'red', alert: 'errors' },
    },
    {
      label: 'Grafana',
      tag: 'concept',
      title: 'Grafana: pictures from numbers',
      body:
        '**Grafana** is a web app that draws charts. You connect it to a **data source**, like Prometheus, Loki or Azure Monitor. Then you add **panels**. Each panel runs one query and draws a line, a number or a gauge. A page of panels is a **dashboard**. The TaskBoard dashboard is what you see here.',
      analogy: 'It’s like the car dashboard itself. The sensors already measure everything; the dashboard decides what to show big and bright in front of the driver.',
      deeper:
        'Options for TaskBoard:\n\n- **Grafana OSS** from kube-prometheus-stack, running in `monitoring` (you manage users, upgrades, plugins).\n- **Azure Managed Grafana**: Azure runs it, Entra ID sign-in, and its managed identity reads the Azure Monitor workspace, Log Analytics and App Insights.\n- **Azure Monitor workbooks**: free, built into the portal, great for KQL reports and Azure resources, weaker for PromQL-heavy live dashboards.\n\nStore dashboards as JSON in git (`/monitoring/dashboards`) and provision them, rather than editing in the UI.',
      scene: { rps: 400, view: 'red', alert: 'errors' },
    },
    {
      label: 'RED & USE',
      tag: 'concept',
      title: 'What to put on the dashboard',
      body:
        'There are two handy recipes. For services that answer requests, like the TaskBoard API, use **RED**: Rate (how many), Errors (how many failed), Duration (how slow). For machines and resources, use **USE**: Utilisation (how busy), Saturation (how much is waiting), Errors. Switch the view to USE to see the nodes’ side.',
      analogy: 'RED is how the passengers feel: are we moving, did anything go wrong, how long is the trip? USE is how the engine feels: how hard is it working, is it overheating?',
      deeper:
        'Google’s SRE book adds the **four golden signals**: latency, traffic, errors, saturation. They overlap with RED + USE.\n\nTaskBoard layout: top row RED for `taskboard-api` (`sum(rate(http_requests_total[5m]))`, error ratio, p95), next row saturation (pod CPU vs request, pending pods, DB connections), then a row per dependency. Use **template variables** (`$namespace`, `$route`) so one dashboard works in dev and prod. Put deploy events on the graphs as **annotations**, so “it got slow right after v1.4.0” is obvious.',
      callout: { kind: 'key', text: 'RED for services, USE for resources. Start every dashboard with users’ pain, then show causes below.' },
      scene: { rps: 800, view: 'use', alert: 'cpu' },
    },
    {
      label: 'Alert rule',
      tag: 'technique',
      title: 'An alert rule for TaskBoard errors',
      body:
        'An **alert rule** is a question asked every minute: “Are more than 5% of requests failing?” If yes, the alert goes **Pending**. If it stays true for 5 minutes, it goes **Firing**. Turn on **errors** and watch it change. The 5-minute wait stops one tiny blip from waking anyone.',
      analogy: 'A good smoke alarm doesn’t ring for one puff of steam from the kettle. It waits until the smoke stays, then it rings.',
      deeper:
        '```yaml\napiVersion: monitoring.coreos.com/v1\nkind: PrometheusRule\nmetadata: { name: taskboard-alerts, namespace: taskboard }\nspec:\n  groups:\n    - name: taskboard\n      rules:\n        - alert: TaskBoardHighErrorRate\n          expr: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.05\n          for: 5m\n          labels: { severity: page, team: taskboard }\n          annotations: { summary: "5xx above 5%", runbook_url: "https://…/runbooks/high-errors" }\n```\n\nPrometheus evaluates the expression every evaluation interval (usually 1 minute). While it is true but shorter than `for`, the alert is **Pending**; after 5 minutes it becomes **Firing** and is sent to Alertmanager. When the ratio drops back, it resolves. Labels like `severity` decide routing; the `runbook_url` tells the responder what to do first.',
      scene: { rps: 600, errors: true, view: 'red', alert: 'errors' },
    },
    {
      label: 'Alertmanager',
      tag: 'technique',
      title: 'Alertmanager: who should hear about it?',
      body:
        'Prometheus decides **that** something is wrong. **Alertmanager** decides **who** hears about it and **how**. Serious alerts page the on-call engineer through **PagerDuty** or **Opsgenie**. Less serious ones post in a **Teams** or Slack channel. It also groups alerts, so 30 broken pods send one message, not 30.',
      analogy: 'The smoke alarm rings, and the alarm company decides: real fire, call the fire brigade; low battery, just send a text in the morning.',
      deeper:
        '```yaml\nroute:\n  receiver: teams-taskboard\n  group_by: [alertname, namespace]\n  group_wait: 30s\n  repeat_interval: 4h\n  routes:\n    - matchers: [ severity="page" ]\n      receiver: pagerduty-taskboard\n```\n\n- **Grouping**: related alerts bundled into one notification.\n- **Silences**: mute matching alerts during planned maintenance (`amtool silence add …`).\n- **Inhibition**: if `NodeDown` fires, suppress the pod alerts it causes.\n\nAzure equivalent: alert rules → **action groups** (email, SMS, webhook, Teams via Logic App, PagerDuty integration).',
      scene: { rps: 900, errors: true, view: 'red', alert: 'errors' },
    },
    {
      label: 'Burn rate',
      tag: 'technique',
      title: 'Alert on the promise, not the noise',
      body:
        'TaskBoard has an **SLO** (a reliability goal): 99.9% of requests succeed each month. That leaves a small **error budget**, about 43 minutes of failure. A **burn-rate alert** asks: “At this speed, will we use up the whole month’s budget in a couple of days?” If yes, page someone now. If it’s slow, a ticket can wait.',
      analogy: 'It’s like a fuel warning that looks at how fast the tank is emptying, not just how full it is. Draining fast? Pull over now. Draining slowly? Fill up tomorrow.',
      deeper:
        'Burn rate = observed error ratio ÷ allowed error ratio (0.001 for 99.9%). A burn rate of 14.4 uses 2% of a 30-day budget in one hour.\n\nMulti-window, multi-burn-rate alert (from the Google SRE workbook):\n\n```promql\ntaskboard:error_ratio:rate1h > (14.4 * 0.001)\nand\ntaskboard:error_ratio:rate5m > (14.4 * 0.001)\n```\n\nThe long window proves it’s real; the short window makes it clear quickly once fixed. A slower pair (6× over 6h) opens a ticket. Tools like **Sloth** or **Pyrra** generate these rules from an SLO spec.',
      callout: { kind: 'tip', text: 'Page for things users feel and that won’t wait. Everything else becomes a ticket or a chat message.' },
      scene: { rps: 1500, errors: true, view: 'red', alert: 'errors' },
    },
    {
      label: 'Alert fatigue',
      tag: 'tradeoff',
      title: 'Too many alarms and nobody listens',
      body:
        'If the phone buzzes ten times a night for things that fix themselves, people stop trusting it. That is **alert fatigue**, and it’s dangerous: the real alarm gets ignored too. Try the CPU spike. CPU is high, but are users hurt? Requests still succeed and are fast. That should not wake anyone.',
      analogy: 'A smoke alarm that rings every time you make toast gets its battery pulled out. Then it’s silent when there’s a real fire.',
      deeper:
        'Rules of thumb:\n\n- Page on **symptoms** (errors, latency, SLO burn), not **causes** (CPU 85%, one pod restarted). Causes go on dashboards or low-priority tickets.\n- Every page must be **actionable** and link a **runbook**.\n- Use `for:` durations and hysteresis to avoid flapping.\n- Review alerts monthly: delete ones nobody acted on, tune noisy thresholds.\n- Track pages per on-call shift; a common target is fewer than two incidents per 12-hour shift.\n\nHigh CPU with healthy latency means you sized well, or the HPA is working.',
      callout: { kind: 'warn', text: 'An alert nobody acts on is worse than no alert: it trains people to ignore the pager.' },
      scene: { rps: 500, cpuSpike: true, view: 'red', alert: 'cpu' },
    },
    {
      label: 'Latency alert',
      tag: 'example',
      title: 'TaskBoard gets slow, not broken',
      body:
        'Sometimes nothing fails, but everything is slow. Turn on **slow database**. Errors stay near zero, yet p95 latency rises above the line. The latency alert goes Pending, then Firing. The on-call engineer opens the **runbook**, a short guide that says what to check first: database CPU, slow queries, connection count.',
      analogy: 'No fire, but the oven’s gone too hot and dinner is burning slowly. A heat alarm catches what the smoke alarm misses.',
      deeper:
        '```yaml\n- alert: TaskBoardHighLatencyP95\n  expr: histogram_quantile(0.95, sum by (le)\n          (rate(http_request_duration_seconds_bucket{namespace="taskboard"}[5m]))) > 0.5\n  for: 10m\n  labels: { severity: page }\n  annotations:\n    runbook_url: https://wiki/runbooks/taskboard-latency\n```\n\nThe runbook might say: check `taskboard-pg` CPU and `active connections` in Azure Monitor, look at **Query Store** for slow queries, check recent migrations, compare traces for the DB span (lesson 5). Link the Grafana panel from the alert so the engineer lands on the right graph.',
      scene: { rps: 600, slowDb: true, view: 'red', alert: 'latency' },
    },
    {
      label: 'On-call',
      tag: 'concept',
      title: 'On-call: whose phone rings?',
      body:
        '**On-call** means one person is the named responder for a week or a shift. The paging tool knows the **rota** (the schedule). If they don’t answer in 10 minutes, it **escalates** to the next person. After a real incident, the team writes a short, blame-free report: what happened, and how to stop it happening again.',
      analogy: 'Fire stations have a duty roster. Someone is always ready, there’s a backup if they’re busy, and after every call they review what went well.',
      deeper:
        'PagerDuty / Opsgenie / Grafana OnCall / Azure action groups provide schedules, escalation policies, acknowledgements and incident timelines.\n\nHealthy on-call: a primary and a secondary, a hand-over at shift change, runbooks for every paging alert, time off after a bad night, and **blameless postmortems** with tracked action items. Measure **MTTR** (mean time to recovery) and how many pages were actionable. Note: Opsgenie is being folded into Atlassian’s newer tools, so check the current offering before choosing it.',
      scene: { rps: 300, view: 'red', alert: 'errors' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Grafana turns numbers into dashboards; use RED for services and USE for resources.\n- Alert rules wait (`for: 5m`) before firing.\n- Alertmanager groups, silences and routes: PagerDuty for pages, Teams for the rest.\n- Burn-rate alerts protect the SLO.\n- Page only for user pain, with a runbook.',
      deeper:
        'Path: `PrometheusRule` (Pending → Firing) → Alertmanager (`route`, `group_by`, silences, inhibition) → PagerDuty / Opsgenie / Teams. Azure: Prometheus rule groups or log/metric alerts → action groups. Dashboards as code (JSON in git), Grafana OSS vs Azure Managed Grafana vs workbooks. Multi-window burn-rate alerts on SLOs; symptoms page, causes ticket.',
      scene: { rps: 200, view: 'red', alert: 'latency' },
    },
  ],
  devNotes: [
    'Give every paging alert `severity`, `team` and `runbook_url` labels/annotations; route on labels, not on alert names.',
    'Test alert rules with `promtool test rules` in CI, with fake series that should and shouldn’t fire.',
    'Keep Grafana dashboards in git and provision them (sidecar ConfigMaps, Terraform `grafana_dashboard`, or Managed Grafana APIs), so a UI edit can’t silently break them.',
    'Add a dead-man’s-switch alert (`vector(1)` that always fires) routed to a heartbeat service, so you notice if the alerting pipeline itself dies.',
  ],
  interview: [
    {
      q: 'What do grouping, inhibition and silences do in Alertmanager?',
      a: 'Grouping bundles alerts with the same `group_by` labels into one notification, so a node failure doesn’t send 40 separate pod pages. Inhibition suppresses alerts when a related, more important alert is firing; for example, mute `PodNotReady` while `NodeDown` fires on that node. Silences are time-boxed mutes created by a person, usually for planned maintenance, matching labels like `namespace="taskboard"`. All three reduce noise without deleting the rules.',
    },
    {
      q: 'Why use SLO burn-rate alerts instead of a static error threshold?',
      a: 'A static threshold like “errors > 1%” either pages on harmless short blips or misses a slow leak that quietly eats the budget. Burn rate ties the alert to the promise to users: it measures how fast the error budget is being consumed. A multi-window approach (e.g. 14.4× over 1h and 5m) pages quickly for severe burns and resets fast after recovery, while slower burns over 6h or 3 days open tickets instead.',
    },
    {
      q: 'Grafana OSS, Azure Managed Grafana or Azure Monitor workbooks: how do you choose?',
      a: 'Workbooks are free and built into the portal, ideal for KQL-based reports on Azure resources. Azure Managed Grafana gives full Grafana with Entra ID sign-in, managed upgrades and managed-identity access to Azure Monitor, Managed Prometheus and Log Analytics: a good default on AKS. Self-hosted Grafana OSS costs no licence and allows any plugin, but you run HA, upgrades, auth and backups. Many teams use Managed Grafana for live ops and workbooks for reports.',
    },
  ],
  pitfalls: [
    'Alerting on causes (CPU 80%, one restart) instead of symptoms, which floods on-call with pages that need no action.',
    'No `for:` duration, so a single bad scrape fires and resolves an alert every few minutes (flapping).',
    'All alerts routed to one busy Teams channel that everyone has muted.',
    'Dashboards with 60 panels and no clear “is it OK?” row at the top.',
  ],
};

/* ───────────────────────── Lesson 4: Logging stack (topology + table) ───────────────────────── */
const loggingStack: Lesson = {
  id: 'dv-logging-stack',
  title: 'The Logging Stack: Fluent Bit, Loki, ELK and Log Analytics',
  minutes: 13,
  level: 'Intermediate',
  summary: 'TaskBoard’s pods write log lines that vanish when a pod dies. A logging stack collects them from every node and keeps them searchable in one place.',
  bigIdea: 'Logs are like a ship’s logbook: every event is written down with the time, and a central archive keeps all the ships’ logbooks so you can search them after a storm.',
  learn: [
    'Why logs go to stdout and how they reach the node',
    'How a Fluent Bit DaemonSet collects and ships logs',
    'Loki vs Elasticsearch/OpenSearch (ELK/EFK) vs Azure Log Analytics',
    'Structured JSON logs, levels, and linking logs with a `traceId`',
    'How retention and volume drive the cost',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'api', kind: 'pod', x: 120, y: 90, label: 'taskboard-api', sub: 'stdout JSON', info: 'Writes one JSON line per event to stdout. No log files inside the container.' },
      { id: 'web', kind: 'pod', x: 120, y: 220, label: 'taskboard-web', sub: 'nginx access log', info: 'The nginx container writes access logs to stdout as well.' },
      { id: 'files', kind: 'file', x: 260, y: 155, label: 'Node log files', sub: '/var/log/containers', info: 'The container runtime (containerd) saves each container’s stdout to a file on the node. Files are rotated and deleted with the pod.' },
      { id: 'fb', kind: 'app', x: 400, y: 155, label: 'Fluent Bit', sub: 'DaemonSet', info: 'One pod per node. Tails the log files, parses JSON, adds Kubernetes labels (namespace, pod, container) and ships the lines out.' },
      { id: 'loki', kind: 'db', x: 560, y: 60, label: 'Loki', sub: 'labels + chunks', info: 'Grafana Loki indexes only labels and stores compressed log chunks in object storage. Queried with LogQL.' },
      { id: 'es', kind: 'db', x: 560, y: 190, label: 'Elasticsearch', sub: 'or OpenSearch', info: 'Indexes every word of every log line for fast full-text search. Powerful and heavy.' },
      { id: 'la', kind: 'cloud', x: 560, y: 330, label: 'Log Analytics', sub: 'log-taskboard', info: 'The Azure Log Analytics workspace used by Container Insights. Queried with KQL.' },
      { id: 'graf', kind: 'monitor', x: 710, y: 60, label: 'Grafana', sub: 'Explore', info: 'Grafana’s Explore view queries Loki with LogQL.' },
      { id: 'kib', kind: 'browser', x: 710, y: 190, label: 'Kibana', sub: 'or Dashboards', info: 'Kibana (or OpenSearch Dashboards) is the search UI for Elasticsearch.' },
      { id: 'portal', kind: 'browser', x: 710, y: 330, label: 'Azure portal', sub: 'KQL', info: 'Logs blade in the portal, workbooks, or Managed Grafana with the Azure Monitor data source.' },
    ],
    links: [
      { from: 'api', to: 'files', label: 'stdout' },
      { from: 'web', to: 'files', label: 'stdout' },
      { from: 'files', to: 'fb', label: 'tail' },
      { from: 'fb', to: 'loki' },
      { from: 'fb', to: 'es' },
      { from: 'fb', to: 'la', dashed: true },
      { from: 'loki', to: 'graf' },
      { from: 'es', to: 'kib' },
      { from: 'la', to: 'portal' },
    ],
  },
  steps: [
    {
      label: 'Lost logs',
      tag: 'problem',
      title: 'The pod died, and its diary went with it',
      body:
        'A user says: “My task vanished at 10:42!” You run `kubectl logs`, but that pod was replaced an hour ago. Its log lines are gone. And there are 3 API pods on different nodes anyway. Which one handled the request? You need all logs from all pods, kept safely in **one** searchable place.',
      analogy: 'Imagine each sailor keeping notes on scraps of paper, and throwing them overboard when they leave the ship. After a storm, nobody can tell what happened.',
      deeper:
        '`kubectl logs deploy/taskboard-api -n taskboard --since=1h` only reads one pod, and only while its log file still exists on the node (`--previous` shows the last crashed container, nothing older). Node log files are rotated by size (the kubelet’s `containerLogMaxSize` setting) and deleted when the pod is removed.\n\nCentral logging means: collect from every node, add Kubernetes context, ship to a store with retention and a query language.',
      scene: {
        hide: ['fb', 'loki', 'es', 'la', 'graf', 'kib', 'portal'],
        active: ['api'],
        notes: [{ at: 'files', text: 'Rotated and deleted\nwith the pod', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'stdout',
      tag: 'concept',
      title: 'Apps just write to stdout',
      body:
        'In Kubernetes, apps don’t write their own log files. They just print lines to **stdout** (standard output, like printing to the screen). The container runtime catches those lines. It saves them in files on the node, one file per container. That keeps the app simple. Collecting the logs becomes the platform’s job.',
      analogy: 'Each sailor just speaks their notes out loud. A clerk on each deck writes everything down in one book per sailor. The sailors never touch paper.',
      deeper:
        'This is the **twelve-factor** rule: treat logs as an event stream. containerd writes each container’s stdout/stderr to `/var/log/pods/<ns>_<pod>_<uid>/<container>/0.log`, with symlinks in `/var/log/containers/`.\n\nIn `taskboard-api`, use a fast JSON logger like **pino**:\n\n```js\nconst log = require(\'pino\')({ level: process.env.LOG_LEVEL || \'info\' });\nlog.info({ taskId: 42, route: \'POST /api/tasks\' }, \'task created\');\n```\n\nDon’t write to files inside the container: they fill the writable layer and disappear with it.',
      scene: {
        hide: ['fb', 'loki', 'es', 'la', 'graf', 'kib', 'portal'],
        active: ['api', 'web', 'files'],
        hot: ['api-files', 'web-files'],
        packets: [
          { path: ['api', 'files'], label: '{"msg":"task created"}', tone: 'data' },
          { path: ['web', 'files'], label: 'GET / 200', tone: 'data', delay: 0.8 },
        ],
      },
    },
    {
      label: 'Fluent Bit',
      tag: 'technique',
      title: 'Fluent Bit: one collector on every node',
      body:
        '**Fluent Bit** is a tiny, fast log collector. It runs as a **DaemonSet**, which means one copy on every node. It reads the new lines in the node’s log files. It adds labels like namespace and pod name. Then it sends everything to a log store. If the store is down, it waits and retries.',
      analogy: 'It’s like a postman on each ship who collects the logbook pages every few seconds, stamps each one with the ship’s name, and sends them to the harbour archive.',
      deeper:
        'Fluent Bit (CNCF graduated, written in C, a few MB of memory) pipeline: **input** `tail` on `/var/log/containers/*.log` → **parser** (CRI + JSON) → **filter** `kubernetes` (adds pod labels and annotations from the API) → **output** (`loki`, `es`/`opensearch`, `azure_logs_ingestion`, `http`, …).\n\n```ini\n[OUTPUT]\n    Name   loki\n    Match  kube.*\n    Host   loki-gateway.monitoring.svc\n    Labels job=fluentbit, namespace=$kubernetes[\'namespace_name\']\n```\n\nIt buffers to disk on backpressure. **Fluentd** is its older, heavier sibling with more plugins. Grafana Alloy or the OpenTelemetry Collector can do the same job.',
      scene: {
        hide: ['loki', 'es', 'la', 'graf', 'kib', 'portal'],
        active: ['fb'],
        hot: ['files-fb'],
        packets: [{ path: ['api', 'files', 'fb'], label: 'line + pod labels', tone: 'data' }],
        zones: [{ label: 'AKS node', x: 70, y: 40, w: 400, h: 240, tone: 'ctrl' }],
      },
    },
    {
      label: 'JSON logs',
      tag: 'technique',
      title: 'Structured logs and log levels',
      body:
        'A plain sentence like “task 42 failed for user 7” is hard for a computer to search. A **structured log** writes it as labelled fields in **JSON**: `taskId: 42`, `userId: 7`. Each line also has a **level**: debug, info, warn or error. Now you can ask: “show every error for task 42.”',
      analogy: 'A neat logbook has columns: time, ship, event, severity. Searching columns is much faster than reading every handwritten sentence.',
      deeper:
        'A TaskBoard line:\n\n`{"time":"2026-11-27T10:42:07Z","level":"error","msg":"update failed","route":"PATCH /api/tasks/:id","taskId":42,"err":"deadlock detected","traceId":"4bf92f3577b34da6a3ce929d0e0e4736"}`\n\nLevels: `debug` (off in prod), `info` (business events), `warn` (unexpected but handled), `error` (a request failed). Set `LOG_LEVEL` from the `taskboard-config` ConfigMap so you can raise detail without a rebuild. Never log passwords, tokens, `DATABASE_URL` or personal data; use pino’s `redact` option.',
      callout: { kind: 'tip', text: 'Log events as JSON fields, not sentences. Machines can search fields; people can still read them.' },
      scene: {
        hide: ['loki', 'es', 'la', 'graf', 'kib', 'portal'],
        active: ['api'],
        hot: ['api-files', 'files-fb'],
        notes: [{ at: 'api', text: 'level: error\ntaskId: 42 · traceId', tone: 'data', pos: 'right' }],
        packets: [{ path: ['api', 'files', 'fb'], label: '{"level":"error"}', tone: 'bad' }],
      },
    },
    {
      label: 'Loki',
      tag: 'technique',
      title: 'Loki: cheap logs, Grafana style',
      body:
        '**Loki** is a log store from the Grafana team. It doesn’t index every word. It only indexes a few **labels**, like namespace and app. The log text is squashed and stored cheaply. You pick lines by label first, then search inside them. You read Loki’s answers in Grafana, right next to your metrics.',
      analogy: 'Loki is like an archive that sorts logbooks by ship and date on the shelf, but doesn’t make an index card for every word inside. Finding the right book is quick; reading it takes a moment.',
      deeper:
        'Loki stores compressed chunks in object storage (Azure Blob) and a small label index, so it’s much cheaper than full-text engines. Query with **LogQL**:\n\n```logql\n{namespace="taskboard", app="taskboard-api"} | json | level="error" | taskId="42"\n\n# errors per minute, like a metric\nsum(count_over_time({app="taskboard-api"} | json | level="error" [1m]))\n```\n\nKeep labels low-cardinality (namespace, app, container, level), never `traceId` or `taskId`: filter those with `| json`. Install with the `grafana/loki` Helm chart in `monitoring`.',
      scene: {
        hide: ['es', 'la', 'kib', 'portal'],
        active: ['loki', 'graf'],
        hot: ['fb-loki', 'loki-graf'],
        packets: [
          { path: ['fb', 'loki'], label: 'push chunks', tone: 'data' },
          { path: ['loki', 'graf'], label: 'LogQL result', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'ELK / EFK',
      tag: 'concept',
      title: 'ELK and EFK: search every word',
      body:
        'The classic choice is **Elasticsearch** (or its open fork **OpenSearch**). It indexes **every word** of every log line, so any search is very fast. **Kibana** is the screen where you search and build charts. With Logstash it’s called **ELK**. With Fluent Bit or Fluentd instead, people say **EFK**.',
      analogy: 'This archive writes an index card for every single word in every logbook. Any search is instant, but the card room is enormous and needs lots of staff.',
      deeper:
        'Elasticsearch builds an inverted index over every field and token: fast free-text search, rich aggregations, security analytics (SIEM). The cost is CPU, RAM and disk: indexes can be bigger than the raw logs, and clusters need shard and lifecycle tuning (ILM: hot → warm → cold → delete).\n\nKQL also stands for **Kibana Query Language**, e.g. `kubernetes.namespace:"taskboard" and level:"error"`. Managed options: Elastic Cloud on Azure, or Amazon OpenSearch Service elsewhere. Running it yourself on AKS uses the ECK operator.',
      scene: {
        hide: ['loki', 'la', 'graf', 'portal'],
        active: ['es', 'kib'],
        hot: ['fb-es', 'es-kib'],
        packets: [
          { path: ['fb', 'es'], label: 'bulk index', tone: 'data' },
          { path: ['es', 'kib'], label: 'search hits', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Log Analytics',
      tag: 'example',
      title: 'Azure Log Analytics and KQL',
      body:
        'On Azure, **Container Insights** can collect TaskBoard’s logs for you. Its own agent runs on every node, a lot like Fluent Bit. The lines go into the **Log Analytics** workspace `log-taskboard`. You search with **KQL**, a query language that reads like a pipe of steps. No log servers to run at all.',
      analogy: 'This is the harbour authority’s official archive. You just hand over the logbook pages; they store, index and guard them, and charge by the page.',
      deeper:
        'Container Insights uses the `ama-logs` DaemonSet and writes to `ContainerLogV2` (plus `KubePodInventory`, `KubeEvents`). JSON in `LogMessage` is parsed into a dynamic field.\n\n```kql\nContainerLogV2\n| where PodNamespace == "taskboard" and ContainerName == "taskboard-api"\n| where LogLevel == "error"\n| extend taskId = tostring(LogMessage.taskId)\n| summarize errors = count() by bin(TimeGenerated, 5m), taskId\n```\n\nFluent Bit can also send to Log Analytics through the Logs Ingestion API (`azure_logs_ingestion` output). Use the cheaper **Basic logs** table plan for chatty, rarely queried tables.',
      scene: {
        hide: ['loki', 'es', 'graf', 'kib'],
        active: ['la', 'portal'],
        hot: ['fb-la', 'la-portal'],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 500, y: 280, w: 280, h: 125, tone: 'ok' }],
        packets: [
          { path: ['fb', 'la'], label: 'ContainerLogV2', tone: 'data' },
          { path: ['la', 'portal'], label: 'KQL result', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'traceId',
      tag: 'technique',
      title: 'Find every line for one request',
      body:
        'One click on “add task” can make log lines in the web server, the API and the database. How do you find them all? Each request gets a **traceId**, a long ID number. Every log line for that request includes it. Search for that one ID and you get the whole story, from every pod.',
      analogy: 'It’s like a voyage number written on every logbook page. Search for “voyage 4bf9” and you get every page about that trip, from every ship.',
      deeper:
        'The OpenTelemetry SDK (next lesson) creates the trace context; inject it into every log line with pino’s `mixin` or the OTel pino instrumentation:\n\n```js\nmixin() { const s = trace.getActiveSpan();\n  return s ? { traceId: s.spanContext().traceId } : {}; }\n```\n\nThen search: LogQL `{app="taskboard-api"} | json | traceId="4bf92f35…"`, or KQL `ContainerLogV2 | where LogMessage.traceId == "4bf92f35…"`. In Grafana, a **derived field** turns the traceId into a link that opens the trace in Tempo; Application Insights links logs and traces automatically.',
      callout: { kind: 'key', text: 'A shared traceId is the thread that ties logs, traces and metrics together.' },
      scene: {
        hide: ['es', 'la', 'kib', 'portal'],
        active: ['api', 'web', 'loki'],
        hot: ['api-files', 'web-files', 'files-fb', 'fb-loki'],
        packets: [
          { path: ['web', 'files', 'fb', 'loki'], label: 'traceId 4bf9', tone: 'req' },
          { path: ['api', 'files', 'fb', 'loki'], label: 'traceId 4bf9', tone: 'req', delay: 0.6 },
        ],
      },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'Logs are big: retention and cost',
      body:
        'Logs pile up fast. TaskBoard might write several gigabytes a day. Every log store charges for keeping them, in money or in disks. So teams decide: keep **debug** lines off in production, keep recent logs searchable for 30 days, and move old ones to cheap storage. Here’s how the three options compare.',
      analogy: 'A harbour can’t keep every logbook page in the front office forever. Recent books stay on the desk, older ones go to the basement, and very old ones are shredded.',
      deeper:
        'Cost levers: volume (drop health-check and debug lines in Fluent Bit with a `grep` filter, sample noisy info logs), retention (Loki `retention_period`, Elasticsearch ILM, Log Analytics per-table retention plus long-term archive), and index size (Loki’s labels-only design is why it’s cheap).\n\nLog Analytics bills per GB ingested (Analytics vs Basic plans, commitment tiers for discounts). Loki and Elasticsearch cost you compute and storage plus engineering time. Logs are also the riskiest data for privacy: retention is a compliance question, not just a cost one.',
      scene: {
        hide: ['web'],
        dim: ['api', 'files'],
        active: ['loki', 'es', 'la'],
        tables: [
          {
            title: 'Where do TaskBoard’s logs go?',
            cols: ['Store', 'Search', 'Cost', 'Runs'],
            rows: [
              ['Loki', 'labels, then grep', 'low', 'you (AKS)'],
              ['Elastic / OpenSearch', 'full-text, fast', 'high', 'you or Elastic'],
              ['Log Analytics', 'KQL, full', 'per GB', 'Azure'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Pods write JSON lines to stdout; the node saves them in files.\n- A Fluent Bit DaemonSet tails the files and ships them out.\n- Loki is cheap and label-based; Elasticsearch searches every word; Log Analytics is Azure-run with KQL.\n- A `traceId` in every line ties one request together.\n- Retention and volume decide the bill.',
      deeper:
        'stdout → `/var/log/containers` → Fluent Bit (tail → parse → kubernetes filter → output) → Loki (LogQL in Grafana) / Elasticsearch-OpenSearch (Kibana) / Log Analytics `log-taskboard` (`ContainerLogV2`, KQL). Structured JSON with levels, redaction and `traceId`. Control cost with filtering, sampling, table plans and per-store retention.',
      scene: {
        zones: [{ label: 'AKS cluster', x: 70, y: 40, w: 400, h: 240, tone: 'ctrl' }],
        active: ['fb'],
      },
    },
  ],
  devNotes: [
    'Log JSON to stdout only; set `LOG_LEVEL` via ConfigMap and use the logger’s redaction for tokens, passwords and personal data.',
    'In Loki, labels are for selecting streams (namespace, app, level), not for high-cardinality ids; filter ids with `| json` at query time.',
    'Drop noise at the collector: `/healthz` probe lines and nginx static-asset logs can be a large share of volume.',
    'Set per-table or per-index retention deliberately (e.g. 30 days hot, 1 year archive for audit), and agree it with security and compliance.',
  ],
  interview: [
    {
      q: 'Why run the log collector as a DaemonSet rather than a sidecar in every pod?',
      a: 'All containers on a node already write to `/var/log/containers`, so one collector per node can tail them all. A DaemonSet uses far fewer resources than a sidecar per pod, needs no change to app manifests, and picks up new workloads automatically. Sidecars make sense only for special cases, like an app that can only write to a file, or per-tenant routing that must be isolated from other pods.',
    },
    {
      q: 'Loki vs Elasticsearch: what is the core design difference?',
      a: 'Elasticsearch builds a full inverted index of every token, which makes arbitrary free-text search very fast but costs a lot of CPU, memory and disk, and needs shard and lifecycle tuning. Loki indexes only a small set of labels and stores compressed chunks in object storage, then scans matching streams at query time. Loki is much cheaper and simpler to run; Elasticsearch wins for heavy ad-hoc search and security analytics.',
    },
    {
      q: 'A user reports an error at 10:42. How do you find the cause across three services?',
      a: 'Find the failing request first: query logs for `level="error"` around 10:42 in namespace `taskboard`, or look at the 5xx spike in Grafana and use an exemplar. Take the `traceId` from that line, then search all services’ logs for it and open the trace to see which span failed. This works only if every service logs JSON with the propagated `traceId`, which is why consistent logging standards matter.',
    },
  ],
  pitfalls: [
    'Logging unstructured sentences, so every query becomes a fragile regex.',
    'Using `traceId`, `userId` or `taskId` as Loki labels, creating millions of tiny streams.',
    'Leaving `debug` logging on in production and paying for gigabytes nobody reads.',
    'Writing logs to files inside the container, where no collector sees them and they vanish with the pod.',
  ],
};

/* ───────────────────────── Lesson 5: Tracing with OpenTelemetry (topology) ───────────────────────── */
const tracing: Lesson = {
  id: 'dv-tracing-opentelemetry',
  title: 'Distributed Tracing with OpenTelemetry',
  minutes: 13,
  level: 'Intermediate',
  summary: 'In the microservices version of TaskBoard one click visits several services. A trace follows that click through all of them and shows exactly where the time went.',
  bigIdea: 'A trace is like a parcel tracking number: every depot scans the parcel, so you can see exactly which depot kept it waiting.',
  learn: [
    'What traces and spans are',
    'How the `traceparent` header carries the trace between services',
    'What the OpenTelemetry SDK and Collector do',
    'Jaeger, Grafana Tempo, Zipkin and Application Insights as trace stores',
    'Sampling, and how to find the service that made a request slow',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'user', x: 70, y: 90, label: 'User', info: 'Clicks “Complete task” in TaskBoard.' },
      { id: 'ing', kind: 'gateway', x: 190, y: 90, label: 'Ingress', sub: 'taskboard.example.com', info: 'The NGINX ingress controller / API gateway. It can start the trace or pass on one from the browser.' },
      { id: 'tasks', kind: 'pod', x: 320, y: 90, label: 'tasks-service', info: 'Handles PATCH /api/tasks/:id. Calls users-service and publishes an event.' },
      { id: 'users', kind: 'pod', x: 460, y: 90, label: 'users-service', info: 'Checks that the user owns the task. Has its own users DB.' },
      { id: 'usersdb', kind: 'db', x: 600, y: 90, label: 'users DB', info: 'PostgreSQL database owned by users-service.' },
      { id: 'tasksdb', kind: 'db', x: 190, y: 220, label: 'tasks DB', info: 'PostgreSQL database owned by tasks-service.' },
      { id: 'bus', kind: 'queue', x: 460, y: 220, label: 'task-events', sub: 'Service Bus', info: 'Azure Service Bus queue. The trace context travels inside the message properties.' },
      { id: 'notify', kind: 'pod', x: 600, y: 220, label: 'notify-service', info: 'Reads task-events and sends the “task completed” email.' },
      { id: 'jaeger', kind: 'monitor', x: 180, y: 345, label: 'Jaeger / Tempo', sub: 'open source', info: 'Open-source trace stores. Jaeger has its own UI; Grafana Tempo stores traces cheaply in object storage and is viewed in Grafana.' },
      { id: 'col', kind: 'app', x: 320, y: 345, label: 'OTel Collector', sub: 'OTLP :4317', info: 'Receives spans from every service, batches and samples them, and exports them to one or more backends.' },
      { id: 'ai', kind: 'monitor', x: 470, y: 355, label: 'App Insights', sub: 'Azure', info: 'Application Insights stores traces in Azure and shows the end-to-end transaction view and application map.' },
    ],
    links: [
      { from: 'user', to: 'ing' },
      { from: 'ing', to: 'tasks' },
      { from: 'tasks', to: 'users' },
      { from: 'users', to: 'usersdb' },
      { from: 'tasks', to: 'tasksdb' },
      { from: 'tasks', to: 'bus' },
      { from: 'bus', to: 'notify' },
      { from: 'tasks', to: 'col', dashed: true },
      { from: 'users', to: 'col', dashed: true },
      { from: 'notify', to: 'col', dashed: true },
      { from: 'col', to: 'jaeger' },
      { from: 'col', to: 'ai' },
    ],
  },
  steps: [
    {
      label: 'Slow click',
      tag: 'problem',
      title: 'One click, four services. Which one is slow?',
      body:
        'In the microservices TaskBoard, ticking off a task goes through the ingress, `tasks-service`, `users-service`, two databases and a queue. Today it takes 2 seconds. The dashboard says p95 is high. But which service is slow? Each one’s logs look fine on their own. You need to see the **whole journey** of one request.',
      analogy: 'Your parcel arrived three days late. It went through four depots. Without a tracking number, each depot just says “we were quick”.',
      deeper:
        'Metrics tell you **that** latency rose; logs tell you **what** each service did; neither shows **causality** across services. Distributed tracing records the call tree for a single request: who called whom, in what order, and how long each part took, including time spent waiting on the network and downstream dependencies.\n\nWith REST calls plus an async Service Bus hop, guessing from per-service dashboards rarely finds the culprit quickly.',
      scene: {
        hide: ['jaeger', 'col', 'ai'],
        active: ['tasks', 'users'],
        packets: [{ path: ['user', 'ing', 'tasks', 'users', 'usersdb'], label: 'PATCH /api/tasks/42', tone: 'req' }],
        notes: [{ at: 'tasks', text: '2 seconds…\nbut where?', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Spans',
      tag: 'concept',
      title: 'A trace is made of spans',
      body:
        'A **trace** is the full story of one request. It is made of **spans**. A span is one piece of work with a start time and an end time, like “tasks-service handled PATCH” or “users DB query”. Spans sit inside each other like boxes. The result looks like a waterfall chart of bars.',
      analogy: 'The tracking page for your parcel lists each depot: arrived 9:00, left 9:20. Each line is a span; the whole page is the trace.',
      deeper:
        'Every span has a `traceId` (shared by the whole trace), its own `spanId`, a `parentSpanId`, a name, start/end times, a **kind** (server, client, producer, consumer, internal), a status, and **attributes** like `http.route="/api/tasks/:id"`, `db.system="postgresql"`.\n\nExample trace for PATCH /api/tasks/42:\n\n- `ingress` 2010 ms\n  - `tasks-service PATCH` 1990 ms\n    - `users-service GET /owner` 1700 ms\n      - `users DB SELECT` 1650 ms\n    - `tasks DB UPDATE` 15 ms\n    - `send task-events` 8 ms',
      scene: {
        hide: ['jaeger', 'col', 'ai'],
        active: ['ing', 'tasks', 'users', 'usersdb', 'tasksdb'],
        notes: [
          { at: 'users', text: 'span: 1700 ms', tone: 'bad', pos: 'top' },
          { at: 'tasksdb', text: 'span: 15 ms', tone: 'ok', pos: 'right' },
        ],
      },
    },
    {
      label: 'traceparent',
      tag: 'technique',
      title: 'Passing the tracking number along',
      body:
        'For spans to join up, every service must pass the trace ID to the next one. It travels in an HTTP **header** (a label on the request) called `traceparent`. When `tasks-service` calls `users-service`, it adds this header. When it sends a queue message, the ID rides along inside the message too. This is **context propagation**.',
      analogy: 'Each depot copies the tracking number onto the label before handing the parcel to the next truck. If one depot forgets, the trail goes cold.',
      deeper:
        'The **W3C Trace Context** header:\n\n`traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`\n\n= version – trace id (16 bytes) – parent span id (8 bytes) – flags (`01` = sampled). `tracestate` carries vendor extras; `baggage` carries app key-values.\n\nOpenTelemetry instrumentation injects and extracts it automatically for HTTP clients/servers. For Service Bus, the producer writes it into the message’s application properties (`traceparent`, or `Diagnostic-Id` in older Azure SDKs) and `notify-service` continues the trace with a **span link**.',
      callout: { kind: 'key', text: 'One service that drops the header breaks the trace into pieces. Every hop must pass it on.' },
      scene: {
        hide: ['jaeger', 'col', 'ai'],
        hot: ['ing-tasks', 'tasks-users', 'tasks-bus', 'bus-notify'],
        packets: [
          { path: ['ing', 'tasks', 'users'], label: 'traceparent 4bf9…', tone: 'ctrl' },
          { path: ['tasks', 'bus', 'notify'], label: 'msg + traceparent', tone: 'ctrl', delay: 2.4 },
        ],
      },
    },
    {
      label: 'OTel SDK',
      tag: 'technique',
      title: 'OpenTelemetry: one standard for everyone',
      body:
        '**OpenTelemetry** (OTel) is a free, shared standard for making traces, metrics and logs. Every TaskBoard service adds the OTel **SDK** (a library). It creates spans automatically for web requests, database calls and queue messages. You don’t write timing code by hand. And any trace store can read the result.',
      analogy: 'It’s like every shipping company agreeing on one barcode format. Any depot’s scanner can read any parcel, whoever sent it.',
      deeper:
        'Load before the app starts (`node --require ./otel.js server.js`):\n\n```js\nconst { NodeSDK } = require(\'@opentelemetry/sdk-node\');\nconst { getNodeAutoInstrumentations } = require(\'@opentelemetry/auto-instrumentations-node\');\nconst { OTLPTraceExporter } = require(\'@opentelemetry/exporter-trace-otlp-grpc\');\nnew NodeSDK({\n  serviceName: \'tasks-service\',\n  traceExporter: new OTLPTraceExporter({ url: \'http://otel-collector.monitoring:4317\' }),\n  instrumentations: [getNodeAutoInstrumentations()],\n}).start();\n```\n\nAuto-instrumentation covers Express, `http`, `pg` and the Azure SDK. Add custom spans for business steps with `tracer.startActiveSpan()`. The OTel Operator can inject this without code changes.',
      scene: {
        hide: ['jaeger', 'ai'],
        active: ['tasks', 'users', 'notify', 'col'],
        hot: ['tasks-col', 'users-col', 'notify-col'],
        packets: [
          { path: ['tasks', 'col'], label: 'OTLP spans', tone: 'data' },
          { path: ['users', 'col'], label: 'OTLP spans', tone: 'data', delay: 0.4 },
          { path: ['notify', 'col'], label: 'OTLP spans', tone: 'data', delay: 0.8 },
        ],
      },
    },
    {
      label: 'Collector',
      tag: 'technique',
      title: 'The Collector: a sorting office',
      body:
        'Services don’t send spans straight to a store. They send them to the **OpenTelemetry Collector**, which runs in the cluster. It gathers spans from everyone, groups them, drops ones you don’t need and hides private data. Then it sends them on to one store, or even two. Changing stores means changing the Collector, not the apps.',
      analogy: 'It’s like a sorting office: every depot sends its scans there, and the office forwards them to whichever head office you choose today.',
      deeper:
        'Collector config is **receivers → processors → exporters**:\n\n```yaml\nreceivers: { otlp: { protocols: { grpc: {}, http: {} } } }\nprocessors:\n  batch: {}\n  attributes: { actions: [ { key: user.email, action: delete } ] }\nexporters:\n  otlp/tempo: { endpoint: tempo.monitoring:4317, tls: { insecure: true } }\n  azuremonitor: { connection_string: ${env:APPINSIGHTS_CONN} }\nservice:\n  pipelines: { traces: { receivers: [otlp], processors: [batch, attributes], exporters: [otlp/tempo] } }\n```\n\nRun it as a Deployment (gateway) and/or DaemonSet (agent). Use the contrib or a vendor distribution for extra exporters.',
      scene: {
        active: ['col'],
        hot: ['col-jaeger', 'col-ai'],
        dim: ['user', 'ing', 'usersdb', 'tasksdb'],
        packets: [
          { path: ['tasks', 'col', 'jaeger'], label: 'batched spans', tone: 'data' },
          { path: ['col', 'ai'], label: 'copy to Azure', tone: 'data', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Backends',
      tag: 'concept',
      title: 'Where traces are stored and viewed',
      body:
        'Several tools store traces and draw the waterfall. **Jaeger** and **Zipkin** are open-source classics with their own screens. **Grafana Tempo** stores huge numbers of traces cheaply and shows them in Grafana. **Application Insights** is Azure’s managed option. It also draws a map of which service calls which.',
      analogy: 'Different head offices can keep the tracking records. Some you run yourself; with one, the shipping company runs it for you.',
      deeper:
        '- **Jaeger** (CNCF graduated): UI, search by service/tags, dependency graph; v2 is built on the OTel Collector. Storage: Elasticsearch/OpenSearch, Cassandra or Badger.\n- **Grafana Tempo**: object-storage backed, index-light, search with **TraceQL** (`{ resource.service.name = "users-service" && duration > 1s }`), tight Loki/Prometheus links.\n- **Zipkin**: oldest, simple, still widely supported.\n- **Application Insights** (Log Analytics-backed): transaction search, application map, failures view; feed it with the Azure Monitor OpenTelemetry Distro or the Collector’s `azuremonitor` exporter.',
      scene: {
        active: ['jaeger', 'ai'],
        hot: ['col-jaeger', 'col-ai'],
        dim: ['user', 'ing', 'tasks', 'users', 'usersdb', 'tasksdb', 'bus', 'notify'],
        notes: [
          { at: 'jaeger', text: 'Jaeger · Tempo · Zipkin', tone: 'data', pos: 'top' },
          { at: 'ai', text: 'Application map,\nend-to-end view', tone: 'data', pos: 'right' },
        ],
      },
    },
    {
      label: 'Sampling',
      tag: 'tradeoff',
      title: 'Sampling: you don’t need every trace',
      body:
        'TaskBoard handles hundreds of requests a second. Keeping every trace costs a lot. So we **sample**: keep only some. Simple sampling keeps, say, 1 in 10, decided at the start. Smarter sampling waits until the trace ends, then keeps **all** errors and slow ones, and just a few of the boring fast ones.',
      analogy: 'A depot doesn’t photograph every parcel. It photographs one in ten, plus every parcel that arrived damaged or late.',
      deeper:
        '- **Head sampling**: decided at the first span, e.g. `OTEL_TRACES_SAMPLER=parentbased_traceidratio`, `OTEL_TRACES_SAMPLER_ARG=0.1`. Cheap; downstream services respect the `sampled` flag, so traces stay complete. But it can drop the one rare error.\n- **Tail sampling**: the Collector’s `tail_sampling` processor buffers whole traces and applies policies (`status_code: ERROR`, `latency > 500ms`, 5% probabilistic). Needs all spans of a trace to reach the same Collector (use the load-balancing exporter).\n\nApplication Insights offers its own rate-limited/fixed-rate sampling.',
      callout: { kind: 'tip', text: 'Keep every error and every slow trace. Sample the happy, fast ones.' },
      scene: {
        active: ['col'],
        dim: ['user', 'ing', 'usersdb', 'tasksdb', 'bus'],
        packets: [
          { path: ['col', 'jaeger'], label: 'keep: error', tone: 'bad' },
          { path: ['col', 'ai'], label: 'keep: 1 of 10 ok', tone: 'ok', delay: 1 },
        ],
        notes: [{ at: 'col', text: 'tail sampling:\nerrors + slow kept', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Find it',
      tag: 'example',
      title: 'Found it: users-service waits on its database',
      body:
        'Open the slow trace in the waterfall. `tasks-service` took 1990 ms, but almost all of that was waiting for `users-service`. Inside `users-service`, one database query took 1650 ms. The span shows the query: it looks up a task’s owner without an **index** (a shortcut for searching). Add the index and the click takes 60 ms.',
      analogy: 'The tracking page shows the parcel sat at one depot for two days. You don’t blame the trucks; you phone that depot.',
      deeper:
        'Read the waterfall from the top, look for the **longest child span** that has no long children itself: that’s where time is actually spent (“self time”). Here: `SELECT owner_id FROM task_owners WHERE task_id = $1` with `db.system=postgresql`, 1650 ms.\n\nFix: `CREATE INDEX CONCURRENTLY idx_task_owners_task_id ON task_owners(task_id);` as a migration. Then confirm with the RED dashboard (p95 back under 0.3 s) and with TraceQL `{ resource.service.name = "users-service" && duration > 500ms }` returning nothing new.',
      scene: {
        hide: ['jaeger', 'col', 'ai'],
        active: ['usersdb'],
        hot: ['users-usersdb'],
        dim: ['bus', 'notify'],
        packets: [{ path: ['users', 'usersdb'], label: 'SELECT … 1650 ms', tone: 'bad' }],
        notes: [
          { at: 'usersdb', text: 'Missing index!\nfull table scan', tone: 'bad', pos: 'bottom' },
          { at: 'tasksdb', text: '15 ms, fine', tone: 'ok', pos: 'right' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A trace is one request’s whole journey; spans are its pieces.\n- The `traceparent` header (and message property) carries the ID between services.\n- The OTel SDK creates spans; the Collector batches, samples and forwards them.\n- Jaeger, Tempo, Zipkin or Application Insights store and draw traces.\n- Keep errors and slow traces; sample the rest.',
      deeper:
        'W3C Trace Context propagation over HTTP and Service Bus; OpenTelemetry SDK with auto-instrumentation (Express, http, pg, Azure SDK); OTLP to the Collector (receivers → processors → exporters); backends Jaeger / Tempo (TraceQL) / Zipkin / Application Insights; head vs tail sampling; find the longest self-time span; link spans to logs via `traceId`.',
      scene: {
        active: ['col'],
        zones: [{ label: 'Trace backends', x: 130, y: 300, w: 400, h: 105, tone: 'ok' }],
      },
    },
  ],
  devNotes: [
    'Set `service.name`, `service.version` (the image tag, e.g. `3f2a1c9`) and `deployment.environment` resource attributes, so traces can be compared across releases.',
    'Use auto-instrumentation first, then add a few custom spans around business steps (e.g. “check ownership”), not around every function.',
    'Propagate context through async hops too: put `traceparent` into Service Bus message properties and use span links on the consumer.',
    'Send to a Collector, not straight to a vendor, so changing or adding a backend is a config change, not a code change.',
  ],
  interview: [
    {
      q: 'How does a trace stay connected across services?',
      a: 'Through context propagation. The first service creates a trace id and span id; when it calls another service, the instrumentation injects the W3C `traceparent` header (version, trace id, parent span id, flags). The receiver extracts it and creates child spans with the same trace id. For queues, the context goes into message properties. If any hop drops or overwrites the header, the trace splits into disconnected pieces.',
    },
    {
      q: 'Head sampling vs tail sampling: trade-offs?',
      a: 'Head sampling decides at the root span, usually by trace-id ratio. It’s cheap and consistent because downstream services follow the sampled flag, but it can throw away rare errors. Tail sampling buffers complete traces in the Collector and decides afterwards, so it can keep all errors and slow traces and sample the rest. It needs memory, and all spans of a trace must reach the same Collector instance, typically via a load-balancing exporter tier.',
    },
    {
      q: 'Why put an OpenTelemetry Collector in the middle instead of exporting directly?',
      a: 'The Collector decouples apps from backends: apps speak OTLP to one local endpoint, and you choose or change backends (Tempo, Jaeger, Application Insights, a SaaS) in config. It also batches and retries, does tail sampling, scrubs sensitive attributes, adds Kubernetes metadata, and can fan out to two backends during a migration. It keeps secrets like vendor keys out of every app.',
    },
  ],
  pitfalls: [
    'One service or proxy that doesn’t propagate `traceparent`, so every trace breaks at that hop.',
    'Recording personal data (emails, full SQL with values) in span attributes.',
    'Head sampling at 1% and then wondering why the one failing request has no trace.',
    'Tracing without linking logs: the trace shows where it was slow, but you can’t see why.',
  ],
};

/* ───────────────────────── Lesson 6: Choosing a toolset (topology + tables) ───────────────────────── */
const compared: Lesson = {
  id: 'dv-observability-tools-compared',
  title: 'Choosing an Observability Toolset',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Open-source, Azure-native or SaaS: three ways to get metrics, logs and traces for TaskBoard, each with its own cost, effort and lock-in.',
  bigIdea: 'Choosing observability tools is like choosing how to look after your car’s instruments: fit and fix them yourself, use the manufacturer’s garage, or pay a specialist service that does everything.',
  learn: [
    'The three families: self-hosted open source, Azure-native, and SaaS',
    'What the LGTM stack is (Loki, Grafana, Tempo, Mimir/Prometheus)',
    'The big SaaS names and what they offer',
    'How to compare cost, effort, lock-in and features',
    'What TaskBoard picks, and why OpenTelemetry keeps the choice open',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'aks', kind: 'k8s', x: 80, y: 220, label: 'aks-taskboard', sub: 'TaskBoard', info: 'The TaskBoard pods, instrumented with prom-client and the OpenTelemetry SDK, logging JSON to stdout.' },
      { id: 'col', kind: 'app', x: 220, y: 220, label: 'Collectors', sub: 'OTel · Fluent Bit', info: 'Vendor-neutral collectors: the OpenTelemetry Collector (metrics, traces, logs), Fluent Bit (logs), Prometheus scrapers.' },
      { id: 'lgtm', kind: 'monitor', x: 380, y: 80, label: 'LGTM stack', sub: 'self-hosted', info: 'Loki (logs), Grafana (dashboards), Tempo (traces), Mimir or Prometheus (metrics). Free software, run by you on AKS.' },
      { id: 'azm', kind: 'cloud', x: 380, y: 220, label: 'Azure Monitor', sub: 'Azure-native', info: 'Managed Prometheus (Azure Monitor workspace), Log Analytics (Container Insights), Application Insights, alerts and action groups.' },
      { id: 'saas', kind: 'cloud', x: 380, y: 360, label: 'SaaS vendor', sub: 'Datadog, New Relic…', info: 'Datadog, New Relic, Dynatrace, Splunk Observability Cloud, Elastic Observability, Grafana Cloud.' },
      { id: 'graf', kind: 'monitor', x: 540, y: 80, label: 'Grafana', sub: 'you run it', info: 'Grafana OSS in namespace monitoring.' },
      { id: 'amg', kind: 'monitor', x: 540, y: 220, label: 'Managed Grafana', sub: '+ workbooks', info: 'Azure Managed Grafana and Azure Monitor workbooks.' },
      { id: 'sui', kind: 'browser', x: 540, y: 360, label: 'Vendor UI', sub: 'APM, dashboards', info: 'The SaaS vendor’s own web app: APM, infrastructure maps, log search, alerting, often with AI-assisted analysis.' },
      { id: 'team', kind: 'user', x: 700, y: 220, label: 'TaskBoard team', sub: 'on-call', info: 'The people who build and run TaskBoard and answer the pager.' },
    ],
    links: [
      { from: 'aks', to: 'col' },
      { from: 'col', to: 'lgtm' },
      { from: 'col', to: 'azm' },
      { from: 'col', to: 'saas' },
      { from: 'lgtm', to: 'graf' },
      { from: 'azm', to: 'amg' },
      { from: 'saas', to: 'sui' },
      { from: 'graf', to: 'team' },
      { from: 'amg', to: 'team' },
      { from: 'sui', to: 'team' },
    ],
  },
  steps: [
    {
      label: 'Too many tools',
      tag: 'problem',
      title: 'So many tools. Which ones?',
      body:
        'You now know Prometheus, Grafana, Loki, Fluent Bit, Elasticsearch, Jaeger, Tempo and Application Insights. And companies like Datadog sell all of it in one box. Picking at random is risky. Moving TaskBoard to a different tool later is a lot of work. So it pays to choose carefully, with clear reasons.',
      analogy: 'Your car needs its instruments looked after. You could do it yourself, use the official garage, or pay a premium service. Each costs differently in money and in weekends.',
      deeper:
        'Every option has to cover the same jobs: **collect** (agents, SDKs), **store** (metrics TSDB, log store, trace store), **query and visualise**, **alert and route**, plus access control, retention and cost reporting.\n\nThe decision is less about features (they all do metrics, logs, traces) and more about **who operates it**, **how the bill grows** with TaskBoard’s traffic, and **how hard it is to leave**.',
      scene: {
        active: ['lgtm', 'azm', 'saas'],
        notes: [{ at: 'team', text: 'Which one\ndo we pick?', pos: 'bottom' }],
      },
    },
    {
      label: 'Collect once',
      tag: 'concept',
      title: 'Collect once, send anywhere',
      body:
        'Here’s the good news. The collecting side can be the same for all three options. TaskBoard uses **OpenTelemetry**, Prometheus-style `/metrics` and JSON logs. These are open standards. The collectors can send that data to any of the three families. So the big choice is only **where the data is stored and viewed**.',
      analogy: 'It’s like a car with standard sockets. Any garage can plug in their tools, so you can switch garages without rewiring the car.',
      deeper:
        'Portable pieces: OTLP and the OTel SDKs, the Prometheus exposition format and PromQL, Grafana dashboards (JSON), Fluent Bit / OTel Collector pipelines.\n\nLess portable: proprietary agents and auto-instrumentation, vendor query languages (KQL, NRQL, Datadog queries, SPL), vendor dashboards and alert definitions, and stored history (rarely exported).\n\nEvery major vendor and Azure now ingest OTLP, so “instrument with OTel, choose the backend in the Collector” is the standard 2026 pattern.',
      callout: { kind: 'key', text: 'Instrument with open standards. Then changing tools is a config change, not a rewrite.' },
      scene: {
        active: ['col'],
        hot: ['col-lgtm', 'col-azm', 'col-saas'],
        packets: [
          { path: ['aks', 'col', 'lgtm'], label: 'OTLP', tone: 'data' },
          { path: ['col', 'azm'], label: 'OTLP', tone: 'data', delay: 1.1 },
          { path: ['col', 'saas'], label: 'OTLP', tone: 'data', delay: 1.1 },
        ],
      },
    },
    {
      label: 'LGTM',
      tag: 'example',
      title: 'Option 1: run it yourself (LGTM)',
      body:
        'The open-source option is often called **LGTM**: **L**oki for logs, **G**rafana for dashboards, **T**empo for traces and **M**imir (or Prometheus) for metrics. The software is free. You install it in AKS with Helm. But you run it: upgrades, storage, backups, and fixing it when it breaks at night.',
      analogy: 'It’s like servicing your own car. The tools are cheap and you control everything, but it’s your weekend under the bonnet.',
      deeper:
        'Typical TaskBoard install in `monitoring`: `kube-prometheus-stack` (Prometheus Operator, Prometheus, Alertmanager, Grafana, exporters), `grafana/loki`, `grafana/tempo`, optionally `grafana/mimir-distributed` for long-term metrics, with object storage in Azure Blob and Fluent Bit / Alloy / OTel Collector as agents.\n\nCosts: AKS nodes, disks, Blob storage and engineer time. Benefits: no per-GB or per-host bill, full control, any plugin, data stays in your VNet. Effort grows with scale: HA, multi-tenancy, capacity planning and upgrades.',
      scene: {
        active: ['lgtm', 'graf'],
        dim: ['azm', 'amg', 'saas', 'sui'],
        hot: ['col-lgtm', 'lgtm-graf', 'graf-team'],
        packets: [{ path: ['col', 'lgtm', 'graf', 'team'], label: 'dashboards', tone: 'res' }],
        notes: [{ at: 'lgtm', text: 'Free software,\nyou run it', tone: 'data', pos: 'right' }],
      },
    },
    {
      label: 'Azure',
      tag: 'example',
      title: 'Option 2: Azure-native',
      body:
        'The Azure option uses services Microsoft runs for you. **Managed Prometheus** stores metrics. **Log Analytics** stores logs through Container Insights. **Application Insights** stores traces. **Managed Grafana** draws dashboards, and **Azure Monitor alerts** page people. You turn them on with a few commands. You pay for how much data you send.',
      analogy: 'It’s like taking the car to the official dealer garage. They know your model, they fix things for you, and you pay their prices.',
      deeper:
        '- Metrics: Azure Monitor workspace + `ama-metrics`, PromQL, 18-month retention.\n- Logs: Container Insights (`ama-logs`) → Log Analytics `log-taskboard`, KQL; Analytics vs Basic plans.\n- Traces/APM: Application Insights via the Azure Monitor OpenTelemetry Distro or Collector exporter.\n- Visuals/alerts: Azure Managed Grafana, workbooks, Prometheus rule groups, log and metric alerts → action groups.\n\nEverything is Terraform/Bicep-deployable, uses Entra ID and RBAC, and stays in `centralindia`. Biggest risk: Log Analytics ingestion costs if logs aren’t filtered.',
      scene: {
        active: ['azm', 'amg'],
        dim: ['lgtm', 'graf', 'saas', 'sui'],
        hot: ['col-azm', 'azm-amg', 'amg-team'],
        packets: [{ path: ['col', 'azm', 'amg', 'team'], label: 'dashboards', tone: 'res' }],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 320, y: 170, w: 290, h: 105, tone: 'ok' }],
      },
    },
    {
      label: 'SaaS',
      tag: 'example',
      title: 'Option 3: a SaaS platform',
      body:
        '**SaaS** means software someone else runs for you on the internet. Companies like **Datadog**, **New Relic**, **Dynatrace**, **Splunk**, **Elastic** and **Grafana Cloud** do all of it in one place: metrics, logs, traces, dashboards and alerts. You install their agent and log in. They are very polished, but the bill can grow fast.',
      analogy: 'It’s like a premium car-care service that collects your car, fixes everything and returns it shiny. Wonderful, until you see the monthly invoice.',
      deeper:
        '- **Datadog**: very broad, strong Kubernetes and APM, per-host + per-GB pricing.\n- **New Relic**: usage-based (per GB + per user), strong APM.\n- **Dynatrace**: OneAgent auto-discovery, causal AI root-cause analysis.\n- **Splunk Observability Cloud**: OTel-native metrics/APM, plus Splunk for logs.\n- **Elastic Observability**: Elasticsearch-based logs, APM, metrics; cloud or self-managed.\n- **Grafana Cloud**: hosted LGTM, same open tools without running them.\n\nMost offer Azure Marketplace billing and accept OTLP. Watch custom-metric and high-cardinality pricing.',
      scene: {
        active: ['saas', 'sui'],
        dim: ['lgtm', 'graf', 'azm', 'amg'],
        hot: ['col-saas', 'saas-sui', 'sui-team'],
        packets: [{ path: ['col', 'saas', 'sui', 'team'], label: 'APM + alerts', tone: 'res' }],
      },
    },
    {
      label: 'Compare',
      tag: 'tradeoff',
      title: 'Cost, effort and lock-in side by side',
      body:
        'Put the three families next to each other. Open source costs the least money but the most **effort**. SaaS costs the most money but the least effort. Azure-native sits in the middle and fits nicely if you already live on Azure. **Lock-in** means how hard it is to leave later.',
      analogy: 'DIY servicing is cheap but takes your time. The premium service is effortless but pricey. The dealer garage is in between, and works best if you keep the same car brand.',
      deeper:
        'Rough rules for a small team like TaskBoard’s:\n\n- **Money** scales with data volume (GB of logs, active metric series, traced spans) and, for some SaaS, hosts and users.\n- **Effort** scales with how much you run: self-hosted needs someone who owns the monitoring stack.\n- **Lock-in** comes from agents, query languages and dashboards, not from the data format if you use OTel.\n\nRun a 2–4 week proof of concept with real TaskBoard traffic and compare actual bills, not list prices.',
      scene: {
        hide: ['graf', 'amg', 'sui', 'team'],
        active: ['lgtm', 'azm', 'saas'],
        tables: [
          {
            title: 'Three families',
            cols: ['', 'Money', 'Effort', 'Lock-in'],
            rows: [
              ['Open source', 'low', 'high', 'low'],
              ['Azure-native', 'medium', 'low', 'medium'],
              ['SaaS', 'high', 'lowest', 'high'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Features',
      tag: 'tradeoff',
      title: 'Which tool for which job?',
      body:
        'Each family covers the same jobs with different tools. This table maps them. Metrics, logs, traces, dashboards and alerts: there’s an answer in every column. SaaS tools add extras, like automatic problem-finding and testing from robot users around the world. Ask which extras TaskBoard really needs, not which sound exciting.',
      analogy: 'Every garage can change your oil and check your brakes. Some also offer a free courtesy car. Nice, but is that why you’d choose them?',
      deeper:
        'Extras that differ: **APM** depth (code-level profiling, database query analysis), **RUM** (real user monitoring in the browser for `taskboard-web`), synthetic checks, AI-assisted root cause, SLO management, incident management, security signals.\n\nFor Azure: Application Insights gives browser RUM and availability tests; Managed Prometheus + Grafana covers SLO dashboards; Azure Monitor alerts + action groups do paging. Open source covers RUM with Grafana Faro and synthetics with blackbox exporter or k6.',
      scene: {
        hide: ['graf', 'amg', 'sui', 'team', 'lgtm', 'saas'],
        active: ['azm'],
        tables: [
          {
            title: 'Which tool for the job',
            cols: ['Job', 'Open source', 'Azure'],
            rows: [
              ['Metrics', 'Prometheus/Mimir', 'Managed Prometheus'],
              ['Logs', 'Loki / ELK', 'Log Analytics'],
              ['Traces', 'Tempo / Jaeger', 'App Insights'],
              ['Dashboards', 'Grafana', 'Managed Grafana'],
              ['Alerts', 'Alertmanager', 'Action groups'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Cost drivers',
      tag: 'concept',
      title: 'What makes the bill grow',
      body:
        'Whatever you pick, the bill grows with **how much data** you send. Chatty logs are usually the biggest cost. Then come metrics with too many labels, and keeping every trace. So whichever tool TaskBoard uses, the same habits save money: fewer noisy logs, tidy labels, smart sampling and sensible retention.',
      analogy: 'Whether you fill up at a cheap or pricey station, driving with the boot full of bricks burns more fuel. Unload the bricks first.',
      deeper:
        'Typical levers: drop `/healthz` and debug lines at Fluent Bit; use Log Analytics Basic logs or Loki for chatty tables; keep metric labels templated (`route`, not URL); add recording rules and drop raw high-cardinality series before remote write; tail-sample traces (keep errors and slow ones).\n\nSet budgets and alerts on observability spend itself: Azure Cost Management on the workspaces, vendor usage dashboards, or Mimir/Loki per-tenant limits.',
      callout: { kind: 'warn', text: 'Logs are usually the biggest line on the bill. Filter before you ship.' },
      scene: {
        hide: ['graf', 'amg', 'sui', 'team'],
        active: ['col'],
        tables: [
          {
            title: 'What drives the bill',
            cols: ['Signal', 'Grows with', 'Lever'],
            rows: [
              ['Logs', 'GB per day', 'filter, levels'],
              ['Metrics', 'active series', 'fewer labels'],
              ['Traces', 'spans kept', 'tail sampling'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'TaskBoard picks',
      tag: 'example',
      title: 'What TaskBoard chooses, and why',
      body:
        'TaskBoard has a small team and already runs on Azure. So production uses the **Azure-native** set: Managed Prometheus, Managed Grafana, Log Analytics and Application Insights. Nobody has to babysit a monitoring cluster. The code still uses **OpenTelemetry** and `/metrics`. If costs or needs change, the team can switch to LGTM or a SaaS later.',
      analogy: 'You take the car to the dealer garage because you’re busy and they know the model. But you keep standard parts, so you could move to another garage any time.',
      deeper:
        'Decision record (`docs/adr/0012-observability.md`):\n\n- **Prod**: Managed Prometheus + ServiceMonitor `taskboard-api`, Managed Grafana (dashboards as code), Container Insights → `log-taskboard` with Basic logs for nginx access logs, Application Insights via the OTel Collector, Prometheus rule groups → action groups (PagerDuty + Teams).\n- **Dev / kind clusters**: kube-prometheus-stack + Loki + Tempo, the same dashboards and PromQL.\n- **Revisit** if: multi-cloud, log costs exceed budget, or the team needs deeper APM.\n\nThe PromQL alerts, dashboards and OTel config work in both worlds.',
      callout: { kind: 'tip', text: 'There’s no single best tool. Pick what fits your team, your cloud and your budget, and write down why.' },
      scene: {
        active: ['azm', 'amg', 'team'],
        dim: ['lgtm', 'graf', 'saas', 'sui'],
        hot: ['aks-col', 'col-azm', 'azm-amg', 'amg-team'],
        packets: [{ path: ['aks', 'col', 'azm', 'amg', 'team'], label: 'TaskBoard telemetry', tone: 'ok' }],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 320, y: 170, w: 290, h: 105, tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Three families: open source you run, Azure-native, or SaaS.\n- LGTM = Loki, Grafana, Tempo, Mimir/Prometheus.\n- Compare money, effort, lock-in and the extras you really need.\n- Data volume drives the bill, whatever you pick.\n- TaskBoard picks Azure-native and keeps OpenTelemetry so it can switch later.',
      deeper:
        'Collect with open standards (OTel, Prometheus format, JSON logs) so the backend is a Collector-level choice. Self-hosted LGTM: cheapest licence, highest ops effort. Azure Monitor + Managed Prometheus/Grafana + Log Analytics + App Insights: low ops, per-GB pricing, Azure-integrated. SaaS (Datadog, New Relic, Dynatrace, Splunk, Elastic, Grafana Cloud): richest features, highest bill, most lock-in. Decide with a PoC and record it in an ADR.',
      scene: { active: ['col', 'azm'] },
    },
  ],
  devNotes: [
    'Write the choice down as an ADR with the reasons and a “revisit if…” list; tool decisions outlive the people who made them.',
    'Keep dashboards, alerts and collector config in git, in formats that are as portable as possible (Grafana JSON, PromQL rules, OTel Collector YAML).',
    'Measure real ingestion during a proof of concept: GB of logs per day, active series, spans per second. List prices mean little without these.',
    'Avoid two overlapping stacks in production long-term; dual-shipping is fine during a migration, then turn the old one off.',
  ],
  interview: [
    {
      q: 'How would you choose between self-hosted LGTM, Azure Monitor and a SaaS like Datadog for an AKS app?',
      a: 'Start from team size, cloud footprint, budget and compliance. A small Azure-only team usually benefits from Azure-native managed services: low operations, Entra ID, data stays in-region. A platform team with scale and skills may self-host LGTM to avoid per-GB bills. Multi-cloud orgs wanting rich APM and one pane of glass often pick SaaS. In every case instrument with OpenTelemetry, run a PoC with real traffic and compare actual cost.',
    },
    {
      q: 'What does lock-in look like in observability, and how do you reduce it?',
      a: 'Lock-in comes from proprietary agents and auto-instrumentation in your code, vendor query languages in hundreds of dashboards and alerts, and history you can’t export. Reduce it by instrumenting with OpenTelemetry SDKs, routing through your own OTel Collector, using Prometheus format and PromQL for metrics, keeping dashboards and alerts as code, and accepting that historical data is the one part you may simply age out rather than migrate.',
    },
    {
      q: 'Your Log Analytics bill doubled this month. What do you check?',
      a: 'Use the `Usage` table to find which tables and which namespaces/containers grew. Common causes: debug logging left on, a crash loop spamming stack traces, verbose nginx access or probe logs, or a new chatty service. Fix at the source (log level), filter at the collector (drop `/healthz` lines), move chatty tables to the Basic plan, tune retention, and add a daily cap or cost alert on the workspace.',
    },
  ],
  pitfalls: [
    'Choosing by feature checklist alone and discovering the real cost only after a month of production traffic.',
    'Instrumenting directly with a vendor’s proprietary SDK, making any later switch a code rewrite across every service.',
    'Self-hosting the full stack with no one owning it; the monitoring system becomes the least monitored thing in the cluster.',
  ],
};

const chapter: Chapter = {
  id: 'dv-observe',
  num: 10,
  title: 'Monitoring & Observability Tools',
  blurb: 'The real tools behind TaskBoard’s dashboards and alarms: Prometheus, Grafana, Alertmanager, Fluent Bit, Loki, OpenTelemetry and their Azure and SaaS equivalents.',
  lessons: [metricsCollection, prometheus, grafanaAlerting, loggingStack, tracing, compared],
  quiz: [
    {
      q: 'You run `kubectl top pods` and it works, but Grafana has no history of pod CPU from last week. Why?',
      options: [
        'kubectl top reads metrics-server, which only keeps the latest reading',
        'Grafana deletes data older than 24 hours by default',
        'kube-state-metrics was not installed',
        'The HPA overwrote the old values',
      ],
      answer: 0,
      explain: 'metrics-server serves live CPU and memory for `kubectl top` and the HPA, but stores no history. Long-term graphs need Prometheus (or Managed Prometheus) scraping cAdvisor.',
    },
    {
      q: 'What does `sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))` return for TaskBoard?',
      options: [
        'The total number of 5xx errors since the pods started',
        'The 95th percentile latency of failed requests',
        'The share of requests that returned a 5xx status over the last 5 minutes',
        'The number of pods returning errors',
      ],
      answer: 2,
      explain: 'Both sides are per-second rates over 5 minutes, summed across pods. Dividing 5xx requests by all requests gives the error ratio, the expression behind `TaskBoardHighErrorRate` (> 0.05).',
    },
    {
      q: 'Your new `ServiceMonitor` for `taskboard-api` is applied, but the target never appears in Prometheus. What is the most likely cause?',
      options: [
        'The API is missing a liveness probe',
        'The ServiceMonitor lacks the label the Prometheus instance selects on (e.g. `release: kps`), or its selector doesn’t match the Service',
        'Prometheus only scrapes pods in the monitoring namespace',
        'The HPA is scaling the pods too fast',
      ],
      answer: 1,
      explain: 'The Prometheus Operator only picks up ServiceMonitors matching its `serviceMonitorSelector`, and the ServiceMonitor’s own selector must match the Service’s labels and port name.',
    },
    {
      q: 'A node fails and on-call gets 40 separate pages, one per pod. Which Alertmanager features would have helped most?',
      options: [
        'Recording rules and remote write',
        'Retention and downsampling',
        'Tail sampling and span links',
        'Grouping and inhibition',
      ],
      answer: 3,
      explain: 'Grouping bundles related alerts into one notification, and inhibition suppresses pod alerts while the higher-level NodeDown alert is firing.',
    },
    {
      q: 'Which tool for this job: you need cheap, label-based log storage that you query from Grafana right next to your Prometheus metrics?',
      options: [
        'Grafana Loki',
        'Jaeger',
        'kube-state-metrics',
        'Pushgateway',
      ],
      answer: 0,
      explain: 'Loki indexes only labels, stores compressed chunks in object storage and is queried with LogQL in Grafana. Jaeger stores traces, kube-state-metrics exposes object state and the Pushgateway holds pushed metrics.',
    },
    {
      q: 'A trace for the microservices TaskBoard stops at `tasks-service`; `users-service` spans show up as a separate trace. What is wrong?',
      options: [
        'The Collector’s batch processor is too small',
        'The `traceparent` header is not being propagated on the call to users-service',
        'Application Insights cannot show more than one service',
        'Head sampling is set to 100%',
      ],
      answer: 1,
      explain: 'Spans join into one trace only if each hop passes the W3C `traceparent` context on. Without it, users-service starts a new trace id.',
    },
    {
      q: 'TaskBoard’s small team, already on Azure, wants low operations effort while keeping the option to switch tools later. Which approach fits best?',
      options: [
        'Self-host Elasticsearch, Jaeger and Prometheus on separate VMs',
        'Use a vendor’s proprietary SDK in every service for the best APM',
        'Azure Monitor (Managed Prometheus, Managed Grafana, Log Analytics, App Insights), instrumented with OpenTelemetry',
        'Only use `kubectl logs` and `kubectl top`',
      ],
      answer: 2,
      explain: 'Azure-native managed services remove the work of running a monitoring stack, and OpenTelemetry plus Prometheus-format metrics keep the instrumentation portable to LGTM or a SaaS later.',
    },
  ],
  terms: {
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes service.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Kubernetes controller that changes the number of pods based on CPU, memory or custom metrics.' },
    SLO: { full: 'Service Level Objective', desc: 'An internal reliability goal, e.g. 99.9% of requests succeed over 30 days.' },
    SRE: { full: 'Site Reliability Engineering', desc: 'A practice (and role) that applies software engineering to running reliable production systems.' },
    KQL: { full: 'Kusto Query Language', desc: 'The query language for Azure Monitor Log Analytics and Application Insights (in Kibana, KQL means Kibana Query Language).' },
    PromQL: { full: 'Prometheus Query Language', desc: 'The language for querying Prometheus metrics, e.g. rates and percentiles.' },
    LogQL: { full: 'Log Query Language', desc: 'Grafana Loki’s query language: select log streams by label, then filter and parse them.' },
    TraceQL: { full: 'Trace Query Language', desc: 'Grafana Tempo’s language for searching traces by span attributes and duration.' },
    TSDB: { full: 'Time-Series Database', desc: 'A database built to store numbers with timestamps, such as Prometheus’s local storage.' },
    SDK: { full: 'Software Development Kit', desc: 'A library and tools for using a platform or service from your code.' },
    OTel: { full: 'OpenTelemetry', desc: 'The open, vendor-neutral standard and libraries for producing metrics, logs and traces.' },
    OTLP: { full: 'OpenTelemetry Protocol', desc: 'The standard wire format for sending logs, metrics and traces to a backend.' },
    RED: { full: 'Rate, Errors, Duration', desc: 'A dashboard method for request-driven services.' },
    USE: { full: 'Utilisation, Saturation, Errors', desc: 'A dashboard method for resources such as CPU, memory and disks.' },
    MTTR: { full: 'Mean Time To Recovery', desc: 'The average time it takes to restore service after an incident.' },
    CRD: { full: 'Custom Resource Definition', desc: 'A way to add new object types to Kubernetes, such as ServiceMonitor or PrometheusRule.' },
    CNCF: { full: 'Cloud Native Computing Foundation', desc: 'The foundation that hosts Kubernetes, Prometheus, OpenTelemetry, Fluent Bit, Jaeger and more.' },
    ELK: { full: 'Elasticsearch, Logstash, Kibana', desc: 'The classic log stack: Logstash collects, Elasticsearch indexes, Kibana searches and charts.' },
    EFK: { full: 'Elasticsearch, Fluent Bit/Fluentd, Kibana', desc: 'The ELK stack with Fluent Bit or Fluentd as the log collector.' },
    LGTM: { full: 'Loki, Grafana, Tempo, Mimir', desc: 'Grafana Labs’ open-source observability stack for logs, dashboards, traces and metrics.' },
    ILM: { full: 'Index Lifecycle Management', desc: 'Elasticsearch policies that move indexes from hot to warm to cold storage and finally delete them.' },
    SIEM: { full: 'Security Information and Event Management', desc: 'Tools that collect and analyse logs to detect security threats.' },
    W3C: { full: 'World Wide Web Consortium', desc: 'The web standards body; its Trace Context spec defines the traceparent header.' },
    APM: { full: 'Application Performance Monitoring', desc: 'Tools that trace requests through code and dependencies to find slow or failing parts.' },
    RUM: { full: 'Real User Monitoring', desc: 'Measuring performance and errors in real users’ browsers.' },
    ADR: { full: 'Architecture Decision Record', desc: 'A short document in the repo that records a technical decision and why it was made.' },
    PoC: { full: 'Proof of Concept', desc: 'A small, time-boxed trial to check an idea or tool works before committing to it.' },
    NRQL: { full: 'New Relic Query Language', desc: 'New Relic’s SQL-like query language.' },
    SPL: { full: 'Search Processing Language', desc: 'Splunk’s query language for searching and analysing logs.' },
    HA: { full: 'High Availability', desc: 'Designing a system so it keeps working when one part fails.' },
    RBAC: { full: 'Role-Based Access Control', desc: 'Granting permissions through roles assigned to users, groups or identities.' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where code is reviewed and checks run.' },
    DB: { full: 'Database', desc: 'Where an app stores its data; TaskBoard uses PostgreSQL.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change as it is pushed.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing tested changes to environments.' },
    VNet: { full: 'Virtual Network', desc: 'A private network in Azure where resources like AKS and PostgreSQL talk to each other.' },
    PaaS: { full: 'Platform as a Service', desc: 'A managed service where the provider runs the servers, such as Azure Database for PostgreSQL.' },
  },
};

export default chapter;
