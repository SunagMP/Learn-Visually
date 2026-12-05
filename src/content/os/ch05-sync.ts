import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Race conditions (custom RaceCondition) ───────────────────────── */
const raceConditions: Lesson = {
  id: 'os-race-conditions',
  title: 'Race Conditions',
  minutes: 9,
  level: 'Beginner',
  summary: 'When two threads change the same data at the same time, updates can quietly get lost. A lock makes them take turns.',
  bigIdea: 'Two threads sharing a counter are like two kids updating one scoreboard with chalk: if they both read it before either writes, one point vanishes.',
  learn: [
    'What shared data is and why threads share it',
    'Why `counter++` is really three small steps',
    'How a lost update happens',
    'What a critical section is',
    'How locks and atomic operations fix the problem',
  ],
  visual: { type: 'custom', widget: 'RaceCondition' },
  steps: [
    {
      label: 'Sharing',
      tag: 'problem',
      title: 'Two helpers, one number',
      body:
        'A **thread** is one line of work inside a program. Many programs run several threads at once to go faster. Sometimes two threads change the same thing, like a shared counter. That is **shared data**. Here, two threads each add 1 to a counter that starts at 0. You expect 2. Watch what really happens.',
      analogy: 'Imagine two kids keeping score on one chalkboard. Each time a team scores, a kid runs up, reads the number, adds one and writes it back.',
      deeper:
        'Threads in one process share the same address space: globals, the heap and open files. That makes communication cheap, but any **mutable shared state** needs coordination. Here `counter` is a global `int` and two threads each run `counter++` once. Run sequentially the answer is always 2. Run concurrently on a multicore CPU (or with preemption on one core), the answer depends on the exact interleaving chosen by the scheduler.',
      scene: { mode: 'race' },
    },
    {
      label: 'Three steps',
      tag: 'concept',
      title: '`counter++` is not one step',
      body:
        'In your code, `counter++` looks like one tiny action. But the computer does it in **three steps**. First it **reads** the number into the CPU. Then it **adds** 1. Then it **writes** the new number back to memory. Another thread can jump in between any of these steps.',
      analogy: 'It’s like the scoreboard kid: look at the board, work out the new score in your head, then walk back and write it. Someone else can sneak up while you are thinking.',
      deeper:
        'On x86-64, `counter++` on a memory variable typically compiles to `mov eax, [counter]` / `add eax, 1` / `mov [counter], eax`, a **read-modify-write** sequence. Even a single `inc [counter]` instruction is not atomic across cores without the `lock` prefix. The thread can be preempted by a timer interrupt between any two instructions, or another core can touch the same cache line in between.',
      callout: { kind: 'key', text: 'One line of code can be several steps for the computer. Other threads can squeeze in between them.' },
      scene: { mode: 'race' },
    },
    {
      label: 'Lost update',
      tag: 'example',
      title: 'Where did the point go?',
      body:
        'Thread A reads 0. Before A writes, thread B also reads 0. A adds 1 and writes 1. B adds 1 and also writes 1. Both did their job, but the counter says **1, not 2**. One update was simply lost. This is a **race condition**: the answer depends on who gets there first.',
      analogy: 'Both kids look at the board and see 0. Both think “0 plus 1 is 1” and both write 1. Two goals were scored, but the board only shows one.',
      deeper:
        'This interleaving is the classic **lost update**: R(A)=0, R(B)=0, W(A)=1, W(B)=1. A **race condition** exists when correctness depends on the relative timing of threads. Run `counter++` a million times in each of two threads and you will typically see totals well below 2,000,000, with a different wrong value every run. That non-determinism is what makes races so hard to reproduce and debug.',
      scene: { mode: 'race' },
    },
    {
      label: 'Rare bugs',
      tag: 'tradeoff',
      title: 'Why races hide from you',
      body:
        'The scary part is that it usually works. Most of the time one thread finishes before the other starts. The bug only shows up when the timing is just wrong. That might be once in a million runs, on a busy server, at night. Testing on your laptop may never catch it.',
      analogy: 'Think of the two kids. Usually they run up at different times and all is fine. Only when two goals happen at the same moment does the score go wrong.',
      deeper:
        'Races are **Heisenbugs**: adding a `print` or attaching a debugger changes timing and can make them vanish. They appear more often under load, on more cores and on weaker memory models (ARM). Tools help: **ThreadSanitizer** (`-fsanitize=thread` in Clang/GCC), Go’s `go test -race`, Helgrind in Valgrind, and Java’s jcstress. Design-level fixes beat hoping tests find them.',
      callout: { kind: 'warn', text: 'A race can pass every test and still break later. You must design it away, not just test for it.' },
      scene: { mode: 'race' },
    },
    {
      label: 'Critical section',
      tag: 'concept',
      title: 'The danger zone: a critical section',
      body:
        'The lines of code that touch shared data are called the **critical section**. The rule is simple: only **one thread at a time** may be inside it. If A is inside, B must wait at the door. When A leaves, B can go in. This rule is called **mutual exclusion**.',
      analogy: 'It’s like one chalk stick for the scoreboard. Only the kid holding the chalk may touch the board. Everyone else waits their turn.',
      deeper:
        'A correct solution to the **critical-section problem** must give: **mutual exclusion** (at most one thread inside), **progress** (if nobody is inside, a waiting thread can enter) and **bounded waiting** (no thread waits forever). Keep critical sections short: only the shared-state access, never slow I/O, so other threads are not blocked for long.',
      scene: { mode: 'lock' },
    },
    {
      label: 'Lock',
      tag: 'technique',
      title: 'A lock makes threads take turns',
      body:
        'A **lock** (also called a **mutex**, short for “mutual exclusion”) guards the critical section. A thread **locks** it before reading the counter and **unlocks** it after writing. If B tries to lock while A holds it, B waits. Now the steps can’t mix, and the answer is always 2.',
      analogy: 'The chalk stick is the lock. Kid A takes it, reads, adds and writes. Only then does kid B get the chalk and do the same.',
      deeper:
        'With a mutex: `lock(m); counter++; unlock(m);`. In C that is `pthread_mutex_lock(&m)` / `pthread_mutex_unlock(&m)`; in C++ `std::lock_guard<std::mutex> g(m);`; in Java `synchronized (obj) { … }`; in C# `lock (obj) { … }`; in Go `mu.Lock(); defer mu.Unlock()`. The lock also acts as a **memory barrier**, so writes made inside are visible to the next thread that takes it.',
      callout: { kind: 'tip', text: 'Watch the widget: in lock mode, thread B waits until thread A has finished all three steps.' },
      scene: { mode: 'lock' },
    },
    {
      label: 'Atomic',
      tag: 'technique',
      title: 'Atomic operations: one unbreakable step',
      body:
        'For simple jobs like adding 1, the CPU has special **atomic** instructions. “Atomic” means it can’t be split. Read, add and write happen as one single step that no other thread can interrupt. It is faster than a lock for tiny jobs like counters and flags.',
      analogy: 'Imagine a magic scoreboard with a “+1” button. Press it and the score goes up instantly, with no chalk, no thinking and no gap for anyone to sneak in.',
      deeper:
        'Hardware provides atomic read-modify-write: x86 `lock xadd`, `lock cmpxchg`; ARM `ldxr/stxr` or LSE `ldadd`. Languages expose them as `std::atomic<int>::fetch_add`, Java `AtomicInteger.incrementAndGet()`, Go `atomic.AddInt64`, C# `Interlocked.Increment`. **Compare-and-swap (CAS)** is the building block for lock-free structures. Atomics avoid sleeping but still bounce the cache line between cores under heavy contention.',
      scene: { mode: 'lock' },
    },
    {
      label: 'Beyond counters',
      tag: 'example',
      title: 'Races are everywhere, not just counters',
      body:
        'Races happen with any shared thing. Two people booking the last cinema seat. Two threads adding to the same list. A program checking “does this file exist?” and then creating it, while another program does the same. Whenever you **check, then act**, someone can change things in between.',
      analogy: 'It’s like two kids both seeing one cookie left in the jar. Both say “I’ll take it!” and reach in at once. Only one can win, so you need a rule.',
      deeper:
        'Common race patterns: **check-then-act** (`if (!exists) create()`), **read-modify-write** (`balance -= x`), and **TOCTOU** (time-of-check to time-of-use) on files, a classic security hole. Fixes: do it atomically in one call (`open(path, O_CREAT | O_EXCL)`), use database transactions or `SELECT … FOR UPDATE`, use `ConcurrentHashMap.computeIfAbsent`, or avoid sharing entirely by passing messages (Go channels, actors).',
      callout: { kind: 'key', text: 'Whenever you “check, then act” on shared data, ask: could someone change it in between?' },
      scene: { mode: 'race' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Threads can share data, like one counter.\n- `counter++` is three steps: read, add, write.\n- If threads mix those steps, an update gets lost.\n- The code touching shared data is the **critical section**: one thread at a time.\n- Fix it with a **lock** or an **atomic** operation.',
      deeper:
        '- Shared mutable state + concurrency + non-atomic operations = **race condition**.\n- Read-modify-write and check-then-act sequences are the usual culprits.\n- Protect critical sections with a mutex; use atomics (`fetch_add`, CAS) for single-word updates.\n- Races are timing-dependent: use ThreadSanitizer or `go test -race`, and prefer designs that avoid sharing.',
      scene: { mode: 'lock' },
    },
  ],
  devNotes: [
    'Run your tests with a race detector: `go test -race`, Clang/GCC `-fsanitize=thread`, or Java’s jcstress for low-level code.',
    'Use the atomic types your language provides (`AtomicInteger`, `std::atomic`, `Interlocked`) for counters and flags instead of plain variables.',
    '`volatile` in Java/C# gives visibility, not atomicity: `volatile int x; x++` is still a race.',
    'In web apps the same bug appears across processes: two requests read a row, both update it. Use transactions, row locks or optimistic concurrency (a version column).',
    'Prefer immutability and message passing; data that is never shared and mutated cannot race.',
  ],
  interview: [
    {
      q: 'What is a race condition? Give an example.',
      a: 'A race condition is a bug where the result depends on the timing or interleaving of concurrent threads. The classic example is two threads doing `counter++`: each reads the value, increments it in a register and writes it back. If both read 0 before either writes, both write 1 and one increment is lost. Fix it with a mutex or an atomic increment.',
    },
    {
      q: 'What three properties must a critical-section solution satisfy?',
      a: '**Mutual exclusion**: at most one thread executes in the critical section at a time. **Progress**: if no thread is inside and some want to enter, one of them must be allowed in without indefinite delay. **Bounded waiting**: there is a limit on how many times others can enter before a waiting thread gets its turn, so nobody starves.',
    },
    {
      q: 'When would you use an atomic instead of a mutex?',
      a: 'Use atomics for a single-word update such as a counter, flag or pointer swap, where hardware instructions (`lock xadd`, CAS) do the job without blocking or a syscall. Use a mutex when you must update several fields together or run multi-step logic consistently. Atomics compose poorly: two separate atomic operations together are not atomic.',
    },
  ],
  pitfalls: [
    'Thinking a single line of code like `x++` or `list.append()` is automatically thread-safe.',
    'Believing a bug is fixed because it stopped appearing after adding logging; the timing just changed.',
    'Locking only the writes but reading the shared data without the lock, which can still see torn or stale values.',
  ],
};

/* ───────────────────────── Lesson: Locks, semaphores, condition variables (sequence) ───────────────────────── */
const locksSemaphores: Lesson = {
  id: 'os-locks-semaphores',
  title: 'Locks, Semaphores & Monitors',
  minutes: 12,
  level: 'Intermediate',
  summary: 'The OS gives threads a toolbox for taking turns: mutexes, spinlocks, semaphores, condition variables and monitors.',
  bigIdea: 'Synchronization tools are like a café bathroom: a single key (mutex), a bowl of numbered keys (semaphore), and a “ring me when it’s free” buzzer (condition variable).',
  learn: [
    'How a mutex lets one thread in at a time',
    'Spinning vs sleeping while you wait',
    'Counting and binary semaphores',
    'Condition variables: waiting for something to become true',
    'Monitors and `synchronized` / `lock` in real languages',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'a', label: 'Thread A', kind: 'thread' },
      { id: 'l', label: 'Lock / Kernel', kind: 'lock' },
      { id: 'b', label: 'Thread B', kind: 'thread' },
    ],
    messages: [
      { from: 'a', to: 'l', label: 'lock()  → got it', tone: 'ok', detail: 'Lock was free, A owns it now' },
      { from: 'b', to: 'l', label: 'lock()  → busy', tone: 'bad', detail: 'A holds it, B must wait' },
      { from: 'b', to: 'l', label: 'B waits: spin or sleep?', tone: 'ctrl', note: true },
      { from: 'a', to: 'l', label: 'unlock()', tone: 'ctrl', detail: 'A leaves the critical section' },
      { from: 'l', to: 'b', label: 'wake up: lock is yours', tone: 'res', detail: 'Kernel moves B to the ready queue' },
      { from: 'a', to: 'b', label: 'Semaphore: 3 permits', tone: 'data', note: true },
      { from: 'a', to: 'l', label: 'wait()  count 3 → 2', tone: 'req', detail: 'Also called P() or acquire()' },
      { from: 'b', to: 'l', label: 'wait()  count 2 → 1', tone: 'req' },
      { from: 'b', to: 'l', label: 'cond.wait(): queue empty', tone: 'ctrl', detail: 'Releases the lock and sleeps' },
      { from: 'a', to: 'l', label: 'push item; cond.signal()', tone: 'data', detail: 'Something B waits for is now true' },
      { from: 'l', to: 'b', label: 'wake B, re-lock, recheck', tone: 'ok', detail: 'B rechecks the condition in a loop' },
    ],
  },
  steps: [
    {
      label: 'Turns',
      tag: 'problem',
      title: 'We need a fair way to take turns',
      body:
        'You saw that threads must take turns in the **critical section** (the code that touches shared data). But how does a thread know if it’s allowed in? It needs a tool that says “busy” or “free”. The OS and the CPU give us a whole toolbox for this. Let’s open it.',
      analogy: 'Think of a café with one bathroom. Customers need some way to know if it’s free, and a fair way to wait if it isn’t.',
      deeper:
        'Synchronization primitives are built in layers. At the bottom are **atomic hardware instructions** (test-and-set, compare-and-swap). On top sit **spinlocks**, then kernel-assisted **sleeping locks** (Linux **futex**, Windows `SRWLOCK`/critical sections), and above them **semaphores**, **condition variables** and language-level **monitors**. Each trades off latency, CPU use and expressiveness.',
      scene: { upTo: 0 },
    },
    {
      label: 'Mutex',
      tag: 'concept',
      title: 'A mutex: one key, one person',
      body:
        'A **mutex** is a lock with one owner at a time. Thread A calls `lock()`. The lock is free, so A gets it and goes in. Now thread B calls `lock()`. The answer is “busy”, so B has to wait. Only the thread that locked it should unlock it.',
      analogy: 'It’s like the bathroom key hanging at the counter. Grab it and the room is yours. The next person sees the empty hook and has to wait.',
      deeper:
        'A **mutex** has **ownership**: the thread that locks must unlock. That enables priority inheritance and error checks (`PTHREAD_MUTEX_ERRORCHECK`). Locking a normal mutex twice from the same thread deadlocks; a **recursive mutex** (`std::recursive_mutex`, Java’s `ReentrantLock`, `synchronized`) allows re-entry with a count. Variants: **reader-writer locks** (`pthread_rwlock_t`, `std::shared_mutex`) let many readers in at once.',
      scene: { upTo: 2 },
    },
    {
      label: 'Spin vs sleep',
      tag: 'tradeoff',
      title: 'Waiting: spin or sleep?',
      body:
        'B can wait in two ways. A **spinlock** keeps asking “free yet? free yet?” in a tight loop. That wastes the CPU, but reacts instantly. A **sleeping lock** asks the OS to put B to sleep and wake it later. That saves the CPU, but waking up takes a little time.',
      analogy: 'Spinning is like standing at the bathroom door, rattling the handle every second. Sleeping is like sitting down with a coffee and asking the waiter to tell you when it’s free.',
      deeper:
        'A **spinlock** loops on an atomic test-and-set: great when the hold time is shorter than a context switch (~1–5 µs) and you are on a multicore machine. It is used heavily *inside* the kernel, where sleeping may be impossible (interrupt context). A **sleeping lock** blocks the thread; Linux `pthread_mutex` uses a **futex**: a fast user-space CAS when uncontended, a `futex(FUTEX_WAIT)` syscall only when it must sleep. Many mutexes spin briefly, then sleep (adaptive).',
      callout: { kind: 'tip', text: 'Spin only for very short waits. On a computer with a single core, spinning is pointless: the thread holding the lock can’t run while you spin.' },
      scene: { upTo: 3, hi: [2] },
    },
    {
      label: 'Unlock',
      tag: 'technique',
      title: 'Unlock, and the next one goes in',
      body:
        'When A finishes, it calls `unlock()`. If B was sleeping, the **kernel** (the boss part of the OS) wakes it and hands it the lock. Now B can go in safely. Always unlock, even when something goes wrong, or everyone waiting will be stuck forever.',
      analogy: 'You leave the bathroom and hang the key back on the hook. The waiter taps the next customer: “It’s your turn.”',
      deeper:
        'On unlock, a futex-based mutex sees waiters and calls `futex(FUTEX_WAKE, 1)`, moving one blocked thread to the run queue. Forgetting to unlock (an early `return`, an exception) leaves the lock held forever. Use **RAII** or scoped constructs: C++ `std::lock_guard`/`std::scoped_lock`, Java `try { … } finally { lock.unlock(); }`, Python `with lock:`, C# `lock` or `using`, Go `defer mu.Unlock()`.',
      scene: { upTo: 5, hi: [3, 4] },
    },
    {
      label: 'Semaphore',
      tag: 'concept',
      title: 'A semaphore: a bowl of keys',
      body:
        'A **semaphore** is a counter that guards something with several spaces. Say the café has 3 bathrooms, so the count starts at 3. Each thread that enters calls `wait()` and the count goes down by 1. Leaving calls `signal()`, and it goes back up. At 0, newcomers must wait.',
      analogy: 'Imagine a bowl with 3 bathroom keys. Take one to go in, put it back when you leave. If the bowl is empty, you wait for someone to return a key.',
      deeper:
        'Dijkstra’s semaphore (1965) is an integer with two atomic operations: **P / wait / down** (decrement, block if it would go below 0) and **V / signal / post / up** (increment, wake a waiter). APIs: POSIX `sem_wait`/`sem_post`, Java `Semaphore.acquire()/release()`, C# `SemaphoreSlim`, Python `threading.Semaphore`. Typical use: limit concurrency, e.g. at most 10 open database connections or 4 parallel downloads.',
      scene: { upTo: 8, hi: [6, 7] },
    },
    {
      label: 'Binary',
      tag: 'tradeoff',
      title: 'Binary semaphore vs mutex',
      body:
        'A semaphore that only counts 0 or 1 is called a **binary semaphore**. It looks just like a mutex, but there’s a difference. A mutex belongs to the thread that locked it. A semaphore has no owner. Any thread can signal it, which makes it good for “I’m done, you can go now” messages.',
      analogy: 'A mutex is your personal bathroom key that only you return. A binary semaphore is more like a doorbell: anyone can ring it to say “come in now”.',
      deeper:
        'Because semaphores have **no owner**, they are suited to **signalling between threads** (thread A posts when data is ready; thread B waits). Mutexes have ownership, which allows priority inheritance, deadlock detection and recursive locking. Using a binary semaphore as a mutex works but loses those safeguards. In the Linux kernel, `struct mutex` is preferred over semaphores for mutual exclusion for exactly this reason.',
      callout: { kind: 'key', text: 'Mutex = one owner who must unlock. Semaphore = a counter anyone can raise or lower.' },
      scene: { upTo: 8, hi: [5] },
    },
    {
      label: 'Cond var',
      tag: 'concept',
      title: 'Condition variables: “wake me when…”',
      body:
        'Sometimes a thread needs to wait for something to become true, like “the queue has an item”. A **condition variable** lets it sleep until another thread says “it’s ready”. B calls `wait()`, which unlocks the lock and sleeps. A adds an item and calls `signal()`. B wakes up and checks again.',
      analogy: 'It’s like a restaurant buzzer. You don’t stand at the counter asking “is my food ready?”. You sit down, and the buzzer rings when it is.',
      deeper:
        'A condition variable is always used with a mutex: `lock(m); while (queue.empty()) cv.wait(m); item = queue.pop(); unlock(m);`. `wait` atomically releases `m` and sleeps, then re-acquires `m` before returning. Always wait in a **`while` loop**, not an `if`: wakeups can be **spurious**, and another thread may grab the item first. Use `signal`/`notify_one` to wake one waiter, `broadcast`/`notify_all` to wake all.',
      scene: { upTo: 11, hi: [8, 9, 10] },
    },
    {
      label: 'Monitor',
      tag: 'concept',
      title: 'Monitors: the lock is built in',
      body:
        'Remembering to lock and unlock is easy to forget. A **monitor** bundles the data, the lock and the waiting together. Every method on it locks automatically when you enter and unlocks when you leave. You just write normal code, and the language keeps the turns fair.',
      analogy: 'Think of a bathroom with an automatic door. It locks behind you when you walk in and unlocks when you walk out. No key to forget.',
      deeper:
        'A **monitor** (Hoare, Brinch Hansen, 1970s) is an object whose methods execute with mutual exclusion plus condition variables for waiting. Java’s every object is a monitor: `synchronized` methods/blocks with `wait()`, `notify()`, `notifyAll()`. C# offers `lock` plus `Monitor.Wait/Pulse`. Most monitors use **Mesa semantics**: a signalled thread just becomes runnable and must recheck its condition, which is why the `while` loop matters.',
      scene: { upTo: 11, hi: [0, 3] },
    },
    {
      label: 'In code',
      tag: 'example',
      title: 'What it looks like in your language',
      body:
        'You rarely build these tools yourself. Your language has them ready. In Java and C#, you wrap code in `synchronized` or `lock`. In Python you write `with lock:`. In Go you call `mu.Lock()`. Under the hood they all use the same ideas and the OS’s help.',
      analogy: 'It’s like every café using the same kind of bathroom key, just with a different keyring. The idea is the same everywhere.',
      deeper:
        '- **Java**: `synchronized`, `ReentrantLock`, `Semaphore`, `Condition`, `java.util.concurrent` queues.\n- **C#**: `lock`, `SemaphoreSlim`, `Monitor`, `ReaderWriterLockSlim`.\n- **C++**: `std::mutex`, `std::counting_semaphore` (C++20), `std::condition_variable`.\n- **Python**: `threading.Lock`, `Semaphore`, `Condition`; `asyncio.Lock` for coroutines.\n- **Go**: `sync.Mutex`, `sync.RWMutex`, `sync.Cond`, and channels as the idiomatic choice.\n\nOn Linux, all of these sleep via `futex`; on Windows via `WaitOnAddress`/kernel events.',
      callout: { kind: 'tip', text: 'Before writing your own lock code, check for a ready-made thread-safe queue or map in your language. It’s usually safer.' },
      scene: { upTo: 11 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **mutex** lets one thread in at a time, and only its owner unlocks it.\n- A **spinlock** keeps checking; a sleeping lock lets the OS wake you.\n- A **semaphore** is a counter for several spaces.\n- A **condition variable** says “wake me when it’s ready”.\n- A **monitor** locks and unlocks for you.',
      deeper:
        '- Mutex: ownership, optional recursion, futex-backed on Linux.\n- Spinlock: busy-wait, for very short holds and kernel contexts.\n- Semaphore: `P`/`V` counter, no owner, used to limit concurrency and to signal.\n- Condition variable: always with a mutex, always wait in a `while` loop.\n- Monitor: mutual exclusion + condition variables built into a language construct (`synchronized`, `lock`).',
      scene: { upTo: 11 },
    },
  ],
  devNotes: [
    'Always release locks with a scoped construct (`with`, `using`, `lock_guard`, `defer`, `try/finally`) so exceptions and early returns can’t leak a held lock.',
    'Wait on condition variables inside a `while (!condition)` loop; spurious wakeups and stolen wakeups are real.',
    'Use a semaphore to cap concurrency (e.g. max 8 parallel HTTP calls) instead of hand-rolled counters.',
    'Hold locks for as little time as possible; never do network or disk I/O while holding a hot lock.',
    'Prefer high-level thread-safe structures (`BlockingQueue`, `ConcurrentHashMap`, Go channels) over raw primitives.',
  ],
  interview: [
    {
      q: 'What is the difference between a mutex and a semaphore?',
      a: 'A **mutex** provides mutual exclusion with ownership: only the locking thread may unlock, enabling recursion checks and priority inheritance. A **semaphore** is a counter with `wait`/`signal` and no owner; a counting semaphore allows up to N concurrent holders, and any thread can signal. Use a mutex to protect data and a semaphore to limit concurrency or signal events.',
    },
    {
      q: 'When is a spinlock better than a sleeping mutex?',
      a: 'When the expected hold time is shorter than the cost of sleeping and waking (a context switch, a few microseconds), and the waiter runs on a different core than the holder. Kernels use spinlocks in interrupt handlers where sleeping is not allowed. On a single core, or with long hold times, spinning only burns CPU; modern mutexes spin briefly, then sleep.',
    },
    {
      q: 'Why must you call `wait()` on a condition variable inside a loop?',
      a: 'Because waking does not guarantee the condition is true. Under Mesa semantics the signalled thread only becomes runnable; another thread may run first and consume the item. Implementations also allow **spurious wakeups**. So the pattern is `while (!ready) cv.wait(lock);`, rechecking the predicate after every wake while holding the mutex.',
    },
    {
      q: 'What is a futex?',
      a: 'A Linux “fast user-space mutex”: an integer in shared memory plus the `futex()` syscall. Lock and unlock use atomic CAS in user space with no syscall when uncontended. Only when a thread must block does it call `futex(FUTEX_WAIT)`, and the unlocker calls `FUTEX_WAKE` if there are waiters. glibc builds `pthread_mutex`, condition variables and semaphores on it.',
    },
  ],
  pitfalls: [
    'Using `if` instead of `while` around a condition-variable wait.',
    'Calling `signal()` without holding the lock or before changing the shared state, causing missed wakeups.',
    'Using a spinlock in user code on an oversubscribed machine, burning CPU while the holder is descheduled.',
    'Forgetting that Java’s `synchronized` and C#’s `lock` are re-entrant but `pthread_mutex` (default) and Go’s `sync.Mutex` are not.',
  ],
};

/* ───────────────────────── Lesson: Classic synchronization problems (topology) ───────────────────────── */
const pcNodes = ['prod', 'buf', 'cons'];
const rwNodes = ['r1', 'r2', 'r3', 'data', 'w'];
const dpNodes = ['p1', 'p2', 'p3', 'p4', 'p5', 'waiter'];

const classicProblems: Lesson = {
  id: 'os-classic-problems',
  title: 'Classic Synchronization Problems',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Three famous puzzles, the bakery shelf, the library and the dinner table, show every tricky part of making threads cooperate.',
  bigIdea: 'Classic sync problems are like everyday sharing puzzles: a baker and a shopper sharing a shelf, readers and an editor sharing a book, and five friends sharing five chopsticks.',
  learn: [
    'The producer–consumer problem with a bounded buffer',
    'How semaphores track empty and full slots',
    'The readers–writers problem and starvation',
    'The dining philosophers and how they can get stuck',
    'Simple ways to solve each puzzle',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'prod', kind: 'process', x: 150, y: 210, label: 'Producer', sub: 'the baker', info: 'Makes items and puts them into the buffer.' },
      { id: 'buf', kind: 'queue', x: 400, y: 210, label: 'Buffer', sub: '5 slots', info: 'A bounded buffer: a fixed-size queue shared by producer and consumer.' },
      { id: 'cons', kind: 'process', x: 650, y: 210, label: 'Consumer', sub: 'the shopper', info: 'Takes items out of the buffer and uses them.' },
      { id: 'r1', kind: 'thread', x: 150, y: 100, label: 'Reader 1', info: 'Only looks at the data, never changes it.' },
      { id: 'r2', kind: 'thread', x: 150, y: 220, label: 'Reader 2', info: 'Only looks at the data, never changes it.' },
      { id: 'r3', kind: 'thread', x: 150, y: 340, label: 'Reader 3', info: 'Only looks at the data, never changes it.' },
      { id: 'data', kind: 'file', x: 410, y: 220, label: 'Shared data', sub: 'e.g. a price list', info: 'Many can read at once; a writer needs it alone.' },
      { id: 'w', kind: 'thread', x: 660, y: 220, label: 'Writer', info: 'Changes the data, so it must be alone.' },
      { id: 'p1', kind: 'thread', x: 400, y: 60, label: 'Phil 1', info: 'Needs the forks on both sides to eat.' },
      { id: 'p2', kind: 'thread', x: 560, y: 175, label: 'Phil 2', info: 'Needs the forks on both sides to eat.' },
      { id: 'p3', kind: 'thread', x: 500, y: 360, label: 'Phil 3', info: 'Needs the forks on both sides to eat.' },
      { id: 'p4', kind: 'thread', x: 300, y: 360, label: 'Phil 4', info: 'Needs the forks on both sides to eat.' },
      { id: 'p5', kind: 'thread', x: 240, y: 175, label: 'Phil 5', info: 'Needs the forks on both sides to eat.' },
      { id: 'waiter', kind: 'user', x: 400, y: 225, label: 'Waiter', sub: 'max 4 seated', info: 'An arbitrator that only lets four philosophers reach for forks at once.' },
    ],
    links: [
      { from: 'prod', to: 'buf', label: 'put' },
      { from: 'buf', to: 'cons', label: 'take' },
      { from: 'r1', to: 'data', label: 'read' },
      { from: 'r2', to: 'data', label: 'read' },
      { from: 'r3', to: 'data', label: 'read' },
      { from: 'w', to: 'data', label: 'write' },
      { from: 'p1', to: 'p2', label: 'fork' },
      { from: 'p2', to: 'p3', label: 'fork' },
      { from: 'p3', to: 'p4', label: 'fork' },
      { from: 'p4', to: 'p5', label: 'fork' },
      { from: 'p5', to: 'p1', label: 'fork' },
      { from: 'waiter', to: 'p1', dashed: true },
      { from: 'waiter', to: 'p2', dashed: true },
      { from: 'waiter', to: 'p3', dashed: true },
      { from: 'waiter', to: 'p4', dashed: true },
      { from: 'waiter', to: 'p5', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Puzzles',
      tag: 'problem',
      title: 'Three famous sharing puzzles',
      body:
        'Computer scientists love three little puzzles about sharing. Each one shows a different way threads can trip over each other. If you understand these three, you understand most real problems. The first one is about a **producer** (someone who makes things) and a **consumer** (someone who uses them).',
      analogy: 'Think of a bakery. The baker puts fresh bread on a shelf, and shoppers take bread off it. The shelf only has room for 5 loaves.',
      deeper:
        'The three canonical problems are **producer–consumer** (bounded buffer, Dijkstra 1965/1972), **readers–writers** (Courtois, Heymans and Parnas, 1971) and **dining philosophers** (Dijkstra 1965, retold by Hoare). They are test cases for any synchronization primitive and map directly onto real systems: work queues, caches and configuration, and multi-lock resource acquisition.',
      scene: {
        hide: [...rwNodes, ...dpNodes],
        notes: [{ at: 'buf', text: 'Shelf with room\nfor 5 loaves', pos: 'top' }],
      },
    },
    {
      label: 'Buffer',
      tag: 'concept',
      title: 'Producer–consumer: a shared shelf',
      body:
        'The producer makes items and puts them in a **buffer** (a waiting area with a fixed number of slots). The consumer takes them out. They work at different speeds. Two rules matter. The producer must wait if the buffer is **full**. The consumer must wait if it is **empty**. And they must not grab the same slot at once.',
      analogy: 'The baker can’t squeeze a sixth loaf onto a full shelf, so they wait. A shopper finding an empty shelf waits for the next loaf.',
      deeper:
        'A **bounded buffer** is a fixed-size circular queue with `in` and `out` indexes. Constraints: no overflow (producer blocks when full), no underflow (consumer blocks when empty), and mutual exclusion on the queue indexes. Real examples: a Unix pipe (64 KiB buffer on Linux; `write` blocks when full), a logging queue, a thread pool’s task queue, Kafka partitions, and Go’s buffered channels `make(chan T, 5)`.',
      scene: {
        hide: [...rwNodes, ...dpNodes],
        active: ['prod', 'cons'],
        packets: [
          { path: ['prod', 'buf'], label: 'bread', tone: 'data' },
          { path: ['prod', 'buf'], label: 'bread', tone: 'data', delay: 1.2 },
          { path: ['buf', 'cons'], label: 'bread', tone: 'res', delay: 2.4 },
        ],
      },
    },
    {
      label: 'Semaphores',
      tag: 'technique',
      title: 'Counting empty and full slots',
      body:
        'We solve it with three tools. A semaphore called **empty** counts free slots and starts at 5. One called **full** counts loaves and starts at 0. A **mutex** (a one-at-a-time lock) guards the shelf itself. The producer waits on empty and signals full. The consumer does the opposite.',
      analogy: 'Imagine two scoreboards by the shelf: “free spaces” and “loaves ready”. The baker checks free spaces before baking in. The shopper checks loaves ready before reaching.',
      deeper:
        'Producer: `wait(empty); lock(m); put(item); unlock(m); signal(full);`\nConsumer: `wait(full); lock(m); item = take(); unlock(m); signal(empty);`\n\nOrder matters: doing `lock(m)` **before** `wait(empty)` can deadlock, since the producer sleeps holding the mutex the consumer needs. With condition variables the same logic is two predicates, `notFull` and `notEmpty`, checked in `while` loops.',
      callout: { kind: 'key', text: 'One counter for free spaces, one for ready items, and a lock for the shelf itself.' },
      scene: {
        hide: [...rwNodes, ...dpNodes],
        active: ['buf'],
        tables: [
          {
            title: 'Bounded buffer state',
            cols: ['Tool', 'Start', 'Means'],
            rows: [
              ['empty', '5', 'free slots'],
              ['full', '0', 'items ready'],
              ['mutex', '1', 'shelf in use?'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Full',
      tag: 'example',
      title: 'When the shelf is full',
      body:
        'Say the baker is fast and the shopper is slow. Soon all 5 slots are full and **empty** reaches 0. The baker calls `wait(empty)` and the OS puts it to sleep. No CPU is wasted. When the shopper takes a loaf, it signals empty, and the baker wakes up to add another.',
      analogy: 'The baker sees a full shelf, sits down for a rest, and the shop bell wakes them the moment a loaf is sold.',
      deeper:
        'This is **back-pressure**: a fast producer is automatically throttled to the consumer’s rate instead of filling memory. Unbounded queues hide the problem until you run out of RAM. In practice: bounded `ArrayBlockingQueue` in Java, `asyncio.Queue(maxsize=…)` in Python, buffered channels in Go, and TCP flow control are all bounded buffers with blocking producers.',
      scene: {
        hide: [...rwNodes, ...dpNodes],
        active: ['prod'],
        dim: ['cons'],
        notes: [
          { at: 'prod', text: 'Shelf full:\nbaker sleeps 💤', tone: 'ctrl', pos: 'bottom' },
          { at: 'buf', text: 'empty = 0\nfull = 5', tone: 'data', pos: 'top' },
        ],
      },
    },
    {
      label: 'Readers',
      tag: 'concept',
      title: 'Readers–writers: a shared book',
      body:
        'The second puzzle has some threads that only **read** the data and one that **writes** (changes) it. Reading together is totally fine: looking never breaks anything. So we let many readers in at the same time. That’s much faster than making readers wait in line one by one.',
      analogy: 'Think of a library notice board. Lots of kids can read it at once. Nobody gets confused, because nobody is changing it.',
      deeper:
        'Reads don’t conflict with reads, only with writes. A **reader–writer lock** allows either many concurrent readers **or** one exclusive writer. Implementations: `pthread_rwlock_t`, C++ `std::shared_mutex` (`shared_lock` vs `unique_lock`), Java `ReentrantReadWriteLock` and `StampedLock`, Go `sync.RWMutex`, Linux kernel `rwlock_t` and **RCU** (read-copy-update) for read-mostly data.',
      scene: {
        hide: [...pcNodes, ...dpNodes],
        active: ['r1', 'r2', 'r3', 'data'],
        dim: ['w'],
        packets: [
          { path: ['data', 'r1'], label: 'read', tone: 'res' },
          { path: ['data', 'r2'], label: 'read', tone: 'res' },
          { path: ['data', 'r3'], label: 'read', tone: 'res' },
        ],
      },
    },
    {
      label: 'Writer',
      tag: 'tradeoff',
      title: 'The writer must be alone, and may starve',
      body:
        'A writer must be **alone**. If someone reads while the writer is halfway through, they see a mix of old and new. So the writer waits until all readers leave. But if new readers keep arriving, the writer might wait forever. Waiting forever is called **starvation**. A fair fix: once a writer is waiting, new readers queue behind it.',
      analogy: 'The teacher wants to update the notice board but can’t while kids are reading. If kids keep crowding in, the teacher never gets a turn, so the teacher says “no new readers until I’m done”.',
      deeper:
        'The **first readers–writers problem** (reader preference) can starve writers; the **second** (writer preference) can starve readers. Practical locks are usually writer-preferring or fair (FIFO). Java’s `ReentrantReadWriteLock(true)` is fair; Go’s `RWMutex` blocks new readers once a writer waits. Under heavy write load, an RW lock can be slower than a plain mutex because of its extra bookkeeping.',
      callout: { kind: 'warn', text: 'Being fast for readers can make writers wait forever. A good lock gives the waiting writer a turn.' },
      scene: {
        hide: [...pcNodes, ...dpNodes],
        active: ['w'],
        dim: ['r1', 'r2', 'r3'],
        hot: ['w-data'],
        packets: [{ path: ['w', 'data'], label: 'update', tone: 'data' }],
        notes: [{ at: 'w', text: 'Alone, please!', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Philosophers',
      tag: 'problem',
      title: 'Dining philosophers: five friends, five forks',
      body:
        'Five philosophers sit round a table. Between each pair lies one fork, so there are 5 forks. To eat spaghetti, a philosopher needs **both** forks next to them. They think, get hungry, pick up forks, eat, then put them down. Each fork is like a lock that two neighbours share.',
      analogy: 'Imagine five friends at a round table with one chopstick between each pair. You need two chopsticks to eat, so you must share with the friends next to you.',
      deeper:
        'Each philosopher is a thread, each fork a mutex shared with one neighbour. The naive algorithm, `lock(left); lock(right); eat(); unlock(right); unlock(left);`, models any code that must hold **two or more locks at once**: transferring money between two accounts, moving a file between two directories, or joining two database rows under row locks.',
      scene: {
        hide: [...pcNodes, ...rwNodes, 'waiter'],
        active: ['p1', 'p2', 'p3', 'p4', 'p5'],
      },
    },
    {
      label: 'Stuck',
      tag: 'example',
      title: 'Everyone grabs the left fork…',
      body:
        'What if all five get hungry at the same moment? Each picks up the fork on their **left**. Now every fork is taken. Each one waits for the fork on the right, which a neighbour is holding. Nobody can eat, and nobody will let go. They are stuck forever. This is a **deadlock**.',
      analogy: 'All five friends grab their left chopstick at once and wait politely for the right one. Everyone waits for everyone, so dinner never happens.',
      deeper:
        'All four Coffman conditions hold: forks are exclusive (**mutual exclusion**), each holds one and waits for another (**hold and wait**), forks can’t be taken away (**no preemption**), and the waits form a ring P1 → P2 → … → P5 → P1 (**circular wait**). The next lesson covers deadlock in depth. Variants that “put the fork down and retry” risk **livelock** instead.',
      scene: {
        hide: [...pcNodes, ...rwNodes, 'waiter'],
        hot: ['p1-p2', 'p2-p3', 'p3-p4', 'p4-p5', 'p5-p1'],
        notes: [
          { at: 'p1', text: 'Holding left,\nwaiting right…', tone: 'bad', pos: 'right' },
          { at: 'p4', text: 'Everyone waits\nfor everyone!', tone: 'bad', pos: 'left' },
        ],
      },
    },
    {
      label: 'Fixes',
      tag: 'technique',
      title: 'How the friends get to eat',
      body:
        'There are simple fixes. **Number the forks** and always pick up the lower number first. Then one person reaches right first, and the circle breaks. Or add a **waiter** who lets only 4 people reach for forks at once, so someone always gets two. Or grab both forks together, or neither.',
      analogy: 'A waiter stands by the table and says “only four of you may pick up chopsticks right now”. With one friend waiting, someone always gets a full pair.',
      deeper:
        '- **Resource ordering**: acquire locks in a global order (lowest fork id first). This breaks circular wait and is the standard real-world fix.\n- **Arbitrator**: a semaphore initialised to 4 limits who may try.\n- **All-or-nothing**: `std::scoped_lock(a, b)` / `std::lock` acquire several mutexes with a deadlock-avoiding algorithm.\n- **Chandy/Misra**: “dirty/clean” forks passed by messages, which scales to arbitrary graphs.',
      callout: { kind: 'tip', text: 'In your own code: if you ever need two locks, always take them in the same order everywhere.' },
      scene: {
        hide: [...pcNodes, ...rwNodes],
        active: ['waiter', 'p2', 'p4'],
        dim: ['p5'],
        packets: [
          { path: ['waiter', 'p2'], label: 'go', tone: 'ok' },
          { path: ['waiter', 'p4'], label: 'go', tone: 'ok', delay: 0.6 },
        ],
        notes: [{ at: 'p5', text: 'Waits a moment', tone: 'ctrl', pos: 'left' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Producer–consumer**: a shared shelf; wait when full, wait when empty.\n- Two counters (empty, full) plus a lock solve it.\n- **Readers–writers**: many readers together, one writer alone.\n- **Dining philosophers**: grabbing locks in a circle causes deadlock.\n- Fix it with a fixed order or a waiter.',
      deeper:
        '- Bounded buffer: `empty`/`full` semaphores + mutex, or a blocking queue; gives back-pressure.\n- Readers–writers: RW locks; choose reader-, writer-preferring or fair policy to control starvation.\n- Dining philosophers: the template for multi-lock deadlock; fix with lock ordering, an arbitrator or atomic multi-lock acquisition.',
      scene: {
        hide: [...pcNodes, ...rwNodes],
        active: ['p1', 'p2', 'p3', 'p4', 'p5', 'waiter'],
      },
    },
  ],
  devNotes: [
    'Reach for a bounded blocking queue (`ArrayBlockingQueue`, `asyncio.Queue(maxsize)`, a buffered Go channel) before hand-writing producer–consumer code.',
    'Unbounded queues are a memory leak waiting to happen under load; bound them and decide what happens when full (block, drop, or reject).',
    'Use RW locks only for read-heavy data with non-trivial read sections; for tiny reads a plain mutex or atomics is often faster.',
    'Define a global lock order (e.g. by account id) whenever code takes more than one lock, and document it.',
  ],
  interview: [
    {
      q: 'Solve the bounded-buffer producer–consumer problem with semaphores.',
      a: 'Use `empty = N`, `full = 0` and a mutex. Producer: `wait(empty); lock; insert; unlock; signal(full)`. Consumer: `wait(full); lock; remove; unlock; signal(empty)`. The counting semaphores block on full/empty; the mutex protects the indexes. Taking the mutex before `wait(empty)` would deadlock, because the producer would sleep while holding the lock.',
    },
    {
      q: 'What is the readers–writers problem and what is the starvation risk?',
      a: 'Many threads may read shared data concurrently, but a writer needs exclusive access. With reader preference, a steady stream of readers keeps the count above zero so a writer waits forever. With writer preference, readers can starve. Fair or writer-preferring RW locks block new readers once a writer is queued.',
    },
    {
      q: 'Why do the dining philosophers deadlock, and what is the simplest fix?',
      a: 'If all philosophers pick up their left fork at once, each holds one and waits for the other, forming a circular wait with no preemption. The simplest fix is a global ordering: always pick up the lower-numbered fork first. Then the last philosopher reaches for the right fork first, breaking the cycle. An arbitrator letting only N-1 sit also works.',
    },
  ],
  pitfalls: [
    'Acquiring the buffer mutex before waiting on the `empty`/`full` semaphore, causing deadlock.',
    'Using an RW lock and then upgrading a read lock to a write lock in two threads at once, which deadlocks in most implementations.',
    'Assuming “put the fork down and retry” fixes deadlock; without randomized backoff it can livelock.',
  ],
};

/* ───────────────────────── Lesson: Deadlock (topology) ───────────────────────── */
const dlNodes = ['p1', 'r1', 'p2', 'r2', 'os'];
const piNodes = ['hi', 'bus', 'lo', 'mid'];

const deadlock: Lesson = {
  id: 'os-deadlock',
  title: 'Deadlock, Livelock & Priority Inversion',
  minutes: 15,
  level: 'Advanced',
  summary: 'When threads wait for each other in a circle, nothing moves. Learn the four conditions, how to prevent, avoid and detect deadlock, and two cousins: livelock and priority inversion.',
  bigIdea: 'A deadlock is like a four-way traffic jam where every car waits for the one in front, and none can back up.',
  learn: [
    'What a deadlock is, with a two-thread example',
    'The four Coffman conditions',
    'Drawing a resource-allocation graph',
    'Prevention, avoidance (the banker’s algorithm) and detection',
    'Livelock and priority inversion (the Mars Pathfinder story)',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'p1', kind: 'process', x: 420, y: 100, label: 'P1', sub: 'holds R1', info: 'Process 1 holds lock R1 and wants R2.' },
      { id: 'r1', kind: 'lock', x: 680, y: 100, label: 'R1', sub: 'lock A', info: 'A resource only one process can hold at a time.' },
      { id: 'p2', kind: 'process', x: 680, y: 330, label: 'P2', sub: 'holds R2', info: 'Process 2 holds lock R2 and wants R1.' },
      { id: 'r2', kind: 'lock', x: 420, y: 330, label: 'R2', sub: 'lock B', info: 'A resource only one process can hold at a time.' },
      { id: 'os', kind: 'kernel', x: 170, y: 215, label: 'OS', sub: 'detector', info: 'The OS (or a database) can look for cycles in the waits-for graph.' },
      { id: 'hi', kind: 'thread', x: 420, y: 100, label: 'High priority', sub: 'bus manager', info: 'Must run often; a watchdog resets the system if it is late.' },
      { id: 'bus', kind: 'lock', x: 680, y: 100, label: 'Bus mutex', sub: 'shared data bus', info: 'Protects the information bus on the Pathfinder lander.' },
      { id: 'lo', kind: 'thread', x: 680, y: 330, label: 'Low priority', sub: 'weather task', info: 'Collects weather data and briefly holds the bus mutex.' },
      { id: 'mid', kind: 'thread', x: 420, y: 330, label: 'Medium priority', sub: 'comms task', info: 'Long-running and does not need the mutex at all.' },
    ],
    links: [
      { from: 'p1', to: 'r1', label: 'holds' },
      { from: 'r1', to: 'p2', label: 'P2 wants', dashed: true },
      { from: 'p2', to: 'r2', label: 'holds' },
      { from: 'r2', to: 'p1', label: 'P1 wants', dashed: true },
      { from: 'os', to: 'p1', dashed: true },
      { from: 'os', to: 'r2', dashed: true },
      { from: 'hi', to: 'bus', label: 'wants', dashed: true },
      { from: 'bus', to: 'lo', label: 'held by' },
      { from: 'mid', to: 'lo', label: 'pre-empts' },
    ],
  },
  steps: [
    {
      label: 'Stuck',
      tag: 'problem',
      title: 'Waiting for each other, forever',
      body:
        'P1 holds lock R1 and wants R2. P2 holds R2 and wants R1. Each waits for the other to let go. Neither ever will. Nothing crashes and no error shows, but both stop forever. This is a **deadlock**: a group of programs each waiting for something another one in the group holds.',
      analogy: 'Picture two cars meeting on a one-lane bridge. Each driver waits for the other to back up, and neither does. Traffic stops for good.',
      deeper:
        'A **deadlock** is a set of processes each blocked waiting for a resource held by another member of the set. Typical code: thread 1 runs `lock(A); lock(B);` while thread 2 runs `lock(B); lock(A);`. If each gets its first lock, both block forever. The process shows 0% CPU in `top`, its threads sit in state `S` or `D`, and `gdb`/`jstack`/`dotnet-dump` show both threads waiting in `lock()`.',
      scene: {
        hide: [...piNodes, 'os'],
        active: ['p1', 'p2'],
        packets: [
          { path: ['p1', 'r2'], label: 'want R2', tone: 'req' },
          { path: ['p2', 'r1'], label: 'want R1', tone: 'req', delay: 0.4 },
        ],
      },
    },
    {
      label: '4 conditions',
      tag: 'concept',
      title: 'The four ingredients of a deadlock',
      body:
        'A deadlock needs **all four** of these at once. **Mutual exclusion**: only one can hold a resource. **Hold and wait**: you keep what you have while asking for more. **No preemption**: nobody can snatch it from you. **Circular wait**: the waiting makes a circle. Remove any one, and deadlock can’t happen.',
      analogy: 'In a traffic jam: one car per lane spot, cars keep their spot while waiting, no tow truck takes cars away, and the queue loops round the block.',
      deeper:
        'These are the **Coffman conditions** (1971). They are **necessary**; for single-instance resources, a cycle in the graph is also **sufficient**. Every deadlock-handling strategy targets one of them:\n\n- break mutual exclusion: lock-free or read-only data\n- break hold-and-wait: request everything up front\n- break no-preemption: `trylock` + release on failure\n- break circular wait: global lock ordering',
      callout: { kind: 'key', text: 'All four conditions must be true together. Break just one, and the deadlock can’t happen.' },
      scene: {
        hide: [...piNodes, 'os'],
        notes: [
          { at: 'r1', text: '1. Only one holder', tone: 'ctrl', pos: 'bottom' },
          { at: 'p1', text: '2. Holds and waits', tone: 'ctrl', pos: 'bottom' },
          { at: 'r2', text: '3. Can’t be taken', tone: 'ctrl', pos: 'left' },
          { at: 'p2', text: '4. Waits in a circle', tone: 'bad', pos: 'left' },
        ],
      },
    },
    {
      label: 'Graph',
      tag: 'technique',
      title: 'Drawing it: the resource-allocation graph',
      body:
        'You can draw who holds what. Put programs and resources as dots. Draw a line from a resource to the program **holding** it. Draw a line from a program to the resource it **wants**. Now look for a loop. Here, P1 → R2 → P2 → R1 → P1 is a circle. A circle means trouble.',
      analogy: 'It’s like drawing arrows on a map of the traffic jam: “this car waits for that car”. If the arrows go round in a ring, nobody can move.',
      deeper:
        'A **resource-allocation graph (RAG)** has process nodes and resource nodes; a **request edge** P → R and an **assignment edge** R → P. With one instance per resource, a **cycle ⇔ deadlock**. With multiple instances, a cycle means deadlock is *possible* but not certain. Collapsing resource nodes gives a **wait-for graph** (P1 → P2), which is what databases and the Linux kernel’s `lockdep` check.',
      scene: {
        hide: [...piNodes, 'os'],
        hot: ['p1-r1', 'r1-p2', 'p2-r2', 'r2-p1'],
        active: ['p1', 'r1', 'p2', 'r2'],
        notes: [{ at: 'r2', text: 'A loop = deadlock', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Prevent',
      tag: 'technique',
      title: 'Prevention: make a circle impossible',
      body:
        'The easiest cure is to **always take locks in the same order**. If everyone must take R1 before R2, P2 can’t hold R2 while waiting for R1. No circle can form. Another way is to ask for everything you need at once. Or, if you can’t get the next lock, let go of what you hold and try again.',
      analogy: 'It’s like a rule that all cars must cross the bridge from the north side first. With one direction, nobody ever meets face to face.',
      deeper:
        '**Prevention** structurally negates a Coffman condition. **Lock ordering** (by address, id or a documented hierarchy) is by far the most common; Linux’s `lockdep` validates ordering at runtime and warns on inversions. Other options: acquire all locks atomically (`std::scoped_lock(a, b)`), or use `pthread_mutex_trylock`/`tryLock(timeout)` and back off. Databases use ordered row access and short transactions to cut deadlock rates.',
      callout: { kind: 'tip', text: 'Golden rule: if your code takes two locks, take them in the same order everywhere.' },
      scene: {
        hide: [...piNodes, 'os'],
        dim: ['p2'],
        active: ['p1'],
        hot: ['p1-r1', 'r2-p1'],
        packets: [
          { path: ['p1', 'r1'], label: '1st: R1', tone: 'ok' },
          { path: ['p1', 'r2'], label: '2nd: R2', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Banker',
      tag: 'technique',
      title: 'Avoidance: the banker’s algorithm',
      body:
        'Another way is to be careful before saying yes. Each program says up front the most it might ever need. Before giving out anything, the OS checks: “If I say yes, can everyone **still finish** in some order?” If yes, that’s a **safe state** and it says yes. If not, the program waits.',
      analogy: 'Imagine a bank with 10 coins lending to friends. It only lends if, even in the worst case, it can still help every friend finish their project and pay it back.',
      deeper:
        'Dijkstra’s **banker’s algorithm** tracks `Available`, `Max`, `Allocation` and `Need = Max − Allocation`. A request is granted only if the resulting state is **safe**: there exists a sequence in which each process’s remaining need can be met by what is available plus what earlier processes release. Cost is O(m·n²) per request and it needs max demands in advance, so general-purpose OSes don’t use it; some embedded and resource-reservation systems use the idea.',
      scene: {
        hide: [...piNodes],
        active: ['os'],
        tables: [
          {
            title: 'Banker: 10 units total, 2 free',
            cols: ['Proc', 'Has', 'Max', 'Needs'],
            rows: [
              ['P1', '5', '7', '2'],
              ['P2', '3', '9', '6'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
        notes: [{ at: 'os', text: 'Safe order:\nP1 first, then P2', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Detect',
      tag: 'technique',
      title: 'Detection and recovery',
      body:
        'Some systems let deadlocks happen, then clean up. Every so often, the OS or a database draws the “who waits for whom” graph and looks for a circle. If it finds one, it picks a **victim**. It cancels that program’s work, frees its locks, and lets the others carry on.',
      analogy: 'A traffic warden spots the jam, picks one car, and has it towed away. Everyone else can finally move.',
      deeper:
        'Databases do this routinely: PostgreSQL checks for cycles after `deadlock_timeout` (1 s by default) and aborts one transaction with `ERROR: deadlock detected`; SQL Server and MySQL InnoDB pick a victim similarly. Recovery options: abort processes, roll back to a checkpoint, or preempt resources. Most general-purpose OSes, Linux and Windows included, simply **ignore** user-space deadlocks (the “ostrich algorithm”) and leave it to the application.',
      callout: { kind: 'warn', text: 'Your OS will usually not save you from a deadlock in your own program. Design it away.' },
      scene: {
        hide: [...piNodes],
        active: ['os', 'p2'],
        hot: ['os-p1', 'os-r2'],
        packets: [{ path: ['os', 'p1'], label: 'scan', tone: 'ctrl' }],
        notes: [{ at: 'p2', text: 'Victim: rolled back', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Livelock',
      tag: 'concept',
      title: 'Livelock: busy, but going nowhere',
      body:
        'A **livelock** is a sneaky cousin. Nobody is stuck sleeping. Everyone is busy, but they keep politely undoing each other. P1 lets go of its lock to be nice, P2 does the same, then both grab again at once. They repeat forever. The fix is to wait a **random** short time before trying again.',
      analogy: 'It’s like two people in a corridor who both step aside the same way, then the other way, again and again. They’re moving, but nobody gets past.',
      deeper:
        'In **livelock** threads are running (CPU is busy) but make no progress, typically from symmetric retry logic: `lock(a); if (!trylock(b)) { unlock(a); retry; }` in both threads. Fixes: **randomized exponential backoff** (as Ethernet CSMA/CD and HTTP clients do), or break symmetry with ordering or priorities. **Starvation** is related: one thread never gets a turn while others proceed.',
      scene: {
        hide: [...piNodes, 'os'],
        active: ['p1', 'p2'],
        packets: [
          { path: ['p1', 'r1'], label: 'let go', tone: 'ctrl' },
          { path: ['p2', 'r2'], label: 'let go', tone: 'ctrl' },
          { path: ['p1', 'r1'], label: 'grab', tone: 'req', delay: 1.4 },
          { path: ['p2', 'r2'], label: 'grab', tone: 'req', delay: 1.4 },
        ],
        notes: [{ at: 'r2', text: 'Again… and again…', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Inversion',
      tag: 'example',
      title: 'Priority inversion: trouble on Mars',
      body:
        'In 1997, NASA’s Mars Pathfinder kept restarting itself. A **low**-priority weather task held a lock. A **high**-priority task needed that lock and waited. Then a **medium** task, which didn’t need the lock, kept pushing the low one aside. So the most important task waited behind a less important one. That’s **priority inversion**.',
      analogy: 'Imagine the head chef waiting for the dishwasher to hand back the only big pan. But the waiters keep sending the dishwasher on errands, so the head chef waits and waits.',
      deeper:
        'On Pathfinder (VxWorks RTOS), the meteorological task (low) held the information-bus mutex; the bus management task (high) blocked on it; the communications task (medium) preempted the low task for long periods. The high task missed its deadline and a **watchdog timer** reset the system. The high task was effectively running at low priority: an **unbounded priority inversion**.',
      scene: {
        hide: [...dlNodes],
        active: ['hi', 'mid'],
        hot: ['hi-bus', 'bus-lo', 'mid-lo'],
        packets: [{ path: ['mid', 'lo'], label: 'pre-empt', tone: 'bad' }],
        notes: [{ at: 'hi', text: 'Waiting… watchdog\nreboots lander!', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Inheritance',
      tag: 'technique',
      title: 'The fix: lend your priority',
      body:
        'The fix is called **priority inheritance**. When a high-priority task waits for a lock, the task holding it is **promoted** for a while. Now the low task runs at high priority, so the medium task can’t push it aside. It finishes quickly, frees the lock, and drops back down. Engineers turned this on from Earth!',
      analogy: 'The head chef says, “Whoever has my pan works for me right now.” The dishwasher skips the errands, returns the pan, and goes back to normal.',
      deeper:
        'With **priority inheritance**, a mutex holder temporarily runs at the highest priority of any waiter. JPL engineers enabled the VxWorks mutex’s inheritance flag by uploading a patch to the running spacecraft. Linux supports it with `pthread_mutexattr_setprotocol(&a, PTHREAD_PRIO_INHERIT)` and in-kernel rt-mutexes (PREEMPT_RT). An alternative is the **priority ceiling** protocol (`PTHREAD_PRIO_PROTECT`). Windows mitigates with random priority boosts for starving threads.',
      callout: { kind: 'key', text: 'A lock can make an important task wait for an unimportant one. Priority inheritance fixes it.' },
      scene: {
        hide: [...dlNodes],
        active: ['lo'],
        dim: ['mid'],
        packets: [{ path: ['lo', 'bus', 'hi'], label: 'lock freed', tone: 'ok' }],
        notes: [{ at: 'lo', text: 'Boosted to high', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **deadlock** is a circle of programs each waiting for the next.\n- It needs all four: one holder, hold and wait, no snatching, circular wait.\n- Prevent it by taking locks in the **same order**.\n- Databases detect it and cancel one victim.\n- **Livelock** is busy but stuck; **priority inversion** is an important task waiting behind a lesser one.',
      deeper:
        '- Coffman conditions: mutual exclusion, hold-and-wait, no preemption, circular wait.\n- Strategies: prevention (lock ordering, all-at-once, trylock), avoidance (banker’s safe-state check), detection + recovery (wait-for graph, victim abort), or ignore.\n- Livelock: fix with randomized backoff.\n- Priority inversion: fix with priority inheritance or ceiling protocols; famous from Mars Pathfinder (1997).',
      scene: { hide: [...piNodes], active: ['p1', 'p2', 'os'] },
    },
  ],
  devNotes: [
    'Document and enforce a lock hierarchy; tools such as Linux `lockdep`, Clang’s `-Wthread-safety` annotations and ThreadSanitizer catch lock-order inversions.',
    'Diagnose a hung process with a thread dump: `jstack <pid>` (Java detects monitor deadlocks for you), `dotnet-dump analyze`, `gdb -p <pid>` + `thread apply all bt`, or `py-spy dump`.',
    'In databases, access rows/tables in a consistent order and retry transactions that fail with a deadlock error (SQLSTATE `40P01` in PostgreSQL).',
    'Use timeouts on lock acquisition (`tryLock(5, SECONDS)`) in services, and log when they fire.',
    'For real-time code, enable priority inheritance on mutexes shared across priority levels.',
  ],
  interview: [
    {
      q: 'What are the four necessary conditions for deadlock?',
      a: '**Mutual exclusion** (resources are non-shareable), **hold and wait** (a process holds resources while requesting more), **no preemption** (resources can’t be forcibly taken) and **circular wait** (a cycle of processes each waiting on the next). All four must hold. Prevention strategies break at least one, most commonly circular wait via a global lock ordering.',
    },
    {
      q: 'Explain the banker’s algorithm in simple terms. Why isn’t it used by Linux?',
      a: 'Each process declares its maximum need. On each request, the system pretends to grant it and checks whether some ordering lets every process obtain its remaining need from available resources plus releases; if so the state is safe and the request is granted. Linux doesn’t use it because processes don’t declare maximum needs, resources are dynamic, and the check is too expensive per request.',
    },
    {
      q: 'What is priority inversion? How was it fixed on Mars Pathfinder?',
      a: 'A high-priority task blocks on a lock held by a low-priority task, while a medium-priority task preempts the low one, so the high task waits indefinitely. On Pathfinder this caused watchdog resets. JPL enabled **priority inheritance** on the VxWorks mutex remotely, so the low-priority holder ran at high priority until it released the lock.',
    },
    {
      q: 'How is livelock different from deadlock?',
      a: 'In deadlock, threads are blocked and use no CPU. In livelock, threads are active and change state, but repeatedly respond to each other in a way that prevents progress, e.g. both releasing and retrying locks in lockstep. Livelock is fixed by breaking symmetry: randomized backoff, priorities or ordering.',
    },
  ],
  pitfalls: [
    'Calling out to unknown code (callbacks, listeners, logging that locks) while holding a lock; it may take locks in the opposite order.',
    'Assuming the OS will detect and break deadlocks in your application. Linux and Windows do not.',
    'Fixing deadlock with trylock-and-retry loops without random backoff, turning it into livelock.',
    'Nested `synchronized` blocks on two objects in different orders in different methods.',
  ],
};

const chapter: Chapter = {
  id: 'os-sync',
  num: 5,
  title: 'Synchronization & Deadlock',
  blurb: 'How threads share data safely with locks, semaphores and monitors, and how to keep them from getting stuck waiting for each other.',
  lessons: [raceConditions, locksSemaphores, classicProblems, deadlock],
  quiz: [
    {
      q: 'Two threads each run `counter++` once on a counter that starts at 0, with no lock. What can the final value be?',
      options: ['Always 2', '1 or 2', 'Always 1', '0, 1 or 2'],
      answer: 1,
      explain: '`counter++` is read, add, write. If both threads read 0 before either writes, one update is lost and the result is 1; otherwise it is 2.',
    },
    {
      q: 'What is a critical section?',
      options: [
        'The part of the kernel that handles crashes',
        'Code that runs at the highest priority',
        'Code that accesses shared data and must run in only one thread at a time',
        'A section of memory that cannot be swapped out',
      ],
      answer: 2,
      explain: 'A critical section is the code touching shared state. Mutual exclusion ensures only one thread executes it at a time.',
    },
    {
      q: 'A lock is usually held for about 50 nanoseconds on a multicore server. Which lock type fits best?',
      options: ['A spinlock (or an adaptive mutex that spins first)', 'A counting semaphore set to 10', 'A file lock', 'A sleeping lock that always calls into the kernel'],
      answer: 0,
      explain: 'For holds far shorter than a context switch, spinning briefly is cheaper than sleeping and waking.',
    },
    {
      q: 'You want at most 4 threads to download files at the same time. Which tool fits?',
      options: ['A recursive mutex', 'A condition variable alone', 'A spinlock', 'A counting semaphore initialised to 4'],
      answer: 3,
      explain: 'A counting semaphore hands out N permits; each download takes one with `wait()` and returns it with `signal()`.',
    },
    {
      q: 'Which of these is NOT one of the four Coffman conditions for deadlock?',
      options: ['Hold and wait', 'Starvation', 'No preemption', 'Circular wait'],
      answer: 1,
      explain: 'The four are mutual exclusion, hold and wait, no preemption and circular wait. Starvation is a different problem.',
    },
    {
      q: 'Thread 1 locks A then B. Thread 2 locks B then A. They sometimes hang. What is the simplest reliable fix?',
      options: [
        'Add a `sleep(1)` before the second lock',
        'Make both threads run at higher priority',
        'Make both threads always lock A before B',
        'Replace both locks with one big semaphore set to 2',
      ],
      answer: 2,
      explain: 'A global lock order removes circular wait, so a deadlock cycle can never form.',
    },
    {
      q: 'On Mars Pathfinder, a high-priority task waited on a mutex held by a low-priority task, while a medium task kept running. What fixed it?',
      options: ['Priority inheritance on the mutex', 'Rebooting more often', 'Removing the medium task', 'The banker’s algorithm'],
      answer: 0,
      explain: 'Priority inheritance temporarily raises the lock holder to the waiter’s priority, so the medium task can’t preempt it.',
    },
  ],
  terms: {
    CAS: { full: 'Compare-And-Swap', desc: 'An atomic CPU instruction that updates a memory word only if it still holds an expected value.' },
    RAG: { full: 'Resource-Allocation Graph', desc: 'A graph of processes and resources showing who holds and who waits; a cycle signals deadlock.' },
    RTOS: { full: 'Real-Time Operating System', desc: 'An OS that guarantees tasks run within strict time limits, used in spacecraft, cars and devices.' },
    NASA: { full: 'National Aeronautics and Space Administration', desc: 'The US space agency; its Mars Pathfinder mission is the famous priority-inversion story.' },
    JPL: { full: 'Jet Propulsion Laboratory', desc: 'The NASA lab that built and operated Mars Pathfinder.' },
    POSIX: { full: 'Portable Operating System Interface', desc: 'A family of standards for Unix-like OS APIs, including threads, mutexes and semaphores.' },
    RAII: { full: 'Resource Acquisition Is Initialization', desc: 'A C++ idiom where an object’s lifetime manages a resource, e.g. a lock released automatically at scope end.' },
    RCU: { full: 'Read-Copy-Update', desc: 'A Linux kernel technique letting readers run without locks while writers publish new copies.' },
    TOCTOU: { full: 'Time-Of-Check to Time-Of-Use', desc: 'A race where something changes between checking a condition and acting on it.' },
    FIFO: { full: 'First In, First Out', desc: 'Items leave in the same order they arrived, like a queue.' },
    RW: { full: 'Read-Write', desc: 'As in an RW lock: many readers at once, or one writer alone.' },
  },
};

export default chapter;
