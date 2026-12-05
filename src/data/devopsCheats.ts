export const PIPELINE_MAP: [string, string, string][] = [
  ['Code & review', 'GitHub / Azure Repos / GitLab', 'Branches, pull requests, code review, branch protection'],
  ['CI (build & test)', 'GitHub Actions / Azure Pipelines / Jenkins / GitLab CI', 'Lint, unit + integration tests, build the image'],
  ['Quality & security', 'SonarQube, CodeQL, Trivy, Snyk, Dependabot', 'Code smells, coverage, vulnerable packages & images'],
  ['Artifact storage', 'Azure Container Registry (ACR)', 'Stores tagged Docker images (taskboard-api:3f2a1c9)'],
  ['Infrastructure', 'Terraform / Bicep', 'Creates RG, VNet, AKS, Postgres, Key Vault from code'],
  ['Packaging', 'Helm', 'One chart, different values per environment'],
  ['CD (deploy)', 'GitHub Actions / Azure Pipelines / Argo CD (GitOps)', 'Roll new versions onto AKS, approvals, rollbacks'],
  ['Runtime', 'AKS (Kubernetes)', 'Runs pods, heals, scales, load-balances'],
  ['Database', 'Azure Database for PostgreSQL Flexible Server', 'Managed Postgres with backups and HA'],
  ['Secrets', 'Azure Key Vault + Workload Identity', 'Passwords never live in git or images'],
  ['Observability', 'Azure Monitor, Managed Prometheus/Grafana, App Insights', 'Logs, metrics, traces, alerts'],
];

export const TOOLS: [string, string, string, string][] = [
  ['GitHub Actions', 'Workflow YAML in .github/workflows', 'GitHub-hosted or self-hosted runners', 'Code already on GitHub; huge marketplace'],
  ['Azure DevOps Pipelines', 'azure-pipelines.yml (stages/jobs/steps)', 'Microsoft-hosted or self-hosted agents', 'Enterprises on Azure; Boards + approvals'],
  ['Jenkins', 'Jenkinsfile (Groovy)', 'Self-hosted controller + agents', 'Full control, on-prem, 1000s of plugins'],
  ['GitLab CI', '.gitlab-ci.yml', 'Shared or self-hosted runners', 'All-in-one GitLab shops'],
  ['Argo CD', 'Git repo of manifests (GitOps)', 'Runs inside the cluster, pulls changes', 'Declarative CD, drift detection'],
];

export const K8S_OBJECTS: [string, string, string][] = [
  ['Pod', 'One or more containers running together', 'One copy of taskboard-api'],
  ['Deployment', 'Keeps N identical pods running; rolling updates', 'taskboard-api, replicas: 3'],
  ['Service', 'Stable name + IP that load-balances to pods', 'taskboard-api:80 → pods:3000'],
  ['Ingress', 'HTTP(S) routing from outside into Services', '/ → web, /api → api'],
  ['ConfigMap', 'Non-secret settings as env vars or files', 'LOG_LEVEL, NODE_ENV'],
  ['Secret', 'Sensitive values (base64, not encrypted!)', 'DB_PASSWORD (better: Key Vault)'],
  ['HPA', 'Adds/removes pods based on CPU or custom metrics', '2–10 pods at 70% CPU'],
  ['Job', 'Runs a task to completion once', 'DB migration before rollout'],
  ['Namespace', 'A folder for resources', 'taskboard, taskboard-staging'],
  ['StatefulSet', 'Pods with stable identity + storage', 'Self-hosted databases (harder)'],
];

export const KUBECTL: [string, string][] = [
  ['kubectl get pods -n taskboard', 'List pods and their status'],
  ['kubectl describe pod <name> -n taskboard', 'Events: why is it Pending / crashing?'],
  ['kubectl logs <pod> -n taskboard -f', 'Follow a pod’s logs'],
  ['kubectl get events -n taskboard --sort-by=.lastTimestamp', 'Recent cluster events'],
  ['kubectl rollout status deploy/taskboard-api', 'Watch a rollout finish'],
  ['kubectl rollout undo deploy/taskboard-api', 'Roll back to the previous version'],
  ['kubectl scale deploy/taskboard-api --replicas=5', 'Manually scale'],
  ['kubectl exec -it <pod> -- sh', 'Open a shell inside a container'],
  ['kubectl port-forward svc/taskboard-api 8080:80', 'Reach a service from your laptop'],
  ['kubectl top pods -n taskboard', 'CPU / memory usage'],
];

export const CLI: [string, string][] = [
  ['git checkout -b feature/due-dates', 'Start a feature branch'],
  ['docker build -t taskboard-api:3f2a1c9 ./api', 'Build an image'],
  ['docker compose up', 'Run web + api + Postgres locally'],
  ['az login', 'Sign in to Azure'],
  ['az acr login -n taskboardacr', 'Log Docker in to ACR'],
  ['docker push taskboardacr.azurecr.io/taskboard-api:3f2a1c9', 'Upload the image'],
  ['az aks get-credentials -g rg-taskboard-prod -n aks-taskboard', 'Point kubectl at the cluster'],
  ['az aks update -g rg-taskboard-prod -n aks-taskboard --attach-acr taskboardacr', 'Let AKS pull from ACR'],
  ['helm upgrade --install taskboard ./helm/taskboard -n taskboard --set image.tag=3f2a1c9', 'Deploy / upgrade a release'],
  ['helm rollback taskboard 7 -n taskboard', 'Go back to release #7'],
  ['terraform plan / terraform apply', 'Preview then create infrastructure'],
];

export const STRATEGIES: [string, string, string, string][] = [
  ['Recreate', 'Stop all old, then start new', 'Simple, no version mix', 'Downtime'],
  ['Rolling (default)', 'Replace pods a few at a time', 'Zero downtime, no extra cost', 'Two versions live at once; slower rollback'],
  ['Blue-green', 'Full new copy, then flip traffic', 'Instant switch and rollback', 'Double resources during release'],
  ['Canary', 'Small % of users first, then ramp up', 'Lowest blast radius, data-driven', 'Needs traffic splitting + good metrics'],
];

export const TROUBLE: [string, string, string][] = [
  ['ImagePullBackOff', 'Wrong image tag, or AKS can’t access ACR', 'Check the tag exists; az aks update --attach-acr'],
  ['CrashLoopBackOff', 'App starts then dies (bad config, can’t reach DB)', 'kubectl logs --previous; check env vars & secrets'],
  ['Pending', 'No node has room (CPU/memory requests)', 'Cluster autoscaler, smaller requests, more nodes'],
  ['Running but 0/1 Ready', 'Readiness probe failing', 'Check /healthz and the DB connection'],
  ['OOMKilled', 'Container used more memory than its limit', 'Raise the limit or fix the leak'],
  ['502 / 504 at ingress', 'No ready pods behind the Service, or timeouts', 'kubectl get endpoints; check probes & timeouts'],
  ['Pipeline fails at deploy', 'Expired credentials or a wrong kube context', 'Use OIDC federated credentials; verify cluster/namespace'],
];

export const OBS_TOOLS: [string, string, string, string][] = [
  ['Prometheus', 'Metrics', 'Scrapes /metrics, stores time series, PromQL', 'In-cluster (kube-prometheus-stack) or Azure Managed Prometheus'],
  ['Grafana', 'Dashboards', 'Graphs + alerting over many data sources', 'Self-hosted, Azure Managed Grafana, Grafana Cloud'],
  ['Alertmanager', 'Alert routing', 'Groups, silences, routes alerts to people', 'Ships with Prometheus'],
  ['PagerDuty / Opsgenie', 'On-call', 'Pages the right engineer, escalations', 'SaaS'],
  ['metrics-server', 'Live CPU/memory', 'Feeds kubectl top and the HPA', 'In-cluster (built into AKS)'],
  ['kube-state-metrics', 'K8s object state', 'Pods pending, restarts, replicas', 'In-cluster'],
  ['node-exporter', 'Node metrics', 'CPU, memory, disk of each VM node', 'In-cluster DaemonSet'],
  ['Fluent Bit / Fluentd', 'Log shipping', 'Collects container logs, forwards them', 'In-cluster DaemonSet'],
  ['Loki', 'Logs', 'Cheap log storage indexed by labels, LogQL', 'Self-hosted or Grafana Cloud'],
  ['ELK / EFK', 'Logs + search', 'Elasticsearch/OpenSearch + Kibana', 'Self-hosted or Elastic Cloud'],
  ['Log Analytics', 'Logs (Azure)', 'Container Insights logs, KQL queries', 'Azure-managed'],
  ['OpenTelemetry', 'Instrumentation', 'One standard SDK + Collector for traces/metrics/logs', 'In app + Collector'],
  ['Jaeger / Tempo / Zipkin', 'Traces', 'Store and search distributed traces', 'Self-hosted'],
  ['Application Insights', 'APM (Azure)', 'Requests, dependencies, traces, failures', 'Azure-managed'],
  ['Datadog / New Relic / Dynatrace', 'All-in-one SaaS', 'Metrics + logs + traces + APM, little setup', 'SaaS (paid per host / GB)'],
];

export const SCALE_TOOLS: [string, string, string][] = [
  ['HPA', 'More / fewer pods from CPU, memory or custom metrics', 'taskboard-api 2–10 pods at 70% CPU'],
  ['Prometheus Adapter', 'Lets the HPA use Prometheus metrics', 'Scale on requests/sec per pod'],
  ['VPA', 'Recommends / sets right CPU & memory requests', 'Right-size pods (don’t mix Auto with a CPU HPA)'],
  ['KEDA', 'Event-driven scaling, can scale to zero', 'notify-service on Service Bus queue length'],
  ['Cluster Autoscaler', 'Adds/removes nodes in a node pool', 'User pool 2–5 nodes'],
  ['Node Auto-Provisioning', 'Karpenter-based: picks VM sizes for pending pods', 'Newer AKS option'],
  ['PodDisruptionBudget', 'Keeps N pods up during drains & scale-down', 'minAvailable: 2'],
  ['k6 / JMeter / Locust', 'Load testing tools', 'Ramp to 500 virtual users'],
  ['Azure Load Testing', 'Managed load tests, CI/CD gate', 'Fail the release if p95 > 300 ms'],
  ['Chaos Mesh / Litmus / Chaos Studio', 'Inject failures on purpose', 'Kill a pod, add DB latency'],
  ['Istio / Linkerd (+ Kiali)', 'Service mesh: retries, timeouts, mTLS, traffic view', 'Circuit-break a slow service'],
];

export const PROMQL: [string, string][] = [
  ['rate(http_requests_total[5m])', 'Requests per second (per series)'],
  ['sum(rate(http_requests_total[5m])) by (route)', 'Requests/sec per route'],
  ['sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))', 'Error ratio'],
  ['histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))', 'p95 latency'],
  ['kube_deployment_status_replicas_available{deployment="taskboard-api"}', 'Ready replicas'],
  ['increase(kube_pod_container_status_restarts_total[1h]) > 3', 'Crash-looping pods'],
];
