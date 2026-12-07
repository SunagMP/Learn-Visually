import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: CAP, PACELC, consistency, quorums ───────────────────────── */
const capConsistency: Lesson = {
  id: 'sd-cap-consistency',
  title: 'CAP, PACELC, Consistency & Quorums',
  minutes: 15,
  level: 'Advanced',
  summary: 'When data lives on several machines and the network breaks, you must choose between being always answering and always agreeing.',
  bigIdea: 'Three friends keep copies of the same notebook. If the phone lines go down, each must either refuse to answer or answer with possibly old news.',
  learn: [
    'Why copies of data can disagree, and what a network partition is',
    'The CAP theorem and how to read it correctly (CP vs AP)',
    'PACELC: the trade-off you face even when nothing is broken',
    'Strong, causal, read-your-writes and eventual consistency',
    'Quorums: how N, R and W give you tunable consistency',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'cl', kind: 'laptop', x: 80, y: 225, label: 'Client', sub: 'reads and writes', info: 'Any app talking to the replicated database.' },
      { id: 'a', kind: 'db', x: 300, y: 100, label: 'Replica A', sub: 'US', info: 'One copy of the data.' },
      { id: 'b', kind: 'db', x: 300, y: 350, label: 'Replica B', sub: 'Europe', info: 'Another copy, an ocean away.' },
      { id: 'c', kind: 'db', x: 560, y: 225, label: 'Replica C', sub: 'Asia', info: 'A third copy. N = 3 replicas in total.' },
    ],
    links: [
      { from: 'cl', to: 'a' },
      { from: 'cl', to: 'b' },
      { from: 'a', to: 'b', label: 'replication', dashed: true },
      { from: 'a', to: 'c', dashed: true },
      { from: 'b', to: 'c', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Copies',
      tag: 'problem',
      title: 'Why keep copies, and why they disagree',
      body:
        'One database server can crash or be too far away. So we keep **copies** (replicas) in several places. Now a new problem appears: you change `name = Sam` on one copy, and it takes time to reach the others. For a moment the copies **disagree**. Whom should a reader trust?',
      analogy: 'Three friends each hold a copy of the class contact list. When one adds a number, the others must be told, and until they are, their lists differ.',
      deeper:
        'Replication gives availability (survive failures), lower latency (read nearby) and read scale. The cost is that updates must travel. A round trip between US-East and EU-West is around 80 ms; US to Asia 150 to 250 ms, limited by the speed of light in fibre.\n\nAny design must say what a reader sees during that window.',
      scene: {
        active: ['a'],
        hide: ['cl'],
        packets: [
          { path: ['a', 'b'], label: 'name=Sam', tone: 'data' },
          { path: ['a', 'c'], label: 'name=Sam', tone: 'data', delay: 0.4 },
        ],
        notes: [{ at: 'b', text: 'still says “Sue”', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Partition',
      tag: 'concept',
      title: 'When the line between copies is cut',
      body:
        'Sometimes the network between replicas **breaks**: a cut cable, a bad router, a busy data centre. That split is a **network partition**. Replica B is still running and a client can still reach it, but it cannot hear A or C. It cannot learn about new writes. Partitions are not rare: they happen in every large system.',
      analogy: 'The phone lines between your three friends go down. Each can still talk to you, but not to each other.',
      deeper:
        'Partitions are real: Google’s papers report them regularly, and public postmortems from AWS, GitHub and Cloudflare include partitions. Treat the network as unreliable (“the network is not reliable” is the first fallacy of distributed computing).\n\nA partition is a **timing** failure to the nodes: they cannot tell between “peer is dead” and “peer is just unreachable”.',
      scene: {
        active: ['cl', 'b'],
        hot: ['cl-b'],
        packets: [
          { path: ['a', 'b'], label: 'name=Sam', tone: 'bad', lost: true },
          { path: ['cl', 'b'], label: 'read name', tone: 'req', delay: 1.6 },
        ],
        notes: [{ at: 'b', text: 'Cut off from\nA and C', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'CAP',
      tag: 'concept',
      title: 'The CAP theorem: pick two… of a sort',
      body:
        'The client asks B for the name during the cut. B has two choices. **Refuse** (“I cannot be sure, try later”): the answer is always **correct** but not always available. Or **reply** with what it has: always **available** but maybe **stale**. You cannot have both. That is **CAP**: during a partition, choose Consistency or Availability.',
      analogy: 'Your friend with the cut phone line says either “I will not answer until I can check with the others” or “Here is what my copy says, it may be old”.',
      deeper:
        'CAP (Brewer 2000, proved by Gilbert and Lynch 2002):\n\n- **C**onsistency: every read sees the latest write (linearizability).\n- **A**vailability: every request to a working node gets a non-error response.\n- **P**artition tolerance: the system works despite lost messages.\n\nSince partitions happen, P is not optional. The real choice is **CP vs AP** *when a partition occurs*. CAP says nothing about normal operation, and “C” here is not the “C” in ACID.',
      callout: { kind: 'key', text: 'CAP is about what you give up during a partition, not a permanent label you pick from three.' },
      scene: {
        active: ['b', 'cl'],
        packets: [
          { path: ['cl', 'b'], label: 'read name', tone: 'req' },
          { path: ['b', 'cl'], label: 'CP: error, wait', tone: 'bad', delay: 1.3 },
          { path: ['cl', 'b'], label: 'read name', tone: 'req', delay: 2.8 },
          { path: ['b', 'cl'], label: 'AP: “Sue” (stale)', tone: 'data', delay: 4.1 },
        ],
        notes: [{ at: 'b', text: 'Cut off:\nrefuse or be stale?', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'CP vs AP',
      tag: 'tradeoff',
      title: 'Which systems choose what?',
      body:
        '**CP systems** prefer being right: during a partition the smaller side stops accepting writes. Banks, locks and config stores choose this. **AP systems** prefer staying up: both sides keep working, then **reconcile** later. Shopping carts, feeds and counters choose this. The right choice depends on what a wrong answer costs.',
      analogy: 'A bank machine would rather say “try later” than hand out money twice. A social feed would rather show an old post than show nothing.',
      deeper:
        '- **CP**: Google Spanner, etcd, ZooKeeper, HBase, MongoDB (default majority writes), CockroachDB.\n- **AP**: Cassandra, DynamoDB (default eventually-consistent reads), Riak, CouchDB, DNS.\n\nAP systems need **conflict resolution** when both sides accept writes: last-write-wins (LWW) by timestamp (simple, can lose data), vector clocks that expose conflicts, or **CRDTs** (Conflict-free Replicated Data Types) such as counters and sets that merge automatically. Dynamo’s original shopping cart merged conflicting carts by union.',
      scene: {
        active: ['a', 'b', 'c'],
        tables: [{ title: 'During a partition', cols: ['Choice', 'Gives', 'Examples'], rows: [['CP', 'Correct, may refuse', 'Spanner, etcd'], ['AP', 'Always answers', 'Cassandra, DynamoDB']], corner: 'br' }],
      },
    },
    {
      label: 'PACELC',
      tag: 'concept',
      title: 'PACELC: the trade-off with no failure at all',
      body:
        'CAP only talks about broken networks. But most of the time the network is fine, and there is **still** a trade-off. To make every copy agree before answering, you must wait for the slow far-away replica. That costs **latency**. **PACELC** says: if Partition, choose A or C; **E**lse, choose **L**atency or **C**onsistency.',
      analogy: 'Even with working phones, asking all three friends to confirm a number takes longer than just trusting your own list.',
      deeper:
        'PACELC (Daniel Abadi, 2010) classifies systems:\n\n- **PA/EL**: Cassandra, DynamoDB default. Fast and available.\n- **PC/EC**: Spanner, VoltDB. Always consistent, pays latency (Spanner commit waits for a majority in other regions: tens of ms).\n- **PA/EC** and **PC/EL** exist, e.g. MongoDB variants.\n\nThis is why a single-region database answers in 1 ms and a globally consistent one in 50 to 200 ms. Consistency is bought with round trips.',
      callout: { kind: 'tip', text: 'In interviews, mention PACELC after CAP: it shows you know the trade-off exists even on a good day.' },
      scene: {
        active: ['cl', 'a', 'b', 'c'],
        packets: [
          { path: ['cl', 'a'], label: 'write x=1', tone: 'req' },
          { path: ['a', 'c'], label: 'sync (150 ms)', tone: 'ctrl', delay: 1.2 },
          { path: ['c', 'a'], label: 'ack', tone: 'res', delay: 2.6 },
          { path: ['a', 'cl'], label: 'done (slow)', tone: 'ok', delay: 4.0 },
        ],
        notes: [{ at: 'c', text: 'Else: Latency or\nConsistency?', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Models',
      tag: 'concept',
      title: 'A menu of consistency levels',
      body:
        '“Consistent” is a spectrum. **Strong** (linearizable): everyone sees the latest write, as if one copy existed. **Read-your-writes**: you always see your own updates. **Causal**: if A caused B, everyone sees A first. **Eventual**: all copies agree **someday**, if writes stop. Weaker is faster and more available.',
      analogy: 'Strong is a live scoreboard. Eventual is the newspaper tomorrow. Read-your-writes means your own post shows on your own screen right away.',
      deeper:
        'Examples:\n\n- **Linearizable**: etcd, Spanner, a single-leader DB reading from the leader.\n- **Read-your-writes / session**: route a user to the primary for a few seconds after writing, or pass a version token. Facebook and many social apps do this.\n- **Causal**: comment replies never appear before the post. MongoDB causal sessions.\n- **Eventual**: DNS, Cassandra ONE, DynamoDB default. Typically converges within ms to seconds, but no bound is promised.\n\nWeaker models allow **anomalies** such as stale reads and reordered comments that you must design around.',
      scene: {
        active: ['cl'],
        tables: [{ title: 'Consistency ladder', cols: ['Model', 'Promise'], rows: [['Strong', 'Always latest'], ['Causal', 'Causes before effects'], ['Read-your-writes', 'See your own writes'], ['Eventual', 'Agree someday']], corner: 'tr' }],
      },
    },
    {
      label: 'Quorum',
      tag: 'technique',
      title: 'Quorums: voting for freshness',
      body:
        'With **N** copies, a write waits for **W** of them to confirm, and a read asks **R** of them. If **R + W > N**, the readers and writers **must overlap** in at least one copy, so a read always meets the newest write. With N=3, W=2, R=2: one slow or dead replica does not stop anything.',
      analogy: 'Three friends keep the list. If at least 2 must confirm every change and you always ask 2, at least one of those you ask has heard the latest news.',
      deeper:
        'Tuning (N=3):\n\n- **W=3, R=1**: fast reads, slow writes, any node failure blocks writes.\n- **W=1, R=3**: fast writes, slow reads.\n- **W=2, R=2**: balanced, tolerates 1 failure (Cassandra `QUORUM`, DynamoDB strongly consistent reads, Riak).\n- **W=1, R=1**: fastest, eventual only (R + W ≤ N).\n\nQuorum overlap does not give full linearizability alone (sloppy quorums, hinted handoff, clock-based LWW can still cause anomalies). Read repair and anti-entropy heal stale copies in the background.',
      callout: { kind: 'key', text: 'R + W > N means every read set overlaps every write set. That is the whole trick.' },
      scene: {
        active: ['cl', 'a', 'b'],
        hot: ['cl-a', 'cl-b'],
        packets: [
          { path: ['cl', 'a'], label: 'W: x=7 ✓', tone: 'ok' },
          { path: ['cl', 'b'], label: 'W: x=7 ✓', tone: 'ok', delay: 0.3 },
          { path: ['a', 'c'], label: 'later (async)', tone: 'ctrl', delay: 1.4 },
        ],
        notes: [
          { at: 'a', text: 'N=3  W=2  R=2\n2+2 > 3 → overlap', tone: 'ctrl', pos: 'top' },
          { at: 'c', text: 'Not yet updated: fine', tone: 'data', pos: 'bottom' },
        ],
      },
    },
  ],
  devNotes: [
    'Ask “what does a wrong or stale answer cost?” before picking CP or AP. Money and locks lean CP; feeds and counters lean AP.',
    'Use read-your-writes tricks for user-facing flows: read from the primary shortly after a write, or send a version token.',
    'In Cassandra and DynamoDB, choose the consistency level per query; use QUORUM only where you need it.',
    'Plan conflict resolution for AP stores: LWW loses data on clock skew; CRDTs or application merge logic do not.',
    'Test partitions on purpose (Jepsen-style tests, chaos engineering) instead of assuming the network is fine.',
  ],
  interview: [
    {
      q: 'Explain the CAP theorem correctly.',
      a: 'In a distributed data store, when a network partition happens, you must choose between consistency (every read sees the latest write, so some nodes must refuse requests) and availability (every working node answers, possibly with stale data). Partitions cannot be ruled out, so P is a given. CAP says nothing about normal operation, which is why PACELC adds the latency versus consistency trade-off when there is no partition.',
    },
    {
      q: 'What is PACELC and why is it more useful than CAP?',
      a: 'PACELC says: if there is a Partition, choose Availability or Consistency; Else, choose Latency or Consistency. It captures that strong consistency costs round trips even when everything is healthy. Cassandra and DynamoDB are PA/EL (fast, eventually consistent by default); Spanner is PC/EC (consistent, pays commit latency). It lets me explain why a globally consistent database is slower, not just how it fails.',
    },
    {
      q: 'How do quorum reads and writes work? Why does R + W > N matter?',
      a: 'The data is stored on N replicas. A write succeeds after W acks and a read queries R replicas and takes the newest version. If R + W > N, any read set shares at least one replica with any write set, so the read sees the latest acknowledged write. With N=3 I use W=2, R=2 to tolerate one failure. Lowering R or W gains speed but weakens consistency; sloppy quorums and clock-based tie-breaking weaken it further.',
    },
    {
      q: 'A user updates their profile and immediately sees the old one. How do you fix it?',
      a: 'That is a read-your-writes violation from reading a lagging replica. Options: route that user’s reads to the primary for a short window after a write, return a version or timestamp token from the write and require replicas to be at least that fresh, or use sticky sessions. I would avoid making all reads strongly consistent because of the latency and availability cost.',
    },
  ],
  pitfalls: [
    'Saying “we chose CA”: with real networks you cannot opt out of partitions.',
    'Treating CAP’s consistency as the same thing as ACID consistency.',
    'Assuming eventual consistency means “wrong”: it usually converges in milliseconds; you just need to tolerate the gap.',
    'Using last-write-wins with unsynchronised clocks and silently losing updates.',
  ],
};

/* ───────────────────────── Lesson: Consensus, coordination, clocks ───────────────────────── */
const consensusCoordination: Lesson = {
  id: 'sd-consensus-clocks',
  title: 'Consensus, Locks & Clocks',
  minutes: 16,
  level: 'Advanced',
  summary: 'How machines that can crash and lose messages still agree on one leader, one lock holder and one order of events.',
  bigIdea: 'A group of friends votes for a captain. The captain with most votes leads, and a captain who falls asleep is replaced, with a number on each reign so the old one cannot cause trouble.',
  learn: [
    'Why distributed systems need a single leader or agreed value',
    'Raft in plain words: terms, votes, heartbeats, majority commit',
    'Split brain and how quorums prevent it',
    'ZooKeeper and etcd, and the fencing token that makes locks safe',
    'Why wall clocks lie, and how logical and vector clocks help',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'n1', kind: 'server', x: 300, y: 80, label: 'Node A', sub: 'etcd member', info: 'One of three consensus nodes. Each has a copy of the replicated log.' },
      { id: 'n2', kind: 'server', x: 300, y: 225, label: 'Node B', sub: 'etcd member', info: 'Will become the leader after A fails.' },
      { id: 'n3', kind: 'server', x: 300, y: 370, label: 'Node C', sub: 'etcd member', info: 'Third member. Any 2 of 3 form a majority (quorum).' },
      { id: 'w1', kind: 'app', x: 80, y: 130, label: 'Worker 1', sub: 'wants lock', info: 'A service that needs to be the only one doing a job.' },
      { id: 'w2', kind: 'app', x: 80, y: 320, label: 'Worker 2', sub: 'wants lock', info: 'A competing service instance.' },
      { id: 'st', kind: 'db', x: 680, y: 225, label: 'Storage', sub: 'checks tokens', info: 'A shared resource that rejects stale fencing tokens.' },
      { id: 'clk', kind: 'clock', x: 540, y: 370, label: 'Wall clock', sub: 'drifts', info: 'Each machine’s own clock. They never agree perfectly.' },
    ],
    links: [
      { from: 'n1', to: 'n2' },
      { from: 'n2', to: 'n3' },
      { from: 'n1', to: 'n3' },
      { from: 'w1', to: 'n2' },
      { from: 'w2', to: 'n2' },
      { from: 'w1', to: 'st' },
      { from: 'w2', to: 'st' },
    ],
  },
  steps: [
    {
      label: 'Agree',
      tag: 'problem',
      title: 'Many machines, no boss, one decision',
      body:
        'Some jobs need exactly **one** decider: who is the primary database? Who runs the nightly job? If every machine decides alone, two may both say “I am in charge” and make a mess. The fix is **consensus**: a method for several machines to agree on one value, even if some crash or messages vanish.',
      analogy: 'A class needs one captain for the game. If everyone picks themselves, there is chaos. They need a fair way to agree.',
      deeper:
        'Consensus underpins leader election, configuration, metadata and distributed locks. The FLP result (1985) proves no deterministic algorithm can guarantee agreement in a fully asynchronous system with even one crash. Real algorithms (Paxos, Raft, Zab) get around it with **timeouts**: they stay safe always and make progress when the network is reasonably timely.',
      scene: {
        active: ['n1', 'n2', 'n3'],
        hide: ['w1', 'w2', 'st', 'clk'],
        notes: [{ at: 'n2', text: '3 nodes, no leader yet', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Election',
      tag: 'concept',
      title: 'Raft: electing a leader',
      body:
        'In **Raft** each node waits a random time (about 150 to 300 ms). The leader normally sends “I am alive” **heartbeats**. If the leader dies, the first follower whose timer runs out becomes a **candidate**. It starts a new **term** (a reign number) and asks for votes. With a **majority** of votes it becomes the new leader.',
      analogy: 'The captain stops blowing the whistle. The first kid to notice says “Election! I volunteer for round 2”, and wins if most kids raise their hand.',
      deeper:
        'Each node is follower, candidate or leader. Rules: one vote per node per term; a candidate’s log must be at least as up to date as the voter’s; randomised timeouts avoid split votes. Majority = ⌊N/2⌋ + 1 (2 of 3, 3 of 5).\n\netcd defaults: heartbeat interval 100 ms, election timeout 1000 ms. Raft was designed in 2014 by Ongaro and Ousterhout as an understandable alternative to Paxos. Used by etcd, Consul, CockroachDB, TiKV and Kafka’s KRaft.',
      scene: {
        active: ['n2', 'n3'],
        hide: ['w1', 'w2', 'st', 'clk'],
        hot: ['n2-n3'],
        packets: [
          { path: ['n2', 'n3'], label: 'vote me? term 2', tone: 'req' },
          { path: ['n3', 'n2'], label: 'vote ✓', tone: 'ok', delay: 1.3 },
          { path: ['n2', 'n1'], label: 'vote me?', tone: 'req', lost: true, delay: 2.4 },
        ],
        notes: [
          { at: 'n1', text: 'Crashed (old leader)', tone: 'bad', pos: 'right' },
          { at: 'n2', text: '2 of 3 votes = leader!', tone: 'ok', pos: 'right' },
        ],
      },
    },
    {
      label: 'Replicate',
      tag: 'technique',
      title: 'Commit only when a majority has it',
      body:
        'Now B is leader. A client write goes to B, which adds it to its log and sends it to the followers. Once a **majority** has stored it, B marks it **committed** and answers “done”. Even if B crashes right after, a majority holds the entry, so the next leader will have it. Nothing committed is ever lost.',
      analogy: 'The captain says “new rule: no running”. Once most of the class has written it down, it counts. Even if the captain leaves, the rule survives.',
      deeper:
        'The leader’s `AppendEntries` RPC carries new log entries, and doubles as the heartbeat. An entry is committed once stored on a majority; followers learn the commit index in later messages. A write costs roughly one network round trip to the nearest majority plus a disk `fsync` (etcd: low single-digit ms in one data centre).\n\nThroughput is limited by the leader; reads can go through the leader (linearizable) or to followers with a weaker guarantee.',
      scene: {
        active: ['n2', 'n3'],
        hide: ['w1', 'w2', 'st', 'clk'],
        hot: ['n2-n3'],
        packets: [
          { path: ['n2', 'n3'], label: 'append x=5', tone: 'data' },
          { path: ['n3', 'n2'], label: 'ack', tone: 'ok', delay: 1.2 },
          { path: ['n2', 'n1'], label: 'append x=5', tone: 'data', lost: true, delay: 0.2 },
        ],
        notes: [{ at: 'n2', text: '2 of 3 stored →\nCOMMITTED', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Split brain',
      tag: 'concept',
      title: 'Split brain, and why majorities stop it',
      body:
        'What if A is not dead, just cut off? A still thinks it is leader! Two leaders accepting writes is **split brain**: the copies drift apart and data is corrupted. Raft prevents it because A cannot get a **majority** to commit anything. When the cut heals, A sees the higher term and steps down.',
      analogy: 'Two captains giving different orders is a mess. But the one who cannot reach most of the class never gets his orders accepted.',
      deeper:
        'Any two majorities overlap, so two leaders in different terms can never both commit conflicting entries. The minority side is simply unavailable for writes (the CP choice). This is why you run **odd** cluster sizes: 3 tolerates 1 failure, 5 tolerates 2, and 4 tolerates only 1, same as 3.\n\nWithout consensus, systems fall back on risky fixes such as STONITH (“shoot the other node in the head”) to power-fence the old primary.',
      callout: { kind: 'warn', text: 'A leader that cannot reach a majority must stop acting as leader. “I think I am leader” is never proof.' },
      scene: {
        active: ['n1', 'n2', 'n3'],
        hide: ['w1', 'w2', 'st', 'clk'],
        packets: [
          { path: ['n1', 'n2'], label: 'append x=9', tone: 'bad', lost: true },
          { path: ['n1', 'n3'], label: 'append x=9', tone: 'bad', lost: true, delay: 0.3 },
          { path: ['n2', 'n1'], label: 'term 2 > 1', tone: 'ctrl', delay: 2.0 },
        ],
        notes: [
          { at: 'n1', text: 'Old leader, term 1\nno majority → stuck', tone: 'bad', pos: 'right' },
          { at: 'n2', text: 'Real leader, term 2', tone: 'ok', pos: 'right' },
        ],
      },
    },
    {
      label: 'ZK / etcd',
      tag: 'technique',
      title: 'Let a small cluster be everyone’s referee',
      body:
        'Most apps do not implement Raft themselves. They use a small **coordination service**: **ZooKeeper** or **etcd**. These hold tiny but critical facts: who is leader, which servers are alive, config values. Apps can **watch** a key and get told when it changes. Kubernetes keeps all its state in etcd.',
      analogy: 'It is the school office: a small, reliable team that keeps the official list of who the captain is, and everyone checks with it.',
      deeper:
        '- **ZooKeeper** (Zab protocol): tree of znodes, ephemeral nodes that vanish when a client session dies, sequential nodes, watches. Used by Kafka (before KRaft), HBase, Hadoop. Znodes are limited to about 1 MB.\n- **etcd** (Raft): a key-value store with leases, watches, transactions. Backs Kubernetes. Default storage quota 2 GB, recommended max 8 GB.\n- **Consul** also uses Raft.\n\nKeep them small and on fast disks. They are meant for metadata (hundreds to tens of thousands of writes per second), not application data.',
      scene: {
        active: ['n1', 'n2', 'n3', 'w1', 'w2'],
        hide: ['st', 'clk'],
        hot: ['w1-n2', 'w2-n2'],
        packets: [
          { path: ['w1', 'n2'], label: 'create /lock', tone: 'req' },
          { path: ['n2', 'w1'], label: 'you got it', tone: 'ok', delay: 1.2 },
          { path: ['w2', 'n2'], label: 'create /lock', tone: 'req', delay: 2.0 },
          { path: ['n2', 'w2'], label: 'exists: wait', tone: 'bad', delay: 3.2 },
        ],
      },
    },
    {
      label: 'Fencing',
      tag: 'technique',
      title: 'A lock can expire while you still think you hold it',
      body:
        'Worker 1 takes a lock (a **lease** that expires in 10 s), then freezes for 15 s (a long **garbage-collection pause**). The lock expires and Worker 2 takes over. Worker 1 wakes up and still **thinks** it holds the lock. Both write! The fix is a **fencing token**: a rising number given with each lock. The storage rejects any older token.',
      analogy: 'A theatre gives each new ticket-holder a higher seat number. When the late guest turns up with the old, lower number, the usher says “seat already reassigned”.',
      deeper:
        'Martin Kleppmann’s critique of Redlock showed that time-based locks are unsafe without fencing: pauses (GC, VM stalls, page faults) can last seconds. Each lock grant returns a monotonically increasing token (etcd revision, ZooKeeper `zxid` or a sequential znode number). The **resource itself** compares tokens and rejects `token < highest seen`.\n\nThe lock service alone cannot save you; the protected system must cooperate.',
      callout: { kind: 'key', text: 'A lock is a lease, not a guarantee. Only the resource can enforce it, by checking a fencing token.' },
      scene: {
        active: ['w1', 'w2', 'st'],
        hide: ['clk'],
        hot: ['w1-st', 'w2-st'],
        packets: [
          { path: ['n2', 'w1'], label: 'lock, token 33', tone: 'ctrl' },
          { path: ['n2', 'w2'], label: 'lock, token 34', tone: 'ctrl', delay: 1.4 },
          { path: ['w2', 'st'], label: 'write tok=34 ✓', tone: 'ok', delay: 2.8 },
          { path: ['w1', 'st'], label: 'write tok=33 ✕', tone: 'bad', lost: true, delay: 4.4 },
        ],
        notes: [{ at: 'w1', text: 'Paused 15 s (GC)\nlock expired', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Clocks',
      tag: 'concept',
      title: 'Why wall clocks lie',
      body:
        'Every computer has its own clock, and they all drift apart. Ask two servers “what time is it?” and you get different answers. Clocks are fixed by NTP now and then, which can even make time **jump back**. So “event A had the earlier timestamp, thus it came first” is a trap. Never use wall-clock time to decide order across machines.',
      analogy: 'Ten friends with ten watches all set slightly differently. “Whose lunch was first?” cannot be settled by comparing watches.',
      deeper:
        'Cheap quartz oscillators drift up to ~50 to 200 ppm (several seconds a day without correction). NTP over the internet keeps machines within roughly 1 to 50 ms; leap seconds and VM pauses add trouble. Cassandra’s last-write-wins can silently drop a newer write written by a server with a slow clock.\n\nGoogle Spanner uses **TrueTime**: GPS and atomic clocks that return a time **interval** (typically a few ms wide). Spanner waits out the uncertainty before committing, so timestamps are trustworthy. Most of us do not own atomic clocks.',
      scene: {
        active: ['clk', 'n1', 'n3'],
        hide: ['w1', 'w2', 'st'],
        notes: [
          { at: 'n1', text: 'my clock: 12:00:00.000', tone: 'data', pos: 'right' },
          { at: 'n3', text: 'my clock: 12:00:00.180', tone: 'bad', pos: 'right' },
          { at: 'clk', text: 'drift + NTP jumps', tone: 'bad', pos: 'top' },
        ],
      },
    },
    {
      label: 'Logical',
      tag: 'technique',
      title: 'Count events instead of reading watches',
      body:
        'If real time is unreliable, use **logical clocks**. A **Lamport clock** is just a counter: add 1 per event, and when you receive a message, jump to “max(mine, theirs) + 1”. Then a cause always has a smaller number than its effect. **Vector clocks** keep one counter per node and can also tell when two events were **concurrent**.',
      analogy: 'Instead of timestamps, each message carries a number “I am the 5th thing that happened”, and the receiver says “then mine is the 6th”.',
      deeper:
        'Lamport: if A happened-before B, then L(A) < L(B) (but not the reverse). Vector clock `[A:2, B:1]` vs `[A:1, B:2]` are incomparable, so the two events were concurrent and a conflict is flagged. Amazon’s original Dynamo used vector clocks for exactly that; Riak did too. Vectors grow with the number of writers, so systems prune them.\n\n**Hybrid logical clocks** (CockroachDB, YugabyteDB, MongoDB) combine physical time with a counter: close to real time but still safe for ordering.',
      scene: {
        active: ['n1', 'n2', 'n3'],
        hide: ['w1', 'w2', 'st'],
        packets: [
          { path: ['n1', 'n2'], label: 'L=5', tone: 'ctrl' },
          { path: ['n2', 'n3'], label: 'L=6', tone: 'ctrl', delay: 1.4 },
          { path: ['n3', 'n1'], label: 'L=7', tone: 'ctrl', delay: 2.8 },
        ],
        notes: [{ at: 'n2', text: 'max(3, 5)+1 = 6', tone: 'ok', pos: 'right' }],
      },
    },
  ],
  devNotes: [
    'Use etcd, ZooKeeper or Consul for leader election and locks. Do not write your own consensus.',
    'Run an odd number of nodes (3 or 5) and spread them across failure zones; a majority must survive.',
    'Treat every lock as a lease with an expiry, and pass a fencing token to the resource you protect.',
    'Never compare timestamps from different machines to decide “who was first”; use version numbers, logical clocks or a single sequencer.',
    'Alert on leader changes and slow disk `fsync`: frequent elections usually point to a slow disk or network.',
  ],
  interview: [
    {
      q: 'Explain how Raft elects a leader and keeps replicas consistent.',
      a: 'Each node is a follower with a randomised election timeout. If it hears no heartbeat before the timeout, it increments the term, becomes a candidate and requests votes. Each node votes once per term and only for a candidate whose log is at least as up to date. A majority wins and starts sending heartbeats. The leader appends client writes to its log, replicates them with AppendEntries, and commits once a majority stored the entry, so any future leader contains all committed entries.',
    },
    {
      q: 'What is split brain and how do you prevent it?',
      a: 'It is two nodes both acting as leader, accepting conflicting writes after a partition or pause. Majority quorums prevent it because any two majorities overlap and a leader needs acks from a majority to commit, so the isolated minority cannot make progress. Terms let an old leader detect it was superseded and step down. For systems without consensus you need fencing, such as STONITH or fencing tokens enforced by the resource.',
    },
    {
      q: 'Why is a Redis or database lock with a TTL not enough for mutual exclusion?',
      a: 'Because the holder can pause (GC, network delay, VM stall) past the TTL and then resume believing it still owns the lock while another client has acquired it. Both then act. The robust fix is a fencing token: each acquisition returns an increasing number and the protected resource rejects any request with a lower token than it has seen. Without cooperation from the resource, time-based locks are only efficiency optimisations, not correctness guarantees.',
    },
    {
      q: 'Why can’t you rely on wall-clock timestamps for ordering in a distributed system?',
      a: 'Machine clocks drift and are corrected by NTP, which can step them backwards, and skew between nodes is typically milliseconds but can be seconds. Ordering by timestamp can therefore invert cause and effect, and last-write-wins will drop newer writes. Alternatives: Lamport or vector clocks for causality, hybrid logical clocks for near-real time ordering, a single sequencer, or Spanner’s TrueTime with commit-wait.',
    },
  ],
  pitfalls: [
    'Running two or four coordination nodes: even sizes add cost but no extra fault tolerance.',
    'Believing a lock holder always knows it lost the lock: pauses make a stale holder act on a dead lease.',
    'Using `System.currentTimeMillis()` from different servers as a global ordering.',
    'Storing large or fast-changing application data in ZooKeeper or etcd, which are built for small metadata.',
  ],
};

/* ───────────────────────── Lesson: Distributed transactions + rate limiting ───────────────────────── */
const transactionsRateLimit: Lesson = {
  id: 'sd-transactions-ratelimit',
  title: 'Distributed Transactions & Rate Limiting',
  minutes: 16,
  level: 'Advanced',
  summary: 'Changing data in several services at once without a shared database, and protecting a service from too much traffic across many servers.',
  bigIdea: 'A group trip needs everyone to book hotel, flight and car. Either everyone confirms together, or each booking has an undo that you run when one fails.',
  learn: [
    'Why one transaction across several services is hard',
    'Two-phase commit (2PC): how it works and why it blocks',
    'Sagas: orchestration vs choreography, and compensating actions',
    'Rate limiting algorithms: token bucket, leaky bucket, fixed and sliding windows',
    'How to rate limit correctly when many servers share the limit',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'ord', kind: 'app', x: 80, y: 160, label: 'Order Service', sub: 'starts checkout', info: 'Receives the checkout and kicks off the multi-service transaction.' },
      { id: 'coord', kind: 'process', x: 310, y: 160, label: 'Coordinator', sub: '2PC / Saga', info: 'Drives the steps. In 2PC it asks all to prepare then commit. In a saga it runs steps and undo steps.' },
      { id: 'pay', kind: 'server', x: 560, y: 60, label: 'Payment', sub: 'own DB', info: 'Charges the card. Has its own database.' },
      { id: 'inv', kind: 'server', x: 560, y: 160, label: 'Inventory', sub: 'own DB', info: 'Reserves stock. Has its own database.' },
      { id: 'shp', kind: 'server', x: 560, y: 260, label: 'Shipping', sub: 'own DB', info: 'Books the courier. Has its own database.' },
      { id: 'usr', kind: 'user', x: 80, y: 370, label: 'Clients', sub: 'many users', info: 'Real users, and sometimes one buggy script sending thousands of requests.' },
      { id: 'gw', kind: 'gateway', x: 310, y: 370, label: 'API Gateway', sub: 'rate limiter', info: 'Counts requests per client and answers 429 when the limit is passed.' },
      { id: 'rl', kind: 'cache', x: 560, y: 370, label: 'Redis', sub: 'shared counters', info: 'Holds the counters so every gateway server sees the same totals.' },
    ],
    links: [
      { from: 'ord', to: 'coord' },
      { from: 'coord', to: 'pay' },
      { from: 'coord', to: 'inv' },
      { from: 'coord', to: 'shp' },
      { from: 'usr', to: 'gw' },
      { from: 'gw', to: 'rl' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'One checkout, three databases',
      body:
        'Checkout must charge the card, reserve stock and book shipping. Each lives in a **different service with its own database**. A normal database transaction cannot span them. If payment succeeds but inventory fails, you have taken money for nothing. We need all-or-nothing behaviour without one shared database.',
      analogy: 'Planning a trip with three separate booking offices. If the flight is booked but the hotel is full, you are stuck with half a trip.',
      deeper:
        'Inside one database, **ACID** transactions give atomicity. Microservices split data by service, so there is no single `BEGIN … COMMIT`. Options:\n\n- Keep related data in **one** service/database (best, if possible)\n- **2PC**: strong atomicity, lower availability\n- **Saga**: local transactions plus compensations, eventual consistency\n\nMost internet-scale systems choose sagas; most distributed SQL databases (Spanner, CockroachDB) hide 2PC internally.',
      scene: {
        active: ['ord', 'pay', 'inv', 'shp'],
        hide: ['usr', 'gw', 'rl', 'coord'],
        notes: [
          { at: 'pay', text: 'Charged ✓', tone: 'ok', pos: 'right' },
          { at: 'inv', text: 'Out of stock ✕', tone: 'bad', pos: 'right' },
        ],
      },
    },
    {
      label: '2PC',
      tag: 'technique',
      title: 'Two-phase commit: ask first, then do',
      body:
        'A **coordinator** runs two rounds. **Phase 1, prepare**: it asks everyone “can you do this?” Each saves the work safely, locks it and says **yes** or **no**. **Phase 2, commit**: if everyone said yes, the coordinator says “commit”. If anyone said no, it says “abort”. Everyone ends up the same.',
      analogy: 'A teacher asks every child “are you ready to go on the trip?” Only when all say yes does the teacher say “go!”.',
      deeper:
        'Participants write a durable “prepared” record, then hold **locks** until they hear the decision. The coordinator logs its decision before sending it. Used by XA transactions in databases and Java EE, and inside Google Spanner (across Paxos groups) and CockroachDB.\n\nCost: 2 round trips plus disk writes on every participant; typical cross-service commit adds tens of ms in one region.',
      scene: {
        active: ['coord', 'pay', 'inv', 'shp'],
        hide: ['usr', 'gw', 'rl'],
        hot: ['coord-pay', 'coord-inv', 'coord-shp'],
        packets: [
          { path: ['coord', 'pay'], label: 'PREPARE', tone: 'ctrl' },
          { path: ['coord', 'inv'], label: 'PREPARE', tone: 'ctrl', delay: 0.2 },
          { path: ['coord', 'shp'], label: 'PREPARE', tone: 'ctrl', delay: 0.4 },
          { path: ['pay', 'coord'], label: 'YES', tone: 'ok', delay: 1.6 },
          { path: ['inv', 'coord'], label: 'YES', tone: 'ok', delay: 1.8 },
          { path: ['shp', 'coord'], label: 'YES', tone: 'ok', delay: 2.0 },
          { path: ['coord', 'inv'], label: 'COMMIT', tone: 'data', delay: 3.4 },
        ],
        notes: [{ at: 'coord', text: 'All YES → COMMIT\nAny NO → ABORT', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: '2PC weakness',
      tag: 'tradeoff',
      title: 'The big flaw: waiting forever',
      body:
        'What if the coordinator crashes **after** everyone said yes but **before** sending the decision? The participants are stuck. They promised to wait, so they keep their **locks** and cannot move on. Other users hitting those rows are blocked. 2PC is **blocking**. It also needs every service up, so one slow service slows all.',
      analogy: 'The teacher faints after hearing every “yes”. The children stand frozen at the door, not allowed to leave or go back.',
      deeper:
        'A prepared participant cannot unilaterally commit or abort, since it does not know what others decided. It must wait or ask peers. Fixes: make the coordinator itself fault-tolerant (Spanner runs it on a Paxos group), use a recovery log, or use 3PC (rarely practical).\n\nAvailability becomes the product of all participants’ availability, and locks held for the duration reduce throughput. This is why 2PC across independent teams or companies is avoided.',
      callout: { kind: 'warn', text: 'Never hold database locks across a network call you do not control. 2PC does exactly that.' },
      scene: {
        active: ['coord', 'pay', 'inv', 'shp'],
        hide: ['usr', 'gw', 'rl'],
        packets: [
          { path: ['coord', 'pay'], label: 'COMMIT?', tone: 'bad', lost: true },
          { path: ['coord', 'inv'], label: 'COMMIT?', tone: 'bad', lost: true, delay: 0.3 },
        ],
        notes: [
          { at: 'coord', text: 'Crashed!', tone: 'bad', pos: 'top' },
          { at: 'inv', text: 'Locks held,\nwaiting…', tone: 'bad', pos: 'right' },
        ],
      },
    },
    {
      label: 'Saga',
      tag: 'technique',
      title: 'Saga: do steps, and undo if one fails',
      body:
        'A **saga** breaks the big transaction into small **local** ones, each committed at once. If a later step fails, run **compensating actions** that undo earlier steps. Charge card → reserve stock → book courier fails? Then “release stock” and “refund card”. No long locks, but others may briefly see a half-done state.',
      analogy: 'Book the flight, then the hotel. If the car is unavailable, cancel the hotel and flight. Each booking comes with its own cancel button.',
      deeper:
        'Compensations are **business-level undo**, not rollbacks: refund, restock, send an apology email. They must be **idempotent** and retryable, and some steps cannot be undone (an email already sent), so order steps with the hardest-to-undo **last** (pivot transaction).\n\nSagas give **ACD without Isolation**: other transactions can see intermediate states, so use semantic locks such as a `PENDING` status.\n\nOrchestration: the coordinator below tells each service what to do next. Tools: Temporal, AWS Step Functions, Netflix Conductor, Camunda.',
      scene: {
        active: ['coord', 'pay', 'inv', 'shp'],
        hide: ['usr', 'gw', 'rl'],
        hot: ['coord-pay', 'coord-inv', 'coord-shp'],
        packets: [
          { path: ['coord', 'pay'], label: '1 charge', tone: 'req' },
          { path: ['coord', 'inv'], label: '2 reserve', tone: 'req', delay: 1.4 },
          { path: ['coord', 'shp'], label: '3 book ✕', tone: 'bad', lost: true, delay: 2.8 },
          { path: ['coord', 'inv'], label: 'undo: release', tone: 'ctrl', delay: 4.2 },
          { path: ['coord', 'pay'], label: 'undo: refund', tone: 'ctrl', delay: 5.6 },
        ],
        notes: [{ at: 'coord', text: 'Orchestrator\nruns the plan', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Choreography',
      tag: 'tradeoff',
      title: 'Orchestration or choreography?',
      body:
        'Two ways to run a saga. **Orchestration**: one boss service tells everyone what to do. Simple to follow, but the boss is a central piece. **Choreography**: no boss. Each service reacts to events: Payment emits “PaymentDone”, Inventory hears it and acts. It is loose and scalable, but the flow is hard to see.',
      analogy: 'Orchestra with a conductor, or a street dance where everyone follows the same music and watches each other.',
      deeper:
        '- **Orchestration**: easy to reason about, monitor and change; state of each saga in one place. Risk: logic concentrates in the orchestrator.\n- **Choreography**: no single point of failure and low coupling; with 4+ steps it becomes spaghetti, cyclic dependencies and difficult debugging.\n\nRule of thumb: choreography for 2 to 3 simple steps, orchestration for anything longer or with complex branching. Either way, use the outbox pattern and idempotent handlers so events are not lost or applied twice.',
      scene: {
        active: ['pay', 'inv', 'shp'],
        hide: ['usr', 'gw', 'rl', 'coord', 'ord'],
        packets: [
          { path: ['pay', 'inv'], label: 'PaymentDone', tone: 'data' },
          { path: ['inv', 'shp'], label: 'StockReserved', tone: 'data', delay: 1.4 },
          { path: ['shp', 'inv'], label: 'ShipFailed', tone: 'bad', delay: 2.8 },
          { path: ['inv', 'pay'], label: 'StockReleased', tone: 'ctrl', delay: 4.2 },
        ],
        notes: [{ at: 'inv', text: 'No boss: each service\nlistens and reacts', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Rate limit',
      tag: 'problem',
      title: 'Protecting a service from too much traffic',
      body:
        'Now a different problem: too many requests. One buggy script sends 10,000 requests a second and starves real users. A **rate limiter** counts requests per client (an API key, user or IP) and rejects extras with **HTTP 429 Too Many Requests**. It keeps the system fair and prevents overload and abuse.',
      analogy: 'A bouncer lets 5 people into the club each minute. A crowd rushing the door gets “wait outside”, and the regulars still get in.',
      deeper:
        'Where to limit: the edge/API gateway (NGINX, Envoy, Kong, AWS API Gateway), per service, and per resource. Limit by identity (API key), by IP, by endpoint, by cost.\n\nRespond with `429` plus `Retry-After` and headers like `X-RateLimit-Remaining`. Real examples: Stripe allows 100 read and 100 write requests per second per key in live mode; GitHub allows 5,000 REST requests per hour per authenticated user.',
      scene: {
        active: ['usr', 'gw'],
        hide: ['ord', 'coord', 'pay', 'inv', 'shp'],
        packets: [
          { path: ['usr', 'gw'], label: '10,000 req/s', tone: 'bad', speed: 0.6 },
          { path: ['gw', 'usr'], label: '429 Too Many', tone: 'bad', delay: 1.4 },
        ],
        notes: [{ at: 'gw', text: 'Limit: 100 req/s per key', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Algorithms',
      tag: 'concept',
      title: 'Four ways to count',
      body:
        '**Fixed window**: count per minute, reset at :00. Simple, but a client can send a double burst around the boundary. **Sliding window**: count the last 60 seconds exactly, fairer but costlier. **Token bucket**: tokens refill steadily, each request spends one, bursts allowed up to bucket size. **Leaky bucket**: requests drain at a constant rate.',
      analogy: 'Token bucket is a piggy bank filling with coins: you can spend a handful at once, then wait for more. Leaky bucket is a tap dripping at a fixed speed.',
      deeper:
        '- **Fixed window**: one counter per key per window. Cheap (O(1)), but 2x burst at the edge.\n- **Sliding window log**: store each timestamp; accurate, memory heavy. **Sliding window counter**: weighted blend of current and previous windows, cheap and about 99% accurate.\n- **Token bucket**: capacity B, refill rate r; allows bursts up to B then r per second. Used by Stripe, AWS, and many APIs.\n- **Leaky bucket**: output rate is smooth; used for traffic shaping (NGINX `limit_req`).',
      callout: { kind: 'tip', text: 'Default pick for public APIs: token bucket. It is cheap and bursts are friendly to real users.' },
      scene: {
        active: ['gw'],
        hide: ['ord', 'coord', 'pay', 'inv', 'shp'],
        tables: [{ title: 'Rate limit algorithms', cols: ['Algorithm', 'Bursts', 'Memory'], rows: [['Fixed window', '2x at edge', 'Tiny'], ['Sliding log', 'Exact', 'Big'], ['Sliding counter', '~Exact', 'Tiny'], ['Token bucket', 'Up to B', 'Tiny'], ['Leaky bucket', 'Smoothed', 'Tiny']], corner: 'tr' }],
      },
    },
    {
      label: 'Distributed',
      tag: 'technique',
      title: 'Many gateways, one shared limit',
      body:
        'With 20 gateway servers, a per-server counter lets a client send 20 times the limit. So counters live in a **shared fast store**, usually **Redis**. Each request does an **atomic** “increment and check” (a Lua script). Check and update must happen as one step, or two servers racing both see “99 used” and both let the 100th through.',
      analogy: 'All the bouncers share one clicker at the door. If each had their own, the club would overflow.',
      deeper:
        'Redis approach: `INCR key` + `EXPIRE` for fixed window, or a Lua script / sorted set for sliding window and token bucket (`tokens`, `last_refill` fields). One Redis does 100k+ ops/s; shard keys across a Redis Cluster for more.\n\nTrade-offs: a Redis round trip (about 0.5 to 1 ms) on every request; if Redis is down choose **fail-open** (allow, risk overload) or **fail-closed** (block, risk outage). Alternatives: local token buckets with periodic sync (approximate but fast) or sticky routing so each client hits one server.',
      callout: { kind: 'warn', text: 'Read-then-write from separate commands is a race. Use atomic operations or a Lua script.' },
      scene: {
        active: ['usr', 'gw', 'rl'],
        hide: ['ord', 'coord', 'pay', 'inv', 'shp'],
        hot: ['gw-rl'],
        packets: [
          { path: ['usr', 'gw'], label: 'request', tone: 'req' },
          { path: ['gw', 'rl'], label: 'Lua: take token', tone: 'ctrl', delay: 1.2 },
          { path: ['rl', 'gw'], label: 'allowed (47 left)', tone: 'ok', delay: 2.4 },
          { path: ['gw', 'usr'], label: '200 OK', tone: 'res', delay: 3.6 },
        ],
        notes: [{ at: 'rl', text: 'key: user-9\ntokens: 47', tone: 'data', pos: 'right' }],
      },
    },
  ],
  devNotes: [
    'Prefer avoiding distributed transactions: keep data that must change together inside one service.',
    'Make every saga step and compensation idempotent, retryable, and logged with the saga id.',
    'Put “risky and hard to undo” steps late in the saga, and model in-progress state explicitly (`PENDING`).',
    'Return `429` with `Retry-After`, and make clients back off with jitter instead of retrying instantly.',
    'Decide fail-open or fail-closed for your rate limiter before Redis has an outage, not during one.',
  ],
  interview: [
    {
      q: 'Compare two-phase commit and the saga pattern.',
      a: '2PC gives atomic, isolated commits across participants using prepare and commit rounds, but it blocks: if the coordinator fails after prepare, participants hold locks until recovery, and it needs every participant available. A saga chains local transactions with compensating actions, which avoids long locks and scales across services, but gives only eventual consistency and exposes intermediate states. I use sagas between independent services and rely on 2PC only inside a system like Spanner that makes the coordinator fault-tolerant.',
    },
    {
      q: 'Design the checkout flow (payment, inventory, shipping) as a saga.',
      a: 'An orchestrator such as Temporal or Step Functions runs: reserve inventory, charge payment, create shipment. Each has a compensation: release stock, refund, cancel shipment. Reserve first because it is cheap to undo, charge near the end as the pivot, and make every call idempotent with an idempotency key tied to the order id. State is persisted so the saga resumes after a crash, with a PENDING order status shown to users and timeouts that trigger compensations.',
    },
    {
      q: 'How do the token bucket and fixed window algorithms differ?',
      a: 'A fixed window counts requests per clock window and resets, so it is simple and cheap but allows up to twice the limit across a window boundary. A token bucket adds tokens at a steady rate up to a capacity and each request consumes one, so it enforces the long-run rate and allows bounded bursts with O(1) state: two numbers per key. For smoother accuracy a sliding window counter blends the current and previous windows.',
    },
    {
      q: 'How would you build a rate limiter for 50 API servers?',
      a: 'Keep counters in a shared Redis cluster keyed by client id, using a Lua script for an atomic token bucket update so concurrent servers cannot double-spend. Shard keys for scale and set TTLs to free memory. Choose fail-open or fail-closed on Redis failure based on risk, add a small local cache of recently denied keys to cut load, and return 429 with Retry-After and remaining-quota headers. For lower latency, accept approximate limits with local buckets that sync periodically.',
    },
  ],
  pitfalls: [
    'Assuming compensations are perfect rollbacks: some effects (an email sent) can only be countered, not erased.',
    'Using 2PC across teams or third-party APIs, where one outage freezes everyone’s locks.',
    'Per-server rate limit counters that multiply the real limit by the number of servers.',
    'Non-atomic check-then-increment in the rate limiter, which lets bursts through under concurrency.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sd-distributed',
  num: 6,
  title: 'Distributed Systems Theory',
  blurb: 'CAP and PACELC, consistency models, quorums, Raft and coordination, clocks, sagas and rate limiting.',
  lessons: [capConsistency, consensusCoordination, transactionsRateLimit],
  quiz: [
    {
      q: 'During a network partition, a CP system will most likely…',
      options: ['Keep answering from any node, possibly with stale data', 'Refuse some requests to stay consistent', 'Ignore the partition', 'Delete the minority replicas'],
      answer: 1,
      explain: 'CP means giving up availability during a partition: nodes that cannot confirm they have the latest data (typically the minority side) refuse requests rather than return stale or conflicting answers.',
    },
    {
      q: 'What does PACELC add on top of CAP?',
      options: ['A fourth letter for security', 'The latency vs consistency trade-off when there is no partition', 'A rule that partitions never happen', 'A way to avoid replication'],
      answer: 1,
      explain: 'PACELC: if Partition, choose A or C; Else, choose Latency or Consistency. Waiting for distant replicas to agree costs time even on a healthy network.',
    },
    {
      q: 'N = 5 replicas, W = 3 writes. What is the smallest R that guarantees a read sees the latest write?',
      options: ['1', '2', '3', '5'],
      answer: 2,
      explain: 'You need R + W > N, so R + 3 > 5, which means R must be at least 3. With R=2 a read set could miss every replica that holds the latest write.',
    },
    {
      q: 'Why does Raft need a majority of nodes to elect a leader and commit entries?',
      options: ['It makes writes faster', 'Any two majorities overlap, so two conflicting leaders cannot both succeed', 'It reduces disk usage', 'Followers cannot vote otherwise'],
      answer: 1,
      explain: 'Because any two majorities share at least one node, a minority partition can never elect a leader or commit, which prevents split brain.',
    },
    {
      q: 'A lock holder pauses for 15 s, its 10 s lease expires, and another client takes the lock. How do you stop the old holder from corrupting data?',
      options: ['Use a longer lease', 'Synchronise clocks better', 'Have the storage check a fencing token and reject the older one', 'Retry the write until it works'],
      answer: 2,
      explain: 'Pauses can exceed any lease. A monotonically increasing fencing token checked by the resource itself rejects stale holders no matter how long they slept.',
    },
    {
      q: 'In a saga, what is a compensating action?',
      options: ['A database rollback done by the coordinator', 'A new business step that semantically undoes an earlier committed step', 'A retry of the failed step', 'A second phase of 2PC'],
      answer: 1,
      explain: 'Saga steps commit locally right away, so they cannot be rolled back. A compensation, such as a refund or releasing reserved stock, undoes their business effect.',
    },
  ],
  terms: {
    CAP: { full: 'Consistency, Availability, Partition tolerance', desc: 'A theorem: during a network partition a replicated store must give up either consistency or availability.' },
    PACELC: { full: 'Partition: Availability or Consistency; Else: Latency or Consistency', desc: 'An extension of CAP that also describes the latency versus consistency trade-off in normal operation.' },
    CRDT: { full: 'Conflict-free Replicated Data Type', desc: 'A data structure (counter, set, register) whose copies can be updated independently and always merge to the same result.' },
    ACID: { full: 'Atomicity, Consistency, Isolation, Durability', desc: 'The guarantees of a classic single-database transaction.' },
    '2PC': { full: 'Two-Phase Commit', desc: 'A protocol where a coordinator asks all participants to prepare, then tells all to commit or abort.' },
    LWW: { full: 'Last-Write-Wins', desc: 'Conflict resolution that keeps the write with the newest timestamp and discards others.' },
    NTP: { full: 'Network Time Protocol', desc: 'Protocol that adjusts computer clocks to match reference time servers.' },
    GC: { full: 'Garbage Collection', desc: 'Automatic memory cleanup in languages like Java; long pauses can freeze a process for seconds.' },
    FLP: { full: 'Fischer, Lynch, Paterson impossibility', desc: 'A 1985 result showing deterministic consensus cannot be guaranteed in a fully asynchronous system with a crash failure.' },
    STONITH: { full: 'Shoot The Other Node In The Head', desc: 'Forcibly powering off a suspect node so it cannot act as a second leader.' },
    RPC: { full: 'Remote Procedure Call', desc: 'Calling a function on another machine as if it were local.' },
    KRaft: { full: 'Kafka Raft', desc: 'Kafka’s built-in Raft-based metadata quorum that replaces ZooKeeper.' },
    TTL: { full: 'Time To Live', desc: 'How long a key, lock or record is valid before it expires.' },
    HTTP: { full: 'HyperText Transfer Protocol', desc: 'The request and response protocol of the web.' },
    IP: { full: 'Internet Protocol', desc: 'The addressing and routing layer of the internet; rate limits are often keyed by client IP.' },
    GPS: { full: 'Global Positioning System', desc: 'Satellite navigation, also used as a precise time source for data-centre clocks.' },
  },
};

export default chapter;
