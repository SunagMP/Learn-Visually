import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Threads vs processes ───────────────────────── */
const threadsVsProcesses: Lesson = {
  id: 'os-threads-vs-processes',
  title: 'Threads vs Processes',
  minutes: 11,
  level: 'Beginner',
  summary: 'A thread is one line of work inside a program. Threads in the same program share its memory, so they are cheap but must be careful.',
  bigIdea: 'A process is like a house, and its threads are the family members living in it: they share the kitchen and the fridge, but each one has their own notebook.',
  learn: [
    'What a thread is, and how it differs from a process',
    'What threads share: code, heap memory and open files',
    'What each thread keeps for itself: its stack and registers',
    'Why threads are cheaper to make and switch than processes',
    'When to pick processes instead, like Chrome does with its tabs',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'code', kind: 'file', x: 100, y: 90, label: 'Code', sub: 'shared', info: 'The program’s machine instructions. Every thread runs from the same copy.' },
      { id: 'heap', kind: 'ram', x: 230, y: 90, label: 'Heap', sub: 'shared', info: 'Memory made with malloc/new. Any thread can read or write any object here.' },
      { id: 'files', kind: 'file', x: 360, y: 90, label: 'Open files', sub: 'shared', info: 'The file descriptor table: files, sockets and pipes are shared by all threads.' },
      { id: 't1', kind: 'thread', x: 100, y: 240, label: 'Thread 1', sub: 'own stack', info: 'Has its own stack, registers and program counter.' },
      { id: 't2', kind: 'thread', x: 230, y: 240, label: 'Thread 2', sub: 'own stack', info: 'Has its own stack, registers and program counter.' },
      { id: 't3', kind: 'thread', x: 360, y: 240, label: 'Thread 3', sub: 'own stack', info: 'Has its own stack, registers and program counter.' },
      { id: 'kern', kind: 'kernel', x: 450, y: 370, label: 'Kernel', sub: 'schedules threads', info: 'On Linux the scheduler picks threads (tasks), not whole processes, to run.' },
      { id: 'cpu', kind: 'cpu', x: 650, y: 370, label: 'CPU', info: 'Runs one thread per core at any instant.' },
      { id: 'pb', kind: 'process', x: 620, y: 90, label: 'Process B', sub: 'own memory', info: 'A separate process with its own address space. It cannot see Process A’s heap.' },
      { id: 'tb', kind: 'thread', x: 620, y: 240, label: 'B’s thread', info: 'Process B’s main thread.' },
    ],
    links: [
      { from: 't1', to: 'code' },
      { from: 't1', to: 'heap' },
      { from: 't2', to: 'heap' },
      { from: 't3', to: 'heap' },
      { from: 't3', to: 'files' },
      { from: 't1', to: 'kern', dashed: true },
      { from: 't2', to: 'kern', dashed: true },
      { from: 't3', to: 'kern', dashed: true },
      { from: 'pb', to: 'tb' },
      { from: 'tb', to: 'kern', dashed: true },
      { from: 'kern', to: 'cpu' },
    ],
  },
  steps: [
    {
      label: 'The need',
      tag: 'problem',
      title: 'One program, many jobs',
      body:
        'A music app must do three things at once. It plays the song, downloads the next one, and reacts when you tap a button. If one worker did all of it in order, the music would stop every time a download started. The program needs **several workers inside it**.',
      analogy: 'Imagine a house with only one person living in it. They can’t cook, answer the door and do homework at the same time. Things pile up.',
      deeper:
        'A classic single-threaded process has exactly one **flow of control**: one program counter, one stack. Any blocking call (`read()` on a slow socket, a disk access) stops the whole program, and only one CPU core can ever be used.\n\nTo overlap work you either run several **processes** and make them talk through IPC, or run several **threads** inside one process.',
      scene: {
        hide: ['t2', 't3', 'pb', 'tb'],
        active: ['t1'],
        zones: [{ label: 'Process A: music app', x: 45, y: 35, w: 370, h: 265, tone: 'req' }],
        notes: [{ at: 't1', text: 'Play, download, UI…\nall by myself?', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Threads',
      tag: 'concept',
      title: 'A thread is one worker inside a program',
      body:
        'A **process** is a running program with its own memory. A **thread** is one line of work inside it. One process can have many threads. Each thread follows the code on its own path. Now one thread plays music, one downloads, and one listens for your taps.',
      analogy: 'Think of the process as a house and the threads as the people living in it. Each person does a different job, all under one roof.',
      deeper:
        'A **thread** is the unit the scheduler actually runs. Every process starts with one (the main thread) and can create more with `pthread_create()` on Linux/macOS, `CreateThread()` on Windows, or `new Thread()` / `std::thread` in languages.\n\nOn Linux a thread is just a **task** created with `clone()` and flags like `CLONE_VM | CLONE_FILES`, meaning “share my memory and files”. A process is a group of tasks with the same thread group ID.',
      callout: { kind: 'key', text: 'Every program has at least one thread. A process is the house, the thread is the worker.' },
      scene: {
        hide: ['pb', 'tb'],
        active: ['t1', 't2', 't3'],
        zones: [{ label: 'Process A: music app', x: 45, y: 35, w: 370, h: 265, tone: 'req' }],
        notes: [{ at: 't3', text: 'play · download · UI', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Shared',
      tag: 'concept',
      title: 'What threads share',
      body:
        'Threads in one process share almost everything. They share the **code** (the instructions), the **heap** (the big pool of memory for data), and the **open files**. So if the download thread saves a song in memory, the player thread can use it right away. No copying needed.',
      analogy: 'It’s like a family sharing one kitchen, one fridge and one bookshelf. Anyone can put food in the fridge, and anyone else can take it out.',
      deeper:
        'All threads of a process live in one **address space**. They share:\n\n- the code (text) segment and global/static variables\n- the **heap**: objects from `malloc`/`new`\n- the file descriptor table: files, sockets, pipes\n- signal handlers, the current directory, user ID and PID\n\nCommunication is just reading and writing the same memory, which is extremely fast but needs locks to stay correct.',
      scene: {
        hide: ['pb', 'tb'],
        active: ['code', 'heap', 'files'],
        hot: ['t1-heap', 't2-heap', 't3-heap', 't1-code', 't3-files'],
        zones: [{ label: 'Process A: shared memory', x: 45, y: 35, w: 370, h: 265, tone: 'req' }],
        packets: [
          { path: ['t2', 'heap'], label: 'save song', tone: 'data' },
          { path: ['heap', 't1'], label: 'read song', tone: 'res', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Own',
      tag: 'concept',
      title: 'What each thread keeps for itself',
      body:
        'Each thread still has a few private things. It has its own **stack** (a scratch pad for the function it is running right now). It has its own **registers** (tiny notes inside the CPU). And it keeps its own place in the code. That’s why two threads can run different functions at once.',
      analogy: 'Each family member has their own notebook and bookmark. They share the kitchen, but nobody writes in someone else’s notebook.',
      deeper:
        'Per-thread state:\n\n- a **stack** for local variables and return addresses (default 8 MB virtual on Linux, see `ulimit -s`; 1 MB on Windows)\n- the **register set**, including the program counter and stack pointer\n- a thread ID (TID), signal mask, scheduling priority and `errno`\n- thread-local storage (`thread_local`, `__thread`)\n\nThe kernel keeps this in a small per-thread structure (Linux: `task_struct`), much smaller than a full process context.',
      scene: {
        hide: ['pb', 'tb'],
        active: ['t1', 't2', 't3'],
        dim: ['code', 'heap', 'files'],
        zones: [{ label: 'Process A', x: 45, y: 35, w: 370, h: 265, tone: 'req' }],
        tables: [
          {
            title: 'Per thread vs shared',
            cols: ['Own (each thread)', 'Shared'],
            rows: [
              ['stack', 'code'],
              ['registers', 'heap'],
              ['place in code', 'open files'],
              ['thread ID', 'process ID'],
            ],
            hi: [0, 1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Cheaper',
      tag: 'tradeoff',
      title: 'Why threads are cheaper',
      body:
        'Making a new process means building a whole new memory space. Making a thread only needs a new stack. Switching between threads of the same program is quicker too, because the memory map stays the same. So threads start faster and use less memory, often about ten times less work.',
      analogy: 'Getting a new family member to help is easy: they already live in the house. Building a whole new house for each helper takes far longer.',
      deeper:
        'Creating a thread is typically **tens of microseconds**; `fork()` + `exec()` of a new process costs hundreds of microseconds to milliseconds, since it sets up page tables, copies descriptors and loads a binary.\n\nA **context switch** between threads of the same process skips changing the page-table root (CR3 on x86), so TLB entries stay valid. A cross-process switch must swap address spaces and often loses cached translations.\n\nMeasure it with `perf stat -e context-switches` or `vmstat 1` (the `cs` column).',
      scene: {
        hide: ['pb', 'tb'],
        active: ['kern', 'cpu'],
        hot: ['kern-cpu'],
        zones: [{ label: 'Process A', x: 45, y: 35, w: 370, h: 265, tone: 'req' }],
        packets: [
          { path: ['t1', 'kern', 'cpu'], label: 'run T1', tone: 'ctrl' },
          { path: ['t2', 'kern', 'cpu'], label: 'run T2', tone: 'ctrl', delay: 2.0 },
        ],
        tables: [
          {
            title: 'Rough cost',
            cols: ['Action', 'Thread', 'Process'],
            rows: [
              ['create', '~10–50 µs', '~0.1–1 ms'],
              ['memory', 'a stack', 'a whole space'],
              ['switch', 'cheap', 'costlier'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Danger',
      tag: 'tradeoff',
      title: 'Sharing has a price',
      body:
        'Sharing memory is fast, but risky. If two threads change the same thing at the same moment, the result can come out wrong. That’s called a **race**. And if one thread crashes, the whole program crashes with it. There is no wall between threads.',
      analogy: 'If two people grab the last slice of cake at the same time, there’s a fight. And if one person floods the kitchen, the whole house is wet.',
      deeper:
        'Because threads share an address space:\n\n- unsynchronised writes to shared data cause **data races** (covered in the Synchronization chapter), fixed with mutexes, atomics or message passing\n- a segfault, `abort()` or unhandled exception in **any** thread kills the whole process\n- a memory-corruption bug in one thread can silently break another\n\nProcesses are isolated by the MMU: a crash in one leaves the others running.',
      callout: { kind: 'warn', text: 'One thread crashing takes down every thread in the same program.' },
      scene: {
        hide: ['pb', 'tb'],
        active: ['heap'],
        hot: ['t1-heap', 't3-heap'],
        zones: [{ label: 'Process A', x: 45, y: 35, w: 370, h: 265, tone: 'bad' }],
        packets: [
          { path: ['t1', 'heap'], label: 'write x', tone: 'bad' },
          { path: ['t3', 'heap'], label: 'write x', tone: 'bad', delay: 0.2 },
        ],
        notes: [{ at: 'heap', text: 'Both at once?\nRace!', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Chrome',
      tag: 'example',
      title: 'Why Chrome gives each tab its own process',
      body:
        'Your web browser runs each tab (mostly) as its own **process**. Why not threads? Safety. If a bad website crashes its tab, only that tab dies. And one site can’t peek into another site’s memory. This costs more memory, but keeps you safe. Inside each tab, many threads still do the work.',
      analogy: 'It’s like giving each guest their own little cabin instead of one big shared house. If one cabin has a fire, the others are fine.',
      deeper:
        'Chrome’s **multi-process architecture** runs a browser process, a GPU process, network/utility processes and one **renderer process per site** (Site Isolation). A renderer is sandboxed, so a compromised one cannot read another origin’s memory (important since Spectre). Each process is itself multi-threaded.\n\nRule of thumb: use **processes** for isolation, fault tolerance and security boundaries (Chrome, PostgreSQL backends, nginx workers); use **threads** for cheap, tightly shared work.',
      scene: {
        active: ['pb', 'tb'],
        zones: [
          { label: 'Tab 1 (process)', x: 45, y: 35, w: 370, h: 265, tone: 'req' },
          { label: 'Tab 2 (process)', x: 560, y: 35, w: 120, h: 265, tone: 'ok' },
        ],
        hot: ['pb-tb', 'tb-kern'],
        notes: [{ at: 'pb', text: 'Can’t see Tab 1’s\nmemory', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'See them',
      tag: 'technique',
      title: 'Spot threads on your own computer',
      body:
        'You can see threads yourself. On Windows, open **Task Manager**, go to Details and add the **Threads** column. Your browser probably has dozens! On Linux, the command `top -H` lists every thread. Even a simple app often runs ten threads or more.',
      analogy: 'It’s like peeking into each house on the street and counting how many people live inside.',
      deeper:
        '- Linux: `ps -eLf` (one line per thread, LWP column), `top -H -p <pid>`, `htop` (press H), or `ls /proc/<pid>/task` (one directory per thread). `grep Threads /proc/<pid>/status` gives the count.\n- Windows: Task Manager → Details → Select columns → Threads; Process Explorer shows per-thread CPU and stacks.\n- macOS: Activity Monitor has a Threads column; `ps -M <pid>` lists them.\n\nThe JVM, .NET and Node.js all start several helper threads (GC, JIT, I/O) even for “hello world”.',
      callout: { kind: 'tip', text: 'Try it: count the threads in your browser in Task Manager or `htop`.' },
      scene: {
        active: ['t1', 't2', 't3', 'tb'],
        hot: ['t1-kern', 't2-kern', 't3-kern', 'tb-kern'],
        tables: [
          {
            title: '$ ps -eLf | head',
            cols: ['PID', 'LWP', 'CMD'],
            rows: [
              ['4120', '4120', 'music'],
              ['4120', '4121', 'music'],
              ['4120', '4122', 'music'],
              ['5300', '5300', 'tab2'],
            ],
            corner: 'tr',
          },
        ],
        hide: ['pb'],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **thread** is one worker inside a program. A **process** is the program with its own memory.\n- Threads share code, heap and open files.\n- Each thread has its own stack and registers.\n- Threads are cheaper, but one crash or race hurts them all.\n- Use processes when you need walls between parts, like Chrome tabs.',
      deeper:
        '- Process = address space + resources; thread = schedulable flow of control within it.\n- Shared: text, data, heap, file descriptors, PID. Private: stack, registers, TID, TLS, signal mask.\n- Threads: cheap creation and switches, zero-copy sharing, but no fault isolation.\n- Processes: MMU isolation, crash containment, sandboxing; costlier creation and IPC.\n\nInspect with `ps -eLf`, `top -H`, `/proc/<pid>/task` or Task Manager’s Threads column.',
      scene: {
        active: ['t1', 't2', 't3', 'pb', 'tb', 'kern', 'cpu'],
        zones: [
          { label: 'Process A', x: 45, y: 35, w: 370, h: 265, tone: 'req' },
          { label: 'Process B', x: 560, y: 35, w: 120, h: 265, tone: 'ok' },
        ],
      },
    },
  ],
  devNotes: [
    'Default to threads (or a pool) for shared-memory parallel work, and processes when you need isolation, crash containment or a different privilege level.',
    'Every thread reserves a stack: 1,000 platform threads at 8 MB virtual each is 8 GB of address space. Set smaller stacks (`pthread_attr_setstacksize`, `-Xss`) or use a pool.',
    'A crash in any thread kills the process: catch exceptions at the top of each thread’s run loop and log them, or the thread may die silently (Java) or abort the app (C++ `std::terminate`).',
    'In CPython the GIL stops threads running Python bytecode in parallel; use `multiprocessing` or native extensions for CPU-bound work (free-threaded builds exist from 3.13 but are still opt-in).',
  ],
  interview: [
    {
      q: 'What is the difference between a process and a thread?',
      a: 'A **process** is an instance of a program with its own virtual address space and resources (file descriptors, PID, credentials). A **thread** is a schedulable flow of execution inside a process. Threads of one process share code, heap, globals and open files, but each has its own stack, registers, program counter and TID. Processes are isolated by the MMU; threads are not.',
    },
    {
      q: 'Why is a thread context switch cheaper than a process context switch?',
      a: 'Both save and restore registers, but switching threads of the same process keeps the same address space, so the kernel does not reload the page-table base register and the TLB stays warm. A process switch changes address spaces, which can flush or invalidate TLB entries (mitigated by PCID/ASIDs) and usually means colder caches afterwards.',
    },
    {
      q: 'Why does Chrome use a process per site instead of threads?',
      a: 'For **fault isolation** and **security**. A crash or exploit in one renderer stays inside that sandboxed process and cannot read memory belonging to other sites, which matters for attacks like Spectre. The cost is higher memory use, which Chrome reduces by sharing processes for same-site tabs and discarding background tabs under pressure.',
    },
  ],
  pitfalls: [
    'Thinking threads have separate memory. Any thread can touch any heap object, so shared mutable data needs synchronisation.',
    'Spawning one thread per task without limit: thousands of OS threads waste memory and spend more time switching than working.',
    'Assuming a crash in a worker thread is contained. Unlike a child process, it usually takes the whole program down.',
  ],
};

/* ───────────────────────── Lesson: Concurrency vs parallelism ───────────────────────── */
const concurrencyParallelism: Lesson = {
  id: 'os-concurrency-vs-parallelism',
  title: 'Concurrency vs Parallelism',
  minutes: 10,
  level: 'Beginner',
  summary: 'Concurrency is juggling many jobs by switching quickly. Parallelism is doing many jobs at the very same moment on several CPU cores.',
  bigIdea: 'Concurrency is one cook switching between four dishes; parallelism is four cooks each making a dish at the same time.',
  learn: [
    'How one CPU core seems to do many things at once',
    'What a multi-core CPU adds',
    'The difference between concurrency and parallelism',
    'What hyper-threading is, and what it is not',
    'Why more cores don’t always make things faster (Amdahl’s law)',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 't1', kind: 'thread', x: 130, y: 70, label: 'Soup', sub: 'task 1', info: 'A task that needs CPU time.' },
      { id: 't2', kind: 'thread', x: 290, y: 70, label: 'Pasta', sub: 'task 2', info: 'A task that needs CPU time.' },
      { id: 't3', kind: 'thread', x: 450, y: 70, label: 'Salad', sub: 'task 3', info: 'A task that needs CPU time.' },
      { id: 't4', kind: 'thread', x: 610, y: 70, label: 'Cake', sub: 'task 4', info: 'A task that needs CPU time.' },
      { id: 'c1', kind: 'cpu', x: 130, y: 190, label: 'Core 1', info: 'An independent execution unit with its own registers and L1/L2 cache.' },
      { id: 'c2', kind: 'cpu', x: 290, y: 190, label: 'Core 2', info: 'An independent execution unit.' },
      { id: 'c3', kind: 'cpu', x: 450, y: 190, label: 'Core 3', info: 'An independent execution unit.' },
      { id: 'c4', kind: 'cpu', x: 610, y: 190, label: 'Core 4', info: 'An independent execution unit.' },
      { id: 'ram', kind: 'ram', x: 400, y: 320, label: 'RAM', sub: 'shared', info: 'All cores share main memory (and usually the last-level cache).' },
    ],
    links: [
      { from: 't1', to: 'c1' },
      { from: 't2', to: 'c1', dashed: true },
      { from: 't3', to: 'c1', dashed: true },
      { from: 't4', to: 'c1', dashed: true },
      { from: 't2', to: 'c2' },
      { from: 't3', to: 'c3' },
      { from: 't4', to: 'c4' },
      { from: 'c1', to: 'ram' },
      { from: 'c2', to: 'ram' },
      { from: 'c3', to: 'ram' },
      { from: 'c4', to: 'ram' },
    ],
  },
  steps: [
    {
      label: 'One core',
      tag: 'problem',
      title: 'Four jobs, one worker',
      body:
        'Your computer has four jobs to do: play music, load a web page, check email and run a game. Imagine it has just one **core** (one part of the CPU that can run one thing at a time). How can it look like it does all four at once?',
      analogy: 'Imagine one cook in a kitchen with four dishes to make: soup, pasta, salad and cake. There is only one pair of hands.',
      deeper:
        'A single CPU core executes one instruction stream at any instant. Yet even single-core machines of the 1990s ran a desktop, a music player and a download together. The trick is **time-sharing**: the OS rapidly switches the core between runnable threads, so each makes progress.',
      scene: {
        hide: ['c2', 'c3', 'c4'],
        active: ['c1'],
        notes: [{ at: 'c1', text: 'Only one of me!', tone: 'bad', pos: 'right' }],
        zones: [{ label: 'CPU (1 core)', x: 80, y: 140, w: 110, h: 110, tone: 'req' }],
      },
    },
    {
      label: 'Switching',
      tag: 'concept',
      title: 'Concurrency: switch, switch, switch',
      body:
        'The core works on the soup job for a tiny moment, then switches to pasta, then salad, then cake, and back again. Each turn is only a few thousandths of a second. That is far too fast for you to notice. This juggling is called **concurrency**: many jobs are in progress, taking turns.',
      analogy: 'The cook stirs the soup, then chops pasta, then washes salad, then mixes cake, then back to the soup. All four dishes move forward, one at a time.',
      deeper:
        '**Concurrency** means multiple tasks are *in progress* during overlapping time periods. On one core the scheduler gives each thread a **time slice** (a few milliseconds), then performs a **context switch**: save the registers of the current thread, load the next one’s.\n\nConcurrency is about **structure**: designing a program as independent tasks. It is also useful when tasks wait on I/O, because a waiting task gives the core to another.',
      callout: { kind: 'key', text: 'Concurrency = many jobs taking turns on the same worker.' },
      scene: {
        hide: ['c2', 'c3', 'c4'],
        active: ['c1'],
        hot: ['t1-c1', 't2-c1', 't3-c1', 't4-c1'],
        zones: [{ label: 'CPU (1 core)', x: 80, y: 140, w: 110, h: 110, tone: 'req' }],
        packets: [
          { path: ['t1', 'c1'], label: 'soup', tone: 'req' },
          { path: ['t2', 'c1'], label: 'pasta', tone: 'data', delay: 1.2 },
          { path: ['t3', 'c1'], label: 'salad', tone: 'ok', delay: 2.4 },
          { path: ['t4', 'c1'], label: 'cake', tone: 'ctrl', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Illusion',
      tag: 'concept',
      title: 'A magic trick of speed',
      body:
        'A modern core does billions of tiny steps every second. So even a short turn of 4 milliseconds is millions of steps of real work. Your eyes and ears can’t notice gaps that small. The music keeps playing, and the page keeps loading. It *feels* like everything runs at the same time.',
      analogy: 'It’s like a flip book. Each page is still, but flip them fast and the drawing seems to move smoothly.',
      deeper:
        'At 3–5 GHz, a 4 ms slice is roughly 10–20 million cycles. A context switch costs a few microseconds directly, plus indirect costs from cold caches and TLB. Linux targets a scheduling latency of a few milliseconds so interactive tasks feel instant. See switches live with `vmstat 1` (`cs` column) or `pidstat -w`.',
      scene: {
        hide: ['c2', 'c3', 'c4'],
        active: ['t1', 't2', 't3', 't4'],
        zones: [{ label: 'CPU (1 core)', x: 80, y: 140, w: 110, h: 110, tone: 'req' }],
        notes: [{ at: 'c1', text: '~4 ms each turn\nfeels instant', tone: 'ok', pos: 'right' }],
        tables: [
          {
            title: 'One second on 1 core',
            cols: ['Time', 'Running'],
            rows: [
              ['0–4 ms', 'soup'],
              ['4–8 ms', 'pasta'],
              ['8–12 ms', 'salad'],
              ['12–16 ms', 'cake'],
              ['…', 'repeat'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Multi-core',
      tag: 'concept',
      title: 'Parallelism: more workers',
      body:
        'Today almost every phone and laptop has a CPU with several **cores**, often 4 to 16. Each core can run its own job at the very same moment. So soup, pasta, salad and cake can all cook at once. Doing many jobs at the exact same time is called **parallelism**.',
      analogy: 'Now four cooks share the kitchen. Each one makes a dish, and all four dishes cook at the same moment.',
      deeper:
        '**Parallelism** means multiple tasks are *executing* simultaneously, which requires multiple hardware execution units: cores, CPUs or GPU lanes. A multi-core chip has several independent cores that share main memory and usually the last-level cache. The OS scheduler places runnable threads on different cores, so four threads can truly run in the same nanosecond.',
      scene: {
        active: ['c1', 'c2', 'c3', 'c4'],
        hot: ['t1-c1', 't2-c2', 't3-c3', 't4-c4'],
        dim: ['ram'],
        zones: [{ label: 'CPU chip (4 cores)', x: 80, y: 140, w: 580, h: 110, tone: 'ok' }],
        packets: [
          { path: ['t1', 'c1'], label: 'soup', tone: 'req' },
          { path: ['t2', 'c2'], label: 'pasta', tone: 'data' },
          { path: ['t3', 'c3'], label: 'salad', tone: 'ok' },
          { path: ['t4', 'c4'], label: 'cake', tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'Compare',
      tag: 'concept',
      title: 'Same idea? Not quite',
      body:
        'People mix these words up. **Concurrency** is about juggling many jobs, even with one worker. **Parallelism** is about doing jobs at the same moment, which needs many workers. A program can be concurrent without being parallel. With many cores, it can be both.',
      analogy: 'One cook juggling four pans is concurrency. Four cooks each with one pan is parallelism. Four cooks each juggling two pans is both.',
      deeper:
        'Rob Pike’s phrasing: *concurrency is about dealing with lots of things at once; parallelism is about doing lots of things at once.*\n\n- Concurrent, not parallel: Node.js’s single-threaded event loop, or many threads on one core.\n- Parallel, not concurrent: one big loop split into SIMD lanes or across GPU threads.\n- Both: a web server with a thread pool on 16 cores.\n\nConcurrency is a property of the program’s design; parallelism is a property of its execution.',
      scene: {
        active: ['c1', 'c2'],
        hot: ['t1-c1', 't3-c1', 't2-c2'],
        zones: [{ label: 'CPU chip (4 cores)', x: 80, y: 140, w: 580, h: 110, tone: 'ok' }],
        tables: [
          {
            title: 'Which is which?',
            cols: ['Setup', 'Name'],
            rows: [
              ['1 core, 4 jobs', 'concurrency'],
              ['4 cores, 4 jobs', 'parallelism'],
              ['4 cores, 20 jobs', 'both'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Hyper-threading',
      tag: 'concept',
      title: 'Hyper-threading: one cook, two hands',
      body:
        'Some cores can hold **two jobs** at once. This is called **hyper-threading**. When one job pauses, for example waiting for memory, the core works on the other job. It is not as good as two real cores. It usually adds a small boost, maybe a quarter more work done.',
      analogy: 'Imagine a cook watching two pots. While one pot heats up, they stir the other. Handy, but not the same as having a second cook.',
      deeper:
        '**Simultaneous multithreading** (SMT; Intel calls it Hyper-Threading) duplicates each core’s architectural state (registers, program counter) so one physical core appears as **two logical CPUs**. Both hardware threads share the execution units and caches, filling idle slots when one stalls on a cache miss.\n\nTypical gains are 15–30% for mixed workloads, sometimes negative for cache-heavy ones. Some hybrid chips (Intel E-cores, Lunar Lake) drop SMT entirely. Check with `lscpu` (“Thread(s) per core”).',
      callout: { kind: 'tip', text: 'Task Manager shows “Cores: 8, Logical processors: 16” when hyper-threading is on.' },
      scene: {
        active: ['c1'],
        hot: ['t1-c1', 't2-c1'],
        dim: ['c3', 'c4', 't3', 't4'],
        zones: [{ label: 'CPU chip (4 cores)', x: 80, y: 140, w: 580, h: 110, tone: 'ok' }],
        packets: [
          { path: ['t1', 'c1'], label: 'HW thread A', tone: 'req' },
          { path: ['t2', 'c1'], label: 'HW thread B', tone: 'data', delay: 0.6 },
        ],
        notes: [{ at: 'c1', text: '1 core =\n2 logical CPUs', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Amdahl',
      tag: 'tradeoff',
      title: 'Why 8 cores aren’t 8 times faster',
      body:
        'Some parts of a job can’t be split. Say 90 out of 100 parts of a job can be shared out, but 10 parts must happen in order. Even with endless cores, those 10 parts still take their time. So the job can never get more than 10 times faster. This rule is called **Amdahl’s law**.',
      analogy: 'Four cooks can chop vegetables together, but the cake must still bake for 30 minutes. More cooks can’t make the oven faster.',
      deeper:
        '**Amdahl’s law**: with parallel fraction *p* and *n* cores, speedup = 1 / ((1 − p) + p / n). The serial fraction sets a hard ceiling of 1 / (1 − p).\n\nWith p = 0.9: 2 cores → 1.8×, 4 → 3.1×, 8 → 4.7×, 16 → 6.4×, ∞ → 10×. In practice locks, memory bandwidth and coordination make it worse.\n\n**Gustafson’s law** is the optimistic twin: with more cores we usually tackle bigger problems, so the parallel part grows.',
      scene: {
        active: ['c1', 'c2', 'c3', 'c4'],
        dim: ['t1', 't2', 't3', 't4'],
        zones: [{ label: 'CPU chip (4 cores)', x: 80, y: 140, w: 580, h: 110, tone: 'ok' }],
        tables: [
          {
            title: 'Speed-up when 90% can split',
            cols: ['Cores', 'Faster by'],
            rows: [
              ['1', '1×'],
              ['2', '1.8×'],
              ['4', '3.1×'],
              ['8', '4.7×'],
              ['endless', '10× max'],
            ],
            hi: [4],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Your cores',
      tag: 'technique',
      title: 'How many cooks does your computer have?',
      body:
        'You can check how many cores your computer has. On Windows, open Task Manager and click **Performance**, then CPU. On Linux, type `nproc`. Then open a busy program and watch: if one core sits at 100% and the others rest, that program isn’t using parallelism.',
      analogy: 'It’s like peeking into the kitchen to count the cooks, and seeing who is busy and who is just standing around.',
      deeper:
        '- Linux: `nproc`, `lscpu` (sockets, cores per socket, threads per core, NUMA nodes), `cat /proc/cpuinfo`; press `1` in `top` or open `htop` for per-core load.\n- Windows: Task Manager → Performance → CPU (right-click graph → Logical processors); `wmic cpu get NumberOfCores,NumberOfLogicalProcessors` or `Get-CimInstance Win32_Processor`.\n- macOS: `sysctl -n hw.physicalcpu hw.logicalcpu`.\n\nApple and Intel hybrid chips mix performance and efficiency cores; the scheduler places work accordingly.',
      scene: {
        active: ['c1'],
        dim: ['c2', 'c3', 'c4'],
        hot: ['t1-c1'],
        zones: [{ label: 'CPU chip (4 cores)', x: 80, y: 140, w: 580, h: 110, tone: 'ok' }],
        notes: [
          { at: 'c1', text: '100% busy', tone: 'bad', pos: 'bottom' },
          { at: 'c3', text: 'idle… 2%', tone: 'ctrl', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Concurrency**: many jobs take turns on one worker, very fast.\n- **Parallelism**: many workers do jobs at the same moment.\n- Most CPUs today have several cores.\n- Hyper-threading lets one core juggle two jobs, for a small boost.\n- Parts that can’t be split limit the speed-up (Amdahl’s law).',
      deeper:
        '- Concurrency = overlapping lifetimes via time-slicing; parallelism = simultaneous execution on multiple units.\n- Context switches every few ms create the illusion of simultaneity on one core.\n- SMT exposes 2 logical CPUs per core sharing execution resources (+15–30% typical).\n- Amdahl: speedup ≤ 1 / ((1 − p) + p / n); the serial fraction dominates at scale.\n\nCheck your hardware with `nproc`, `lscpu` or Task Manager → Performance.',
      scene: {
        active: ['c1', 'c2', 'c3', 'c4', 'ram'],
        hot: ['c1-ram', 'c2-ram', 'c3-ram', 'c4-ram'],
        zones: [{ label: 'CPU chip (4 cores)', x: 80, y: 140, w: 580, h: 110, tone: 'ok' }],
      },
    },
  ],
  devNotes: [
    'Size CPU-bound worker pools to the number of cores (`os.cpus().length`, `Runtime.availableProcessors()`, `nproc`); more threads than cores only adds switching.',
    'In containers, the visible core count may exceed your CPU quota; modern JVMs, Go 1.25+ and .NET read cgroup limits, but check your runtime.',
    'Profile before parallelising: find the serial fraction with a profiler, since Amdahl caps your gain.',
    'Watch for false sharing: two threads writing different variables on the same 64-byte cache line can make parallel code slower than serial.',
  ],
  interview: [
    {
      q: 'Explain the difference between concurrency and parallelism.',
      a: '**Concurrency** is when multiple tasks make progress in overlapping time periods, possibly by interleaving on one core; it is a way of structuring a program. **Parallelism** is when multiple tasks execute at literally the same time on multiple hardware units. A Node.js server is concurrent but not parallel on its JS thread; a multithreaded matrix multiply on 8 cores is parallel.',
    },
    {
      q: 'State Amdahl’s law and give an example.',
      a: 'Speedup = 1 / ((1 − p) + p/n), where p is the parallelisable fraction and n the number of processors. If 95% of a job is parallel, 8 cores give about 5.9×, and no number of cores can exceed 20×. It shows that shrinking the serial part (locks, I/O, setup) often matters more than adding cores.',
    },
    {
      q: 'Does hyper-threading double performance?',
      a: 'No. SMT duplicates architectural state so a core runs two hardware threads, but they share execution units, caches and memory bandwidth. It helps when one thread stalls (cache misses, branch mispredictions), typically giving 15–30% more throughput. For workloads that saturate the core or thrash the cache, the gain can be zero or negative, and SMT has had side-channel security concerns.',
    },
  ],
  pitfalls: [
    'Assuming that “runs concurrently” means “runs faster”. On one core, concurrency only helps when tasks wait on I/O.',
    'Treating logical processors as real cores when sizing CPU-bound pools; SMT siblings share one core’s execution units.',
    'Ignoring the serial part: a global lock or single writer can cap speed-up long before you run out of cores.',
  ],
};

/* ───────────────────────── Lesson: Thread models ───────────────────────── */
const threadModels: Lesson = {
  id: 'os-thread-models',
  title: 'Thread Models: User, Kernel, Green & Virtual',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Threads can be managed by the kernel, by your language’s runtime, or by both. How they are mapped decides how cheap and how scalable they are.',
  bigIdea: 'Kernel threads are delivery drivers the city traffic office knows about; user threads are parcels, and the models describe how many parcels each driver carries.',
  learn: [
    'The difference between kernel threads and user threads',
    'The three mapping models: 1:1, N:1 and M:N',
    'What green threads, goroutines and Java virtual threads are',
    'What a thread pool is, and why servers use one',
    'How to choose between platform threads and lightweight ones',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'u1', kind: 'thread', x: 100, y: 60, label: 'Task A', sub: 'user thread', info: 'A thread as your program sees it.' },
      { id: 'u2', kind: 'thread', x: 100, y: 170, label: 'Task B', sub: 'user thread', info: 'A thread as your program sees it.' },
      { id: 'u3', kind: 'thread', x: 100, y: 280, label: 'Task C', sub: 'user thread', info: 'A thread as your program sees it.' },
      { id: 'u4', kind: 'thread', x: 100, y: 390, label: 'Task D', sub: 'user thread', info: 'A thread as your program sees it.' },
      { id: 'k1', kind: 'thread', x: 400, y: 115, label: 'Kernel thread 1', info: 'A thread the kernel knows about and schedules onto a core.' },
      { id: 'k2', kind: 'thread', x: 400, y: 225, label: 'Kernel thread 2', info: 'A thread the kernel knows about and schedules onto a core.' },
      { id: 'k3', kind: 'thread', x: 400, y: 335, label: 'Kernel thread 3', info: 'A thread the kernel knows about and schedules onto a core.' },
      { id: 'kern', kind: 'kernel', x: 580, y: 225, label: 'Kernel scheduler', info: 'Only sees kernel threads. User-level threads are invisible to it.' },
      { id: 'c1', kind: 'cpu', x: 720, y: 120, label: 'Core 1' },
      { id: 'c2', kind: 'cpu', x: 720, y: 330, label: 'Core 2' },
    ],
    links: [
      { from: 'u1', to: 'k1', dashed: true },
      { from: 'u2', to: 'k1', dashed: true },
      { from: 'u3', to: 'k1', dashed: true },
      { from: 'u4', to: 'k1', dashed: true },
      { from: 'u2', to: 'k2', dashed: true },
      { from: 'u3', to: 'k2', dashed: true },
      { from: 'u4', to: 'k2', dashed: true },
      { from: 'u3', to: 'k3', dashed: true },
      { from: 'k1', to: 'kern' },
      { from: 'k2', to: 'kern' },
      { from: 'k3', to: 'kern' },
      { from: 'kern', to: 'c1' },
      { from: 'kern', to: 'c2' },
    ],
  },
  steps: [
    {
      label: 'Who knows?',
      tag: 'problem',
      title: 'Who is in charge of threads?',
      body:
        'You want 10,000 threads, one for each visitor to your website. But each real thread costs memory and work for the **kernel** (the boss part of the OS that runs the hardware). Who should create and juggle all these threads: the kernel, or your program itself? The answer changes everything.',
      analogy: 'Imagine a city with 10,000 parcels to deliver. Do you hire 10,000 drivers that the traffic office must track? Or a few drivers who each carry many parcels?',
      deeper:
        'There are two levels at which a “thread” can exist:\n\n- **Kernel-level threads**: known to the OS, scheduled by it onto cores, each with a kernel stack and `task_struct`.\n- **User-level threads**: managed by a library or language runtime in user space; the kernel sees only the threads that carry them.\n\nThe **threading model** is the mapping between the two, and it determines cost, blocking behaviour and multi-core use.',
      scene: {
        hide: ['u1', 'u2', 'u3', 'u4'],
        active: ['kern'],
        zones: [{ label: 'Kernel space', x: 340, y: 60, w: 300, h: 330, tone: 'ctrl' }],
        notes: [{ at: 'kern', text: '10,000 threads?\nThat’s a lot to track', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Kernel threads',
      tag: 'concept',
      title: 'Kernel threads: the ones the boss can see',
      body:
        'A **kernel thread** is a thread the kernel knows about. The kernel keeps a record for each one and decides when it runs on a core. If one kernel thread waits for a file, the kernel simply runs another. That’s safe and simple. But each one costs memory and a trip to the kernel to create or switch.',
      analogy: 'These are drivers with an official badge. The traffic office knows each one by name and gives them a road to drive on.',
      deeper:
        'Kernel threads are created via a system call (`clone()` on Linux, `CreateThread` → `NtCreateThreadEx` on Windows). Each has a kernel stack (16 KB on x86-64 Linux), a user stack (often 8 MB reserved), and scheduler state.\n\nPros: true parallelism across cores; a blocking syscall blocks only that thread. Cons: creation and switches need kernel entry, and memory limits practical counts to thousands or tens of thousands.',
      scene: {
        hide: ['u1', 'u2', 'u3', 'u4'],
        active: ['k1', 'k2', 'k3'],
        hot: ['k1-kern', 'k2-kern', 'k3-kern', 'kern-c1', 'kern-c2'],
        zones: [{ label: 'Kernel space', x: 340, y: 60, w: 300, h: 330, tone: 'ctrl' }],
        packets: [
          { path: ['k1', 'kern', 'c1'], label: 'run', tone: 'ctrl' },
          { path: ['k3', 'kern', 'c2'], label: 'run', tone: 'ctrl', delay: 0.5 },
        ],
      },
    },
    {
      label: 'User threads',
      tag: 'concept',
      title: 'User threads: managed by your program',
      body:
        'A **user thread** lives only inside your program. A small helper library makes and switches them without asking the kernel. This is super fast and uses tiny amounts of memory. The catch: the kernel can’t see them at all. It only sees the real kernel thread they ride on.',
      analogy: 'These are parcels. The traffic office never sees parcels. It only sees the driver’s van carrying them around.',
      deeper:
        'User-level threads are implemented by a runtime: it allocates a small stack, saves/restores registers in user space (like `swapcontext` or hand-written assembly), and keeps its own run queue. A switch costs tens of nanoseconds instead of microseconds and needs no syscall.\n\nEarly examples: GNU Pth, Solaris green threads, and Java 1.1’s **green threads**. The term “green threads” now means any runtime-scheduled thread.',
      scene: {
        active: ['u1', 'u2', 'u3', 'u4'],
        dim: ['k1', 'k2', 'k3'],
        zones: [
          { label: 'Your program', x: 45, y: 15, w: 110, h: 425, tone: 'req' },
          { label: 'Kernel space', x: 340, y: 60, w: 300, h: 330, tone: 'ctrl' },
        ],
        notes: [{ at: 'kern', text: 'I can’t see\nTasks A–D', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'N:1',
      tag: 'concept',
      title: 'Many-to-one: all parcels in one van',
      body:
        'In the **many-to-one** model, all your user threads ride on **one** kernel thread. Switching is lightning fast. But there are two big problems. If one task waits for the disk, the whole van stops, so every task waits. And with only one van, you can only ever use one core.',
      analogy: 'All the parcels are in one van. If the driver stops for a long red light, every parcel is stuck. And a second road sits empty.',
      deeper:
        '**N:1** maps all user threads to a single kernel thread. Any blocking syscall (a `read()` on a slow file) blocks the whole process, unless the runtime converts it into non-blocking I/O. It also cannot exploit multiple cores. Used by early green-thread systems and, conceptually, by single-threaded coroutine libraries (Python asyncio on one thread is similar).',
      callout: { kind: 'warn', text: 'In many-to-one, one waiting task makes every task wait.' },
      scene: {
        hide: ['k2', 'k3'],
        active: ['k1'],
        dim: ['c2'],
        hot: ['u1-k1', 'u2-k1', 'u3-k1', 'u4-k1', 'k1-kern', 'kern-c1'],
        zones: [{ label: 'Your program', x: 45, y: 15, w: 110, h: 425, tone: 'req' }],
        packets: [{ path: ['u2', 'k1', 'kern'], label: 'read() blocks', tone: 'bad', lost: true }],
        notes: [{ at: 'k1', text: 'Stuck → A, C, D\nall wait too', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: '1:1',
      tag: 'concept',
      title: 'One-to-one: a van for every parcel',
      body:
        'In the **one-to-one** model, every thread in your program is a real kernel thread. If one waits, the others keep going. They can spread out over all the cores. This is how normal threads work today on Linux, Windows and macOS. The cost: each one is heavier, so you can’t make millions.',
      analogy: 'Every parcel gets its own van and driver. Nothing gets stuck, but that’s a lot of vans on the road.',
      deeper:
        '**1:1** is the model of Linux NPTL (POSIX threads since glibc 2.3), Windows threads, macOS, and Java “platform” threads, C++ `std::thread`, Rust `std::thread` and .NET `Thread`. Every thread is a kernel task.\n\nBlocking is per-thread and parallelism is natural, but each thread reserves a stack (default 8 MB virtual on Linux, 1 MB on Windows) and costs a kernel switch. Practical limits: thousands to tens of thousands (`cat /proc/sys/kernel/threads-max`).',
      scene: {
        hide: ['u4'],
        active: ['k1', 'k2', 'k3'],
        hot: ['u1-k1', 'u2-k2', 'u3-k3', 'kern-c1', 'kern-c2'],
        zones: [
          { label: 'Your program', x: 45, y: 15, w: 110, h: 320, tone: 'req' },
          { label: 'Kernel space', x: 340, y: 60, w: 300, h: 330, tone: 'ctrl' },
        ],
        packets: [
          { path: ['u1', 'k1', 'kern', 'c1'], label: 'A', tone: 'req' },
          { path: ['u3', 'k3', 'kern', 'c2'], label: 'C', tone: 'ok', delay: 0.4 },
        ],
      },
    },
    {
      label: 'M:N',
      tag: 'concept',
      title: 'Many-to-many: a few vans, lots of parcels',
      body:
        'The **many-to-many** model mixes both. Lots of tiny user threads share a small team of kernel threads. The program’s helper moves tasks between them. If a task must wait, the helper parks it and puts another task in the van. You get cheap threads **and** all your cores.',
      analogy: 'A delivery company has just two vans but 1,000 parcels. A smart dispatcher keeps loading parcels into whichever van is free.',
      deeper:
        '**M:N** multiplexes M user threads onto N kernel threads (N usually ≈ number of cores). The runtime’s scheduler does the user-level switching and **work stealing** across carriers. It must intercept blocking calls: Go’s runtime uses its netpoller (epoll/kqueue/IOCP) for network I/O and hands off the carrier when a goroutine blocks in a syscall.\n\nIt is harder to implement, which is why Solaris and older Linux M:N attempts were dropped, but modern language runtimes have made it practical.',
      callout: { kind: 'key', text: 'M:N = many cheap threads on a few real ones. Go and Java 21 do this.' },
      scene: {
        hide: ['k3'],
        active: ['k1', 'k2'],
        hot: ['u1-k1', 'u2-k1', 'u3-k2', 'u4-k2', 'k1-kern', 'k2-kern', 'kern-c1', 'kern-c2'],
        zones: [
          { label: 'Your program', x: 45, y: 15, w: 110, h: 425, tone: 'req' },
          { label: 'Kernel space', x: 340, y: 60, w: 300, h: 330, tone: 'ctrl' },
        ],
        packets: [
          { path: ['u2', 'k1', 'kern', 'c1'], label: 'B', tone: 'data' },
          { path: ['u4', 'k2', 'kern', 'c2'], label: 'D', tone: 'ok', delay: 0.4 },
        ],
      },
    },
    {
      label: 'Go & Java',
      tag: 'example',
      title: 'Goroutines and virtual threads',
      body:
        'Two famous examples use many-to-many. In the Go language, a **goroutine** starts with a tiny memory space and grows if needed. You can run a million of them! Java 21 added **virtual threads** that work the same way. When one waits for the network, it steps aside and frees its kernel thread for another.',
      analogy: 'It’s like tiny envelopes instead of big boxes. One van fits thousands, and the dispatcher swaps them in and out in a blink.',
      deeper:
        '- **Go**: `go f()` starts a goroutine with a ~2 KB growable stack. The runtime’s G-M-P scheduler runs goroutines (G) on OS threads (M) using processors (P = `GOMAXPROCS`, defaults to cores).\n- **Java 21** (JEP 444): `Thread.ofVirtual().start(r)` or `Executors.newVirtualThreadPerTaskExecutor()`. Virtual threads mount on a ForkJoinPool of **carrier threads**; blocking I/O unmounts them. JDK 24 (JEP 491) removed most `synchronized` pinning.\n- Similar ideas: Erlang/Elixir processes, Kotlin coroutines, .NET async, Rust Tokio tasks.',
      scene: {
        hide: ['k3', 'c1', 'c2'],
        active: ['u1', 'u2', 'u3', 'u4'],
        hot: ['u1-k1', 'u2-k1', 'u3-k2', 'u4-k2'],
        tables: [
          {
            title: 'Memory per thread (start)',
            cols: ['Kind', 'Stack'],
            rows: [
              ['OS thread (Linux)', '8 MB reserved'],
              ['OS thread (Windows)', '1 MB reserved'],
              ['Goroutine', '~2 KB, grows'],
              ['Java virtual thread', 'a few hundred bytes+'],
            ],
            hi: [2, 3],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Pools',
      tag: 'technique',
      title: 'Thread pools: a team that never goes home',
      body:
        'Making and throwing away a real thread for every small job is wasteful. A **thread pool** keeps a fixed team of threads ready. Jobs wait in a line. Each free thread grabs the next job, finishes it, then grabs another. Web servers and databases do this all the time.',
      analogy: 'Instead of hiring a new driver for every parcel, the company keeps three drivers on shift. Each one picks up the next parcel from the pile.',
      deeper:
        'A **thread pool** = a bounded set of worker threads + a task queue. It amortises creation cost and caps concurrency, protecting memory and the scheduler.\n\nExamples: Java `ExecutorService` (`Executors.newFixedThreadPool(n)`), .NET `ThreadPool` and the TPL, Python `concurrent.futures.ThreadPoolExecutor`, libuv’s pool (4 threads by default, `UV_THREADPOOL_SIZE`), Tomcat (200 workers default).\n\nSize it: about **cores** for CPU-bound work; larger (cores × (1 + wait/compute)) for blocking I/O. Bound the queue so overload is rejected rather than eating RAM.',
      scene: {
        active: ['k1', 'k2', 'k3'],
        hot: ['u1-k1', 'u2-k2', 'u3-k3'],
        zones: [
          { label: 'Task queue', x: 45, y: 15, w: 110, h: 425, tone: 'data' },
          { label: 'Pool: 3 workers', x: 340, y: 60, w: 130, h: 330, tone: 'ok' },
        ],
        packets: [
          { path: ['u1', 'k1'], label: 'job', tone: 'data' },
          { path: ['u2', 'k2'], label: 'job', tone: 'data', delay: 0.3 },
          { path: ['u3', 'k3'], label: 'job', tone: 'data', delay: 0.6 },
        ],
        notes: [{ at: 'u4', text: 'waits for a\nfree worker', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'Which kind should you use?',
      body:
        'For number-crunching jobs, use a small pool of real threads, about one per core. More would just fight over the cores. For jobs that mostly **wait**, like calling websites or databases, lightweight threads shine. Thousands of them can wait cheaply while a few real threads do the actual work.',
      analogy: 'Heavy furniture needs one strong driver per van. Thousands of small letters are best handled by a few vans that keep reloading.',
      deeper:
        '- **CPU-bound**: platform threads ≈ cores (`ForkJoinPool`, Rayon, `GOMAXPROCS`). Virtual threads add nothing here, since the work never yields.\n- **I/O-bound, high concurrency**: virtual threads, goroutines or async tasks; one per request is fine.\n- **Pitfalls of lightweight threads**: long CPU loops can starve others on the same carrier; pinning (holding a native monitor, JNI calls) blocks the carrier; thread-locals multiply memory.\n\nDon’t pool virtual threads; create one per task and limit access to scarce resources with a semaphore.',
      scene: {
        active: ['kern', 'c1', 'c2'],
        hot: ['kern-c1', 'kern-c2', 'u1-k1', 'u2-k1', 'u3-k2', 'u4-k2'],
        hide: ['k3'],
        notes: [
          { at: 'c1', text: 'CPU work:\n≈ 1 thread per core', tone: 'req', pos: 'bottom' },
          { at: 'u4', text: 'Waiting work:\nlightweight threads', tone: 'ok', pos: 'right' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Kernel threads** are known and run by the OS.\n- **User threads** are managed by your program, fast and tiny.\n- 1:1 is normal today. N:1 can’t use many cores. M:N mixes both.\n- Goroutines and Java 21 virtual threads are M:N.\n- Thread pools reuse a fixed team of threads for many jobs.',
      deeper:
        '- Kernel-level: per-thread blocking, multi-core, heavier (KB–MB of stack, syscalls).\n- User-level: ns switches, tiny stacks, invisible to the kernel.\n- N:1 (early green threads): no parallelism, a blocking call stalls all. 1:1 (NPTL, Windows, platform threads). M:N (Go, Java virtual threads, Erlang).\n- Pools bound concurrency and amortise thread creation; size by workload type.',
      scene: {
        active: ['u1', 'u2', 'u3', 'u4', 'k1', 'k2', 'k3', 'kern'],
        zones: [
          { label: 'Your program', x: 45, y: 15, w: 110, h: 425, tone: 'req' },
          { label: 'Kernel space', x: 340, y: 60, w: 300, h: 330, tone: 'ctrl' },
        ],
      },
    },
  ],
  devNotes: [
    'On Java 21+, use `Executors.newVirtualThreadPerTaskExecutor()` for blocking request handling instead of a large fixed pool; keep `ForkJoinPool` for CPU work.',
    'Never put an unbounded queue in front of a thread pool on a server: under overload it becomes an out-of-memory error. Use a bounded queue plus a rejection policy.',
    'In Go, goroutines are cheap but not free: always give them a way to exit (context cancellation), or you will leak thousands of them. Check with `runtime.NumGoroutine()` or pprof.',
    'Lightweight threads don’t make a slow database faster: limit connections with a pool or semaphore, or 100,000 virtual threads will swamp it.',
  ],
  interview: [
    {
      q: 'Compare the 1:1, N:1 and M:N threading models.',
      a: '**N:1**: all user threads on one kernel thread; fast switches, but one blocking call stalls all and there is no multi-core parallelism. **1:1**: each user thread is a kernel thread (Linux NPTL, Windows); true parallelism and per-thread blocking, but heavier creation and memory. **M:N**: many user threads multiplexed on a pool of kernel threads (Go, Java virtual threads); cheap and scalable, but the runtime must handle blocking calls and scheduling.',
    },
    {
      q: 'What are Java virtual threads and when should you use them?',
      a: 'Virtual threads (final in Java 21, JEP 444) are JVM-managed threads mounted on a small pool of carrier platform threads. When one blocks on I/O, the JVM unmounts it and its stack is kept on the heap, freeing the carrier. They suit high-concurrency, I/O-bound code written in plain blocking style. They do not speed up CPU-bound work, and should not be pooled.',
    },
    {
      q: 'How do you size a thread pool?',
      a: 'For CPU-bound tasks, about the number of cores (sometimes +1). For tasks that block, use roughly cores × (1 + wait time / compute time), from Goetz’s formula, then tune by measuring throughput and latency under load. Bound both the pool and its queue, and remember downstream limits such as database connection pools.',
    },
  ],
  pitfalls: [
    'Believing virtual threads or goroutines make code run faster. They make *waiting* cheaper; CPU-bound code gains nothing.',
    'Doing long CPU work or holding native locks on a virtual thread, which pins its carrier and starves others.',
    'Creating a new OS thread per request in a busy server instead of using a pool or lightweight threads.',
  ],
};

/* ───────────────────────── Lesson: Async & the event loop ───────────────────────── */
const asyncEventLoop: Lesson = {
  id: 'os-async-event-loop',
  title: 'Async I/O & the Event Loop',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Instead of a thread per job that sits waiting, one thread can start many slow jobs and handle each one when the OS says it’s ready.',
  bigIdea: 'An event loop is like one smart waiter who takes every table’s order, hands them to the kitchen, and serves each dish when the bell rings, instead of standing by one table.',
  learn: [
    'What blocking and non-blocking I/O mean',
    'How an event loop works, step by step',
    'How the kernel tells you a job is ready (epoll, kqueue, IOCP)',
    'What async/await really does',
    'When to use threads and when to use async',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'u1', kind: 'user', x: 90, y: 90, label: 'Visitor 1', info: 'A request arriving at your server.' },
      { id: 'u2', kind: 'user', x: 90, y: 220, label: 'Visitor 2', info: 'A request arriving at your server.' },
      { id: 'u3', kind: 'user', x: 90, y: 350, label: 'Visitor 3', info: 'A request arriving at your server.' },
      { id: 'q', kind: 'queue', x: 290, y: 90, label: 'Event queue', sub: 'ready callbacks', info: 'Completed events waiting to have their callback run.' },
      { id: 'loop', kind: 'thread', x: 290, y: 220, label: 'Event loop', sub: '1 thread', info: 'Repeatedly: wait for events, run their callbacks, repeat.' },
      { id: 'kern', kind: 'kernel', x: 500, y: 220, label: 'Kernel', sub: 'epoll / IOCP', info: 'Watches many sockets and files at once and reports which are ready.' },
      { id: 'disk', kind: 'disk', x: 700, y: 100, label: 'Disk', sub: '~0.1–10 ms', info: 'Slow compared to the CPU.' },
      { id: 'db', kind: 'db', x: 700, y: 340, label: 'Database', sub: '~5 ms away', info: 'A network round trip away.' },
    ],
    links: [
      { from: 'u1', to: 'loop' },
      { from: 'u2', to: 'loop' },
      { from: 'u3', to: 'loop' },
      { from: 'q', to: 'loop' },
      { from: 'loop', to: 'kern' },
      { from: 'kern', to: 'q', dashed: true },
      { from: 'kern', to: 'disk' },
      { from: 'kern', to: 'db' },
    ],
  },
  steps: [
    {
      label: 'Blocking',
      tag: 'problem',
      title: 'Waiting with your hands empty',
      body:
        'Your program asks the database for a user’s name. The answer takes 5 milliseconds. To a CPU, that is ages, enough for millions of steps. With **blocking I/O** (I/O means input and output, like reading files or the network), the thread just stops and waits. It does nothing useful until the answer comes back.',
      analogy: 'Imagine a waiter who takes one order, walks to the kitchen and stands there staring until the food is ready. Every other table waits.',
      deeper:
        'A **blocking** call such as `read()`, `recv()` or a JDBC query puts the thread to sleep (state `S` in `ps`) until data arrives. The kernel can run other threads meanwhile, but this thread holds its stack and does no work.\n\nLatency scale: an L1 hit ≈ 1 ns, RAM ≈ 100 ns, NVMe read ≈ 20–100 µs, same-region network round trip ≈ 0.5–5 ms. A request that does three DB queries spends almost all its time waiting.',
      scene: {
        hide: ['u2', 'u3'],
        active: ['loop', 'db'],
        hot: ['loop-kern', 'kern-db'],
        packets: [
          { path: ['u1', 'loop', 'kern', 'db'], label: 'query', tone: 'req' },
        ],
        notes: [{ at: 'loop', text: 'waiting… 💤\n5 ms', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Thread each',
      tag: 'concept',
      title: 'Fix 1: a thread for every visitor',
      body:
        'One fix is to give every visitor their own **thread**. While one thread waits for the database, the others keep working. This is simple to write. But each thread needs its own memory. With 10,000 visitors, you need 10,000 threads, and the computer spends lots of time just switching between them.',
      analogy: 'It’s like hiring one waiter for every table. Easy to organise, but a restaurant with 10,000 tables would need 10,000 waiters standing around.',
      deeper:
        'The **thread-per-connection** model (classic Apache prefork/worker, Tomcat’s blocking connector, CGI) is easy to reason about: plain sequential code per request. Its limits are the **C10K problem** (Dan Kegel, 1999): each thread’s stack and kernel structures cost memory, and context switches and cache misses grow with thread count.\n\nModern answers: lightweight threads (previous lesson) or **event-driven, non-blocking I/O**.',
      scene: {
        active: ['u1', 'u2', 'u3'],
        hot: ['u1-loop', 'u2-loop', 'u3-loop'],
        notes: [{ at: 'loop', text: '1 thread per visitor\n= lots of memory', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Non-blocking',
      tag: 'concept',
      title: 'Fix 2: ask, then move on',
      body:
        'With **non-blocking I/O**, your thread asks for the data and gets an instant reply: “not ready yet”. Instead of waiting, it goes off to help another visitor. Later, it comes back for the answer. One thread can now keep many slow jobs going at the same time.',
      analogy: 'The waiter hands the order to the kitchen and walks straight to the next table. No standing around.',
      deeper:
        'Set a socket to non-blocking with `fcntl(fd, F_SETFL, O_NONBLOCK)` (or `ioctlsocket(FIONBIO)` on Windows). Now `recv()` returns immediately with `EAGAIN`/`EWOULDBLOCK` if no data is available.\n\nPolling every socket in a loop would waste CPU, so we need the kernel to tell us *which* descriptors are ready: that is **I/O multiplexing**.',
      scene: {
        active: ['loop'],
        hot: ['loop-kern', 'kern-db', 'kern-disk'],
        packets: [
          { path: ['u1', 'loop', 'kern', 'db'], label: 'query 1', tone: 'req' },
          { path: ['u2', 'loop', 'kern', 'disk'], label: 'read file', tone: 'req', delay: 0.6 },
          { path: ['u3', 'loop', 'kern', 'db'], label: 'query 2', tone: 'req', delay: 1.2 },
        ],
        notes: [{ at: 'loop', text: '“not ready” →\nnext visitor!', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Notify',
      tag: 'concept',
      title: 'The kernel rings the bell',
      body:
        'How does the thread know when an answer is ready? It hands the **kernel** a list of things to watch. Then it asks: “wake me when any of these are ready.” When the database replies, the kernel puts a little note in the **event queue**. No checking over and over.',
      analogy: 'The kitchen rings a bell and puts the ticket on the counter when a dish is ready. The waiter only goes when the bell rings.',
      deeper:
        'OS readiness/completion APIs:\n\n- **Linux**: `epoll` (`epoll_create1`, `epoll_ctl`, `epoll_wait`) is O(ready) rather than O(watched); **io_uring** (5.1+) offers shared-ring, completion-based async I/O for files and sockets.\n- **macOS/BSD**: `kqueue`/`kevent`.\n- **Windows**: **IOCP** (I/O completion ports), completion-based: you start the operation and get notified when it is *done*.\n\nOlder `select()`/`poll()` scan every descriptor on each call and scale poorly.',
      callout: { kind: 'key', text: 'One thread can watch thousands of connections because the kernel does the watching.' },
      scene: {
        active: ['kern', 'q'],
        hot: ['kern-q', 'kern-db'],
        packets: [
          { path: ['db', 'kern', 'q'], label: 'query 1 done', tone: 'res' },
          { path: ['disk', 'kern', 'q'], label: 'file ready', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'The loop',
      tag: 'concept',
      title: 'The event loop goes round and round',
      body:
        'Now the thread runs a simple loop. Step 1: wait for something to be ready. Step 2: take the next note from the queue. Step 3: run the bit of code (a **callback**) that handles it. Then back to step 1. It does this forever, very fast. This is the **event loop**.',
      analogy: 'The waiter’s routine: check the counter, carry the ready dish to its table, then check the counter again. All night long.',
      deeper:
        'Pseudocode:\n\n`while (true) { events = epoll_wait(fd, …); for (e of events) e.callback(); runTimers(); }`\n\nThis is the **reactor pattern**. Every callback must be short: while one runs, nothing else on the loop runs. Libraries: libuv (Node.js), libevent, Netty (Java), Tokio (Rust), asyncio (Python), nginx’s own loop. nginx serves tens of thousands of connections per worker process this way.',
      scene: {
        active: ['loop', 'q'],
        hot: ['q-loop'],
        packets: [
          { path: ['q', 'loop', 'u1'], label: 'reply 1', tone: 'ok' },
          { path: ['q', 'loop', 'u2'], label: 'reply 2', tone: 'ok', delay: 2.2 },
        ],
        notes: [{ at: 'q', text: 'wait → take →\nrun → repeat', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Node & browsers',
      tag: 'example',
      title: 'Node.js and your web browser',
      body:
        'JavaScript in your web browser runs on one event loop. So does **Node.js**, a popular way to run JavaScript on servers. When you click a button or a download finishes, that event waits in line, and its code runs when the loop gets to it. That’s why one stuck script can freeze a whole page.',
      analogy: 'The browser is a café with one waiter. Clicks, timers and downloads are all tables ringing for service.',
      deeper:
        '**Node.js** is built on **libuv**: network I/O uses epoll/kqueue/IOCP, while file system, DNS (`getaddrinfo`) and crypto work run on a small thread pool (4 threads by default, `UV_THREADPOOL_SIZE`). The loop has phases: timers, pending callbacks, poll, check (`setImmediate`), close.\n\n**Browsers** run a loop per tab’s main thread: run a task, then all **microtasks** (Promise callbacks), then render if needed. Heavy work goes to **Web Workers**.',
      scene: {
        active: ['loop'],
        hot: ['u1-loop', 'u2-loop', 'u3-loop'],
        zones: [{ label: 'Node.js process', x: 230, y: 40, w: 120, h: 250, tone: 'req' }],
        packets: [
          { path: ['u1', 'loop'], label: 'click', tone: 'req' },
          { path: ['u2', 'loop'], label: 'timer', tone: 'ctrl', delay: 0.6 },
          { path: ['u3', 'loop'], label: 'fetch done', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'async/await',
      tag: 'technique',
      title: 'async/await: code that reads like a story',
      body:
        'Writing lots of callbacks gets messy fast. So many languages added **async/await**. You write `await getUser()` and your code looks like it simply waits. But it doesn’t block! Behind the scenes, the function pauses, lets the loop help others, and continues when the answer is ready.',
      analogy: 'The waiter writes “come back here when the soup is ready” on a sticky note, helps other tables, then picks up the order right where they left off.',
      deeper:
        'An `async` function compiles into a **state machine** (or a coroutine) that returns a Promise/Future/Task. At each `await`, it registers a continuation and returns to the loop; the loop resumes it when the awaited operation completes.\n\n`const user = await db.query(…); const posts = await api.get(user.id);`\n\nAvailable in JavaScript, Python (`asyncio`), C#/.NET (originator, 2012), Rust (`async`/`.await` + Tokio), Kotlin (`suspend`), Swift. Use `Promise.all` / `asyncio.gather` / `Task.WhenAll` to run independent awaits concurrently.',
      callout: { kind: 'tip', text: '`await` pauses only *your* function, not the whole program.' },
      scene: {
        active: ['loop', 'kern'],
        hot: ['loop-kern', 'kern-q', 'q-loop'],
        packets: [
          { path: ['loop', 'kern', 'db'], label: 'await query', tone: 'req' },
          { path: ['db', 'kern', 'q', 'loop'], label: 'resume', tone: 'res', delay: 3.4 },
        ],
      },
    },
    {
      label: 'Don’t block',
      tag: 'problem',
      title: 'Never block the loop',
      body:
        'There is one golden rule. The loop has only one thread, so a slow piece of work freezes **everyone**. If one callback spends 2 seconds crunching numbers, no other visitor gets an answer for 2 seconds. Heavy number work should go to a separate **worker thread**.',
      analogy: 'If the only waiter stops to bake a wedding cake, every other table waits. The cake should go to a separate baker.',
      deeper:
        'Blocking the event loop: synchronous file APIs (`fs.readFileSync`), CPU-heavy JSON parsing, catastrophic regexes, `bcrypt` with a sync API, or a blocking DB driver inside async code (`time.sleep()` in asyncio).\n\nDetect it with Node’s `--trace-sync-io`, `perf_hooks.monitorEventLoopDelay()`, or asyncio debug mode (`PYTHONASYNCIODEBUG=1`, warns on slow callbacks). Offload with `worker_threads`, Web Workers, `loop.run_in_executor()`, or Tokio’s `spawn_blocking`.',
      callout: { kind: 'warn', text: 'One slow callback on the event loop makes every user wait.' },
      scene: {
        active: ['loop'],
        dim: ['q', 'kern'],
        packets: [
          { path: ['u2', 'loop'], label: 'waiting…', tone: 'bad', lost: true },
          { path: ['u3', 'loop'], label: 'waiting…', tone: 'bad', lost: true, delay: 0.5 },
        ],
        notes: [{ at: 'loop', text: 'busy for 2 s\ncrunching numbers', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'Threads or async?',
      body:
        'Use **async** when your program mostly waits: chat servers, web APIs, many open connections. Use **threads** when your program mostly thinks: video encoding, games, big maths. Many real systems mix both: an event loop for the waiting, plus a few worker threads for the heavy lifting.',
      analogy: 'One quick waiter is perfect for many tables. But cooking the food still needs real cooks working side by side in the kitchen.',
      deeper:
        '- **Async / event loop**: huge connection counts with little memory, no data races on the loop thread; but “function colouring”, harder stack traces, and the never-block rule.\n- **Threads**: simple blocking code and real parallelism for CPU work; but memory per thread, locking and switching costs.\n- **Hybrids**: nginx (one loop per worker process, one worker per core), Node + `worker_threads`, Tokio’s multi-threaded runtime.\n- Virtual threads and goroutines offer blocking-style code with event-loop-like efficiency.',
      scene: {
        active: ['loop', 'kern'],
        tables: [
          {
            title: 'Rule of thumb',
            cols: ['Work', 'Pick'],
            rows: [
              ['many waits (I/O)', 'async / event loop'],
              ['heavy maths (CPU)', 'threads ≈ cores'],
              ['both', 'loop + worker pool'],
            ],
            corner: 'br',
          },
        ],
        hide: ['db'],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Blocking** I/O makes a thread sit and wait.\n- **Non-blocking** I/O lets one thread start many jobs.\n- The kernel tells the loop when jobs are ready (epoll, kqueue, IOCP).\n- The **event loop**: wait, take an event, run its code, repeat.\n- `async/await` makes it read nicely. Never block the loop!',
      deeper:
        '- Blocking calls park the thread; thread-per-connection hits memory and switching limits (C10K).\n- Non-blocking descriptors + readiness (epoll/kqueue) or completion (IOCP, io_uring) notifications.\n- Reactor loop: `epoll_wait` → dispatch callbacks → timers; callbacks must be short.\n- async/await = compiler-generated continuations over the loop.\n- Async for I/O-bound concurrency; threads (≈ cores) for CPU-bound parallelism.',
      scene: { active: ['u1', 'u2', 'u3', 'loop', 'q', 'kern', 'disk', 'db'] },
    },
  ],
  devNotes: [
    'In Node.js, never use `*Sync` APIs or heavy CPU loops in request handlers; move CPU work to `worker_threads` and watch event-loop lag in production metrics.',
    'Run independent awaits together (`Promise.all`, `asyncio.gather`, `Task.WhenAll`); awaiting them one by one serialises the waits.',
    'Mixing a blocking library into async code (e.g. `requests` inside asyncio) silently kills concurrency; use an async client or `run_in_executor`.',
    'Always handle rejected promises and set timeouts on outbound calls; one hung awaited call holds its request forever.',
    'Raise `UV_THREADPOOL_SIZE` if a Node service does lots of file system, DNS or crypto work and shows latency spikes.',
  ],
  interview: [
    {
      q: 'How does Node.js handle thousands of concurrent connections with one thread?',
      a: 'Node uses non-blocking sockets and libuv’s event loop. libuv registers sockets with the OS multiplexer (epoll on Linux, kqueue on macOS, IOCP on Windows) and sleeps in one call until any are ready, then runs the matching JavaScript callbacks. Since waiting costs no thread, idle connections cost only memory. File system and DNS calls use libuv’s small thread pool.',
    },
    {
      q: 'What is the difference between epoll and IOCP?',
      a: '**epoll** is a *readiness* model: it tells you a descriptor can be read or written without blocking, and you then perform the I/O yourself. **IOCP** is a *completion* model: you start an overlapped operation and the OS notifies you when it has finished, with the data already in your buffer. Linux’s io_uring brings a completion model to Linux.',
    },
    {
      q: 'What happens if you run CPU-heavy code inside an async handler?',
      a: 'It blocks the event loop thread, so no other callbacks, timers or I/O completions can run until it finishes. Latency rises for every client, health checks can time out, and throughput collapses. Fix it by offloading to a worker thread or process pool, chunking the work and yielding, or moving it to a separate service.',
    },
  ],
  pitfalls: [
    'Thinking `async` makes code run in parallel. On a single event loop, async code is concurrent, not parallel.',
    'Calling a blocking API (sync file read, `time.sleep`, a blocking DB driver) inside async code.',
    'Forgetting to `await` a promise: errors are lost and work finishes after the response is sent.',
    'Awaiting independent operations sequentially instead of concurrently.',
  ],
};

const chapter: Chapter = {
  id: 'os-threads',
  num: 3,
  title: 'Threads & Concurrency',
  blurb: 'How one program does many things at once: threads, multi-core parallelism, lightweight threads and the event loop.',
  lessons: [threadsVsProcesses, concurrencyParallelism, threadModels, asyncEventLoop],
  quiz: [
    {
      q: 'Which of these is NOT shared between threads of the same process?',
      options: ['The heap', 'Open file descriptors', 'The stack', 'Global variables'],
      answer: 2,
      explain: 'Each thread has its own stack (plus registers and program counter). The heap, globals, code and file descriptors are shared by all threads in the process.',
    },
    {
      q: 'A browser wants a crash or exploit in one website to never affect another. What should it use for each site?',
      options: [
        'A separate process',
        'A separate thread',
        'A separate goroutine',
        'A separate callback on the event loop',
      ],
      answer: 0,
      explain: 'Only processes have separate address spaces enforced by the MMU, so a crash or memory read in one cannot reach another. That is why Chrome uses a process per site.',
    },
    {
      q: 'A program runs 4 tasks on a single-core CPU by switching between them every few milliseconds. This is…',
      options: [
        'Parallelism, but not concurrency',
        'Both concurrency and parallelism',
        'Neither',
        'Concurrency, but not parallelism',
      ],
      answer: 3,
      explain: 'The tasks overlap in time (concurrency), but only one runs at any instant, so there is no parallelism. Parallelism needs multiple cores.',
    },
    {
      q: 'Half of a program’s run time can be parallelised. By Amdahl’s law, what is the maximum speed-up with unlimited cores?',
      options: ['1.5×', '2×', '4×', 'Unlimited'],
      answer: 1,
      explain: 'Speed-up ≤ 1 / (1 − p) = 1 / 0.5 = 2×. The serial half always takes the same time, no matter how many cores you add.',
    },
    {
      q: 'In the many-to-one (N:1) threading model, what happens when one user thread makes a blocking system call?',
      options: [
        'Only that thread blocks',
        'The kernel creates a new kernel thread automatically',
        'All user threads in the process block',
        'The call is automatically made non-blocking',
      ],
      answer: 2,
      explain: 'All user threads share one kernel thread, so if it blocks in the kernel, none of them can run. This, and no multi-core use, is why 1:1 and M:N replaced N:1.',
    },
    {
      q: 'A Java 21 service spends most of each request waiting on HTTP and database calls and must handle 50,000 concurrent requests. Which is the best fit?',
      options: [
        'A fixed pool of 50,000 platform threads',
        'Virtual threads, one per request',
        'A single thread processing requests in order',
        'One process per request',
      ],
      answer: 1,
      explain: 'Virtual threads are cheap and unmount from their carrier while blocked on I/O, so tens of thousands of waiting requests cost little memory. 50,000 platform threads would waste gigabytes of stack.',
    },
    {
      q: 'A Node.js API becomes slow for every user whenever one endpoint resizes an image. What is the likely cause?',
      options: [
        'The image resize is CPU-heavy and blocks the single event-loop thread',
        'epoll cannot handle images',
        'Too many threads are context switching',
        'The kernel is out of file descriptors',
      ],
      answer: 0,
      explain: 'All JavaScript callbacks share one loop thread, so a long CPU task stalls everything else. Move it to `worker_threads` or a separate service.',
    },
  ],
  terms: {
    PID: { full: 'Process ID', desc: 'The number the OS gives each running process (see `ps`, Task Manager).' },
    TID: { full: 'Thread ID', desc: 'The number that identifies one thread; on Linux each thread is a task with its own TID.' },
    LWP: { full: 'Light-Weight Process', desc: 'Linux’s name for a thread in tools like `ps -eLf`.' },
    IPC: { full: 'Inter-Process Communication', desc: 'Ways separate processes exchange data: pipes, sockets, shared memory, message queues.' },
    MMU: { full: 'Memory Management Unit', desc: 'CPU hardware that translates virtual addresses and keeps processes’ memory apart.' },
    TLB: { full: 'Translation Lookaside Buffer', desc: 'A small CPU cache of recent virtual-to-physical address translations.' },
    RAM: { full: 'Random-Access Memory', desc: 'The computer’s fast, temporary main memory.' },
    SMT: { full: 'Simultaneous Multithreading', desc: 'One physical core runs two hardware threads at once; Intel calls it Hyper-Threading.' },
    SIMD: { full: 'Single Instruction, Multiple Data', desc: 'CPU instructions that apply one operation to many values at once.' },
    NUMA: { full: 'Non-Uniform Memory Access', desc: 'Multi-socket design where each CPU has faster access to its own local memory.' },
    POSIX: { full: 'Portable Operating System Interface', desc: 'The IEEE standard API for Unix-like systems, including pthreads.' },
    NPTL: { full: 'Native POSIX Thread Library', desc: 'Linux’s 1:1 implementation of POSIX threads in glibc.' },
    JVM: { full: 'Java Virtual Machine', desc: 'The runtime that executes Java bytecode and manages its threads and memory.' },
    JDK: { full: 'Java Development Kit', desc: 'The Java compiler, runtime and tools.' },
    JEP: { full: 'JDK Enhancement Proposal', desc: 'A numbered proposal for a new Java feature, e.g. JEP 444 virtual threads.' },
    GIL: { full: 'Global Interpreter Lock', desc: 'A lock in CPython that lets only one thread run Python bytecode at a time.' },
    GC: { full: 'Garbage Collector', desc: 'Runtime component that frees memory no longer in use.' },
    JIT: { full: 'Just-In-Time compiler', desc: 'Compiles bytecode to machine code while the program runs.' },
    IOCP: { full: 'I/O Completion Ports', desc: 'Windows API that notifies a thread pool when overlapped I/O operations complete.' },
    UI: { full: 'User Interface', desc: 'The part of a program you see and interact with.' },
  },
};

export default chapter;
