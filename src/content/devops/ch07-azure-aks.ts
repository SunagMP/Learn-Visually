import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Azure basics ───────────────────────── */
const azureBasics: Lesson = {
  id: 'dv-azure-basics',
  title: 'Azure Basics: Tenants, Subscriptions & Resource Groups',
  minutes: 10,
  level: 'Beginner',
  summary: 'Before TaskBoard can run in the cloud, it needs a home in Azure: a tenant, a subscription, a resource group and a region.',
  bigIdea: 'Azure is like a huge office building: the tenant is your company, the subscription is the floor you pay rent for, and a resource group is one room that holds everything for one project.',
  learn: [
    'How Azure is organised: tenant, subscription, resource group, resource',
    'What regions and availability zones are, and why they matter',
    'How Entra ID and RBAC decide who may do what',
    'Which resources live in `rg-taskboard-prod`',
    'How to sign in with `az login`, and when to use the portal or the CLI',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'laptop', kind: 'laptop', x: 80, y: 110, label: 'Your laptop', sub: 'az CLI', info: 'Runs the Azure CLI (`az`). Every command becomes a call to Azure Resource Manager.' },
      { id: 'portal', kind: 'browser', x: 80, y: 330, label: 'Azure portal', sub: 'portal.azure.com', info: 'The website for clicking around Azure. Great for exploring; risky for repeatable changes.' },
      { id: 'entra', kind: 'lock', x: 230, y: 220, label: 'Entra ID', sub: 'tenant', info: 'Microsoft Entra ID (formerly Azure AD): the directory of users, groups and app identities for your organisation.' },
      { id: 'arm', kind: 'cloud', x: 380, y: 220, label: 'Resource Manager', sub: 'management.azure.com', info: 'Azure Resource Manager: the single front door for every create, read, update and delete in Azure.' },
      { id: 'acr', kind: 'registry', x: 560, y: 60, label: 'taskboardacr', sub: 'Container Registry', info: '`taskboardacr.azurecr.io` stores the `taskboard-api` and `taskboard-web` images.' },
      { id: 'kv', kind: 'vault', x: 560, y: 170, label: 'kv-taskboard', sub: 'Key Vault', info: 'Holds the database password and other secrets.' },
      { id: 'aks', kind: 'k8s', x: 560, y: 280, label: 'aks-taskboard', sub: 'AKS cluster', info: 'The managed Kubernetes cluster that runs TaskBoard’s pods.' },
      { id: 'pg', kind: 'db', x: 560, y: 390, label: 'taskboard-pg', sub: 'PostgreSQL 16', info: 'Azure Database for PostgreSQL Flexible Server holding the `taskboard` database.' },
      { id: 'z1', kind: 'server', x: 720, y: 110, label: 'Zone 1', sub: 'datacenter', info: 'An availability zone: one or more datacenters with their own power, cooling and network.' },
      { id: 'z2', kind: 'server', x: 720, y: 220, label: 'Zone 2', sub: 'datacenter', info: 'A second, physically separate zone in `centralindia`.' },
      { id: 'z3', kind: 'server', x: 720, y: 330, label: 'Zone 3', sub: 'datacenter', info: 'A third zone. Spreading nodes across all three survives a whole datacenter outage.' },
    ],
    links: [
      { from: 'laptop', to: 'entra', label: 'sign in' },
      { from: 'portal', to: 'entra', label: 'sign in' },
      { from: 'entra', to: 'arm', label: 'token' },
      { from: 'arm', to: 'acr' },
      { from: 'arm', to: 'kv' },
      { from: 'arm', to: 'aks' },
      { from: 'arm', to: 'pg' },
      { from: 'aks', to: 'z1', dashed: true },
      { from: 'aks', to: 'z2', dashed: true },
      { from: 'aks', to: 'z3', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Where?',
      tag: 'problem',
      title: 'TaskBoard needs a home in the cloud',
      body:
        'On your laptop, `docker compose up` runs TaskBoard just for you. Real users need it running all day, on computers you don’t own. **Azure** is Microsoft’s cloud: giant buildings full of computers you can rent. But Azure is huge. Before you rent anything, you need to know how it is organised.',
      analogy: 'Imagine moving your lemonade stand into a giant office building. Before you unpack, you need to know which company you belong to, which floor you pay for and which room is yours.',
      deeper:
        'Locally, `docker compose up` starts `web`, `api` and `db` on one machine. Production needs always-on, redundant infrastructure. In Azure every object (a registry, a cluster, a database) is a **resource**, and every resource sits inside a strict hierarchy:\n\n`tenant → management groups (optional) → subscription → resource group → resource`\n\nPolicies, billing and access rules flow **down** this tree, so where you put a resource decides who can touch it and who pays for it.',
      scene: {
        hide: ['entra', 'arm', 'acr', 'kv', 'aks', 'pg', 'z1', 'z2', 'z3'],
        active: ['laptop'],
        notes: [{ at: 'laptop', text: 'Where does TaskBoard\nlive in Azure?', pos: 'right' }],
      },
    },
    {
      label: 'Tenant',
      tag: 'concept',
      title: 'The tenant and Entra ID: who are you?',
      body:
        'Your company gets one **tenant** in Azure. It is the top of the tree. Inside it lives **Entra ID**, a big list of every person and every app allowed to use Azure. When you sign in, Entra ID checks who you are. Then it gives you a **token** (a short-lived pass) to show Azure.',
      analogy: 'Think of the tenant as your company’s name on the building’s front desk. Entra ID is the security desk that checks your badge and hands you a visitor pass.',
      deeper:
        'A **tenant** is a dedicated instance of **Microsoft Entra ID** (formerly Azure Active Directory), identified by a tenant ID GUID and a domain such as `contoso.onmicrosoft.com`.\n\nEntra ID stores **users**, **groups**, **app registrations** and **managed identities**. When you sign in it issues an OAuth 2.0 access token, which every Azure Resource Manager call carries as a bearer token. Pipelines sign in the same way, but with **OIDC federated credentials** instead of passwords.',
      callout: { kind: 'key', text: 'Entra ID answers “who are you?”. Permissions (RBAC) answer “what may you do?”. They are two different questions.' },
      scene: {
        hide: ['acr', 'kv', 'aks', 'pg', 'z1', 'z2', 'z3'],
        active: ['entra'],
        hot: ['laptop-entra', 'portal-entra'],
        packets: [
          { path: ['laptop', 'entra'], label: 'who am I?', tone: 'req' },
          { path: ['entra', 'laptop'], label: 'token', tone: 'ok', delay: 1.4 },
        ],
        zones: [{ label: 'Tenant · Entra ID', x: 160, y: 10, w: 630, h: 420, tone: 'ctrl' }],
      },
    },
    {
      label: 'Subscription',
      tag: 'concept',
      title: 'The subscription: who pays the bill?',
      body:
        'A **subscription** is a billing account inside the tenant. Everything you create is charged to one subscription. Companies often make separate ones, like one for testing and one for real users. That way a test mistake can’t touch production, and you can see what each one costs.',
      analogy: 'It’s like renting a floor of the office building. Everything on that floor goes on that floor’s rent bill, and the test team rents a different floor.',
      deeper:
        'A **subscription** is a billing and quota boundary with its own ID. Limits such as “how many vCPUs in `centralindia`” are per subscription.\n\nA common layout: `sub-taskboard-dev` and `sub-taskboard-prod`, grouped under **management groups** so Azure Policy (for example “only allow `centralindia`”) is applied to both.\n\n`az account list -o table` shows the subscriptions you can see; `az account set --subscription sub-taskboard-prod` picks the active one for later commands.',
      scene: {
        hide: ['acr', 'kv', 'aks', 'pg', 'z1', 'z2', 'z3'],
        active: ['arm'],
        hot: ['entra-arm'],
        packets: [{ path: ['laptop', 'entra', 'arm'], label: 'sub-taskboard-prod', tone: 'req' }],
        zones: [
          { label: 'Tenant · Entra ID', x: 160, y: 10, w: 630, h: 420, tone: 'ctrl' },
          { label: 'Subscription · sub-taskboard-prod', x: 310, y: 30, w: 470, h: 390, tone: 'data' },
        ],
      },
    },
    {
      label: 'Resource group',
      tag: 'concept',
      title: 'The resource group: one box per project',
      body:
        'A **resource group** is a folder for related things. TaskBoard’s production pieces all go in `rg-taskboard-prod`. That is the registry, the cluster, the database and the secret vault. Keeping them together makes them easy to find, to give access to and to clean up. Delete the group, and everything inside goes too.',
      analogy: 'It’s like one room on your floor with a sign saying “TaskBoard”. All the project’s boxes are in that room, so you never hunt around the building for them.',
      deeper:
        'A **resource group** (RG) is a logical container. Resources in it should share a **lifecycle**: they are deployed, secured and deleted together.\n\n`az group create -n rg-taskboard-prod -l centralindia`\n\nThe RG has a location for its metadata, but its resources can live in other regions. `az group delete -n rg-taskboard-prod` removes **everything** inside, which is why production RGs usually get a `CanNotDelete` **resource lock**. Note that AKS also creates a second, managed RG (`MC_rg-taskboard-prod_aks-taskboard_centralindia`) for its VMs, disks and load balancer.',
      callout: { kind: 'warn', text: 'Deleting a resource group deletes everything inside it. Production groups should have a delete lock.' },
      scene: {
        hide: ['z1', 'z2', 'z3'],
        active: ['acr', 'kv', 'aks', 'pg'],
        hot: ['arm-acr', 'arm-kv', 'arm-aks', 'arm-pg'],
        zones: [
          { label: 'Subscription · sub-taskboard-prod', x: 310, y: 30, w: 470, h: 390, tone: 'data' },
          { label: 'rg-taskboard-prod', x: 505, y: 30, w: 110, h: 400, tone: 'ok' },
        ],
      },
    },
    {
      label: 'Regions',
      tag: 'concept',
      title: 'Regions and availability zones',
      body:
        'A **region** is a place in the world with Azure buildings, like `centralindia` near Pune. Pick one close to your users so TaskBoard feels fast. Many regions have three **availability zones**. Each zone is a separate building with its own power and cooling. Spread TaskBoard over all three, and one building going dark won’t stop it.',
      analogy: 'Imagine your company has three offices in one city, each with its own power supply. If one office loses power, the other two keep working.',
      deeper:
        'A **region** is a set of datacenters in one geography (`centralindia`, `southindia`, `westeurope`). An **availability zone** is a physically separate group of datacenters inside a region, connected by a low-latency network.\n\nZone-aware services: AKS node pools (`--zones 1 2 3`), Flexible Server (zone-redundant HA puts the standby in another zone), zone-redundant ACR. Spreading across zones protects against a datacenter failure; protecting against a **whole region** failing needs a second region and a DR plan.',
      scene: {
        dim: ['acr', 'kv', 'pg'],
        active: ['aks', 'z1', 'z2', 'z3'],
        hot: ['aks-z1', 'aks-z2', 'aks-z3'],
        zones: [
          { label: 'rg-taskboard-prod', x: 505, y: 30, w: 110, h: 400, tone: 'ok' },
          { label: 'centralindia · 3 zones', x: 660, y: 50, w: 120, h: 330, tone: 'req' },
        ],
      },
    },
    {
      label: 'RBAC',
      tag: 'technique',
      title: 'RBAC: who may do what, and where',
      body:
        '**RBAC** (role-based access control) is a list of permission slips. Each slip says three things: **who**, **what role**, and **where**. For example: “Priya is a Reader on `rg-taskboard-prod`.” She can look but not change anything. The pipeline might be a Contributor, so it can deploy. Give everyone the smallest role they need.',
      analogy: 'Think of key cards in the office building. A visitor card opens the lobby. A team card opens the TaskBoard room. Only the facilities manager has the master key.',
      deeper:
        'An Azure **role assignment** = **security principal** (user, group, service principal, managed identity) + **role definition** (Reader, Contributor, Owner, AcrPull, Key Vault Secrets User…) + **scope** (management group, subscription, RG or single resource). Assignments inherit downwards.\n\n`az role assignment create --assignee <objectId> --role Reader --scope /subscriptions/<id>/resourceGroups/rg-taskboard-prod`\n\nPrefer **groups** over individuals, narrow scopes over broad ones, and data-plane roles (AcrPull, Key Vault Secrets User) over Contributor. Use Privileged Identity Management for just-in-time Owner access.',
      callout: { kind: 'tip', text: 'Least privilege: give each person or robot only the keys it really needs, only where it needs them.' },
      scene: {
        hide: ['z1', 'z2', 'z3'],
        active: ['entra', 'pg'],
        packets: [
          { path: ['portal', 'entra', 'arm', 'pg'], label: 'Reader: view', tone: 'ok' },
          { path: ['portal', 'entra', 'arm'], label: 'delete pg?', tone: 'bad', delay: 4.0, lost: true },
        ],
        notes: [{ at: 'arm', text: '403: Reader cannot\ndelete', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'At a glance',
      tag: 'example',
      title: 'Everything in rg-taskboard-prod',
      body:
        'Here is TaskBoard’s production room. The **registry** stores the app’s container images. The **cluster** runs them. The **database** keeps every task. The **Key Vault** guards the passwords. A private network called a **VNet** joins them, so the database never faces the open internet. You’ll meet each one in this chapter.',
      analogy: 'It’s like a well-labelled stock room: a shelf of boxed products, a machine that runs them, a filing cabinet of records and a locked safe for the keys.',
      deeper:
        '`az resource list -g rg-taskboard-prod -o table` lists them:\n\n- `vnet-taskboard`: the virtual network (AKS subnet + delegated Postgres subnet)\n- `taskboardacr` (ACR, Standard or Premium SKU)\n- `aks-taskboard` (AKS, system pool + user pool on a VMSS)\n- `taskboard-pg` (PostgreSQL 16 Flexible Server, private access)\n- `kv-taskboard` (Key Vault, RBAC permission model)\n- plus monitoring: a Log Analytics workspace, Managed Prometheus and Managed Grafana.\n\nTag everything (`env=prod`, `app=taskboard`) so cost reports and policies can find it.',
      scene: {
        hide: ['portal', 'z1', 'z2', 'z3'],
        active: ['acr', 'kv', 'aks', 'pg'],
        tables: [
          {
            title: 'rg-taskboard-prod',
            cols: ['Resource', 'Type'],
            rows: [
              ['vnet-taskboard', 'Virtual network'],
              ['taskboardacr', 'Container Registry'],
              ['aks-taskboard', 'AKS cluster'],
              ['taskboard-pg', 'PostgreSQL Flexible'],
              ['kv-taskboard', 'Key Vault'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'az login',
      tag: 'technique',
      title: 'The portal or the command line?',
      body:
        'You can manage Azure two ways. The **portal** is a website with buttons. It’s great for looking around. The **CLI** (command-line interface) is typing commands like `az login`. Commands can be saved, repeated and reviewed. For anything you do twice, type it or write it as code. Don’t click it.',
      analogy: 'The portal is like cooking by feel. The CLI is like writing down a recipe: anyone can follow it and get the same dish every time.',
      deeper:
        '- `az login` (add `--use-device-code` on a remote shell)\n- `az account set -s sub-taskboard-prod`\n- `az group show -n rg-taskboard-prod -o table`\n- `az aks list -g rg-taskboard-prod -o table`\n\nBoth the portal and `az` call the same Azure Resource Manager REST API, so they can do the same things. Use the portal to explore, read metrics and debug. Use `az`, Terraform or Bicep for changes you want to repeat or review. In pipelines use `azure/login@v2` with **OIDC** (`client-id`, `tenant-id`, `subscription-id`), never a stored password.',
      scene: {
        hide: ['z1', 'z2', 'z3'],
        active: ['laptop', 'portal'],
        packets: [
          { path: ['laptop', 'entra', 'arm', 'aks'], label: 'az aks list', tone: 'req' },
          { path: ['portal', 'entra', 'arm', 'acr'], label: 'click: view repos', tone: 'data', delay: 1.0 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Tenant** = your company. **Subscription** = who pays. **Resource group** = one project’s box.\n- A **region** is a place. **Zones** are separate buildings inside it.\n- **Entra ID** checks who you are. **RBAC** decides what you may do.\n- TaskBoard lives in `rg-taskboard-prod` in `centralindia`.\n- Explore in the portal. Make changes with commands or code.',
      deeper:
        '- Hierarchy: tenant → management group → subscription → resource group → resource; policy and RBAC inherit downward.\n- Regions contain availability zones; use zone-redundant options for AKS, Postgres and ACR.\n- Entra ID authenticates; Azure RBAC (principal + role + scope) authorises.\n- Lock and tag production RGs.\n- `az login`, `az account set`, then automate with IaC and OIDC in pipelines.',
      scene: { active: ['entra', 'arm', 'acr', 'kv', 'aks', 'pg'], zones: [{ label: 'rg-taskboard-prod', x: 505, y: 30, w: 110, h: 400, tone: 'ok' }] },
    },
  ],
  devNotes: [
    'Always check the active subscription with `az account show -o table` before running a destructive command; many “I deleted prod” stories start with the wrong default subscription.',
    'Apply a `CanNotDelete` lock to `rg-taskboard-prod` and to the Postgres server; remove it deliberately when you truly need to.',
    'Assign roles to Entra groups, not people, and use data-plane roles (AcrPull, Key Vault Secrets User) for workloads instead of Contributor.',
    'Use Azure Policy at the management-group or subscription level to enforce allowed regions, required tags and “no public IP on databases”.',
  ],
  interview: [
    {
      q: 'Explain the Azure resource hierarchy and why it matters.',
      a: 'Tenant (one Entra ID directory) → management groups → subscriptions (billing and quota boundary) → resource groups (lifecycle containers) → resources. Azure RBAC role assignments and Azure Policy assignments inherit down the tree, so placing a resource decides who can manage it, which rules apply to it and which invoice it lands on. Separating prod and non-prod into different subscriptions gives a hard blast-radius boundary.',
    },
    {
      q: 'What is the difference between Entra ID roles and Azure RBAC roles?',
      a: 'Entra ID roles (Global Administrator, User Administrator…) manage the directory itself: users, groups, app registrations. Azure RBAC roles (Owner, Contributor, Reader, AcrPull…) manage access to Azure resources at a scope. A Global Admin does not automatically have access to subscriptions, and a subscription Owner cannot create users unless they also hold a directory role.',
    },
    {
      q: 'How would you design availability for TaskBoard within one region?',
      a: 'Spread AKS node pools across zones 1, 2 and 3, run at least two replicas per Deployment with topology spread constraints, use Flexible Server with zone-redundant HA (standby in another zone), and a zone-redundant ACR (Premium). That survives a datacenter outage. A full region outage needs geo-redundant backups or a read replica in a paired region plus a tested failover runbook.',
    },
  ],
  pitfalls: [
    'Treating a resource group as a security boundary for networking: an RG is a management container, not a network; traffic isolation comes from VNets, subnets and NSGs.',
    'Giving the CI/CD identity Owner or Contributor on the whole subscription “to make it work”.',
    'Forgetting that AKS creates a separate managed node resource group (`MC_…`) and editing resources in it by hand.',
  ],
};

/* ───────────────────────── Lesson: AKS architecture ───────────────────────── */
const aksArchitecture: Lesson = {
  id: 'dv-aks-architecture',
  title: 'AKS Architecture: What Azure Runs and What You Own',
  minutes: 12,
  level: 'Intermediate',
  summary: 'AKS gives you Kubernetes where Azure runs the brain of the cluster and you look after the worker machines.',
  bigIdea: 'AKS is like renting a restaurant where the landlord runs the head office for free, and you hire and manage the kitchen staff who actually cook.',
  learn: [
    'Which parts of Kubernetes Azure manages for you, and which you own',
    'What node pools are, and the difference between system and user pools',
    'How pods get network addresses with Azure CNI Overlay',
    'How users reach TaskBoard through the Azure Load Balancer',
    'How AKS pulls images from ACR and gets Azure identities, and how you connect with `kubectl`',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'laptop', kind: 'laptop', x: 80, y: 80, label: 'Your laptop', sub: 'kubectl', info: 'Talks to the cluster’s API server using the kubeconfig from `az aks get-credentials`.' },
      { id: 'user', kind: 'user', x: 80, y: 340, label: 'Users', sub: 'taskboard.example.com', info: 'People using TaskBoard in their browser.' },
      { id: 'cp', kind: 'k8s', x: 250, y: 80, label: 'Control plane', sub: 'Azure-managed', info: 'API server, etcd, scheduler and controller manager. Azure runs, patches and scales them; you never see these VMs.' },
      { id: 'entra', kind: 'lock', x: 450, y: 80, label: 'Entra ID', sub: 'Workload Identity', info: 'Exchanges a pod’s Kubernetes service account token for an Azure access token.' },
      { id: 'acr', kind: 'registry', x: 680, y: 80, label: 'taskboardacr', sub: '.azurecr.io', info: 'The container registry. Nodes pull images from it using the kubelet identity.' },
      { id: 'sys', kind: 'vm', x: 250, y: 210, label: 'System pool', sub: 'CoreDNS, metrics', info: 'Runs critical add-ons such as CoreDNS, metrics-server and konnectivity-agent.' },
      { id: 'n1', kind: 'vm', x: 400, y: 210, label: 'node 1', sub: 'user pool', info: 'A VM in the user pool’s VM Scale Set (for example Standard_D4s_v5), zone 1.' },
      { id: 'n2', kind: 'vm', x: 540, y: 210, label: 'node 2', sub: 'user pool', info: 'Another user-pool VM, zone 2.' },
      { id: 'n3', kind: 'vm', x: 680, y: 210, label: 'node 3', sub: 'user pool', info: 'Third user-pool VM, zone 3. The pool can scale between 2 and 5 nodes.' },
      { id: 'lb', kind: 'lb', x: 250, y: 340, label: 'Azure LB', sub: 'public IP', info: 'The Azure Load Balancer created for the ingress controller’s `type: LoadBalancer` Service.' },
      { id: 'api1', kind: 'pod', x: 400, y: 340, label: 'api pod', sub: 'taskboard-api', info: 'A `taskboard-api` pod listening on port 3000.' },
      { id: 'api2', kind: 'pod', x: 540, y: 340, label: 'api pod', sub: 'taskboard-api', info: 'A second replica, scheduled on another node and zone.' },
      { id: 'web', kind: 'pod', x: 680, y: 340, label: 'web pod', sub: 'taskboard-web', info: 'An nginx pod serving the React build on port 80.' },
    ],
    links: [
      { from: 'laptop', to: 'cp', label: 'kubectl' },
      { from: 'cp', to: 'sys' },
      { from: 'cp', to: 'n1' },
      { from: 'n1', to: 'n2', dashed: true },
      { from: 'n2', to: 'n3', dashed: true },
      { from: 'user', to: 'lb' },
      { from: 'lb', to: 'n1' },
      { from: 'n1', to: 'api1' },
      { from: 'n2', to: 'api2' },
      { from: 'n3', to: 'web' },
      { from: 'acr', to: 'n3', label: 'AcrPull' },
      { from: 'n1', to: 'entra', dashed: true, label: 'token' },
    ],
  },
  steps: [
    {
      label: 'Hard way',
      tag: 'problem',
      title: 'Running Kubernetes yourself is a lot of work',
      body:
        'Kubernetes has a **control plane** (the brain that decides where every app runs). Running that brain yourself is hard. You must keep it alive, back up its memory and upgrade it safely. One mistake and the whole cluster gets confused. TaskBoard’s team just wants to ship to-do lists, not babysit a brain.',
      analogy: 'Imagine opening a restaurant and also having to build and run the head office: payroll, scheduling, security. You just wanted to cook.',
      deeper:
        'A self-managed cluster means running and patching the **API server**, **etcd** (with backups and quorum across 3 or 5 members), the **scheduler** and **controller manager**, rotating certificates, and upgrading every component in the right order. Tools like kubeadm help, but the operational load stays with you. Managed offerings (AKS, EKS, GKE) take the control plane off your plate so you can focus on workloads.',
      scene: {
        active: ['cp'],
        dim: ['sys', 'n1', 'n2', 'n3', 'api1', 'api2', 'web'],
        hide: ['entra', 'acr', 'lb', 'user'],
        notes: [{ at: 'cp', text: 'Who keeps the\nbrain alive?', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Managed',
      tag: 'concept',
      title: 'Azure runs the control plane for you',
      body:
        'With **AKS** (Azure Kubernetes Service), Azure runs the brain for you. It keeps the control plane healthy, patched and backed up. You never even see those machines. On the Free tier you don’t pay for the brain at all. On the Standard tier you pay a little and get a promise of uptime.',
      analogy: 'It’s like renting a restaurant where the landlord runs the head office for you. You never visit it, but your staff schedules and payroll just work.',
      deeper:
        'AKS hosts the API server and etcd in a Microsoft-managed subscription. Tiers:\n\n- **Free**: no control-plane charge, no financially backed SLA; fine for dev/test.\n- **Standard**: per-cluster fee, uptime **SLA** (99.95% with zones), scales the control plane for larger clusters; use for `aks-taskboard`.\n- **Premium**: adds long-term support for older Kubernetes versions.\n\n`az aks create -g rg-taskboard-prod -n aks-taskboard --tier standard --kubernetes-version 1.31 ...` You still choose **when** to upgrade (or set an auto-upgrade channel and a maintenance window).',
      callout: { kind: 'key', text: 'Azure owns the brain (control plane). You own the workers (nodes) and everything you run on them.' },
      scene: {
        active: ['cp'],
        hide: ['entra', 'acr', 'lb', 'user'],
        dim: ['api1', 'api2', 'web'],
        zones: [{ label: 'Managed by Azure', x: 190, y: 28, w: 120, h: 112, tone: 'ctrl' }],
      },
    },
    {
      label: 'Node pools',
      tag: 'concept',
      title: 'Node pools: the workers you own',
      body:
        'The apps run on **nodes** (virtual computers rented from Azure). Nodes of the same size form a **node pool**. Each pool is a **VM Scale Set**: a group of identical machines Azure can grow or shrink. TaskBoard’s user pool has 2 to 5 nodes. You choose their size and pay for them, and you decide when to upgrade them.',
      analogy: 'Think of a node pool as a team of identical cooks in matching uniforms. Busy night? Hire two more. Quiet morning? Send some home.',
      deeper:
        'Each node pool maps to a **Virtual Machine Scale Set (VMSS)** in the managed `MC_` resource group. You own: VM size, OS (Azure Linux or Ubuntu), node count, zones, node image upgrades, and the **cluster autoscaler** settings:\n\n`az aks nodepool add -g rg-taskboard-prod --cluster-name aks-taskboard -n user --mode User --node-vm-size Standard_D4s_v5 --zones 1 2 3 --enable-cluster-autoscaler --min-count 2 --max-count 5`\n\nNode OS patches arrive via node image upgrades (`--node-os-upgrade-channel NodeImage`).',
      scene: {
        active: ['n1', 'n2', 'n3'],
        hot: ['cp-n1', 'n1-n2', 'n2-n3'],
        hide: ['entra', 'acr', 'lb', 'user'],
        zones: [
          { label: 'Managed by Azure', x: 190, y: 28, w: 120, h: 112, tone: 'ctrl' },
          { label: 'User pool · VMSS (2–5 nodes)', x: 345, y: 160, w: 405, h: 250, tone: 'ok' },
        ],
      },
    },
    {
      label: 'System vs user',
      tag: 'concept',
      title: 'System pool vs user pool',
      body:
        'Every AKS cluster has a **system pool**. It runs the cluster’s own helpers, like the phone book that lets pods find each other. TaskBoard’s pods go in a separate **user pool**. Keeping them apart means a busy TaskBoard can never squeeze out the helpers the cluster needs to stay alive.',
      analogy: 'It’s like a restaurant with a separate staff room. The cleaners and the manager work there, while the cooks stay in the kitchen. A rush of orders never pushes the manager out.',
      deeper:
        'A **System** mode pool is required and hosts `kube-system` add-ons: CoreDNS, metrics-server, konnectivity-agent, CSI drivers. Taint it so app pods stay off:\n\n`--node-taints CriticalAddonsOnly=true:NoSchedule`\n\n**User** mode pools run workloads and can even scale to zero. Use at least 2–3 system nodes across zones in production. Separate user pools let you mix VM sizes (for example a spot pool for batch jobs, or GPU nodes), each with its own autoscaler limits.',
      scene: {
        active: ['sys', 'api1', 'api2', 'web'],
        hot: ['cp-sys'],
        hide: ['entra', 'acr', 'lb', 'user'],
        zones: [
          { label: 'System pool', x: 195, y: 165, w: 110, h: 95, tone: 'ctrl' },
          { label: 'User pool · VMSS (2–5 nodes)', x: 345, y: 160, w: 405, h: 250, tone: 'ok' },
        ],
      },
    },
    {
      label: 'Networking',
      tag: 'concept',
      title: 'Giving every pod an address',
      body:
        'Each pod needs an address so others can reach it. With **Azure CNI Overlay**, nodes get addresses from TaskBoard’s private network, `vnet-taskboard`. Pods get addresses from a separate private range that lives only inside the cluster. So you can run hundreds of pods without using up your network’s addresses.',
      analogy: 'Imagine each cook has a desk phone number inside the restaurant. Callers from outside dial the restaurant’s main number, and the switchboard connects them.',
      deeper:
        'AKS networking options: **kubenet** (being retired), **Azure CNI** (pods take VNet IPs, which drains subnets), and **Azure CNI Overlay** (the recommended default). With Overlay:\n\n- nodes get IPs from the AKS subnet of `vnet-taskboard`\n- pods get IPs from a private `--pod-cidr` such as `192.168.0.0/16`\n- traffic leaving the cluster is SNATed to the node IP\n\n`az aks create ... --network-plugin azure --network-plugin-mode overlay --pod-cidr 192.168.0.0/16 --network-dataplane cilium` (Azure CNI powered by Cilium adds eBPF and network policies).',
      scene: {
        active: ['api1', 'api2', 'web'],
        hide: ['entra', 'acr', 'lb', 'user'],
        hot: ['n1-n2', 'n2-n3'],
        packets: [{ path: ['api1', 'n1', 'n2', 'api2'], label: '192.168.1.7 → .2.9', tone: 'data' }],
        zones: [{ label: 'vnet-taskboard · AKS subnet 10.10.0.0/22', x: 195, y: 160, w: 560, h: 250, tone: 'req' }],
      },
    },
    {
      label: 'Load Balancer',
      tag: 'concept',
      title: 'How users reach TaskBoard',
      body:
        'Users on the internet can’t see private pod addresses. So AKS creates an **Azure Load Balancer** (a traffic director with a public address). It spreads incoming visitors across the nodes. There, the **ingress controller** (a smart doorman inside the cluster) sends each request to the right pod: `/api` to the API, everything else to the website.',
      analogy: 'It’s like the restaurant’s front door and host. Guests arrive at one door, and the host leads each one to the right table.',
      deeper:
        'When a Service has `type: LoadBalancer`, the cloud controller manager configures the cluster’s **Azure Standard Load Balancer** with a public IP and rules to the node pool. For TaskBoard only the ingress controller’s Service (AKS application routing) is `LoadBalancer`; `taskboard-api` stays `ClusterIP` (:80 → 3000).\n\nFlow: user → LB public IP → node → gateway/ingress pod → `taskboard-api` Service → pod. Community ingress-nginx is no longer maintained, so the modern setup is the **Gateway API**: a `Gateway` plus an `HTTPRoute` sending `/api` to `taskboard-api`, served by the application routing add-on or by **Application Gateway for Containers**, a managed L7 load balancer outside the cluster.',
      scene: {
        active: ['lb'],
        hide: ['entra', 'acr'],
        hot: ['user-lb', 'lb-n1', 'n1-api1'],
        packets: [{ path: ['user', 'lb', 'n1', 'api1'], label: 'GET /api/tasks', tone: 'req' }],
      },
    },
    {
      label: 'ACR',
      tag: 'technique',
      title: 'Letting the cluster pull from ACR',
      body:
        'TaskBoard’s images wait in the registry `taskboardacr`. Nodes must be allowed to download them. One command grants that: `az aks update --attach-acr`. It gives the nodes a **pull-only** permission. No passwords are stored anywhere. If you forget it, pods get stuck and say they can’t pull the image.',
      analogy: 'Think of a supplier’s warehouse. Instead of copying a key for every cook, the landlord adds your restaurant to the supplier’s “allowed to collect” list.',
      deeper:
        '`az aks update -g rg-taskboard-prod -n aks-taskboard --attach-acr taskboardacr`\n\nThis assigns the **AcrPull** role on the registry to the cluster’s **kubelet managed identity**. The kubelet then authenticates to `taskboardacr.azurecr.io` automatically, so no `imagePullSecrets` are needed.\n\nVerify with `az aks check-acr -g rg-taskboard-prod -n aks-taskboard --acr taskboardacr.azurecr.io`. Missing permissions show up as `ErrImagePull` / `ImagePullBackOff` with a 401 in `kubectl describe pod`.',
      callout: { kind: 'warn', text: 'If a pod shows **ImagePullBackOff**, check the image name and tag first, then check that the cluster can pull from ACR.' },
      scene: {
        active: ['acr', 'web'],
        hide: ['entra', 'lb', 'user'],
        hot: ['acr-n3', 'n3-web'],
        packets: [{ path: ['acr', 'n3', 'web'], label: 'taskboard-web:3f2a1c9', tone: 'data' }],
      },
    },
    {
      label: 'Identity',
      tag: 'technique',
      title: 'Workload Identity: pods with an Azure badge',
      body:
        'Sometimes TaskBoard’s API needs to talk to Azure, for example to read a password from Key Vault. Old apps kept a secret key in a file for that. With **Workload Identity**, the pod shows its Kubernetes badge to Entra ID. Entra ID swaps it for a short-lived Azure pass. No secret is stored in the cluster.',
      analogy: 'It’s like a cook showing their restaurant staff badge at the supplier. The supplier phones the restaurant to check it, then hands over a one-day pass.',
      deeper:
        'Enable it: `az aks update ... --enable-oidc-issuer --enable-workload-identity`. Then:\n\n- Create a user-assigned managed identity `id-taskboard-api`.\n- Add a **federated credential** trusting `system:serviceaccount:taskboard:taskboard-api` from the cluster’s OIDC issuer URL.\n- Annotate the ServiceAccount: `azure.workload.identity/client-id: <clientId>` and label the pod `azure.workload.identity/use: "true"`.\n\nThe webhook injects a projected token; Azure SDKs exchange it for an Entra token. This replaces the deprecated AAD Pod Identity.',
      scene: {
        active: ['entra', 'api1'],
        hide: ['acr', 'lb', 'user'],
        hot: ['n1-entra', 'n1-api1'],
        packets: [
          { path: ['api1', 'n1', 'entra'], label: 'SA token', tone: 'ctrl' },
          { path: ['entra', 'n1', 'api1'], label: 'Azure token', tone: 'ok', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Connect',
      tag: 'technique',
      title: 'Connecting with az aks get-credentials',
      body:
        'To look inside the cluster from your laptop, you need its address and a way to sign in. One command fetches both: `az aks get-credentials`. It saves them in a small file called a **kubeconfig**. After that, `kubectl get pods -n taskboard` shows TaskBoard’s pods. With Entra sign-in turned on, Azure checks who you are first.',
      analogy: 'It’s like the landlord handing you the restaurant’s address and a staff badge. Now you can walk in and check on the kitchen.',
      deeper:
        '- `az aks get-credentials -g rg-taskboard-prod -n aks-taskboard`\n- `kubelogin convert-kubeconfig -l azurecli`\n- `kubectl get nodes -o wide`\n- `kubectl get pods -n taskboard`\n\nWith **Entra ID integration + Azure RBAC for Kubernetes**, access is granted by roles such as *Azure Kubernetes Service RBAC Reader* scoped to the `taskboard` namespace. Disable local accounts (`--disable-local-accounts`) so nobody uses the all-powerful `--admin` credentials. For extra safety use a **private cluster** or authorised IP ranges on the API server.',
      scene: {
        active: ['laptop', 'cp'],
        hide: ['entra', 'acr', 'lb', 'user'],
        hot: ['laptop-cp'],
        packets: [
          { path: ['laptop', 'cp'], label: 'get pods -n taskboard', tone: 'req' },
          { path: ['cp', 'laptop'], label: '3 api, 2 web Running', tone: 'res', delay: 1.6 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Azure runs the **control plane**. You own the **node pools**.\n- Each pool is a **VM Scale Set** that can grow and shrink.\n- The **system pool** runs cluster helpers. The **user pool** runs TaskBoard.\n- **Azure CNI Overlay** gives pods private addresses. The **Load Balancer** lets users in.\n- `--attach-acr` lets nodes pull images, **Workload Identity** lets pods use Azure, and `az aks get-credentials` lets you in.',
      deeper:
        '- Control plane: Azure-managed; choose Free vs Standard (SLA) tier and an upgrade channel.\n- Node pools = VMSS; system (tainted, zonal) + user pools with cluster autoscaler 2–5.\n- Networking: Azure CNI Overlay (+ Cilium), Standard LB for ingress, AGC as the native L7 option.\n- Kubelet identity + AcrPull via `--attach-acr`; Workload Identity via OIDC issuer + federated credentials.\n- Entra-integrated `kubectl` access, local accounts disabled.',
      scene: { active: ['cp', 'sys', 'n1', 'n2', 'n3', 'lb', 'acr', 'entra'] },
    },
  ],
  devNotes: [
    'Pick the Standard tier, zones 1–3 and at least 3 system nodes for production; the Free tier has no uptime SLA.',
    'Set `--auto-upgrade-channel patch` (or `stable`) plus a planned maintenance window, and test upgrades on a staging cluster first; AKS supports roughly the three latest minor versions.',
    'Size the pod CIDR and node subnet for future growth; subnet and network plugin choices are hard or impossible to change later.',
    'Use `az aks check-acr` and `kubectl describe pod` to debug image pulls; use `kubectl get events -n taskboard --sort-by=.lastTimestamp` for scheduling problems.',
    'Use PodDisruptionBudgets so node image upgrades and autoscaler scale-downs never evict all `taskboard-api` replicas at once.',
  ],
  interview: [
    {
      q: 'In AKS, what does Microsoft manage and what are you responsible for?',
      a: 'Microsoft runs the control plane: API server, etcd, scheduler, controller manager, their HA, patching and backups. You own the node pools (VM size, count, zones, node image and Kubernetes version upgrades, autoscaling), networking choices, add-ons, RBAC, workloads, their security and their data. It is a shared responsibility model: AKS makes upgrades easy, but you decide when and verify your apps survive them.',
    },
    {
      q: 'Why separate system and user node pools?',
      a: 'The system pool runs critical `kube-system` components like CoreDNS and metrics-server. If application pods share those nodes, a memory-hungry or noisy workload can starve or evict them and break DNS for the whole cluster. Tainting the system pool with `CriticalAddonsOnly=true:NoSchedule` keeps apps off; user pools can then be sized, scaled (even to zero) and upgraded independently.',
    },
    {
      q: 'Compare Azure CNI, Azure CNI Overlay and kubenet.',
      a: 'Kubenet gives pods IPs from a private range and uses route tables; it is being retired. Classic Azure CNI assigns real VNet IPs to every pod, which makes pods directly routable but consumes subnet space fast. Azure CNI Overlay gives nodes VNet IPs and pods IPs from a separate overlay CIDR, avoiding IP exhaustion with good performance; it is the recommended default, optionally with the Cilium dataplane for eBPF and network policy.',
    },
    {
      q: 'How does a pod in AKS access Key Vault without a stored secret?',
      a: 'With Microsoft Entra Workload ID. The cluster exposes an OIDC issuer; a user-assigned managed identity has a federated credential that trusts a specific Kubernetes service account. The pod’s projected service-account token is exchanged with Entra ID for an access token, and the identity has a data-plane role like Key Vault Secrets User. Nothing long-lived is stored in the cluster.',
    },
  ],
  pitfalls: [
    'Running app pods on the system pool, then wondering why DNS breaks under load.',
    'Choosing classic Azure CNI with a small /24 subnet and running out of IPs when the autoscaler adds nodes.',
    'Using `az aks get-credentials --admin` day to day; it bypasses Entra ID and RBAC auditing.',
    'Forgetting `--attach-acr` (or the AcrPull role) and chasing ImagePullBackOff errors.',
  ],
};

/* ───────────────────────── Lesson: PostgreSQL on Azure ───────────────────────── */
const postgresOnAzure: Lesson = {
  id: 'dv-postgres-on-azure',
  title: 'Where TaskBoard’s Database Lives',
  minutes: 12,
  level: 'Intermediate',
  summary: 'TaskBoard’s tasks live in Azure Database for PostgreSQL Flexible Server, reached privately from AKS with a password kept in Key Vault.',
  bigIdea: 'A managed database is like keeping your valuables in a bank vault with guards and backups, instead of in a shoebox under your bed.',
  learn: [
    'Why a managed Postgres server is easier than running Postgres in the cluster',
    'What Flexible Server does for you: backups, high availability and patching',
    'How private access keeps the database off the internet',
    'How the API gets its connection string and password from Key Vault',
    'Why connection pooling with PgBouncer matters',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'api', kind: 'pod', x: 120, y: 110, label: 'taskboard-api', sub: ':3000', info: 'Reads `DATABASE_URL` and the mounted `DB_PASSWORD` at startup.' },
      { id: 'csi', kind: 'file', x: 120, y: 230, label: 'Secret volume', sub: '/mnt/secrets-store', info: 'A Secrets Store CSI volume: Key Vault secrets appear as files in the pod.' },
      { id: 'kv', kind: 'vault', x: 120, y: 350, label: 'kv-taskboard', sub: 'Key Vault', info: 'Stores the secret `taskboard-db-password`.' },
      { id: 'entra', kind: 'lock', x: 290, y: 350, label: 'Entra ID', sub: 'Workload Identity', info: 'Gives the CSI driver an Azure token on behalf of the `taskboard-api` service account.' },
      { id: 'pgb', kind: 'queue', x: 300, y: 110, label: 'PgBouncer', sub: ':6432 built-in', info: 'A connection pooler. Flexible Server has one built in on port 6432.' },
      { id: 'pg', kind: 'db', x: 480, y: 110, label: 'taskboard-pg', sub: 'primary · zone 1', info: 'Azure Database for PostgreSQL Flexible Server, PostgreSQL 16, database `taskboard`.' },
      { id: 'standby', kind: 'db', x: 660, y: 110, label: 'Standby', sub: 'zone 2', info: 'Zone-redundant HA standby, kept in sync and promoted automatically on failure.' },
      { id: 'sts', kind: 'container', x: 480, y: 250, label: 'postgres-0', sub: 'StatefulSet', info: 'The do-it-yourself option: Postgres running as a pod in AKS.' },
      { id: 'disk', kind: 'disk', x: 660, y: 250, label: 'Azure Disk', sub: 'PVC 128 Gi', info: 'A PersistentVolumeClaim backed by an Azure managed disk.' },
    ],
    links: [
      { from: 'api', to: 'pgb' },
      { from: 'pgb', to: 'pg' },
      { from: 'pg', to: 'standby', dashed: true, label: 'sync' },
      { from: 'api', to: 'csi' },
      { from: 'csi', to: 'kv' },
      { from: 'csi', to: 'entra', dashed: true },
      { from: 'api', to: 'sts', dashed: true },
      { from: 'sts', to: 'disk' },
    ],
  },
  steps: [
    {
      label: 'Precious data',
      tag: 'problem',
      title: 'Pods come and go. Tasks must not.',
      body:
        'In Kubernetes, pods are replaced all the time. That’s fine for the API: a new copy starts in seconds. But the **database** holds every task anyone ever wrote. If it disappears, the tasks are gone forever. So where should TaskBoard’s data live, and who keeps it safe?',
      analogy: 'Imagine the cooks in a restaurant can change every day. But the recipe book and the customer orders must never be lost.',
      deeper:
        'Application pods are **stateless and disposable**: Kubernetes kills, reschedules and replaces them freely. Databases are **stateful**: they need durable storage, consistent backups, point-in-time recovery, replication, failover, version upgrades and tuning.\n\nFor TaskBoard the data is the table `tasks(id serial, title text, done boolean, created_at timestamptz)` in database `taskboard` on PostgreSQL 16. The question is whether to run Postgres **yourself** inside AKS, or use Azure’s **managed** service.',
      scene: {
        active: ['api'],
        hide: ['csi', 'kv', 'entra', 'pgb', 'standby', 'sts', 'disk'],
        notes: [{ at: 'pg', text: 'Every task ever\nwritten lives here', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Flexible Server',
      tag: 'concept',
      title: 'A managed database: Flexible Server',
      body:
        '**Azure Database for PostgreSQL Flexible Server** is Postgres that Azure looks after. It takes **backups** (saved copies) every day. It installs safety updates in a time window you pick. It can keep a spare copy ready. TaskBoard’s server is called `taskboard-pg`. The team just creates the `taskboard` database and uses it.',
      analogy: 'It’s like a bank vault for your valuables. The bank has guards, cameras and copies of your records. You just visit to put things in and take them out.',
      deeper:
        'Flexible Server (Single Server was retired in 2025) gives you:\n\n- automatic backups with **point-in-time restore** (7–35 days), optionally geo-redundant\n- minor version patching in a **custom maintenance window**; major upgrades in place\n- compute tiers (Burstable, General Purpose, Memory Optimized) you can scale, plus storage autogrow\n- built-in PgBouncer, extensions, read replicas\n\n`az postgres flexible-server create -g rg-taskboard-prod -n taskboard-pg --version 16 --tier GeneralPurpose --sku-name Standard_D2ds_v5 --high-availability ZoneRedundant`',
      callout: { kind: 'key', text: 'Keep TaskBoard’s code in the cluster and its data in a managed database. Let Azure do the risky database chores.' },
      scene: {
        active: ['pg'],
        hide: ['csi', 'kv', 'entra', 'pgb', 'standby', 'sts', 'disk'],
        tables: [
          {
            title: 'Azure does for you',
            cols: ['Chore', 'How'],
            rows: [
              ['Backups', 'daily + logs, PITR'],
              ['Patching', 'your window'],
              ['HA', 'standby in zone 2'],
              ['Scaling', 'change SKU'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'StatefulSet',
      tag: 'tradeoff',
      title: 'Why not run Postgres inside the cluster?',
      body:
        'You *could* run Postgres as a pod using a **StatefulSet** (a Kubernetes setup for apps with a fixed name and their own disk). It’s cheaper on paper. But now you do all the chores: backups, upgrades, spare copies and switching over when one breaks. A slip during a node upgrade could lose tasks.',
      analogy: 'Keeping valuables in a shoebox under your bed is free. But you are now the guard, the insurance company and the one who must remember to make copies.',
      deeper:
        'A StatefulSet gives each pod a stable name (`postgres-0`) and its own **PersistentVolumeClaim** (an Azure Disk). Disks are zonal, so the pod can only reschedule within one zone. You must add:\n\n- streaming replication and automatic failover (Patroni or an operator such as CloudNativePG)\n- WAL archiving and tested restores\n- PodDisruptionBudgets so node upgrades don’t kill the primary\n- monitoring, tuning and major-version upgrades\n\nOperators make this workable, and it suits dev clusters or special extensions. For most teams the managed service is cheaper once you count engineer time.',
      scene: {
        active: ['sts', 'disk'],
        dim: ['pg'],
        hide: ['csi', 'kv', 'entra', 'pgb', 'standby'],
        hot: ['api-sts', 'sts-disk'],
        notes: [{ at: 'disk', text: 'you own backups,\nfailover, upgrades', tone: 'bad', pos: 'bottom' }],
        zones: [{ label: 'inside AKS (the hard way)', x: 420, y: 200, w: 320, h: 110, tone: 'bad' }],
      },
    },
    {
      label: 'HA',
      tag: 'concept',
      title: 'High availability: a spare ready to go',
      body:
        '**High availability** means TaskBoard keeps working even if something breaks. Flexible Server can keep a **standby** (a spare copy of the database) in a different zone. Every change is copied to it straight away. If the main server’s building loses power, Azure switches to the spare in a minute or two. No tasks are lost.',
      analogy: 'It’s like a second bank vault across town that copies every deposit the moment it happens. If one vault floods, the other opens its doors.',
      deeper:
        'With `--high-availability ZoneRedundant` the standby runs in another availability zone and receives **synchronous** replication, so a committed transaction exists in both zones (RPO ≈ 0). On failure Azure promotes the standby and moves the DNS name; failover typically takes 60–120 seconds.\n\nThe API must handle that: retry on connection errors and keep using the server’s **hostname**, never its IP. HA also makes planned maintenance shorter. Read replicas are a separate feature for read scaling or cross-region DR.',
      scene: {
        active: ['pg', 'standby'],
        hide: ['csi', 'kv', 'entra', 'pgb', 'sts', 'disk'],
        hot: ['pg-standby'],
        packets: [{ path: ['pg', 'standby'], label: 'WAL sync', tone: 'data' }],
      },
    },
    {
      label: 'Private',
      tag: 'concept',
      title: 'Private access: no door to the internet',
      body:
        'A database should never face the open internet. TaskBoard’s server has **private access**: it sits inside `vnet-taskboard`, TaskBoard’s private network, and has no public address at all. Only things inside the network, like the API pods in AKS, can reach it. Hackers scanning the internet simply can’t see it.',
      analogy: 'It’s like a vault with no street entrance. The only way in is through a locked corridor from the bank’s own building.',
      deeper:
        'Private access (VNet integration) puts `taskboard-pg` in a **delegated subnet** (for example `snet-postgres`, delegated to `Microsoft.DBforPostgreSQL/flexibleServers`) with **no public endpoint**. A **private DNS zone** such as `taskboard-pg.private.postgres.database.azure.com`, linked to the VNet, lets pods resolve the name to a private IP.\n\nThe AKS subnet and the Postgres subnet are in the same VNet (or peered VNets). Lock it down further with an NSG allowing only TCP 5432 (and 6432) from the AKS subnet. This must be chosen at create time.',
      callout: { kind: 'warn', text: 'The choice between public and private access is made when you create the server. Plan the network first.' },
      scene: {
        active: ['api', 'pg'],
        hide: ['csi', 'kv', 'entra', 'sts', 'disk'],
        hot: ['api-pgb', 'pgb-pg'],
        packets: [{ path: ['api', 'pgb', 'pg'], label: 'TCP 5432 private', tone: 'req' }],
        zones: [
          { label: 'vnet-taskboard', x: 60, y: 40, w: 700, h: 270, tone: 'req' },
          { label: 'AKS subnet', x: 70, y: 60, w: 110, h: 110, tone: 'ok' },
          { label: 'snet-postgres (delegated)', x: 250, y: 60, w: 500, h: 115, tone: 'data' },
        ],
      },
    },
    {
      label: 'Connection',
      tag: 'example',
      title: 'TaskBoard’s connection string',
      body:
        'The API finds the database using a **connection string**: one line with the server name, port, database name and user. Locally it pointed at `db:5432`. In Azure it points at the Flexible Server name instead. The name goes in a ConfigMap, because it isn’t secret. The **password** is never written there.',
      analogy: 'It’s like the address and account number on a bank form. Anyone can see the address. The PIN stays secret and is filled in separately.',
      deeper:
        'Local: `DATABASE_URL=postgres://taskboard:****@db:5432/taskboard`\n\nProduction (ConfigMap `taskboard-config`):\n\n`DB_HOST=taskboard-pg.postgres.database.azure.com`, `DB_PORT=6432`, `DB_NAME=taskboard`, `DB_USER=taskboard`, `PGSSLMODE=require`\n\nThe API builds the URL at startup, reading `DB_PASSWORD` from the mounted secret file. TLS is enforced by default (`require_secure_transport=on`). An even better option is **Entra authentication** for Postgres, where the API uses its Workload Identity token as the password and no database password exists at all.',
      scene: {
        active: ['api'],
        hide: ['csi', 'kv', 'entra', 'sts', 'disk'],
        tables: [
          {
            title: 'taskboard-config',
            cols: ['Key', 'Value'],
            rows: [
              ['DB_HOST', 'taskboard-pg…azure.com'],
              ['DB_PORT', '6432'],
              ['DB_NAME', 'taskboard'],
              ['DB_PASSWORD', '(from Key Vault)'],
            ],
            hi: [3],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Key Vault',
      tag: 'technique',
      title: 'The password lives in Key Vault',
      body:
        'The database password is kept in **Key Vault** `kv-taskboard`, Azure’s safe for secrets. A helper called the **CSI driver** (a plug-in that adds storage to pods) fetches it when the pod starts. It shows the pod its Workload Identity badge, gets the password and places it as a small file. No password ever sits in git or the image.',
      analogy: 'It’s like a courier collecting the vault PIN from the bank each morning. He shows his badge, gets the sealed envelope and puts it on the cook’s desk.',
      deeper:
        'Enable the add-on: `az aks enable-addons -a azure-keyvault-secrets-provider`. Grant `id-taskboard-api` the **Key Vault Secrets User** role on `kv-taskboard`. Then a `SecretProviderClass`:\n\n`provider: azure`, `parameters: { clientID: <id>, keyvaultName: kv-taskboard, tenantId: <tid>, objects: "array: - objectName: taskboard-db-password, objectType: secret" }`\n\nThe pod mounts a `csi` volume with `driver: secrets-store.csi.k8s.io`. Optionally `secretObjects` also syncs it into a Kubernetes Secret for `env`. Enable rotation (`--enable-secret-rotation`) so new versions are picked up.',
      scene: {
        active: ['kv', 'csi'],
        hide: ['standby', 'sts', 'disk'],
        hot: ['csi-entra', 'csi-kv', 'api-csi'],
        packets: [
          { path: ['csi', 'entra'], label: 'SA token', tone: 'ctrl' },
          { path: ['kv', 'csi'], label: 'DB_PASSWORD ****', tone: 'data', delay: 1.6 },
          { path: ['csi', 'api'], label: 'file mounted', tone: 'ok', delay: 3.0 },
        ],
      },
    },
    {
      label: 'Pooling',
      tag: 'technique',
      title: 'Connection pooling with PgBouncer',
      body:
        'Opening a database connection is slow, and Postgres can only handle so many at once. With 10 API pods each opening 20 connections, that is 200! **PgBouncer** is a **connection pooler**: a middleman that keeps a few connections open and shares them. Flexible Server has one built in. TaskBoard just connects to port 6432.',
      analogy: 'Think of a bank with only a few cashiers. A queue manager at the door sends each customer to the next free cashier, instead of hiring a cashier per customer.',
      deeper:
        'Every Postgres connection is a backend process using memory; `max_connections` is limited by SKU. Scaling `taskboard-api` with the HPA multiplies client pools (`pg.Pool({ max: 10 })` × pods).\n\nEnable the built-in pooler: `az postgres flexible-server parameter set -g rg-taskboard-prod -s taskboard-pg -n pgbouncer.enabled -v true`, then connect on **6432**. Use **transaction** pooling mode, keep per-pod pool sizes small, and avoid session features (session-level `SET`, advisory locks held across transactions) that break with transaction pooling. Run migrations directly on 5432.',
      callout: { kind: 'tip', text: 'Run database migrations on port 5432, straight to Postgres. Send normal app traffic through PgBouncer on 6432.' },
      scene: {
        active: ['pgb'],
        hide: ['csi', 'kv', 'entra', 'sts', 'disk'],
        hot: ['api-pgb', 'pgb-pg'],
        packets: [
          { path: ['api', 'pgb'], label: '200 client conns', tone: 'req' },
          { path: ['pgb', 'pg'], label: '20 server conns', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Keep the app in AKS and the data in **Flexible Server**.\n- Azure handles backups, patching and a **standby** in another zone.\n- Postgres in the cluster is possible, but you do all the chores.\n- **Private access**: the database has no public address.\n- The password comes from **Key Vault**, and **PgBouncer** shares connections.',
      deeper:
        '- Flexible Server: PITR backups, maintenance windows, zone-redundant HA (sync, ~60–120 s failover).\n- StatefulSet + operator only when you have the skills and a reason.\n- Private access via delegated subnet + private DNS zone; TLS required.\n- Secrets Store CSI driver + Workload Identity + Key Vault Secrets User; or Entra auth for Postgres.\n- Built-in PgBouncer on 6432 in transaction mode; migrations on 5432.',
      scene: { active: ['api', 'pgb', 'pg', 'standby', 'kv'], hide: ['sts', 'disk'] },
    },
  ],
  devNotes: [
    'Handle failover in code: retry transient connection errors (`ECONNRESET`, `57P01 admin_shutdown`) with backoff, and keep pool `idleTimeoutMillis` and `connectionTimeoutMillis` explicit.',
    'Test restores, not just backups: periodically run a point-in-time restore of `taskboard-pg` to a new server and run smoke queries against it.',
    'Prefer Entra ID authentication for Postgres with Workload Identity; it removes the long-lived DB password entirely.',
    'Keep `max` pool size × max HPA replicas below the server’s connection limit, or put PgBouncer in front.',
  ],
  interview: [
    {
      q: 'Would you run PostgreSQL in Kubernetes or use a managed service? Why?',
      a: 'For most teams, a managed service such as Azure Database for PostgreSQL Flexible Server: backups with PITR, patching, zone-redundant HA and monitoring are built in, and the provider carries the operational risk. In-cluster Postgres via a StatefulSet and an operator (CloudNativePG, Zalando) is viable when you need unsupported extensions, portability or tight cost control, but you then own replication, failover, WAL archiving, restores and upgrades.',
    },
    {
      q: 'How do pods in AKS reach a Flexible Server with private access?',
      a: 'The server is injected into a delegated subnet of the same (or a peered) VNet as the AKS nodes, with no public endpoint. A private DNS zone linked to the VNet resolves the server name to its private IP. With Azure CNI Overlay, pod traffic is SNATed to the node IP, so NSG rules allow 5432/6432 from the AKS node subnet.',
    },
    {
      q: 'How do you deliver the database password to the API without storing it in Kubernetes manifests?',
      a: 'Store it in Key Vault, enable the Secrets Store CSI driver add-on, and use Workload Identity: a managed identity with Key Vault Secrets User and a federated credential for the `taskboard-api` service account. A SecretProviderClass mounts the secret as a file (optionally synced to a Kubernetes Secret). Better still, use Entra token authentication to Postgres so there is no password.',
    },
    {
      q: 'Why use PgBouncer, and what is a gotcha with transaction pooling?',
      a: 'Postgres uses a process per connection, so many pods with their own pools can exhaust `max_connections` and memory. PgBouncer multiplexes many client connections onto few server connections. In transaction mode a client only owns a server connection for one transaction, so session state (SET, temp tables, LISTEN/NOTIFY, session advisory locks) and some prepared-statement usage can break.',
    },
  ],
  pitfalls: [
    'Creating the server with public access “for now” and planning to switch later; the network mode is fixed at creation.',
    'Connecting by IP address instead of hostname, which breaks after an HA failover.',
    'Putting the DB password in `values.yaml`, a ConfigMap or the image.',
    'Running Postgres in a StatefulSet without tested backups and restores.',
  ],
};

/* ───────────────────────── Lesson: Infrastructure as Code ───────────────────────── */
const infraAsCode: Lesson = {
  id: 'dv-infrastructure-as-code',
  title: 'Infrastructure as Code with Terraform',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Instead of clicking resources into existence, TaskBoard’s whole Azure setup is written as code, reviewed in a PR and applied by a pipeline.',
  bigIdea: 'Infrastructure as code is like building with LEGO from an instruction booklet: anyone can rebuild the exact same model, and you can see what changed between versions.',
  learn: [
    'Why clicking in the portal (click-ops) is risky',
    'What Terraform is and how `init`, `plan` and `apply` work',
    'Why Terraform keeps a state file, and why it lives in Azure Storage',
    'How the RG, VNet, ACR, AKS, Postgres and Key Vault are created from code',
    'How a pipeline runs `plan` for review and `apply` after approval',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'dev', label: 'Developer', kind: 'laptop' },
      { id: 'pipe', label: 'Pipeline', kind: 'pipeline' },
      { id: 'state', label: 'tfstate', kind: 'disk' },
      { id: 'azure', label: 'Azure', kind: 'cloud' },
    ],
    messages: [
      { from: 'dev', to: 'pipe', label: 'PR: add taskboard-pg', tone: 'req', detail: 'infra/postgres.tf changed' },
      { from: 'pipe', to: 'state', label: 'init + lock state', tone: 'ctrl', detail: 'azurerm backend, blob lease' },
      { from: 'pipe', to: 'azure', label: 'refresh: read real infra', tone: 'req' },
      { from: 'pipe', to: 'dev', label: 'plan: 1 add, 0 destroy', tone: 'data', detail: 'posted as a PR comment' },
      { from: 'dev', to: 'pipe', label: 'approve + merge', tone: 'ok' },
      { from: 'pipe', to: 'azure', label: 'apply saved plan', tone: 'req' },
      { from: 'azure', to: 'pipe', label: 'taskboard-pg created', tone: 'res' },
      { from: 'pipe', to: 'state', label: 'write state + unlock', tone: 'ctrl' },
      { from: 'dev', to: 'azure', label: 'Infra matches the code', tone: 'ok', note: true },
      { from: 'dev', to: 'azure', label: 'portal: resize by hand', tone: 'bad', detail: 'click-ops change' },
      { from: 'pipe', to: 'dev', label: 'next plan: ~1 drift', tone: 'bad', detail: 'code and reality differ' },
    ],
  },
  steps: [
    {
      label: 'Click-ops',
      tag: 'problem',
      title: 'Why clicking around is risky',
      body:
        'Imagine building all of TaskBoard’s Azure pieces by clicking in the portal. It works, once. But nobody remembers every click. Rebuilding it for testing gives a slightly different result. Someone changes a setting and nobody knows who or why. This is called **click-ops**, and it leads to nasty surprises.',
      analogy: 'It’s like building a big LEGO castle without instructions. It looks great, but you can never build the same one again, and nobody knows who moved that tower.',
      deeper:
        'Manual changes are **not repeatable** (staging drifts from prod), **not reviewable** (no PR, no diff), **not auditable** beyond the activity log, and **slow to recover** after a disaster. Recreating `rg-taskboard-prod` from memory, with the right VNet ranges, AKS flags, Postgres private access and Key Vault roles, is a day of guesswork.\n\n**Infrastructure as Code** (IaC) describes the desired infrastructure in files kept in git, and a tool makes reality match them.',
      scene: { upTo: 0 },
    },
    {
      label: 'Terraform',
      tag: 'concept',
      title: 'Writing infrastructure down as code',
      body:
        'With **Terraform**, you write what you want in text files: “a resource group here, a database there.” The files live in git next to TaskBoard’s code. To change something, you open a **PR** (a request for teammates to review your change). Everyone can see exactly what will change before it happens.',
      analogy: 'Now you have a LEGO instruction booklet. Want a new tower? Add a page to the booklet and ask a friend to check it before you build.',
      deeper:
        'Terraform (or its open-source fork OpenTofu) uses **HCL** files and the `azurerm` provider:\n\n`resource "azurerm_resource_group" "prod" { name = "rg-taskboard-prod", location = "centralindia" }`\n\nIt is **declarative**: you describe the end state, and Terraform works out the create/update/delete calls. Files live in `/infra` of the `taskboard` repo (or a separate infra repo), so infrastructure changes go through the same PR review as code.',
      scene: { upTo: 1 },
    },
    {
      label: 'State',
      tag: 'concept',
      title: 'Terraform’s memory: the state file',
      body:
        'Terraform keeps a **state file**: its notebook of everything it has built. It compares the code, the notebook and the real Azure to work out what to change. The notebook is kept in **Azure Storage**, not on a laptop. While one person runs Terraform, the notebook is locked, so two people can’t build at once.',
      analogy: 'It’s like the build log a LEGO club keeps in the clubhouse. Everyone reads the same log, and whoever is building holds the pen.',
      deeper:
        '```hcl\nterraform {\n  backend "azurerm" {\n    resource_group_name  = "rg-taskboard-tfstate"\n    storage_account_name = "sttaskboardtfstate"\n    container_name       = "tfstate"\n    key                  = "prod.tfstate"\n    use_oidc             = true\n  }\n}\n```\nThe `azurerm` backend locks state with a **blob lease**. State can contain secrets, so restrict access to the storage account, enable versioning and soft delete, and never commit `*.tfstate` to git.',
      callout: { kind: 'warn', text: 'The state file can contain secrets. Keep it in locked-down storage, never in git.' },
      scene: { upTo: 2 },
    },
    {
      label: 'Plan',
      tag: 'technique',
      title: 'init, plan: look before you leap',
      body:
        'Terraform has three main commands. `terraform init` gets it ready. `terraform plan` is a dry run: it lists what **would** change, without touching anything. `terraform apply` actually makes the changes. The plan for this PR says “1 to add, 0 to destroy”. That’s exactly what the team expected.',
      analogy: 'It’s like laying out all the LEGO bricks on the table and checking the picture before you snap anything together.',
      deeper:
        '```bash\nterraform init                # providers + backend\nterraform fmt -check && terraform validate\nterraform plan -out tfplan    # + create, ~ update, - destroy\nterraform apply tfplan        # exactly the reviewed plan\n```\nRead the summary line carefully: `Plan: 1 to add, 0 to change, 0 to destroy`. A `-/+` (replace) on a database or AKS cluster means **data loss or downtime**; protect critical resources with `lifecycle { prevent_destroy = true }`.',
      scene: { upTo: 4 },
    },
    {
      label: 'Resources',
      tag: 'example',
      title: 'TaskBoard’s Azure, written as code',
      body:
        'TaskBoard’s `/infra` folder describes all of `rg-taskboard-prod`. One file makes the resource group and the private network. Others make the registry, the AKS cluster, the Postgres server and the Key Vault. Even the permissions are code, like letting AKS pull from the registry. Run it in an empty subscription and the whole setup appears.',
      analogy: 'The booklet has a chapter for each part of the castle: walls, towers, the gate and the treasure room. Follow every chapter and you get the whole castle.',
      deeper:
        'Key resources (abridged):\n\n- `azurerm_virtual_network` `vnet-taskboard` + subnets (AKS, delegated Postgres)\n- `azurerm_container_registry` `taskboardacr`\n- `azurerm_kubernetes_cluster` `aks-taskboard`: `network_plugin = "azure"`, `network_plugin_mode = "overlay"`, `oidc_issuer_enabled = true`, `workload_identity_enabled = true`, plus `azurerm_kubernetes_cluster_node_pool` `user` (2–5, zones 1–3)\n- `azurerm_postgresql_flexible_server` `taskboard-pg` (`version = "16"`, `delegated_subnet_id`, `high_availability { mode = "ZoneRedundant" }`)\n- `azurerm_key_vault` `kv-taskboard`\n- `azurerm_role_assignment` AcrPull for the kubelet identity\n\nGroup reusable pieces into **modules**.',
      scene: { upTo: 4, hi: [3] },
    },
    {
      label: 'Pipeline',
      tag: 'technique',
      title: 'Plan in the PR, apply after approval',
      body:
        'Nobody runs `apply` from their laptop. The pipeline does it. On every PR it runs `plan` and posts the result as a comment. A teammate reads it and approves. After the merge, the pipeline applies **exactly** that plan. It signs in to Azure with a short-lived pass, so no password is stored anywhere.',
      analogy: 'It’s like a LEGO club rule: you show your planned changes to the club captain, and only the club’s official builder snaps the bricks in.',
      deeper:
        'GitHub Actions sketch (`infra.yml`):\n\n- `on: pull_request` (paths `infra/**`) → `azure/login@v2` via **OIDC** → `terraform init` → `terraform plan -out tfplan` → upload plan, comment summary on the PR.\n- `on: push` to `main` → job with `environment: production` (required reviewers) → `terraform apply tfplan`.\n\nThe pipeline identity has a federated credential for the `taskboard` repo and the `production` environment, and only the roles it needs. Add policy checks (tflint, Checkov, `terraform validate`) before review.',
      scene: { upTo: 8 },
    },
    {
      label: 'Bicep',
      tag: 'tradeoff',
      title: 'Terraform or Bicep?',
      body:
        '**Bicep** is Microsoft’s own language for describing Azure. It only works for Azure, but it knows every new Azure feature on day one. And it needs no state file, because Azure itself remembers. **Terraform** works with many clouds and tools, like GitHub and Cloudflare. TaskBoard uses Terraform. Both are good choices.',
      analogy: 'It’s like choosing between the official LEGO booklet, which only builds LEGO, and a universal booklet that also covers other brick brands.',
      deeper:
        'Terraform vs Bicep:\n\n- **Scope**: multi-cloud + SaaS providers vs Azure only.\n- **State**: explicit state file (backend, locking) vs none; Azure Resource Manager is the source of truth.\n- **Preview**: `terraform plan` vs `az deployment group what-if`.\n- **Deploy**: `terraform apply` vs `az deployment group create -g rg-taskboard-prod -f main.bicep`.\n- **New Azure features**: provider release lag vs same day.\n\nBicep **deployment stacks** add managed cleanup of removed resources. Pick one per estate and stick with it.',
      scene: { upTo: 8, hi: [5, 6] },
    },
    {
      label: 'Drift',
      tag: 'problem',
      title: 'When someone clicks anyway: drift',
      body:
        'One night, someone resizes the database in the portal to fix a slow day. Now the real Azure and the code disagree. That is called **drift**. The next `plan` spots it and offers to undo the change. The fix is simple: make the change in code, through a PR, so the booklet stays true.',
      analogy: 'Someone swapped a tower brick without updating the booklet. The next time the club checks the castle against the booklet, the difference jumps out.',
      deeper:
        'Terraform refreshes real resource attributes during `plan`, so manual changes show up as `~ update in-place` back to the coded value. Options:\n\n- revert the manual change (apply the code), or\n- update the code to match, then apply (no-op).\n\nDetect drift on a schedule: a nightly `terraform plan -detailed-exitcode` (exit code 2 = changes) that alerts the team. Reduce it with Azure RBAC (humans get Reader in prod), Azure Policy and resource locks.',
      callout: { kind: 'tip', text: 'Run `plan` every night. If it finds changes nobody coded, someone clicked.' },
      scene: { upTo: 11, hi: [9, 10] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Click-ops can’t be repeated or reviewed. **IaC** can.\n- `init` gets ready, `plan` shows changes, `apply` makes them.\n- Terraform’s **state** lives locked in Azure Storage.\n- The pipeline plans on every PR and applies after approval.\n- **Bicep** is the Azure-only alternative. Watch out for **drift**.',
      deeper:
        '- Declarative HCL + `azurerm` provider, organised into modules.\n- Remote state in an `azurerm` backend with blob-lease locking, versioning, restricted access.\n- `plan -out` in PR, human review, `apply tfplan` in a protected environment via OIDC.\n- `prevent_destroy` on stateful resources; watch for `-/+` replacements.\n- Nightly drift detection; Bicep + `what-if` as the Azure-native option.',
      scene: { upTo: 11, hi: [3, 5, 7] },
    },
  ],
  devNotes: [
    'Pin provider and Terraform versions (`required_providers { azurerm = { version = "~> 4.0" } }`) and commit `.terraform.lock.hcl`.',
    'Split state per environment and per blast radius (network, cluster, data) so one bad plan can’t touch everything.',
    'Use `terraform import` (or `import` blocks) to adopt resources that were created by hand.',
    'Never put secrets in `.tfvars` in git; generate them (for example `random_password`) straight into Key Vault, or use Entra auth.',
  ],
  interview: [
    {
      q: 'What is Terraform state and how do you manage it in a team?',
      a: 'State maps resources in code to real resource IDs and caches their attributes, so Terraform can compute diffs. In teams it must be remote and locked: on Azure, an `azurerm` backend in a storage account with blob-lease locking, versioning and soft delete, accessed via OIDC or managed identity. Restrict access because state may contain secrets, and split state by environment to limit blast radius.',
    },
    {
      q: 'How would you run Terraform safely in CI/CD?',
      a: 'On PRs: fmt, validate, lint and a `plan -out` that is posted to the PR for review. On merge: an apply job in a protected environment with required reviewers, applying the exact saved plan artifact. Authenticate with OIDC federated credentials and a least-privilege identity, serialise runs per state, and run scheduled drift detection with `-detailed-exitcode`.',
    },
    {
      q: 'Terraform vs Bicep for an Azure-only company?',
      a: 'Bicep is Azure-native, stateless (Resource Manager is the source of truth), supports new resource types immediately and has `what-if` previews and deployment stacks. Terraform has a richer ecosystem, multi-provider support (GitHub, Cloudflare, Datadog), mature modules and explicit plans. Azure-only teams often choose Bicep; teams managing many SaaS providers or clouds choose Terraform.',
    },
  ],
  pitfalls: [
    'Running `terraform apply` from laptops with personal credentials, which bypasses review and causes state conflicts.',
    'Skimming a plan and missing a `-/+` replacement of the AKS cluster or database.',
    'Committing `terraform.tfstate` or `.tfvars` with secrets to git.',
    'Fixing production in the portal and never back-porting the change to code.',
  ],
};

const chapter: Chapter = {
  id: 'dv-azure',
  num: 7,
  title: 'Azure, AKS & PostgreSQL',
  blurb: 'How TaskBoard gets a home in Azure: resource groups, a managed AKS cluster, a private PostgreSQL server and the code that builds them all.',
  lessons: [azureBasics, aksArchitecture, postgresOnAzure, infraAsCode],
  quiz: [
    {
      q: 'Which Azure scope is mainly a billing and quota boundary that contains resource groups?',
      options: ['Tenant', 'Subscription', 'Resource group', 'Availability zone'],
      answer: 1,
      explain: 'Resources are billed to a subscription, and quotas are set per subscription. The tenant is the Entra ID directory above it, and resource groups sit inside it.',
    },
    {
      q: 'A new TaskBoard pod shows ImagePullBackOff, and `kubectl describe pod` shows a 401 from taskboardacr.azurecr.io. What is the most likely fix?',
      options: [
        'Increase the pod’s memory limit',
        'Add another node to the user pool',
        'Run `az aks update --attach-acr taskboardacr` so the kubelet identity gets AcrPull',
        'Switch the cluster to kubenet networking',
      ],
      answer: 2,
      explain: 'A 401 means the node could not authenticate to the registry. Attaching ACR grants the kubelet managed identity the AcrPull role.',
    },
    {
      q: 'In AKS, what are you responsible for?',
      options: [
        'Node pool size, VM type, zones and when to upgrade nodes',
        'Running etcd and backing it up',
        'Patching the API server',
        'Hosting the scheduler',
      ],
      answer: 0,
      explain: 'Azure runs the control plane (API server, etcd, scheduler). You own the node pools and the workloads on them.',
    },
    {
      q: 'Why is TaskBoard’s Postgres server created with private access?',
      options: [
        'It makes queries faster than public access',
        'It is required for automatic backups',
        'It removes the need for a password',
        'It gives the server no public endpoint, so only clients inside the VNet can reach it',
      ],
      answer: 3,
      explain: 'Private access puts the server in a delegated subnet with no public IP and a private DNS zone. Backups work either way, and authentication is still needed.',
    },
    {
      q: 'What does the Secrets Store CSI driver with Workload Identity do for `taskboard-api`?',
      options: [
        'Mounts the database password from Key Vault into the pod using a federated identity, with no stored credential',
        'Encrypts the pod’s disk',
        'Copies secrets into the container image at build time',
        'Rotates the Postgres server’s TLS certificate',
      ],
      answer: 0,
      explain: 'The driver exchanges the pod’s service-account token for an Entra token, reads `kv-taskboard` and mounts the secret as a file.',
    },
    {
      q: 'Your `terraform plan` shows `-/+ azurerm_postgresql_flexible_server.taskboard_pg (forces replacement)`. What should you do?',
      options: [
        'Apply it, since Terraform knows best',
        'Delete the state file and run plan again',
        'Run the change in the portal instead',
        'Stop and investigate, because replacing the server would destroy the data; change the code or use `prevent_destroy`',
      ],
      answer: 3,
      explain: 'A replacement means destroy then create, which loses the database. Find which attribute forces it, and protect stateful resources with `lifecycle { prevent_destroy = true }`.',
    },
    {
      q: 'Where should TaskBoard’s Terraform state be stored?',
      options: [
        'Committed to the git repo next to the .tf files',
        'On the laptop of the engineer who ran apply last',
        'In a locked-down Azure Storage blob container used as an azurerm backend',
        'In a Kubernetes ConfigMap',
      ],
      answer: 2,
      explain: 'A remote azurerm backend gives everyone the same state, locks it with a blob lease, and keeps any secrets in it out of git.',
    },
  ],
  terms: {
    AKS: { full: 'Azure Kubernetes Service', desc: 'Microsoft’s managed Kubernetes: Azure runs the control plane, you run the node pools.' },
    ACR: { full: 'Azure Container Registry', desc: 'A private registry for container images, such as taskboardacr.azurecr.io.' },
    RBAC: { full: 'Role-Based Access Control', desc: 'Permissions given as roles (Reader, Contributor, AcrPull…) to a user or identity at a scope.' },
    VMSS: { full: 'Virtual Machine Scale Set', desc: 'A group of identical Azure VMs that can scale in and out; each AKS node pool is one.' },
    CLI: { full: 'Command-Line Interface', desc: 'A text tool you type commands into, such as `az`, `kubectl` or `terraform`.' },
    IaC: { full: 'Infrastructure as Code', desc: 'Describing servers, networks and databases in files kept in git, then letting a tool create them.' },
    HA: { full: 'High Availability', desc: 'Designing a system so it keeps working when one part (a server, a zone) fails.' },
    CSI: { full: 'Container Storage Interface', desc: 'A standard plug-in system for attaching storage, including secret stores, to pods.' },
    SKU: { full: 'Stock Keeping Unit', desc: 'In Azure, the size or tier of a resource, such as Standard_D4s_v5 or Premium.' },
    SLA: { full: 'Service Level Agreement', desc: 'A provider’s formal uptime promise, such as 99.95%, usually backed by service credits.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity layer on OAuth 2.0; lets pipelines and pods swap a signed token for an Azure token without stored secrets.' },
    VNet: { full: 'Virtual Network', desc: 'A private network in Azure that your resources are placed into.' },
    NSG: { full: 'Network Security Group', desc: 'An Azure firewall rule list attached to a subnet or network card.' },
    PR: { full: 'Pull Request', desc: 'A request to merge a branch, where teammates review the change and checks run.' },
    HCL: { full: 'HashiCorp Configuration Language', desc: 'The language Terraform files (.tf) are written in.' },
    RG: { full: 'Resource Group', desc: 'An Azure container for resources that share a lifecycle, such as rg-taskboard-prod.' },
    REST: { full: 'Representational State Transfer', desc: 'A style of web API that uses HTTP verbs on URLs.' },
    PITR: { full: 'Point-In-Time Restore', desc: 'Restoring a database to any moment within its backup retention period.' },
    RPO: { full: 'Recovery Point Objective', desc: 'How much data loss (measured in time) is acceptable after a failure.' },
    WAL: { full: 'Write-Ahead Log', desc: 'Postgres’s log of every change, used for crash recovery and replication.' },
    DR: { full: 'Disaster Recovery', desc: 'The plan and tooling to restore service after a major outage, such as a region failure.' },
    PVC: { full: 'PersistentVolumeClaim', desc: 'A Kubernetes request for durable storage, fulfilled by a disk such as an Azure managed disk.' },
    SNAT: { full: 'Source Network Address Translation', desc: 'Rewriting a packet’s source address, for example a pod IP to its node IP.' },
    GUID: { full: 'Globally Unique Identifier', desc: 'A 128-bit ID such as a tenant or subscription ID.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change pushed to the repo.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing tested builds to environments, with or without a manual approval for production.' },
    SA: { full: 'Service Account', desc: 'A Kubernetes identity for pods, such as taskboard-api in namespace taskboard.' },
  },
};

export default chapter;
