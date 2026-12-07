/**
 * CONTENT SCHEMA — every lesson in the course is plain data following these types.
 *
 * Text fields (body, callout text, notes, devNotes, answers…) support a tiny markup:
 *   **bold**      `code`      blank line (\n\n) = new paragraph      "- " at line start = bullet
 * Abbreviations (TCP, DNS, MAC…) that exist in the glossary are detected automatically
 * and get a hover tooltip with their full form — just write them normally.
 */

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

/** Tag pill on each step card. */
export type StepTag = 'problem' | 'concept' | 'technique' | 'example' | 'tradeoff' | 'recap';

export type Tone = 'req' | 'res' | 'ctrl' | 'data' | 'bad' | 'ok';
// req = blue (request), res = green (response), ctrl = purple (control/handshake),
// data = amber (payload), bad = red (error/attack/loss), ok = teal (success)

/* ───────────────────────── Topology visual ───────────────────────── */

export type NodeKind =
  | 'laptop' | 'phone' | 'host' | 'server' | 'router' | 'switch' | 'hub' | 'ap'
  | 'dns' | 'cloud' | 'firewall' | 'lb' | 'db' | 'cdn' | 'container' | 'attacker' | 'isp' | 'cert'
  // operating-systems kinds
  | 'cpu' | 'ram' | 'disk' | 'process' | 'thread' | 'kernel' | 'file' | 'lock'
  | 'app' | 'user' | 'clock' | 'queue' | 'keyboard' | 'gpu' | 'vm'
  // devops kinds
  | 'git' | 'pipeline' | 'image' | 'registry' | 'k8s' | 'pod' | 'helm' | 'vault'
  | 'monitor' | 'test' | 'code' | 'browser' | 'gateway'
  // sql / dsa kinds
  | 'table' | 'index' | 'query' | 'idea'
  // system-design kinds
  | 'cache';

export interface TopoNode {
  id: string;
  kind: NodeKind;
  /** canvas is 800 × 440; keep x in 60..740, y in 50..400 */
  x: number;
  y: number;
  label: string;
  /** small second line under the label, e.g. an IP or MAC */
  sub?: string;
  /** shown when the learner clicks/hovers the node */
  info?: string;
}

export interface TopoLink {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

/** A labelled packet that travels along a path during a step. */
export interface Packet {
  /** node ids the packet visits in order, e.g. ['pc','sw','srv'] (≥ 2) */
  path: string[];
  label: string;
  tone?: Tone;
  /** seconds before it starts (use to sequence several packets) */
  delay?: number;
  /** seconds per hop, default 1.1 */
  speed?: number;
  /** packet is dropped/lost on the last hop (shows ✕) */
  lost?: boolean;
}

export interface TopoNote {
  /** node id to anchor near */
  at: string;
  text: string;
  tone?: Tone;
  /** placement relative to node, default 'top' */
  pos?: 'top' | 'bottom' | 'left' | 'right';
}

export interface MiniTable {
  title: string;
  cols: string[];
  rows: string[][];
  /** row indexes to highlight (e.g. just-learned entry) */
  hi?: number[];
  /** corner to dock the table, default 'tr' (top-right) */
  corner?: 'tl' | 'tr' | 'bl' | 'br';
}

export interface TopoScene {
  /** highlighted nodes (accent ring) */
  active?: string[];
  /** nodes faded out */
  dim?: string[];
  /** nodes hidden entirely (to reveal later) */
  hide?: string[];
  /** links to highlight, as "a-b" */
  hot?: string[];
  packets?: Packet[];
  notes?: TopoNote[];
  tables?: MiniTable[];
  /** colored groups drawn behind nodes, e.g. subnets / VLANs / VPCs */
  zones?: { label: string; x: number; y: number; w: number; h: number; tone?: Tone }[];
}

export interface TopologyVisual {
  type: 'topology';
  nodes: TopoNode[];
  links: TopoLink[];
}

/* ───────────────────────── Sequence (time) diagram ───────────────────────── */

export interface SeqMessage {
  from: string; // actor id
  to: string;   // actor id
  label: string;
  tone?: Tone;
  /** small grey text under the arrow */
  detail?: string;
  lost?: boolean;
  /** a note box spanning the actors instead of an arrow (from/to still set the span) */
  note?: boolean;
}

export interface SequenceVisual {
  type: 'sequence';
  actors: { id: string; label: string; kind?: NodeKind }[];
  messages: SeqMessage[];
}

/** For sequence visuals: how many messages are visible at this step (the newest animates in). */
export interface SequenceScene {
  upTo: number;
  /** optional: highlight these message indexes */
  hi?: number[];
}

/* ───────────────────────── Layer stack / encapsulation ───────────────────────── */

export interface StackVisual {
  type: 'stack';
  /** top (application) first */
  layers: { name: string; sub?: string; pdu?: string; tone?: Tone; info?: string }[];
  /** optional second stack drawn on the right (e.g. TCP/IP next to OSI) */
  compare?: { title: string; leftTitle: string; layers: { name: string; spans: number; tone?: Tone }[] };
}

export interface StackScene {
  /** layer indexes highlighted */
  active?: number[];
  /** packet builder on the right: headers wrapped around the payload, outermost first */
  packet?: { label: string; tone?: Tone }[];
  /** arrow direction drawn along the stack */
  flow?: 'down' | 'up';
  /** show the comparison stack (if visual.compare is set) */
  showCompare?: boolean;
}

/* ───────────────────────── Custom interactive widgets ───────────────────────── */

export type CustomWidget =
  | 'BandwidthPipe'   // interactive latency vs bandwidth pipe (sliders)
  | 'SubnetCalc'      // interactive IPv4/CIDR calculator with bit view
  | 'SlidingWindow'   // interactive TCP sliding window with loss toggle
  | 'CwndChart'       // TCP congestion window over time (slow start, AIMD)
  | 'IpBits'          // an IPv4 address shown as 4 octets and 32 bits
  | 'HolBlocking'     // HTTP/1.1 vs HTTP/2 vs HTTP/3 head-of-line blocking race
  // operating-systems widgets
  | 'SchedulerSim'       // CPU scheduling Gantt chart: FCFS / SJF / Round Robin / Priority
  | 'PageReplacement'    // page frames + reference string: FIFO / LRU / Optimal, hits vs faults
  | 'AddressTranslation' // virtual address → page number + offset → page table / TLB → physical address
  | 'RaceCondition'      // two threads doing counter++ with and without a lock
  // devops widgets
  | 'PipelineRun'        // CI/CD pipeline stages running one by one, with a failure toggle
  | 'RolloutSim'         // deployment strategies: rolling / blue-green / canary / recreate, with rollback
  | 'ScalingSim'         // traffic → HPA adds pods → cluster autoscaler adds nodes
  | 'DockerLayers'       // Dockerfile → image layers, with build-cache hits and misses
  | 'MetricsDashboard'   // live Grafana-style panels (RPS, errors, p95 latency, CPU) + an alert rule firing
  // SQL widgets
  | 'SqlPlayground'      // real PostgreSQL (PGlite) in the browser on the sample company DB
  | 'SqlExecOrder'       // logical query order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
  | 'JoinViz'            // two small tables, rows matching for inner/left/right/full/cross/self/semi/anti joins
  | 'IndexViz'           // full table scan vs B-tree lookup (composite, covering), pages read
  | 'WindowViz'          // window functions over partitions: row_number/rank/dense_rank/sum/lag/lead/ntile
  | 'IsolationViz'       // two transactions interleaving; anomalies per isolation level
  // DSA widgets
  | 'BigOChart'          // growth curves of O(1)…O(2^n) with an n slider and operation counts
  | 'ArrayPointers'      // array/string patterns: two pointers, sliding window, prefix sum, binary search, Kadane…
  | 'SortViz'            // sorting algorithms animated as bars with comparison/swap counters
  | 'LinearDS'           // stack, queue, deque, linked list ops, list reversal, fast/slow pointers, monotonic stack
  | 'HashTableViz'       // hashing keys into buckets, collisions (chaining / linear probing), resize
  | 'TreeViz'            // BST insert/search, traversals, heap push/pop, trie insert/search
  | 'GraphViz'           // BFS, DFS, Dijkstra, topological sort, union-find, grid islands — step by step
  | 'DPTable'            // DP table filling cell by cell with dependency arrows
  | 'RecursionTree';     // recursion call tree (fib with/without memo, subsets, permutations, n-queens)

export interface CustomVisual {
  type: 'custom';
  widget: CustomWidget;
}

/** Scene for custom widgets — each widget reads the keys it understands. */
export type CustomScene = Record<string, unknown>;

export type Visual = TopologyVisual | SequenceVisual | StackVisual | CustomVisual;
export type Scene = TopoScene | SequenceScene | StackScene | CustomScene;

/* ───────────────────────── Lesson / chapter ───────────────────────── */

export interface Step {
  /** 1–2 words for the step tracker, e.g. "SYN" */
  label: string;
  tag: StepTag;
  title: string;
  /** Simple explanation a 10-year-old can follow: 30–70 words, short sentences, markup allowed */
  body: string;
  /** Real-life analogy shown as "Think of it like…" (1–3 sentences) */
  analogy?: string;
  /** Technical detail for curious learners, shown collapsed under "Go deeper" (markup allowed) */
  deeper?: string;
  callout?: { kind: 'key' | 'tip' | 'warn'; text: string };
  scene?: Scene;
  /** values for the lesson's metric chips revealed at this step, e.g. { 'DNS': '20 ms' } */
  metrics?: Record<string, string>;
}

export interface InterviewQA {
  q: string;
  a: string;
}

export interface Lesson {
  /** url slug, unique across the course */
  id: string;
  title: string;
  minutes: number;
  level: Level;
  /** one sentence under the title */
  summary: string;
  /** The whole lesson in one everyday analogy, e.g. "A network is like a road system for messages." */
  bigIdea?: string;
  /** 4–5 "You'll learn" bullets; they tick off as the learner advances */
  learn: string[];
  visual: Visual;
  /** optional metric chip labels shown above the visual */
  metrics?: string[];
  steps: Step[];
  /** "As a developer" — practical takeaways (3–5 bullets) */
  devNotes: string[];
  /** interview questions with model answers (3–4) */
  interview: InterviewQA[];
  /** common mistakes / misconceptions (2–4) */
  pitfalls: string[];
}

export interface MCQ {
  q: string;
  options: string[];
  /** index into options */
  answer: number;
  explain: string;
}

export interface GlossEntry {
  full: string;
  desc: string;
}

export interface Chapter {
  id: string;
  num: number;
  title: string;
  blurb: string;
  lessons: Lesson[];
  quiz: MCQ[];
  /** extra abbreviations introduced in this chapter (merged into the global glossary) */
  terms?: Record<string, GlossEntry>;
}

/* ───────────────────────── Interview scenarios ───────────────────────── */

export type ScenarioKind = 'conceptual' | 'scenario' | 'design' | 'debug' | 'coding';

/**
 * A practical, interview-style situation tied to a chapter. Shown on the subject's Interview page
 * and under "Scenarios" in the Developer corner of that chapter's lessons.
 * Text fields support the same tiny markup as lessons (**bold**, `code`, "- " bullets, blank line = paragraph).
 */
export interface Scenario {
  /** unique across the whole app, e.g. "iv-sd-url-shortener" */
  id: string;
  /** id of the Chapter this belongs to (e.g. "sd-foundations") */
  chapter: string;
  /** optional: id of the most related lesson */
  lesson?: string;
  title: string;
  kind: ScenarioKind;
  difficulty: Level;
  /** suggested time to answer out loud */
  minutes: number;
  /** the interviewer's question / the situation, 2–6 sentences, concrete numbers where useful */
  prompt: string;
  /** questions a strong candidate asks first / requirements to pin down (3–5) */
  clarify?: string[];
  /** progressive hints, gentlest first (2–3) */
  hints: string[];
  /** the expected approach as ordered steps (4–7), each one short sentence or two */
  approach: string[];
  /** trade-offs to discuss, each "Option — benefit, but cost" (2–4) */
  tradeoffs?: string[];
  /** a model answer as the candidate would say it, 120–250 words */
  answer: string;
  /** what the interviewer is likely to ask next (2–3) */
  followUps?: string[];
  /** red flags / common mistakes (2–3) */
  mistakes?: string[];
}

/* ───────────────────────── SQL practice ladders ───────────────────────── */

/** A runnable practice question on the company database, shown under the SQL lessons of its chapter. */
export interface SqlLadderItem {
  /** unique, e.g. "sq-lad-basics-1" */
  id: string;
  /** SQL chapter id this belongs to */
  chapter: string;
  level: 'Easy' | 'Medium' | 'Hard';
  /** the real-world task in one or two sentences, e.g. "HR wants a list of…" */
  task: string;
  /** exactly what result we are going to find (columns and rows), one sentence */
  question: string;
  /** tables the solution reads or changes */
  tables: string[];
  hint: string;
  /** the solution, runnable PostgreSQL on the company database */
  sql: string;
  /** why this solution works, 1–3 sentences, markup allowed */
  explain: string;
}
