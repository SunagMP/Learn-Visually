import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Scheduling basics ───────────────────────── */
const schedulingBasics: Lesson = {
  id: 'os-scheduling-basics',
  title: 'Why CPU Scheduling Matters',
  minutes: 11,
  level: 'Beginner',
  summary: 'Many programs want the CPU, but each core can run only one at a time. The scheduler decides who goes next, and how we measure whether it chose well.',
  bigIdea: 'CPU scheduling is like a teacher choosing whose turn it is on the only swing in the playground.',
  learn: [
    'Why the OS needs a scheduler at all',
    'What the ready queue is',
    'The difference between CPU-bound and I/O-bound jobs',
    'How we judge a schedule: waiting, turnaround, response, throughput and fairness',
    'Preemptive vs non-preemptive scheduling',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'p1', kind: 'process', x: 90, y: 80, label: 'Game', sub: 'P1', info: 'A process that wants CPU time.' },
      { id: 'p2', kind: 'process', x: 90, y: 200, label: 'Browser', sub: 'P2', info: 'A process that wants CPU time.' },
      { id: 'p3', kind: 'process', x: 90, y: 320, label: 'Backup', sub: 'P3', info: 'A process that wants CPU time.' },
      { id: 'q', kind: 'queue', x: 280, y: 200, label: 'Ready queue', info: 'Processes that could run right now and are waiting for a CPU.' },
      { id: 'sched', kind: 'kernel', x: 460, y: 200, label: 'Scheduler', info: 'Kernel code that picks the next process to run; the dispatcher then switches to it.' },
      { id: 'cpu', kind: 'cpu', x: 660, y: 200, label: 'CPU core', info: 'Runs exactly one process at a time.' },
      { id: 'disk', kind: 'disk', x: 460, y: 360, label: 'Waiting for I/O', sub: 'disk, network', info: 'Processes blocked on I/O sit here; they are not in the ready queue.' },
      { id: 'clock', kind: 'clock', x: 660, y: 70, label: 'Timer', sub: 'interrupt', info: 'A hardware timer that interrupts the CPU so the OS can take it back.' },
    ],
    links: [
      { from: 'p1', to: 'q' },
      { from: 'p2', to: 'q' },
      { from: 'p3', to: 'q' },
      { from: 'q', to: 'sched' },
      { from: 'sched', to: 'cpu' },
      { from: 'cpu', to: 'disk', label: 'I/O request' },
      { from: 'disk', to: 'q', label: 'I/O done', dashed: true },
      { from: 'clock', to: 'cpu', dashed: true },
    ],
  },
  steps: [
    {
      label: 'One swing',
      tag: 'problem',
      title: 'Lots of programs, one CPU core',
      body:
        'Your game, your browser and a backup program all want to run right now. But one CPU **core** can run only one program at a time. Someone must decide who goes first, and for how long. That decision is called **scheduling**, and the part of the OS that does it is the **scheduler**.',
      analogy: 'Imagine a playground with one swing and three kids who all want a go. Without a teacher deciding turns, there would be chaos.',
      deeper:
        'On a machine with *n* cores, at most *n* threads run at once, yet a typical desktop has hundreds of threads and a server thousands. The **CPU scheduler** (short-term scheduler) chooses which runnable thread gets each core, and the **dispatcher** performs the context switch. Linux schedules threads (tasks); Windows also schedules threads. Check `vmstat 1`: the `r` column shows how many are runnable.',
      scene: {
        hide: ['clock', 'disk'],
        active: ['cpu'],
        notes: [{ at: 'cpu', text: 'Only one at\na time!', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Ready queue',
      tag: 'concept',
      title: 'The ready queue: the line for the swing',
      body:
        'Programs that are ready to run wait in the **ready queue**. It is a line of programs that only need the CPU to continue. A program waiting for something else, like a file or a key press, is **not** in this line. It is sleeping until its thing arrives.',
      analogy: 'The ready queue is the line of kids standing by the swing. A kid who went to fetch their jacket isn’t in line until they come back.',
      deeper:
        'Process states: **new → ready → running → waiting (blocked) → ready … → terminated**. The ready queue holds PCBs/tasks in the *ready* state. It need not be FIFO: it can be a priority queue, multiple queues, or (in Linux) a per-CPU tree ordered by virtual runtime. `ps` shows state `R` for running/runnable and `S`/`D` for sleeping; `uptime`’s load average roughly counts runnable (and on Linux uninterruptible) tasks.',
      scene: {
        hide: ['clock', 'disk'],
        active: ['q'],
        hot: ['p1-q', 'p2-q', 'p3-q'],
        packets: [
          { path: ['p1', 'q'], label: 'ready', tone: 'req' },
          { path: ['p2', 'q'], label: 'ready', tone: 'req', delay: 0.4 },
          { path: ['p3', 'q'], label: 'ready', tone: 'req', delay: 0.8 },
        ],
      },
    },
    {
      label: 'Pick & switch',
      tag: 'concept',
      title: 'The scheduler picks, then switches',
      body:
        'The **scheduler** looks at the line and picks one program. Then the OS does a **context switch**: it saves where the old program was and loads the new one’s place. The switch takes a tiny moment, a few millionths of a second. During that moment no useful work happens, so switching too often wastes time.',
      analogy: 'The teacher picks the next kid. Getting the old kid off and the new one on takes a few seconds, and nobody swings during that time.',
      deeper:
        'The **dispatcher** saves the outgoing thread’s registers into its kernel structure, switches stacks (and page tables if another process), then returns to user mode in the new thread. This **dispatch latency** is typically 1–5 µs directly, plus indirect costs (cold caches, TLB misses). Count switches per process with `pidstat -w 1` or `/proc/<pid>/status` (`voluntary_ctxt_switches`, `nonvoluntary_ctxt_switches`).',
      scene: {
        hide: ['clock', 'disk'],
        active: ['sched'],
        hot: ['q-sched', 'sched-cpu'],
        packets: [{ path: ['q', 'sched', 'cpu'], label: 'run P2', tone: 'ctrl' }],
      },
    },
    {
      label: 'CPU vs I/O',
      tag: 'concept',
      title: 'Thinkers and waiters',
      body:
        'Programs come in two moods. **CPU-bound** jobs do lots of thinking, like a video encoder doing maths for minutes. **I/O-bound** jobs mostly wait, like a text editor waiting for your next key. A waiter needs the CPU only for a short burst, then goes back to waiting. Good schedulers let waiters in quickly.',
      analogy: 'Some kids want to swing for ages. Others just want one quick swing, then run off to play tag. Letting the quick ones go first keeps everyone happy.',
      deeper:
        'Programs alternate **CPU bursts** and **I/O bursts**. Measured burst lengths follow a roughly exponential distribution: many short bursts, few long ones. I/O-bound tasks (editors, shells, web servers) have short bursts; CPU-bound tasks (compilers, encoders, ML training) have long ones.\n\nRunning I/O-bound tasks promptly keeps the disks and network busy *and* the UI responsive, which is why most schedulers favour tasks that sleep often.',
      callout: { kind: 'key', text: 'A blocked program leaves the line. It rejoins the ready queue when its I/O finishes.' },
      scene: {
        hide: ['clock'],
        active: ['cpu', 'disk'],
        hot: ['cpu-disk', 'disk-q'],
        packets: [
          { path: ['cpu', 'disk'], label: 'read file', tone: 'data' },
          { path: ['disk', 'q'], label: 'I/O done', tone: 'res', delay: 1.6 },
        ],
      },
    },
    {
      label: 'Time metrics',
      tag: 'concept',
      title: 'How long did you wait?',
      body:
        'To judge a scheduler, we measure time. **Waiting time** is how long a program sat in the line. **Turnaround time** is from arriving to finishing, start to end. **Response time** is how long until it first got a turn. For apps you click on, a quick first response matters most.',
      analogy: 'Waiting time is time spent in the swing line. Turnaround is from joining the line until you go home. Response time is how long until your very first swing.',
      deeper:
        'For each process:\n\n- **Turnaround** = completion time − arrival time\n- **Waiting** = turnaround − CPU burst time (time spent ready but not running)\n- **Response** = first run time − arrival time\n\nSchedulers are often compared by the **average** of each across all processes. Interactive systems also care about the tail (p99 response), not only the mean.',
      scene: {
        hide: ['clock', 'disk'],
        active: ['q'],
        tables: [
          {
            title: 'P2: arrives 1, burst 3',
            cols: ['Measure', 'Value'],
            rows: [
              ['first runs at', '5'],
              ['finishes at', '8'],
              ['response', '5 − 1 = 4'],
              ['turnaround', '8 − 1 = 7'],
              ['waiting', '7 − 3 = 4'],
            ],
            hi: [4],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Throughput',
      tag: 'concept',
      title: 'How much got done, and was it fair?',
      body:
        'Two more scores matter. **Throughput** is how many jobs finish in a set time, say per minute. More is better. **Fairness** means everyone gets a reasonable share and nobody waits forever. We also want **CPU utilisation** high: the CPU should almost never sit idle while someone is waiting.',
      analogy: 'Throughput is how many kids get a swing before break ends. Fairness means the quiet kid at the back gets a turn too.',
      deeper:
        'Typical scheduling goals:\n\n- maximise **CPU utilisation** and **throughput** (jobs/second)\n- minimise **turnaround**, **waiting** and **response** time\n- **fairness**: proportional share, and no **starvation** (indefinite postponement)\n- for real-time tasks: meet **deadlines**\n\nThese conflict: short time slices improve response but cost throughput through extra context switches.',
      scene: {
        hide: ['clock', 'disk'],
        active: ['cpu'],
        tables: [
          {
            title: 'Scheduler report card',
            cols: ['Score', 'Want'],
            rows: [
              ['waiting time', 'low'],
              ['turnaround', 'low'],
              ['response time', 'low'],
              ['throughput', 'high'],
              ['fairness', 'everyone gets a turn'],
            ],
            hi: [3, 4],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Non-preemptive',
      tag: 'concept',
      title: 'Non-preemptive: you swing until you stop',
      body:
        'In **non-preemptive** scheduling, once a program gets the CPU, it keeps it. It only lets go when it finishes or has to wait for something. It is simple, with few switches. But one greedy program could hog the CPU for ages, and everyone else would have to wait.',
      analogy: 'Once you’re on the swing, nobody can make you get off. Great for you. Not so great for the kids in line.',
      deeper:
        'In **non-preemptive** (cooperative) scheduling, decisions happen only when the running task terminates, blocks on I/O, or explicitly yields. Windows 3.x and classic Mac OS (before OS X) were cooperative: one misbehaving app froze the system. Today it survives inside runtimes (JavaScript event loops, cooperative coroutines) and in some embedded systems where simplicity and predictability matter.',
      scene: {
        hide: ['clock', 'disk'],
        active: ['cpu'],
        hot: ['sched-cpu'],
        notes: [
          { at: 'cpu', text: 'Backup keeps the\nCPU for 2 minutes', tone: 'bad', pos: 'bottom' },
          { at: 'q', text: 'Game & browser\nstuck waiting', tone: 'bad', pos: 'top' },
        ],
      },
    },
    {
      label: 'Preemptive',
      tag: 'concept',
      title: 'Preemptive: the timer says “your turn’s up”',
      body:
        'In **preemptive** scheduling, the OS can take the CPU away. A hardware **timer** rings many times a second. Each ring lets the OS check: has this program had enough time? If yes, it goes back in line and someone else gets a turn. Every modern desktop and phone works this way.',
      analogy: 'Now the teacher has a whistle. When it blows, the kid on the swing hops off and goes to the back of the line.',
      deeper:
        'A **timer interrupt** (configured at boot; Linux `CONFIG_HZ` is often 250 or 1000, and tickless kernels program it on demand) traps into the kernel, which may set “need resched” and switch tasks on return. Preemption also happens when a higher-priority task wakes up.\n\nLinux, Windows NT and macOS are fully preemptive, including much of the kernel itself (`CONFIG_PREEMPT`, and PREEMPT_RT merged in 6.12). The cost: shared data now needs locking, because a task can be interrupted anywhere.',
      callout: { kind: 'tip', text: 'Preemption is why a frozen app can’t freeze your whole computer anymore.' },
      scene: {
        hide: ['disk'],
        active: ['clock', 'cpu'],
        hot: ['clock-cpu'],
        packets: [
          { path: ['clock', 'cpu'], label: 'tick!', tone: 'ctrl' },
          { path: ['cpu', 'sched'], label: 'back in line', tone: 'data', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Trade-offs',
      tag: 'tradeoff',
      title: 'No scheduler wins every game',
      body:
        'You can’t make every score perfect at once. Switching often gives quick responses, but wastes time on switches. Running long jobs straight through finishes more work, but makes clicks feel slow. A phone wants snappy touches. A science computer wants the most work done. Each picks different rules.',
      analogy: 'If the teacher blows the whistle every 5 seconds, everyone gets a quick go, but lots of time is lost climbing on and off.',
      deeper:
        'Different systems weight goals differently:\n\n- **Interactive** (desktop, phone): response time, fairness, energy.\n- **Batch / HPC**: throughput and utilisation (e.g. Slurm job schedulers).\n- **Servers**: tail latency under load.\n- **Real-time** (cars, audio): meeting deadlines (`SCHED_FIFO`, `SCHED_DEADLINE`).\n\nThe next lessons compare classic algorithms (FCFS, SJF, round robin, priority) and then real schedulers like Linux EEVDF.',
      scene: {
        active: ['sched', 'clock', 'disk'],
        notes: [
          { at: 'clock', text: 'switch often →\nsnappy, more overhead', tone: 'ctrl', pos: 'left' },
          { at: 'disk', text: 'run long →\nmore work done', tone: 'data', pos: 'right' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- One core runs one program at a time, so the OS must take turns.\n- Ready programs wait in the **ready queue**.\n- Some jobs think a lot (**CPU-bound**), some mostly wait (**I/O-bound**).\n- We score schedules by waiting, turnaround, response, throughput and fairness.\n- **Preemptive** schedulers use a timer to take the CPU back.',
      deeper:
        '- Short-term scheduler picks from ready tasks; the dispatcher context-switches (µs).\n- Burst behaviour: many short CPU bursts; favour I/O-bound tasks for responsiveness.\n- Turnaround = completion − arrival; waiting = turnaround − burst; response = first run − arrival.\n- Non-preemptive: switch only on exit/block/yield. Preemptive: timer interrupts and wake-ups.\n\nTry `vmstat 1`, `pidstat -w 1` and `top` to watch run queues and switches.',
      scene: { active: ['p1', 'p2', 'p3', 'q', 'sched', 'cpu', 'disk', 'clock'] },
    },
  ],
  devNotes: [
    'A load average above your core count (`uptime`, `nproc`) means tasks are queuing for CPU; on Linux it also counts tasks in uninterruptible I/O sleep.',
    'High `nonvoluntary_ctxt_switches` means a thread keeps getting preempted (CPU contention); high voluntary switches mean it blocks a lot (I/O or locks).',
    'In containers, CPU limits are enforced by CFS bandwidth throttling: check `nr_throttled` in `cpu.stat`, as throttling shows up as latency spikes, not high CPU.',
    'Latency-sensitive services care about p99 run-queue delay; measure it with `runqlat` (bcc/bpftrace) or `perf sched`.',
  ],
  interview: [
    {
      q: 'Define turnaround time, waiting time and response time.',
      a: '**Turnaround** is completion time minus arrival time: the total time a job spends in the system. **Waiting** time is the time spent in the ready queue, which equals turnaround minus CPU burst (for a pure CPU job). **Response** time is the delay from arrival until the job first gets the CPU, the metric that matters most for interactive programs.',
    },
    {
      q: 'What is the difference between preemptive and non-preemptive scheduling?',
      a: 'In **non-preemptive** scheduling, a running task keeps the CPU until it finishes, blocks or yields. In **preemptive** scheduling, the OS can forcibly take the CPU away, typically on a timer interrupt or when a higher-priority task becomes ready. Preemption gives responsiveness and protects against CPU hogs, at the cost of more context switches and the need for synchronisation.',
    },
    {
      q: 'Why do schedulers tend to favour I/O-bound processes?',
      a: 'I/O-bound processes use the CPU for short bursts and then block. Running them quickly lets them issue their next I/O request sooner, keeping devices busy in parallel with CPU work, and it makes interactive programs feel responsive. The CPU-bound jobs lose very little, since the I/O-bound ones give the CPU back almost immediately.',
    },
  ],
  pitfalls: [
    'Confusing waiting time with turnaround time: turnaround includes the time the job actually runs.',
    'Assuming high CPU usage is bad. Idle CPU with a non-empty ready queue would be bad; a busy CPU is doing its job.',
    'Thinking a blocked (I/O-waiting) process is in the ready queue. It is not runnable until the I/O completes.',
  ],
};

/* ───────────────────────── Lesson: FCFS & SJF ───────────────────────── */
const fcfsSjf: Lesson = {
  id: 'os-fcfs-sjf',
  title: 'FCFS, SJF & SRTF',
  minutes: 14,
  level: 'Intermediate',
  summary: 'The simplest rule is “first come, first served”. Letting the shortest job go first cuts waiting a lot, but needs a guess and can leave long jobs waiting.',
  bigIdea: 'Scheduling jobs is like a supermarket checkout: if the shopper with a full cart goes first, everyone holding a single carton of milk waits for ages.',
  learn: [
    'How First-Come, First-Served (FCFS) works',
    'What the convoy effect is',
    'How Shortest Job First (SJF) and its preemptive version SRTF work',
    'Why SJF gives the lowest average waiting time',
    'Why SJF needs a guess and can starve long jobs',
  ],
  visual: { type: 'custom', widget: 'SchedulerSim' },
  steps: [
    {
      label: 'Order matters',
      tag: 'problem',
      title: 'Same jobs, different order',
      body:
        'Three jobs arrive at the same moment. A needs 6 units of CPU time, B needs 2, and C needs just 1. The total work is the same in any order: 9 units. But the **waiting time** changes a lot depending on who goes first. Let’s see how.',
      analogy: 'Imagine three shoppers reaching one checkout together. One has a full cart, one has a basket, one has a single milk carton.',
      deeper:
        'Each process here is a single CPU burst with an **arrival time** and a **burst time**. The Gantt chart shows which process holds the CPU over time. With all arrivals at 0, waiting time = start time. Changing only the order changes the average waiting time, even though the makespan (9) and CPU utilisation are identical.',
      scene: {
        algo: 'fcfs',
        procs: [
          { name: 'A', arrival: 0, burst: 6 },
          { name: 'B', arrival: 0, burst: 2 },
          { name: 'C', arrival: 0, burst: 1 },
        ],
      },
    },
    {
      label: 'FCFS',
      tag: 'concept',
      title: 'First come, first served',
      body:
        'The simplest rule is **FCFS**: whoever arrives first runs first, until finished. It is fair in a simple way and easy to build. With our four default jobs, P1 runs from 0 to 5, then P2, then P3, then P4. On average each job waits **5.75** units. Not great!',
      analogy: 'It’s a normal checkout line. You are served in the order you joined, no matter how much you are buying.',
      deeper:
        '**FCFS** is non-preemptive, with the ready queue as a plain FIFO. Default processes P1(0,5), P2(1,3), P3(2,8), P4(3,2):\n\n- Gantt: P1 0–5, P2 5–8, P3 8–16, P4 16–18\n- Waiting: 0, 4, 6, 13 → average **5.75**\n- Turnaround: 5, 7, 14, 15 → average **10.25**\n\nSimple and starvation-free, but average waiting depends heavily on arrival order and is often poor.',
      callout: { kind: 'tip', text: 'Watch P4: it needs only 2 units but waits 13. Try reordering in the widget.' },
      scene: { algo: 'fcfs' },
    },
    {
      label: 'Convoy',
      tag: 'problem',
      title: 'The convoy effect',
      body:
        'Now one big job, Big, arrives first and needs 10 units. Two tiny jobs arrive right after, each needing only 1. With FCFS, the tiny jobs must wait behind Big for about 10 units. This pile-up of small jobs stuck behind a big one is called the **convoy effect**.',
      analogy: 'It’s like a slow truck on a one-lane road. A long line of fast cars builds up behind it, and nobody can pass.',
      deeper:
        'With Big(0,10), S1(1,1), S2(1,1) under FCFS: Big 0–10, S1 10–11, S2 11–12. Waiting = 0, 9, 10 → average **6.33**.\n\nIn a real OS the convoy also wastes devices: I/O-bound tasks queue behind one CPU-bound task, so disks and the network sit idle; then they all finish I/O at once and the CPU idles. This is a key reason FCFS is not used as a general CPU scheduler.',
      callout: { kind: 'warn', text: 'One long job at the front makes every short job behind it wait.' },
      scene: {
        algo: 'fcfs',
        procs: [
          { name: 'Big', arrival: 0, burst: 10 },
          { name: 'S1', arrival: 1, burst: 1 },
          { name: 'S2', arrival: 1, burst: 1 },
        ],
      },
    },
    {
      label: 'SJF',
      tag: 'concept',
      title: 'Shortest job first',
      body:
        '**SJF** means: of the jobs waiting, run the one that needs the least time. Back to A (6), B (2) and C (1). SJF runs C, then B, then A. With FCFS the average wait was about 4.7. With SJF it drops to about **1.3**. Same work, much less waiting!',
      analogy: 'It’s the “a few items only” checkout lane. The person with one milk carton goes first, then the basket, and the full cart last.',
      deeper:
        '**SJF** (non-preemptive) picks the ready process with the smallest next CPU burst; ties broken by arrival (FCFS).\n\nA(0,6), B(0,2), C(0,1):\n\n- FCFS: A 0–6, B 6–8, C 8–9 → waits 0, 6, 8 → avg **4.67**\n- SJF: C 0–1, B 1–3, A 3–9 → waits 3, 1, 0 → avg **1.33**\n\nThe long job waits a little longer; the short jobs wait far less.',
      scene: {
        algo: 'sjf',
        procs: [
          { name: 'A', arrival: 0, burst: 6 },
          { name: 'B', arrival: 0, burst: 2 },
          { name: 'C', arrival: 0, burst: 1 },
        ],
      },
    },
    {
      label: 'SJF default',
      tag: 'example',
      title: 'SJF on our four jobs',
      body:
        'Try SJF on the four default jobs. At time 0 only P1 is here, so it runs to 5. Then P2, P3 and P4 are all waiting. SJF picks the shortest: P4 (2), then P2 (3), then P3 (8). The average wait falls from 5.75 to **4.0**.',
      analogy: 'The first shopper was already at the till before anyone else arrived. After that, the cashier always calls the shopper with the fewest items.',
      deeper:
        'Default procs under non-preemptive SJF:\n\n- Gantt: P1 0–5, P4 5–7, P2 7–10, P3 10–18\n- Waiting: P1 0, P2 6, P3 8, P4 2 → average **4.0**\n- Turnaround: 5, 9, 16, 4 → average **8.5**\n\nNote that P1 runs to completion even though shorter jobs arrive at t = 1 and t = 3: non-preemptive SJF only decides when the CPU is free.',
      scene: { algo: 'sjf' },
    },
    {
      label: 'Optimal',
      tag: 'concept',
      title: 'Why SJF is the champion of waiting',
      body:
        'SJF gives the **lowest possible average waiting time**. Here’s why. When a short job goes before a long one, the short job saves a lot of waiting. The long job loses only a little. Swap any long-before-short pair, and the total waiting always shrinks. So shortest-first is the best order.',
      analogy: 'If a milk-carton shopper goes ahead of a full cart, they save 10 minutes. The cart owner loses just 30 seconds. Everyone’s total waiting goes down.',
      deeper:
        '**Exchange argument**: if a schedule runs a longer job L immediately before a shorter job S, swapping them reduces S’s wait by len(L) and increases L’s wait by len(S) < len(L), so total (and average) waiting drops. Repeating the swap yields sorted order, so SJF is **optimal** for average waiting/turnaround among non-preemptive schedules when all jobs are available together. SRTF extends this optimality to the preemptive case with arrivals.',
      callout: { kind: 'key', text: 'Shortest first always gives the smallest average wait, if you know the lengths.' },
      scene: {
        algo: 'sjf',
        procs: [
          { name: 'Long', arrival: 0, burst: 7 },
          { name: 'Mid', arrival: 0, burst: 4 },
          { name: 'Short', arrival: 0, burst: 2 },
          { name: 'Tiny', arrival: 0, burst: 1 },
        ],
      },
    },
    {
      label: 'SRTF',
      tag: 'concept',
      title: 'SRTF: let a shorter job jump in',
      body:
        'Plain SJF can’t help once Big has started. **SRTF** (shortest remaining time first) can. When a new job arrives with less work left than the running one, it takes over the CPU right away. With Big and two tiny jobs, the tiny ones jump in, and the average wait drops from 6.33 to **1.0**.',
      analogy: 'The cashier pauses the full cart, quickly serves the two milk-carton shoppers, then goes back to the cart.',
      deeper:
        '**SRTF** (preemptive SJF) re-evaluates on every arrival: if a new process’s burst is shorter than the running process’s *remaining* time, preempt.\n\nBig(0,10), S1(1,1), S2(1,1): Big 0–1, S1 1–2, S2 2–3, Big 3–12. Waiting 2, 0, 1 → avg **1.0** (SJF and FCFS both give 6.33).\n\nDefault procs: P1 0–1, P2 1–4, P4 4–6, P1 6–10, P3 10–18 → waits 5, 0, 8, 1 → avg **3.5**.',
      scene: {
        algo: 'srtf',
        procs: [
          { name: 'Big', arrival: 0, burst: 10 },
          { name: 'S1', arrival: 1, burst: 1 },
          { name: 'S2', arrival: 1, burst: 1 },
        ],
      },
    },
    {
      label: 'Guessing',
      tag: 'problem',
      title: 'The catch: who knows how long a job takes?',
      body:
        'SJF needs to know how long each job will run. But the OS can’t see the future! So it **guesses**, using how long the job ran last time. If a program used the CPU for short bursts before, it probably will again. The guess is often good, but never perfect.',
      analogy: 'The cashier can’t see inside bags. So they guess: “This person usually buys just milk, so they’ll be quick.”',
      deeper:
        'Real schedulers predict the next burst with an **exponential moving average**:\n\nτ(n+1) = α · t(n) + (1 − α) · τ(n)\n\nwhere t(n) is the last actual burst and α (often 0.5) weights recent history. With α = 0.5, τ = 10 and an actual burst of 6, the next guess is 8.\n\nBatch systems instead ask users for a time limit (Slurm’s `--time`). Modern general-purpose OSes approximate “short first” indirectly, by favouring tasks that sleep often.',
      scene: { algo: 'srtf' },
    },
    {
      label: 'Starvation',
      tag: 'tradeoff',
      title: 'Long jobs can starve',
      body:
        'There’s another problem. If short jobs keep arriving, SJF keeps picking them. The long job keeps getting pushed back, maybe forever. This is called **starvation**. Here, Long arrives at time 1, but a stream of short jobs keeps cutting in. It doesn’t start until time 8.',
      analogy: 'If milk-carton shoppers keep arriving, the person with the full cart might stand at the till all day and never get served.',
      deeper:
        'With S1(0,2), Long(1,6), S2(2,2), S3(4,2), S4(6,2) under SJF: S1 0–2, S2 2–4, S3 4–6, S4 6–8, Long 8–14. Long waits 7 even though it arrived second; with a never-ending stream it would wait **indefinitely**.\n\nSRTF is even more prone to this. Fixes include **aging** (raising a waiting job’s priority over time), which the next lesson covers, and fair-share schedulers.',
      callout: { kind: 'warn', text: 'Best average is not the same as fair. SJF can starve long jobs.' },
      scene: {
        algo: 'sjf',
        procs: [
          { name: 'S1', arrival: 0, burst: 2 },
          { name: 'Long', arrival: 1, burst: 6 },
          { name: 'S2', arrival: 2, burst: 2 },
          { name: 'S3', arrival: 4, burst: 2 },
          { name: 'S4', arrival: 6, burst: 2 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **FCFS**: first in line goes first. Simple, but short jobs can get stuck.\n- The **convoy effect**: small jobs piling up behind one big job.\n- **SJF**: shortest job first gives the lowest average wait.\n- **SRTF**: a shorter new job can take over the CPU.\n- But both need a guess of job length, and long jobs can starve.',
      deeper:
        '- FCFS: non-preemptive FIFO; default procs avg wait 5.75, turnaround 10.25.\n- Convoy effect: short and I/O-bound jobs stall behind CPU hogs.\n- SJF: optimal average waiting (exchange argument); default procs avg wait 4.0.\n- SRTF: preemptive SJF; default procs avg wait 3.5.\n- Bursts must be predicted (τ = α·t + (1 − α)·τ); risk of starvation without aging.',
      scene: { algo: 'fcfs' },
    },
  ],
  devNotes: [
    'Queues in your own systems behave the same way: a single FIFO job queue lets one slow job block quick ones. Use separate queues or worker pools for long and short jobs.',
    'HTTP/1.1 pipelining, single-threaded workers and DB connection pools all show convoy effects; one slow query can stall everything queued behind it.',
    'If you know task sizes (e.g. batch jobs, file uploads), shortest-first ordering minimises average latency, but add a maximum wait to avoid starving big tasks.',
  ],
  interview: [
    {
      q: 'Compute the average waiting time for P1=24, P2=3, P3=3 (all arrive at 0) under FCFS and SJF.',
      a: '**FCFS** in order P1, P2, P3: waits 0, 24, 27 → average 17. **SJF** runs P2, P3, P1: waits 0, 3, 6 → average 3. The same work finishes at time 30 either way, but putting the long job first makes the two short jobs wait behind it: the convoy effect.',
    },
    {
      q: 'Why is SJF optimal, and why isn’t it used directly in real operating systems?',
      a: 'Swapping any adjacent long-before-short pair lowers total waiting, so sorted order (SJF) minimises average waiting time. But the OS cannot know future burst lengths; it can only predict them, e.g. with exponential averaging. SJF also starves long jobs and ignores priorities and fairness, so real schedulers approximate its benefit by favouring tasks that sleep often instead.',
    },
    {
      q: 'What is the difference between SJF and SRTF?',
      a: 'SJF is non-preemptive: when the CPU becomes free it runs the shortest waiting job to completion. SRTF is preemptive: whenever a new job arrives with a burst shorter than the running job’s remaining time, it preempts. SRTF gives an even lower average waiting time with staggered arrivals, at the cost of more context switches and more starvation risk.',
    },
  ],
  pitfalls: [
    'Computing waiting time as start time when jobs arrive at different times; subtract the arrival time.',
    'Assuming SJF preempts. Plain SJF waits for the running job to finish; only SRTF preempts.',
    'Forgetting that SRTF compares against the running job’s *remaining* time, not its original burst.',
  ],
};

/* ───────────────────────── Lesson: Round robin & priority ───────────────────────── */
const roundRobinPriority: Lesson = {
  id: 'os-round-robin-priority',
  title: 'Round Robin & Priority Scheduling',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Round robin gives everyone a short turn in a circle. Priority scheduling serves important jobs first, and aging stops anyone from waiting forever.',
  bigIdea: 'Round robin is like kids sharing a game console with a kitchen timer: everyone plays for a few minutes, then passes it on.',
  learn: [
    'How round robin (RR) scheduling works',
    'How the time quantum changes everything',
    'How priority scheduling works',
    'What starvation is, and how aging fixes it',
    'How real OSes combine priorities with round robin',
  ],
  visual: { type: 'custom', widget: 'SchedulerSim' },
  steps: [
    {
      label: 'Slow replies',
      tag: 'problem',
      title: 'Waiting for your first turn',
      body:
        'With FCFS, a job may wait a long time before it even **starts**. Look at P4: it arrives at time 3 but doesn’t get the CPU until time 16. If P4 were the app you just clicked, nothing would happen for ages. For people using a computer, a quick **first** response matters most.',
      analogy: 'Imagine waiting for the game console while one kid plays a whole level that takes an hour. You don’t even get to press a button.',
      deeper:
        'Under FCFS with the default processes, response times are 0, 4, 6 and 13 (equal to waiting time, since nothing is preempted). Interactive work needs bounded **response time**, independent of how long other jobs are. SRTF helps only if burst lengths are known. The classic answer for time-sharing systems is **round robin**.',
      scene: { algo: 'fcfs' },
    },
    {
      label: 'RR q=2',
      tag: 'concept',
      title: 'Round robin: everyone gets a short turn',
      body:
        'In **round robin** (RR), each job runs for a small fixed slice of time, called the **time quantum**. Here it is 2 units. When the time is up, the job goes to the back of the line, and the next one runs. Everyone gets a turn quickly, over and over, until all are done.',
      analogy: 'The kitchen timer is set to 2 minutes. When it rings, you pass the controller to the next kid and join the back of the line.',
      deeper:
        '**Round robin** = FCFS + preemption on a timer. The ready queue is circular FIFO. A process runs for at most one **quantum** *q*; if not finished, it is preempted and appended to the tail. Newly arrived processes are usually enqueued before the preempted one.\n\nWith *n* ready processes, no process waits more than (n − 1) · q for its next turn, which bounds response time.',
      callout: { kind: 'key', text: 'Round robin: run for one slice, then back of the line.' },
      scene: { algo: 'rr', quantum: 2 },
    },
    {
      label: 'q = 1',
      tag: 'tradeoff',
      title: 'A tiny slice: quick turns, lots of switching',
      body:
        'What if the slice is just 1 unit? Every job starts almost at once, so responses are super quick. But now the CPU switches jobs all the time. Each switch takes a little time, and in real life that adds up. Too small a slice wastes the CPU on switching.',
      analogy: 'If the timer rings every 10 seconds, everyone gets a go quickly, but half the time is spent passing the controller around.',
      deeper:
        'As q → 0, RR approaches **processor sharing**: each of n processes appears to run on a CPU 1/n as fast. Context-switch overhead becomes a large fraction: if a switch costs 5 µs and q = 50 µs, ~9% of CPU time is overhead; with q = 5 ms it is ~0.1%. Small quanta also hurt cache locality, since each process’s working set gets evicted more often. Count switches in the widget’s Gantt chart.',
      scene: { algo: 'rr', quantum: 1 },
    },
    {
      label: 'q = 4',
      tag: 'tradeoff',
      title: 'A big slice: fewer switches, slower turns',
      body:
        'Now try a slice of 4 units. There are far fewer switches. But each job may wait longer for its first turn. If the slice is bigger than every job, round robin turns into plain FCFS! The trick is to pick a slice that is just right: not too small, not too big.',
      analogy: 'With a 30-minute timer, there’s little passing around, but you could wait an hour for your first go.',
      deeper:
        'As q → ∞, RR degenerates to **FCFS**. A common rule of thumb: choose q so that about **80% of CPU bursts are shorter than q**; then most interactive bursts finish within one slice and never get preempted, while CPU hogs still rotate.\n\nTypical OS slices are 1–100 ms. Linux EEVDF uses a base slice of about 3 ms (`/sys/kernel/debug/sched/base_slice_ns`); Windows client quanta are about 2 clock ticks (~31 ms), longer on servers.',
      scene: { algo: 'rr', quantum: 4 },
    },
    {
      label: 'Just right',
      tag: 'example',
      title: 'Round robin on equal jobs',
      body:
        'Round robin has a surprise. If all jobs are the same length, it can make the **average turnaround** worse! Here three jobs each need 4 units. With FCFS they would finish at 4, 8 and 12. With round robin they take turns, so they all finish near the end. RR is great for quick replies, not for finishing early.',
      analogy: 'If three kids each need 4 minutes to finish a level, taking turns means nobody finishes until nearly 12 minutes. Going one at a time, the first kid is done at 4.',
      deeper:
        'A(0,4), B(0,4), C(0,4), q = 1: completions at 10, 11, 12 → average turnaround **11**, versus FCFS’s 4, 8, 12 → average **8**. RR optimises **response time** and fairness, not turnaround. Its average turnaround is usually worse than SJF’s, and can be worse than FCFS’s when bursts are similar. Try switching the algorithm in the widget to compare.',
      callout: { kind: 'tip', text: 'Round robin wins on quick replies and fairness, not on finishing jobs early.' },
      scene: {
        algo: 'rr',
        quantum: 1,
        procs: [
          { name: 'A', arrival: 0, burst: 4 },
          { name: 'B', arrival: 0, burst: 4 },
          { name: 'C', arrival: 0, burst: 4 },
        ],
      },
    },
    {
      label: 'Priority',
      tag: 'concept',
      title: 'Priority: important jobs first',
      body:
        'Some jobs matter more than others. Moving your mouse matters more than a backup. In **priority scheduling**, each job gets a priority number, and the most important one runs first. Here a **lower number means more important**. P1 is alone at the start, so it runs first. Then P2 (priority 1) goes next, ahead of P4 and P3.',
      analogy: 'Some kids have a gold star. The teacher always calls a gold-star kid to the console first, before the others.',
      deeper:
        'Each process has a priority; the scheduler runs the highest-priority ready process. It can be **non-preemptive** (decide when the CPU frees) or **preemptive** (a higher-priority arrival preempts). SJF is a special case where priority = predicted burst. The widget is non-preemptive: P1 0–5, P2 5–8, P4 8–10, P3 10–18, average wait **4.25**.\n\nConventions differ: in Linux, lower `nice` (−20) = higher priority, but real-time priorities 1–99 are higher-is-better; Windows uses 0–31 where **higher** is more important. Always check which way a system counts.',
      scene: { algo: 'priority' },
    },
    {
      label: 'Starvation',
      tag: 'problem',
      title: 'Starvation: the job that never runs',
      body:
        'Here’s the danger. If important jobs keep arriving, a low-priority job may **never** get a turn. This is called **starvation**. Below, the backup job (priority 5) arrived first, but four important jobs keep cutting in. It runs last. With an endless stream, it would wait forever.',
      analogy: 'If gold-star kids keep arriving, the kid without a star might never touch the console, even after waiting all day.',
      deeper:
        'Starvation (indefinite blocking) occurs whenever higher-priority work is continuously available. Legend has it that when MIT shut down its IBM 7094 in 1973, it found a low-priority job submitted in 1967 that had never run.\n\nA related hazard is **priority inversion**: a high-priority task waits on a lock held by a low-priority task, which is preempted by medium-priority work (the Mars Pathfinder bug, 1997). It is fixed by **priority inheritance**.',
      callout: { kind: 'warn', text: 'Strict priority can make low-priority jobs wait forever.' },
      scene: {
        algo: 'priority',
        procs: [
          { name: 'Backup', arrival: 0, burst: 4, priority: 5 },
          { name: 'H1', arrival: 0, burst: 3, priority: 1 },
          { name: 'H2', arrival: 2, burst: 3, priority: 1 },
          { name: 'H3', arrival: 5, burst: 3, priority: 1 },
          { name: 'H4', arrival: 8, burst: 3, priority: 1 },
        ],
      },
    },
    {
      label: 'Aging',
      tag: 'technique',
      title: 'Aging: the longer you wait, the more you matter',
      body:
        'The fix is called **aging**. The longer a job waits, the more important it becomes. Every little while, the OS bumps up its priority a bit. In the end, even the least important job becomes important enough to run. Nobody waits forever.',
      analogy: 'Each minute a kid waits, the teacher gives them another gold star. Soon even the quietest kid has the most stars and gets the console.',
      deeper:
        '**Aging** gradually increases the effective priority of tasks that wait. For example, raise priority by 1 every 100 ms of waiting; a task at priority 127 would reach 0 within ~13 s. Reset it after it runs.\n\nReal systems: Windows’ balance-set manager boosts threads starved for about 4 seconds to priority 15 for one quantum; MLFQ schedulers periodically boost all tasks to the top queue; fair-share schedulers like Linux CFS/EEVDF avoid starvation by design, since waiting tasks accumulate the right to run.',
      scene: {
        algo: 'priority',
        procs: [
          { name: 'Backup', arrival: 0, burst: 4, priority: 2 },
          { name: 'H1', arrival: 0, burst: 3, priority: 1 },
          { name: 'H2', arrival: 2, burst: 3, priority: 3 },
          { name: 'H3', arrival: 5, burst: 3, priority: 3 },
        ],
      },
    },
    {
      label: 'Combine',
      tag: 'example',
      title: 'Real OSes mix priority and round robin',
      body:
        'Real systems use both ideas together. Jobs are grouped by priority. The most important group always goes first. Inside each group, jobs take turns with round robin. That way, important work is quick, and jobs that matter equally share fairly.',
      analogy: 'Gold-star kids play first, but they still pass the console around with a timer. Then the next group gets their turns the same way.',
      deeper:
        '- **Linux real-time** classes: `SCHED_FIFO` (priority, no time slice) and `SCHED_RR` (priority + round robin among equals, 100 ms default slice, `/proc/sys/kernel/sched_rr_timeslice_ms`). Set with `chrt -r 10 cmd`.\n- **Windows**: 32 priority levels; the highest non-empty level runs, with round robin within a level.\n- **macOS**: Mach priority bands driven by QoS classes.\n\nOrdinary tasks use fair scheduling (next lesson) beneath these real-time levels.',
      scene: { algo: 'rr', quantum: 2, procs: [
        { name: 'P1', arrival: 0, burst: 5, priority: 2 },
        { name: 'P2', arrival: 0, burst: 3, priority: 2 },
        { name: 'P3', arrival: 0, burst: 4, priority: 2 },
      ] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Round robin**: everyone runs for a short slice, then goes to the back.\n- A small slice means quick replies but lots of switching. A huge slice is just FCFS.\n- **Priority** scheduling runs the most important job first.\n- Low-priority jobs can **starve**. **Aging** fixes it.\n- Real OSes use priority groups with round robin inside each.',
      deeper:
        '- RR: preemptive FIFO with quantum q; response ≤ (n − 1)·q; poor average turnaround.\n- Quantum: too small → switch overhead; too large → FCFS. Aim for ~80% of bursts < q.\n- Priority: preemptive or not; SJF is priority by burst; check whether lower or higher means more important.\n- Starvation → aging, periodic boosts or fair-share; priority inversion → priority inheritance.\n- Linux `SCHED_RR`/`SCHED_FIFO`, Windows 32 levels with RR within a level.',
      scene: { algo: 'rr', quantum: 2 },
    },
  ],
  devNotes: [
    'Avoid running app code under real-time policies (`SCHED_FIFO`, Windows Realtime class) unless you truly need it: a busy loop at RT priority can lock up a core and starve system threads.',
    'In your own job queues, strict priority lanes need aging or a max-wait rule; otherwise a flood of urgent work starves the rest.',
    'If a high-priority thread waits on a lock held by a low-priority one, use mutexes with priority inheritance (`PTHREAD_PRIO_INHERIT`) in real-time code.',
    'Lowering priority (`nice`, `ionice`, `start /low`) for background jobs is usually better than raising it for the important ones.',
  ],
  interview: [
    {
      q: 'How does the choice of time quantum affect round robin?',
      a: 'A very small quantum gives excellent response time but spends a large share of CPU on context switches and hurts cache locality. A very large quantum reduces overhead but increases response time, and when it exceeds every burst RR becomes FCFS. A common heuristic is to make about 80% of CPU bursts shorter than the quantum; real OSes use roughly 1–100 ms.',
    },
    {
      q: 'What is starvation and how does aging solve it?',
      a: 'Starvation is when a ready process waits indefinitely because others are always chosen first, for example a low-priority job under strict priority scheduling or a long job under SJF. **Aging** raises a process’s effective priority the longer it waits, so eventually it becomes the most important and runs. Fair-share schedulers avoid starvation structurally.',
    },
    {
      q: 'What is priority inversion?',
      a: 'A high-priority task blocks on a resource held by a low-priority task, while a medium-priority task preempts the low one, so the high-priority task is effectively delayed by the medium one. It famously reset NASA’s Mars Pathfinder in 1997. **Priority inheritance** temporarily raises the lock holder to the waiter’s priority until it releases the lock.',
    },
  ],
  pitfalls: [
    'Assuming round robin always beats FCFS. It improves response time but often worsens average turnaround.',
    'Mixing up priority conventions: Linux nice and many textbooks use lower = more important, Windows uses higher = more important.',
    'Forgetting context-switch cost when choosing a tiny quantum in calculations or real systems.',
  ],
};

/* ───────────────────────── Lesson: Real schedulers ───────────────────────── */
const realSchedulers: Lesson = {
  id: 'os-real-schedulers',
  title: 'Real Schedulers: MLFQ, CFS, EEVDF & Windows',
  minutes: 15,
  level: 'Advanced',
  summary: 'Real operating systems mix the classic ideas: they learn how each task behaves, share the CPU fairly, honour nice values and spread work across many cores.',
  bigIdea: 'A real scheduler is like a theme park manager running several queue lanes, moving people between lanes by how they behave, and opening rides on many tracks at once.',
  learn: [
    'How a multilevel feedback queue learns which tasks are interactive',
    'How Linux CFS shares the CPU fairly using “virtual runtime”',
    'What EEVDF (Linux 6.6+) added on top',
    'How `nice` values and Windows priority classes work',
    'How work is balanced over many cores, and what CPU affinity is',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'q0', kind: 'queue', x: 110, y: 80, label: 'Queue 0', sub: 'top, short slice', info: 'Highest priority; new and interactive tasks.' },
      { id: 'q1', kind: 'queue', x: 110, y: 200, label: 'Queue 1', sub: 'longer slice', info: 'Tasks that used their whole slice in queue 0.' },
      { id: 'q2', kind: 'queue', x: 110, y: 320, label: 'Queue 2', sub: 'long, FCFS', info: 'CPU-bound tasks end up here.' },
      { id: 'sched', kind: 'kernel', x: 320, y: 200, label: 'Scheduler', info: 'Picks the next task for each core.' },
      { id: 'c0', kind: 'cpu', x: 540, y: 80, label: 'Core 0', info: 'Has its own run queue.' },
      { id: 'c1', kind: 'cpu', x: 540, y: 200, label: 'Core 1', info: 'Has its own run queue.' },
      { id: 'c2', kind: 'cpu', x: 540, y: 320, label: 'Core 2', info: 'Has its own run queue.' },
      { id: 'user', kind: 'user', x: 320, y: 370, label: 'You', sub: 'nice / renice', info: 'Users can hint priority with nice values or priority classes.' },
      { id: 'task', kind: 'process', x: 720, y: 320, label: 'Pinned task', sub: 'affinity: core 2', info: 'A process restricted to run only on core 2.' },
    ],
    links: [
      { from: 'q0', to: 'q1', label: 'demote' },
      { from: 'q1', to: 'q2', label: 'demote' },
      { from: 'q0', to: 'sched' },
      { from: 'q1', to: 'sched' },
      { from: 'q2', to: 'sched' },
      { from: 'sched', to: 'c0' },
      { from: 'sched', to: 'c1' },
      { from: 'sched', to: 'c2' },
      { from: 'c0', to: 'c1', dashed: true },
      { from: 'c1', to: 'c2', dashed: true },
      { from: 'user', to: 'sched', dashed: true },
      { from: 'c2', to: 'task' },
    ],
  },
  steps: [
    {
      label: 'Real life',
      tag: 'problem',
      title: 'Real computers are messy',
      body:
        'A real computer runs hundreds of tasks. Some are quick and need fast replies, like typing. Some crunch numbers for hours. And the OS doesn’t know in advance which is which. It also has many cores, not one. The simple rules from before aren’t enough on their own. Real schedulers **combine** them.',
      analogy: 'Imagine running a theme park. Some visitors want one quick ride, others want to ride all day, and you have several tracks running at once.',
      deeper:
        'A general-purpose scheduler must, without knowing burst lengths: give interactive tasks low latency, give batch tasks good throughput, share fairly between users and cgroups, honour priorities, avoid starvation, scale to hundreds of cores, respect cache and NUMA locality, and save energy on hybrid (big.LITTLE / P+E core) CPUs. Every modern design is a set of heuristics balancing these goals.',
      scene: {
        hide: ['task', 'user'],
        active: ['sched'],
        notes: [{ at: 'sched', text: 'Quick or slow?\nI can’t tell yet!', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'MLFQ',
      tag: 'concept',
      title: 'Multilevel feedback queue: lanes that learn',
      body:
        'A **multilevel feedback queue** has several lines, from most to least important. The top line gets short turns. Lower lines get longer turns. The scheduler always serves the top line first. New tasks start at the top, because the OS assumes they might be quick and interactive.',
      analogy: 'The theme park has a fast lane, a normal lane and a slow lane. Everyone starts in the fast lane.',
      deeper:
        'An **MLFQ** has *k* queues with decreasing priority and increasing quantum (e.g. 8 ms, 16 ms, FCFS). Rules (Arpaci-Dusseau, *OSTEP*):\n\n1. Run the highest-priority non-empty queue, RR within a queue.\n2. New tasks enter the top queue.\n\nIt approximates SJF/SRTF **without knowing burst lengths**, by observing behaviour. Variants were used in BSD Unix, Solaris and Windows NT’s dynamic priority scheme.',
      scene: {
        hide: ['task', 'user'],
        active: ['q0', 'q1', 'q2'],
        hot: ['q0-sched'],
        packets: [{ path: ['q0', 'sched', 'c0'], label: 'new task', tone: 'req' }],
      },
    },
    {
      label: 'Feedback',
      tag: 'technique',
      title: 'Use your whole turn? Move down a lane',
      body:
        'Here is the clever part. If a task uses its **whole** turn, it’s probably a long cruncher, so it moves down a lane. If it stops early to wait for a key press, it stays near the top. Every so often, everyone is moved back to the top, so nobody gets stuck at the bottom forever.',
      analogy: 'Visitors who ride all day get moved to the slow lane. Quick visitors stay in the fast lane. Every hour, the park lets everyone back into the fast lane.',
      deeper:
        'Feedback rules:\n\n3. If a task uses up its time **allotment** at a level, demote it (count total time, not per-slice, so tasks can’t game it by yielding just before the quantum expires).\n4. If it gives up the CPU early (blocks on I/O), it keeps its level.\n5. **Priority boost**: every period S, move all tasks to the top queue. This prevents starvation and lets tasks that turned interactive climb back.\n\nTuning (number of queues, quanta, S) is the hard part, the “voodoo constants” problem.',
      callout: { kind: 'key', text: 'MLFQ guesses who is quick by watching how they behave.' },
      scene: {
        hide: ['task', 'user'],
        active: ['q1', 'q2'],
        hot: ['q0-q1', 'q1-q2'],
        packets: [
          { path: ['q0', 'q1'], label: 'used full slice', tone: 'data' },
          { path: ['q1', 'q2'], label: 'again → down', tone: 'data', delay: 1.4 },
        ],
      },
    },
    {
      label: 'CFS',
      tag: 'concept',
      title: 'Linux CFS: share the CPU fairly',
      body:
        'For many years, Linux used the **Completely Fair Scheduler**. Its idea is simple. Every task keeps a score of how much CPU time it has had, called **virtual runtime**. The scheduler always runs the task with the **lowest** score, the one that has had the least. Over time everyone gets a fair share.',
      analogy: 'Each visitor carries a card that counts how many rides they’ve had. The next ride always goes to the person with the fewest rides on their card.',
      deeper:
        '**CFS** (Linux 2.6.23–6.5) models an ideal CPU shared equally. Each task’s **vruntime** grows by actual runtime × (1024 / weight), so higher-weight (lower nice) tasks age more slowly. Runnable tasks sit in a per-CPU **red-black tree** keyed by vruntime; the leftmost node runs next (O(log n)). Sleepers rejoin near the current minimum vruntime, so I/O-bound tasks naturally run soon after waking. Tunables: `sched_latency_ns`, `sched_min_granularity_ns`.',
      scene: {
        hide: ['q0', 'q1', 'q2', 'task', 'user'],
        active: ['sched', 'c1'],
        hot: ['sched-c1'],
        packets: [{ path: ['sched', 'c1'], label: 'run editor', tone: 'ok' }],
        tables: [
          {
            title: 'Run queue by vruntime',
            cols: ['Task', 'vruntime'],
            rows: [
              ['editor', '12 ms'],
              ['browser', '40 ms'],
              ['compiler', '95 ms'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'EEVDF',
      tag: 'concept',
      title: 'EEVDF: fair, and on time',
      body:
        'In 2023, Linux 6.6 replaced CFS with **EEVDF**. It still shares the CPU fairly. But it also gives each task a small **deadline**. Tasks that are owed time and have the nearest deadline go first. Tasks that ask for short turns get earlier deadlines, so quick jobs like audio get served sooner.',
      analogy: 'Each visitor still gets a fair number of rides. But each one also gets a “ride by” time on their ticket, and people with quick, urgent rides get an earlier time.',
      deeper:
        '**EEVDF** (Earliest Eligible Virtual Deadline First; Stoica & Abdel-Wahab, 1995) was merged by Peter Zijlstra in Linux 6.6. Each task has a **lag** (service owed vs received). A task is **eligible** if its lag ≥ 0; among eligible tasks it picks the earliest **virtual deadline** = eligible time + slice / weight. Smaller requested slices → earlier deadlines → lower latency, without needing CFS’s wake-up heuristics. Linux 6.12 also added **sched_ext**, letting BPF programs implement whole scheduling policies.',
      callout: { kind: 'tip', text: 'Check your kernel with `uname -r`. 6.6 or newer uses EEVDF.' },
      scene: {
        hide: ['q0', 'q1', 'q2', 'task', 'user'],
        active: ['sched', 'c0', 'c1', 'c2'],
        hot: ['sched-c0', 'sched-c1', 'sched-c2'],
        tables: [
          {
            title: 'EEVDF pick',
            cols: ['Task', 'Owed?', 'Deadline'],
            rows: [
              ['audio', 'yes', '3 ms'],
              ['browser', 'yes', '8 ms'],
              ['compiler', 'no', '—'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'nice',
      tag: 'technique',
      title: 'Be nice: giving tasks a bigger or smaller share',
      body:
        'You can tell Linux how important a task is with a **nice value**. It goes from −20 (least nice, gets the most CPU) to 19 (very nice, lets others go first). The normal value is 0. Each step changes a task’s share by about 10%. So a backup at nice 19 barely slows down your game.',
      analogy: 'A “nice” visitor lets others go ahead in the queue. The nicer you are, the fewer rides you get when the park is busy.',
      deeper:
        'Nice maps to a **weight**: nice 0 = 1024, and each step is ×1.25 (nice 1 ≈ 820, nice −1 ≈ 1277). Two tasks at nice 0 and 5 split the CPU about 75/25. Only root can lower nice below 0.\n\n- Start: `nice -n 10 ./backup.sh`\n- Change: `renice -n 5 -p 1234`\n- View: `top`/`htop` (NI column), `ps -o pid,ni,cmd`\n\nNice only matters under contention; an idle CPU still runs a nice-19 task at full speed. For I/O priority use `ionice -c3`.',
      scene: {
        hide: ['q0', 'q1', 'q2', 'task'],
        active: ['user', 'sched'],
        hot: ['user-sched'],
        packets: [{ path: ['user', 'sched'], label: 'renice +10', tone: 'ctrl' }],
        tables: [
          {
            title: 'nice → CPU share (vs nice 0)',
            cols: ['nice', 'weight'],
            rows: [
              ['−20', '88761'],
              ['−5', '3121'],
              ['0', '1024'],
              ['5', '335'],
              ['19', '15'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Windows',
      tag: 'example',
      title: 'Windows and macOS do it their way',
      body:
        'Windows gives each thread a priority from 0 to 31, and **higher means more important**. Programs pick a **priority class**, like Normal or High. Windows also gives a small boost to the app you’re using, and to threads that just finished waiting. macOS asks apps to label work by type, like “user is waiting” or “background”.',
      analogy: 'Windows hands out ticket colours: gold, silver, normal, and so on. The ride you are standing at right now gets an extra quick boost.',
      deeper:
        '**Windows** uses 32 levels: 1–15 dynamic (normal), 16–31 real-time, 0 for the zero-page thread. Process **priority classes**: Idle (4), Below Normal (6), Normal (8), Above Normal (10), High (13), Realtime (24) are base priorities; thread priorities adjust ±2. Boosts follow I/O completion, GUI input and foreground status; starving threads get boosted. Set via Task Manager → Details → Set priority, or `start /high app.exe`.\n\n**macOS** uses **QoS classes** (user-interactive, user-initiated, utility, background), which also steer work to P-cores or E-cores.',
      scene: {
        hide: ['q0', 'q1', 'q2', 'task'],
        active: ['sched', 'user'],
        tables: [
          {
            title: 'Windows priority classes',
            cols: ['Class', 'Base'],
            rows: [
              ['Idle', '4'],
              ['Below normal', '6'],
              ['Normal', '8'],
              ['Above normal', '10'],
              ['High', '13'],
              ['Realtime', '24'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Many cores',
      tag: 'concept',
      title: 'Many cores: keeping every track busy',
      body:
        'With many cores, each core keeps its **own** line of tasks. That’s faster than one big shared line. But lines can get uneven: one core is swamped while another is idle. So the scheduler regularly moves tasks from busy cores to quiet ones. This is called **load balancing**.',
      analogy: 'Each ride track has its own queue. If one queue gets long and another is empty, staff walk some visitors over to the empty one.',
      deeper:
        'Linux keeps a **per-CPU run queue** to avoid a global lock. Periodic and idle-time **load balancing** walks the **scheduling domains** hierarchy (SMT siblings → cores sharing a cache → NUMA nodes), pulling tasks from busier groups. An idle CPU also tries **newidle balancing** before sleeping.\n\nMigration has a cost: the task loses its warm L1/L2 cache, and across NUMA nodes its memory becomes remote. So balancing is cheaper and more frequent within a cache domain than across sockets. Watch with `mpstat -P ALL 1`.',
      scene: {
        hide: ['q0', 'q1', 'q2', 'task', 'user'],
        active: ['c0', 'c1'],
        hot: ['c0-c1'],
        packets: [{ path: ['c0', 'c1'], label: 'migrate task', tone: 'data' }],
        notes: [
          { at: 'c0', text: '5 tasks waiting', tone: 'bad', pos: 'right' },
          { at: 'c1', text: 'idle', tone: 'ok', pos: 'right' },
        ],
      },
    },
    {
      label: 'Affinity',
      tag: 'technique',
      title: 'CPU affinity: always use the same track',
      body:
        'Sometimes you want a task to stay on certain cores. This is called **CPU affinity**. A task that stays on one core finds its recent data still waiting in that core’s **cache** (its tiny, fast memory). On Linux, `taskset` sets affinity. In Windows Task Manager, right-click a process and choose **Set affinity**.',
      analogy: 'It’s like a visitor who always rides the same track. Their bag is still in the locker there, so they don’t have to fetch it again.',
      deeper:
        '**Soft affinity**: the scheduler prefers the last CPU anyway (cache-hot). **Hard affinity**: a CPU mask the task may run on.\n\n- Linux: `taskset -c 2 ./app`, `taskset -cp 0-3 <pid>`, `sched_setaffinity()`; `numactl --cpunodebind=0 --membind=0` for NUMA; cgroup `cpuset`; `isolcpus`/`nohz_full` to dedicate cores.\n- Windows: Task Manager → Details → Set affinity, `start /affinity 4 app.exe`, `SetThreadAffinityMask`.\n\nUseful for latency-critical work (trading, DPDK, audio). Over-pinning can leave cores idle while pinned tasks queue.',
      callout: { kind: 'warn', text: 'Pinning tasks by hand can backfire: the scheduler usually balances better.' },
      scene: {
        hide: ['q0', 'q1', 'q2', 'user'],
        active: ['task', 'c2'],
        hot: ['c2-task'],
        dim: ['c0', 'c1'],
        packets: [{ path: ['sched', 'c2', 'task'], label: 'run on core 2', tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **MLFQ**: several lanes. Tasks that use their whole turn move down. Everyone is boosted back up now and then.\n- **CFS**: run the task that has had the least CPU so far.\n- **EEVDF** (Linux 6.6+): fair shares plus deadlines for quick replies.\n- `nice` (−20 to 19) and Windows priority classes set a task’s share.\n- Many cores: load balancing and CPU affinity.',
      deeper:
        '- MLFQ approximates SRTF by observing behaviour; allotment accounting and periodic boosts prevent gaming and starvation.\n- CFS: weighted vruntime in a per-CPU red-black tree (2.6.23–6.5).\n- EEVDF: lag-based eligibility + earliest virtual deadline; sched_ext (6.12) for BPF policies.\n- nice weights ×1.25 per step; Windows 32 levels, classes Idle…Realtime, dynamic boosts; macOS QoS.\n- Per-CPU run queues, scheduling-domain load balancing, soft/hard affinity, NUMA awareness.',
      scene: { active: ['q0', 'q1', 'q2', 'sched', 'c0', 'c1', 'c2', 'user', 'task'] },
    },
  ],
  devNotes: [
    'Run batch jobs with `nice -n 19 ionice -c3` (Linux) or `start /low` (Windows) so they never hurt interactive or production traffic.',
    'In Kubernetes, CPU *requests* map to cgroup weights (fair share) while *limits* map to CFS bandwidth quotas; tight limits cause throttling even on idle nodes.',
    'Pin threads only for measured, latency-critical reasons, and keep them on the NUMA node that holds their memory (`numactl`, `lscpu` to see the layout).',
    'On Linux 6.12+, sched_ext lets you try alternative BPF schedulers (e.g. `scx_lavd`, `scx_rusty`) without rebuilding the kernel; benchmark before adopting one.',
  ],
  interview: [
    {
      q: 'How does a multilevel feedback queue approximate SJF without knowing burst lengths?',
      a: 'All tasks start in the highest-priority, short-quantum queue. Tasks that use their full time allotment are demoted, so CPU-bound tasks sink, while tasks that block early (interactive, I/O-bound) stay high and get fast response. This learns burst behaviour from history. A periodic priority boost prevents starvation and lets tasks that change behaviour move back up.',
    },
    {
      q: 'Explain how Linux CFS decides which task runs next, and what changed with EEVDF.',
      a: 'CFS tracks a weighted **vruntime** per task and always runs the task with the smallest vruntime, the leftmost node of a per-CPU red-black tree; nice values change the weight. EEVDF (6.6+) keeps weighted fairness but picks, among tasks that are owed service (non-negative lag), the one with the earliest **virtual deadline**, derived from its requested slice. That gives latency-sensitive tasks better treatment with fewer ad-hoc heuristics.',
    },
    {
      q: 'What is CPU affinity and when would you use it?',
      a: 'CPU affinity restricts which cores a thread may run on. Schedulers already apply soft affinity to keep caches warm; hard affinity (`taskset`, `sched_setaffinity`, `SetThreadAffinityMask`) forces it. Use it for latency-critical or NUMA-sensitive workloads, to isolate noisy neighbours, or with `isolcpus` for dedicated cores. The risk is imbalance: pinned threads queue while other cores sit idle.',
    },
  ],
  pitfalls: [
    'Expecting `nice` to speed up a task on an idle machine. It only changes shares when tasks compete.',
    'Using the Windows Realtime class or Linux `SCHED_FIFO` for ordinary apps; a runaway thread can starve the system, including input handling.',
    'Saying Linux still uses CFS: since 6.6 the fair class is EEVDF, though much CFS code and terminology remains.',
  ],
};

const chapter: Chapter = {
  id: 'os-scheduling',
  num: 4,
  title: 'CPU Scheduling',
  blurb: 'How the OS decides which program runs next, from FCFS and round robin to Linux EEVDF.',
  lessons: [schedulingBasics, fcfsSjf, roundRobinPriority, realSchedulers],
  quiz: [
    {
      q: 'Three processes arrive at time 0 in the order P1 (burst 6), P2 (burst 3), P3 (burst 3). What is the average waiting time under FCFS?',
      options: ['3', '4', '5', '6'],
      answer: 2,
      explain: 'P1 waits 0, P2 waits 6, P3 waits 9: (0 + 6 + 9) / 3 = 5.',
    },
    {
      q: 'Same processes (P1 = 6, P2 = 3, P3 = 3, all at time 0) under non-preemptive SJF. What is the average turnaround time?',
      options: ['7', '5', '9', '12'],
      answer: 0,
      explain: 'SJF runs P2 (0–3), P3 (3–6), P1 (6–12). Turnarounds are 3, 6 and 12, so the average is 21 / 3 = 7.',
    },
    {
      q: 'Several short I/O-bound jobs are stuck behind one long CPU-bound job under FCFS. What is this called?',
      options: ['Priority inversion', 'Thrashing', 'Aging', 'The convoy effect'],
      answer: 3,
      explain: 'The convoy effect is short jobs queuing behind a long one, hurting average waiting time and leaving I/O devices idle.',
    },
    {
      q: 'What happens to round robin as the time quantum becomes larger than every CPU burst?',
      options: [
        'It becomes SJF',
        'It becomes FCFS',
        'It becomes priority scheduling',
        'It stops preempting only I/O-bound jobs',
      ],
      answer: 1,
      explain: 'If no job ever uses up its slice, nobody is preempted, and jobs simply run in arrival order: FCFS.',
    },
    {
      q: 'Under strict priority scheduling, a low-priority job never runs because high-priority jobs keep arriving. What fixes this?',
      options: [
        'A smaller time quantum',
        'Switching to FCFS for high-priority jobs only',
        'Aging: raising a job’s priority the longer it waits',
        'Turning off preemption',
      ],
      answer: 2,
      explain: 'Aging gradually raises a waiting job’s priority until it runs, preventing starvation. MLFQ priority boosts do the same thing.',
    },
    {
      q: 'Which statement about the Linux scheduler is correct in 2026?',
      options: [
        'Since Linux 6.6, normal tasks are scheduled by EEVDF, which picks the eligible task with the earliest virtual deadline',
        'Linux uses a single global FCFS queue for all cores',
        'Linux CFS was replaced by round robin in 6.6',
        'Nice values only affect disk I/O, not CPU',
      ],
      answer: 0,
      explain: 'EEVDF replaced CFS as the fair scheduler in Linux 6.6. It keeps weighted fairness (nice still matters) and adds virtual deadlines for better latency.',
    },
    {
      q: 'A latency-sensitive service should always run on cores 2 and 3 to keep its caches warm. Which Linux command does that?',
      options: ['`nice -n -5 ./svc`', '`taskset -c 2,3 ./svc`', '`ionice -c1 ./svc`', '`chrt -r 10 ./svc`'],
      answer: 1,
      explain: '`taskset` sets CPU affinity. `nice` and `chrt` change scheduling priority or policy, and `ionice` changes I/O priority, not which cores a task may use.',
    },
  ],
  terms: {
    FCFS: { full: 'First-Come, First-Served', desc: 'Scheduling in arrival order; the running job keeps the CPU until it finishes or blocks.' },
    FIFO: { full: 'First In, First Out', desc: 'A queue where the oldest item leaves first.' },
    SJF: { full: 'Shortest Job First', desc: 'Runs the ready job with the smallest (predicted) CPU burst; optimal average waiting time.' },
    SRTF: { full: 'Shortest Remaining Time First', desc: 'Preemptive SJF: a newly arrived shorter job takes over the CPU.' },
    RR: { full: 'Round Robin', desc: 'Each ready job runs for one time quantum, then goes to the back of the queue.' },
    MLFQ: { full: 'Multilevel Feedback Queue', desc: 'Several priority queues; tasks move between them based on how they use the CPU.' },
    CFS: { full: 'Completely Fair Scheduler', desc: 'Linux’s fair scheduler from 2.6.23 to 6.5; runs the task with the smallest virtual runtime.' },
    EEVDF: { full: 'Earliest Eligible Virtual Deadline First', desc: 'Linux’s fair scheduler since 6.6: fair shares plus virtual deadlines for latency.' },
    PCB: { full: 'Process Control Block', desc: 'The kernel’s record for a process: state, registers, memory info, open files.' },
    PID: { full: 'Process ID', desc: 'The number the OS gives each running process.' },
    TLB: { full: 'Translation Lookaside Buffer', desc: 'A small CPU cache of recent virtual-to-physical address translations.' },
    NUMA: { full: 'Non-Uniform Memory Access', desc: 'Multi-socket design where each CPU has faster access to its own local memory.' },
    HPC: { full: 'High-Performance Computing', desc: 'Supercomputers and clusters running large batch jobs.' },
    BPF: { full: 'Berkeley Packet Filter (eBPF)', desc: 'Safe, verified programs that run inside the Linux kernel; used for tracing, networking and sched_ext.' },
    QoS: { full: 'Quality of Service', desc: 'Labels that tell the system how urgent work is (macOS QoS classes, network QoS).' },
    UI: { full: 'User Interface', desc: 'The part of a program you see and interact with.' },
    ML: { full: 'Machine Learning', desc: 'Training computer models from data; usually very CPU/GPU-heavy.' },
    DPDK: { full: 'Data Plane Development Kit', desc: 'Libraries for very fast packet processing in user space, usually on dedicated pinned cores.' },
    RT: { full: 'Real-Time', desc: 'Work with timing deadlines; Linux SCHED_FIFO/SCHED_RR and PREEMPT_RT serve it.' },
  },
};

export default chapter;
