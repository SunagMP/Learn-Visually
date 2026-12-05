import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Why Kubernetes? (topology with zones) ───────────────────────── */
const cpZone = { label: 'Control plane (managed by AKS)', x: 160, y: 30, w: 290, h: 230, tone: 'ctrl' as const };
const nodeZone = { label: 'Worker nodes', x: 500, y: 20, w: 270, h: 380, tone: 'data' as const };

const whyKubernetes: Lesson = {
  id: 'dv-why-kubernetes',
  title: 'Why Kubernetes?',
  minutes: 12,
  level: 'Beginner',
  summary: 'Running TaskBoard’s containers by hand on several servers breaks down fast; Kubernetes is the manager that keeps what you asked for running, all the time.',
  bigIdea: 'Kubernetes is like the manager of a busy restaurant: you hand over the order (“always have 3 API cooks and 2 waiters working”), and the manager hires, replaces and places staff so that it stays true.',
  learn: [
    'Why starting containers by hand doesn’t scale',
    'What “desired state” means',
    'The control plane: API server, scheduler, etcd and controllers',
    'Worker nodes: kubelet and the container runtime',
    'How Kubernetes heals itself when a server dies',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'you', kind: 'laptop', x: 80, y: 220, label: 'You', sub: 'kubectl', info: 'You describe what you want in YAML and send it with kubectl apply.' },
      { id: 'api', kind: 'k8s', x: 230, y: 100, label: 'API server', sub: 'kube-apiserver', info: 'The front door of the cluster. Every request, from you or from inside, goes through it.' },
      { id: 'sched', kind: 'k8s', x: 380, y: 100, label: 'Scheduler', sub: 'kube-scheduler', info: 'Picks which node each new pod should run on.' },
      { id: 'etcd', kind: 'db', x: 230, y: 210, label: 'etcd', sub: 'cluster memory', info: 'A small, consistent key-value store holding the desired and current state of everything.' },
      { id: 'ctrl', kind: 'k8s', x: 380, y: 210, label: 'Controllers', sub: 'controller-manager', info: 'Loops that compare desired vs actual state and fix the difference.' },
      { id: 'n1', kind: 'vm', x: 570, y: 120, label: 'Node 1', sub: 'kubelet + containerd', info: 'A worker VM in the AKS user node pool.' },
      { id: 'n2', kind: 'vm', x: 570, y: 320, label: 'Node 2', sub: 'kubelet + containerd', info: 'Another worker VM in the user node pool.' },
      { id: 'p1', kind: 'pod', x: 700, y: 60, label: 'api pod', sub: 'taskboard-api', info: 'One copy of the TaskBoard API.' },
      { id: 'p2', kind: 'pod', x: 700, y: 180, label: 'api pod', sub: 'taskboard-api', info: 'Another copy of the TaskBoard API.' },
      { id: 'p3', kind: 'pod', x: 700, y: 320, label: 'api pod', sub: 'taskboard-api', info: 'The third copy of the TaskBoard API.' },
    ],
    links: [
      { from: 'you', to: 'api' },
      { from: 'api', to: 'sched' },
      { from: 'api', to: 'etcd' },
      { from: 'api', to: 'ctrl' },
      { from: 'api', to: 'n1' },
      { from: 'api', to: 'n2' },
      { from: 'n1', to: 'p1', dashed: true },
      { from: 'n1', to: 'p2', dashed: true },
      { from: 'n2', to: 'p3', dashed: true },
    ],
  },
  steps: [
    {
      label: 'By hand',
      tag: 'problem',
      title: 'Running containers by hand',
      body:
        'TaskBoard now ships as **containers** (sealed boxes holding the app). On one laptop, `docker compose up` is enough. But real users need several copies on several servers. Who starts them? Who notices when one crashes at 3 a.m.? Who moves them when a server dies? Doing it by hand quickly turns into chaos.',
      analogy: 'Imagine running a big restaurant where you personally phone each cook every morning, and if one goes home sick, nobody replaces them until you notice.',
      deeper:
        'Without an orchestrator you end up with scripts: `ssh node1 docker run -d -p 3000:3000 taskboardacr.azurecr.io/taskboard-api:3f2a1c9`, repeated per server. Problems pile up:\n\n- no automatic restart across machines\n- manual placement and port clashes\n- no built-in service discovery or load balancing\n- rolling updates and rollbacks by hand\n- scaling by hand when traffic spikes',
      callout: { kind: 'key', text: 'One container is easy. Hundreds, across many servers, all day and night, is not.' },
      scene: {
        active: ['n1', 'n2'],
        hide: ['api', 'sched', 'etcd', 'ctrl'],
        dim: ['p3'],
        notes: [
          { at: 'p3', text: 'crashed at 3 a.m.\nwho restarts it?', tone: 'bad', pos: 'bottom' },
          { at: 'you', text: 'ssh + docker run\non every server…', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Desired state',
      tag: 'concept',
      title: 'Tell it what you want, not how',
      body:
        '**Kubernetes** (often written **K8s**) is a manager for containers. You don’t give it step-by-step orders. You describe the result you want: “always run **3 copies** of the TaskBoard API.” That is the **desired state**. Kubernetes then works day and night to make the real world match it.',
      analogy: 'You tell the restaurant manager, “I always want 3 cooks on the grill.” You don’t say who, or which stove. The manager makes it happen and keeps it that way.',
      deeper:
        'Kubernetes is **declarative**. You write a manifest:\n\n`kind: Deployment` · `metadata.name: taskboard-api` · `spec.replicas: 3`\n\nand submit it with `kubectl apply -f api-deployment.yaml`. The cluster stores it as the object’s `spec` (desired) and reports reality in `status` (actual). Controllers continuously **reconcile** status towards spec. Running `apply` again with the same file changes nothing: it is idempotent.',
      scene: {
        active: ['you', 'api'],
        hide: ['sched', 'etcd', 'ctrl'],
        hot: ['you-api'],
        packets: [{ path: ['you', 'api'], label: 'replicas: 3', tone: 'req' }],
        zones: [cpZone],
      },
    },
    {
      label: 'API server',
      tag: 'concept',
      title: 'The API server: the front desk',
      body:
        'The cluster has a “brain” called the **control plane**. Its front desk is the **API server**. Every request goes through it: yours from `kubectl`, and every part of the cluster talking to every other part. It checks who you are and whether you are allowed. Then it saves the request.',
      analogy: 'It’s like the restaurant’s front desk. Every order, complaint and staff message passes through it, and it checks you’re allowed in first.',
      deeper:
        '`kube-apiserver` exposes a REST API (`/apis/apps/v1/namespaces/taskboard/deployments`). Each request goes through **authentication** (on AKS: Entra ID via `kubelogin`), **authorization** (Kubernetes RBAC or Azure RBAC) and **admission control** (defaulting, validation, policies like Azure Policy/Gatekeeper), then is persisted to etcd.\n\nComponents never talk to etcd directly and rarely to each other: they **watch** the API server for changes.',
      scene: {
        active: ['api'],
        hide: ['sched', 'ctrl'],
        hot: ['you-api', 'api-etcd'],
        packets: [{ path: ['you', 'api', 'etcd'], label: 'Deployment saved', tone: 'req' }],
        zones: [cpZone],
      },
    },
    {
      label: 'etcd',
      tag: 'concept',
      title: 'etcd: the cluster’s memory',
      body:
        '**etcd** is a small, very careful database. It remembers everything about the cluster: what you asked for and what is running right now. If etcd forgets, the cluster forgets. So it keeps several copies and they must agree before anything is saved. Only the API server talks to it.',
      analogy: 'It’s the restaurant’s order book. Every order is written there, and the managers all check the same book before acting.',
      deeper:
        'etcd is a distributed key-value store using the **Raft** consensus algorithm; it runs as 3 or 5 members so a majority (quorum) survives a failure. Keys look like `/registry/deployments/taskboard/taskboard-api`.\n\nOn AKS, Microsoft runs and backs up etcd for you. On self-managed clusters, `etcdctl snapshot save` backups are essential, and Secrets should be encrypted at rest there (AKS supports KMS encryption with Key Vault).',
      scene: {
        active: ['etcd'],
        hide: ['sched', 'ctrl'],
        hot: ['api-etcd'],
        packets: [
          { path: ['api', 'etcd'], label: 'write', tone: 'data' },
          { path: ['etcd', 'api'], label: 'ok', tone: 'ok', delay: 1.2 },
        ],
        zones: [cpZone],
      },
    },
    {
      label: 'Scheduler',
      tag: 'concept',
      title: 'The scheduler picks a server',
      body:
        'Three new API copies need homes. The **scheduler** decides which server, called a **node**, each one goes to. It looks at which nodes have enough room (memory and CPU power) and spreads the copies out. That way one broken node can’t take down all of TaskBoard.',
      analogy: 'It’s like the shift planner who looks at which kitchen stations are free and gives each new cook a spot, never putting everyone at the same stove.',
      deeper:
        '`kube-scheduler` watches for pods with no `spec.nodeName`. It **filters** nodes that can’t fit the pod (resource requests, taints, node selectors, affinity), then **scores** the rest (spreading, least-allocated) and **binds** the pod to the winner via the API server.\n\nSpreading across nodes and zones is controlled with `topologySpreadConstraints`. If no node fits, the pod stays `Pending`, which on AKS can trigger the cluster autoscaler.',
      scene: {
        active: ['sched'],
        hide: ['ctrl'],
        hot: ['api-sched'],
        packets: [
          { path: ['api', 'sched'], label: '3 pods need a node', tone: 'ctrl' },
          { path: ['sched', 'api'], label: 'node1, node1, node2', tone: 'ok', delay: 1.3 },
        ],
        zones: [cpZone, nodeZone],
      },
    },
    {
      label: 'Controllers',
      tag: 'concept',
      title: 'Controllers keep checking',
      body:
        '**Controllers** are little helpers that never stop checking. Each one asks, over and over: “Is reality the same as what was asked for?” Wanted 3 TaskBoard copies but only 2 are running? It asks for one more. Too many? It removes one. This loop of checking and fixing runs all day.',
      analogy: 'It’s like a floor manager who walks the kitchen every minute, counting cooks. One missing? They call in a replacement straight away.',
      deeper:
        '`kube-controller-manager` runs many control loops: Deployment, ReplicaSet, Node, Job, EndpointSlice and more. Each follows **observe → diff → act**:\n\n- observe: watch objects via the API server\n- diff: compare `spec` with `status`\n- act: create or delete objects\n\nThis **reconciliation loop** is the core Kubernetes pattern; operators and CRDs (like Argo CD or cert-manager) extend it to your own resources.',
      callout: { kind: 'tip', text: 'Kubernetes never “finishes”. It keeps comparing and fixing, forever.' },
      scene: {
        active: ['ctrl'],
        hot: ['api-ctrl'],
        packets: [
          { path: ['ctrl', 'api'], label: 'want 3, have 2', tone: 'ctrl' },
          { path: ['api', 'ctrl'], label: 'create 1 pod', tone: 'req', delay: 1.3 },
        ],
        zones: [cpZone, nodeZone],
      },
    },
    {
      label: 'Workers',
      tag: 'concept',
      title: 'Worker nodes do the real work',
      body:
        'The **worker nodes** are the servers where TaskBoard actually runs. Each has a helper called the **kubelet**. It asks the API server, “Which pods are mine?” Then it tells the **container runtime** (the program that starts containers) to run them. It keeps reporting back: “All healthy here.”',
      analogy: 'The kitchen stations are the nodes. Each has a station chief (the kubelet) who reads the order board and gets the cooks working.',
      deeper:
        'Each node runs:\n\n- **kubelet**: watches pods bound to its node, pulls images, starts containers via the **CRI**, runs probes, reports status\n- **containerd**: the container runtime on AKS\n- **kube-proxy** (or Cilium eBPF on AKS): implements Service networking\n\nOn AKS, nodes are VMs in a **VM Scale Set** per node pool; TaskBoard runs on the user pool (2–5 nodes), system add-ons on the system pool.',
      scene: {
        active: ['n1', 'n2', 'p1', 'p2', 'p3'],
        hot: ['api-n1', 'api-n2'],
        packets: [
          { path: ['api', 'n1', 'p1'], label: 'run pod', tone: 'req' },
          { path: ['api', 'n2', 'p3'], label: 'run pod', tone: 'req', delay: 0.6 },
        ],
        zones: [cpZone, nodeZone],
      },
    },
    {
      label: 'Self-healing',
      tag: 'example',
      title: 'A node dies, TaskBoard keeps going',
      body:
        'At 3 a.m., Node 2 suddenly breaks. Its TaskBoard copy is gone. Nobody wakes up. The controllers notice there are only 2 copies, not 3. The scheduler picks Node 1, which has room. A new copy starts there in seconds. Users never notice.',
      analogy: 'A cook goes home sick mid-shift. The floor manager spots it, and a cook from another station takes over before any order is late.',
      deeper:
        'The node stops sending heartbeats (Lease objects); after the grace period the node controller marks it `NotReady` and taints it. Pods on it are evicted (by default after about 5 minutes via `tolerationSeconds: 300`), the ReplicaSet controller sees 2/3 ready and creates a replacement, and the scheduler binds it to a healthy node.\n\nOn AKS, node auto-repair and the VM Scale Set can also replace the broken VM itself.',
      callout: { kind: 'key', text: 'You declare “3 copies”. Kubernetes keeps it true, even when machines fail.' },
      scene: {
        active: ['ctrl', 'sched', 'n1'],
        dim: ['n2', 'p3'],
        hot: ['api-n1'],
        packets: [
          { path: ['n2', 'api'], label: 'heartbeat', tone: 'bad', lost: true },
          { path: ['api', 'n1'], label: 'new api pod', tone: 'ok', delay: 2 },
        ],
        notes: [{ at: 'n2', text: 'NotReady', tone: 'bad', pos: 'bottom' }],
        zones: [cpZone, nodeZone],
      },
    },
    {
      label: 'AKS',
      tag: 'tradeoff',
      title: 'AKS looks after the brain for you',
      body:
        'Running the control plane yourself is hard work. With **AKS** (Azure’s ready-made Kubernetes), Microsoft runs the control plane for you: the API server, etcd, scheduler and controllers. You look after the worker nodes and your apps. TaskBoard’s cluster `aks-taskboard` works exactly like this.',
      analogy: 'It’s like renting a restaurant where the head office supplies the managers and the order book. You just bring the cooks and the recipes.',
      deeper:
        'Create and connect:\n\n`az aks create -g rg-taskboard-prod -n aks-taskboard --tier standard --node-count 2 --enable-cluster-autoscaler --min-count 2 --max-count 5`\n`az aks get-credentials -g rg-taskboard-prod -n aks-taskboard`\n\nThe control plane is hidden and managed; the **Standard** tier adds a financially backed uptime SLA. You still own node pool upgrades (or auto-upgrade channels), workload config and costs for the node VMs.',
      scene: {
        active: ['api', 'sched', 'etcd', 'ctrl'],
        zones: [cpZone, nodeZone],
        notes: [{ at: 'sched', text: 'Microsoft runs this part', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Running many containers by hand doesn’t scale.\n- You tell Kubernetes the **desired state**; it keeps reality matching it.\n- The **control plane**: API server, etcd, scheduler, controllers.\n- **Worker nodes** run pods with the kubelet and a container runtime.\n- On **AKS**, Microsoft runs the control plane for you.',
      deeper:
        '- Declarative `spec` vs observed `status`, reconciled by controllers.\n- kube-apiserver (authn, authz, admission) → etcd (Raft); kube-scheduler (filter, score, bind); kube-controller-manager.\n- kubelet + containerd (+ kube-proxy or Cilium) on every node.\n- Node failure → NotReady → eviction → ReplicaSet recreates pods elsewhere.\n- `az aks get-credentials`, then `kubectl get nodes`.',
      scene: {
        active: ['you', 'api', 'sched', 'etcd', 'ctrl', 'n1', 'n2', 'p1', 'p2', 'p3'],
        zones: [cpZone, nodeZone],
      },
    },
  ],
  devNotes: [
    'Think declaratively: commit manifests (or Helm charts) to git and apply them, instead of running imperative `kubectl run`/`kubectl edit` in production.',
    'Run at least 2–3 replicas spread across nodes (and availability zones) with `topologySpreadConstraints`; one replica means a node failure is an outage.',
    'Keep the AKS system node pool for system add-ons and run apps on user pools, so a noisy app can’t starve CoreDNS or metrics-server.',
    'Use `kubectl describe` and `kubectl get events -n taskboard --sort-by=.lastTimestamp` first when something is stuck; events show scheduler and kubelet decisions.',
  ],
  interview: [
    {
      q: 'Describe the main components of the Kubernetes control plane.',
      a: 'The **API server** is the only entry point: it authenticates, authorises and admits requests and persists objects. **etcd** is the consistent key-value store holding cluster state. The **scheduler** assigns unscheduled pods to nodes by filtering and scoring. The **controller manager** runs reconciliation loops (Deployment, ReplicaSet, Node, Job…). On worker nodes, the **kubelet** runs pods through the container runtime and reports status.',
    },
    {
      q: 'What does “declarative” mean in Kubernetes, and why does it matter?',
      a: 'You describe the desired end state (3 replicas of image X) rather than the steps to reach it. Controllers continuously compare `spec` with `status` and act on the difference, so the system self-heals and re-applying the same manifest is idempotent. It also makes configuration versionable in git, which enables GitOps tools like Argo CD.',
    },
    {
      q: 'What happens when a worker node fails?',
      a: 'The kubelet stops renewing its heartbeat lease, so the node controller marks the node NotReady and adds a taint. After the toleration period (default 300 s) pods are evicted; the owning ReplicaSet sees fewer ready replicas and creates new pods, which the scheduler places on healthy nodes. On AKS, node auto-repair may also reimage or replace the VM. Stateful workloads need extra care because of volume attachments.',
    },
  ],
  pitfalls: [
    'Thinking Kubernetes makes a single-replica app highly available; it only restarts it, with downtime.',
    'Treating AKS as fully managed: the control plane is, but node upgrades, sizing, add-ons and workload security are still yours.',
    'Editing live objects with `kubectl edit` so the cluster drifts from what is in git.',
  ],
};

/* ───────────────────────── Lesson: Pods & Deployments (topology) ───────────────────────── */
const podsDeployments: Lesson = {
  id: 'dv-pods-deployments',
  title: 'Pods, ReplicaSets & Deployments',
  minutes: 12,
  level: 'Beginner',
  summary: 'A pod is the smallest thing Kubernetes runs; a ReplicaSet keeps a set number of pods alive; a Deployment manages ReplicaSets so TaskBoard can be updated safely.',
  bigIdea: 'A Deployment is like a team leader with a staffing rule: the leader (Deployment) gives a supervisor (ReplicaSet) a crew size, and the supervisor makes sure exactly that many workers (pods) are always on shift.',
  learn: [
    'What a pod is, and why it is the smallest unit',
    'Why pods are disposable',
    'How a ReplicaSet keeps a fixed number of pods',
    'How a Deployment manages versions with ReplicaSets',
    'How labels, selectors and `kubectl get pods` fit in',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'you', kind: 'laptop', x: 80, y: 220, label: 'kubectl', sub: 'apply -f', info: 'Sends the Deployment manifest to the cluster.' },
      { id: 'dep', kind: 'k8s', x: 230, y: 220, label: 'Deployment', sub: 'taskboard-api', info: 'Declares: 3 replicas of taskboard-api:3f2a1c9, with labels app=taskboard-api.' },
      { id: 'rs', kind: 'k8s', x: 390, y: 220, label: 'ReplicaSet', sub: 'taskboard-api-7d9f', info: 'Created by the Deployment; keeps exactly 3 matching pods running.' },
      { id: 'pa', kind: 'pod', x: 570, y: 90, label: 'Pod a', sub: '10.244.1.12', info: 'Runs the taskboard-api container on :3000.' },
      { id: 'pb', kind: 'pod', x: 570, y: 220, label: 'Pod b', sub: '10.244.1.13', info: 'Another identical copy.' },
      { id: 'pc', kind: 'pod', x: 570, y: 350, label: 'Pod c', sub: '10.244.2.7', info: 'The third copy, on another node.' },
      { id: 'pd', kind: 'pod', x: 710, y: 350, label: 'Pod d', sub: '10.244.1.20', info: 'The replacement created after Pod c died.' },
    ],
    links: [
      { from: 'you', to: 'dep' },
      { from: 'dep', to: 'rs' },
      { from: 'rs', to: 'pa' },
      { from: 'rs', to: 'pb' },
      { from: 'rs', to: 'pc' },
      { from: 'rs', to: 'pd' },
    ],
  },
  steps: [
    {
      label: 'Pod',
      tag: 'concept',
      title: 'A pod: the smallest thing Kubernetes runs',
      body:
        'Kubernetes doesn’t run bare containers. It wraps them in a **pod** (a small wrapper around one or more containers). Usually one pod holds one container: here, the TaskBoard API on port 3000. The pod gets its own address inside the cluster, like `10.244.1.12`. Containers in the same pod share that address.',
      analogy: 'Think of a pod as a worker’s locker and workstation. The worker (container) uses it, and any helper sharing the station uses the same desk and phone number.',
      deeper:
        'A pod is one or more containers that share a network namespace (one IP, one port space, `localhost` between them) and can share volumes. Helper containers are called **sidecars** (e.g. a log shipper), and **init containers** run to completion before the app starts.\n\nYou rarely create pods directly: `kubectl run` is for experiments. Inspect one with `kubectl get pod -o wide -n taskboard`.',
      scene: {
        active: ['pa'],
        hide: ['dep', 'rs', 'pb', 'pc', 'pd'],
        notes: [{ at: 'pa', text: 'container taskboard-api\nport 3000', pos: 'bottom' }],
      },
    },
    {
      label: 'Disposable',
      tag: 'problem',
      title: 'Pods don’t come back on their own',
      body:
        'Pods are **disposable**. If a lone pod’s server dies, the pod is simply gone. Nobody makes a new one. And a new pod would get a new address anyway. So you never create pods one by one for TaskBoard. You need something that watches them and keeps the right number running.',
      analogy: 'A temp worker who leaves doesn’t send a replacement. Someone has to notice and hire a new one.',
      deeper:
        'A “naked” pod is bound to one node for life. The kubelet restarts crashed containers inside it (per `restartPolicy`), but if the node fails or the pod is evicted or deleted, nothing recreates it. Replacement pods get new names and new IPs.\n\nTreat pods like **cattle, not pets**: identical, replaceable, never hand-tuned. Stable identity comes from Services (next lesson) or StatefulSets.',
      scene: {
        active: ['pa'],
        hide: ['dep', 'rs', 'pb', 'pc', 'pd'],
        dim: ['pa'],
        notes: [{ at: 'pa', text: 'node died → pod gone\nnobody replaces it', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'ReplicaSet',
      tag: 'concept',
      title: 'A ReplicaSet keeps the count',
      body:
        'A **ReplicaSet** has one job: keep a set number of identical pods running. TaskBoard asks for **3**. If there are 2, it makes another. If there are 4, it removes one. It finds “its” pods by their **labels** (name tags stuck on each pod). You’ll meet labels in a moment.',
      analogy: 'It’s like a shift supervisor whose only rule is “3 workers on the line, always.” They count heads and fix the number.',
      deeper:
        'A ReplicaSet has `replicas`, a `selector` (e.g. `matchLabels: { app: taskboard-api }`) and a pod `template`. Its controller counts pods matching the selector and creates or deletes pods to reach `replicas`.\n\nYou almost never create ReplicaSets yourself: Deployments create and manage them. You’ll still see them in `kubectl get rs -n taskboard`.',
      scene: {
        active: ['rs', 'pa', 'pb', 'pc'],
        hide: ['dep', 'pd'],
        hot: ['rs-pa', 'rs-pb', 'rs-pc'],
        packets: [
          { path: ['rs', 'pb'], label: 'create', tone: 'req' },
          { path: ['rs', 'pc'], label: 'create', tone: 'req', delay: 0.5 },
        ],
      },
    },
    {
      label: 'Deployment',
      tag: 'concept',
      title: 'A Deployment manages the whole thing',
      body:
        'On top sits the **Deployment**. This is what you actually write for TaskBoard. It says: “run 3 copies of image `taskboard-api:3f2a1c9`.” The Deployment creates a ReplicaSet, and the ReplicaSet creates the pods. When you release a new version, the Deployment handles the change safely.',
      analogy: 'The team leader decides the plan (“3 workers, using the new recipe”). The supervisor carries it out, and the workers do the cooking.',
      deeper:
        '```yaml\napiVersion: apps/v1\nkind: Deployment\nmetadata: { name: taskboard-api, namespace: taskboard }\nspec:\n  replicas: 3\n  selector: { matchLabels: { app: taskboard-api } }\n  template:\n    metadata: { labels: { app: taskboard-api } }\n    spec: { containers: [{ name: api, image: taskboardacr.azurecr.io/taskboard-api:3f2a1c9, ports: [{ containerPort: 3000 }] }] }\n```\n\nApply it with `kubectl apply -f api-deployment.yaml`.',
      callout: { kind: 'key', text: 'You write the Deployment. It makes the ReplicaSet. The ReplicaSet makes the pods.' },
      scene: {
        active: ['you', 'dep', 'rs'],
        hide: ['pd'],
        hot: ['you-dep', 'dep-rs'],
        packets: [
          { path: ['you', 'dep', 'rs'], label: 'replicas: 3', tone: 'req' },
          { path: ['rs', 'pa'], label: 'pod', tone: 'ok', delay: 2.3 },
        ],
      },
    },
    {
      label: 'Labels',
      tag: 'technique',
      title: 'Labels and selectors: name tags',
      body:
        'Every TaskBoard API pod wears **labels** (little name tags), like `app=taskboard-api`. A **selector** is a search: “find every pod with the tag `app=taskboard-api`.” That is how the ReplicaSet knows which pods to count. Later, Services use the same trick to find pods to send traffic to.',
      analogy: 'It’s like staff wearing coloured badges. “Everyone with a red API badge, come here!” gathers exactly the right team.',
      deeper:
        'Labels are key/value pairs on any object; selectors match them. Try:\n\n`kubectl get pods -n taskboard -l app=taskboard-api --show-labels`\n\nUse the recommended labels (`app.kubernetes.io/name`, `app.kubernetes.io/version`, `app.kubernetes.io/part-of: taskboard`) for tooling. A Deployment’s `selector` is **immutable** and must match its template’s labels; overlapping selectors between workloads cause controllers to fight over pods.',
      scene: {
        active: ['pa', 'pb', 'pc'],
        hide: ['pd'],
        tables: [
          {
            title: 'Pod labels',
            cols: ['Label', 'Value'],
            rows: [
              ['app', 'taskboard-api'],
              ['pod-template-hash', '7d9f'],
              ['app.kubernetes.io/part-of', 'taskboard'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Self-heal',
      tag: 'example',
      title: 'A pod dies, a new one appears',
      body:
        'Pod c crashes and is deleted. Now only 2 TaskBoard pods are running, but the ReplicaSet wants 3. Within seconds it creates **Pod d**, with a brand-new name and address. You did nothing. This is **self-healing**: Kubernetes fixes the difference between what you asked for and what is real.',
      analogy: 'A worker leaves the line. The supervisor counts 2, not 3, and immediately calls in a new worker.',
      deeper:
        'Try it: `kubectl delete pod taskboard-api-7d9f-xk2lp -n taskboard` and then `kubectl get pods -n taskboard -w`. You’ll see the old pod `Terminating` and a new one go `Pending → ContainerCreating → Running`.\n\nFor container crashes (not deletion) the kubelet restarts the container in place with exponential back-off, which shows as `CrashLoopBackOff` if it keeps failing.',
      scene: {
        active: ['rs', 'pd'],
        dim: ['pc'],
        hot: ['rs-pd'],
        packets: [{ path: ['rs', 'pd'], label: 'replace', tone: 'ok', delay: 0.6 }],
        notes: [
          { at: 'pc', text: 'deleted', tone: 'bad', pos: 'left' },
          { at: 'rs', text: 'want 3, have 2\n→ create 1', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'get pods',
      tag: 'technique',
      title: 'Looking at your pods',
      body:
        'To see TaskBoard’s pods, you type `kubectl get pods`. You get a little table: each pod’s name, how many of its containers are ready, its **status** and how many times it restarted. `Running` is good. Anything else is a clue to dig into.',
      analogy: 'It’s like the supervisor’s clipboard: who is on shift, who is ready, and who keeps calling in sick.',
      deeper:
        '`kubectl get pods -n taskboard -o wide` adds node and IP. Common statuses:\n\n- `Pending`: not scheduled yet (no room, or a PVC not bound)\n- `ImagePullBackOff`: wrong image name or tag, or no pull permission on ACR\n- `CrashLoopBackOff`: the app keeps exiting; check `kubectl logs --previous`\n- `OOMKilled`: exceeded its memory limit\n\n`kubectl describe pod <name>` shows events explaining why.',
      scene: {
        active: ['you'],
        hide: ['pc'],
        tables: [
          {
            title: 'kubectl get pods -n taskboard',
            cols: ['NAME', 'READY', 'STATUS', 'RESTARTS'],
            rows: [
              ['taskboard-api-7d9f-a1b2c', '1/1', 'Running', '0'],
              ['taskboard-api-7d9f-d3e4f', '1/1', 'Running', '0'],
              ['taskboard-api-7d9f-g5h6i', '1/1', 'Running', '0'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'New version',
      tag: 'technique',
      title: 'Updating TaskBoard to a new version',
      body:
        'A new image, `taskboard-api:v1.4.0`, is ready. You change the image in the Deployment. The Deployment makes a **new** ReplicaSet for the new version. It starts new pods a few at a time while removing old ones. TaskBoard stays online the whole time. If something goes wrong, you can roll back.',
      analogy: 'The team leader brings in workers trained on the new recipe one by one, sending old-recipe workers home as each new one is ready.',
      deeper:
        '`kubectl set image deployment/taskboard-api api=taskboardacr.azurecr.io/taskboard-api:v1.4.0 -n taskboard` (in practice, via Helm or GitOps).\n\nThe default strategy is `RollingUpdate` with `maxSurge: 25%` and `maxUnavailable: 25%`. Watch it with `kubectl rollout status deployment/taskboard-api -n taskboard`; undo with `kubectl rollout undo …`. Old ReplicaSets are kept (scaled to 0) as history, up to `revisionHistoryLimit`. Strategies are covered in chapter 8.',
      scene: {
        active: ['dep', 'rs', 'pd'],
        hot: ['dep-rs'],
        packets: [{ path: ['you', 'dep', 'rs', 'pd'], label: 'image v1.4.0', tone: 'data' }],
        notes: [{ at: 'dep', text: 'new ReplicaSet\nfor v1.4.0', pos: 'top' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **pod** wraps one or more containers and gets its own address.\n- Pods are disposable and don’t come back on their own.\n- A **ReplicaSet** keeps the number of pods right.\n- A **Deployment** manages ReplicaSets and safe updates.\n- **Labels** and **selectors** connect them; `kubectl get pods` shows the result.',
      deeper:
        '- Pod = shared network namespace + volumes; sidecars and init containers.\n- ReplicaSet = selector + replicas + template.\n- Deployment = ReplicaSets per revision, `RollingUpdate`, `rollout undo`.\n- Recommended `app.kubernetes.io/*` labels; selectors are immutable.\n- Triage: `get pods`, `describe pod`, `logs --previous`, `get events`.',
      scene: { active: ['dep', 'rs', 'pa', 'pb', 'pd'], hide: ['pc'] },
    },
  ],
  devNotes: [
    'Always deploy through a Deployment (or StatefulSet/Job), never bare pods; bare pods aren’t recreated after node failure.',
    'Use immutable image tags (`3f2a1c9`, `v1.4.0`), never `latest`, so a pod restart can’t silently pull different code.',
    'Add a PodDisruptionBudget (`minAvailable: 2`) for `taskboard-api` so node upgrades and drains never take all replicas down at once.',
    'For `ImagePullBackOff` on AKS, check the tag exists in ACR and that the cluster is attached (`az aks update --attach-acr taskboardacr`).',
  ],
  interview: [
    {
      q: 'What is the relationship between a Deployment, a ReplicaSet and a Pod?',
      a: 'A **Deployment** declares the desired app state (image, replicas, update strategy). For each revision of its pod template it creates a **ReplicaSet**, which keeps the specified number of **Pods** matching its label selector. During a rolling update the Deployment scales the new ReplicaSet up and the old one down; old ReplicaSets stay at zero replicas to enable `kubectl rollout undo`.',
    },
    {
      q: 'Your pod is in CrashLoopBackOff. How do you debug it?',
      a: 'Run `kubectl describe pod` for events and the last exit code (e.g. 137 = OOMKilled, 1 = app error), then `kubectl logs <pod> --previous` to read the crashed container’s output. Common causes: a missing env var or Secret, the DB being unreachable, a failing liveness probe killing a slow-starting app, or a wrong command. Reproduce locally with the same image and env if needed.',
    },
    {
      q: 'Why are pods considered ephemeral, and how do clients reach them reliably?',
      a: 'Pods can be rescheduled, evicted or replaced at any time, and each replacement gets a new name and IP. So nothing should depend on a pod’s identity. Clients use a **Service**, which selects pods by label and provides a stable virtual IP and DNS name, load-balancing across whichever pods are currently ready. Workloads that need stable identity use StatefulSets.',
    },
  ],
  pitfalls: [
    'Changing labels in a Deployment’s pod template without matching the (immutable) selector, which fails the apply.',
    'Scaling with `kubectl scale` while Helm or Argo CD manages the replicas: the next sync silently reverts it.',
    'Running a single replica and calling it highly available.',
  ],
};

/* ───────────────────────── Lesson: Services & Ingress (topology) ───────────────────────── */
const clusterZone = { label: 'AKS cluster · namespace taskboard', x: 260, y: 30, w: 410, h: 400, tone: 'req' as const };

const servicesIngress: Lesson = {
  id: 'dv-services-ingress',
  title: 'Services & Ingress',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Services give TaskBoard’s ever-changing pods one stable address and name; an Ingress routes `taskboard.example.com` to the right Service over HTTPS.',
  bigIdea: 'Services and Ingress are like a hotel: guests come through one main entrance (Ingress), the receptionist sends them to the right department (Service), and the department’s phone number never changes even when the staff behind it do (pods).',
  learn: [
    'Why pods need a stable address',
    'The Service types: ClusterIP, NodePort and LoadBalancer',
    'How cluster DNS names like `taskboard-api.taskboard.svc.cluster.local` work',
    'How an Ingress routes `/` to the web app and `/api` to the API',
    'How TLS certificates make it HTTPS',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'browser', x: 70, y: 220, label: 'Browser', sub: 'taskboard.example.com', info: 'A user opening TaskBoard.' },
      { id: 'dns', kind: 'dns', x: 190, y: 80, label: 'DNS', sub: 'A → 20.204.x.x', info: 'taskboard.example.com points to the public IP of the ingress load balancer.' },
      { id: 'lb', kind: 'lb', x: 190, y: 220, label: 'Azure LB', sub: 'public IP', info: 'Azure Load Balancer created by the ingress controller’s LoadBalancer Service.' },
      { id: 'ing', kind: 'gateway', x: 320, y: 220, label: 'Ingress', sub: 'NGINX controller', info: 'Reads Ingress rules and routes HTTP(S) by host and path.' },
      { id: 'cert', kind: 'cert', x: 320, y: 80, label: 'cert-manager', sub: 'Let’s Encrypt', info: 'Gets and renews the TLS certificate, stored as a Secret.' },
      { id: 'sweb', kind: 'lb', x: 460, y: 100, label: 'svc web', sub: 'ClusterIP :80', info: 'Service taskboard-web: stable IP in front of the nginx pods.' },
      { id: 'sapi', kind: 'lb', x: 460, y: 320, label: 'svc api', sub: 'ClusterIP :80 → 3000', info: 'Service taskboard-api: stable IP and DNS name in front of the API pods.' },
      { id: 'web', kind: 'pod', x: 600, y: 100, label: 'web pods', sub: 'nginx :80 ×2', info: 'taskboard-web: static React files served by nginx.' },
      { id: 'a1', kind: 'pod', x: 600, y: 260, label: 'api pod', sub: '10.244.1.12:3000', info: 'One taskboard-api pod.' },
      { id: 'a2', kind: 'pod', x: 600, y: 380, label: 'api pod', sub: '10.244.2.7:3000', info: 'Another taskboard-api pod.' },
      { id: 'pg', kind: 'db', x: 740, y: 320, label: 'taskboard-pg', sub: 'private, :5432', info: 'Azure Database for PostgreSQL Flexible Server, private access in the VNet.' },
    ],
    links: [
      { from: 'user', to: 'dns', dashed: true },
      { from: 'user', to: 'lb' },
      { from: 'lb', to: 'ing' },
      { from: 'cert', to: 'ing', dashed: true },
      { from: 'ing', to: 'sweb' },
      { from: 'ing', to: 'sapi' },
      { from: 'sweb', to: 'web' },
      { from: 'sapi', to: 'a1' },
      { from: 'sapi', to: 'a2' },
      { from: 'a1', to: 'pg' },
      { from: 'a2', to: 'pg' },
    ],
  },
  steps: [
    {
      label: 'Moving target',
      tag: 'problem',
      title: 'Pod addresses keep changing',
      body:
        'Each TaskBoard API pod has its own address, like `10.244.1.12`. But pods come and go. A replaced pod gets a **new** address. If the web app remembered old addresses, it would soon be calling empty rooms. There are also 3 pods: which one should it call? We need one address that never changes.',
      analogy: 'Imagine phoning a hotel worker on their personal mobile. When they change shift or leave, your call goes nowhere. You need the department’s main number.',
      deeper:
        'Pod IPs come from the pod CIDR (with Azure CNI Overlay, e.g. `10.244.0.0/16`) and change on every reschedule. Hard-coding them, or even caching DNS of individual pods, breaks on the next rollout.\n\nClients need (1) a **stable virtual IP and name** and (2) **load balancing** across only the pods that are currently ready. That is exactly what a Service provides.',
      scene: {
        active: ['a1', 'a2'],
        hide: ['dns', 'lb', 'ing', 'cert', 'sweb', 'sapi'],
        notes: [{ at: 'a1', text: 'new pod, new IP!', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'ClusterIP',
      tag: 'concept',
      title: 'A Service: one address that stays',
      body:
        'A **Service** gives a group of pods one steady address and name. The `taskboard-api` Service finds the API pods by their label, `app=taskboard-api`. Anyone inside the cluster calls the Service, and it passes each request to one of the healthy pods. Pods can change; the Service address stays the same.',
      analogy: 'It’s the hotel department’s main phone number. Whoever is on shift picks up, and the number never changes.',
      deeper:
        '```yaml\nkind: Service\nmetadata: { name: taskboard-api, namespace: taskboard }\nspec:\n  type: ClusterIP\n  selector: { app: taskboard-api }\n  ports: [{ port: 80, targetPort: 3000 }]\n```\n\nThe Service gets a virtual IP (e.g. `10.0.142.17`). The EndpointSlice controller lists ready pod IPs, and kube-proxy (iptables/IPVS) or Cilium eBPF on each node load-balances connections to them. Check with `kubectl get endpointslices -n taskboard`.',
      callout: { kind: 'key', text: 'Pods change. The Service address and name stay the same.' },
      scene: {
        active: ['sapi'],
        hide: ['dns', 'lb', 'ing', 'cert', 'sweb', 'web'],
        hot: ['sapi-a1', 'sapi-a2'],
        packets: [
          { path: ['sapi', 'a1'], label: 'GET /api/tasks', tone: 'req' },
          { path: ['sapi', 'a2'], label: 'GET /api/tasks', tone: 'req', delay: 1.2 },
        ],
      },
    },
    {
      label: 'DNS name',
      tag: 'concept',
      title: 'Every Service gets a name',
      body:
        'Numbers are hard to remember, so every Service also gets a **DNS name** (a name the cluster turns into the address). Inside the `taskboard` area, a pod can simply call `http://taskboard-api`. From anywhere in the cluster, the full name is `taskboard-api.taskboard.svc.cluster.local`.',
      analogy: 'Instead of dialling a long number, you just ask the switchboard for “the API department”, and it connects you.',
      deeper:
        'CoreDNS in the cluster serves records for Services: `<service>.<namespace>.svc.cluster.local`. Pods get a `/etc/resolv.conf` search list (`taskboard.svc.cluster.local svc.cluster.local …`), so short names work in the same namespace and `taskboard-api.taskboard` works across namespaces.\n\nIn the microservices version, `tasks-service` calls `http://users-service.taskboard.svc.cluster.local/users/42`. Headless Services (`clusterIP: None`) return pod IPs directly, used by StatefulSets.',
      scene: {
        active: ['sapi', 'web'],
        hide: ['dns', 'lb', 'ing', 'cert'],
        tables: [
          {
            title: 'Cluster DNS',
            cols: ['Name', 'Resolves to'],
            rows: [
              ['taskboard-api', '10.0.142.17'],
              ['taskboard-api.taskboard', '10.0.142.17'],
              ['taskboard-api.taskboard.svc.cluster.local', '10.0.142.17'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Types',
      tag: 'concept',
      title: 'Three kinds of Service',
      body:
        'Services come in three main kinds. **ClusterIP** is only reachable inside the cluster: perfect for the TaskBoard API. **NodePort** opens the same port on every server. **LoadBalancer** asks Azure for a real public address that the internet can reach. TaskBoard uses just **one** LoadBalancer, for its front door.',
      analogy: 'ClusterIP is an internal phone extension. NodePort is a side door on every floor. LoadBalancer is the hotel’s public phone number in the phone book.',
      deeper:
        '- **ClusterIP** (default): virtual IP inside the cluster only.\n- **NodePort**: also opens a port (30000–32767) on every node’s IP; mostly a building block.\n- **LoadBalancer**: also provisions a cloud load balancer. On AKS this creates a frontend on the Azure Standard Load Balancer with a public IP (or internal with `service.beta.kubernetes.io/azure-load-balancer-internal: "true"`).\n\nThere is also **ExternalName** (a DNS CNAME to an outside host).',
      scene: {
        active: ['lb', 'sapi', 'sweb'],
        hide: ['dns', 'cert', 'ing'],
        tables: [
          {
            title: 'Service types',
            cols: ['Type', 'Reachable from'],
            rows: [
              ['ClusterIP', 'inside the cluster'],
              ['NodePort', 'every node’s IP : 30000+'],
              ['LoadBalancer', 'the internet (Azure LB)'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Ingress',
      tag: 'concept',
      title: 'One front door: the Ingress',
      body:
        'A public address for every Service would be costly and messy. Instead, TaskBoard has one front door, the **Ingress** (a set of rules for incoming web traffic). An **ingress controller** (a smart traffic director) reads the rules. One public address leads to it, and it sends each request to the right Service inside.',
      analogy: 'It’s the hotel’s main entrance and reception desk. Every guest comes in one door, and reception points them to the right department.',
      deeper:
        'An **Ingress** object only holds rules; an **ingress controller** enforces them. TaskBoard uses an NGINX-based controller (on AKS, the managed **application routing add-on**), exposed by a single `LoadBalancer` Service.\n\nAzure-native alternative: **Application Gateway for Containers**. The newer Kubernetes **Gateway API** (`Gateway`, `HTTPRoute`) is the successor to Ingress, and the community ingress-nginx project has been retired, so new clusters should plan for Gateway API.',
      scene: {
        active: ['ing', 'lb'],
        hide: ['dns', 'cert'],
        hot: ['user-lb', 'lb-ing'],
        packets: [{ path: ['user', 'lb', 'ing'], label: 'HTTPS', tone: 'req' }],
      },
    },
    {
      label: 'Routing',
      tag: 'technique',
      title: '`/` to the web, `/api` to the API',
      body:
        'TaskBoard’s Ingress has two simple rules. Anything starting with `/api` goes to the **API** Service. Everything else, `/`, goes to the **web** Service, which sends back the React app’s files. So one website address serves both the screens and the data.',
      analogy: 'Reception says: “Questions about bookings? Second floor. Everything else? The lobby.”',
      deeper:
        '```yaml\nkind: Ingress\nmetadata: { name: taskboard, namespace: taskboard }\nspec:\n  ingressClassName: webapprouting.kubernetes.azure.com\n  rules:\n  - host: taskboard.example.com\n    http: { paths: [\n      { path: /api, pathType: Prefix, backend: { service: { name: taskboard-api, port: { number: 80 } } } },\n      { path: /, pathType: Prefix, backend: { service: { name: taskboard-web, port: { number: 80 } } } } ] }\n```\n\nThe longest matching prefix wins, so `/api/tasks` goes to the API.',
      scene: {
        active: ['ing', 'sweb', 'sapi'],
        hide: ['dns', 'cert'],
        hot: ['ing-sweb', 'ing-sapi'],
        packets: [
          { path: ['ing', 'sweb', 'web'], label: 'GET /', tone: 'req' },
          { path: ['ing', 'sapi', 'a1'], label: 'GET /api/tasks', tone: 'data', delay: 1.4 },
        ],
      },
    },
    {
      label: 'TLS',
      tag: 'technique',
      title: 'HTTPS with a free certificate',
      body:
        'TaskBoard must use **HTTPS**, so nobody can spy on your tasks. That needs a **certificate** (a digital ID card proving the site is really `taskboard.example.com`). **cert-manager** asks **Let’s Encrypt** for a free one and renews it before it expires. The ingress uses it to lock the connection.',
      analogy: 'It’s like the hotel showing an official licence at the entrance, renewed automatically every few months, so guests know it’s the real hotel.',
      deeper:
        'Add to the Ingress:\n\n`metadata.annotations: { cert-manager.io/cluster-issuer: letsencrypt-prod }`\n`spec.tls: [{ hosts: [taskboard.example.com], secretName: taskboard-tls }]`\n\ncert-manager completes an ACME HTTP-01 (or DNS-01) challenge, stores the certificate and key in Secret `taskboard-tls`, and renews about 30 days before the 90-day expiry. TLS terminates at the ingress; traffic inside the cluster is plain HTTP unless you add a service mesh for mTLS.',
      callout: { kind: 'tip', text: 'Certificates expire. cert-manager renews them automatically, so a forgotten renewal never takes TaskBoard down.' },
      scene: {
        active: ['cert', 'ing'],
        hide: ['dns'],
        hot: ['cert-ing'],
        packets: [{ path: ['cert', 'ing'], label: 'taskboard-tls', tone: 'ok' }],
        notes: [{ at: 'cert', text: 'valid 90 days\nauto-renew', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Full trip',
      tag: 'example',
      title: 'One request, start to finish',
      body:
        'You open TaskBoard and it loads your tasks. Here is the trip. Your browser looks up the name with **DNS**. It goes to Azure’s load balancer, then to the Ingress, which unlocks HTTPS. `/api/tasks` goes to the API Service, then to one API pod. The pod asks the database, and the answer travels all the way back.',
      analogy: 'The guest finds the hotel’s address, walks in the main door, reception points them to the right department, and a staff member fetches what they asked for.',
      deeper:
        '- DNS: `taskboard.example.com` → public IP of the ingress LB.\n- TCP + TLS to Azure Load Balancer → ingress controller pod.\n- Ingress matches host and `/api` prefix → Service `taskboard-api`.\n- kube-proxy/Cilium picks a ready endpoint → pod `10.244.1.12:3000`.\n- Express handler runs `SELECT * FROM tasks` against `taskboard-pg` over its private endpoint in `vnet-taskboard`.\n- JSON returns the same way.',
      scene: {
        active: ['user', 'pg'],
        hot: ['user-lb', 'lb-ing', 'ing-sapi', 'sapi-a1', 'a1-pg'],
        packets: [
          { path: ['user', 'dns'], label: 'lookup', tone: 'ctrl' },
          { path: ['user', 'lb', 'ing', 'sapi', 'a1', 'pg'], label: 'GET /api/tasks', tone: 'req', delay: 1.2 },
          { path: ['pg', 'a1', 'sapi', 'ing', 'lb', 'user'], label: '200 [tasks]', tone: 'res', delay: 7 },
        ],
        zones: [clusterZone],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Pod addresses change, so you need a **Service**.\n- **ClusterIP** for inside, **NodePort** on every server, **LoadBalancer** for the internet.\n- Every Service gets a DNS name like `taskboard-api.taskboard.svc.cluster.local`.\n- One **Ingress** sends `/` to the web and `/api` to the API.\n- **cert-manager** keeps HTTPS working.',
      deeper:
        '- Service = label selector + virtual IP + EndpointSlices of ready pods.\n- `port: 80 → targetPort: 3000`; types ClusterIP / NodePort / LoadBalancer / ExternalName.\n- CoreDNS: `<svc>.<ns>.svc.cluster.local`.\n- Ingress rules + an ingress controller (application routing / NGINX, or Application Gateway for Containers); Gateway API is the successor.\n- TLS via cert-manager and Let’s Encrypt, Secret `taskboard-tls`.',
      scene: { active: ['user', 'dns', 'lb', 'ing', 'cert', 'sweb', 'sapi', 'web', 'a1', 'a2', 'pg'], zones: [clusterZone] },
    },
  ],
  devNotes: [
    'Keep internal Services as `ClusterIP` and expose only the ingress controller; every extra `LoadBalancer` Service is another public IP to secure and pay for.',
    'If a Service has no endpoints, its selector doesn’t match the pod labels, or the pods aren’t Ready: check `kubectl get endpointslices -l kubernetes.io/service-name=taskboard-api -n taskboard`.',
    'Debug from inside the cluster with a throwaway pod: `kubectl run tmp --rm -it --image=busybox -n taskboard -- wget -qO- http://taskboard-api/healthz`.',
    'Plan for **Gateway API** on new clusters; the community ingress-nginx project is retired, while AKS application routing and Application Gateway for Containers are the supported paths.',
  ],
  interview: [
    {
      q: 'Explain ClusterIP, NodePort and LoadBalancer Services.',
      a: '**ClusterIP** gives a stable virtual IP reachable only inside the cluster, load-balancing to ready pods matched by the selector. **NodePort** builds on it and opens a port in 30000–32767 on every node. **LoadBalancer** builds on NodePort and asks the cloud provider for an external load balancer; on AKS that is an Azure Standard Load Balancer frontend, public or internal. Most apps use ClusterIP behind a single ingress.',
    },
    {
      q: 'What is the difference between an Ingress and an ingress controller?',
      a: 'An **Ingress** is just an API object with HTTP routing rules (hosts, paths, TLS secrets). It does nothing alone. An **ingress controller** (NGINX via AKS application routing, Application Gateway for Containers, Traefik…) watches Ingress objects and configures a real proxy to enforce them. Without a controller installed and a matching `ingressClassName`, Ingress resources are ignored.',
    },
    {
      q: 'A request to `https://taskboard.example.com/api/tasks` returns 503. How do you troubleshoot?',
      a: 'Work inward. Check the ingress controller logs for the upstream it chose. Check the Service has endpoints (`kubectl get endpointslices`): none usually means a selector/label mismatch or pods failing readiness. Check `targetPort` matches the container port 3000. Then `kubectl get pods`, `describe` and `logs` on the API pods, and finally test the Service from inside the cluster with a temporary busybox pod.',
    },
  ],
  pitfalls: [
    'Pointing `targetPort` at the Service port (80) instead of the container port (3000).',
    'Exposing every microservice with its own `LoadBalancer` Service instead of one ingress.',
    'Assuming TLS at the ingress also encrypts pod-to-pod and pod-to-database traffic; enforce TLS to PostgreSQL separately (`sslmode=require`).',
  ],
};

/* ───────────────────────── Lesson: Config, Secrets & Probes (topology) ───────────────────────── */
const nsZone = { label: 'namespace taskboard', x: 60, y: 30, w: 700, h: 400, tone: 'ok' as const };

const configSecretsProbes: Lesson = {
  id: 'dv-config-secrets-probes',
  title: 'Config, Secrets, Resources & Probes',
  minutes: 14,
  level: 'Intermediate',
  summary: 'ConfigMaps and Secrets feed TaskBoard its settings, requests and limits size its pods, probes on `/healthz` tell Kubernetes when a pod is alive and ready, and namespaces keep it all tidy.',
  bigIdea: 'Running a pod well is like running a lunch stall: a menu board you can change (ConfigMap), a locked cash box (Secret), a fixed amount of counter space (requests and limits), and regular check-ins asking “are you awake?” and “are you ready to serve?” (probes).',
  learn: [
    'How ConfigMaps keep settings out of the image',
    'What Secrets are, and why base64 is not encryption',
    'How resource requests and limits size TaskBoard’s pods',
    'The difference between readiness and liveness probes',
    'What namespaces are, and how the TaskBoard YAML fits together',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'cm', kind: 'file', x: 130, y: 110, label: 'ConfigMap', sub: 'taskboard-config', info: 'Non-secret settings: LOG_LEVEL, DB_HOST, DB_NAME.' },
      { id: 'sec', kind: 'lock', x: 130, y: 330, label: 'Secret', sub: 'DB_PASSWORD', info: 'Sensitive values. On AKS, better sourced from Key Vault kv-taskboard.' },
      { id: 'pod', kind: 'pod', x: 400, y: 220, label: 'api pod', sub: 'taskboard-api :3000', info: 'The TaskBoard API pod consuming config, secrets and resources.' },
      { id: 'node', kind: 'vm', x: 640, y: 80, label: 'Node', sub: '4 vCPU · 16 GiB', info: 'A worker node in the user pool. The scheduler fits pods by their requests.' },
      { id: 'kubelet', kind: 'k8s', x: 640, y: 220, label: 'kubelet', sub: 'runs probes', info: 'Calls /healthz on each pod and restarts or un-readies it.' },
      { id: 'svc', kind: 'lb', x: 400, y: 370, label: 'Service', sub: 'taskboard-api', info: 'Sends traffic only to pods that are Ready.' },
      { id: 'pod2', kind: 'pod', x: 640, y: 370, label: 'new api pod', sub: 'starting…', info: 'A freshly started pod that is not ready yet.' },
    ],
    links: [
      { from: 'cm', to: 'pod' },
      { from: 'sec', to: 'pod' },
      { from: 'node', to: 'pod', dashed: true },
      { from: 'kubelet', to: 'pod' },
      { from: 'kubelet', to: 'pod2' },
      { from: 'svc', to: 'pod' },
      { from: 'svc', to: 'pod2' },
    ],
  },
  steps: [
    {
      label: 'Hard-coded',
      tag: 'problem',
      title: 'Settings baked into the image',
      body:
        'TaskBoard needs settings: which database to use, how chatty its logs are, and a database password. If these are baked into the image, you need a new image for every change. Worse, the password is inside for anyone to read. One image should work everywhere, with the settings plugged in from outside.',
      analogy: 'Imagine a lunch stall that paints its prices onto the counter. Every price change means a new counter, and the safe code is painted on too!',
      deeper:
        'The Twelve-Factor App rule: **store config in the environment**. The same image `taskboard-api:3f2a1c9` should run in dev, staging and prod with different settings injected at runtime.\n\nKubernetes offers two objects for this: **ConfigMap** for non-sensitive values and **Secret** for sensitive ones, both injectable as environment variables or mounted files.',
      scene: {
        active: ['pod'],
        hide: ['cm', 'sec', 'node', 'kubelet', 'svc', 'pod2'],
        notes: [{ at: 'pod', text: 'DB_PASSWORD inside\nthe image? 😬', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'ConfigMap',
      tag: 'concept',
      title: 'ConfigMap: a settings board',
      body:
        'A **ConfigMap** is a list of plain settings stored in the cluster. TaskBoard’s is called `taskboard-config`. It holds things like `LOG_LEVEL=info` and the database’s address. When the pod starts, Kubernetes hands these settings to the app. To change a setting, you edit the ConfigMap, not the image.',
      analogy: 'It’s the stall’s chalk menu board. Change the board, and the cook reads the new prices without rebuilding the stall.',
      deeper:
        '```yaml\nkind: ConfigMap\nmetadata: { name: taskboard-config, namespace: taskboard }\ndata: { LOG_LEVEL: info, DB_HOST: taskboard-pg.postgres.database.azure.com, DB_NAME: taskboard }\n```\n\nIn the container: `envFrom: [{ configMapRef: { name: taskboard-config } }]`.\n\nEnv vars are read only at startup, so trigger a rollout after changes (`kubectl rollout restart`, or a Helm checksum annotation). Mounted ConfigMap files update in place after a short delay.',
      scene: {
        active: ['cm', 'pod'],
        hide: ['sec', 'node', 'kubelet', 'svc', 'pod2'],
        hot: ['cm-pod'],
        packets: [{ path: ['cm', 'pod'], label: 'LOG_LEVEL=info', tone: 'data' }],
      },
    },
    {
      label: 'Secret',
      tag: 'concept',
      title: 'Secrets, and the base64 trap',
      body:
        'A **Secret** is like a ConfigMap for private things, such as TaskBoard’s database password. But here is the trap: Kubernetes stores it in **base64**, which is just a different way of writing letters. It is **not** a lock. Anyone who can read the Secret can turn it back into the password in one second.',
      analogy: 'Writing the safe code in mirror writing doesn’t hide it. Anyone holding a mirror can read it straight away.',
      deeper:
        '`echo -n \'s3cr3t\' | base64` → `czNjcjN0`; `echo czNjcjN0 | base64 -d` → `s3cr3t`. Base64 is an **encoding**, not encryption.\n\nWhat actually protects Secrets: RBAC so only the right identities can `get secrets`, encryption at rest in etcd (AKS: KMS with Key Vault), and keeping them out of git. Inject with `env: [{ name: DB_PASSWORD, valueFrom: { secretKeyRef: { name: taskboard-db, key: password } } }]`.',
      callout: { kind: 'warn', text: 'Base64 is not encryption! Never commit a Secret YAML file to git.' },
      scene: {
        active: ['sec', 'pod'],
        hide: ['node', 'kubelet', 'svc', 'pod2'],
        hot: ['sec-pod'],
        packets: [{ path: ['sec', 'pod'], label: 'DB_PASSWORD', tone: 'ctrl' }],
        tables: [
          {
            title: 'base64 ≠ encryption',
            cols: ['Stored', 'Decoded'],
            rows: [['czNjcjN0', 's3cr3t']],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Key Vault',
      tag: 'tradeoff',
      title: 'Even better: keep it in Key Vault',
      body:
        'For TaskBoard in production, the real password lives in **Azure Key Vault** `kv-taskboard`, a proper locked safe. A helper called the **CSI driver** (a plug-in that mounts outside storage into a pod) fetches it when the pod starts. The pod proves who it is with **Workload Identity**, so no password is needed to get the password.',
      analogy: 'Instead of keeping the cash box under the counter, the stall fetches it from the bank vault each morning, showing a staff badge at the door.',
      deeper:
        'A `SecretProviderClass` names `kv-taskboard` and the object `db-password`; the pod mounts it with the `secrets-store.csi.k8s.io` driver, and can optionally sync it to a Kubernetes Secret for env vars. The pod’s ServiceAccount is annotated with a managed identity client ID (`azure.workload.identity/client-id`) federated with Entra ID, and that identity has the **Key Vault Secrets User** role.\n\nRotation happens in Key Vault; the driver can poll for updates. Chapter 7 covers the setup.',
      scene: {
        active: ['sec'],
        hide: ['node', 'kubelet', 'svc', 'pod2'],
        notes: [{ at: 'sec', text: 'from kv-taskboard\nvia CSI + Workload Identity', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Resources',
      tag: 'technique',
      title: 'Requests and limits: how much room',
      body:
        'Each pod says how much computer power it needs. A **request** is what it is promised, like “a quarter of a CPU and 256 MB of memory.” The scheduler uses it to find a node with room. A **limit** is the most it may use. Too much CPU just slows it down. Too much memory gets it killed and restarted.',
      analogy: 'A request is the counter space the market promises your stall. A limit is the line you must not cross: spill over and the market manager steps in.',
      deeper:
        '```yaml\nresources:\n  requests: { cpu: 250m, memory: 256Mi }\n  limits: { memory: 512Mi }\n```\n\nCPU over the limit is **throttled**; memory over the limit is **OOMKilled** (exit 137). Requests drive scheduling and the HPA’s CPU percentage. Requests equal to limits give the `Guaranteed` QoS class; many teams set a memory limit but no CPU limit to avoid throttling. Namespaces can enforce defaults with `LimitRange` and totals with `ResourceQuota`.',
      scene: {
        active: ['node', 'pod'],
        hide: ['kubelet', 'svc', 'pod2'],
        hot: ['node-pod'],
        tables: [
          {
            title: 'taskboard-api resources',
            cols: ['', 'CPU', 'Memory'],
            rows: [
              ['request', '250m', '256Mi'],
              ['limit', '—', '512Mi'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Liveness',
      tag: 'technique',
      title: 'Liveness probe: “are you awake?”',
      body:
        'Sometimes an app freezes but doesn’t crash. It just sits there, stuck. So the kubelet regularly asks TaskBoard, “Are you alive?” by calling `/healthz`. That is a **liveness probe**. If the answer fails several times in a row, the kubelet restarts the container. A stuck API fixes itself.',
      analogy: 'The market manager taps on the stall every few minutes: “Still awake?” No answer three times, and they send in a fresh cook.',
      deeper:
        '```yaml\nlivenessProbe:\n  httpGet: { path: /healthz, port: 3000 }\n  periodSeconds: 10\n  failureThreshold: 3\n```\n\nKeep liveness **shallow**: it should check the process can serve, not that PostgreSQL is up. If it checks the database, a DB blip makes every pod restart at once. For slow-starting apps add a `startupProbe` so liveness doesn’t kill them during boot.',
      scene: {
        active: ['kubelet', 'pod'],
        hide: ['svc', 'pod2'],
        dim: ['cm', 'sec', 'node'],
        hot: ['kubelet-pod'],
        packets: [
          { path: ['kubelet', 'pod'], label: 'GET /healthz', tone: 'ctrl' },
          { path: ['pod', 'kubelet'], label: '200 OK', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Readiness',
      tag: 'technique',
      title: 'Readiness probe: “ready to serve?”',
      body:
        'A new TaskBoard pod needs a few seconds to start and connect to the database. If users were sent to it too early, they would get errors. A **readiness probe** asks, “Are you ready for customers?” Until the answer is yes, the Service sends no traffic to that pod. Being not ready doesn’t restart it; it just waits.',
      analogy: 'A new stall isn’t added to the market map until it says “open for business”. Until then, customers are sent to the stalls that are ready.',
      deeper:
        '```yaml\nreadinessProbe:\n  httpGet: { path: /healthz, port: 3000 }\n  initialDelaySeconds: 5\n  periodSeconds: 5\n```\n\nA failing readiness probe removes the pod from the Service’s EndpointSlice; it is not restarted. This makes rolling updates safe (new pods only get traffic once Ready) and lets a pod shed load temporarily. Readiness may check dependencies the pod truly needs, while liveness stays shallow.',
      callout: { kind: 'key', text: 'Liveness fails → restart the container. Readiness fails → stop sending it traffic.' },
      scene: {
        active: ['svc', 'pod', 'pod2'],
        dim: ['cm', 'sec', 'node'],
        hot: ['svc-pod', 'kubelet-pod2'],
        packets: [
          { path: ['kubelet', 'pod2'], label: 'GET /healthz', tone: 'ctrl' },
          { path: ['svc', 'pod'], label: 'user traffic', tone: 'req', delay: 1.2 },
        ],
        notes: [{ at: 'pod2', text: 'not ready yet\nno traffic', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Namespaces',
      tag: 'concept',
      title: 'Namespaces: rooms in the cluster',
      body:
        'A cluster can hold many apps. A **namespace** is like a separate room for one of them. Everything for TaskBoard lives in the `taskboard` namespace: its pods, Services, ConfigMap and Secret. Names only need to be different inside one room, and you can set rules and limits per room.',
      analogy: 'It’s like a food market split into sections. The TaskBoard stall and all its supplies sit in their own section, with their own rules.',
      deeper:
        '`kubectl create namespace taskboard`, then `kubectl get all -n taskboard` (or `kubectl config set-context --current --namespace=taskboard`).\n\nNamespaces scope names, RBAC `RoleBindings`, `ResourceQuota`, `LimitRange` and `NetworkPolicy`. They are **not** a hard security boundary on their own: nodes, the kernel and cluster-scoped objects are shared. System components live in `kube-system`; never deploy apps there.',
      scene: {
        active: ['cm', 'sec', 'pod', 'svc', 'pod2'],
        dim: ['node', 'kubelet'],
        zones: [nsZone],
      },
    },
    {
      label: 'YAML tour',
      tag: 'example',
      title: 'TaskBoard’s YAML, piece by piece',
      body:
        'Now read TaskBoard’s API setup as one file. It names the **namespace**. It asks for **3 copies** of the image. It pulls settings from the **ConfigMap** and the password from the **Secret**. It asks for its **room** on the node. And it adds both **probes** on `/healthz`. Every piece you learned has a line here.',
      analogy: 'It’s the stall’s full rule sheet: which section, how many cooks, which menu board, which cash box, how much counter space and when the manager checks in.',
      deeper:
        '```yaml\nmetadata: { name: taskboard-api, namespace: taskboard }\nspec: { replicas: 3, template: { spec: { containers: [{\n  name: api, image: taskboardacr.azurecr.io/taskboard-api:3f2a1c9,\n  ports: [{ containerPort: 3000 }],\n  envFrom: [{ configMapRef: { name: taskboard-config } }],\n  env: [{ name: DB_PASSWORD, valueFrom: { secretKeyRef: { name: taskboard-db, key: password } } }],\n  resources: { requests: { cpu: 250m, memory: 256Mi }, limits: { memory: 512Mi } },\n  readinessProbe: { httpGet: { path: /healthz, port: 3000 } },\n  livenessProbe: { httpGet: { path: /healthz, port: 3000 } } }] } } }\n```\n\nIn the repo this is templated in `helm/taskboard`.',
      scene: {
        active: ['cm', 'sec', 'pod', 'node', 'kubelet', 'svc'],
        hot: ['cm-pod', 'sec-pod', 'node-pod', 'kubelet-pod', 'svc-pod'],
        dim: ['pod2'],
        zones: [nsZone],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **ConfigMaps** hold plain settings outside the image.\n- **Secrets** hold private values, but base64 is **not** a lock; Key Vault is better.\n- **Requests** reserve room; **limits** cap use.\n- **Liveness** fails → restart. **Readiness** fails → no traffic.\n- **Namespaces** keep TaskBoard’s things in their own room.',
      deeper:
        '- `envFrom.configMapRef`, `valueFrom.secretKeyRef`; restart pods after env changes.\n- Secrets: RBAC, etcd encryption, Key Vault + Secrets Store CSI + Workload Identity.\n- Requests drive scheduling and HPA; memory limit → OOMKilled, CPU limit → throttling.\n- Shallow liveness, dependency-aware readiness, `startupProbe` for slow boots.\n- Namespace-scoped RBAC, ResourceQuota, LimitRange, NetworkPolicy.',
      scene: { active: ['cm', 'sec', 'pod', 'node', 'kubelet', 'svc', 'pod2'], zones: [nsZone] },
    },
  ],
  devNotes: [
    'Never commit Secret manifests to git; source them from Key Vault (Secrets Store CSI driver) or use Sealed Secrets / External Secrets Operator if you need GitOps.',
    'Make `/healthz` cheap and dependency-free for liveness; if you need a dependency check, expose a separate `/readyz` for readiness.',
    'Set memory requests close to real usage (check `kubectl top pods -n taskboard` or Container Insights) and always set a memory limit; be cautious with CPU limits.',
    'Add a checksum of the ConfigMap as a pod annotation in the Helm chart so config changes automatically roll the Deployment.',
  ],
  interview: [
    {
      q: 'What is the difference between readiness, liveness and startup probes?',
      a: 'A **readiness** probe decides whether the pod receives traffic: failing removes it from Service endpoints without restarting it. A **liveness** probe decides whether the container is healthy: failing repeatedly makes the kubelet restart it. A **startup** probe runs first and disables the other two until the app has booted, protecting slow starters. Keep liveness shallow so dependency outages don’t cause mass restarts.',
    },
    {
      q: 'Are Kubernetes Secrets secure?',
      a: 'Only partly. They are base64-encoded, not encrypted, so anyone with `get` permission on Secrets, or access to etcd backups, can read them. Secure them with tight RBAC, encryption at rest (on AKS, KMS with Key Vault), and by keeping them out of git. In Azure the stronger pattern is storing values in Key Vault and mounting them with the Secrets Store CSI driver and Workload Identity.',
    },
    {
      q: 'Your pod keeps restarting with exit code 137. What is happening and how do you fix it?',
      a: 'Exit code 137 means the container was killed by SIGKILL, typically `OOMKilled` because it exceeded its memory limit (confirm with `kubectl describe pod`, Last State: OOMKilled). Check real usage with `kubectl top` or Container Insights, fix leaks or unbounded caches, and set the memory request and limit to realistic values. For Node.js, also align `--max-old-space-size` with the container limit.',
    },
  ],
  pitfalls: [
    'Thinking base64 in a Secret is encryption, and committing it to git.',
    'Making the liveness probe check the database, so one DB hiccup restarts every API pod at once.',
    'Leaving out resource requests, so the scheduler overpacks nodes and the HPA can’t compute CPU utilisation.',
    'Changing a ConfigMap and expecting running pods to pick up new environment variables without a restart.',
  ],
};

const chapter: Chapter = {
  id: 'dv-k8s',
  num: 6,
  title: 'Kubernetes Essentials',
  blurb: 'How Kubernetes keeps TaskBoard’s pods running, reachable, configured and healthy, from the control plane to probes on `/healthz`.',
  lessons: [whyKubernetes, podsDeployments, servicesIngress, configSecretsProbes],
  quiz: [
    {
      q: 'Which control-plane component decides which node a new pod runs on?',
      options: ['etcd', 'kubelet', 'kube-scheduler', 'kube-proxy'],
      answer: 2,
      explain: 'The scheduler filters and scores nodes for unscheduled pods and binds each pod to one. The kubelet then runs it on that node.',
    },
    {
      q: 'What does it mean that Kubernetes is “declarative”?',
      options: [
        'You describe the desired state and controllers keep reality matching it',
        'You must write a script for every step of a deployment',
        'It only works with YAML written by hand',
        'Pods can never be restarted',
      ],
      answer: 0,
      explain: 'You declare `spec` (e.g. 3 replicas) and controllers continuously reconcile `status` towards it, which also gives self-healing.',
    },
    {
      q: 'You delete one of the three `taskboard-api` pods. What happens?',
      options: [
        'TaskBoard goes down until you recreate the pod',
        'The Deployment is deleted too',
        'The node restarts',
        'The ReplicaSet notices only 2 pods and creates a replacement',
      ],
      answer: 3,
      explain: 'The ReplicaSet controller reconciles the count back to 3, creating a new pod with a new name and IP.',
    },
    {
      q: 'A new pod shows `ImagePullBackOff`. What is the most likely cause?',
      options: [
        'The liveness probe is failing',
        'The image tag does not exist in ACR, or the cluster has no permission to pull from it',
        'The pod ran out of memory',
        'The Service selector is wrong',
      ],
      answer: 1,
      explain: 'ImagePullBackOff means the kubelet can’t pull the image: check the name and tag, and that AKS is attached to ACR (`az aks update --attach-acr`).',
    },
    {
      q: 'Inside the cluster, which name reaches the TaskBoard API Service from any namespace?',
      options: [
        '`taskboard-api.taskboard.svc.cluster.local`',
        '`10.244.1.12`',
        '`taskboard.example.com/api` only',
        '`pod-a.taskboard-api.local`',
      ],
      answer: 0,
      explain: 'Services get DNS names of the form `<service>.<namespace>.svc.cluster.local`. Pod IPs like 10.244.1.12 change whenever pods are replaced.',
    },
    {
      q: 'TaskBoard’s Ingress has rules for `/` and `/api`. Where does `GET /api/tasks` go?',
      options: [
        'To the `taskboard-web` Service, because `/` matches everything',
        'Directly to the PostgreSQL server',
        'To the `taskboard-api` Service, because the longest matching prefix wins',
        'It is rejected because two rules match',
      ],
      answer: 2,
      explain: 'With `pathType: Prefix`, the most specific (longest) matching path wins, so `/api/tasks` is routed to the API Service on port 80, which forwards to port 3000.',
    },
    {
      q: 'A new API pod is still connecting to the database. Which probe stops the Service sending it traffic?',
      options: [
        'Liveness probe, which restarts it',
        'Startup probe, which deletes it',
        'There is no such probe; traffic always goes to every pod',
        'Readiness probe, which removes it from the Service endpoints until it passes',
      ],
      answer: 3,
      explain: 'A failing readiness probe only takes the pod out of rotation; a failing liveness probe restarts the container.',
    },
  ],
  terms: {
    AKS: { full: 'Azure Kubernetes Service', desc: 'Azure’s managed Kubernetes, where TaskBoard runs.' },
    ACR: { full: 'Azure Container Registry', desc: 'Azure’s private registry for container images, here taskboardacr.azurecr.io.' },
    YAML: { full: 'YAML Ain’t Markup Language', desc: 'An indentation-based text format used for Kubernetes manifests.' },
    RBAC: { full: 'Role-Based Access Control', desc: 'Permissions granted to roles, which are bound to users, groups or service accounts.' },
    CRD: { full: 'Custom Resource Definition', desc: 'Extends the Kubernetes API with your own object types, managed by operators.' },
    CRI: { full: 'Container Runtime Interface', desc: 'The API the kubelet uses to talk to container runtimes like containerd.' },
    CSI: { full: 'Container Storage Interface', desc: 'A plug-in standard for storage; the Secrets Store CSI driver mounts Key Vault secrets into pods.' },
    REST: { full: 'Representational State Transfer', desc: 'An API style using HTTP verbs on resources; the Kubernetes API is RESTful.' },
    SLA: { full: 'Service Level Agreement', desc: 'A provider’s formal uptime promise, e.g. the AKS Standard tier uptime SLA.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Adds or removes pods based on metrics such as CPU utilisation.' },
    QoS: { full: 'Quality of Service', desc: 'In Kubernetes, the class (Guaranteed, Burstable, BestEffort) derived from requests and limits.' },
    PVC: { full: 'PersistentVolumeClaim', desc: 'A pod’s request for persistent storage.' },
    PDB: { full: 'PodDisruptionBudget', desc: 'Limits how many pods of an app can be voluntarily taken down at once.' },
    ACME: { full: 'Automatic Certificate Management Environment', desc: 'The protocol Let’s Encrypt uses to issue and renew certificates automatically.' },
    KMS: { full: 'Key Management Service', desc: 'Encrypts Kubernetes Secrets at rest using keys held in Key Vault.' },
    mTLS: { full: 'Mutual TLS', desc: 'TLS where both client and server present certificates.' },
    vCPU: { full: 'Virtual CPU', desc: 'A share of a physical CPU core assigned to a VM.' },
    eBPF: { full: 'extended Berkeley Packet Filter', desc: 'Runs safe programs in the Linux kernel; Cilium uses it for fast Kubernetes networking.' },
    IPVS: { full: 'IP Virtual Server', desc: 'A Linux kernel load balancer that kube-proxy can use instead of iptables.' },
    MB: { full: 'Megabyte', desc: 'About a million bytes; Kubernetes uses Mi (mebibytes, 1,048,576 bytes) for memory.' },
    VNet: { full: 'Azure Virtual Network', desc: 'A private network in Azure, here vnet-taskboard.' },
  },
};

export default chapter;
