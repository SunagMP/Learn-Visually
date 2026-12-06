# Under the Hood — interactive Networking, OS, DevOps, SQL & DSA courses

Five beginner-to-advanced, visual, step-by-step courses in one app, inspired by the format of
[designed-to-scale.vercel.app](https://designed-to-scale.vercel.app/). On the first screen you pick a subject:
**🌐 Computer Networking**, **🖥️ Operating Systems**, **🚀 DevOps & Deployment**, **🗄️ SQL** or **🧩 Data Structures & Algorithms**. You can switch any time from the top bar or the sidebar.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (host anywhere)
```

## What's inside

- **Five subjects, ordered simple → complex** (10 chapters each for Networking, OS and SQL; 12 for DevOps; 15 for DSA).
  - Networking: Foundations → Layered models → Link → Network → Transport → Application → Security → Putting it together → Performance & scale → Cloud.
  - OS: What an OS does → Processes → Threads → CPU scheduling → Synchronization & deadlock → Memory → Virtual memory → Files & storage → I/O → Virtualization & containers.
  - DevOps: The big picture → Monolith vs microservices → Git & teamwork → Containers & Docker → CI → Kubernetes → Azure, AKS & PostgreSQL → CD to AKS → Running in production → Monitoring & observability tools → Scaling & reliability tools → The full journey. Every lesson follows one example app, **TaskBoard** (React + Node.js API + PostgreSQL), from a laptop to Azure AKS, covering GitHub Actions, Azure DevOps, Jenkins, Docker, ACR, Helm, Argo CD, Terraform and Key Vault, plus the monitoring and scaling tools: Prometheus, Grafana, Alertmanager, PagerDuty, Fluent Bit, Loki, ELK, Log Analytics, OpenTelemetry, Jaeger/Tempo, Application Insights, Datadog/New Relic/Dynatrace, HPA, VPA, KEDA, Cluster Autoscaler, Node Auto-Provisioning, k6/JMeter/Azure Load Testing, Chaos Mesh/Azure Chaos Studio and Istio.
  - SQL (PostgreSQL, interview-focused): SELECT basics → filtering & NULLs → aggregation & execution order → joins → subqueries & CTEs → window functions → changing data & schema design → indexes & EXPLAIN → transactions & isolation → classic interview problems. Every query runs on one sample **company database**, and a **real PostgreSQL (PGlite) runs in the browser** for the playground and 24 auto-checked interview exercises.
  - DSA (Python + C++ side by side): foundations & Big-O → core structures → **one lesson per pattern** (two pointers, sliding window, prefix sums, Kadane, hashing, fast/slow pointers, reversal, monotonic stack, binary search incl. on the answer, sorting, intervals, backtracking, tree DFS/BFS, heaps/top-K, greedy, graph BFS/DFS, topological sort, union-find, Dijkstra, DP families, bits, tries, string algorithms) → the interview playbook. Each pattern lesson covers when to use it, a step-by-step visual, a reusable template, variants and a problem list. A **Pattern Finder** suggests the right technique from a problem's clues.
- **Every lesson is a step-through story.** An animated diagram changes at every step and sits next to a short explanation.
- **Written for beginners (age 10+).** Each step has simple text plus a "Think of it like…" real-life analogy, and each lesson opens with a one-line "big idea". The full technical explanation is kept under "Go deeper".
- **Animation controls:** Pause/Play, Replay, speed from 0.25× to 2× (remembered), and Auto-next. Back/Next stay in the same place on every step. Keys: `←`/`→` step, `Space` pause/play, `R` replay, `−`/`+` speed, `A` auto-next.
- **Interactive simulators:**
  - Networking: bandwidth vs latency, subnet calculator, TCP sliding window, congestion window, HTTP/1.1 vs 2 vs 3.
  - OS: CPU scheduler (FCFS/SJF/SRTF/RR/Priority Gantt chart), page replacement (FIFO/LRU/Optimal), virtual → physical address translation with TLB and page faults, a race condition with and without a lock, and a chmod calculator.
  - SQL: a live PostgreSQL playground, auto-checked exercises, joins, execution order, B-tree indexes, window functions and isolation-level anomalies.
  - DSA: two pointers / sliding window / prefix sum / binary search / Kadane on arrays, sorting, stacks/queues/linked lists, hash tables, BST/heap/trie, BFS/DFS/Dijkstra/topological sort/union-find/islands, DP tables, recursion trees and Big-O growth.
  - DevOps: a CI/CD pipeline run you can break, the Docker build cache and layers, release strategies (recreate/rolling/blue-green/canary with rollback), autoscaling (HPA + cluster autoscaler), a live Grafana-style dashboard where a Prometheus alert fires and pages on-call, and an "order the release journey" puzzle.
- **Abbreviations explained everywhere.** Hover any abbreviation for its full form; each subject has its own meanings (e.g. TLS), all listed on the Glossary page.
- **Code in tabs:** consecutive code blocks in different languages (e.g. Python + C++) render as tabs, and the language you pick is remembered.
- **Developer corner** on every lesson: practical notes, interview Q&A with model answers, and common pitfalls.
- **Chapter quizzes** (MCQs with explanations; best score saved locally), plus a **Practice** page and **Cheatsheets** per subject. **Ctrl+K** searches every subject.

## Adding or editing a lesson

Lessons are plain data, following the schema in `src/content/types.ts`:
- Networking chapters: `src/content/chXX-*.ts`
- OS chapters: `src/content/os/chXX-*.ts`
- DevOps chapters: `src/content/devops/chXX-*.ts`
- SQL chapters: `src/content/sql/chXX-*.ts` (sample DB in `src/data/companyDb.ts`)
- DSA chapters: `src/content/dsa/chXX-*.ts`

Subjects are registered in `src/content/index.ts`; each subject's chapter list lives in `src/content/subjects/<subject>.ts` and is loaded on demand (one chunk per subject). `npm run dev` / `npm run build` regenerate the small always-loaded outline (`src/content/outline.generated.json`) automatically; run `npm run gen` after adding a chapter or lesson. Visual primitives live in `src/viz/` (OS simulators are in `src/viz/OsWidgets.tsx`, DevOps ones in `src/viz/DevopsWidgets.tsx`), and the lesson player is `src/engine/LessonPlayer.tsx`.
