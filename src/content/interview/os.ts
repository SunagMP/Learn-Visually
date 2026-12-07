import type { Scenario } from '../types';

const scenarios: Scenario[] = [
  // ───────────── 1. What an OS Does ─────────────
  {
    id: 'iv-os-kernel-user-mode',
    chapter: 'os-intro',
    lesson: 'os-kernel-user-mode',
    title: 'Why can’t a buggy app crash the whole machine?',
    kind: 'conceptual',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'A junior developer’s C program writes through a NULL pointer and it is killed with "Segmentation fault", yet the machine and all other programs keep running. But a buggy kernel driver on the same machine caused a full blue screen / kernel panic. Explain what protects the system in the first case and why the second is different.',
    clarify: [
      'Which CPU architecture and OS are we discussing?',
      'Is the driver running in kernel mode?',
      'Do we want the hardware mechanism or the OS policy?',
      'Is virtual memory enabled (it is on any modern OS)?',
    ],
    hints: [
      'The CPU has more than one privilege level.',
      'What can user-mode code not do, and what happens when it tries?',
      'Think about who handles the fault.',
    ],
    approach: [
      'Describe two modes: user mode (restricted instructions, only own virtual memory) and kernel mode (all instructions, all memory).',
      'The NULL write touches an unmapped virtual page; the MMU raises a page fault exception into the kernel.',
      'The kernel sees an invalid access from user mode, sends SIGSEGV and terminates only that process; core dump optional.',
      'Other processes have separate address spaces, so they are unaffected.',
      'A kernel driver runs in kernel mode in the same address space as the kernel; a bad write can corrupt kernel data and no one can safely recover, so the kernel panics.',
      'Mitigations: user-space drivers, microkernels, driver signing, IOMMU.',
    ],
    tradeoffs: [
      'Monolithic kernel with in-kernel drivers — fast, but one buggy driver can crash everything.',
      'User-space drivers / microkernel — better fault isolation, but extra context switches and IPC cost.',
      'Strict driver signing — raises quality, but slows vendors and does not remove all bugs.',
    ],
    answer:
      'The CPU has at least two **privilege modes**. In **user mode** code can only run ordinary instructions and touch its own **virtual address space**; privileged operations (disable interrupts, program the MMU, talk to devices) are forbidden. **Kernel mode** can do everything.\n\nWhen the program writes through a **NULL pointer**, that virtual page is unmapped, so the **MMU** raises a **page fault** exception, which switches the CPU into kernel mode and runs the kernel’s handler. The kernel sees that a user process touched an invalid address, delivers **SIGSEGV** and kills just that process. Every process has its own address space, so nothing else is affected: that is **isolation**.\n\nA kernel driver is different: it runs **in kernel mode, in the kernel’s own address space**, with no safety net below it. If it corrupts a kernel data structure or dereferences a bad pointer, the kernel itself cannot trust its state, so it halts with a **panic or blue screen** rather than risk silently damaging data.\n\nThat is the trade-off of a **monolithic** design: speed from no mode switches, at the cost of fault isolation. **Microkernels** and user-space drivers move that risk out, paying in IPC overhead.',
    followUps: [
      'What does the CPU do on a system call, step by step?',
      'How does an IOMMU limit a misbehaving device driver?',
    ],
    mistakes: [
      'Saying the "OS prevents it" without naming the hardware mechanism (MMU, privilege levels).',
      'Thinking all processes share one memory space.',
    ],
  },
  {
    id: 'iv-os-strace-syscalls',
    chapter: 'os-intro',
    lesson: 'os-system-calls',
    title: 'A "hello world" that takes 2 seconds to start',
    kind: 'debug',
    difficulty: 'Beginner',
    minutes: 8,
    prompt:
      'A small Linux command-line tool prints a line and exits, but takes about 2 seconds every time on one server, while on your laptop it takes 5 ms. CPU usage is near zero during the delay. You have shell access. How do you find what it is waiting for?',
    clarify: [
      'Is the delay before or after the output appears?',
      'Does it use the network, files or other services at start-up?',
      'Does the delay happen for other tools too?',
      'Is the machine under heavy I/O or memory pressure?',
    ],
    hints: [
      'Low CPU and a long delay means it is waiting, not working.',
      'Every interaction with the outside world goes through the kernel.',
      'There is a tool that prints each of those requests with timings.',
    ],
    approach: [
      'Observe: `time ./tool` shows real much greater than user+sys, so it is blocked.',
      'Trace system calls with timing: `strace -f -tt -T ./tool` (or `strace -c` for a summary).',
      'Look for the call with a large `<2.000123>` duration or a long gap between timestamps.',
      'Typical findings: `connect()` or `poll()` to a DNS server that does not answer, `open()` on a slow NFS path, `futex()` waiting on a lock.',
      'Check context: `cat /etc/resolv.conf`, `ls -l /proc/<pid>/fd`, `ss -tp`.',
      'Fix the cause (e.g. remove the dead resolver) and re-run to confirm the delay is gone.',
    ],
    tradeoffs: [
      'strace — shows exact syscalls, but slows the process and needs ptrace permission.',
      'perf / eBPF tools (`bpftrace`) — low overhead on production, but more setup and expertise.',
      'Reading logs — safe and cheap, but only shows what the app chose to record.',
    ],
    answer:
      'Near-zero CPU with a long wall-clock time means the process is **blocked**, waiting on something outside itself. Everything outside a process goes through a **system call**, so I look at those.\n\nFirst `time ./tool` to confirm `real` is about 2 s while `user` and `sys` are tiny. Then I run `strace -f -tt -T ./tool`. The `-tt` flag prints timestamps and `-T` prints the time spent inside each call, so the slow one stands out as something like `connect(...) = ... <2.001>` or a `poll()` that sits for two seconds. For a summary of where time goes, `strace -c`.\n\nTypical culprits I would expect to see:\n- **DNS lookup** to an unreachable nameserver listed first in `/etc/resolv.conf`, timing out at about 2 s before trying the second;\n- an `open()` or `stat()` on a hung **NFS** mount;\n- a `futex()` wait on a lock.\n\nI would confirm using `ss -tp` or `ls -l /proc/<pid>/fd`, fix the underlying cause, and re-time. If I could not attach strace on production, I would use `perf trace` or **bpftrace**, which have less overhead.',
    followUps: [
      'What is the difference between a library call and a system call?',
      'How is a blocked process shown in `ps` state (D versus S)?',
    ],
    mistakes: [
      'Profiling CPU with a profiler when the process is idle.',
      'Guessing at "slow disk" without looking at syscalls.',
    ],
  },

  // ───────────── 2. Processes ─────────────
  {
    id: 'iv-os-fork-exec-pipeline',
    chapter: 'os-processes',
    lesson: 'os-fork-exec',
    title: 'How a shell runs `ls | wc -l`',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'Explain exactly how a Unix shell runs `ls | wc -l`. Which system calls are involved, how the pipe is wired, and what happens if the parent forgets to wait. Mention what the resulting zombie looks like in `ps`.',
    clarify: [
      'Do we assume a POSIX shell like bash?',
      'Should I include job control and process groups?',
      'Is the pipe a kernel buffer or a file?',
      'Do we care about the exit status of the pipeline?',
    ],
    hints: [
      'One process cannot become two programs; what creates a copy?',
      'The child has to replace itself with a new program.',
      'File descriptors are inherited across fork.',
    ],
    approach: [
      'Shell calls `pipe(fds)` to create a kernel buffer with a read end and a write end.',
      'It calls `fork()` twice; each child inherits both descriptors (copy-on-write memory).',
      'Child 1: `dup2(fds[1], 1)` to make stdout the pipe, close unused ends, then `execve("ls", ...)`.',
      'Child 2: `dup2(fds[0], 0)` to make stdin the pipe, close unused ends, then `execve("wc", ...)`.',
      'Parent closes both pipe ends (so wc sees EOF when ls exits) and calls `waitpid()` on both.',
      'If the parent never waits, finished children stay as zombies (state Z, `<defunct>`) holding only a PID table entry until reaped.',
    ],
    tradeoffs: [
      'fork + exec — flexible (set up redirections in between), but historically costly for big processes.',
      'posix_spawn / vfork — cheaper for launching programs, but less room to customise the child.',
      'Pipes — simple streaming with built-in backpressure, but only between related processes and limited buffer (64 KB on Linux).',
    ],
    answer:
      'The shell first calls **`pipe()`**, which gives two file descriptors: a write end and a read end of a kernel buffer, 64 KB by default on Linux. Then it calls **`fork()`** twice. Each child is a copy of the shell with **copy-on-write** memory and **inherits the open descriptors**.\n\nIn the first child, the shell calls `dup2(fd[1], 1)` so **stdout** now points at the pipe, closes the leftover descriptors, and calls **`execve("ls")`**, which replaces the process image with `ls`. The second child does `dup2(fd[0], 0)` to make **stdin** the pipe and `execve("wc")`. The programs have no idea there is a pipe; they just use fds 0 and 1.\n\nThe parent **closes both ends** (critical: otherwise `wc` never sees **EOF**) and calls **`waitpid()`** on each child to collect exit statuses.\n\nIf the parent skips waiting, each finished child remains a **zombie**: state `Z` in `ps`, shown as `<defunct>`, with no memory but a PID slot and an exit code until the parent reaps it. Too many can exhaust the PID table. If the parent dies, **init** adopts and reaps them.\n\nThe buffer gives natural **backpressure**: if `wc` is slow, `ls` blocks on write.',
    followUps: [
      'What does copy-on-write mean for fork and why does it make fork cheap?',
      'What happens to an orphan process whose parent exits?',
    ],
    mistakes: [
      'Forgetting that the parent must close its copy of the write end.',
      'Saying fork starts a new program (that is exec).',
    ],
  },
  {
    id: 'iv-os-zombie-fork-leak',
    chapter: 'os-processes',
    lesson: 'os-process-states',
    title: 'Server fails with "fork: Cannot allocate memory"',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'A legacy server daemon forks a worker for each job. After a few days, new jobs fail with "fork: Resource temporarily unavailable". `free -m` shows plenty of RAM. `ps aux | grep -c defunct` returns 31,000. What is happening and how do you fix it, now and permanently?',
    clarify: [
      'What are `ulimit -u` and `kernel.pid_max`?',
      'Does the parent daemon call `wait()` or handle SIGCHLD?',
      'Can we restart the parent safely?',
      'Is the parent still alive and healthy?',
    ],
    hints: [
      'RAM is not the only resource that fork consumes.',
      'What do dead children wait for?',
      'A parent can tell the kernel it is not interested in child exit codes.',
    ],
    approach: [
      'Identify: thousands of `<defunct>` processes are zombies; they have exited but their parent never called `wait()`.',
      'They use no memory but occupy PID table entries and count against `RLIMIT_NPROC` / `pid_max` (32768 default), so fork returns EAGAIN.',
      'Find the parent: `ps -eo ppid,stat | awk \'$2~/Z/{print $1}\' | sort | uniq -c`.',
      'Immediate relief: restart the parent (zombies re-parent to init, which reaps them), or send SIGCHLD to nudge a parent that does reap.',
      'Permanent fix: install a SIGCHLD handler that loops `waitpid(-1, &st, WNOHANG)`, or set `SIGCHLD` to `SIG_IGN` / `SA_NOCLDWAIT`.',
      'Add monitoring on zombie count and thread/process counts; consider a worker pool instead of fork per job.',
    ],
    tradeoffs: [
      'Reaping in a SIGCHLD handler — prompt cleanup, but must be async-signal-safe and loop for coalesced signals.',
      'SA_NOCLDWAIT — trivial, but you lose child exit statuses.',
      'Worker pool instead of fork-per-job — avoids fork overhead and PID churn, but needs job isolation and recycling.',
    ],
    answer:
      'The clue is the 31,000 `<defunct>` processes. A **zombie** is a child that has exited but whose parent has not called **`wait()`**, so the kernel keeps a tiny **process table entry** with its exit status. Zombies use no RAM, but they hold **PIDs**. Linux defaults to `pid_max` of 32768 and also enforces **`RLIMIT_NPROC`**, so `fork()` fails with `EAGAIN` even though memory is free.\n\nI would find the culprit with `ps -eo ppid,stat | awk \'$2~/Z/{print $1}\' | sort | uniq -c`, which shows the parent PID that owns them.\n\n**Immediate fix:** restart the parent daemon. When a parent dies, zombies are **re-parented to init (PID 1)**, which reaps them immediately.\n\n**Permanent fix:** the daemon must reap children. Install a **SIGCHLD** handler that loops `waitpid(-1, &status, WNOHANG)` until it returns 0 (signals can coalesce, so one call is not enough). If we do not care about exit codes, set SIGCHLD to `SIG_IGN` or use `SA_NOCLDWAIT`, and the kernel reaps automatically.\n\nLonger term, I would replace **fork-per-job** with a **worker pool**, and add an alert on zombie count so the leak is caught in hours, not days.',
    followUps: [
      'What is an orphan process, and how does it differ from a zombie?',
      'Why can you not kill a zombie with `kill -9`?',
    ],
    mistakes: [
      'Adding RAM or swap because the error mentions memory.',
      'Trying to `kill -9` zombies directly.',
    ],
  },

  // ───────────── 3. Threads & Concurrency ─────────────
  {
    id: 'iv-os-thread-per-request',
    chapter: 'os-threads',
    lesson: 'os-thread-models',
    title: 'Thread-per-request server hits a wall at 10k connections',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'Your chat gateway uses one OS thread per connection with 1 MB default stacks. At about 8,000 connections it slows to a crawl: memory is 12 GB, CPU is spent in the scheduler, and latency spikes. Management wants 100,000 connections on the same box. Propose an architecture and justify it.',
    clarify: [
      'What does each connection do: mostly idle waiting, or CPU-heavy work?',
      'Is the language runtime able to use async I/O or green threads?',
      'How many cores does the machine have?',
      'What are the latency goals?',
    ],
    hints: [
      'Most connections sit idle most of the time. Is a dedicated thread worth that?',
      'Count the cost of a thread: stack memory and context switches.',
      'Which mechanism lets one thread watch thousands of sockets?',
    ],
    approach: [
      'Diagnose: 8,000 threads x 1 MB stack is about 8 GB of reserved stack plus kernel structures; the scheduler switches among thousands of mostly blocked threads.',
      'Options: shrink stacks (e.g. 256 KB) as a quick win; use a bounded thread pool; or switch the I/O model.',
      'Event loop: a few threads (about one per core) using epoll/kqueue/io_uring, handling readiness events, never blocking.',
      'Or lightweight threads (goroutines, virtual threads, async tasks) multiplexed on N carrier threads, with a simple blocking style.',
      'Keep CPU-bound or blocking work off the event-loop threads (separate pool).',
      'Validate: raise `ulimit -n`, tune `net.core.somaxconn`, then load test to 100k and watch memory, p99 latency and context switches (`pidstat -w`).',
    ],
    tradeoffs: [
      'Thread per connection — simplest code, but memory and context-switch cost scale with connections.',
      'Event loop (epoll) — tiny footprint per connection, but callback-style code and one blocking call can stall everyone.',
      'Virtual threads / goroutines — blocking style with cheap threads, but need runtime support and care with pinning and CPU-bound loops.',
    ],
    answer:
      'The cost of a **thread** is a reserved **stack** (1 MB here) plus kernel structures, and every extra runnable thread adds **context switches**. At 8,000 connections we hold gigabytes just for stacks, and the **scheduler** wastes time juggling threads that are mostly blocked on a socket. Going to 100,000 this way is not realistic.\n\nSince most chat connections are **idle most of the time**, I would decouple connections from threads. Two good options:\n- **Event loop**: about one thread per core uses **epoll** (or `io_uring`) to wait on all sockets, handling each one when the kernel says it is **ready**. Per-connection cost drops to a few KB of buffers.\n- **Lightweight threads** (goroutines, Java virtual threads): code still looks blocking, but the runtime multiplexes millions of them on a few **carrier threads**.\n\nEither way, **CPU-heavy or blocking work** (such as database calls through a blocking driver) goes to a separate pool, so it cannot stall the loop.\n\nI would also raise `ulimit -n` and `somaxconn`, then load test to 100k, watching RSS, p99 latency and context switches (`pidstat -w`). The trade-off is more complex code in the event-loop case, and the risk that one blocking call freezes thousands of clients.',
    followUps: [
      'What is the difference between epoll and select/poll in complexity?',
      'How do you use all 16 cores with an event loop?',
    ],
    mistakes: [
      'Assuming more threads always means more throughput.',
      'Putting a blocking call inside the event loop.',
    ],
  },
  {
    id: 'iv-os-parallel-no-speedup',
    chapter: 'os-threads',
    lesson: 'os-concurrency-vs-parallelism',
    title: 'Adding threads made it slower',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'A report generator processes 10 million rows in 40 s on one thread. A developer split it into 8 threads on an 8-core machine and it now takes 55 s. `top` shows 100% in one core in the Python version, but near 800% with high `sys` time in the Java version. Explain what could cause no speedup or slowdown and how you would investigate.',
    clarify: [
      'Which language/runtime is used, with or without a GIL?',
      'Is the work CPU-bound or I/O-bound?',
      'Do threads share a lock, counter or data structure?',
      'Do threads write to adjacent memory such as an array of counters?',
    ],
    hints: [
      'Concurrency is not the same as parallelism.',
      'High sys time often means lock contention or context switching.',
      'Two threads writing to neighbouring variables can fight over one cache line.',
    ],
    approach: [
      'Separate the two cases: Python CPU-bound threads are serialised by the GIL (concurrency, not parallelism); use multiprocessing or native code.',
      'For Java at 800% CPU with high sys: look for lock contention (`jstack` / `async-profiler`, `perf top`), futex storms.',
      'Check a shared hot lock or a synchronized counter that every row touches; make work per-thread and merge at the end.',
      'Check false sharing: per-thread counters in one array share a 64-byte cache line; pad or use thread-local accumulators.',
      'Apply Amdahl’s law: if 30% is serial, the max speedup is 1/(0.3+0.7/8) = 2.7x.',
      'Re-measure with 1, 2, 4, 8 threads and profile; the aim is near-linear scaling until the serial fraction dominates.',
    ],
    tradeoffs: [
      'Per-thread accumulators merged later — no contention, but extra memory and a merge step.',
      'Lock-free atomics — avoid blocking, but still bounce cache lines under heavy contention.',
      'Multiple processes instead of threads — bypass the GIL and isolate faults, but costlier IPC and memory.',
    ],
    answer:
      '**Concurrency** (interleaving tasks) is not **parallelism** (running at the same instant), and neither guarantees speedup.\n\nIn the **Python** case, `top` showing 100% means the **GIL** lets only one thread execute bytecode at a time, so CPU-bound threads add switching cost and no parallelism. The fix is **multiprocessing** or a native extension.\n\nIn the **Java** case, 800% CPU with high **sys** time says the cores are busy, but doing the wrong work: **lock contention** (threads parking and waking through **futex** calls) or heavy context switching. I would take thread dumps (`jstack`) or profile with `async-profiler` or `perf top` to find a hot `synchronized` block, a shared counter or a single output stream.\n\nAnother suspect is **false sharing**: if each thread updates its own counter but the counters sit in one array, they share a **64-byte cache line** and the cores keep invalidating each other’s caches. Padding or **thread-local accumulators** fixes that.\n\nI would restructure so each thread processes its slice with no shared writes and merge results once at the end. Then I would measure 1, 2, 4, 8 threads, and compare against **Amdahl’s law**: with a 30% serial portion, 8 cores can give at most about 2.7x.',
    followUps: [
      'What is false sharing and how would you detect it with perf?',
      'When is multithreading still useful under a GIL?',
    ],
    mistakes: [
      'Blindly adding threads without profiling.',
      'Ignoring the serial fraction (Amdahl’s law).',
    ],
  },

  // ───────────── 4. CPU Scheduling ─────────────
  {
    id: 'iv-os-scheduling-calc',
    chapter: 'os-scheduling',
    lesson: 'os-fcfs-sjf',
    title: 'Compare FCFS, SJF and Round Robin on four jobs',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 10,
    prompt:
      'Four CPU-bound processes arrive at time 0 with burst times P1=8, P2=4, P3=9, P4=5 ms. Compute average waiting time for FCFS (order P1..P4), non-preemptive SJF, and Round Robin with a 4 ms quantum (ignore context-switch cost). Then explain when you would prefer each.',
    clarify: [
      'Do all processes arrive at the same time?',
      'Is context-switch overhead ignored?',
      'Is the burst time known in advance (it is for SJF to be possible)?',
      'Do we also care about response time, not just waiting?',
    ],
    hints: [
      'Waiting time = completion time minus burst time (arrival is 0).',
      'SJF orders by burst: 4, 5, 8, 9.',
      'In round robin, each job runs at most 4 ms per turn.',
    ],
    approach: [
      'FCFS: completions at 8, 12, 21, 26; waits 0, 8, 12, 21; average = 41/4 = 10.25 ms.',
      'SJF: order P2(4), P4(5), P1(8), P3(9); completions 4, 9, 17, 26; waits 0, 4, 9, 17 (P2,P4,P1,P3); average = 30/4 = 7.5 ms.',
      'RR q=4: P1 runs 0-4, P2 4-8 (done), P3 8-12, P4 12-16, P1 16-20 (done), P3 20-24, P4 24-25 (done), P3 25-26 (done).',
      'RR completions: P2=8, P1=20, P4=25, P3=26; waits (completion minus burst) P1=12, P2=4, P3=17, P4=20; average = 53/4 = 13.25 ms.',
      'Remark: SJF is provably optimal for average waiting time, but needs burst prediction and can starve long jobs.',
      'Recommend: FCFS for simple batch, SJF/SRTF-like (via exponential averaging) when bursts are predictable, RR for interactive time-sharing with fair response time.',
    ],
    tradeoffs: [
      'FCFS — trivial and fair by arrival, but the convoy effect makes short jobs wait behind long ones.',
      'SJF — minimal average wait, but needs burst prediction and can starve long jobs.',
      'Round Robin — good response time and fairness, but higher average turnaround and context-switch overhead if the quantum is too small.',
    ],
    answer:
      'Waiting time is completion minus burst, since everything arrives at 0.\n\n**FCFS** (P1 8, P2 4, P3 9, P4 5): completions 8, 12, 21, 26. Waits are 0, 8, 12, 21, so the average is 41 / 4 = **10.25 ms**. The long first job makes everyone queue: the **convoy effect**.\n\n**SJF** runs 4, 5, 8, 9: completions 4, 9, 17, 26, waits 0, 4, 9, 17, average **7.5 ms**. SJF is provably **optimal** for average waiting, but it requires knowing burst lengths (in practice, predicted with **exponential averaging** of past bursts) and it can **starve** long jobs.\n\n**Round Robin, q = 4**: the timeline is P1 0-4, P2 4-8 (finishes), P3 8-12, P4 12-16, P1 16-20 (finishes), P3 20-24, P4 24-25 (finishes), P3 25-26 (finishes). Waiting is completion minus burst: P1 12, P2 4, P3 17, P4 20, giving 53 / 4 = **13.25 ms**.\n\nRR has the worst average waiting here, but the best **response time**: every job gets the CPU within 12 ms.\n\nSo: FCFS for simple batch work, **SJF/SRTF** when I can predict bursts and care about throughput, and **Round Robin** with a quantum of about 10 to 100 ms for interactive systems, where fairness and responsiveness matter more than average waiting.',
    followUps: [
      'How does the quantum size affect RR when it is very small or very large?',
      'How does aging prevent starvation in priority scheduling?',
    ],
    mistakes: [
      'Mixing up waiting time, turnaround time and response time.',
      'Forgetting that SJF needs a burst prediction.',
    ],
  },
  {
    id: 'iv-os-batch-starves-ui',
    chapter: 'os-scheduling',
    lesson: 'os-real-schedulers',
    title: 'A batch job makes the web server sluggish',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'On a 4-core Linux server a nightly video-transcoding job (8 CPU-bound ffmpeg processes) runs next to your latency-sensitive API. During the job API p99 goes from 40 ms to 600 ms, though total CPU is "only" 100% busy and load average is 12. You cannot move the job to another machine tonight. What do you do and why does it work?',
    clarify: [
      'Can the job tolerate being slower or paused?',
      'Is the box a container host with cgroup limits possible?',
      'Is the API CPU-bound or mostly waiting on I/O?',
      'Which kernel version (CFS vs EEVDF) and is `nice` allowed?',
    ],
    hints: [
      'The scheduler shares CPU fairly among runnable tasks unless told otherwise.',
      'There are knobs that express "this work is less important".',
      'Consider also pinning work to certain cores.',
    ],
    approach: [
      'Explain: load average 12 on 4 cores means about 3 runnable tasks per core; API threads wait in the run queue for their share, so latency rises (scheduling latency).',
      'Verify: `pidstat -u 1`, `perf sched latency` or `cat /proc/pressure/cpu` (PSI) to see run-queue delay.',
      'Lower the job’s priority: `renice +19 -p <pids>` (or `nice -n 19`), `chrt -i 0` for SCHED_IDLE; the fair scheduler gives it a tiny weight.',
      'Stronger isolation: cgroups (`systemd-run -p CPUWeight=10 -p CPUQuota=200%`) or `taskset -c 2,3` to confine the job to two cores.',
      'Optionally raise the API priority (`SCHED_FIFO` is risky; prefer a higher weight).',
      'Re-measure p99; then plan a permanent fix: separate nodes or a cgroup policy in the job’s unit file.',
    ],
    tradeoffs: [
      'nice / SCHED_IDLE — one command and no restart, but only relative weights, no hard cap.',
      'cgroup CPUQuota — hard guarantee for the API, but wasted idle CPU when the API is quiet and the job runs slower.',
      'CPU pinning (taskset/cpuset) — predictable cache and isolation, but reduces flexibility and total utilisation.',
    ],
    answer:
      'Total CPU at 100% with a **load average of 12** on 4 cores means about three runnable tasks per core. Linux’s fair scheduler (**CFS**, or **EEVDF** on newer kernels) gives each runnable task a share, so an API thread that wakes up has to wait in the **run queue** behind CPU-hungry ffmpeg processes. That **scheduling latency** is what shows up as p99.\n\nI would first confirm with `cat /proc/pressure/cpu` (PSI) or `perf sched latency`, which show time spent waiting to run.\n\nThen I tell the scheduler what matters. The quick fix is **`renice +19`** on the ffmpeg processes (or run them as `SCHED_IDLE` with `chrt -i 0`), which gives them a tiny weight, so the API tasks get CPU when they wake. If I want a guarantee, I use **cgroups**: `systemd-run -p CPUWeight=10 -p CPUQuota=200% ...`, which caps the job at two cores. As a third option I can **pin** it with `taskset -c 2,3`, leaving cores 0 and 1 for the API.\n\nThe trade-off: nice only changes **weights**, while a quota is a **hard cap** that can waste idle CPU. Long term, move batch work to another node or put it in a cgroup slice permanently.\n\nI would avoid `SCHED_FIFO` for the API, because a runaway real-time task can starve the whole system.',
    followUps: [
      'How does the scheduler decide where to place a waking task on a multi-core machine?',
      'What is priority inversion and does nice cause it?',
    ],
    mistakes: [
      'Only looking at CPU percentage instead of run-queue latency.',
      'Using real-time priorities as a first resort.',
    ],
  },

  // ───────────── 5. Synchronization & Deadlock ─────────────
  {
    id: 'iv-os-race-counter',
    chapter: 'os-sync',
    lesson: 'os-race-conditions',
    title: 'Two threads, a counter, and a lost update',
    kind: 'debug',
    difficulty: 'Beginner',
    minutes: 8,
    prompt:
      'Two threads each run `for (i = 0; i < 1000000; i++) counter++;` on a shared global. The expected final value is 2,000,000, but you see 1,2xx,xxx and the number changes on every run. Explain exactly why, and give two correct fixes with their costs.',
    clarify: [
      'Is `counter` a plain int or already atomic?',
      'Are we on a multi-core machine?',
      'Is the work in the loop only the increment?',
      'Do we need the value only at the end, or continuously?',
    ],
    hints: [
      'Is `counter++` one machine step?',
      'Write it as load, add, store and interleave two threads.',
      'Where does the critical section begin and end?',
    ],
    approach: [
      'Show that `counter++` compiles to three steps: load into a register, add 1, store back.',
      'Interleave: T1 loads 5, T2 loads 5, T1 stores 6, T2 stores 6: two increments, one effect (lost update).',
      'Name it: a race condition on a shared variable; the result depends on timing, so it is non-deterministic.',
      'Fix 1: a mutex around the increment (critical section); correct but each iteration pays lock cost and contention.',
      'Fix 2: an atomic increment (`atomic_fetch_add`, `lock xadd`); much cheaper, still contended on one cache line.',
      'Better design: per-thread local counters, summed at the end (no sharing in the hot loop).',
    ],
    tradeoffs: [
      'Mutex — protects arbitrary multi-step critical sections, but slow under contention and can block.',
      'Atomic add — lock-free and fast for one variable, but does not protect larger invariants.',
      'Thread-local counters merged at the end — fastest and no contention, but the value is not live while running.',
    ],
    answer:
      'The statement `counter++` looks like one operation, but on the CPU it is **three**: **load** the value into a register, **add** one, **store** it back. Two threads can interleave: T1 loads 5, T2 loads 5, T1 stores 6, T2 stores 6. Two increments happened but the counter moved by one, a **lost update**. Because the outcome depends on exact timing, it differs on every run: that is a **race condition**.\n\nThe region that must not interleave is the **critical section**. Two fixes:\n- A **mutex**: `lock(); counter++; unlock();`. It is general and also works for multi-step updates, but every iteration pays for the lock and threads **block and wake up** under contention, so two million lock operations are slow.\n- An **atomic** operation: `atomic_fetch_add(&counter, 1)` compiles to a single hardware instruction (`lock xadd` on x86). It is far cheaper, but it still bounces the **cache line** between cores.\n\nThe best fix is often to **avoid sharing**: each thread keeps a local count and adds it to the total once at the end. That removes contention completely, at the cost of the total not being visible while the threads run.\n\nI would verify with **ThreadSanitizer** (`-fsanitize=thread`).',
    followUps: [
      'What is the difference between atomicity and visibility (memory ordering)?',
      'How does a compare-and-swap loop work?',
    ],
    mistakes: [
      'Marking the variable `volatile` and thinking it fixes the race.',
      'Locking around the whole loop (correct, but serialises everything).',
    ],
  },
  {
    id: 'iv-os-deadlock-prod',
    chapter: 'os-sync',
    lesson: 'os-deadlock',
    title: 'The app froze: diagnose and prevent a deadlock',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'A payments service intermittently freezes: CPU is 0%, requests hang, and it recovers only after a restart. A thread dump shows thread A holding lock `accountX` waiting for `accountY`, while thread B holds `accountY` waiting for `accountX`. Explain the deadlock using the four conditions and propose a fix that is safe for transfers between arbitrary accounts.',
    clarify: [
      'Do transfers lock both accounts at once?',
      'Are locks reentrant, and can we change the locking order?',
      'Is a timeout acceptable when acquiring locks?',
      'Could the database already be handling this with row locks?',
    ],
    hints: [
      'Name the four necessary conditions for deadlock.',
      'Breaking any one of them prevents it; which one is easiest to break here?',
      'Is there a natural total order over accounts?',
    ],
    approach: [
      'State the scenario: transfer(X→Y) in thread A, transfer(Y→X) in thread B, each takes "from" then "to".',
      'Map the four conditions: mutual exclusion, hold and wait, no preemption, circular wait: all present.',
      'Confirm with tooling: `jstack`/`jcmd Thread.print` reports "Found one Java-level deadlock" (or `gdb` + `thread apply all bt`).',
      'Prevent circular wait: always acquire locks in a global order, e.g. by account id: lock(min(id), max(id)).',
      'Alternatives: `tryLock` with timeout and back-off (break hold-and-wait), or a single coarse lock.',
      'Add tests (stress with random transfers) and a watchdog/alert on stuck threads.',
    ],
    tradeoffs: [
      'Global lock ordering — eliminates deadlock with no runtime cost, but needs discipline across all code paths.',
      'tryLock with timeout and retry — flexible, but risks livelock and needs back-off randomisation.',
      'One coarse lock — trivially safe, but serialises all transfers and kills throughput.',
    ],
    answer:
      'This is a textbook **deadlock**, and all four **Coffman conditions** hold:\n- **mutual exclusion**: a lock has one owner;\n- **hold and wait**: each thread holds one account while asking for another;\n- **no preemption**: locks cannot be taken away;\n- **circular wait**: A waits for B’s lock and B waits for A’s.\n\nIt happens when `transfer(X, Y)` and `transfer(Y, X)` run concurrently and each locks the "from" account first. Zero CPU and a permanent hang is the signature. A thread dump (`jstack`, or `gdb` with `thread apply all bt`) confirms it.\n\nSince I only need to break one condition, I break **circular wait** with a **global lock ordering**: always lock the account with the **smaller id first**, whichever is the source:\n\n`first = min(idX, idY); second = max(idX, idY); lock(first); lock(second);`\n\nThen no cycle can form, and there is no runtime overhead.\n\nAn alternative is `tryLock` with a timeout, releasing everything and retrying after a **random back-off**, which breaks hold-and-wait, but can cause **livelock** if the retries stay synchronised. A single global lock is safe but kills throughput.\n\nI would add a **stress test** with random transfers, and in production a **watchdog** alert on threads blocked longer than a threshold. If the data lives in a database, I would use the same ordering for row locks.',
    followUps: [
      'What is the difference between deadlock, livelock and starvation?',
      'How does priority inversion differ and how does priority inheritance help?',
    ],
    mistakes: [
      'Fixing it by adding timeouts only, without understanding the lock order.',
      'Ordering locks by something unstable such as object address without tie-break rules.',
    ],
  },

  // ───────────── 6. Memory Management ─────────────
  {
    id: 'iv-os-memory-leak-vs-cache',
    chapter: 'os-memory',
    lesson: 'os-address-spaces',
    title: 'Is it a leak? RSS keeps growing',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'A long-running Linux service shows RSS climbing from 400 MB to 3 GB over a week, while the app’s own object counts look stable. The ops team wants to restart it nightly. How do you determine whether it is a real leak, fragmentation, or just caching, and what would you look at in the process’s address space?',
    clarify: [
      'Is the service managed (JVM, Python) or native (C/C++)?',
      'Does RSS shrink under memory pressure, or only grow?',
      'Does the growth correlate with traffic or specific requests?',
      'Which allocator is used (glibc malloc, jemalloc)?',
    ],
    hints: [
      'Distinguish virtual size from resident size, and anonymous from file-backed memory.',
      'There is a file in /proc that breaks memory down by mapping.',
      'Free memory inside the allocator is not necessarily returned to the OS.',
    ],
    approach: [
      'Measure over time: `ps -o rss,vsz -p <pid>` and `pmap -x <pid>` or `/proc/<pid>/smaps_rollup`.',
      'Classify: file-backed (page cache, mapped libs) vs anonymous heap/stack; only anonymous growth is a leak candidate.',
      'See where: which mappings grow: the `[heap]`, many 64 MB arena mappings (glibc multi-arena), or mmaped regions.',
      'Distinguish leak from fragmentation: heap grows while live bytes (from app metrics or `malloc_stats`) stay flat means fragmentation / allocator retention.',
      'Use tools: `valgrind --leak-check`, heaptrack, jemalloc profiling, or language-level heap dumps for managed runtimes.',
      'Mitigate: `MALLOC_ARENA_MAX=2`, `malloc_trim`, jemalloc, fix the leak; restarts only as a stopgap with alerting.',
    ],
    tradeoffs: [
      'jemalloc/tcmalloc — usually lower fragmentation and good profiling, but a different tuning surface.',
      'Limiting arenas — less memory held, but more lock contention between threads.',
      'Scheduled restarts — hides the problem cheaply, but masks root cause and adds disruption.',
    ],
    answer:
      'I would start by being precise about **what** is growing. **RSS** is resident physical memory; **VSZ** is mapped virtual address space. I sample `ps -o rss,vsz` over time and look at `/proc/<pid>/smaps_rollup` or `pmap -x` to split memory into **file-backed** (page cache, shared libraries, which the kernel can drop) and **anonymous** (heap, stack, mmap), since only anonymous growth can be a leak.\n\nNext, find **where** it grows: the main `[heap]`, or many 64 MB **arena** regions, which is typical of glibc malloc in a multi-threaded program.\n\nThen compare against what the application thinks it is using. If **live bytes** (app metrics, `malloc_stats()`) are flat but the heap grows, it is **fragmentation** or the allocator holding freed memory, not a true leak. If live bytes grow too, it is a **real leak**, and I would use `valgrind --leak-check=full`, **heaptrack** or **jemalloc** heap profiling (or a heap dump for a JVM) to find the allocation site.\n\nMitigations for fragmentation: `MALLOC_ARENA_MAX=2`, `malloc_trim(0)`, or switching to **jemalloc**. I would keep nightly restarts only as a documented stopgap, with an alert on RSS slope.',
    followUps: [
      'What is the difference between internal and external fragmentation?',
      'What does the OOM killer look at when choosing a victim?',
    ],
    mistakes: [
      'Treating any RSS growth as a leak without separating page cache.',
      'Relying on restarts forever.',
    ],
  },
  {
    id: 'iv-os-tlb-huge-pages',
    chapter: 'os-memory',
    lesson: 'os-tlb',
    title: 'Database slows as its working set grows to 64 GB',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'An in-memory database with a 64 GB working set shows throughput dropping 30% compared with a 4 GB test, though everything fits in RAM and there is no swapping. `perf stat` reports a high dTLB-load-miss rate. Explain the mechanism and what you would change.',
    clarify: [
      'What page size is in use, and is THP enabled?',
      'Is access pattern random or sequential?',
      'Is it on bare metal or a VM (nested page tables)?',
      'Can the application use explicit huge pages?',
    ],
    hints: [
      'The TLB caches translations; how many entries does it have?',
      'Compute how much memory the TLB can cover with 4 KB pages.',
      'A bigger page means fewer translations for the same memory.',
    ],
    approach: [
      'Recall: every memory access needs virtual to physical translation; the TLB caches recent ones; a miss triggers a page-table walk (up to 4 memory accesses on x86-64).',
      'TLB reach: e.g. 1,536 L2 TLB entries x 4 KB = about 6 MB; a 64 GB random working set overwhelms it.',
      'Confirm: `perf stat -e dTLB-load-misses,dTLB-loads` and page-walk cycles.',
      'Fix: use huge pages: 2 MB pages give 512x coverage (1,536 x 2 MB = 3 GB); 1 GB pages for even more.',
      'Options: Transparent Huge Pages (`madvise` mode) or explicit hugetlbfs / `MAP_HUGETLB` pre-reserved pages.',
      'Re-measure; watch for THP compaction stalls and memory bloat; in VMs, ensure the host also backs guest memory with huge pages.',
    ],
    tradeoffs: [
      'Explicit hugetlbfs pages — predictable, no compaction stalls, but must be reserved up front and are not swappable.',
      'THP — automatic and easy, but khugepaged/compaction can cause latency spikes, so many databases recommend madvise or off.',
      'Better locality in the data structure — helps everywhere, but needs algorithmic work.',
    ],
    answer:
      'Every load or store uses a **virtual address**, and the hardware must translate it to a physical one. The **TLB** caches recent translations; on a miss the CPU does a **page-table walk**, up to four dependent memory accesses on x86-64, which is slow.\n\nThe TLB is small: roughly 1,500 entries. With **4 KB pages** that covers about **6 MB** (the "TLB reach"). A 4 GB test had enough locality to survive; a **64 GB working set with random access** misses constantly, which matches the high dTLB-miss count in `perf stat`.\n\nThe fix is **bigger pages**. A **2 MB huge page** covers 512 times more memory per entry, so the same TLB reaches about 3 GB, and 1 GB pages go further. Page walks also get shorter.\n\nI would use **explicit huge pages** (`hugetlbfs` or `MAP_HUGETLB`, reserved via `vm.nr_hugepages`) for the buffer pool, since they are predictable. **Transparent Huge Pages** are easier but can introduce **compaction stalls** and latency spikes, so I would set it to `madvise` rather than `always`.\n\nCosts: reserved memory that cannot be swapped, and possible internal waste. In a **VM**, the host must back it with huge pages too, otherwise the nested page-table walk makes things worse. Then I re-measure the miss rate and throughput.',
    followUps: [
      'What happens to the TLB on a context switch, and what is PCID?',
      'What is a multi-level page table and why is it used instead of one flat table?',
    ],
    mistakes: [
      'Blaming disk or swap when RAM is clearly sufficient.',
      'Turning THP to always in a latency-sensitive database without testing.',
    ],
  },

  // ───────────── 7. Virtual Memory ─────────────
  {
    id: 'iv-os-oom-killer',
    chapter: 'os-vm',
    lesson: 'os-virtual-memory',
    title: 'The OOM killer shot my process',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'A container host with 16 GB RAM and 2 GB swap suddenly lost its main database process. `dmesg` contains "Out of memory: Killed process 4121 (postgres)". Total RSS of all processes looked like 11 GB a minute earlier. Explain how Linux got there, how it chose a victim and how you stop it recurring.',
    clarify: [
      'Is the process inside a cgroup / container memory limit?',
      'What is `vm.overcommit_memory` set to?',
      'Was there a sudden memory spike (e.g. a big query, a fork)?',
      'Is swap enabled, and what is swappiness?',
    ],
    hints: [
      'Linux may promise more memory than exists (overcommit).',
      'The kernel picks a victim by a badness score; you can influence it.',
      'The limit may not be the machine but a cgroup.',
    ],
    approach: [
      'Read the log: `dmesg -T | grep -i -B5 -A30 "out of memory"`; it prints a table of processes, and whether it is a global OOM or a cgroup OOM (`memory cgroup out of memory`).',
      'Explain overcommit: malloc/mmap succeeds against virtual memory; pages are only allocated on first touch, so the kernel can run out at fault time.',
      'Explain victim selection: `oom_score` is based on RSS (+swap) scaled by `oom_score_adj` (-1000 to +1000).',
      'Find the spike: sar/PSI history, query logs; check `work_mem` x connections for PostgreSQL.',
      'Prevent: protect the DB (`oom_score_adj=-900` via systemd `OOMScoreAdjust`), set cgroup limits for the noisy neighbours, size shared buffers and connections.',
      'Consider `vm.overcommit_memory=2` for strict accounting, and monitor with PSI / `MemAvailable` alerts.',
    ],
    tradeoffs: [
      'oom_score_adj on the database — protects the critical process, but the kernel then kills something else, possibly more important.',
      'Strict overcommit (mode 2) — allocation fails early and predictably, but many apps (and fork of big processes) then fail.',
      'More swap — absorbs spikes, but a thrashing database is often worse than a clean kill.',
    ],
    answer:
      'Linux uses **overcommit**: `malloc` or `mmap` succeed against **virtual** memory, and physical pages are only allocated when first **touched**. Memory can therefore run out later, at page-fault time, when the kernel cannot reclaim cache or swap enough. At that point the **OOM killer** runs.\n\nIt scores every process using `/proc/<pid>/oom_score`, mostly proportional to RSS plus swap, adjusted by `oom_score_adj` (-1000 to +1000). The database was the biggest, so it was chosen.\n\nI would read `dmesg -T | grep -i "out of memory"`; the process table printed there shows who was using memory, and whether it was a **global** OOM or a **cgroup** limit (the message says "memory cgroup out of memory"). Then I look for the spike: for PostgreSQL, a large `work_mem x connections`, a runaway query or a parallel job. `sar -r` and PSI history help.\n\nPrevention:\n- protect the DB with `OOMScoreAdjust=-900` in systemd, and **limit the others** with cgroups (`MemoryMax`);\n- size buffers and connection counts to fit RAM;\n- consider **`vm.overcommit_memory=2`** so allocations fail early;\n- alert on `MemAvailable` and memory **pressure** (PSI).\n\nThe cost of protecting one process is that the kernel kills something else, so capacity planning is the real fix.',
    followUps: [
      'What is the difference between a global OOM kill and a cgroup OOM kill?',
      'How does swappiness change when the kernel starts swapping?',
    ],
    mistakes: [
      'Adding swap as the only answer.',
      'Ignoring cgroup limits when inside containers.',
    ],
  },
  {
    id: 'iv-os-thrashing-diagnosis',
    chapter: 'os-vm',
    lesson: 'os-thrashing',
    title: 'Server crawls, CPU idle, disk at 100%',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'A Java batch server on 8 GB RAM becomes extremely slow after the heap is raised to 7 GB. `top` shows CPU 90% iowait, `vmstat 1` shows `si/so` in the thousands per second and the disk is saturated. Explain what is happening and how you fix it for good.',
    clarify: [
      'What else runs on the host, and what is the page cache share?',
      'Is swap on SSD or HDD, and how big is it?',
      'Does the heap actually need 7 GB?',
      'Is the JVM heap pre-touched or has `swappiness` been changed?',
    ],
    hints: [
      'What happens when the working set is bigger than physical memory?',
      'Page faults that require disk I/O are millions of times slower than RAM hits.',
      'The JVM’s garbage collector touches lots of memory.',
    ],
    approach: [
      'Recognise thrashing: the working set exceeds RAM; the OS constantly evicts pages that are needed again soon, so it spends its time paging, not computing.',
      'Evidence: `vmstat 1` (si/so, wa), `sar -B` (pgscand, majflt/s), `/proc/pressure/memory`, `free -m` with high swap used.',
      'Why this workload: GC walks the whole heap, so with 7 of 8 GB given to the heap, OS + page cache + native memory leave too little, and GC touches swapped-out pages.',
      'Immediate: reduce the heap to about 50-60% of RAM (e.g. 4 GB) and stop competing processes.',
      'Better: right-size by measuring live set (GC logs), reduce per-job memory, or add RAM.',
      'Guardrails: pin the heap (`-Xms=-Xmx`, `AlwaysPreTouch`), lower `vm.swappiness`, and alert on major faults and PSI.',
    ],
    tradeoffs: [
      'Smaller heap — stops thrashing, but may cause more frequent GC or OutOfMemoryError if the live set is truly large.',
      'More RAM — fixes the root cause, but costs money and may be a delay if the app is wasteful.',
      'Lower swappiness / no swap — avoids slow paging, but the OOM killer fires sooner.',
    ],
    answer:
      'This is **thrashing**. The **working set** (what the process keeps touching) is larger than physical memory, so the kernel constantly **evicts** pages that are needed again almost immediately. Each of those is a **major page fault** that goes to disk, which is around 100,000 times slower than RAM (milliseconds vs nanoseconds). The CPU shows 90% **iowait** because it is stuck waiting for page-ins.\n\nThe evidence matches: `vmstat 1` with large **si/so** (swap in/out), `sar -B` with high `majflt/s` and `pgscand`, and `/proc/pressure/memory` showing heavy stall time.\n\nThe heap change triggered it: with 7 GB of 8 GB given to the JVM, the OS, native memory and page cache are squeezed. Worse, the **garbage collector walks the whole heap**, so it touches pages that have been swapped out and drags them back in.\n\nImmediate fix: lower `-Xmx` to roughly **half to two-thirds of RAM** and stop other memory-hungry processes. Then **size from data**: use GC logs to measure the real live set, reduce per-job memory, or buy more RAM.\n\nTo harden: set `-Xms` equal to `-Xmx` with `AlwaysPreTouch`, lower `vm.swappiness`, and alert on major faults and memory PSI. The trade-off is that less swap means the **OOM killer** acts sooner, which is usually preferable to a frozen server.',
    followUps: [
      'How does the working-set model or page-fault frequency (PFF) detect thrashing?',
      'Why is LRU hard to implement exactly and what does Linux use instead?',
    ],
    mistakes: [
      'Adding CPUs or threads to a machine that is waiting on disk.',
      'Increasing swap size, which only makes thrashing last longer.',
    ],
  },

  // ───────────── 8. Files & Storage ─────────────
  {
    id: 'iv-os-disk-full-inodes',
    chapter: 'os-files',
    lesson: 'os-file-systems',
    title: '"No space left on device" with 60% free',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'An application cannot create files: "No space left on device". `df -h` shows `/var` at 40% used with 120 GB free. Another time, `df` shows 100% used but `du -sh /var` adds up to only half of that. Explain both situations and how to resolve them.',
    clarify: [
      'What does `df -i` show?',
      'Which filesystem is it (ext4, xfs) and was it created with defaults?',
      'Are there deleted-but-open files, e.g. from log rotation?',
      'Do many tiny files get created (mail queue, sessions, cache)?',
    ],
    hints: [
      'A file system has more than one finite resource.',
      'Free space is only freed when the last reference to a file goes away.',
      'Compare df (filesystem view) with du (directory walk).',
    ],
    approach: [
      'Case 1: `df -i /var`; IUse% at 100% means inodes are exhausted: each file needs an inode, regardless of size.',
      'Find the culprit: `for d in /var/*; do echo $d $(find $d -xdev | wc -l); done`; typically millions of tiny session/cache files.',
      'Fix: delete/clean them, move them to tmpfs or a database; for ext4, inode count is fixed at mkfs time, so recreate with `-N`/`-i`, or use XFS (dynamic inodes).',
      'Case 2: df says full, du says half: space held by deleted-but-open files: `lsof +L1` or `lsof | grep deleted`.',
      'A process still holds a descriptor, so the blocks are not freed after `rm`; restart/HUP the process, or truncate via `: > /proc/<pid>/fd/<n>`.',
      'Also check reserved blocks (ext4 5% for root), snapshots, and mounts hiding data under a mountpoint.',
    ],
    tradeoffs: [
      'ext4 with more inodes — handles many small files, but costs a little capacity and must be decided at format time.',
      'XFS — inodes allocated dynamically, but cannot be shrunk.',
      'Restarting the process holding deleted files — frees space immediately, but causes a service blip; truncating via /proc avoids it.',
    ],answer:
      'A file system has two finite resources: **data blocks** and **inodes**. Every file, however small, needs one inode, and on **ext4** the number is **fixed at format time**. So "no space left" with 40% of blocks used usually means **inode exhaustion**. I confirm with `df -i /var`: if IUse% is 100%, something has created millions of tiny files (sessions, mail queue, cache). I find the directory with `find -xdev` counts, clean it up, and prevent recurrence by rotating, using **tmpfs** or a database for such data, or reformatting with more inodes (`mkfs.ext4 -i`), or using **XFS**, which allocates inodes dynamically.\n\nThe second symptom, `df` full but `du` half, comes from the fact that `du` walks directory entries while `df` asks the file system for used blocks. A file that is **deleted but still open** has no name any more but keeps its blocks until the last **file descriptor** closes. A rotated log whose writer was never signalled is the classic case. `lsof +L1` (or `lsof | grep deleted`) lists them. I fix it by restarting or sending **SIGHUP** so the process reopens its log, or truncating through `/proc/<pid>/fd/<n>`.\n\nOther causes: the **5% reserved** blocks for root, **snapshots**, and files hidden beneath a mount point.',
    followUps: [
      'What is stored in an inode and what is not (the file name)?',
      'How do hard links and symbolic links differ with respect to inodes?',
    ],
    mistakes: [
      'Only looking at `df -h` and assuming disk space is the only limit.',
      'Deleting more files while a process still holds the big one open.',
    ],
  },
  {
    id: 'iv-os-durability-fsync',
    chapter: 'os-files',
    lesson: 'os-journaling-raid',
    title: 'Power cut corrupted our data: design for durability',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'A small service writes order records to a file. After a power loss, the last 20 seconds of orders were missing and one file was half-written. Orders must survive crashes, but fsync on every write cuts throughput from 20,000 to 800 writes/s on your SATA SSD. Design the write path and storage so you keep durability and acceptable speed.',
    clarify: [
      'What data loss window is acceptable, if any (RPO)?',
      'Is the storage a single disk, RAID, or cloud block device?',
      'Do writes come from many clients that can be batched?',
      'Is a database an option instead of a custom file?',
    ],
    hints: [
      'write() returning does not mean the data is on disk.',
      'Where do the buffered bytes live, and what flushes them?',
      'Amortise the cost of a flush across many records.',
    ],
    approach: [
      'Explain buffering: `write()` copies into the page cache; the kernel writes back later (about 30 s); a crash loses it unless `fsync()` is called.',
      'Atomic file updates: write to a temp file, `fsync` it, `rename()` over the target (atomic), then `fsync` the directory.',
      'For a growing log: append-only write-ahead log (WAL) with checksums per record so a torn final record is detected and truncated on recovery.',
      'Throughput: group commit; batch many clients’ records and issue one `fsync` per batch (e.g. every 1-5 ms), acknowledging after the sync.',
      'Hardware: use drives with power-loss protection (capacitors), so fsync is cheap; avoid volatile write caches; consider `fdatasync`.',
      'Filesystem: journaling (ext4 `data=ordered`, XFS) keeps metadata consistent, but does not make application data durable; replicate for disk failure (RAID/replicas).',
    ],
    tradeoffs: [
      'fsync per write — strongest durability, but very low throughput.',
      'Group commit — large throughput gain, but adds a few ms latency per request.',
      'Periodic fsync (e.g. every second) — fastest, but accepts up to a second of data loss.',
    ],
    answer:
      'The root cause is that **`write()` only copies data into the page cache**. The kernel flushes it later, roughly every 30 seconds, so a power cut loses what was still in memory. A **journaling file system** protects its own **metadata** consistency, but not our application data unless we call **`fsync()`**.\n\nMy design:\n- Use an **append-only write-ahead log**. Each record has a length and a **checksum**, so after a crash we replay up to the last valid record and **truncate the torn one**. This fixes the half-written file.\n- For whole-file updates, use **write temp, fsync, rename, fsync the directory**; `rename` is atomic.\n- Recover the throughput with **group commit**: collect records from many concurrent requests into one batch and issue a single **`fsync`** per few milliseconds, and only then acknowledge the clients. At 800 syncs per second and 25 records per batch, that is 20,000 writes/s with an extra latency of a few ms.\n- Use drives with **power-loss protection**, which make flushes cheap, and disable volatile write caches.\n\nIf the business can lose up to a second, **periodic fsync** is faster. For disk failure rather than power loss, add **replication or RAID**, since journaling does not protect against a dead disk. Honestly, I would first consider using an existing database that already does all of this.',
    followUps: [
      'What is the difference between fsync and fdatasync?',
      'How does a copy-on-write file system such as ZFS or btrfs change the picture?',
    ],
    mistakes: [
      'Believing a journaling file system makes application writes durable.',
      'Forgetting to fsync the directory after a rename or file creation.',
    ],
  },

  // ───────────── 9. I/O & Devices ─────────────
  {
    id: 'iv-os-interrupt-storm',
    chapter: 'os-io',
    lesson: 'os-interrupts',
    title: 'One CPU core pegged by softirq under network load',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'A 10 GbE server shows CPU 0 at 100% in `si` (softirq) while other 15 cores are idle, and the NIC drops packets (`rx_dropped` increasing) at 800k packets/s. Explain how interrupts and drivers work here and how you would spread and reduce the load.',
    clarify: [
      'Does the NIC support multiple RX queues (RSS)?',
      'Is irqbalance running, and what do `/proc/interrupts` show?',
      'Is traffic a few big flows or many small ones?',
      'Which kernel and driver version, and is NAPI used?',
    ],
    hints: [
      'Each hardware interrupt lands on some CPU; which one?',
      'Interrupt handlers are split into a short top half and deferred work.',
      'The NIC can hash flows into several queues.',
    ],
    approach: [
      'Explain flow: packet arrives, DMA to a ring buffer, NIC raises a hardware interrupt, top half is short; NAPI then switches to polling and the bulk runs as softirq (NET_RX) on the same CPU.',
      'Evidence: `watch -d cat /proc/interrupts` (one queue’s IRQ incrementing on CPU0), `mpstat -P ALL 1`, `ethtool -S eth0`, `/proc/net/softnet_stat`.',
      'Spread load: enable multiqueue/RSS: `ethtool -l eth0` and `ethtool -L eth0 combined 16`; set IRQ affinity (`/proc/irq/N/smp_affinity`) or run irqbalance; use RPS/RFS if hardware lacks RSS.',
      'Reduce interrupts: interrupt coalescing (`ethtool -C eth0 rx-usecs 50`), GRO/LRO to merge packets, larger ring buffers (`ethtool -G`).',
      'Check for single-flow limits (one flow hashes to one queue); consider more flows or kernel bypass (XDP/DPDK) if needed.',
      'Re-test: drops go to zero, load evenly distributed; watch latency impact of coalescing.',
    ],
    tradeoffs: [
      'Interrupt coalescing — fewer interrupts and CPU cost, but adds latency (tens of microseconds).',
      'RSS / multiqueue with affinity — scales across cores, but a single big flow is still on one core.',
      'XDP / DPDK bypass — extreme packet rates, but bypasses kernel stack features and needs custom code.',
    ],
    answer:
      'When a packet arrives, the NIC **DMAs** it into a **receive ring** in RAM and raises a **hardware interrupt**. The **top half** handler is deliberately tiny; Linux then uses **NAPI**, which masks the interrupt and **polls** the ring from a **softirq** (NET_RX) on the **same CPU**. Here every queue’s interrupt lands on CPU 0, so one core does all the receive work at 800k packets per second, while 15 cores sit idle and the ring overflows, which shows up as `rx_dropped`.\n\nI would confirm with `watch -d cat /proc/interrupts` (one IRQ incrementing on CPU 0), `mpstat -P ALL 1` and `ethtool -S eth0`.\n\nFix, in order:\n- enable **multiple queues** (**RSS**) with `ethtool -L eth0 combined 16`, so the NIC hashes flows across queues;\n- spread the IRQs through **`smp_affinity`** or irqbalance, one queue per core, ideally on the NIC’s NUMA node;\n- if the hardware lacks RSS, use **RPS/RFS** in software;\n- reduce interrupt rate with **coalescing** (`ethtool -C`) and **GRO**, and enlarge rings with `ethtool -G`.\n\nTrade-offs: coalescing adds latency; and RSS hashes per flow, so a **single elephant flow** still lands on one core. For truly extreme rates, XDP or DPDK avoid kernel overhead at the cost of features. I would re-measure drops and per-core load afterwards.',
    followUps: [
      'Why is polling better than interrupts at very high packet rates?',
      'What is the difference between a hardware interrupt and a softirq?',
    ],
    mistakes: [
      'Blaming the application when the load is in softirq.',
      'Setting coalescing aggressively on a latency-sensitive service.',
    ],
  },
  {
    id: 'iv-os-run-a-program',
    chapter: 'os-io',
    lesson: 'os-run-a-program',
    title: 'What happens between pressing Enter and main()?',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'You type `./app` in a terminal and press Enter. Describe, from the shell to the first line of `main()`, what the OS does: processes, files, memory and I/O. Then explain why a second launch of the same program is much faster than the first.',
    clarify: [
      'Is it a dynamically linked ELF binary on Linux?',
      'Should I include dynamic loading of shared libraries?',
      'Do you want details about demand paging?',
      'Is the file on local disk or network storage?',
    ],
    hints: [
      'Who creates the new process?',
      'Does the kernel read the whole executable into RAM up front?',
      'Think about what stays in memory after the first run.',
    ],
    approach: [
      'Shell calls `fork()` to create a child, then `execve("./app")`.',
      'Kernel checks permissions, opens the file, reads the ELF header, and finds the interpreter (`ld.so`) for dynamic linking.',
      'It builds a new address space: maps code, data, bss, heap and stack via `mmap`, nothing is loaded yet (demand paging).',
      'Sets up argv/envp/auxv on the stack, sets the instruction pointer to the entry point (the interpreter first), and the process becomes runnable.',
      'The dynamic linker maps shared libraries (libc), resolves symbols, runs initialisers, then jumps to `_start`, which calls `main()`.',
      'On first touch of each page, a page fault makes the kernel read it from disk into the page cache and map it; the second launch finds the file pages in the page cache, avoiding disk I/O.',
    ],
    tradeoffs: [
      'Dynamic linking — shared libraries save memory and ease updates, but add start-up cost and version dependencies.',
      'Static linking — faster start and self-contained, but larger binaries and no shared updates.',
      'Demand paging — fast start and low memory use, but first accesses take page faults.',
    ],
    answer:
      'The shell is just a process. It calls **`fork()`** to make a child and the child calls **`execve("./app")`**. The kernel checks **execute permission**, opens the file, reads the **ELF header** and finds the program interpreter, usually the dynamic linker `ld.so`.\n\nIt then builds a brand new **address space**: it **maps** the code, data and bss segments with `mmap`, sets up the **stack** with `argv`, `envp` and auxiliary vector, and points the CPU’s instruction pointer at the entry. Crucially it does **not read the whole file**: pages are loaded lazily by **demand paging**. When the process touches a page for the first time, a **page fault** occurs, the kernel reads that block from disk into the **page cache**, maps it and resumes.\n\nThe dynamic linker then maps the shared libraries such as libc, resolves symbols and runs initialisers. Finally `_start` runs, sets up the C runtime and calls `main()`.\n\nThe second launch is faster because the executable and libraries are already in the **page cache**: page faults are served from RAM, no disk I/O, and shared library pages are shared with other processes. I can see this with `strace -f ./app` and with `/usr/bin/time -v` (major vs minor faults).',
    followUps: [
      'What are minor and major page faults?',
      'What is the difference between the heap growing through brk and mmap?',
    ],
    mistakes: [
      'Saying the kernel loads the entire executable into memory first.',
      'Forgetting the role of fork and the dynamic linker.',
    ],
  },

  // ───────────── 10. Virtualization & Containers ─────────────
  {
    id: 'iv-os-container-vs-vm',
    chapter: 'os-virt',
    lesson: 'os-containers',
    title: 'Containers or VMs for a multi-tenant platform?',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'You are building a platform that runs customers’ untrusted code, about 2,000 jobs per host-day, each short-lived (seconds to minutes). Start-up latency matters, density matters, but a breakout would be a serious incident. Compare containers and VMs at the kernel level and recommend an isolation design.',
    clarify: [
      'How untrusted is the code (arbitrary binaries or a restricted runtime)?',
      'What start-up time is required?',
      'Do jobs need a specific kernel or GPU?',
      'What is the cost of a breakout versus the cost of overhead?',
    ],
    hints: [
      'What do all containers on a host share that VMs do not?',
      'Which Linux features create the container illusion?',
      'There are in-between technologies.',
    ],
    approach: [
      'Containers: processes isolated by namespaces (pid, net, mnt, user, uts, ipc), limited by cgroups, restricted by seccomp/capabilities; all share ONE host kernel.',
      'VMs: a hypervisor (KVM) with hardware virtualisation (VT-x/EPT) gives each guest its own kernel; attack surface is the hypervisor and a small device model.',
      'Compare: containers start in ~100 ms with near-zero overhead and high density; VMs start in seconds and carry guest kernel memory, but give a much stronger boundary.',
      'Risk: a kernel vulnerability (about 300+ syscalls exposed) lets a container escape to the host; VM escapes are rarer.',
      'Recommend defence in depth: microVMs (Firecracker, Kata) or gVisor for untrusted code; hardened containers (rootless, user namespaces, seccomp default profile, read-only fs, dropped capabilities) for trusted code.',
      'Add: per-tenant network policy, resource limits, and node pools separating tenants.',
    ],
    tradeoffs: [
      'Plain containers — best density and start-up, but a shared kernel is a large attack surface.',
      'Full VMs — strong isolation, but heavier and slower to boot.',
      'MicroVMs (Firecracker/Kata) — VM-grade isolation with ~125 ms boot and small memory overhead, but more operational complexity and no full device support.',
    ],
    answer:
      'The key difference is the **kernel**. A **container** is just a normal process isolated by **namespaces** (pid, net, mount, user, ipc, uts) and limited by **cgroups**, with **seccomp** and dropped **capabilities** as extra locks. Every container on the host **shares one kernel**. That makes containers start in around 100 ms with almost no overhead, but a kernel vulnerability reachable through the hundreds of system calls is a path to **container escape**, affecting all tenants.\n\nA **VM** runs a **guest kernel** on a **hypervisor** (KVM with VT-x/EPT hardware support). The attack surface is the hypervisor and its device emulation, which is much smaller, so escapes are rarer. The cost is more memory per guest and boot times in seconds.\n\nFor **untrusted customer code** I would not use plain containers. I would use **microVMs** such as **Firecracker** or Kata, which give VM-level isolation with boot around 125 ms and a few MB of overhead, or **gVisor**, which intercepts syscalls in user space. This keeps start-up and density acceptable.\n\nOn top: rootless, **user namespaces**, a strict seccomp profile, read-only root file system, per-tenant network policy and resource limits, and separate node pools for different tenants.\n\nFor **trusted internal services**, hardened containers are fine and far cheaper.',
    followUps: [
      'What is a Type 1 versus a Type 2 hypervisor?',
      'How do user namespaces change what root inside a container means?',
    ],
    mistakes: [
      'Saying containers are "lightweight VMs", ignoring the shared kernel.',
      'Running untrusted code as root in a privileged container.',
    ],
  },
  {
    id: 'iv-os-container-oom-cpu',
    chapter: 'os-virt',
    lesson: 'os-security-isolation',
    title: 'Container keeps getting killed and throttled',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'In production, a Java container with limits of `memory: 1Gi` and `cpu: 500m` restarts every few hours with exit code 137 (OOMKilled), and between restarts its latency is erratic. The JVM is configured with `-Xmx1g`. `nproc` inside the container prints 32. Explain the causes using cgroups and fix them.',
    clarify: [
      'Which JVM version, and is it container-aware?',
      'What are memory limits versus requests?',
      'Is there off-heap/native memory use (Netty, metaspace, threads)?',
      'Does `container_cpu_cfs_throttled_periods_total` increase?',
    ],
    hints: [
      'Heap is not the whole process memory.',
      'cgroups enforce limits, but the app may not know about them.',
      'A CPU limit is enforced in time slices, not by the number of cores.',
    ],
    approach: [
      'Exit 137 = SIGKILL (128+9): the cgroup memory limit was exceeded and the kernel OOM-killed the process (check `dmesg` or `kubectl describe pod` → OOMKilled).',
      'Memory math: heap 1 GB equals the whole limit; add metaspace, thread stacks, code cache, direct buffers, so the total exceeds 1 GiB.',
      'Fix: set heap to about 60-70% of the limit (e.g. `-XX:MaxRAMPercentage=65`) and cap native areas; raise the limit if the live set needs it.',
      'CPU: `cpu: 500m` is a CFS quota (50 ms per 100 ms period); the JVM sees 32 CPUs from the host (old JVMs), so it sizes GC and thread pools for 32.',
      'Result: multi-threaded bursts use the 50 ms quota quickly and are throttled for the rest of the period, causing latency spikes (check `/sys/fs/cgroup/cpu.stat` nr_throttled).',
      'Fix: use a container-aware JVM (`-XX:ActiveProcessorCount=1` or newer JDK), reduce GC/thread pool sizes, raise the CPU limit or use requests without limits.',
    ],
    tradeoffs: [
      'Tight CPU limits — fair sharing and predictable bills, but throttling hurts bursty latency.',
      'No CPU limit, only requests — avoids throttling, but a noisy neighbour can take extra CPU when the node is busy.',
      'Larger memory limit — avoids OOM kills, but lowers packing density and costs more.',
    ],
    answer:
      '**Exit code 137** is 128 + 9: the process was sent **SIGKILL**, here by the kernel’s **OOM killer** because the **cgroup memory limit** of 1 GiB was exceeded (`kubectl describe pod` shows OOMKilled). The mistake is setting `-Xmx1g` equal to the container limit. The JVM uses far more than heap: **metaspace**, **thread stacks**, **code cache**, **direct buffers**, GC structures. Total RSS exceeds 1 GiB even though the heap alone does not. I would set `-XX:MaxRAMPercentage=60-70`, cap direct memory and metaspace, and check the real footprint with Native Memory Tracking.\n\nThe erratic latency is **CPU throttling**. A limit of `500m` is a **CFS quota**: 50 ms of CPU time per 100 ms period, across all threads. Old JVMs read the host’s 32 CPUs, sizing GC and thread pools for 32 cores, so a burst of parallel threads burns the 50 ms in a few milliseconds and the whole container is **frozen** until the next period. I verify with `nr_throttled` and `throttled_time` in `/sys/fs/cgroup/cpu.stat`.\n\nFixes: a **container-aware JVM** (or `-XX:ActiveProcessorCount`), smaller pools, and either a higher CPU limit or **requests without limits**. The trade-off is that without limits a noisy neighbour can compete for CPU, while tight limits cause throttling, so I choose based on how latency-sensitive the service is.',
    followUps: [
      'What does the cpu.weight / cpu.shares setting do compared with the quota?',
      'How do cgroup v2 memory.high and memory.max differ?',
    ],
    mistakes: [
      'Setting heap equal to the container memory limit.',
      'Assuming `nproc` inside the container reflects its CPU limit.',
    ],
  },
];

export default scenarios;
