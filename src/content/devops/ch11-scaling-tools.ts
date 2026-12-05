import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson 1: Requests, limits & metrics-server (topology) ───────────────────────── */
const requestsLimits: Lesson = {
  id: 'dv-requests-limits-metrics-server',
  title: 'Requests, Limits & metrics-server',
  minutes: 12,
  level: 'Beginner',
  summary: 'Before anything can scale, every TaskBoard pod must say how much CPU and memory it needs, and something must measure what it really uses.',
  bigIdea: 'Requests and limits are like booking a restaurant table: the booking reserves your seats (request), the fire-safety sign caps how many can squeeze in (limit), and the waiter who counts plates (metrics-server) tells the manager when to open more tables.',
  learn: [
    'What resource requests and limits are, and why scaling depends on them',
    'How metrics-server feeds `kubectl top` and the HPA',
    'The three QoS classes: Guaranteed, Burstable, BestEffort',
    'CPU throttling vs being OOMKilled',
    'How to right-size `taskboard-api` and `taskboard-web`',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'usr', kind: 'browser', x: 80, y: 220, label: 'Users', sub: 'taskboard.example.com', info: 'People using TaskBoard in their browsers.' },
      { id: 'ing', kind: 'gateway', x: 230, y: 220, label: 'Ingress', sub: 'NGINX', info: 'The NGINX ingress controller sends traffic to the taskboard-api Service.' },
      { id: 'api1', kind: 'pod', x: 400, y: 110, label: 'api pod 1', sub: 'req 250m / 256Mi', info: 'A taskboard-api pod. Requests reserve 250 millicores of CPU and 256 MiB of memory.' },
      { id: 'api2', kind: 'pod', x: 400, y: 220, label: 'api pod 2', sub: 'req 250m / 256Mi', info: 'Another taskboard-api replica with the same requests and limits.' },
      { id: 'api3', kind: 'pod', x: 400, y: 330, label: 'api pod 3', sub: 'req 250m / 256Mi', info: 'The third taskboard-api replica.' },
      { id: 'node', kind: 'vm', x: 550, y: 220, label: 'AKS node', sub: 'kubelet + cAdvisor', info: 'A VM in the user node pool. The kubelet measures each container’s real CPU and memory use.' },
      { id: 'hpa', kind: 'k8s', x: 690, y: 110, label: 'HPA', sub: 'taskboard-api', info: 'The Horizontal Pod Autoscaler reads pod CPU from the metrics API every ~15 s.' },
      { id: 'ms', kind: 'monitor', x: 690, y: 220, label: 'metrics-server', sub: 'metrics.k8s.io', info: 'Collects CPU and memory from every kubelet and serves them through the Kubernetes metrics API. Installed by default on AKS.' },
      { id: 'top', kind: 'laptop', x: 690, y: 330, label: 'kubectl top', sub: 'you', info: 'You run `kubectl top pods -n taskboard` to see live usage.' },
    ],
    links: [
      { from: 'usr', to: 'ing' },
      { from: 'ing', to: 'api1' },
      { from: 'ing', to: 'api2' },
      { from: 'ing', to: 'api3' },
      { from: 'api1', to: 'node' },
      { from: 'api2', to: 'node' },
      { from: 'api3', to: 'node' },
      { from: 'node', to: 'ms', label: 'usage' },
      { from: 'ms', to: 'hpa' },
      { from: 'ms', to: 'top' },
      { from: 'hpa', to: 'api1', label: 'replicas', dashed: true },
    ],
  },
  steps: [
    {
      label: 'No sizes',
      tag: 'problem',
      title: 'Nobody said how big the pods are',
      body:
        'Imagine TaskBoard’s API pods never say how much CPU (thinking power) or memory (working space) they need. Kubernetes guesses. It may cram too many pods onto one machine. They fight and slow down. And the HPA, the robot that adds pods, can’t do its sums. It shows `<unknown>` and never scales.',
      analogy: 'Imagine a restaurant that takes no bookings. Everyone walks in at once, squeezes onto the same tables, and the manager has no idea how full the place really is.',
      deeper:
        'A container spec without `resources` gets **BestEffort** treatment: the scheduler assumes it needs nothing, so it can pack unlimited pods on a node. The HPA computes CPU utilisation as `usage / request`; with no request there is nothing to divide by, so `kubectl get hpa -n taskboard` shows `TARGETS <unknown>/70%`.\n\nEvery autoscaler in this chapter (HPA, VPA, KEDA, cluster autoscaler, Node Auto-Provisioning) depends on sensible requests.',
      callout: { kind: 'key', text: 'Scaling starts with sizes. No requests, no autoscaling.' },
      scene: {
        hide: ['hpa', 'ms', 'top'],
        active: ['api1', 'api2', 'api3'],
        packets: [{ path: ['usr', 'ing', 'api2'], label: 'GET /api/tasks', tone: 'req' }],
        notes: [{ at: 'node', text: 'How much do they need?\nNobody said.', tone: 'bad', pos: 'right' }],
        zones: [{ label: 'namespace taskboard', x: 340, y: 60, w: 270, h: 330 }],
      },
    },
    {
      label: 'Requests',
      tag: 'concept',
      title: 'Requests: the seats you book',
      body:
        'A **request** is how much CPU and memory a pod books in advance. Each TaskBoard API pod books **250m** CPU (a quarter of one CPU core) and **256Mi** of memory. The **scheduler** (the part of Kubernetes that picks a machine for each pod) only places a pod where its booking fits. So machines never get overbooked.',
      analogy: 'It’s like booking a table for four. The restaurant keeps those four seats for you, and won’t seat another party there.',
      deeper:
        '```yaml\nresources:\n  requests: { cpu: 250m, memory: 256Mi }\n```\n\n`250m` = 250 millicores = 0.25 vCPU. The scheduler sums the requests of pods on each node and compares them with the node’s **allocatable** capacity (total minus what AKS reserves for the kubelet and OS). Real usage doesn’t matter for placement, only requests. See a node’s bookings with `kubectl describe node <name>` under **Allocated resources**.',
      scene: {
        hide: ['hpa', 'ms', 'top'],
        active: ['api1', 'api2', 'api3', 'node'],
        hot: ['api1-node', 'api2-node', 'api3-node'],
        notes: [{ at: 'node', text: 'Booked: 750m of 3.8 CPU\n768Mi of 12Gi', tone: 'ok', pos: 'right' }],
        zones: [{ label: 'namespace taskboard', x: 340, y: 60, w: 270, h: 330 }],
      },
    },
    {
      label: 'Limits',
      tag: 'concept',
      title: 'Limits: the most a pod may use',
      body:
        'A **limit** is the ceiling. A pod may use more than its request when the machine has spare room, but never more than its limit. TaskBoard’s API may use up to **512Mi** of memory. Limits stop one greedy pod from eating everything and starving its neighbours.',
      analogy: 'The booking gives you four seats, but if the next table is empty you can spread out. The fire-safety sign on the wall still says “no more than six at this table”.',
      deeper:
        '```yaml\nresources:\n  requests: { cpu: 250m, memory: 256Mi }\n  limits:   { memory: 512Mi }\n```\n\nMany teams set a **memory limit** but **no CPU limit**: CPU is compressible and shared fairly by requests (CFS weights), while a CPU limit can throttle a pod even when the node is idle. If your platform policy demands a CPU limit, keep it generous (e.g. `cpu: "1"`). A `LimitRange` in the namespace can apply defaults so no pod ships without sizes.',
      scene: {
        hide: ['hpa', 'ms', 'top'],
        active: ['api2'],
        notes: [{ at: 'api2', text: 'request 256Mi\nlimit 512Mi', tone: 'data', pos: 'bottom' }],
        zones: [{ label: 'namespace taskboard', x: 340, y: 60, w: 270, h: 330 }],
      },
    },
    {
      label: 'Over limit',
      tag: 'tradeoff',
      title: 'Too much CPU vs too much memory',
      body:
        'Going over the limit hurts in two different ways. Too much **CPU**: the pod is **throttled**. It is slowed down, but it keeps running, so TaskBoard just gets laggy. Too much **memory**: the pod is **OOMKilled**. The system stops it on the spot and it restarts. Users may see errors.',
      analogy: 'Too many people talking at the table? The waiter asks you to speak slower (throttling). Too many people sitting at the table? The fire marshal makes the whole group leave and come back in (OOMKilled).',
      deeper:
        '- **CPU** over the limit: the Linux CFS quota pauses the container for the rest of each 100 ms period. Symptom: higher p95 latency, metric `container_cpu_cfs_throttled_periods_total` rising, no restarts.\n- **Memory** over the limit: the kernel OOM killer ends the process. `kubectl get pod` shows `OOMKilled`, exit code **137**, and `RESTARTS` climbs.\n\nFor Node.js, also set `--max-old-space-size` below the memory limit (e.g. ~75%) so V8 collects garbage before the kernel kills it.',
      callout: { kind: 'warn', text: 'Exit code 137 and many restarts? Look at the memory limit first.' },
      scene: {
        hide: ['hpa', 'ms', 'top'],
        active: ['api1', 'api3'],
        packets: [
          { path: ['ing', 'api1'], label: 'slow… throttled', tone: 'data' },
          { path: ['ing', 'api3'], label: 'OOMKilled 137', tone: 'bad', lost: true, delay: 1.2 },
        ],
        notes: [
          { at: 'api1', text: 'CPU at limit:\nslowed down', tone: 'data', pos: 'right' },
          { at: 'api3', text: 'memory over 512Mi:\nkilled, restarts', tone: 'bad', pos: 'right' },
        ],
        zones: [{ label: 'namespace taskboard', x: 340, y: 60, w: 270, h: 330 }],
      },
    },
    {
      label: 'QoS',
      tag: 'concept',
      title: 'Three classes of pod',
      body:
        'Kubernetes sorts pods into three **QoS classes** (quality-of-service groups) from their requests and limits. When a machine runs out of memory, it removes pods in order: **BestEffort** first, then **Burstable** pods using more than they booked. **Guaranteed** pods go last. TaskBoard’s API is Burstable, which is usually fine.',
      analogy: 'Think of airline seats. Standby passengers (BestEffort) are bumped first, then economy passengers with extra bags (Burstable), and first-class ticket holders (Guaranteed) almost never.',
      deeper:
        'The class appears in `kubectl get pod <name> -o jsonpath=\'{.status.qosClass}\'`.\n\nUnder node memory pressure the kubelet evicts by class and by how far usage exceeds requests. Use **Guaranteed** for critical, steady workloads (and pods that need exclusive CPUs with the static CPU manager). Never run production pods as BestEffort.',
      scene: {
        hide: ['hpa', 'ms', 'top', 'usr', 'ing'],
        active: ['api1', 'api2', 'api3'],
        tables: [
          {
            title: 'QoS classes',
            cols: ['Class', 'Rule', 'Evicted'],
            rows: [
              ['Guaranteed', 'requests = limits (CPU + mem)', 'last'],
              ['Burstable', 'some requests set', 'middle'],
              ['BestEffort', 'nothing set', 'first'],
            ],
            hi: [1],
            corner: 'tl',
          },
        ],
        zones: [{ label: 'namespace taskboard', x: 340, y: 60, w: 270, h: 330 }],
      },
    },
    {
      label: 'metrics-server',
      tag: 'technique',
      title: 'metrics-server counts what pods really use',
      body:
        'Requests are a promise. You also need the truth: how much each pod really uses right now. On every machine, the **kubelet** (the node’s helper) measures each container. **metrics-server** collects those numbers from every node and keeps the latest ones. The HPA and the `kubectl top` command both read from it. AKS installs it for you.',
      analogy: 'It’s like a waiter who walks round every table counting plates and glasses, then reports the totals to the manager’s clipboard.',
      deeper:
        'metrics-server scrapes each kubelet’s `/metrics/resource` endpoint (about every 15 s), keeps only the latest values in memory, and serves them through the aggregated **Metrics API** `metrics.k8s.io`. It is **not** a monitoring system: no history, no dashboards, no custom metrics. That is Prometheus’s job (chapter 10). Check it with `kubectl get apiservice v1beta1.metrics.k8s.io` and `kubectl -n kube-system get deploy metrics-server`.',
      scene: {
        active: ['node', 'ms', 'hpa', 'top'],
        hot: ['node-ms', 'ms-hpa', 'ms-top'],
        packets: [
          { path: ['node', 'ms'], label: 'CPU + memory', tone: 'data' },
          { path: ['ms', 'hpa'], label: 'pod CPU', tone: 'ctrl', delay: 1.2 },
          { path: ['ms', 'top'], label: 'usage', tone: 'ok', delay: 1.2 },
        ],
        zones: [{ label: 'AKS cluster', x: 330, y: 55, w: 420, h: 340 }],
      },
    },
    {
      label: 'kubectl top',
      tag: 'example',
      title: 'Reading TaskBoard’s live usage',
      body:
        'Now you can look. `kubectl top pods` lists each TaskBoard pod with the CPU and memory it is using right now. Pod 1 uses 180m of its 250m booking. That’s 72%, just above the HPA’s 70% goal, so the HPA will soon add a pod. Pod 3 uses very little memory.',
      analogy: 'The manager glances at the clipboard: table one is nearly full, table three has plenty of room.',
      deeper:
        '`kubectl top pods -n taskboard` (add `--containers` for per-container, `--sort-by=cpu`) and `kubectl top nodes`.\n\nCPU **utilisation** for the HPA = usage ÷ request: `180m / 250m = 72%`. Note `kubectl top` shows usage, not requests; compare with `kubectl describe node`. For history and percentiles over days, query Prometheus instead, e.g. `rate(container_cpu_usage_seconds_total{namespace="taskboard"}[5m])`.',
      scene: {
        hide: ['usr', 'ing'],
        active: ['top', 'ms'],
        hot: ['ms-top'],
        tables: [
          {
            title: 'kubectl top pods -n taskboard',
            cols: ['Pod', 'CPU', 'Memory'],
            rows: [
              ['taskboard-api-…-x2k', '180m', '210Mi'],
              ['taskboard-api-…-p9d', '150m', '198Mi'],
              ['taskboard-api-…-m4t', '120m', '140Mi'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
        zones: [{ label: 'AKS cluster', x: 330, y: 55, w: 420, h: 340 }],
      },
    },
    {
      label: 'Right-size',
      tag: 'technique',
      title: 'Right-sizing TaskBoard',
      body:
        'Book too much and you pay for empty seats. Book too little and pods get squeezed or killed. **Right-sizing** means setting requests close to what pods normally use on a busy day. You look at real usage over a week, then pick numbers. TaskBoard’s API books 250m and 256Mi. The small web pod books much less.',
      analogy: 'A good restaurant books tables by how many people usually come, not the biggest party it has ever seen, and keeps a little room for surprises.',
      deeper:
        'Rule of thumb: CPU request ≈ p90–p95 of normal usage; memory request ≈ steady working set; memory limit ≈ 1.5–2× request (or equal, for Guaranteed). Get the numbers from Prometheus/Container Insights over 7+ days, or from **VPA recommendations** (next lesson). AKS cost analysis shows idle (requested but unused) capacity.\n\nThe HPA target of 70% is measured against the request, so a too-large request makes the HPA scale late.',
      callout: { kind: 'tip', text: 'Look at a week of real usage before choosing requests. Guessing is how bills grow.' },
      scene: {
        hide: ['usr', 'ing', 'top'],
        active: ['api1', 'api2', 'api3'],
        tables: [
          {
            title: 'TaskBoard sizes',
            cols: ['Workload', 'Requests', 'Limits'],
            rows: [
              ['taskboard-api', '250m / 256Mi', 'mem 512Mi'],
              ['taskboard-web', '50m / 64Mi', 'mem 128Mi'],
              ['notify-service', '100m / 128Mi', 'mem 256Mi'],
            ],
            hi: [0],
            corner: 'bl',
          },
        ],
        zones: [{ label: 'namespace taskboard', x: 340, y: 60, w: 270, h: 330 }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Requests** book CPU and memory. The scheduler and the HPA use them.\n- **Limits** are the ceiling.\n- Too much CPU = **throttled** (slow). Too much memory = **OOMKilled** (restart).\n- **QoS classes** decide who is removed first.\n- **metrics-server** measures real use for `kubectl top` and the HPA.',
      deeper:
        '- Set `requests` on every container; memory limit always, CPU limit optional and generous.\n- HPA utilisation = usage ÷ request; no request → `<unknown>`.\n- Throttling: CFS quota, watch `container_cpu_cfs_throttled_periods_total`. OOM: exit 137.\n- QoS: Guaranteed > Burstable > BestEffort for eviction order.\n- metrics-server = latest values only (`metrics.k8s.io`); Prometheus for history.',
      scene: {
        active: ['api1', 'api2', 'api3', 'ms', 'hpa'],
        hot: ['node-ms', 'ms-hpa'],
        zones: [{ label: 'AKS cluster', x: 330, y: 55, w: 420, h: 340 }],
      },
    },
  ],
  devNotes: [
    'Enforce sizes with a namespace `LimitRange` (defaults) plus an Azure Policy / Gatekeeper rule that rejects pods without requests.',
    'Prefer memory limits with no (or generous) CPU limits for latency-sensitive Node.js APIs; alert on CFS throttling if you do set CPU limits.',
    'Set Node’s heap (`--max-old-space-size`) below the container memory limit so garbage collection runs before the OOM killer.',
    'Use `kubectl top` for a quick look, but size from a week of Prometheus or Container Insights data (p95, not averages).',
    'Re-check requests after big releases: a new library or feature can shift the working set and silently break HPA behaviour.',
  ],
  interview: [
    {
      q: 'What is the difference between resource requests and limits in Kubernetes?',
      a: 'Requests are what the scheduler reserves: a pod is only placed on a node whose allocatable capacity minus existing requests can fit it, and HPA utilisation is computed against requests. Limits are enforced at runtime by the kubelet and kernel: CPU above the limit is throttled via CFS quota, memory above the limit gets the container OOMKilled. Together they also determine the pod’s QoS class.',
    },
    {
      q: 'A pod restarts with exit code 137. Another is slow but never restarts. Explain both.',
      a: 'Exit code 137 (128 + SIGKILL) with reason `OOMKilled` means the container exceeded its memory limit and the kernel killed it; raise the limit, fix a leak, or cap the runtime heap. The slow pod is likely CPU-throttled: it hit its CPU limit, so CFS paused it each period. Check `container_cpu_cfs_throttled_periods_total`, raise or remove the CPU limit, or scale out.',
    },
    {
      q: 'What does metrics-server do, and how is it different from Prometheus?',
      a: 'metrics-server scrapes kubelets for current CPU and memory and exposes them via the `metrics.k8s.io` aggregated API, used by `kubectl top`, the HPA and the VPA. It keeps only the latest sample in memory. Prometheus is a full time-series database: it scrapes arbitrary app and cluster metrics, keeps history, supports PromQL and alerting. Custom-metric autoscaling needs Prometheus plus an adapter.',
    },
    {
      q: 'Explain the three QoS classes and why they matter.',
      a: 'Guaranteed: every container has CPU and memory requests equal to limits. Burstable: at least one request or limit set, but not Guaranteed. BestEffort: nothing set. Under node memory pressure the kubelet evicts BestEffort first, then Burstable pods exceeding their requests, and Guaranteed last. It also affects OOM score. Critical workloads should be Guaranteed or well-sized Burstable, never BestEffort.',
    },
  ],
  pitfalls: [
    'Shipping pods with no requests: the HPA shows `<unknown>` and nodes get overpacked.',
    'Copying a huge request “to be safe”: the cluster looks full while real CPU sits idle, and the HPA scales too late.',
    'Tight CPU limits on an API, causing throttling and p95 spikes even when nodes are quiet.',
    'Treating metrics-server as monitoring; it has no history and no custom metrics.',
  ],
};

/* ───────────────────────── Lesson 2: HPA in depth + VPA (ScalingSim) ───────────────────────── */
const hpaVpa: Lesson = {
  id: 'dv-hpa-vpa',
  title: 'HPA in Depth & VPA',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Tune how fast TaskBoard grows and shrinks, scale on requests per second instead of CPU, and let the VPA suggest better pod sizes.',
  bigIdea: 'The HPA is a restaurant manager who calls in more waiters from a staff list, and the VPA is the supervisor who says each waiter needs a bigger or smaller tray.',
  learn: [
    'The HPA formula and how it combines several metrics',
    'Scale-up and scale-down behaviour and stabilisation windows',
    'Scaling on requests per second with the Prometheus Adapter',
    'External metrics from outside the cluster',
    'VPA modes, and why not to mix VPA Auto with a CPU HPA',
  ],
  visual: { type: 'custom', widget: 'ScalingSim' },
  steps: [
    {
      label: 'Quick review',
      tag: 'problem',
      title: 'The basic HPA is not always enough',
      body:
        'You met the **HPA** (Horizontal Pod Autoscaler) in chapter 9. It keeps `taskboard-api` between 2 and 10 pods at about 70% CPU. But real days are messy. A sudden rush needs pods fast. A short dip shouldn’t remove pods. And sometimes CPU is the wrong thing to watch. This lesson tunes the robot.',
      analogy: 'Imagine a manager who only looks at how sweaty the waiters are. Useful, but it would be better to also count the customers walking in the door.',
      deeper:
        'The HPA controller runs in `kube-controller-manager` every 15 s (`--horizontal-pod-autoscaler-sync-period`). For each HPA it fetches metrics from up to three APIs:\n\n- `metrics.k8s.io`: CPU/memory (metrics-server)\n- `custom.metrics.k8s.io`: per-pod or per-object metrics (Prometheus Adapter, KEDA)\n- `external.metrics.k8s.io`: metrics not tied to a K8s object (queues, cloud services)\n\nTry the slider: at low traffic the HPA sits at `minReplicas: 2`.',
      scene: { rps: 150, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Formula',
      tag: 'concept',
      title: 'The sum behind every decision',
      body:
        'The HPA does one small sum: **pods needed = pods now × (how busy ÷ goal)**, rounded up. Say 4 API pods run at 90% CPU and the goal is 60%. That’s 4 × 90 ÷ 60 = 6 pods. If you give it two goals, like CPU and requests per second, it works out both and picks the bigger number.',
      analogy: 'If 4 waiters are each doing one and a half waiters’ work, you need 6 waiters. If counting customers says 7, you call in 7, the safer answer.',
      deeper:
        '`desiredReplicas = ceil(currentReplicas × currentMetricValue / desiredMetricValue)`\n\n- `ceil(4 × 90 / 60) = 6`\n- A **tolerance** of 10% (ratio within 0.9–1.1) means “do nothing”, which avoids jitter.\n- Pods not yet Ready and pods missing metrics are handled conservatively (treated as 0% on scale-up, 100% on scale-down).\n- With several metrics, the HPA computes each and takes the **maximum**.\n- The result is clamped to `[minReplicas, maxReplicas]`.',
      callout: { kind: 'key', text: 'pods needed = pods now × busy ÷ goal, rounded up.' },
      scene: { rps: 700, minPods: 2, maxPods: 10, targetCpu: 60, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Scale up',
      tag: 'technique',
      title: 'Grow fast when the rush comes',
      body:
        'You can tell the HPA how fast it may grow. TaskBoard’s rule: when busy, it may **double** the pods every minute, with no waiting. A Monday-morning rush then gets help within a minute or two. You set this in a `behavior` section. Drag the slider up and watch pods jump quickly.',
      analogy: 'When a coach of tourists pulls up, the manager doesn’t call one waiter at a time. They phone the whole spare list at once.',
      deeper:
        '```yaml\nbehavior:\n  scaleUp:\n    stabilizationWindowSeconds: 0\n    policies:\n    - { type: Percent, value: 100, periodSeconds: 60 }\n    - { type: Pods, value: 4, periodSeconds: 60 }\n    selectPolicy: Max\n```\n\nThe default scale-up already allows the larger of +100% or +4 pods every 15 s. `selectPolicy: Max` picks the most generous policy; `Min` the most cautious; `Disabled` turns scale-up off. Pods still need a few seconds to start and pass readiness, so fast startup matters too.',
      scene: { rps: 1300, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Scale down',
      tag: 'technique',
      title: 'Shrink slowly, in case it comes back',
      body:
        'Shrinking too fast is risky. Traffic often dips for a minute, then jumps again. So the HPA waits. The **stabilisation window** is a memory of the last 5 minutes. The HPA only shrinks to the highest count it wanted in that time. TaskBoard also removes at most 1 pod a minute.',
      analogy: 'After the lunch rush the manager doesn’t send everyone home the moment the room goes quiet. They wait a few minutes, then let one waiter go at a time.',
      deeper:
        '```yaml\nbehavior:\n  scaleDown:\n    stabilizationWindowSeconds: 300\n    policies:\n    - { type: Pods, value: 1, periodSeconds: 60 }\n```\n\nThe window keeps the **maximum** recommendation seen in the last 300 s (default) and scales to that, so short dips don’t cause **flapping** (up-down-up). Too short a window wastes pods on restarts; too long wastes money after the peak. Watch it live: `kubectl get hpa taskboard-api -n taskboard -w` and `kubectl describe hpa` (events show each decision).',
      callout: { kind: 'tip', text: 'Fast up, slow down. That keeps TaskBoard steady and still saves money.' },
      scene: { rps: 250, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Custom metric',
      tag: 'technique',
      title: 'Scale on requests per second',
      body:
        'CPU is only a hint. What really matters is how many requests each pod handles. TaskBoard’s API already counts its requests in a metric called `http_requests_total`. Prometheus collects it. The **Prometheus Adapter** turns it into a number the HPA can read: **requests per second per pod**. TaskBoard aims for 50 per pod.',
      analogy: 'Instead of checking how tired the waiters look, the manager counts how many customers each waiter is serving, and calls in help at 50 each.',
      deeper:
        'The adapter rule converts the counter into a rate (in its config): `name: { matches: "^(.*)_total$", as: "${1}_per_second" }` with `metricsQuery: sum(rate(<<.Series>>{<<.LabelMatchers>>}[2m])) by (<<.GroupBy>>)`. Then the HPA:\n\n```yaml\nmetrics:\n- type: Pods\n  pods:\n    metric: { name: http_requests_per_second }\n    target: { type: AverageValue, averageValue: "50" }\n```\n\n4 pods averaging 90 RPS → `ceil(4 × 90 / 50) = 8`. The adapter needs a queryable Prometheus (kube-prometheus-stack); with Azure Managed Prometheus, KEDA’s Prometheus scaler is the usual route.',
      scene: { rps: 900, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'External',
      tag: 'concept',
      title: 'External metrics: signals from outside',
      body:
        'Some useful numbers live outside the cluster. How many messages are waiting in TaskBoard’s Service Bus queue? How busy is the front door load balancer? These are **external metrics**. The HPA can read them too, through an adapter. The next lesson’s tool, KEDA, makes this much easier.',
      analogy: 'The manager also listens to the host at the front door: “twenty people are queuing outside”. That’s information from beyond the dining room.',
      deeper:
        '```yaml\nmetrics:\n- type: External\n  external:\n    metric:\n      name: servicebus_queue_messages\n      selector: { matchLabels: { queue: task-events } }\n    target: { type: AverageValue, averageValue: "50" }\n```\n\n`AverageValue` divides the external number by the current replica count. Something must serve `external.metrics.k8s.io`; only one provider can own that API at a time, which is why KEDA (which registers it) and a separate adapter clash. In practice on AKS, use KEDA for external metrics.',
      scene: { rps: 600, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'VPA',
      tag: 'concept',
      title: 'The VPA: right-sized pods',
      body:
        'The HPA changes **how many** pods. The **VPA** (Vertical Pod Autoscaler) changes **how big** each pod is. It watches real use for days, then suggests better CPU and memory requests. It has modes. **Off** only gives advice. **Initial** sets sizes when a pod starts. **Auto** restarts pods to apply new sizes.',
      analogy: 'The supervisor watches the waiters for a week and says: “you always carry six plates, so you need a bigger tray”. Sometimes as advice, sometimes by swapping the tray.',
      deeper:
        'Enable on AKS: `az aks update -g rg-taskboard-prod -n aks-taskboard --enable-vpa`.\n\n```yaml\nkind: VerticalPodAutoscaler\nspec:\n  targetRef: { apiVersion: apps/v1, kind: Deployment, name: taskboard-api }\n  updatePolicy: { updateMode: "Off" }\n```\n\nModes: `Off` (recommend only, see `kubectl describe vpa`), `Initial` (apply at pod creation), `Recreate`/`Auto` (evict and recreate pods; newer versions can resize in place where supported). TaskBoard runs `Off` and copies the target into the Helm values.',
      scene: { rps: 400, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Don’t mix',
      tag: 'tradeoff',
      title: 'VPA Auto + CPU HPA = a tug of war',
      body:
        'Don’t let both robots steer on CPU. When pods get busy, the HPA adds pods. At the same moment the VPA makes each pod bigger. Bigger pods look less busy, so the HPA removes some. Then they look busy again. The two fight. Use the VPA in **Off** mode, or let the HPA scale on requests per second instead.',
      analogy: 'One supervisor hires more waiters while another hands out bigger trays. Each change confuses the other, and the staff list keeps flipping.',
      deeper:
        'The HPA’s CPU % = usage ÷ request. If the VPA raises the request, utilisation drops and the HPA scales in; the VPA then sees higher per-pod usage and raises requests again: an unstable feedback loop. Safe combinations:\n\n- HPA on CPU + VPA in `Off` (recommendations only).\n- HPA on a custom/external metric (RPS, queue length) + VPA managing CPU/memory.\n- VPA `controlledResources: [memory]` only, HPA on CPU.',
      callout: { kind: 'warn', text: 'Never combine VPA Auto and a CPU-based HPA on the same Deployment.' },
      scene: { rps: 1000, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **HPA sum**: pods now × busy ÷ goal, rounded up. Several goals? Take the biggest.\n- **behavior**: grow fast, shrink slowly with a stabilisation window.\n- **Prometheus Adapter**: scale on requests per second.\n- **External metrics**: signals from outside, best through KEDA.\n- **VPA** sizes pods; keep it in Off mode next to a CPU HPA.',
      deeper:
        '- `ceil(current × metric / target)`, 10% tolerance, max across metrics, clamped to min/max.\n- `behavior.scaleUp` / `scaleDown`: policies (Pods/Percent per period), `selectPolicy`, `stabilizationWindowSeconds` (down default 300).\n- Metrics APIs: `metrics.k8s.io`, `custom.metrics.k8s.io`, `external.metrics.k8s.io`.\n- VPA modes Off / Initial / Recreate / Auto; don’t fight the HPA on the same resource.',
      scene: { rps: 500, minPods: 2, maxPods: 10, targetCpu: 70, nodes: 3, podsPerNode: 4 },
    },
  ],
  devNotes: [
    'Add a `behavior` block to every production HPA; defaults are fine for many apps, but explicit values document intent and survive upgrades.',
    'Prefer a request-rate or latency-related metric for web APIs; CPU is a proxy and drifts as code changes.',
    'Run the VPA in `Off` mode cluster-wide and review its recommendations monthly to tune Helm `resources` values.',
    'Make pods start fast (small images, lazy connections, quick readiness) so scale-up actually helps within the window.',
    'Debug with `kubectl describe hpa`: the conditions `AbleToScale`, `ScalingActive` and `ScalingLimited` tell you why it did or didn’t act.',
  ],
  interview: [
    {
      q: 'Walk through the HPA algorithm with an example.',
      a: 'Every 15 s the controller reads the metric, computes `ceil(current × currentValue / target)` and clamps to min/max. Four pods at 90% CPU with a 60% target gives `ceil(4 × 1.5) = 6`. If the ratio is within the 10% tolerance it does nothing. With multiple metrics it takes the largest result. Then `behavior` policies and the stabilisation window limit how far it moves in one period.',
    },
    {
      q: 'How would you autoscale an API on requests per second?',
      a: 'Expose a counter such as `http_requests_total` via `/metrics`, scrape it with Prometheus (ServiceMonitor), and install the Prometheus Adapter with a rule converting it to a per-pod rate (`http_requests_per_second`) on `custom.metrics.k8s.io`. Then add a `type: Pods` metric with `AverageValue: 50` to the HPA. Alternatively use KEDA’s Prometheus scaler with a PromQL query, which also works with Azure Managed Prometheus.',
    },
    {
      q: 'What is the stabilisation window and why does it exist?',
      a: 'It is a look-back period during which the HPA remembers its recommendations and, for scale-down, uses the highest one (default 300 s). This prevents flapping when a metric briefly dips. Scale-up defaults to 0 s so it reacts immediately. You tune both in `spec.behavior`, often adding rate policies like “remove at most one pod per minute”.',
    },
    {
      q: 'Can you use the VPA and HPA together?',
      a: 'Not on the same resource metric in automatic mode. HPA CPU utilisation is relative to requests, and the VPA changes requests, so they create a feedback loop. Safe patterns: VPA in `Off` mode for recommendations alongside a CPU HPA; HPA on custom/external metrics while VPA manages CPU and memory; or VPA limited to memory while HPA uses CPU.',
    },
  ],
  pitfalls: [
    'Scale-down stabilisation set to 0 s, so the API flaps up and down every minute.',
    'Installing the Prometheus Adapter and KEDA together and both trying to own `external.metrics.k8s.io`.',
    'Running VPA in Auto mode next to a CPU HPA on the same Deployment.',
    'A `maxReplicas` lower than the real peak, so the HPA shows `ScalingLimited` while users wait.',
  ],
};

/* ───────────────────────── Lesson 3: KEDA (topology) ───────────────────────── */
const keda: Lesson = {
  id: 'dv-keda',
  title: 'Event-Driven Autoscaling with KEDA',
  minutes: 13,
  level: 'Intermediate',
  summary: 'KEDA scales TaskBoard’s `notify-service` on how many messages are waiting, all the way down to zero when there is nothing to do.',
  bigIdea: 'KEDA is like a restaurant that counts the order tickets on the kitchen rail: more tickets, more cooks; no tickets, the kitchen goes dark until the next order arrives.',
  learn: [
    'Why queue workers need a different scaling signal than CPU',
    'What a ScaledObject and a scaler are',
    'Scaling `notify-service` on the `task-events` queue, including to zero',
    'How KEDA drives an HPA under the hood',
    'ScaledJob for batch work, plus Prometheus and cron scalers',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'tasks', kind: 'pod', x: 90, y: 120, label: 'tasks-service', sub: 'publishes events', info: 'When a task is completed, tasks-service sends a “task completed” message to the task-events queue.' },
      { id: 'sb', kind: 'queue', x: 260, y: 120, label: 'Service Bus', sub: 'queue task-events', info: 'Azure Service Bus queue holding “send an email” work for notify-service.' },
      { id: 'keda', kind: 'k8s', x: 430, y: 120, label: 'KEDA', sub: 'operator + metrics', info: 'The KEDA operator and metrics server, installed by the AKS KEDA add-on in kube-system.' },
      { id: 'hpa', kind: 'k8s', x: 600, y: 120, label: 'HPA', sub: 'keda-hpa-notify-service', info: 'An HPA created and owned by KEDA. It handles 1 ↔ N scaling using KEDA’s external metric.' },
      { id: 'cron', kind: 'clock', x: 90, y: 300, label: 'Cron', sub: 'Mon 08:30', info: 'A cron scaler can pre-scale before known busy times.' },
      { id: 'prom', kind: 'monitor', x: 260, y: 300, label: 'Prometheus', sub: 'PromQL', info: 'A Prometheus scaler runs a PromQL query, e.g. requests per second on taskboard-api.' },
      { id: 'job', kind: 'container', x: 430, y: 330, label: 'ScaledJob', sub: 'digest-builder', info: 'A ScaledJob starts one Kubernetes Job per batch of messages, for run-to-completion work.' },
      { id: 'notify', kind: 'pod', x: 620, y: 300, label: 'notify-service', sub: '0–20 replicas', info: 'Reads task-events and sends emails. Scaled by KEDA from 0 to 20 replicas.' },
    ],
    links: [
      { from: 'tasks', to: 'sb', label: 'event' },
      { from: 'sb', to: 'keda', label: 'length?', dashed: true },
      { from: 'keda', to: 'hpa', label: 'external metric' },
      { from: 'hpa', to: 'notify', label: 'replicas' },
      { from: 'sb', to: 'notify', label: 'messages' },
      { from: 'cron', to: 'keda', dashed: true },
      { from: 'prom', to: 'keda', dashed: true },
      { from: 'keda', to: 'job', label: 'Jobs' },
      { from: 'keda', to: 'notify', label: '0 ↔ 1', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Wrong signal',
      tag: 'problem',
      title: 'The emails pile up, but CPU looks calm',
      body:
        'When you tick off a task, TaskBoard sends a message into the `task-events` **queue** (a waiting line of jobs). `notify-service` picks messages up and sends emails. On a busy morning, 5,000 messages wait. But the worker mostly waits for the email server, so its CPU stays low. A CPU-based HPA sees nothing wrong. The line keeps growing.',
      analogy: 'Imagine a kitchen where the cooks look relaxed because they are waiting for the oven, while 50 order tickets hang on the rail. Looking at the cooks tells you nothing.',
      deeper:
        'I/O-bound consumers (email, HTTP calls, database writes) don’t burn CPU in proportion to backlog. The right signal is **queue depth** or **message age**. Also, the HPA alone can’t scale to **zero**: with 0 pods there is no CPU metric, so it can’t tell when to wake up.\n\nCheck the backlog: `az servicebus queue show -g rg-taskboard-prod --namespace-name <ns> -n task-events --query countDetails.activeMessageCount`.',
      scene: {
        hide: ['keda', 'hpa', 'cron', 'prom', 'job'],
        active: ['sb'],
        packets: [
          { path: ['tasks', 'sb'], label: 'task completed', tone: 'data' },
          { path: ['tasks', 'sb'], label: 'task completed', tone: 'data', delay: 0.6 },
          { path: ['sb', 'notify'], label: 'email', tone: 'req', delay: 1.4 },
        ],
        notes: [
          { at: 'sb', text: '5,000 waiting!', tone: 'bad', pos: 'bottom' },
          { at: 'notify', text: 'CPU 8%: HPA\nsees nothing', tone: 'data', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'KEDA',
      tag: 'concept',
      title: 'Meet KEDA',
      body:
        '**KEDA** (Kubernetes Event-Driven Autoscaling) is a small helper that scales pods on **events**: messages in a queue, a number from Prometheus, or the time of day. On AKS it is an **add-on**: Microsoft installs and updates it for you with one command. It runs inside the cluster and watches the things you point it at.',
      analogy: 'KEDA is the kitchen manager who counts the tickets on the rail, instead of watching the cooks’ faces.',
      deeper:
        'Enable: `az aks update -g rg-taskboard-prod -n aks-taskboard --enable-keda` (check with `kubectl get pods -n kube-system | grep keda`).\n\nKEDA is a CNCF graduated project with two main parts: the **operator** (watches your KEDA objects, activates/deactivates workloads) and a **metrics server** that serves `external.metrics.k8s.io` to the HPA. It brings 60+ **scalers**: Azure Service Bus, Event Hubs, Storage Queues, Kafka, RabbitMQ, Prometheus, cron, PostgreSQL and more.',
      scene: {
        hide: ['cron', 'prom', 'job', 'hpa'],
        active: ['keda'],
        hot: ['sb-keda'],
        packets: [{ path: ['sb', 'keda'], label: 'how many?', tone: 'ctrl' }],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
    {
      label: 'ScaledObject',
      tag: 'technique',
      title: 'A ScaledObject tells KEDA what to do',
      body:
        'You describe the rule in a **ScaledObject** (a small settings file). It says: scale `notify-service`, from **0 up to 20** pods, using the `task-events` queue, and aim for **50 messages per pod**. KEDA reads the file and does the rest. The file lives in TaskBoard’s Helm chart, next to the Deployment.',
      analogy: 'It’s like a note pinned in the kitchen: “One cook per 50 tickets. Never more than 20 cooks. No tickets? Lights off.”',
      deeper:
        '```yaml\napiVersion: keda.sh/v1alpha1\nkind: ScaledObject\nmetadata: { name: notify-service, namespace: taskboard }\nspec:\n  scaleTargetRef: { name: notify-service }\n  minReplicaCount: 0\n  maxReplicaCount: 20\n  triggers:\n  - type: azure-servicebus\n    metadata: { queueName: task-events, messageCount: "50" }\n    authenticationRef: { name: sb-workload-identity }\n```\n\nThe `TriggerAuthentication` `sb-workload-identity` uses `podIdentity: { provider: azure-workload }`, so no connection string is stored.',
      scene: {
        hide: ['cron', 'prom', 'job'],
        active: ['keda', 'notify'],
        notes: [{ at: 'keda', text: '0–20 pods\n50 msgs per pod', tone: 'ctrl', pos: 'top' }],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
    {
      label: 'Queue grows',
      tag: 'example',
      title: 'Monday morning: the queue grows',
      body:
        'At 9 am, 1,000 messages are waiting. KEDA divides: 1,000 ÷ 50 = **20** pods. `notify-service` grows to 20 workers, and they empty the line in a couple of minutes. As the line shrinks, the pods are slowly removed again. Nobody had to watch it.',
      analogy: 'Twenty tickets per cook is too many, so the manager calls in more cooks. When the rail is nearly empty, they go home one by one.',
      deeper:
        'KEDA polls the scaler every `pollingInterval` (default 30 s) and exposes the queue length as an external metric. The HPA uses `AverageValue` = `messageCount`, so `desired = ceil(1000 / 50) = 20`, capped at `maxReplicaCount`. Scale-down follows the HPA’s stabilisation window; you can tune it in the ScaledObject under `advanced.horizontalPodAutoscalerConfig.behavior`. Watch: `kubectl get scaledobject,hpa -n taskboard`.',
      scene: {
        hide: ['cron', 'prom', 'job'],
        active: ['sb', 'keda', 'hpa', 'notify'],
        hot: ['sb-keda', 'keda-hpa', 'hpa-notify'],
        packets: [
          { path: ['sb', 'keda'], label: '1,000 msgs', tone: 'data' },
          { path: ['keda', 'hpa'], label: 'metric 1000', tone: 'ctrl', delay: 1.1 },
          { path: ['hpa', 'notify'], label: '20 replicas', tone: 'ok', delay: 2.2 },
        ],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
    {
      label: 'To zero',
      tag: 'concept',
      title: 'Scale to zero when it’s quiet',
      body:
        'At 3 am nobody ticks off tasks. The queue is empty. KEDA scales `notify-service` all the way to **zero** pods. That saves money and machine space. When the first message arrives, KEDA wakes it back up to one pod. The first email waits a few extra seconds, which is fine for email.',
      analogy: 'When the last order is served, the kitchen turns its lights off. The moment a new ticket arrives, one cook switches the lights on.',
      deeper:
        'Scaling 0 ↔ 1 is done by the **KEDA operator** itself (the “activation” phase); the HPA only handles 1 ↔ N, since an HPA can’t have 0 replicas. Tune with `activationMessageCount` (wake only above N messages) and `cooldownPeriod` (default 300 s of inactivity before going to 0).\n\nScale to zero suits async workers. Avoid it for user-facing APIs: cold starts (image pull, app boot) add seconds of latency.',
      callout: { kind: 'key', text: 'Plain HPA: never below 1 pod. KEDA: can go to 0 and wake up again.' },
      scene: {
        hide: ['cron', 'prom', 'job'],
        active: ['keda', 'notify'],
        hot: ['keda-notify'],
        dim: ['hpa'],
        packets: [{ path: ['tasks', 'sb', 'keda', 'notify'], label: '1st msg → wake', tone: 'ok' }],
        notes: [{ at: 'notify', text: '0 pods at 3 am\nwakes to 1', tone: 'ok', pos: 'bottom' }],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
    {
      label: 'Under the hood',
      tag: 'concept',
      title: 'KEDA drives an ordinary HPA',
      body:
        'KEDA does not replace the HPA. It **creates** one for you, named `keda-hpa-notify-service`. KEDA turns the queue length into a number. The HPA reads that number and does its usual sum. KEDA only steps in itself to go from zero to one, and back. So everything you learned about the HPA still applies.',
      analogy: 'The kitchen manager counts tickets and writes the number on a board. The usual staff manager reads the board and calls the cooks.',
      deeper:
        '`kubectl get hpa -n taskboard` shows `keda-hpa-notify-service` with `TARGETS 1000/50 (avg)`. Don’t create your own HPA for the same Deployment, or the two will fight.\n\nYou can mix triggers in one ScaledObject (e.g. Service Bus + CPU); the HPA takes the maximum. Pause scaling during maintenance with the annotation `autoscaling.keda.sh/paused-replicas: "2"`. Troubleshoot with `kubectl describe scaledobject notify-service -n taskboard` and the operator logs.',
      scene: {
        hide: ['cron', 'prom', 'job'],
        active: ['keda', 'hpa'],
        hot: ['keda-hpa'],
        packets: [{ path: ['keda', 'hpa', 'notify'], label: 'external metric', tone: 'ctrl' }],
        notes: [{ at: 'hpa', text: 'created by KEDA\nhandles 1 ↔ 20', tone: 'ctrl', pos: 'bottom' }],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
    {
      label: 'Scalers',
      tag: 'technique',
      title: 'Other scalers: Prometheus and cron',
      body:
        'A **scaler** is KEDA’s plug for one kind of signal. Besides Service Bus, TaskBoard uses two more. A **Prometheus** scaler can grow `taskboard-api` on requests per second. A **cron** scaler adds pods every Monday at 8:30, before the rush even starts. Each one is just another trigger in a ScaledObject.',
      analogy: 'The manager can count tickets, listen to the till’s beeps, or simply read the calendar: “Monday lunch is always busy, bring two extra cooks.”',
      deeper:
        '```yaml\ntriggers:\n- type: prometheus\n  metadata:\n    serverAddress: http://kube-prometheus-stack-prometheus.monitoring:9090\n    query: sum(rate(http_requests_total{namespace="taskboard"}[2m]))\n    threshold: "50"\n- type: cron\n  metadata: { timezone: Asia/Kolkata, start: 30 8 * * 1, end: 30 11 * * 1, desiredReplicas: "6" }\n```\n\nFor Azure Managed Prometheus, point `serverAddress` at the Azure Monitor workspace query endpoint and authenticate with workload identity.',
      scene: {
        hide: ['hpa', 'job'],
        active: ['cron', 'prom', 'keda'],
        hot: ['cron-keda', 'prom-keda'],
        tables: [
          {
            title: 'KEDA scalers for TaskBoard',
            cols: ['Scaler', 'Signal', 'Used for'],
            rows: [
              ['azure-servicebus', 'queue length', 'notify-service'],
              ['prometheus', 'PromQL result', 'taskboard-api RPS'],
              ['cron', 'time window', 'Monday pre-scale'],
              ['cpu / memory', 'pod usage', 'mixed triggers'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'ScaledJob',
      tag: 'technique',
      title: 'ScaledJob for batch work',
      body:
        'Some work starts, finishes and stops, like building a weekly summary email for every user. For that, KEDA has **ScaledJob**. Instead of keeping workers running, it starts one **Job** (a task that runs to the end) per batch of messages. Long jobs are never cut off halfway by scale-down.',
      analogy: 'Instead of keeping cooks on shift, the manager hires one caterer per big order. Each caterer finishes their order and goes home.',
      deeper:
        '```yaml\nkind: ScaledJob\nspec:\n  jobTargetRef:\n    template: { spec: { containers: [{ name: digest, image: taskboardacr.azurecr.io/digest-builder:v1.4.0 }] } }\n  maxReplicaCount: 10\n  scalingStrategy: { strategy: accurate }\n  triggers:\n  - type: azure-servicebus\n    metadata: { queueName: digest-requests, messageCount: "1" }\n```\n\nEach Job should take one message, process it and exit. Pair it with a **spot** node pool (next lesson) for cheap batch capacity.',
      callout: { kind: 'tip', text: 'Long-running or run-once work? ScaledJob. Always-on consumer? ScaledObject.' },
      scene: {
        hide: ['cron', 'prom'],
        active: ['keda', 'job'],
        hot: ['keda-job'],
        packets: [{ path: ['keda', 'job'], label: 'Job ×3', tone: 'ok' }],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Queue workers need **queue length**, not CPU.\n- **KEDA** is an AKS add-on that scales on events.\n- A **ScaledObject** scales `notify-service` 0–20 on `task-events`.\n- KEDA handles **0 ↔ 1**; its HPA handles **1 ↔ N**.\n- **ScaledJob** runs batch work. Prometheus and cron scalers add more signals.',
      deeper:
        '- `az aks update --enable-keda`; CRDs `ScaledObject`, `ScaledJob`, `TriggerAuthentication`.\n- Auth via workload identity (`provider: azure-workload`), no connection strings.\n- `pollingInterval` 30 s, `cooldownPeriod` 300 s, `activation*` thresholds.\n- One autoscaler per workload: don’t add your own HPA next to a ScaledObject.\n- Scale to zero for async workers, not user-facing APIs.',
      scene: {
        active: ['sb', 'keda', 'hpa', 'notify', 'job'],
        hot: ['sb-keda', 'keda-hpa', 'hpa-notify'],
        zones: [{ label: 'AKS cluster', x: 360, y: 60, w: 380, h: 330 }],
      },
    },
  ],
  devNotes: [
    'Make queue consumers idempotent and handle `SIGTERM` by finishing (or abandoning) the current message, since KEDA scale-down stops pods mid-stream.',
    'Use `TriggerAuthentication` with workload identity; grant the identity only the Service Bus “Data Receiver” role on the namespace.',
    'Set `maxReplicaCount` with the downstream in mind: 20 email workers may exceed your email provider’s rate limit.',
    'Use a dead-letter queue alert alongside KEDA; scaling doesn’t help with poison messages that fail every time.',
    'Prefer the AKS add-on over a self-installed Helm chart: Microsoft keeps it patched and compatible with the cluster version.',
  ],
  interview: [
    {
      q: 'How does KEDA relate to the Horizontal Pod Autoscaler?',
      a: 'KEDA builds on the HPA. For each ScaledObject it creates an HPA and serves the trigger values via `external.metrics.k8s.io`. The HPA performs normal 1 ↔ N scaling. KEDA’s operator handles activation, scaling from 0 to 1 and back to 0 after the cooldown, which an HPA alone cannot do. You should not attach another HPA to the same workload.',
    },
    {
      q: 'Why would you scale a queue consumer on queue length rather than CPU?',
      a: 'Consumers are often I/O-bound: they wait on email providers, databases or HTTP calls, so CPU stays low even with a large backlog. Queue depth (or oldest-message age) directly represents pending work and SLA risk. It also allows scale to zero, since an empty queue is a clear signal to stop, and a new message a clear signal to start.',
    },
    {
      q: 'ScaledObject vs ScaledJob: when do you use each?',
      a: 'A ScaledObject scales a long-running Deployment or StatefulSet; pods continuously consume messages and may be stopped during scale-down. A ScaledJob creates Kubernetes Jobs per event or batch; each runs to completion and exits, so long tasks aren’t interrupted by scale-in. Use ScaledJob for heavy, variable-duration batch work such as report generation or video processing.',
    },
  ],
  pitfalls: [
    'Creating a separate HPA for a Deployment that also has a ScaledObject; the two fight over replicas.',
    'Scaling a user-facing API to zero and surprising the first user with a multi-second cold start.',
    'Storing the Service Bus connection string in a Secret instead of using workload identity.',
    'Forgetting `maxReplicaCount`, letting a flood of messages overwhelm the database or email provider.',
  ],
};

/* ───────────────────────── Lesson 4: Node autoscaling (topology) ───────────────────────── */
const nodeScaling: Lesson = {
  id: 'dv-node-autoscaling',
  title: 'Node Autoscaling on AKS',
  minutes: 14,
  level: 'Intermediate',
  summary: 'When pods run out of room, AKS adds servers: the cluster autoscaler grows node pools, Node Auto-Provisioning picks VM sizes, and spot pools and placeholders keep it cheap and quick.',
  bigIdea: 'Node autoscaling is like a restaurant that opens extra dining rooms when every table is full, rents cheap pop-up tents for casual guests, and keeps a reserved table ready for the next rush.',
  learn: [
    'How the cluster autoscaler grows and shrinks AKS node pools',
    'Scale-down delays and what blocks a node from being removed',
    'Node Auto-Provisioning (Karpenter-based) choosing VM sizes',
    'Spot node pools for cheap batch work',
    'Overprovisioning placeholders and PodDisruptionBudgets',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pend', kind: 'pod', x: 90, y: 200, label: 'Pending pods', sub: 'no room', info: 'Pods the scheduler can’t place because no node has enough free requested capacity.' },
      { id: 'ca', kind: 'k8s', x: 250, y: 110, label: 'Cluster Autoscaler', sub: 'userpool 2–5', info: 'Managed by AKS. Grows or shrinks the user node pool’s VM Scale Set between its min and max.' },
      { id: 'nap', kind: 'k8s', x: 250, y: 310, label: 'Node Auto-Prov.', sub: 'Karpenter-based', info: 'AKS Node Auto-Provisioning picks a VM size that fits the pending pods and creates nodes directly.' },
      { id: 'n1', kind: 'vm', x: 450, y: 110, label: 'node 1', sub: 'D4s_v5', info: 'User pool node running taskboard-api and taskboard-web pods.' },
      { id: 'n2', kind: 'vm', x: 580, y: 110, label: 'node 2', sub: 'D4s_v5', info: 'Second user pool node.' },
      { id: 'n3', kind: 'vm', x: 710, y: 110, label: 'node 3', sub: 'new', info: 'Added by the cluster autoscaler for the pending pods.' },
      { id: 'spot', kind: 'vm', x: 450, y: 310, label: 'spot pool', sub: 'batch · 0–5', info: 'Spot VMs are much cheaper but Azure can evict them at short notice. Used for ScaledJobs.' },
      { id: 'napn', kind: 'vm', x: 580, y: 310, label: 'NAP node', sub: 'size chosen', info: 'A node whose VM size Node Auto-Provisioning picked to fit the waiting pods.' },
      { id: 'ph', kind: 'pod', x: 710, y: 310, label: 'placeholder', sub: 'priority -10', info: 'A low-priority pause pod that only holds space. Real pods push it out instantly.' },
    ],
    links: [
      { from: 'pend', to: 'ca' },
      { from: 'pend', to: 'nap' },
      { from: 'ca', to: 'n1' },
      { from: 'n1', to: 'n2' },
      { from: 'n2', to: 'n3' },
      { from: 'ca', to: 'spot', dashed: true },
      { from: 'nap', to: 'napn', label: 'creates' },
      { from: 'n3', to: 'ph', dashed: true },
    ],
  },
  steps: [
    {
      label: 'No room',
      tag: 'problem',
      title: 'More pods, but nowhere to put them',
      body:
        'The HPA asked for more `taskboard-api` pods. Great. But each **node** (a virtual machine that runs pods) is already full of bookings. The new pods sit in **Pending**: waiting, not running. Adding pods is not enough. TaskBoard needs more **servers**, and it needs them without anyone clicking buttons at 9 am.',
      analogy: 'You called in extra waiters, but every table in the room is taken. The new waiters stand at the door with nothing to do.',
      deeper:
        'A pod is unschedulable when no node satisfies its requests, node selectors, taints/tolerations, affinity or topology-spread rules. You’ll see `FailedScheduling: 0/2 nodes are available: 2 Insufficient cpu` in `kubectl describe pod`.\n\nNode autoscalers react to these **unschedulable pods**, not to node CPU usage. That’s why correct requests (lesson 1) matter here too.',
      scene: {
        hide: ['ca', 'nap', 'n3', 'spot', 'napn', 'ph'],
        active: ['pend'],
        notes: [
          { at: 'pend', text: '0/2 nodes available:\nInsufficient cpu', tone: 'bad', pos: 'bottom' },
          { at: 'n2', text: 'full', tone: 'bad', pos: 'right' },
        ],
        zones: [{ label: 'userpool · VMSS', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'Autoscaler',
      tag: 'technique',
      title: 'The cluster autoscaler adds a node',
      body:
        'The **cluster autoscaler** checks for Pending pods every few seconds. It asks: “if I add one more node, would they fit?” If yes, it tells Azure to grow TaskBoard’s user node pool. A new machine starts and joins in a minute or two. The pool has a **minimum of 2** and a **maximum of 5**, so costs can’t run away.',
      analogy: 'The manager sees guests waiting and opens the spare dining room next door. The rules say never fewer than two rooms, never more than five.',
      deeper:
        'On AKS it is managed per node pool: `az aks nodepool update -g rg-taskboard-prod --cluster-name aks-taskboard -n userpool --enable-cluster-autoscaler --min-count 2 --max-count 5`.\n\nIt simulates scheduling against the pool’s node template, then raises the **VMSS** capacity. Tune cluster-wide via `--cluster-autoscaler-profile`, e.g. `scan-interval=10s`, `expander=least-waste` (choose the pool that wastes least), `max-node-provision-time=15m`. Check status: `kubectl get configmap cluster-autoscaler-status -n kube-system -o yaml`.',
      scene: {
        hide: ['nap', 'spot', 'napn', 'ph'],
        active: ['ca', 'n3'],
        hot: ['pend-ca', 'ca-n1'],
        packets: [
          { path: ['pend', 'ca'], label: 'unschedulable', tone: 'bad' },
          { path: ['ca', 'n1', 'n2', 'n3'], label: '+1 node', tone: 'ok', delay: 1.2 },
        ],
        zones: [{ label: 'userpool · VMSS (2–5)', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'Scale down',
      tag: 'concept',
      title: 'Removing nodes, carefully',
      body:
        'At night, nodes sit half empty. The autoscaler waits until a node has been barely used for about **10 minutes**. Then it checks that its pods can move somewhere else. It moves them, and removes the machine. Some pods block this: ones storing files on the node, or ones protected by a rule that says “keep enough copies running”.',
      analogy: 'After dinner the manager waits a while, moves the last few guests to the main room, then closes the spare room for the night.',
      deeper:
        'A node is a scale-down candidate when its requested CPU and memory stay below `scale-down-utilization-threshold` (default 0.5) for `scale-down-unneeded-time` (10m). After any scale-up it waits `scale-down-delay-after-add` (10m).\n\nBlockers: pods with local storage (`emptyDir`) unless allowed, pods without a controller, a **PDB** that would be violated, or the annotation `cluster-autoscaler.kubernetes.io/safe-to-evict: "false"`. The system pool never shrinks below its own min.',
      scene: {
        hide: ['nap', 'spot', 'napn', 'ph', 'pend'],
        active: ['n3'],
        dim: ['n3'],
        notes: [{ at: 'n3', text: 'under 50% for 10 min\n→ drain, remove', tone: 'data', pos: 'bottom' }],
        zones: [{ label: 'userpool · VMSS (2–5)', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'NAP',
      tag: 'technique',
      title: 'Node Auto-Provisioning picks the size',
      body:
        'The cluster autoscaler can only add more of the **same** machine size. **Node Auto-Provisioning** (NAP) is smarter. It looks at the waiting pods and chooses a machine size that fits them well: small, large, memory-heavy, even spot. It is built on **Karpenter**, an open-source tool. You describe the rules; it picks the machines.',
      analogy: 'Instead of always opening another identical dining room, the manager looks at the waiting group and books exactly the right-sized room: a booth for two, or a hall for forty.',
      deeper:
        'Enable: `az aks update -g rg-taskboard-prod -n aks-taskboard --node-provisioning-mode Auto` (needs Azure CNI Overlay powered by Cilium). You then describe capacity with Karpenter CRDs: a `NodePool` (allowed VM families, `capacity-type` spot/on-demand, limits, disruption policy) and an `AKSNodeClass` (image, OS disk).\n\nNAP **consolidates**: it replaces underused nodes with fewer or cheaper ones. Normally you choose NAP or the cluster autoscaler for a cluster, not both.',
      scene: {
        hide: ['ca', 'spot', 'ph'],
        active: ['nap', 'napn'],
        hot: ['pend-nap', 'nap-napn'],
        packets: [
          { path: ['pend', 'nap'], label: '6 pods · 3 CPU', tone: 'bad' },
          { path: ['nap', 'napn'], label: 'D8s_v5', tone: 'ok', delay: 1.2 },
        ],
        zones: [{ label: 'NAP NodePool', x: 520, y: 250, w: 120, h: 130, tone: 'ctrl' }],
      },
    },
    {
      label: 'Spot',
      tag: 'tradeoff',
      title: 'Spot nodes: cheap, but can vanish',
      body:
        '**Spot** machines are Azure’s spare capacity, sold at a big discount. The catch: Azure can take them back with about 30 seconds’ warning. So they suit work that can restart, like TaskBoard’s weekly summary jobs. They never run the API or the database. A **taint** (a “keep out” sign on the node) keeps other pods off.',
      analogy: 'It’s like a cheap pop-up tent outside the restaurant. Great for a casual crowd, but if the council needs the space back, everyone moves inside quickly.',
      deeper:
        '`az aks nodepool add -g rg-taskboard-prod --cluster-name aks-taskboard -n spotpool --priority Spot --eviction-policy Delete --spot-max-price -1 --enable-cluster-autoscaler --min-count 0 --max-count 5`\n\nAKS adds the taint `kubernetes.azure.com/scalesetpriority=spot:NoSchedule`. Only pods with a matching toleration (the `digest-builder` ScaledJob) land there. Spot can’t be used for the system pool. Design for eviction: checkpoints, idempotent work, Jobs that retry.',
      callout: { kind: 'warn', text: 'Spot nodes can disappear at any time. Never put the only copy of anything important on them.' },
      scene: {
        hide: ['nap', 'napn', 'ph'],
        active: ['spot'],
        hot: ['ca-spot'],
        notes: [{ at: 'spot', text: 'up to ~90% cheaper\ncan be evicted', tone: 'data', pos: 'bottom' }],
        zones: [
          { label: 'userpool · VMSS (2–5)', x: 400, y: 55, w: 340, h: 110, tone: 'req' },
          { label: 'spotpool (0–5)', x: 390, y: 250, w: 120, h: 130, tone: 'data' },
        ],
      },
    },
    {
      label: 'Headroom',
      tag: 'technique',
      title: 'Placeholder pods keep a table ready',
      body:
        'A new node takes a minute or two. In a sudden rush, users feel that wait. A trick fixes it: run some **placeholder pods**. They do nothing but hold space, and they have the lowest **priority**. When real TaskBoard pods need room, the placeholders are pushed out instantly. Then *they* become Pending, and the autoscaler adds a node in the background.',
      analogy: 'It’s like reserving a table with a “reserved” card. When a real guest arrives, you remove the card and seat them at once, then set up another reserved table.',
      deeper:
        '```yaml\nkind: PriorityClass\nmetadata: { name: overprovisioning }\nvalue: -10\n---\nkind: Deployment   # placeholder\nspec:\n  replicas: 2\n  template: { spec: {\n    priorityClassName: overprovisioning,\n    containers: [{ name: pause, image: registry.k8s.io/pause:3.9,\n      resources: { requests: { cpu: "1", memory: 2Gi } } }] } }\n```\n\nThe scheduler **preempts** the placeholders for normal-priority pods. Size the headroom to roughly one scale-up step of the HPA.',
      scene: {
        hide: ['nap', 'napn', 'spot'],
        active: ['ph', 'n3'],
        hot: ['n3-ph'],
        packets: [{ path: ['ph', 'n3'], label: 'evicted → room!', tone: 'ok' }],
        notes: [{ at: 'ph', text: 'holds 1 CPU\nreal pods win', tone: 'ctrl', pos: 'left' }],
        zones: [{ label: 'userpool · VMSS (2–5)', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'PDB',
      tag: 'technique',
      title: 'PodDisruptionBudgets keep enough running',
      body:
        'When a node is removed or upgraded, its pods must move. If all three API pods sat on that node, TaskBoard would go down. A **PodDisruptionBudget** (PDB) is a promise: “always keep at least **2** API pods running”. The autoscaler and AKS upgrades respect it. They move pods one at a time and wait until the new one is ready.',
      analogy: 'The manager’s rule: never move more than one waiter between rooms at once. At least two must always be on the floor serving.',
      deeper:
        '```yaml\napiVersion: policy/v1\nkind: PodDisruptionBudget\nmetadata: { name: taskboard-api-pdb, namespace: taskboard }\nspec:\n  minAvailable: 2\n  selector: { matchLabels: { app: taskboard-api } }\n```\n\nPDBs cover **voluntary** disruptions (drain, scale-down, upgrade), not crashes. With 3 replicas and `minAvailable: 2`, one pod may be evicted at a time. Don’t set `minAvailable` equal to replicas: drains then block forever. AKS upgrades use `--max-surge` extra nodes and honour PDBs during drain.',
      scene: {
        hide: ['nap', 'napn', 'spot', 'ph', 'pend', 'ca'],
        active: ['n1', 'n2', 'n3'],
        hot: ['n1-n2', 'n2-n3'],
        packets: [{ path: ['n1', 'n2'], label: 'api pod moves', tone: 'req' }],
        notes: [{ at: 'n2', text: 'taskboard-api-pdb:\nminAvailable 2', tone: 'ok', pos: 'bottom' }],
        zones: [{ label: 'userpool · draining node 1', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'Compare',
      tag: 'tradeoff',
      title: 'Which tool for which job?',
      body:
        'Each tool solves one part of the puzzle. The **cluster autoscaler** grows pools you already designed. **NAP** picks machine sizes for you. **Spot pools** make batch work cheap. **Placeholders** hide the wait for new nodes. **PDBs** keep TaskBoard up while nodes come and go. Most teams combine several.',
      analogy: 'A good restaurant uses all of them: spare rooms, right-sized bookings, cheap tents for casual guests, reserved tables, and a rule about how many staff stay on the floor.',
      deeper:
        'TaskBoard production: system pool (3 nodes, no autoscale) + `userpool` D4s_v5 with cluster autoscaler 2–5 + `spotpool` 0–5 for ScaledJobs + 1 CPU of placeholders + PDBs on every multi-replica Deployment.\n\nA greenfield cluster in 2026 might choose NAP instead, letting Karpenter `NodePool`s pick between general-purpose and spot capacity and consolidate automatically.',
      scene: {
        hide: ['pend', 'nap'],
        tables: [
          {
            title: 'Node scaling tools',
            cols: ['Tool', 'Solves', 'Watch out'],
            rows: [
              ['Cluster Autoscaler', 'more nodes, same size', 'fixed VM size'],
              ['Node Auto-Prov.', 'picks VM size', 'Karpenter CRDs'],
              ['Spot pool', 'cheap batch', 'evictions'],
              ['Placeholders', 'no wait for nodes', 'pay for headroom'],
              ['PDB', 'safe drains', 'can block drains'],
            ],
            corner: 'bl',
          },
        ],
        zones: [{ label: 'userpool · VMSS (2–5)', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Pending** pods trigger node autoscaling.\n- The **cluster autoscaler** grows TaskBoard’s user pool from 2 to 5 nodes, and shrinks it slowly.\n- **NAP** (Karpenter-based) chooses the machine size.\n- **Spot** nodes are cheap but can vanish: batch only.\n- **Placeholders** give instant room; **PDBs** keep 2 API pods up.',
      deeper:
        '- CA: per-pool `--min-count/--max-count`, profile knobs (`expander`, `scale-down-unneeded-time`, `scale-down-delay-after-add`).\n- Scale-down blockers: PDBs, local storage, bare pods, `safe-to-evict: "false"`.\n- NAP: `--node-provisioning-mode Auto`, `NodePool` + `AKSNodeClass`, consolidation.\n- Spot: taint `kubernetes.azure.com/scalesetpriority=spot:NoSchedule` + toleration.\n- Overprovisioning: negative `PriorityClass` pause pods; PDB `minAvailable` < replicas.',
      scene: {
        active: ['ca', 'nap', 'n1', 'n2', 'n3'],
        zones: [{ label: 'userpool · VMSS (2–5)', x: 400, y: 55, w: 340, h: 110, tone: 'req' }],
      },
    },
  ],
  devNotes: [
    'Set `--max-count` (or NAP `NodePool` limits) and an Azure budget alert; an autoscaler with no ceiling turns a bug or attack into a huge bill.',
    'Keep the system node pool separate (`CriticalAddonsOnly` taint) so app spikes can’t starve CoreDNS, metrics-server or KEDA.',
    'Give every multi-replica Deployment a PDB, and check `kubectl get pdb -A` for `ALLOWED DISRUPTIONS 0` before upgrades.',
    'Spread replicas with `topologySpreadConstraints` across nodes and zones so a single node removal never takes out most pods.',
    'Watch the `cluster-autoscaler-status` ConfigMap and AKS events when nodes don’t appear: quota limits and subnet IP exhaustion are common causes.',
  ],
  interview: [
    {
      q: 'What triggers the cluster autoscaler to add or remove nodes?',
      a: 'Scale-up is triggered by pods that are unschedulable because of insufficient resources; it simulates whether a new node from a pool’s template would fit them, then increases that pool’s VMSS. Scale-down happens when a node’s requested utilisation stays below a threshold (default 50%) for the unneeded time (default 10 minutes) and all its pods can be rescheduled elsewhere without violating PDBs or other constraints.',
    },
    {
      q: 'How is AKS Node Auto-Provisioning different from the cluster autoscaler?',
      a: 'The cluster autoscaler scales pre-defined node pools, each with a fixed VM size. Node Auto-Provisioning, based on Karpenter, looks at pending pods’ requirements and provisions nodes of a suitable VM size and capacity type directly, guided by `NodePool` and `AKSNodeClass` resources. It also consolidates by replacing underused nodes with fewer or cheaper ones, reducing manual pool design.',
    },
    {
      q: 'A node upgrade is stuck draining. What would you check?',
      a: 'Check PodDisruptionBudgets: `kubectl get pdb -A` showing `ALLOWED DISRUPTIONS 0`, often because `minAvailable` equals replicas or pods are not Ready. Also check pods with no controller, long `terminationGracePeriodSeconds`, and pods that can’t be scheduled elsewhere due to affinity, taints or lack of capacity. Fix the PDB, add capacity via max surge, or scale the Deployment up first.',
    },
    {
      q: 'How do you reduce the delay before new capacity is available during a spike?',
      a: 'Overprovision with low-priority placeholder pods that are preempted instantly, so real pods start on existing nodes while the placeholders trigger a scale-up in the background. Combine with fast-starting images, a cron pre-scale before known peaks, an aggressive HPA scale-up policy, and possibly a larger minimum node count during business hours.',
    },
  ],
  pitfalls: [
    'A PDB with `minAvailable` equal to the replica count, which blocks every drain and upgrade.',
    'Running the API on spot nodes and losing capacity during an eviction wave.',
    'Expecting the cluster autoscaler to react to high node CPU; it only reacts to unschedulable pods.',
    'Hitting vCPU quota or subnet IP limits, so the autoscaler asks for nodes that never arrive.',
  ],
};

/* ───────────────────────── Lesson 5: Load testing (topology + results tables) ───────────────────────── */
const loadTesting: Lesson = {
  id: 'dv-load-testing',
  title: 'Load Testing TaskBoard',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Prove TaskBoard can survive its big day: write a load test (k6, or JMeter/Locust to run at scale on Azure Load Testing), find the breaking point and check that autoscaling really kicks in.',
  bigIdea: 'Load testing is like a restaurant’s rehearsal dinner: invite hundreds of pretend guests before opening night to see where the kitchen breaks.',
  learn: [
    'The kinds of load test: smoke, load, stress, spike and soak',
    'Writing a k6 script with virtual users and thresholds',
    'JMeter and Locust as alternatives',
    'Azure Load Testing as a managed service and a CD quality gate',
    'Finding the breaking point and checking autoscaling',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dev', kind: 'laptop', x: 80, y: 100, label: 'Developer', sub: 'load/tasks.js', info: 'Writes and runs the k6 script locally against staging.' },
      { id: 'cd', kind: 'pipeline', x: 240, y: 100, label: 'CD pipeline', sub: 'cd.yml', info: 'GitHub Actions deploys to staging, then runs the load test as a quality gate.' },
      { id: 'alt', kind: 'cloud', x: 400, y: 100, label: 'Azure Load Testing', sub: 'managed', info: 'Runs the test from many Azure-hosted engines and collects client and server metrics.' },
      { id: 'eng', kind: 'test', x: 400, y: 240, label: 'Load engines', sub: 'virtual users', info: 'Machines that pretend to be hundreds of users hitting TaskBoard.' },
      { id: 'ing', kind: 'gateway', x: 560, y: 240, label: 'Ingress', sub: 'staging', info: 'The NGINX ingress of the staging TaskBoard.' },
      { id: 'api', kind: 'pod', x: 700, y: 240, label: 'taskboard-api', sub: 'HPA 2–10', info: 'The API under test, with its HPA switched on as in production.' },
      { id: 'mon', kind: 'monitor', x: 560, y: 370, label: 'Grafana / App Insights', sub: 'server metrics', info: 'Shows CPU, pods, database load and errors during the test.' },
      { id: 'db', kind: 'db', x: 700, y: 370, label: 'taskboard-pg', sub: 'staging', info: 'The staging PostgreSQL Flexible Server.' },
    ],
    links: [
      { from: 'dev', to: 'cd', label: 'push' },
      { from: 'cd', to: 'alt', label: 'run test' },
      { from: 'alt', to: 'eng' },
      { from: 'dev', to: 'eng', label: 'k6 run', dashed: true },
      { from: 'eng', to: 'ing', label: 'HTTP' },
      { from: 'ing', to: 'api' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'mon', dashed: true },
      { from: 'mon', to: 'alt', label: 'metrics', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Big day',
      tag: 'problem',
      title: 'Will TaskBoard survive launch day?',
      body:
        'Next week TaskBoard is featured in a newsletter. Maybe 10 times more people will arrive at once. Will pages stay fast? Will the HPA add pods in time? Will the database cope? Guessing is risky. A **load test** sends lots of pretend users at TaskBoard first, so you find the weak spots before real users do.',
      analogy: 'Imagine opening a restaurant without ever cooking for a full room. A rehearsal dinner with pretend guests shows where the kitchen jams.',
      deeper:
        'Load testing answers concrete questions: what throughput meets the SLO (e.g. p95 < 300 ms, errors < 1%)? Where is the bottleneck (API CPU, DB connections, ingress, a third-party call)? Does autoscaling react fast enough? Is there a memory leak over hours?\n\nTest against **staging** sized like production, with production-like data volumes. Never load-test production without coordination, and never someone else’s service.',
      scene: {
        hide: ['cd', 'alt', 'mon'],
        active: ['ing', 'api', 'db'],
        notes: [{ at: 'api', text: '10× users next week.\nWill it hold?', tone: 'data', pos: 'top' }],
        zones: [{ label: 'AKS staging · namespace taskboard', x: 500, y: 180, w: 260, h: 240 }],
      },
    },
    {
      label: 'Test types',
      tag: 'concept',
      title: 'Five kinds of load test',
      body:
        'Load tests come in flavours. A **smoke** test checks it works with a few users. A **load** test uses a normal busy day. A **stress** test keeps adding users until something breaks. A **spike** test jumps up suddenly. A **soak** test runs for hours to find slow leaks. TaskBoard needs all of them before launch.',
      analogy: 'A taste test, a normal Friday night, a “how many can we feed?” challenge, a coach party arriving at once, and a 12-hour wedding: each tests the kitchen differently.',
      deeper:
        'Typical shapes for TaskBoard:\n\n- **Smoke**: 1–5 VU for 1 min, on every deploy.\n- **Load**: ramp to 500 VU, hold 10 min (expected peak).\n- **Stress**: ramp 100 → 1,500 VU until thresholds fail.\n- **Spike**: 50 → 800 VU in 10 s (tests HPA + node headroom).\n- **Soak**: 300 VU for 4–8 h (leaks, connection pool exhaustion, log volume).',
      scene: {
        hide: ['cd', 'alt', 'mon', 'db'],
        active: ['eng'],
        tables: [
          {
            title: 'Load test types',
            cols: ['Type', 'Shape', 'Finds'],
            rows: [
              ['Smoke', 'few users, 1 min', 'broken basics'],
              ['Load', 'normal peak', 'SLO at peak'],
              ['Stress', 'keep adding', 'breaking point'],
              ['Spike', 'sudden jump', 'slow scaling'],
              ['Soak', 'hours', 'leaks'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'k6 script',
      tag: 'technique',
      title: 'Writing the test in k6',
      body:
        '**k6** is a free load-testing tool where tests are small JavaScript files. TaskBoard’s test lives in `load/tasks.js`. It creates **virtual users** (pretend people, or VU for short), ramps them up to **500**, and each one lists tasks again and again. **Thresholds** are the pass marks: 95% of requests must finish within 300 milliseconds.',
      analogy: 'It’s like writing the rehearsal plan: “start with 100 guests, build up to 500, every guest orders the soup, and 95 of every 100 soups must arrive within 5 minutes”.',
      deeper:
        '```js\nimport http from "k6/http";\nimport { sleep } from "k6";\nexport const options = {\n  stages: [{ duration: "2m", target: 100 }, { duration: "5m", target: 500 }, { duration: "2m", target: 0 }],\n  thresholds: { http_req_duration: ["p(95)<300"], http_req_failed: ["rate<0.01"] },\n};\nexport default function () {\n  http.get("https://staging.taskboard.example.com/api/tasks");\n  sleep(1);\n}\n```\n\nIf a threshold fails, k6 exits non-zero, so it can fail a pipeline.',
      callout: { kind: 'key', text: 'A threshold turns a load test into a pass/fail check, like an exam with a pass mark.' },
      scene: {
        hide: ['cd', 'alt', 'mon'],
        active: ['dev', 'eng'],
        hot: ['dev-eng'],
        packets: [{ path: ['dev', 'eng'], label: 'load/tasks.js', tone: 'data' }],
      },
    },
    {
      label: 'Results',
      tag: 'example',
      title: 'Running it and reading the results',
      body:
        'You run `k6 run load/tasks.js`. The virtual users start knocking on TaskBoard’s door. At the end, k6 prints a summary. Here, 95% of requests finished in **240 milliseconds**, below the 300 limit. Fewer than 1 in 100 failed. Both pass marks are green, so this test passes.',
      analogy: 'After the rehearsal you read the kitchen report: soups took 4 minutes on average, almost none were sent back. The kitchen passed.',
      deeper:
        'Key k6 output: `http_reqs` (total and per second), `http_req_duration` (avg, p90, p95), `http_req_failed`, `vus_max`, and a ✓/✗ per threshold. p95 means 95% of requests were faster than that value; averages hide the slow tail.\n\nExport results to Prometheus or Grafana (`--out experimental-prometheus-rw`) to see client numbers next to server metrics. One laptop can generate a few hundred to a few thousand VU; beyond that, run distributed.',
      scene: {
        hide: ['cd', 'alt'],
        active: ['eng', 'ing', 'api'],
        hot: ['eng-ing', 'ing-api'],
        packets: [
          { path: ['eng', 'ing', 'api'], label: 'GET /api/tasks', tone: 'req' },
          { path: ['eng', 'ing', 'api'], label: 'GET /api/tasks', tone: 'req', delay: 0.5 },
        ],
        tables: [
          {
            title: 'k6 summary (500 VU)',
            cols: ['Metric', 'Value', 'Pass?'],
            rows: [
              ['p(95) duration', '240 ms', '✓ < 300'],
              ['failed requests', '0.2%', '✓ < 1%'],
              ['requests/s', '~850', '-'],
            ],
            hi: [0],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Other tools',
      tag: 'tradeoff',
      title: 'JMeter and Locust',
      body:
        'k6 is not the only choice. **JMeter** is an older, very popular tool. You build tests with a point-and-click screen, and it speaks many protocols. **Locust** lets you write tests in Python, which is handy if your team knows Python. All three send pretend users. Pick the one your team will actually keep using.',
      analogy: 'It’s like choosing how to write the rehearsal plan: a typed script (k6), a big form with lots of boxes (JMeter), or a Python recipe (Locust). The rehearsal itself is the same.',
      deeper:
        '- **k6** (Grafana Labs): JS scripts, Go engine, efficient, great thresholds/CI story; Grafana Cloud k6 for distributed runs.\n- **JMeter** (Apache): Java, `.jmx` test plans, GUI recorder, huge plugin ecosystem; heavier per VU. Run headless with `jmeter -n -t tasks.jmx`.\n- **Locust**: Python `HttpUser` classes, web UI, distributed master/workers.\n\nAll can push results into Grafana for side-by-side analysis with Prometheus metrics.',
      scene: {
        hide: ['cd', 'alt', 'db'],
        active: ['eng'],
        tables: [
          {
            title: 'Load testing tools',
            cols: ['Tool', 'Tests in', 'Runs where'],
            rows: [
              ['k6', 'JavaScript', 'CLI, Grafana Cloud'],
              ['JMeter', 'GUI / .jmx', 'CLI, Azure Load Testing'],
              ['Locust', 'Python', 'CLI, Azure Load Testing'],
              ['Azure Load Testing', 'JMeter / Locust', 'managed in Azure'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Azure Load',
      tag: 'technique',
      title: 'Azure Load Testing does the heavy lifting',
      body:
        'One laptop can’t pretend to be 5,000 people. **Azure Load Testing** is a managed service: you upload a test, choose how many **engines** (load machines) to use, and Azure runs them for you. It also gathers server numbers, like API CPU and database load, and shows them next to response times on one screen.',
      analogy: 'Instead of asking your family to play pretend guests, you hire a company that sends a whole coach of actors and a reporter who writes down everything.',
      deeper:
        'Azure Load Testing runs **JMeter** and **Locust** tests natively on managed engines (scale by engine instances). Link **app components** (AKS cluster, `taskboard-pg`, App Insights) to collect server-side metrics during the run. It can reach private endpoints by injecting engines into `vnet-taskboard`. Teams standardised on k6 often run k6 itself in the pipeline or on Grafana Cloud k6 instead; check current Azure docs for the latest supported script types.',
      scene: {
        hide: ['dev'],
        active: ['alt', 'eng', 'mon'],
        hot: ['alt-eng', 'mon-alt'],
        packets: [
          { path: ['alt', 'eng', 'ing', 'api'], label: 'x5 engines', tone: 'req' },
          { path: ['api', 'mon', 'alt'], label: 'CPU, DB load', tone: 'data', delay: 2 },
        ],
        zones: [{ label: 'Azure · rg-taskboard-staging', x: 330, y: 50, w: 140, h: 240, tone: 'req' }],
      },
    },
    {
      label: 'CD gate',
      tag: 'technique',
      title: 'A load test as a gate in the pipeline',
      body:
        'You don’t want to load-test only once. TaskBoard’s CD pipeline deploys each release to staging, then runs a short load test automatically. If the release made things slower than the pass marks, the pipeline **stops** and production never gets it. A slow change is caught like a failing unit test.',
      analogy: 'Every new menu goes through a quick rehearsal dinner. If the soup now takes too long, the new menu doesn’t reach real customers.',
      deeper:
        'In `cd.yml`, after deploying to staging:\n\n```yaml\n- uses: azure/login@v2\n  with: { client-id: ${{ vars.AZURE_CLIENT_ID }}, tenant-id: ${{ vars.AZURE_TENANT_ID }}, subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }} }\n- uses: azure/load-testing@v1\n  with: { loadTestConfigFile: load/config.yaml, loadTestResource: lt-taskboard, resourceGroup: rg-taskboard-staging }\n```\n\n`config.yaml` holds `failureCriteria:` such as `p95(response_time_ms) > 300` and `percentage(error) > 1`. A failed criterion fails the job; the promotion step to production never runs.',
      callout: { kind: 'tip', text: 'Keep the pipeline test short (5–10 minutes). Run long soak tests nightly instead.' },
      scene: {
        hide: ['dev'],
        active: ['cd', 'alt'],
        hot: ['cd-alt'],
        packets: [
          { path: ['cd', 'alt', 'eng'], label: 'v1.4.0 gate', tone: 'ctrl' },
          { path: ['alt', 'cd'], label: 'p95 > 300 ✕', tone: 'bad', delay: 2.4 },
        ],
        notes: [{ at: 'cd', text: 'gate failed:\nno prod deploy', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Break it',
      tag: 'example',
      title: 'Finding the breaking point',
      body:
        'Now the **stress** test: keep adding users until TaskBoard breaks. Up to 500 users, all is fine. At 800, the API has scaled to its maximum of 10 pods, but pages slow down and errors appear. The monitoring shows the reason: the **database ran out of connections**. Now you know what to fix first.',
      analogy: 'You keep seating more pretend guests. The cooks keep up, but at 800 guests everyone queues at the single fridge. The fridge, not the cooks, is the limit.',
      deeper:
        'Read client and server metrics together. Here `taskboard-api` hit `maxReplicas: 10`; each pod has a pool of 10 connections, so 100 connections hit the Flexible Server’s `max_connections` for its SKU. Errors: `remaining connection slots are reserved`.\n\nFixes: enable built-in **PgBouncer**, lower per-pod pool sizes, add a read replica for `GET /api/tasks`, cache, or raise the SKU. Then re-run and record the new breaking point as your capacity number.',
      scene: {
        hide: ['dev', 'cd'],
        active: ['db', 'mon'],
        hot: ['api-db'],
        packets: [{ path: ['api', 'db'], label: 'too many conns', tone: 'bad', lost: true }],
        tables: [
          {
            title: 'Stress test results',
            cols: ['VU', 'p95', 'Errors', 'Pods'],
            rows: [
              ['100', '90 ms', '0%', '2'],
              ['300', '140 ms', '0%', '4'],
              ['500', '240 ms', '0.2%', '7'],
              ['800', '680 ms', '4%', '10 (max)'],
            ],
            hi: [3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Scaling works?',
      tag: 'example',
      title: 'Checking that autoscaling kicks in',
      body:
        'A load test is also the best way to watch autoscaling for real. During a **spike** test, you check: did the HPA add pods within a minute? Did new nodes appear when pods were Pending? How long were users waiting meanwhile? If the graphs show a slow gap, add headroom or tune the HPA.',
      analogy: 'At the rehearsal you also time the manager: how quickly did extra waiters arrive after the coach party walked in?',
      deeper:
        'Watch live during the run:\n\n- `kubectl get hpa taskboard-api -n taskboard -w` (replicas 2 → 8)\n- `kubectl get nodes -w` (userpool 2 → 4)\n- `kubectl get pods -n taskboard --field-selector=status.phase=Pending`\n\nIn Grafana, overlay `kube_deployment_status_replicas_available` and `kube_node_info` count with k6’s p95. Time from spike start to recovered p95 is your **scale-up lag**; if it is too long, add placeholder pods or a more aggressive `behavior.scaleUp`.',
      scene: {
        hide: ['dev', 'cd'],
        active: ['api', 'mon'],
        hot: ['api-mon'],
        packets: [
          { path: ['eng', 'ing', 'api'], label: 'spike 50 → 800 VU', tone: 'req' },
          { path: ['api', 'mon'], label: 'pods 2 → 8', tone: 'ok', delay: 2.2 },
        ],
        notes: [{ at: 'mon', text: 'scale-up lag: 70 s', tone: 'data', pos: 'left' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Load tests** send pretend users to find weak spots first.\n- Smoke, load, stress, spike and soak each test something different.\n- **k6** scripts use virtual users and **thresholds** like `p(95)<300`.\n- **Azure Load Testing** (now part of Azure App Testing) runs JMeter and Locust tests at scale and gates the CD pipeline.\n- Stress tests find the breaking point; spike tests check autoscaling.',
      deeper:
        '- Test staging sized like prod; never others’ services.\n- k6: `stages`, `thresholds`, non-zero exit on failure.\n- Azure Load Testing: engine instances, app components for server metrics, VNet injection, `azure/load-testing@v1` with `failureCriteria`.\n- Correlate client p95/errors with HPA replicas, nodes, DB connections.\n- Record capacity numbers and re-test after every major change.',
      scene: {
        active: ['cd', 'alt', 'eng', 'api', 'mon'],
        hot: ['cd-alt', 'alt-eng', 'eng-ing'],
      },
    },
  ],
  devNotes: [
    'Version the load test (`load/tasks.js`, `load/config.yaml`) in the repo with the app, and review it in PRs like code.',
    'Use realistic traffic mixes (reads vs writes, think time, auth) and seeded data; a test hitting one cached endpoint proves little.',
    'Always look at p95/p99 and error rate, not averages, and correlate them with server-side metrics.',
    'Make sure the load generator isn’t the bottleneck: watch engine CPU and network, and scale engines out.',
    'Clean up test data after write-heavy runs, and tag synthetic traffic (e.g. a header) so it can be filtered from analytics.',
  ],
  interview: [
    {
      q: 'What is the difference between load, stress, spike and soak testing?',
      a: 'Load testing checks behaviour at expected peak traffic against the SLO. Stress testing increases load beyond that until something fails, to find the breaking point and failure mode. Spike testing applies a sudden jump to test elasticity and autoscaling lag. Soak testing holds moderate load for hours to expose leaks, connection exhaustion, disk growth or degradation over time.',
    },
    {
      q: 'How would you add performance testing to a CD pipeline?',
      a: 'Deploy the release to a production-like staging environment, then run a short, deterministic load test (k6 or Azure Load Testing via `azure/load-testing@v1`) with pass/fail criteria such as p95 < 300 ms and error rate < 1%. A failure stops promotion. Keep it short for fast feedback, run longer stress and soak tests on a schedule, and trend results over releases.',
    },
    {
      q: 'Your load test shows p95 rising sharply at 800 users while API CPU is only 50%. How do you investigate?',
      a: 'CPU isn’t the bottleneck, so look downstream and at saturation: database CPU, locks, slow queries and connection counts; connection-pool wait time in the API; event-loop lag in Node.js; ingress controller limits; external calls. Check whether pods hit `maxReplicas` or were throttled by CPU limits. Traces from OpenTelemetry show which span grows.',
    },
  ],
  pitfalls: [
    'Load-testing a tiny staging environment and extrapolating linearly to production.',
    'Reporting average latency only, which hides the slow tail users actually feel.',
    'A single laptop as the load generator, so the client saturates before the server.',
    'Forgetting that the HPA was disabled or capped in staging, so autoscaling was never actually tested.',
  ],
};

/* ───────────────────────── Lesson 6: Chaos engineering & resilience (topology with zones) ───────────────────────── */
const ZONES_6 = [
  { label: 'Zone 1', x: 300, y: 150, w: 120, h: 245, tone: 'req' as const },
  { label: 'Zone 2', x: 440, y: 150, w: 120, h: 245, tone: 'req' as const },
  { label: 'Zone 3', x: 580, y: 150, w: 120, h: 245, tone: 'req' as const },
];

const chaos: Lesson = {
  id: 'dv-chaos-resilience',
  title: 'Resilience & Chaos Engineering',
  minutes: 15,
  level: 'Advanced',
  summary: 'Design TaskBoard to survive failures with zones, replicas, probes and a service mesh, then prove it by breaking things on purpose with chaos experiments.',
  bigIdea: 'Resilience is like fire safety in a school: spread the classes across buildings, keep fire doors and exits, then hold fire drills to prove everyone gets out.',
  learn: [
    'Spreading TaskBoard across availability zones',
    'Replicas, PDBs and readiness probes working together',
    'Retries, timeouts and circuit breakers with the Istio add-on (and Kiali)',
    'Chaos experiments with Chaos Mesh, LitmusChaos and Azure Chaos Studio',
    'Running a game day and measuring the result',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'usr', kind: 'browser', x: 70, y: 220, label: 'Users', info: 'People using TaskBoard.' },
      { id: 'ing', kind: 'gateway', x: 200, y: 220, label: 'Ingress', sub: 'zone-redundant', info: 'The ingress controller runs replicas in every zone behind a zone-redundant Azure load balancer.' },
      { id: 'istio', kind: 'k8s', x: 200, y: 80, label: 'Istio', sub: 'istiod · mTLS', info: 'The AKS Istio service mesh add-on. Sidecar proxies add retries, timeouts, circuit breaking and mTLS.' },
      { id: 'kiali', kind: 'monitor', x: 500, y: 70, label: 'Kiali', sub: 'traffic graph', info: 'Kiali draws the live service graph from Istio telemetry in Prometheus.' },
      { id: 'mon', kind: 'monitor', x: 700, y: 70, label: 'Grafana', sub: 'SLO dashboard', info: 'Shows error rate, p95 latency and SLO burn during experiments.' },
      { id: 'api1', kind: 'pod', x: 360, y: 220, label: 'api pod', sub: 'zone 1', info: 'A taskboard-api replica in availability zone 1.' },
      { id: 'api2', kind: 'pod', x: 500, y: 220, label: 'api pod', sub: 'zone 2', info: 'A taskboard-api replica in availability zone 2.' },
      { id: 'api3', kind: 'pod', x: 640, y: 220, label: 'api pod', sub: 'zone 3', info: 'A taskboard-api replica in availability zone 3.' },
      { id: 'db', kind: 'db', x: 360, y: 340, label: 'taskboard-pg', sub: 'primary · zone 1', info: 'Flexible Server with zone-redundant high availability: primary in zone 1.' },
      { id: 'dbs', kind: 'db', x: 640, y: 340, label: 'standby', sub: 'zone 3', info: 'Synchronous standby in zone 3. Azure fails over automatically if the primary’s zone fails.' },
      { id: 'chaos', kind: 'attacker', x: 200, y: 360, label: 'Chaos tool', sub: 'Chaos Studio / Mesh', info: 'Azure Chaos Studio, Chaos Mesh or LitmusChaos inject failures on purpose, in a controlled way.' },
    ],
    links: [
      { from: 'usr', to: 'ing' },
      { from: 'ing', to: 'api1' },
      { from: 'ing', to: 'api2' },
      { from: 'ing', to: 'api3' },
      { from: 'api1', to: 'db' },
      { from: 'api2', to: 'db' },
      { from: 'api3', to: 'db' },
      { from: 'db', to: 'dbs', label: 'sync replica', dashed: true },
      { from: 'istio', to: 'ing', dashed: true },
      { from: 'istio', to: 'kiali', dashed: true },
      { from: 'kiali', to: 'mon', dashed: true },
      { from: 'mon', to: 'api3', dashed: true },
      { from: 'chaos', to: 'api1', dashed: true },
      { from: 'chaos', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Things break',
      tag: 'problem',
      title: 'Everything fails, sooner or later',
      body:
        'Machines crash. A pod runs out of memory. A whole Azure data centre can lose power. The database can get slow for a minute. You can’t stop failures. You can design TaskBoard so that when one part breaks, users barely notice. That is **resilience**: bending without breaking.',
      analogy: 'A school can’t promise there will never be a fire. It can have several buildings, fire doors, clear exits and practised drills, so everyone stays safe.',
      deeper:
        'Failure modes to design for: process crash, pod eviction, node loss, node-pool upgrade, **zone** outage, dependency slowness (often worse than an outright failure), DNS hiccups, certificate expiry, bad deploys.\n\nResilience is measured against your **SLO** (e.g. 99.9% of requests succeed in 30 days) and recovery targets like **MTTR**. Each pattern in this lesson removes a single point of failure or limits how far a failure spreads.',
      scene: {
        hide: ['istio', 'kiali', 'mon', 'chaos', 'dbs'],
        active: ['api1'],
        packets: [{ path: ['usr', 'ing', 'api1'], label: 'GET /api/tasks', tone: 'bad', lost: true }],
        notes: [{ at: 'api1', text: 'node crashed!', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Zones',
      tag: 'concept',
      title: 'Spread out across availability zones',
      body:
        'Azure’s `centralindia` region has three **availability zones**: separate buildings with their own power, cooling and network. TaskBoard spreads its API pods so each zone has one. The database keeps a live copy, a **standby**, in another zone. If one building goes dark, the other two keep serving.',
      analogy: 'Instead of putting every class in one building, the school uses three. A fire in one building doesn’t stop lessons in the others.',
      deeper:
        'Create zonal pools: `az aks nodepool add ... --zones 1 2 3`. Spread pods:\n\n```yaml\ntopologySpreadConstraints:\n- maxSkew: 1\n  topologyKey: topology.kubernetes.io/zone\n  whenUnsatisfiable: DoNotSchedule\n  labelSelector: { matchLabels: { app: taskboard-api } }\n```\n\n`taskboard-pg` uses **zone-redundant HA** (`--high-availability ZoneRedundant`): synchronous standby, automatic failover. Use zone-redundant Standard load balancer, ACR and Key Vault. Use ZRS disks or zonal awareness for persistent volumes.',
      scene: {
        hide: ['istio', 'kiali', 'mon', 'chaos'],
        active: ['api1', 'api2', 'api3', 'dbs'],
        hot: ['db-dbs'],
        zones: ZONES_6,
      },
    },
    {
      label: 'Probes + PDB',
      tag: 'technique',
      title: 'Replicas, PDBs and readiness probes',
      body:
        'Three API copies are only useful if traffic avoids the sick one. A **readiness probe** asks each pod “are you ready?” by calling `/healthz`. If a pod says no, it stops getting users until it recovers. A **PDB** keeps at least 2 copies up during maintenance. Together they keep TaskBoard answering while pods come and go.',
      analogy: 'Each teacher signs a register each morning. If one is ill, their class is sent to another teacher. And the head never lets more than one teacher go on a trip at the same time.',
      deeper:
        '```yaml\nreadinessProbe:\n  httpGet: { path: /healthz, port: 3000 }\n  periodSeconds: 5\n  failureThreshold: 3\nlivenessProbe:\n  httpGet: { path: /healthz, port: 3000 }\n  periodSeconds: 10\n```\n\nReadiness removes the pod from the Service endpoints; liveness restarts it. Keep liveness cheap (don’t check the database in it, or a DB blip restarts every pod). `taskboard-api-pdb` (`minAvailable: 2`) plus 3 zone-spread replicas tolerates a zone loss and a drain.',
      callout: { kind: 'warn', text: 'Don’t make the liveness probe depend on the database. A slow database would restart every pod at once.' },
      scene: {
        hide: ['istio', 'kiali', 'mon', 'chaos'],
        active: ['api2', 'api3'],
        dim: ['api1'],
        hot: ['ing-api2', 'ing-api3'],
        packets: [
          { path: ['usr', 'ing', 'api2'], label: 'request', tone: 'req' },
          { path: ['usr', 'ing', 'api3'], label: 'request', tone: 'req', delay: 0.8 },
        ],
        notes: [{ at: 'api1', text: 'not ready:\nno traffic', tone: 'data', pos: 'bottom' }],
        zones: ZONES_6,
      },
    },
    {
      label: 'Istio',
      tag: 'technique',
      title: 'A service mesh adds retries and timeouts',
      body:
        'A **service mesh** puts a tiny helper, a **sidecar proxy**, next to every pod. All traffic goes through it. AKS offers **Istio** as an add-on. The helpers can **retry** a failed request on another pod, give up after a **timeout** instead of waiting forever, and encrypt traffic between services. TaskBoard gets this without changing its code.',
      analogy: 'It’s like giving every classroom a messenger. If a note doesn’t get through, the messenger tries another route, and never waits forever at a locked door.',
      deeper:
        'Enable: `az aks mesh enable -g rg-taskboard-prod -n aks-taskboard`, then label the namespace with the add-on’s revision (`istio.io/rev=asm-1-<version>`) and restart pods to inject sidecars.\n\n```yaml\nkind: VirtualService\nspec:\n  hosts: [taskboard-api]\n  http:\n  - route: [{ destination: { host: taskboard-api } }]\n    timeout: 2s\n    retries: { attempts: 2, perTryTimeout: 800ms, retryOn: 5xx,reset,connect-failure }\n```\n\nRetry only idempotent calls (`GET`, `PATCH` with care); retrying `POST /api/tasks` can create duplicates.',
      scene: {
        hide: ['chaos', 'mon'],
        active: ['istio', 'ing'],
        hot: ['istio-ing'],
        packets: [
          { path: ['ing', 'api1'], label: '503', tone: 'bad', lost: true },
          { path: ['ing', 'api2'], label: 'retry → 200', tone: 'ok', delay: 1.2 },
        ],
        zones: ZONES_6,
      },
    },
    {
      label: 'Circuit',
      tag: 'technique',
      title: 'Circuit breakers stop the domino effect',
      body:
        'If one pod keeps failing, retrying it again and again makes things worse. A **circuit breaker** notices the failures and stops sending traffic there for a while, like a fuse switching off. **Kiali** draws a live map of who talks to whom, with red lines for errors. **Linkerd** is a lighter mesh that does similar things.',
      analogy: 'If one classroom’s door keeps jamming, the messenger stops trying it for ten minutes and uses the other doors. A map on the wall shows which doors are jammed.',
      deeper:
        '```yaml\nkind: DestinationRule\nspec:\n  host: taskboard-api\n  trafficPolicy:\n    connectionPool: { http: { http1MaxPendingRequests: 100 } }\n    outlierDetection:\n      consecutive5xxErrors: 5\n      interval: 10s\n      baseEjectionTime: 30s\n      maxEjectionPercent: 50\n```\n\nKiali (installed alongside, reading Istio metrics from Prometheus) shows the graph, error rates and mTLS status. **Linkerd** (CNCF graduated) is simpler, Rust-based, with automatic mTLS, retries and timeouts, but fewer traffic features.',
      scene: {
        hide: ['chaos'],
        active: ['kiali', 'istio'],
        hot: ['istio-kiali'],
        dim: ['api1'],
        notes: [
          { at: 'api1', text: '5 errors in a row:\nejected 30 s', tone: 'bad', pos: 'bottom' },
          { at: 'kiali', text: 'live traffic map', tone: 'ctrl', pos: 'bottom' },
        ],
        zones: ZONES_6,
      },
    },
    {
      label: 'Chaos',
      tag: 'concept',
      title: 'Chaos engineering: break it on purpose',
      body:
        'You built fire doors. Do they open? **Chaos engineering** means breaking things on purpose, carefully, to check. You start with a guess: “if one API pod dies, users won’t notice.” Then you kill a pod and watch. Start small, in staging, with a stop button ready. Three tools help.',
      analogy: 'It’s a fire drill. You don’t wait for a real fire to discover the exit is locked. You ring the bell on a calm Tuesday and time how fast everyone gets out.',
      deeper:
        'Method: define steady state (SLO metrics), write a hypothesis, choose a small **blast radius**, run the experiment with automatic **stop conditions**, observe, fix, repeat, then widen scope (staging → production off-peak).\n\nAzure Chaos Studio’s AKS faults actually run Chaos Mesh in the cluster, so the same experiment types appear in both. Grant the tools least-privilege access and log every run.',
      scene: {
        hide: ['istio', 'kiali'],
        active: ['chaos'],
        tables: [
          {
            title: 'Chaos tools',
            cols: ['Tool', 'Runs', 'Good at'],
            rows: [
              ['Chaos Mesh', 'in-cluster (CNCF)', 'pod, network, disk faults'],
              ['LitmusChaos', 'in-cluster (CNCF)', 'experiment hub, workflows'],
              ['Azure Chaos Studio', 'Azure-managed', 'AKS + Azure faults, zones'],
            ],
            corner: 'tl',
          },
        ],
        zones: ZONES_6,
      },
    },
    {
      label: 'Kill a pod',
      tag: 'example',
      title: 'Experiment 1: kill a taskboard-api pod',
      body:
        'The first drill is simple. The chaos tool kills one TaskBoard API pod. The guess: users won’t notice. You watch. The readiness probe and the mesh move traffic to the other two pods at once. Kubernetes starts a new pod in a few seconds. Errors barely move on the dashboard. The guess was right.',
      analogy: 'In the drill, one teacher suddenly “goes home”. The class walks next door, a substitute arrives, and nobody misses the lesson.',
      deeper:
        '```yaml\napiVersion: chaos-mesh.org/v1alpha1\nkind: PodChaos\nmetadata: { name: kill-api-pod, namespace: taskboard }\nspec:\n  action: pod-kill\n  mode: one\n  selector:\n    namespaces: [taskboard]\n    labelSelectors: { app: taskboard-api }\n```\n\nWatch `kubectl get pods -n taskboard -w`. If errors spike, look for missing `preStop` sleeps, slow startup, or a too-low replica count.',
      scene: {
        hide: ['istio', 'kiali'],
        active: ['chaos', 'api1', 'mon'],
        hot: ['chaos-api1', 'mon-api3'],
        packets: [
          { path: ['chaos', 'api1'], label: 'pod-kill', tone: 'bad' },
          { path: ['usr', 'ing', 'api2'], label: 'still 200', tone: 'ok', delay: 1.4 },
        ],
        notes: [{ at: 'mon', text: 'errors 0.1%: OK', tone: 'ok', pos: 'bottom' }],
        zones: ZONES_6,
      },
    },
    {
      label: 'Slow DB',
      tag: 'example',
      title: 'Experiment 2: a slow database, then a lost zone',
      body:
        'A harder drill: make the database **300 milliseconds slower**. Before timeouts were set, pages hung for 30 seconds and pods piled up waiting. With timeouts and a circuit breaker, TaskBoard fails fast and recovers. The biggest drill: switch off **a whole zone**. The two other zones keep serving, and the database fails over to its standby.',
      analogy: 'In one drill a corridor is blocked: classes must take the long way, but they still arrive. In the biggest drill a whole building is closed, and everyone moves to the other two.',
      deeper:
        '```yaml\nkind: NetworkChaos\nspec:\n  action: delay\n  mode: all\n  selector: { labelSelectors: { app: taskboard-api } }\n  direction: to\n  externalTargets: [taskboard-pg.postgres.database.azure.com]\n  delay: { latency: 300ms, jitter: 50ms }\n  duration: 10m\n```\n\nFor a zone outage, Azure Chaos Studio can shut down the AKS user pool VMSS instances in one zone, and you can trigger a planned failover of `taskboard-pg`. Verify topology spread, PDBs and HA failover time.',
      callout: { kind: 'key', text: 'A slow dependency is often more dangerous than a dead one. Timeouts turn “slow” into “fast fail”.' },
      scene: {
        hide: ['istio', 'kiali'],
        active: ['chaos', 'db', 'dbs'],
        hot: ['chaos-db', 'db-dbs'],
        dim: ['api1'],
        packets: [
          { path: ['chaos', 'db'], label: '+300 ms', tone: 'bad' },
          { path: ['db', 'dbs'], label: 'failover', tone: 'ok', delay: 1.6 },
        ],
        notes: [{ at: 'api1', text: 'zone 1 down', tone: 'bad', pos: 'top' }],
        zones: ZONES_6,
      },
    },
    {
      label: 'Game day',
      tag: 'technique',
      title: 'Game days and measuring the result',
      body:
        'A **game day** is a planned drill with the whole team watching. You pick a few experiments, warn people, and run them together. Everyone watches the monitoring: Grafana dashboards, alerts, traces. Did the alert fire? Did the on-call person know what to do? Afterwards you write down what to fix. Then you do it again next quarter.',
      analogy: 'It’s the big termly fire drill. Teachers time it, note which doors stuck, fix them, and practise again next term.',
      deeper:
        'Measure with the chapter 10 stack: error rate and p95 in Grafana (RED), `TaskBoardHighErrorRate` firing to PagerDuty/Teams, SLO error-budget burn, traces in Tempo/Jaeger or Application Insights, and Kiali’s graph.\n\nRecord: time to detect, time to mitigate (MTTR), customer impact, runbook gaps. Turn findings into backlog items. Automate proven experiments (Chaos Studio experiments or Chaos Mesh `Schedule`) to run regularly after deploys.',
      scene: {
        hide: ['istio'],
        active: ['mon', 'kiali', 'chaos'],
        hot: ['kiali-mon', 'mon-api3'],
        packets: [{ path: ['api3', 'mon'], label: 'alert → PagerDuty', tone: 'ctrl' }],
        notes: [{ at: 'mon', text: 'detect 2 min\nrecover 4 min', tone: 'ok', pos: 'bottom' }],
        zones: ZONES_6,
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Failures will happen; resilience means users barely notice.\n- Spread pods and the database across **three zones**.\n- **Readiness probes** and **PDBs** keep traffic on healthy pods.\n- **Istio** adds retries, timeouts and circuit breakers; **Kiali** shows the traffic.\n- **Chaos experiments** and **game days** prove it works.',
      deeper:
        '- Zonal node pools + `topologySpreadConstraints`, zone-redundant PostgreSQL HA.\n- Readiness gates traffic, liveness restarts; PDB `minAvailable: 2`.\n- Istio add-on (`az aks mesh enable`): VirtualService timeouts/retries, DestinationRule outlier detection, mTLS; Linkerd as lighter alternative.\n- Chaos Mesh / LitmusChaos in-cluster, Azure Chaos Studio managed: hypothesis, blast radius, stop conditions.\n- Measure with SLOs, alerts and MTTR; automate proven experiments.',
      scene: {
        active: ['api1', 'api2', 'api3', 'db', 'dbs', 'istio', 'chaos', 'mon'],
        zones: ZONES_6,
      },
    },
  ],
  devNotes: [
    'Set explicit client timeouts in the API (e.g. `pg` `statement_timeout`, HTTP client timeouts) even with a mesh; defense in depth beats one layer.',
    'Only retry idempotent operations, with budgets and jittered backoff, or retries become a self-inflicted DDoS.',
    'Keep liveness probes shallow and readiness probes meaningful; test both with a chaos pod-kill and a DB-latency experiment.',
    'Start chaos experiments in staging with stop conditions tied to SLO alerts; graduate to production only with on-call aware.',
    'Re-run zone-failure drills after big architecture changes: a new single-zone dependency silently breaks your resilience.',
  ],
  interview: [
    {
      q: 'How do you make a Kubernetes workload on AKS resilient to a zone outage?',
      a: 'Use node pools spanning zones 1–3, enough replicas, and `topologySpreadConstraints` on `topology.kubernetes.io/zone` so each zone has capacity. Add a PDB, zone-redundant dependencies (PostgreSQL zone-redundant HA, Standard LB, ZRS storage, ACR/Key Vault), and leave headroom so the remaining zones can absorb the load. Verify by simulating a zone loss with Chaos Studio.',
    },
    {
      q: 'Explain retries, timeouts and circuit breakers, and how they interact.',
      a: 'Timeouts bound how long a caller waits, turning slow dependencies into fast failures. Retries re-attempt transient failures, ideally on another instance with backoff and a budget, and only for idempotent requests. Circuit breakers (Istio outlier detection) stop sending traffic to failing instances for a while. Without timeouts, retries pile up; without breakers, retries amplify outages.',
    },
    {
      q: 'What is chaos engineering, and how would you introduce it to a team?',
      a: 'It is running controlled experiments that inject failures to verify a hypothesis about steady-state behaviour. Start with SLO-based steady-state metrics, a small blast radius in staging, simple faults (pod-kill), and automatic stop conditions. Run a game day with the team, record detection and recovery times, fix gaps, then automate experiments and gradually widen scope to production off-peak.',
    },
    {
      q: 'Istio or Linkerd for AKS?',
      a: 'Istio, available as a managed AKS add-on, offers rich traffic management (fine-grained routing, fault injection, outlier detection), mTLS, and integrates with Kiali and Prometheus; it is heavier to run. Linkerd is lighter and simpler, with automatic mTLS, retries and timeouts, but fewer advanced routing features and is self-managed. Choose by feature needs, team skill and whether you want Microsoft-supported lifecycle.',
    },
  ],
  pitfalls: [
    'Liveness probes that check the database, so a DB blip restarts every pod at once.',
    'Retrying non-idempotent `POST` requests through the mesh and creating duplicate tasks.',
    'Running chaos in production with no stop conditions or no one watching.',
    'Spreading pods across zones but leaving a single-zone dependency (a non-HA database or disk).',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'dv-scale',
  num: 11,
  title: 'Scaling & Reliability Tools',
  blurb: 'The tools that let TaskBoard grow, shrink and survive failures: requests and metrics-server, HPA and VPA, KEDA, node autoscaling, load testing and chaos engineering.',
  lessons: [requestsLimits, hpaVpa, keda, nodeScaling, loadTesting, chaos],
  quiz: [
    {
      q: '`taskboard-api` runs 4 pods at an average of 90% CPU. The HPA target is 60%. How many pods will the HPA ask for?',
      options: ['5', '6', '8', '9'],
      answer: 1,
      explain: 'desired = ceil(4 × 90 / 60) = ceil(6) = 6, as long as that is within minReplicas and maxReplicas.',
    },
    {
      q: 'A `taskboard-api` pod keeps restarting, and `kubectl describe pod` shows `Reason: OOMKilled`, exit code 137. What is the most likely cause?',
      options: [
        'The CPU limit is too low, so the pod is throttled',
        'The readiness probe path is wrong',
        'The container used more memory than its memory limit',
        'metrics-server is not installed',
      ],
      answer: 2,
      explain: 'Exceeding the memory limit makes the kernel kill the container (OOMKilled, 137). Too little CPU only throttles a pod; it doesn’t kill it.',
    },
    {
      q: 'Why is it a bad idea to run a VPA in Auto mode and a CPU-based HPA on the same Deployment?',
      options: [
        'The VPA changes CPU requests, which changes the HPA’s utilisation maths, so they fight',
        'The HPA cannot read metrics when a VPA exists',
        'AKS does not allow both objects in one namespace',
        'The VPA deletes the HPA when it starts',
      ],
      answer: 0,
      explain: 'HPA CPU % = usage ÷ request. When the VPA raises requests, utilisation drops and the HPA scales in, then the VPA reacts again: an unstable loop. Use VPA Off mode or scale the HPA on a different metric.',
    },
    {
      q: '`notify-service` is scaled by a KEDA ScaledObject with `minReplicaCount: 0`. At 3 am it has 0 pods. What brings it back to 1 pod when a message arrives in `task-events`?',
      options: [
        'The cluster autoscaler',
        'The HPA, because CPU rises',
        'A liveness probe',
        'The KEDA operator, which activates the workload from 0 to 1',
      ],
      answer: 3,
      explain: 'An HPA can’t scale from zero. KEDA’s operator handles 0 ↔ 1 (activation); the KEDA-created HPA then handles 1 ↔ N.',
    },
    {
      q: 'Several `taskboard-api` pods are Pending, but the cluster autoscaler adds no node. The user pool runs 5 nodes. What is the most likely reason?',
      options: [
        'The HPA is in a stabilisation window',
        'The pods have no readiness probe',
        'The pool has reached its `--max-count` of 5',
        'metrics-server is down',
      ],
      answer: 2,
      explain: 'The user pool is configured for 2–5 nodes. At the maximum, the autoscaler can’t add more; raise the limit, use another pool or Node Auto-Provisioning, or reduce requests.',
    },
    {
      q: 'TaskBoard’s k6 test has the threshold `http_req_duration: ["p(95)<300"]`. What does it mean?',
      options: [
        '95% of requests must complete in under 300 ms, or the test fails',
        'The average response time must be under 300 ms',
        'At most 300 requests may fail',
        'The test runs 95 virtual users for 300 seconds',
      ],
      answer: 0,
      explain: 'p(95) is the 95th percentile of request duration. If it exceeds 300 ms, k6 marks the threshold as failed and exits non-zero, which can fail the CD pipeline.',
    },
    {
      q: 'A chaos experiment adds 300 ms latency to PostgreSQL. TaskBoard pages hang for 30 seconds and API pods pile up waiting. What is the best first fix?',
      options: [
        'Add more nodes to the user pool',
        'Remove the readiness probe',
        'Make the liveness probe check the database',
        'Set timeouts (and a circuit breaker) on database and service calls so slow calls fail fast',
      ],
      answer: 3,
      explain: 'Without timeouts, slow dependencies hold connections and threads until everything backs up. Timeouts, plus circuit breaking in the mesh, turn slowness into fast, recoverable failures.',
    },
  ],
  terms: {
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes service, where TaskBoard runs.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Kubernetes controller that changes the number of pod replicas based on metrics.' },
    VPA: { full: 'Vertical Pod Autoscaler', desc: 'Recommends or applies CPU and memory requests for pods based on observed usage.' },
    KEDA: { full: 'Kubernetes Event-Driven Autoscaling', desc: 'Scales workloads on events such as queue length, Prometheus queries or schedules, including to zero. An AKS add-on.' },
    NAP: { full: 'Node Auto-Provisioning', desc: 'AKS feature, based on Karpenter, that creates nodes of a suitable VM size for pending pods.' },
    PDB: { full: 'PodDisruptionBudget', desc: 'Limits how many pods of an app can be voluntarily taken down at once, e.g. during drains or upgrades.' },
    OOM: { full: 'Out Of Memory', desc: 'When a container exceeds its memory limit the kernel kills it (OOMKilled, exit code 137).' },
    VMSS: { full: 'Virtual Machine Scale Set', desc: 'Azure group of identical VMs; each AKS node pool is backed by one.' },
    CRD: { full: 'Custom Resource Definition', desc: 'Adds a new object type to Kubernetes, such as ScaledObject or NodePool.' },
    SLO: { full: 'Service Level Objective', desc: 'An internal reliability goal, e.g. 99.9% of requests succeed over 30 days.' },
    MTTR: { full: 'Mean Time To Recovery', desc: 'Average time from a failure starting to service being restored.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing tested changes to environments.' },
    VU: { full: 'Virtual User', desc: 'A simulated user in a load test that repeatedly runs the test script.' },
    RPS: { full: 'Requests Per Second', desc: 'How many requests a service handles each second; a common scaling and load-test metric.' },
    SKU: { full: 'Stock Keeping Unit', desc: 'In Azure, the size or tier of a resource, e.g. a VM size or database compute tier.' },
    vCPU: { full: 'virtual CPU', desc: 'One virtual processor core of a VM; 1000m (millicores) in Kubernetes.' },
    mTLS: { full: 'mutual TLS', desc: 'Both sides of a connection present certificates; service meshes use it to encrypt and authenticate pod-to-pod traffic.' },
    CNCF: { full: 'Cloud Native Computing Foundation', desc: 'The foundation that hosts Kubernetes, Prometheus, KEDA, Chaos Mesh, Linkerd and other projects.' },
    PromQL: { full: 'Prometheus Query Language', desc: 'The language for querying Prometheus metrics.' },
    CFS: { full: 'Completely Fair Scheduler', desc: 'The Linux CPU scheduler; its quota mechanism enforces Kubernetes CPU limits by throttling.' },
    JS: { full: 'JavaScript', desc: 'The programming language k6 test scripts (and TaskBoard itself) are written in.' },
    GUI: { full: 'Graphical User Interface', desc: 'A point-and-click screen, as in JMeter’s test-plan editor.' },
    ZRS: { full: 'Zone-Redundant Storage', desc: 'Azure storage that keeps copies in three availability zones.' },
    PR: { full: 'Pull Request', desc: 'A proposed change on GitHub that others review before it is merged.' },
  },
};

export default chapter;
