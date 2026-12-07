import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Queues vs pub/sub ───────────────────────── */
const queuesPubSub: Lesson = {
  id: 'sd-queues-pubsub',
  title: 'Queues, Pub/Sub & Decoupling',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Instead of calling another service and waiting, drop a message in a mailbox and move on. Queues share work, topics share news.',
  bigIdea: 'A queue is a restaurant order rail: waiters clip tickets on it, cooks grab them when free, and nobody has to stand and wait for the other.',
  learn: [
    'Why calling services directly (synchronously) makes them fragile',
    'How a queue decouples a fast producer from slow consumers',
    'Work queue (one winner) vs pub/sub (everyone gets a copy)',
    'What a dead-letter queue (DLQ) catches and why retries need limits',
    'How backpressure stops a flood from burying your system',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'api', kind: 'app', x: 80, y: 225, label: 'Order API', sub: 'producer', info: 'Receives checkout requests and publishes messages. It does not wait for emails or receipts to be done.' },
      { id: 'topic', kind: 'queue', x: 280, y: 120, label: 'Topic', sub: 'order-events', info: 'Pub/sub: every subscriber gets its own copy of every message.' },
      { id: 'sub1', kind: 'server', x: 480, y: 70, label: 'Email service', sub: 'subscriber', info: 'Sends the confirmation email.' },
      { id: 'sub2', kind: 'server', x: 480, y: 170, label: 'Analytics', sub: 'subscriber', info: 'Counts the order for dashboards.' },
      { id: 'q', kind: 'queue', x: 280, y: 330, label: 'Work queue', sub: 'receipts', info: 'Point-to-point: each message goes to exactly one worker.' },
      { id: 'w1', kind: 'server', x: 480, y: 290, label: 'Worker A', sub: 'consumer', info: 'Pulls a job, does it, then acknowledges it.' },
      { id: 'w2', kind: 'server', x: 480, y: 390, label: 'Worker B', sub: 'consumer', info: 'A second worker. Add more workers to go faster.' },
      { id: 'dlq', kind: 'queue', x: 680, y: 340, label: 'Dead-letter queue', sub: 'DLQ', info: 'Messages that failed too many times are parked here for a human or a repair job.' },
    ],
    links: [
      { from: 'api', to: 'topic', label: 'publish' },
      { from: 'api', to: 'q', label: 'enqueue' },
      { from: 'topic', to: 'sub1' },
      { from: 'topic', to: 'sub2' },
      { from: 'q', to: 'w1' },
      { from: 'q', to: 'w2' },
      { from: 'w2', to: 'dlq', dashed: true, label: 'after 5 fails' },
    ],
  },
  steps: [
    {
      label: 'Coupled',
      tag: 'problem',
      title: 'When one slow friend freezes everyone',
      body:
        'A customer clicks **Pay**. The Order API calls the receipt service and **waits** for it. The receipt service is slow today, so checkout hangs. If it is down, checkout fails too. Two services that call each other directly are tied together: one weak link breaks the whole chain.',
      analogy: 'It is like a waiter who walks the order to the kitchen and stands there until the meal is cooked, ignoring every other table.',
      deeper:
        'Synchronous calls multiply failure: if each of 5 chained services is up 99.9% of the time, the chain is up only about 99.5%. Latency adds up, and a slow dependency eats your threads (each blocked request holds one).\n\nCoupling also means the caller must know who the callee is, be up at the same moment, and run at the same speed. A queue removes all three constraints.',
      scene: {
        active: ['api', 'w1'],
        hide: ['topic', 'sub1', 'sub2', 'w2', 'dlq'],
        packets: [{ path: ['api', 'q', 'w1'], label: 'wait for me…', tone: 'bad', lost: true }],
        notes: [{ at: 'w1', text: 'Slow today!\nCheckout is stuck', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Queue',
      tag: 'concept',
      title: 'Drop it in the mailbox and walk away',
      body:
        'A **message queue** sits in the middle. The Order API puts a note in it (“send receipt for order 42”) and instantly goes back to work. The worker reads notes later, at its own speed. If the worker is down for a minute, notes just wait safely. The two sides no longer need each other at the same time.',
      analogy: 'The waiter clips the ticket on the order rail and goes back to the tables. The cook takes it when ready.',
      deeper:
        'A broker (RabbitMQ, Amazon SQS, ActiveMQ, Azure Service Bus) stores messages durably (on disk, replicated) until a consumer **acknowledges** them. The producer gets an ack after the broker has the message, typically in 1 to 10 ms, instead of waiting for the whole job.\n\nThis gives **temporal decoupling** (consumer can be offline), **speed decoupling** (burst absorbed by the queue) and **location decoupling** (producer does not know who consumes).',
      callout: { kind: 'key', text: 'A queue turns “do this now and wait” into “do this soon, I will not wait”.' },
      scene: {
        active: ['api', 'q', 'w1'],
        hide: ['topic', 'sub1', 'sub2', 'w2', 'dlq'],
        hot: ['api-q', 'q-w1'],
        packets: [
          { path: ['api', 'q'], label: 'receipt #42', tone: 'req' },
          { path: ['q', 'w1'], label: 'receipt #42', tone: 'data', delay: 1.6 },
        ],
        notes: [{ at: 'api', text: 'Done in 2 ms!', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Work queue',
      tag: 'technique',
      title: 'Many workers, each job done once',
      body:
        'Too many notes? Hire more workers. In a **work queue** every message goes to **one** worker only, whoever is free first. If Worker A is busy, Worker B grabs the next note. Add or remove workers any time without touching the producer. This is how you scale background jobs like resizing images.',
      analogy: 'It is a deli counter with a ticket machine. Whoever is free calls the next number, and nobody serves the same ticket twice.',
      deeper:
        'This is the **competing consumers** pattern. The broker hides a message from others while one consumer processes it (SQS calls this the **visibility timeout**, default 30 s, max 12 h). The consumer must **ack** (delete) it when finished.\n\nIf the worker crashes, the timeout expires and the message reappears for someone else. That is why work queues give at-least-once delivery.',
      scene: {
        active: ['q', 'w1', 'w2'],
        hide: ['topic', 'sub1', 'sub2', 'dlq'],
        hot: ['q-w1', 'q-w2'],
        packets: [
          { path: ['q', 'w1'], label: 'job 1', tone: 'data' },
          { path: ['q', 'w2'], label: 'job 2', tone: 'data', delay: 0.7 },
          { path: ['w1', 'q'], label: 'ack 1', tone: 'ok', delay: 2.0 },
        ],
      },
    },
    {
      label: 'Pub/sub',
      tag: 'concept',
      title: 'Shout the news: everyone gets a copy',
      body:
        'Sometimes many services care about the same event. In **pub/sub** the producer publishes “Order 42 placed” to a **topic**. Every subscriber gets its own copy: email, analytics, fraud check. The producer does not know or care who they are. Adding a new subscriber needs no change to the producer.',
      analogy: 'It is a school announcement over the loudspeaker. Every classroom hears it, and the principal does not need to know which classrooms exist.',
      deeper:
        'Queue vs topic is the key distinction:\n\n- **Queue**: one message, one consumer (load sharing)\n- **Topic**: one message, every subscription (fan-out)\n\nThe two combine well: SNS topic fans out to several SQS queues, one per service, and each queue then load-shares among that service’s workers. Google Pub/Sub, Azure Service Bus topics, and Kafka consumer groups all follow this shape.',
      scene: {
        active: ['api', 'topic', 'sub1', 'sub2'],
        hide: ['q', 'w1', 'w2', 'dlq'],
        hot: ['api-topic', 'topic-sub1', 'topic-sub2'],
        packets: [
          { path: ['api', 'topic'], label: 'OrderPlaced', tone: 'req' },
          { path: ['topic', 'sub1'], label: 'copy', tone: 'data', delay: 1.4 },
          { path: ['topic', 'sub2'], label: 'copy', tone: 'data', delay: 1.4 },
        ],
      },
    },
    {
      label: 'DLQ',
      tag: 'technique',
      title: 'Retries, poison messages and the dead-letter box',
      body:
        'What if a message is broken, like an order with no address? The worker fails, the message reappears, fails again… forever. This is a **poison message**. After a set number of tries (often 3 to 5) the queue moves it to a **dead-letter queue** (DLQ). The rest of the work keeps flowing, and a person can inspect the bad one later.',
      analogy: 'It is the “returned to sender” bin at the post office: letters that cannot be delivered go there instead of circling forever.',
      deeper:
        'In SQS you set `maxReceiveCount` on a redrive policy (e.g. 5). RabbitMQ uses a dead-letter exchange. Retries should use **exponential backoff with jitter** (1 s, 2 s, 4 s, plus randomness) so a recovering service is not hammered.\n\nAlways **alarm on DLQ depth** and keep a redrive tool: DLQs are a to-do list, not a trash can. SQS DLQ messages expire too (max 14 days retention).',
      callout: { kind: 'warn', text: 'A DLQ nobody watches is a silent data-loss machine. Alert when its depth is above zero.' },
      scene: {
        active: ['q', 'w2', 'dlq'],
        hide: ['topic', 'sub1', 'sub2'],
        hot: ['q-w2', 'w2-dlq'],
        packets: [
          { path: ['q', 'w2'], label: 'bad order', tone: 'bad' },
          { path: ['w2', 'q'], label: 'fail → retry', tone: 'bad', delay: 1.3 },
          { path: ['w2', 'dlq'], label: 'poison #5', tone: 'bad', delay: 3.0 },
        ],
        notes: [{ at: 'dlq', text: 'Parked for a human', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Backpressure',
      tag: 'tradeoff',
      title: 'A queue can hide a flood, not stop it',
      body:
        'If producers add 1,000 jobs a second but workers finish only 600, the queue grows forever. Waiting time climbs and memory fills. **Backpressure** pushes back: slow the producers, reject extra work, or add workers. Watch **queue depth** and **age of oldest message**. They tell you early that you are losing the race.',
      analogy: 'It is a sink with a small drain. The tap can run fast for a while, but if you never turn it down, the water ends up on the floor.',
      deeper:
        'Options when consumers cannot keep up:\n\n- **Scale consumers** on queue depth (KEDA or SQS-based autoscaling)\n- **Bounded queues**: reject or block producers at a limit (RabbitMQ `x-max-length`, TCP-style flow control)\n- **Load shedding**: drop low-priority work and return `429`\n- **Rate limit** at the edge\n\nAn unbounded queue turns an overload into a latency problem hours later: a 2 million message backlog at 600/s takes about 55 minutes to drain.',
      callout: { kind: 'tip', text: 'Alert on age of the oldest message, not just depth: it is what users actually feel.' },
      scene: {
        active: ['api', 'q'],
        hide: ['topic', 'sub1', 'sub2'],
        packets: [
          { path: ['api', 'q'], label: '1,000/s in', tone: 'bad', speed: 0.6 },
          { path: ['q', 'w1'], label: '300/s', tone: 'data', delay: 0.5 },
          { path: ['q', 'w2'], label: '300/s', tone: 'data', delay: 0.5 },
          { path: ['q', 'api'], label: 'slow down', tone: 'ctrl', delay: 2.2 },
        ],
        notes: [{ at: 'q', text: 'Depth: 2,000,000\nOldest: 55 min', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Which tool for which job?',
      body:
        'Use a **work queue** when a job should be done once by any one worker: emails, thumbnails, payments. Use **pub/sub** when many services must react to the same fact. Add retries with backoff, a DLQ for poison messages, and backpressure so a spike does not sink you. Messaging trades instant answers for resilience.',
      analogy: 'Order rail for tickets, loudspeaker for news, returned-mail bin for the broken ones.',
      scene: {
        active: ['api', 'topic', 'q', 'dlq'],
        hot: ['api-topic', 'api-q', 'q-w1', 'q-w2', 'topic-sub1', 'topic-sub2'],
      },
    },
  ],
  devNotes: [
    'Return “accepted” (HTTP 202) quickly and do slow work in the background; tell the user via polling, webhook or push.',
    'Make every consumer **idempotent**: the same message may arrive twice (see the delivery semantics lesson).',
    'Keep messages small: put a reference (an ID, an S3 key) in them, not a 5 MB file. SQS caps messages at 256 KB.',
    'Set a visibility timeout longer than your slowest job, or the same job will be processed twice in parallel.',
    'Monitor queue depth, age of oldest message, consumer lag and DLQ size from day one.',
  ],
  interview: [
    {
      q: 'Why use a message queue instead of calling the service directly?',
      a: 'It decouples producer and consumer in time, speed and location. The producer returns after the broker stores the message, so a slow or down consumer does not break checkout. Bursts are absorbed by the queue, and I can scale consumers independently. The cost is eventual consistency, extra infrastructure and the need to handle duplicates and ordering.',
    },
    {
      q: 'Explain a work queue vs pub/sub. When do you combine them?',
      a: 'A work queue delivers each message to one of many competing consumers, which spreads load. Pub/sub delivers a copy to every subscriber, which spreads information. In practice I fan out an event through a topic (SNS) to one queue per interested service (SQS), then each service scales its workers off its own queue. That gives independence per service and load sharing inside it.',
    },
    {
      q: 'A queue backlog is growing. What do you do?',
      a: 'First find the cause: producer spike, slow consumers, a poison message blocking, or a downstream outage. Short term, scale consumers and check that retries are not amplifying load. Reject or shed low-priority work, and rate-limit producers (backpressure). Long term, set autoscaling on depth or message age, bound queues, and alert on age so the team notices before users do.',
    },
    {
      q: 'What is a dead-letter queue and how should you operate it?',
      a: 'It is where messages go after exceeding a max retry count, so one poison message cannot block the rest. I alarm on its depth, log why each message failed, and build a redrive path to replay them after fixing the bug. I also set its retention longer than the source queue so evidence does not expire before someone looks.',
    },
  ],
  pitfalls: [
    'Assuming a queue gives “exactly once”: almost all brokers give at-least-once, so duplicates will happen.',
    'Unbounded queues with no alerts: overload turns into hours of invisible delay.',
    'Infinite retries without backoff or a DLQ: one bad message keeps burning CPU and blocks progress.',
    'Using a queue for a request that needs an immediate answer: the user is still waiting.',
  ],
};

/* ───────────────────────── Lesson: Kafka-style logs ───────────────────────── */
const kafkaLogs: Lesson = {
  id: 'sd-kafka-logs',
  title: 'Kafka-Style Logs: Topics, Partitions & Offsets',
  minutes: 14,
  level: 'Intermediate',
  summary: 'A log keeps every message in order and lets many readers walk through it at their own pace, and even walk back.',
  bigIdea: 'Kafka is a very long diary: writers only add new lines at the end, and each reader keeps a bookmark to show how far they have read.',
  learn: [
    'Why a log is different from a queue that deletes messages',
    'Topics, partitions and how a key picks the partition',
    'Consumer groups and how partitions are shared between consumers',
    'What ordering Kafka really guarantees (only inside a partition)',
    'Offsets, retention and replay, and when to pick RabbitMQ or SQS instead',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'prod', kind: 'app', x: 80, y: 225, label: 'Producer', sub: 'orders service', info: 'Appends events to the topic. The message key (e.g. user id) decides the partition.' },
      { id: 'p0', kind: 'queue', x: 300, y: 100, label: 'Partition 0', sub: 'orders', info: 'An append-only log file on a broker. Offsets 0, 1, 2… never change.' },
      { id: 'p1', kind: 'queue', x: 300, y: 225, label: 'Partition 1', sub: 'orders', info: 'Another independent log. Ordering is only guaranteed inside one partition.' },
      { id: 'p2', kind: 'queue', x: 300, y: 350, label: 'Partition 2', sub: 'orders', info: 'Partitions spread over brokers so write and read load is shared.' },
      { id: 'c1', kind: 'server', x: 540, y: 100, label: 'Consumer 1', sub: 'group: billing', info: 'Reads partitions 0 and 1. Remembers its position (offset) for each.' },
      { id: 'c2', kind: 'server', x: 540, y: 225, label: 'Consumer 2', sub: 'group: billing', info: 'Reads partition 2. Within a group, one partition goes to only one consumer.' },
      { id: 'b1', kind: 'server', x: 700, y: 350, label: 'Analytics', sub: 'group: analytics', info: 'A different group. It reads everything independently and can rewind.' },
    ],
    links: [
      { from: 'prod', to: 'p0', label: 'key hash' },
      { from: 'prod', to: 'p1' },
      { from: 'prod', to: 'p2' },
      { from: 'p0', to: 'c1' },
      { from: 'p1', to: 'c1' },
      { from: 'p2', to: 'c2' },
      { from: 'p2', to: 'b1', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Why log',
      tag: 'problem',
      title: 'A queue forgets. Sometimes you need to remember.',
      body:
        'In a classic queue, once a worker reads a message it is **gone**. But what if a new service launches next month and needs last week’s orders? Or you ship a bug and must **re-run** yesterday’s events? A **log** never deletes on read. It keeps messages, so anybody can read them, again and again.',
      analogy: 'A queue is a pile of sticky notes you throw away after reading. A log is a diary on a shelf: anyone can read it from any page.',
      deeper:
        'Apache Kafka (created at LinkedIn, open-sourced 2011) is a distributed, replicated **commit log**. LinkedIn moved well over a trillion messages a day through it. Alternatives with the same model: Apache Pulsar, Redpanda, Amazon Kinesis, Azure Event Hubs.\n\nThe reader’s position is just a number, so reading is cheap, and removing old data is a separate decision (retention).',
      scene: {
        active: ['prod', 'p0'],
        hide: ['p1', 'p2', 'c1', 'c2', 'b1'],
        notes: [{ at: 'p0', text: 'Read ≠ delete', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Log',
      tag: 'concept',
      title: 'Append only, numbered forever',
      body:
        'A Kafka **topic** is a named stream like `orders`. Producers only **append** to the end. Each message gets a number called its **offset**: 0, 1, 2, 3… Offsets never change and nothing is edited in the middle. Writing to the end of a file is very fast, so one broker handles hundreds of thousands of messages per second.',
      analogy: 'Each line in the diary has a line number. New entries go on the last line, and old lines are never rewritten.',
      deeper:
        'Kafka writes sequentially to disk segment files and relies on the OS page cache and zero-copy `sendfile`, which is why it is fast even on spinning disks. A single partition can sustain tens of MB/s, and a well-tuned cluster passes millions of messages per second.\n\nMessages are immutable. “Updating” a record means appending a new one (log compaction can later keep just the newest per key).',
      scene: {
        active: ['prod', 'p0'],
        hide: ['p1', 'p2', 'c1', 'c2', 'b1'],
        hot: ['prod-p0'],
        packets: [
          { path: ['prod', 'p0'], label: 'append', tone: 'data' },
          { path: ['prod', 'p0'], label: 'append', tone: 'data', delay: 0.8 },
        ],
        tables: [{ title: 'Partition 0 log', cols: ['Offset', 'Message'], rows: [['0', 'order 11 created'], ['1', 'order 12 created'], ['2', 'order 11 paid'], ['3', 'order 13 created']], hi: [3], corner: 'br' }],
      },
    },
    {
      label: 'Partitions',
      tag: 'concept',
      title: 'Split the log to go faster',
      body:
        'One log on one machine has limits. So a topic is cut into **partitions**: several independent logs spread over many brokers. The producer picks a partition by hashing the **key**. All messages with key `user-7` land in the same partition. More partitions means more parallel reading and writing.',
      analogy: 'A busy supermarket opens several checkout lanes. Each lane is its own line, and your membership number decides which lane you always use.',
      deeper:
        '`partition = hash(key) mod numPartitions`. With no key, Kafka spreads messages round-robin (sticky batches).\n\nEach partition has one **leader** broker and typically 2 **follower** replicas (replication factor 3). Writes go to the leader, and followers in the in-sync replica set (ISR) copy them. Adding partitions later changes the hash mapping, so plan the count up front (a common start: 6 to 50 per topic).',
      scene: {
        active: ['prod', 'p0', 'p1', 'p2'],
        hide: ['c1', 'c2', 'b1'],
        hot: ['prod-p0', 'prod-p1', 'prod-p2'],
        packets: [
          { path: ['prod', 'p0'], label: 'key=user-3', tone: 'data' },
          { path: ['prod', 'p1'], label: 'key=user-7', tone: 'data', delay: 0.5 },
          { path: ['prod', 'p2'], label: 'key=user-9', tone: 'data', delay: 1.0 },
          { path: ['prod', 'p1'], label: 'key=user-7', tone: 'data', delay: 1.6 },
        ],
        notes: [{ at: 'p1', text: 'user-7 always here', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Ordering',
      tag: 'tradeoff',
      title: 'Order is promised only inside one partition',
      body:
        'Inside a partition, messages are read in the exact order written. Across partitions, there is **no global order**. So if “order 11 created” must be seen before “order 11 paid”, give both the same key. They then share a partition. Want one total order for everything? Use one partition, but you lose parallel speed.',
      analogy: 'Within one checkout lane, people are served in line order. Between two lanes, nobody can say who was served first.',
      deeper:
        'Ordering guarantee = per partition, per producer session. To keep order with retries, enable the idempotent producer (`enable.idempotence=true`, default in Kafka 3+), which stops retries from reordering or duplicating.\n\nBeware **hot partitions**: if one key (a celebrity user) sends 100x the traffic, one partition and one consumer take the whole load. Throughput and ordering pull in opposite directions.',
      callout: { kind: 'key', text: 'Pick the key so that events that must stay in order share it (order id, account id).' },
      scene: {
        active: ['p1'],
        hide: ['c1', 'c2', 'b1'],
        tables: [
          { title: 'Partition 1 (user-7)', cols: ['Offset', 'Event'], rows: [['0', 'cart created'], ['1', 'item added'], ['2', 'paid']], hi: [0, 1, 2], corner: 'tr' },
          { title: 'Partition 2 (user-9)', cols: ['Offset', 'Event'], rows: [['0', 'cart created'], ['1', 'paid']], corner: 'br' },
        ],
        notes: [{ at: 'p1', text: 'Strict order here', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Groups',
      tag: 'technique',
      title: 'Consumer groups: share the work, keep the news',
      body:
        'Consumers join a **consumer group**. Kafka gives each partition to **one** consumer in the group, so they split the work like a work queue. A different group gets its own full copy of the stream, like pub/sub. Billing and analytics can both read all orders without disturbing each other.',
      analogy: 'Two classes read the same book. Inside each class, the chapters are divided among students. Neither class affects the other.',
      deeper:
        'Max parallelism inside a group = number of partitions. A 3-partition topic with 5 consumers leaves 2 idle. When a consumer joins or dies, the group **rebalances** and partitions are reassigned (cooperative rebalancing in newer clients avoids stop-the-world pauses).\n\nGroups are tracked by `group.id`. Consumers heartbeat to the group coordinator broker; missing `session.timeout.ms` (default 45 s in recent versions) triggers a rebalance.',
      scene: {
        active: ['c1', 'c2', 'b1'],
        hot: ['p0-c1', 'p1-c1', 'p2-c2', 'p2-b1'],
        packets: [
          { path: ['p0', 'c1'], label: 'read', tone: 'data' },
          { path: ['p1', 'c1'], label: 'read', tone: 'data', delay: 0.4 },
          { path: ['p2', 'c2'], label: 'read', tone: 'data', delay: 0.8 },
          { path: ['p2', 'b1'], label: 'own copy', tone: 'ctrl', delay: 1.2 },
        ],
        notes: [{ at: 'c1', text: 'billing: 2 partitions', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Offsets',
      tag: 'technique',
      title: 'Bookmarks, retention and replay',
      body:
        'Each group saves a **bookmark** (committed offset) per partition: “I have read up to 41.” If a consumer crashes, another resumes from the bookmark. Kafka deletes old data only by **retention** (for example 7 days), not on read. So you can move the bookmark back to 0 and **replay** history to fix a bug or fill a new database.',
      analogy: 'Your bookmark shows where you stopped. Moving it back to page one lets you reread the whole diary.',
      deeper:
        'Offsets are stored in an internal topic `__consumer_offsets`. Retention is by time (`retention.ms`, default 7 days) or size (`retention.bytes`), or `compact` to keep the latest value per key forever. Tiered storage (Kafka 3.6+, Pulsar’s BookKeeper offload) pushes cold data to S3 so retention can be months.\n\nReplay command: `kafka-consumer-groups --reset-offsets --to-earliest`. Consumer **lag** (latest offset minus committed offset) is the key health metric.',
      callout: { kind: 'tip', text: 'Commit the offset after processing, not before: committing first can lose messages if you crash.' },
      scene: {
        active: ['b1', 'p2'],
        hide: ['c1', 'c2'],
        hot: ['p2-b1'],
        packets: [{ path: ['b1', 'p2'], label: 'seek offset 0', tone: 'ctrl' }, { path: ['p2', 'b1'], label: 'replay!', tone: 'data', delay: 1.3 }],
        tables: [{ title: 'Analytics bookmarks', cols: ['Partition', 'Committed', 'Latest'], rows: [['0', '9,812', '9,815'], ['1', '9,402', '9,410'], ['2', '9,120 → 0', '9,130']], hi: [2], corner: 'tr' }],
      },
    },
    {
      label: 'Kafka vs…',
      tag: 'tradeoff',
      title: 'Kafka, RabbitMQ or SQS?',
      body:
        'Pick by job. **Kafka** is for huge streams, many readers, replay and strict per-key order. **RabbitMQ** is for smart routing, per-message acks, priorities and task queues with low latency. **SQS** is a fully managed queue: zero servers, easy scaling, but no replay. Many companies use two of them together.',
      analogy: 'Kafka is a library of books anyone can reread. RabbitMQ is a post office with clever sorting. SQS is a mailbox someone else maintains.',
      deeper:
        'Rules of thumb:\n\n- **Kafka / Pulsar / Kinesis**: event streaming, event sourcing, change-data-capture (CDC), analytics pipelines, replay. Long-lived, high throughput (100k+ msg/s per topic).\n- **RabbitMQ (AMQP)**: complex routing (exchanges), per-message TTL and priorities, RPC-style jobs. Messages are removed once acked.\n- **SQS**: simplest job queue. Standard queues are at-least-once, unordered, nearly unlimited throughput. FIFO queues give order and dedup (300 msg/s, or 3,000 with batching, per API action, per queue; higher with high-throughput mode).',
      scene: {
        active: ['prod', 'p0', 'p1', 'p2', 'c1', 'c2', 'b1'],
        tables: [{ title: 'Quick compare', cols: ['', 'Kafka', 'RabbitMQ', 'SQS'], rows: [['Replay', 'Yes', 'No', 'No'], ['Order', 'Per partition', 'Per queue', 'FIFO only'], ['Ops', 'Heavy', 'Medium', 'None'], ['Best for', 'Streams', 'Routing', 'Jobs']], corner: 'br' }],
      },
    },
  ],
  devNotes: [
    'Choose the partition key deliberately: it controls ordering and load spread. Avoid keys with a few huge values.',
    'Start with enough partitions for your target consumer parallelism; increasing later can break per-key ordering.',
    'Alert on **consumer lag** and rebalance frequency, not only on broker CPU.',
    'Use a schema registry (Avro or Protobuf) so producers and consumers can evolve messages safely.',
    'Set retention to match how far back you might need to replay, and remember storage cost grows with it.',
  ],
  interview: [
    {
      q: 'What ordering guarantee does Kafka give?',
      a: 'Messages are totally ordered within a single partition and consumers read them in that order. There is no ordering across partitions. To keep related events in order I give them the same key so they hash to the same partition, and I enable the idempotent producer so retries cannot reorder. Strict global order requires a single partition, which limits throughput to one consumer in a group.',
    },
    {
      q: 'How do consumer groups work and what limits parallelism?',
      a: 'Within a group each partition is assigned to exactly one consumer, so the group shares the work. Different groups each receive the whole stream independently. Parallelism is capped by the partition count: extra consumers sit idle. When members join or fail the group rebalances, which briefly pauses consumption, so I tune session timeouts and use cooperative rebalancing.',
    },
    {
      q: 'When would you pick RabbitMQ or SQS over Kafka?',
      a: 'For plain background jobs where each task is done once and I do not need replay, SQS is simplest because it is fully managed and scales automatically. RabbitMQ fits when I need flexible routing, priorities, per-message TTL or request/reply patterns at low latency. I pick Kafka when I need high throughput, multiple independent consumers, long retention, replay, or event sourcing and stream processing.',
    },
    {
      q: 'A downstream bug corrupted data for the last two days. How does a log help?',
      a: 'I fix the consumer, then reset its group offsets to a timestamp before the bug (or deploy a new group reading from earliest) and let it reprocess. This only works if retention covers the window and the consumer is idempotent, so replays do not double-apply effects. A traditional queue could not do this because messages were deleted after consumption.',
    },
  ],
  pitfalls: [
    'Expecting global ordering across partitions: only per-partition order is guaranteed.',
    'Using more consumers than partitions and wondering why some do nothing.',
    'Committing offsets before processing, which loses messages on a crash.',
    'Picking a low-cardinality key (such as country) that creates hot partitions.',
  ],
};

/* ───────────────────────── Lesson: Delivery semantics, outbox, events ───────────────────────── */
const deliverySemantics: Lesson = {
  id: 'sd-delivery-events',
  title: 'Delivery Semantics, Outbox & Event Sourcing',
  minutes: 15,
  level: 'Intermediate',
  summary: 'Networks lose messages and machines crash mid-job. Learn how to get safe results anyway, with idempotency, the outbox, and events as the source of truth.',
  bigIdea: 'You cannot stop the postman losing letters or delivering twice, so you write the letter so that reading it twice does no harm.',
  learn: [
    'At-most-once, at-least-once and “exactly-once” in plain words',
    'How to make consumers idempotent so duplicates are harmless',
    'The dual-write problem and the transactional outbox pattern',
    'What event-driven architecture buys you and costs you',
    'Event sourcing and CQRS in simple terms',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'svc', label: 'Order Svc', kind: 'app' },
      { id: 'db', label: 'Database', kind: 'db' },
      { id: 'rel', label: 'Outbox relay', kind: 'process' },
      { id: 'brk', label: 'Broker', kind: 'queue' },
      { id: 'con', label: 'Consumer', kind: 'server' },
    ],
    messages: [
      { from: 'svc', to: 'db', label: 'TX: INSERT order + outbox row', tone: 'req', detail: 'one local transaction' },
      { from: 'db', to: 'svc', label: 'COMMIT ok', tone: 'ok' },
      { from: 'rel', to: 'db', label: 'poll outbox (or read the WAL)', tone: 'ctrl', detail: 'unsent rows' },
      { from: 'rel', to: 'brk', label: 'publish OrderPlaced #42', tone: 'data' },
      { from: 'brk', to: 'rel', label: 'ack', tone: 'res', lost: true, detail: 'ack lost on the network' },
      { from: 'rel', to: 'brk', label: 'retry publish #42', tone: 'data', detail: 'duplicate possible' },
      { from: 'brk', to: 'con', label: 'deliver #42', tone: 'data' },
      { from: 'brk', to: 'con', label: 'Consumer crashes before ack', tone: 'bad', note: true },
      { from: 'brk', to: 'con', label: 'redeliver #42 (at-least-once)', tone: 'data' },
      { from: 'brk', to: 'con', label: 'Dedupe table: #42 done → skip effect', tone: 'ok', note: true },
      { from: 'con', to: 'brk', label: 'ack', tone: 'res' },
    ],
  },
  steps: [
    {
      label: 'Failures',
      tag: 'problem',
      title: 'The network lies, machines crash',
      body:
        'A sender cannot tell the difference between “message lost”, “receiver crashed” and “reply lost”. So it must choose: **send once and hope** (at-most-once), or **keep retrying until sure** (at-least-once). Retrying means the receiver may see the same message twice. This is the core puzzle of messaging.',
      analogy: 'You text “Are you coming?” and get no answer. Was your text lost, or did they reply and the reply got lost? Sending again risks annoying them twice.',
      deeper:
        'The classic result is the **Two Generals problem**: no protocol over an unreliable link can give both sides certainty. The three semantics:\n\n- **At-most-once**: never retry. No duplicates but possible loss. Fine for metrics, logs, UDP-style telemetry.\n- **At-least-once**: retry until acked. No loss, possible duplicates. The default of SQS standard, RabbitMQ with acks, Kafka consumers.\n- **Exactly-once**: the effect happens once. Achievable only as at-least-once **plus** deduplication.',
      scene: { upTo: 0 },
    },
    {
      label: 'Outbox',
      tag: 'technique',
      title: 'Save and announce in one safe step',
      body:
        'The service must save an order to its database **and** tell the world “order placed”. Doing both separately is risky: crash between them and the data and the message disagree. The **outbox pattern** writes the order and the message into the **same database transaction**. A helper later reads the outbox and publishes.',
      analogy: 'You write the letter and drop it in the outgoing tray in the same motion. The mail clerk collects from the tray later and cannot forget it.',
      deeper:
        'This fixes the **dual-write problem**: database and broker cannot share one transaction (no distributed commit between them). The outbox is a table (`id, topic, payload, sent_at`) written in the business transaction.\n\nA **relay** then ships rows to the broker: by polling every few hundred ms, or by log-based change-data-capture (CDC) with Debezium reading the database’s write-ahead log (WAL). The relay may publish twice after a crash, so the pattern still yields at-least-once.',
      callout: { kind: 'key', text: 'Outbox makes “state change” and “event published” atomic by using only one database.' },
      scene: { upTo: 3, hi: [0, 1, 2, 3] },
    },
    {
      label: 'At-least-once',
      tag: 'concept',
      title: 'The lost ack and the safe retry',
      body:
        'The relay publishes, but the broker’s “ack” gets lost. The relay cannot know if the broker has it, so it **retries**. Now the broker may hold the message twice. We chose to risk a duplicate over a loss, because duplicates can be cleaned up while a lost message is gone forever.',
      analogy: 'Better to send the invitation twice than to risk your friend never getting it.',
      deeper:
        'At-least-once is the practical default for anything that matters: payments, orders, inventory. It moves the problem from “did we lose it?” (hard to detect) to “did we see it twice?” (easy to detect with an ID).\n\nKafka’s idempotent producer assigns a producer id and sequence number so the broker drops its own retry duplicates. That fixes producer-to-broker duplicates, but not duplicates created by a consumer that re-reads after a crash.',
      scene: { upTo: 5, hi: [3, 4, 5] },
    },
    {
      label: 'Redelivery',
      tag: 'example',
      title: 'The consumer crashes mid-job',
      body:
        'The consumer gets message #42, charges the customer’s card… and crashes **before** saying “done”. The broker never got the ack, so after the timeout it delivers #42 **again**. Without care the customer is charged twice. This is why “at-least-once” is only safe if the consumer is built for repeats.',
      analogy: 'A cashier rings up your item, the till freezes before printing a receipt, and the next cashier rings it up again.',
      deeper:
        'Timeline: `receive → effect → ack`. A crash after the effect but before the ack always yields redelivery. Acking **before** the effect flips this to at-most-once, since a crash then loses the work.\n\nYou cannot make “effect + ack” atomic across a database and a broker. So the consumer must make the effect **safe to repeat**.',
      callout: { kind: 'warn', text: 'Acknowledging before processing trades duplicates for lost work. Choose that on purpose, never by accident.' },
      scene: { upTo: 8, hi: [6, 7, 8] },
    },
    {
      label: 'Idempotent',
      tag: 'technique',
      title: 'Idempotent consumers: repeating changes nothing',
      body:
        'An operation is **idempotent** if doing it twice has the same result as once. Give every message a unique ID. Before acting, the consumer checks a table: “seen #42?” If yes, skip the work and just ack. Now duplicates are harmless. “Set balance to 50” is idempotent. “Add 10” is not, unless guarded by an ID.',
      analogy: 'Pressing a lift button ten times is the same as pressing it once. The lift still comes once.',
      deeper:
        'Ways to get idempotency:\n\n- **Dedupe table** with a unique constraint on `message_id`, inserted in the **same transaction** as the effect.\n- **Natural idempotency**: upsert, `SET` instead of `INCREMENT`, delete-if-exists.\n- **Idempotency keys** on APIs: Stripe lets clients send an `Idempotency-Key` header; the server stores the first response and replays it for 24 hours instead of charging again.\n\nKeep dedupe records at least as long as the broker’s maximum redelivery window.',
      scene: { upTo: 10, hi: [9, 10] },
    },
    {
      label: 'Exactly-once?',
      tag: 'tradeoff',
      title: 'What “exactly-once” really means',
      body:
        'Vendors advertise **exactly-once**. It does not mean the network delivers once. It means the **result** looks like once: at-least-once delivery plus deduplication. Kafka transactions can do this inside Kafka (read, process, write, commit offset atomically). Once you touch email or a payment API, you need idempotency yourself.',
      analogy: 'The lift button pressed ten times still brings one lift. What you see is “once”, though ten presses happened.',
      deeper:
        'Kafka’s exactly-once semantics (EOS, since 0.11) = idempotent producer + transactions that atomically write output records and consumer offsets, with `isolation.level=read_committed` for readers. It holds only within Kafka (and Kafka Streams / Flink with compatible sinks).\n\nCosts: extra latency and throughput overhead (often 3 to 20%). For external side effects (sending email, calling Stripe) use idempotency keys, because no broker can un-send an email.',
      callout: { kind: 'tip', text: 'Design rule: at-least-once delivery plus idempotent handling gives you effectively-once results.' },
      scene: { upTo: 10, hi: [3, 5, 8, 9] },
    },
    {
      label: 'Events',
      tag: 'concept',
      title: 'Event-driven architecture',
      body:
        'Instead of services ordering each other around (“send the email!”), they announce **facts** that already happened: “OrderPlaced”. Interested services react on their own. The Order service does not know the Email service exists. New features are added by adding listeners. The price: the flow is now spread out and harder to follow.',
      analogy: 'A town crier announces “The bridge is open!” and shopkeepers each decide what to do. Nobody is commanded.',
      deeper:
        'Name events in past tense (`OrderPlaced`), carry enough data (or an id plus a link) for consumers, and version the schema. Two styles: **event notification** (small, “something happened”) and **event-carried state transfer** (full data, so consumers need no callback).\n\nCosts: eventual consistency, harder debugging (use trace ids and a correlation id across messages), and the risk of accidental cycles between services.',
      scene: { upTo: 10, hi: [3, 6] },
    },
    {
      label: 'ES + CQRS',
      tag: 'technique',
      title: 'Event sourcing and CQRS',
      body:
        'In **event sourcing** you do not store “balance = 70”. You store every event: deposited 100, withdrew 30. The balance is calculated by replaying them. It gives a perfect history and time travel. **CQRS** splits writing from reading: commands change the event log, and separate read models are built from events for fast queries.',
      analogy: 'A bank statement lists every transaction. The balance is a sum you can always recompute. CQRS is keeping one notebook for writing and a neat summary sheet for reading.',
      deeper:
        'Event store = append-only log per aggregate (often Kafka or EventStoreDB). **Snapshots** every N events avoid replaying millions. Read models (Elasticsearch, a SQL view, Redis) are **projections** that can be rebuilt from scratch, so a new query shape just needs a new projection.\n\nTrade-offs: reads lag writes (eventual consistency), event schemas are forever (upcasting), and the learning curve is steep. Use it where audit, history or complex domains matter (finance, orders), not for a simple CRUD admin screen.',
      callout: { kind: 'warn', text: 'Do not adopt event sourcing and CQRS by default. They are powerful but add real complexity.' },
      scene: { upTo: 10, hi: [0, 3] },
    },
  ],
  devNotes: [
    'Put a unique `message_id` or idempotency key on every message and every state-changing API call.',
    'Write the dedupe record in the same database transaction as the business effect.',
    'Use the outbox (or CDC) instead of “save to DB then publish” in application code.',
    'Make consumers tolerate out-of-order and duplicate events; log the event id for tracing.',
    'Version your event schemas from day one: events outlive the code that wrote them.',
  ],
  interview: [
    {
      q: 'Explain at-most-once, at-least-once and exactly-once delivery.',
      a: 'At-most-once never retries, so a message may be lost but never duplicated. At-least-once retries until acknowledged, so nothing is lost but duplicates can occur. Exactly-once cannot be delivered literally over an unreliable network: it is at-least-once delivery combined with idempotent or transactional processing so the effect happens once. I design for at-least-once and make consumers idempotent.',
    },
    {
      q: 'What is the dual-write problem and how does the outbox pattern solve it?',
      a: 'Writing to a database and publishing to a broker are two systems with no shared transaction, so a crash between them leaves state and events inconsistent. With the outbox I insert the event into an outbox table inside the same local transaction as the business change. A relay (poller or Debezium CDC on the WAL) publishes the rows afterwards. It may publish duplicates, so consumers dedupe.',
    },
    {
      q: 'How would you make a payment consumer idempotent?',
      a: 'Each payment message carries a unique id. In one database transaction I insert that id into a processed-messages table with a unique constraint and apply the charge record. If the insert violates the constraint, it is a duplicate and I skip the effect and still ack. For external calls such as Stripe I pass an idempotency key derived from the message id, so retries return the original result.',
    },
    {
      q: 'What are event sourcing and CQRS, and when would you avoid them?',
      a: 'Event sourcing stores state as an append-only sequence of events and derives current state by replay, which gives audit history and rebuildable views. CQRS separates the write model from one or more read models built by projecting events. I use them for domains needing audit and complex history like ledgers, but avoid them for simple CRUD because of eventual consistency, schema evolution and operational complexity.',
    },
  ],
  pitfalls: [
    'Believing a broker’s “exactly-once” label covers side effects like emails and payment calls.',
    'Publishing to the broker from application code right after the commit: a crash in between loses the event.',
    'Dedupe checks outside the effect’s transaction, which leaves a race where both copies pass the check.',
    'Adopting event sourcing for simple CRUD and drowning in projections and migrations.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'sd-messaging',
  num: 5,
  title: 'Async Messaging & Events',
  blurb: 'Queues, pub/sub, Kafka-style logs, delivery guarantees, the outbox pattern and event-driven design.',
  lessons: [queuesPubSub, kafkaLogs, deliverySemantics],
  quiz: [
    {
      q: 'A queue has 3 workers. A message arrives. How many workers process it in a standard work queue?',
      options: ['All three', 'Exactly one', 'None until all are idle', 'Two, for safety'],
      answer: 1,
      explain: 'Work queues use competing consumers: each message goes to a single worker, so the work is shared rather than duplicated. Pub/sub is the pattern where everyone gets a copy.',
    },
    {
      q: 'A message fails 5 times in a row because its data is malformed. What should happen to it?',
      options: ['Retry it forever', 'Delete it silently', 'Move it to a dead-letter queue and alert', 'Block the whole queue'],
      answer: 2,
      explain: 'A DLQ parks poison messages after a max retry count so the rest of the work keeps flowing, and an alert makes sure a human or a repair job looks at them.',
    },
    {
      q: 'You need “order created” to be read before “order paid” for the same order in Kafka. What do you do?',
      options: ['Use a different topic for each', 'Give both events the same key (the order id)', 'Add more partitions', 'Use more consumers'],
      answer: 1,
      explain: 'Kafka guarantees order only inside a partition. The same key hashes to the same partition, so related events stay in order.',
    },
    {
      q: 'A topic has 4 partitions and one consumer group with 6 consumers. What is true?',
      options: ['All 6 consumers share the work equally', 'Only 4 consumers get partitions; 2 sit idle', 'Kafka creates 2 more partitions', 'Each consumer reads all partitions'],
      answer: 1,
      explain: 'Within a group each partition goes to one consumer, so parallelism is capped by the partition count. Extra consumers stay idle until one fails.',
    },
    {
      q: 'Which statement about “exactly-once” is the most accurate?',
      options: ['The network delivers every message exactly one time', 'It is at-least-once delivery plus deduplication or transactions', 'It is the same as at-most-once', 'It needs no consumer changes'],
      answer: 1,
      explain: 'True once-only delivery is impossible over a lossy network. Systems achieve an exactly-once effect by retrying and then deduplicating, or by atomic transactions inside one system.',
    },
    {
      q: 'What problem does the transactional outbox pattern solve?',
      options: ['Messages arriving out of order', 'Saving to the database and publishing an event atomically', 'Consumers being too slow', 'Topic partitions being unbalanced'],
      answer: 1,
      explain: 'A database and a broker cannot share one transaction. The outbox writes the event in the same database transaction as the data, and a relay publishes it later.',
    },
  ],
  terms: {
    DLQ: { full: 'Dead-Letter Queue', desc: 'A side queue where messages that failed too many times are parked for inspection.' },
    SQS: { full: 'Simple Queue Service', desc: 'Amazon’s fully managed message queue service.' },
    SNS: { full: 'Simple Notification Service', desc: 'Amazon’s managed pub/sub topic service, often fanning out to SQS queues.' },
    AMQP: { full: 'Advanced Message Queuing Protocol', desc: 'The open wire protocol used by RabbitMQ for routing messages through exchanges and queues.' },
    CQRS: { full: 'Command Query Responsibility Segregation', desc: 'Separating the model used to change data (commands) from the models used to read it (queries).' },
    CDC: { full: 'Change Data Capture', desc: 'Reading a database’s change log to stream every insert, update and delete as events.' },
    WAL: { full: 'Write-Ahead Log', desc: 'The database’s append-only log of changes, written before the data files are updated.' },
    ISR: { full: 'In-Sync Replicas', desc: 'The set of Kafka follower replicas that are fully caught up with the partition leader.' },
    EOS: { full: 'Exactly-Once Semantics', desc: 'Kafka’s combination of idempotent producers and transactions that makes results appear once.' },
    TTL: { full: 'Time To Live', desc: 'How long a message or record may live before it expires.' },
    CRUD: { full: 'Create, Read, Update, Delete', desc: 'The four basic operations on stored data.' },
  },
};

export default chapter;
