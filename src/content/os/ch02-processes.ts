import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: What is a process ───────────────────────── */
const whatIsAProcess: Lesson = {
  id: 'os-what-is-a-process',
  title: 'What Is a Process?',
  minutes: 9,
  level: 'Beginner',
  summary: 'A program is a file on your disk; a process is that program actually running, with its own memory and its own ID number.',
  bigIdea: 'A program is a recipe sitting in a cookbook; a process is that recipe being cooked right now, with its own counter space, ingredients and notes.',
  learn: [
    'The difference between a program and a process',
    'The four parts of a process’s memory: code, data, heap and stack',
    'What the kernel’s PCB (process control block) remembers',
    'What a PID is',
    'How to list processes with `ps` or Task Manager',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'disk', kind: 'disk', x: 100, y: 220, label: 'Program file', sub: 'on disk', info: 'An executable file such as /usr/bin/python3 or notepad.exe. It just sits there until you run it.' },
      { id: 'proc', kind: 'process', x: 250, y: 220, label: 'Process', sub: 'PID 4242', info: 'A running instance of the program, with its own memory, open files and state.' },
      { id: 'stack', kind: 'queue', x: 430, y: 60, label: 'Stack', info: 'Holds function calls and local variables. Grows and shrinks as functions are called and return.' },
      { id: 'heap', kind: 'ram', x: 430, y: 170, label: 'Heap', info: 'Memory the program asks for while running (malloc, new). Grows as needed.' },
      { id: 'data', kind: 'db', x: 430, y: 280, label: 'Data', info: 'Global and static variables, set up when the program starts.' },
      { id: 'code', kind: 'file', x: 430, y: 390, label: 'Code', sub: 'text', info: 'The machine instructions of the program. Read-only, and shared between processes running the same program.' },
      { id: 'kernel', kind: 'kernel', x: 660, y: 100, label: 'Kernel', info: 'Keeps a record (PCB) for every process.' },
      { id: 'pcb', kind: 'file', x: 660, y: 250, label: 'PCB', sub: 'PID 4242', info: 'The process control block: the kernel’s ID card for one process.' },
    ],
    links: [
      { from: 'disk', to: 'proc', label: 'load' },
      { from: 'proc', to: 'stack' },
      { from: 'proc', to: 'heap' },
      { from: 'proc', to: 'data' },
      { from: 'proc', to: 'code' },
      { from: 'kernel', to: 'pcb' },
    ],
  },
  steps: [
    {
      label: 'Program',
      tag: 'problem',
      title: 'A program on its own does nothing',
      body:
        'A **program** is just a file on your disk, full of instructions. While it sits there, nothing happens. It doesn’t use the CPU or any memory. It is like a sleeping set of instructions. Something must wake it up and actually follow those instructions.',
      analogy: 'It’s like a recipe in a cookbook on the shelf. The recipe is there, but no cake is being made until somebody starts cooking.',
      deeper:
        'A program is a passive **executable file**: ELF on Linux, PE (`.exe`) on Windows, Mach-O on macOS. It contains machine code, initialised data, a list of shared libraries to load and an entry point address.\n\nOn disk it consumes only storage. It becomes active only when the OS loads it and creates an execution context for it, which is what we call a **process**.',
      scene: {
        hide: ['proc', 'stack', 'heap', 'data', 'code', 'kernel', 'pcb'],
        active: ['disk'],
        notes: [{ at: 'disk', text: 'Just a file.\nNothing is running.', pos: 'top' }],
      },
    },
    {
      label: 'Process',
      tag: 'concept',
      title: 'Running it makes a process',
      body:
        'When you double-click a program, the OS loads it into memory and starts it. That running copy is called a **process**. You can run the same program twice, like two browser windows, and get two separate processes. Each one has its own memory and works on its own.',
      analogy: 'A process is the recipe being cooked. Two cooks can follow the same recipe at the same time, each making their own cake on their own counter.',
      deeper:
        'A **process** is a program in execution: an address space, one or more threads, a set of open resources (files, sockets), credentials (user/group), and scheduling state.\n\nLinux creates one with `fork()` + `execve()`; Windows with `CreateProcess()`. The loader maps the executable’s segments into memory (lazily, on demand), maps shared libraries such as `libc.so`, sets up a stack with `argv` and environment variables, and jumps to the entry point.',
      callout: { kind: 'key', text: 'Program = the instructions. Process = the instructions running right now.' },
      scene: {
        hide: ['stack', 'heap', 'data', 'code', 'kernel', 'pcb'],
        active: ['proc'],
        packets: [{ path: ['disk', 'proc'], label: 'load & run', tone: 'req' }],
      },
    },
    {
      label: 'Memory',
      tag: 'concept',
      title: 'A process’s memory has four parts',
      body:
        'Every process gets its own private piece of memory. It is split into four parts. **Code** holds the instructions. **Data** holds values that last the whole time. The **heap** holds things the program creates while it runs. The **stack** keeps track of which job it’s doing right now.',
      analogy: 'Imagine a cook’s counter with four areas: the recipe card, the pantry shelf, a big mixing area that fills up as you go, and a pile of sticky notes saying what step you are on.',
      deeper:
        'A classic process address space, from low to high addresses:\n\n- **Text** (code): machine instructions, read-only and executable.\n- **Data / BSS**: initialised and zero-initialised globals.\n- **Heap**: dynamic allocations, grows upward (`brk`, `mmap`).\n- Memory-mapped region: shared libraries and `mmap` files.\n- **Stack**: call frames, grows downward from the top.\n\nSee a real layout with `cat /proc/<pid>/maps` or `pmap <pid>`. Address-space layout randomisation (ASLR) shifts these regions on every run.',
      scene: {
        hide: ['kernel', 'pcb'],
        active: ['stack', 'heap', 'data', 'code'],
        dim: ['disk'],
        zones: [{ label: 'Process memory', x: 360, y: 8, w: 140, h: 430, tone: 'req' }],
      },
    },
    {
      label: 'Code & data',
      tag: 'concept',
      title: 'Code and data',
      body:
        'The **code** part holds the program’s instructions. The process can read them but not change them, which keeps it safe. The **data** part holds **global variables** (values the whole program can see), like a high score that lasts all game long. Both are set up when the program starts.',
      analogy: 'The recipe card is laminated so nobody can scribble on it. The pantry shelf holds ingredients you will use all through the cooking.',
      deeper:
        'The text segment is mapped **read + execute**, never write, which blocks a whole class of code-injection attacks (W^X). Because it is read-only, ten processes running the same binary share one physical copy of the code in RAM.\n\nThe data segment holds initialised globals (`int score = 100;`), and **BSS** holds zero-initialised ones (`static int count;`), which take no space in the file. Both are private and writable, using copy-on-write if shared after `fork()`.',
      scene: {
        hide: ['kernel', 'pcb'],
        active: ['code', 'data'],
        dim: ['stack', 'heap'],
        hot: ['proc-code', 'proc-data'],
        zones: [{ label: 'Process memory', x: 360, y: 8, w: 140, h: 430, tone: 'req' }],
        packets: [{ path: ['code', 'proc'], label: 'next instruction', tone: 'data' }],
      },
    },
    {
      label: 'Heap',
      tag: 'concept',
      title: 'The heap grows as you need it',
      body:
        'Sometimes a program doesn’t know in advance how much memory it needs. A game might load more levels, or a chat app more messages. So it asks for more memory while it runs. That memory comes from the **heap**. When the program is done with it, it should give it back.',
      analogy: 'It’s like a big mixing area on the counter. You pull out more bowls when the recipe needs them, and you should wash and put them away afterwards.',
      deeper:
        'Heap memory is managed by an allocator in user space (`malloc`/`free` in glibc, jemalloc, mimalloc, the JVM or V8 garbage collectors). The allocator gets large chunks from the kernel with `brk` or `mmap` and slices them up.\n\nForgetting to free memory causes a **memory leak**: the process’s resident size (RSS) keeps growing. Using memory after freeing it is a dangerous bug (use-after-free). Garbage-collected languages handle freeing for you, at some CPU cost.',
      callout: { kind: 'warn', text: 'A program that keeps asking for memory and never gives it back has a **memory leak**. It slowly eats up your RAM.' },
      scene: {
        hide: ['kernel', 'pcb'],
        active: ['heap'],
        dim: ['code', 'data', 'stack'],
        hot: ['proc-heap'],
        zones: [{ label: 'Process memory', x: 360, y: 8, w: 140, h: 430, tone: 'req' }],
        packets: [{ path: ['proc', 'heap'], label: 'malloc(1 KB)', tone: 'req' }],
        notes: [{ at: 'heap', text: 'Grows while\nthe program runs', tone: 'data', pos: 'right' }],
      },
    },
    {
      label: 'Stack',
      tag: 'concept',
      title: 'The stack remembers where you are',
      body:
        'When a program calls a **function** (a small named job, like `drawPlayer`), it puts a note on the **stack**. The note holds the function’s own little variables and where to go back to. When the function finishes, its note is thrown away. The newest note is always on top.',
      analogy: 'Think of a pile of sticky notes. Start a sub-task and you stick a new note on top. Finish it and you peel it off, and the note below tells you what you were doing before.',
      deeper:
        'Each call pushes a **stack frame** with the return address, saved registers, arguments and local variables; the stack pointer register (`rsp`) tracks the top. Frames pop on return, so stack allocation is essentially free.\n\nThe stack is limited (Linux default 8 MB for the main thread, see `ulimit -s`; Windows 1 MB). Deep or infinite recursion hits the guard page and crashes with a **stack overflow**. Each thread has its own stack.',
      scene: {
        hide: ['kernel', 'pcb'],
        active: ['stack'],
        dim: ['code', 'data', 'heap'],
        hot: ['proc-stack'],
        zones: [{ label: 'Process memory', x: 360, y: 8, w: 140, h: 430, tone: 'req' }],
        packets: [
          { path: ['proc', 'stack'], label: 'call drawPlayer()', tone: 'ctrl' },
          { path: ['stack', 'proc'], label: 'return', tone: 'res', delay: 1.8 },
        ],
      },
    },
    {
      label: 'PCB',
      tag: 'concept',
      title: 'The kernel’s ID card: the PCB',
      body:
        'The kernel keeps a record card for every process. It is called the **PCB** (process control block). It holds the process’s ID number, whether it is running or waiting, where it was up to, which files it has open, and who owns it. The kernel looks at this card to manage the process.',
      analogy: 'It’s like the head chef’s clipboard. For each cook it notes their name, which recipe they’re on, which step they reached and which tools they’re using.',
      deeper:
        'The PCB holds everything the kernel needs: PID and parent PID, state, saved CPU registers and program counter, scheduling priority, memory map (page-table root), open file descriptor table, credentials (UID/GID), signal handlers and accounting.\n\nIn Linux it is `struct task_struct` (several KB each); in Windows, the `EPROCESS` and `ETHREAD` structures. Much of it is visible under `/proc/<pid>/` (`status`, `fd/`, `maps`, `limits`).',
      callout: { kind: 'key', text: 'The PCB is how the kernel keeps track of each process.' },
      scene: {
        active: ['kernel', 'pcb'],
        dim: ['stack', 'heap', 'data', 'code'],
        hot: ['kernel-pcb'],
        tables: [
          {
            title: 'PCB for PID 4242',
            cols: ['Field', 'Value'],
            rows: [
              ['PID', '4242'],
              ['State', 'Running'],
              ['Next instruction', '0x401a2c'],
              ['Open files', '0, 1, 2, 3'],
              ['Owner', 'alice'],
            ],
            hi: [0, 1],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'PIDs',
      tag: 'example',
      title: 'Every process has a number',
      body:
        'Each process gets a **PID** (process ID), a number like 4242. The OS uses it to tell processes apart, even two copies of the same program. You can see them all. On Linux, type `ps` or `top`. On Windows, open **Task Manager** and look at the Details tab.',
      analogy: 'It’s like every cook in a big kitchen wearing a numbered badge. Two cooks making the same cake still have different numbers.',
      deeper:
        'PIDs are assigned incrementally and recycled after the process exits (Linux max set by `/proc/sys/kernel/pid_max`, often 4,194,304). Useful commands:\n\n- `ps aux` or `ps -ef`: all processes with user, CPU, memory.\n- `top` / `htop`: live view.\n- `pgrep firefox`, `pidof sshd`: find PIDs by name.\n- Windows: `tasklist`, `Get-Process` in PowerShell.\n\n`echo $$` prints your shell’s own PID, and `/proc/self` always points to the current process.',
      callout: { kind: 'tip', text: 'Open Task Manager (Ctrl+Shift+Esc) and add the PID column to see each process’s number.' },
      scene: {
        active: ['proc', 'pcb'],
        dim: ['stack', 'heap', 'data', 'code'],
        tables: [
          {
            title: 'ps output',
            cols: ['PID', 'Name', 'Memory'],
            rows: [
              ['1', 'systemd', '12 MB'],
              ['812', 'sshd', '8 MB'],
              ['4242', 'python3', '45 MB'],
              ['4250', 'python3', '47 MB'],
            ],
            hi: [2, 3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **program** is a file. A **process** is that program running.\n- A process’s memory has **code**, **data**, **heap** and **stack**.\n- The kernel keeps a **PCB** record card for each process.\n- Each process has a **PID** number.\n- See them with `ps`, `top` or Task Manager.',
      deeper:
        '- Process = address space + threads + resources + kernel state.\n- Layout: text, data/BSS, heap (grows up), mmap region, stack (grows down).\n- The PCB (`task_struct`, `EPROCESS`) stores state, registers, memory map, fds and credentials.\n- PIDs are unique while the process lives and are reused afterwards.\n\nTry it: `cat /proc/$$/status` shows your shell’s PCB fields.',
      scene: { active: ['disk', 'proc', 'stack', 'heap', 'data', 'code', 'kernel', 'pcb'] },
    },
  ],
  devNotes: [
    'Watch RSS (resident memory) over time in `top` or Task Manager; steady growth under constant load usually means a leak.',
    'Never store a PID long-term to identify a process: PIDs are reused. Use pidfds (`pidfd_open`) on Linux or process handles on Windows.',
    'Big objects belong on the heap; large local arrays or deep recursion can overflow the small stack, especially in threads.',
    '`/proc/<pid>/` is a goldmine for debugging: `fd/` (open files), `maps` (memory), `environ`, `cmdline`, `limits`.',
  ],
  interview: [
    {
      q: 'What is the difference between a program and a process?',
      a: 'A program is a passive executable file on disk. A process is an active instance of that program: it has its own virtual address space (code, data, heap, stack), one or more threads, open file descriptors, credentials and kernel bookkeeping in a PCB. One program can have many processes at the same time, each isolated from the others.',
    },
    {
      q: 'Describe the memory layout of a process.',
      a: 'From low to high addresses: the **text** segment (read-only code), **data** (initialised globals), **BSS** (zero-initialised globals), the **heap** growing upward for dynamic allocation, a region for memory-mapped files and shared libraries, and the **stack** growing downward for call frames and locals. The kernel is mapped at the top but inaccessible in user mode. ASLR randomises base addresses.',
    },
    {
      q: 'What is stored in a process control block?',
      a: 'Process ID and parent ID, state (running, ready, blocked…), saved registers including the program counter and stack pointer, scheduling information (priority, time used), memory-management info (page-table root, memory regions), the open file table, credentials, signal state and accounting data. On a context switch, the kernel saves the CPU state into it and restores the next process’s state from its PCB.',
    },
  ],
  pitfalls: [
    'Thinking the heap and stack are separate physical chips. They are just regions of the same virtual address space.',
    'Assuming two processes of the same program share variables. They don’t; only read-only code pages are shared.',
    'Confusing a stack overflow (too many nested calls) with a heap exhaustion or memory leak.',
  ],
};

/* ───────────────────────── Lesson: Process states ───────────────────────── */
const processStates: Lesson = {
  id: 'os-process-states',
  title: 'Process States',
  minutes: 8,
  level: 'Beginner',
  summary: 'A process moves between being new, ready, running, waiting and finished, depending on whether it has the CPU and what it is waiting for.',
  bigIdea: 'Process states are like a playground swing: kids join the line, wait their turn, swing for a while, step aside if they need to tie a shoe, and eventually go home.',
  learn: [
    'The five process states: new, ready, running, waiting, terminated',
    'What moves a process from one state to another',
    'Why a running process can be sent back to ready',
    'Why waiting for the disk or network means waiting, not ready',
    'How to see states with `ps` and `top`',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'newp', kind: 'process', x: 100, y: 100, label: 'New', info: 'The process is being created: the kernel builds its PCB and memory.' },
      { id: 'ready', kind: 'queue', x: 260, y: 230, label: 'Ready', info: 'Ready to run and waiting only for a free CPU. Processes here sit in the ready queue.' },
      { id: 'running', kind: 'cpu', x: 540, y: 230, label: 'Running', info: 'Actually executing on a CPU core. One process per core at a time.' },
      { id: 'waiting', kind: 'clock', x: 400, y: 370, label: 'Waiting', sub: 'blocked', info: 'Waiting for something else: a disk read, a network packet, a key press, a timer.' },
      { id: 'done', kind: 'process', x: 700, y: 100, label: 'Terminated', info: 'Finished. The kernel frees its memory, keeping only a tiny record until the parent collects its exit code.' },
    ],
    links: [
      { from: 'newp', to: 'ready', label: 'admitted' },
      { from: 'ready', to: 'running', label: 'scheduled' },
      { from: 'running', to: 'waiting', label: 'waits for I/O' },
      { from: 'waiting', to: 'ready', label: 'I/O done' },
      { from: 'running', to: 'done', label: 'exit' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Hundreds of processes, a few CPUs',
      body:
        'Your computer may have 300 processes but only 8 CPU cores. A core can run just one process at a time. So most processes are not running at any moment. The OS keeps track of what each process is doing using a **state** (a label for what it’s up to right now).',
      analogy: 'Imagine a playground with one swing and lots of kids. Only one kid swings at a time. The others are lining up, tying a shoe, or heading home.',
      deeper:
        'At any instant at most N processes (threads) run on N cores; the rest are in queues managed by the kernel. The kernel tracks each one’s **state** in its PCB and moves it between queues as events happen.\n\nThe classic five-state model is: **new**, **ready**, **running**, **waiting** (blocked) and **terminated**. Real kernels have more detail, but the model maps directly onto them.',
      scene: {
        active: ['running'],
        notes: [{ at: 'running', text: 'Only one process per\ncore can be here', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'New',
      tag: 'concept',
      title: 'New: being created',
      body:
        'When you start an app, its process is **new**. The OS is still setting it up. It makes the process’s record card, gives it a number and prepares its memory. It can’t run yet, because it isn’t finished being built.',
      analogy: 'A new kid has just arrived at the playground. They’re still taking off their coat and haven’t joined the line yet.',
      deeper:
        'In the **new** state the kernel allocates a PID and PCB, sets up the address space and copies or maps the parent’s resources (`fork`/`clone`), or loads the executable (`execve`).\n\nBatch systems also used this state for **admission control**: limiting how many jobs enter the ready queue. On Linux a freshly forked task is briefly marked `TASK_NEW` before being woken into the run queue.',
      scene: {
        hide: ['ready', 'running', 'waiting', 'done'],
        active: ['newp'],
        notes: [{ at: 'newp', text: 'Setting up memory\nand a PID…', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Ready',
      tag: 'concept',
      title: 'Ready: waiting for a turn',
      body:
        'Once set up, the process moves to **ready**. It has everything it needs except a CPU. It waits in a line called the **ready queue** (the list of processes waiting for a turn). Lots of processes can be ready at the same time.',
      analogy: 'The kid has joined the line for the swing. They are ready to go the moment it’s free.',
      deeper:
        'A ready process is runnable: all it lacks is a CPU. The kernel keeps runnable tasks in per-CPU **run queues** (on Linux a red-black tree ordered by virtual deadline under EEVDF).\n\nIn `ps` and `top`, both ready and running tasks show state **R**. The **load average** (`uptime`) roughly counts tasks that are runnable or in uninterruptible wait; a load of 12 on an 8-core box means some are queuing.',
      scene: {
        hide: ['running', 'waiting', 'done'],
        active: ['ready'],
        hot: ['newp-ready'],
        packets: [{ path: ['newp', 'ready'], label: 'P1', tone: 'req' }],
      },
    },
    {
      label: 'Running',
      tag: 'concept',
      title: 'Running: on the CPU',
      body:
        'The **scheduler** (the part of the OS that picks who goes next) chooses a process from the line and puts it on a CPU. Now it is **running**: the CPU is following its instructions. Only one process per CPU core can be running at once.',
      analogy: 'It’s the kid’s turn. They hop on the swing and off they go!',
      deeper:
        'The scheduler selects a ready task and performs a **context switch**: it restores the task’s saved registers and memory map, then jumps to where it left off. This is called **dispatch**.\n\nWhile running, the task executes in user mode, entering kernel mode for system calls and interrupts. `top` shows the percentage of time each task spends running, split into user (`us`) and system (`sy`) time.',
      scene: {
        hide: ['waiting', 'done'],
        active: ['running'],
        hot: ['ready-running'],
        packets: [{ path: ['ready', 'running'], label: 'P1', tone: 'ok' }],
      },
    },
    {
      label: 'Time up',
      tag: 'concept',
      title: 'Time’s up: back to ready',
      body:
        'Each process only gets a short turn, maybe a few milliseconds. When the turn ends, a timer tells the OS. The OS takes the CPU away and puts the process back in the **ready** line, so someone else can have a go. This is called **preemption** (taking the CPU away before the process is done).',
      analogy: 'The swing monitor blows a whistle: “Time’s up!” The kid gets off and goes to the back of the line so the next kid can swing.',
      deeper:
        'A hardware **timer interrupt** fires periodically (or at a programmed deadline in tickless kernels). If the running task has used its time slice, or a higher-priority task has become ready, the kernel **preempts** it: running → ready.\n\nA task can also give up the CPU voluntarily with `sched_yield()`. Preemptive multitasking is why one infinite loop can’t freeze a modern OS, unlike cooperative systems such as Windows 3.1 or classic Mac OS.',
      callout: { kind: 'key', text: 'Running → ready happens when the turn is over. The process didn’t do anything wrong; it just has to share.' },
      scene: {
        hide: ['waiting', 'done'],
        active: ['ready', 'running'],
        hot: ['ready-running'],
        packets: [{ path: ['running', 'ready'], label: 'P1 (time up)', tone: 'ctrl' }],
        notes: [{ at: 'running', text: 'Timer: 4 ms used up', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Waiting',
      tag: 'concept',
      title: 'Waiting: stuck until something happens',
      body:
        'Sometimes a running process needs something slow, like a file from the disk or a message from the Internet. It can’t do anything until it arrives. So it moves to **waiting**, and gives up the CPU. When the file arrives, it goes back to **ready**, not straight to running.',
      analogy: 'The kid’s shoelace comes undone. They step off the swing to tie it. When they’re done, they join the line again; they don’t push straight back on.',
      deeper:
        'A blocking system call (`read` on an empty socket, a disk read that misses the cache, `sleep`, waiting for a lock) moves the task to a **wait queue**: running → waiting. The CPU is given to someone else immediately.\n\nWhen the event occurs (often signalled by a device interrupt), the kernel wakes the task: waiting → ready. Linux shows **S** (interruptible sleep) or **D** (uninterruptible, usually disk I/O) in `ps`. Many tasks in D state often point to a storage problem.',
      scene: {
        hide: ['done'],
        active: ['waiting'],
        hot: ['running-waiting', 'waiting-ready'],
        packets: [
          { path: ['running', 'waiting'], label: 'P1 reads file', tone: 'req' },
          { path: ['waiting', 'ready'], label: 'P1 (data here)', tone: 'res', delay: 1.8 },
        ],
      },
    },
    {
      label: 'Terminated',
      tag: 'concept',
      title: 'Terminated: all done',
      body:
        'When the process finishes, or is closed, it becomes **terminated**. The OS takes back its memory and closes its files. It keeps a tiny note with the process’s **exit code** (a number saying if it finished well, 0 means OK) until its parent reads it. Then it’s gone for good.',
      analogy: 'The kid’s parent calls them home. They wave goodbye, and the swing monitor writes “went home happy” in the notebook.',
      deeper:
        'A process terminates by calling `exit()` (or returning from `main`), or by being killed by a signal. The kernel releases memory, closes file descriptors and notifies the parent with **SIGCHLD**. Until the parent calls `wait()`/`waitpid()`, the task remains a **zombie** (state **Z**) holding just its PID and exit status.\n\nBy convention exit code 0 means success; check it in a shell with `echo $?` (Linux) or `%ERRORLEVEL%` / `$LASTEXITCODE` (Windows).',
      scene: {
        active: ['done'],
        hot: ['running-done'],
        packets: [
          { path: ['ready', 'running'], label: 'P1', tone: 'req' },
          { path: ['running', 'done'], label: 'exit(0)', tone: 'ok', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Many',
      tag: 'example',
      title: 'Lots of processes, all moving',
      body:
        'In real life, many processes move around at once. One is running, a few are ready in line, and lots are waiting for clicks, messages or files. Most processes on your computer spend most of their time **waiting**. You can see the states with `ps` on Linux: R, S, D, Z.',
      analogy: 'Look at the whole playground: one kid swinging, a few in line, many on the benches waiting for their friends.',
      deeper:
        'Linux state letters in `ps -eo pid,stat,comm` or `top`:\n\n- **R**: running or runnable\n- **S**: interruptible sleep (waiting for an event)\n- **D**: uninterruptible sleep (usually I/O)\n- **T**: stopped (Ctrl+Z or a debugger)\n- **Z**: zombie (exited, not yet reaped)\n\nA typical desktop has hundreds of processes and fewer than 5 in R at any moment. Windows Task Manager shows “Running” or “Suspended”; Resource Monitor shows wait chains.',
      callout: { kind: 'tip', text: 'Run `top` and look at the line “Tasks: 312 total, 2 running, 310 sleeping”. Most processes are waiting!' },
      scene: {
        active: ['ready', 'running', 'waiting'],
        packets: [
          { path: ['ready', 'running'], label: 'P2', tone: 'req' },
          { path: ['running', 'waiting'], label: 'P3', tone: 'data', delay: 0.6 },
          { path: ['waiting', 'ready'], label: 'P4', tone: 'res', delay: 1.2 },
        ],
        tables: [
          {
            title: 'ps STAT letters',
            cols: ['Letter', 'State'],
            rows: [
              ['R', 'Running / ready'],
              ['S', 'Waiting (sleep)'],
              ['D', 'Waiting on disk'],
              ['Z', 'Zombie'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **New**: being set up.\n- **Ready**: in line for the CPU.\n- **Running**: on the CPU now.\n- **Waiting**: stuck until a file, key press or message arrives.\n- **Terminated**: finished. Running can go back to ready when time is up.',
      deeper:
        '- new → ready (admitted), ready → running (dispatch), running → ready (preempted / yield), running → waiting (blocking call), waiting → ready (event), running → terminated (exit / killed).\n- Waiting never goes straight to running; it must be scheduled again.\n- Linux: R, S, D, T, Z states; check with `ps`, `top`, `/proc/<pid>/status`.',
      scene: { active: ['newp', 'ready', 'running', 'waiting', 'done'] },
    },
  ],
  devNotes: [
    'High CPU with few R-state processes is rare; if your app is slow but mostly in S or D, it is I/O-bound, so look at disk, network or locks, not CPU.',
    'Processes stuck in D state can’t be killed even with `kill -9` until the I/O completes; look at the storage or NFS mount.',
    'Load average counts runnable and D-state tasks, so it can be high on an idle CPU when storage is slow.',
    'Use `pidstat`, `top -H` or `htop` to see per-thread states; Windows Resource Monitor’s “Analyze wait chain” shows what a hung app waits on.',
  ],
  interview: [
    {
      q: 'Describe the process state diagram and its transitions.',
      a: 'New → ready when the process is admitted. Ready → running when the scheduler dispatches it. Running → ready when it is preempted (time slice expired or a higher-priority task woke) or yields. Running → waiting when it makes a blocking call such as I/O or waiting for a lock. Waiting → ready when the event completes. Running → terminated when it exits or is killed.',
    },
    {
      q: 'Why does a process go from waiting to ready rather than directly to running?',
      a: 'Because the event that unblocks it doesn’t mean a CPU is free. The CPU is busy with another task, and the scheduler decides fairly who runs next. The woken task is placed in the run queue; if it has higher priority, the kernel may preempt the current task soon, but it still passes through ready.',
    },
    {
      q: 'What is the difference between S and D states in Linux?',
      a: '**S** is interruptible sleep: the task waits for an event and can be woken by a signal (most waiting, e.g. on sockets or timers). **D** is uninterruptible sleep, used in critical kernel paths, typically disk or NFS I/O, where waking for a signal would be unsafe. D tasks ignore signals, including SIGKILL, until the operation completes, and they count toward load average.',
    },
  ],
  pitfalls: [
    'Thinking ready and waiting are the same. Ready needs only the CPU; waiting needs some external event first.',
    'Assuming a high load average always means CPU saturation; on Linux it includes tasks blocked on I/O.',
    'Believing a terminated process disappears instantly. It stays as a zombie until its parent reads its exit status.',
  ],
};

/* ───────────────────────── Lesson: fork, exec, wait ───────────────────────── */
const forkExec: Lesson = {
  id: 'os-fork-exec',
  title: 'Creating Processes: fork, exec, wait',
  minutes: 11,
  level: 'Intermediate',
  summary: 'On Linux, a new process is made by copying an existing one with fork(), then turning the copy into a new program with exec().',
  bigIdea: 'Making a process is like photocopying a worksheet: fork() makes the copy, exec() rubs it out and writes a new task on it, and wait() is the teacher waiting to collect it.',
  learn: [
    'How `fork()` makes a child process that is a copy of its parent',
    'Why `fork()` returns twice, with different values',
    'How `exec()` replaces the child’s program',
    'How `wait()` lets a parent collect its child, and what zombies and orphans are',
    'Why copy-on-write makes `fork()` fast',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'shell', label: 'Parent (bash)', kind: 'process' },
      { id: 'kern', label: 'Kernel', kind: 'kernel' },
      { id: 'child', label: 'Child', kind: 'process' },
    ],
    messages: [
      { from: 'shell', to: 'kern', label: 'fork()', tone: 'ctrl', detail: 'Please make a copy of me' },
      { from: 'kern', to: 'child', label: 'Copy of parent created', tone: 'ctrl', detail: 'Same code, memory and open files' },
      { from: 'kern', to: 'shell', label: 'returns 501 (child PID)', tone: 'res' },
      { from: 'kern', to: 'child', label: 'returns 0', tone: 'res', detail: '0 means “you are the child”' },
      { from: 'child', to: 'kern', label: 'exec("/bin/ls")', tone: 'req', detail: 'Replace my program with ls' },
      { from: 'kern', to: 'child', label: 'Child now runs ls', tone: 'data', note: true },
      { from: 'shell', to: 'kern', label: 'wait(501)', tone: 'ctrl', detail: 'Parent sleeps until the child ends' },
      { from: 'child', to: 'kern', label: 'exit(0)', tone: 'ok', detail: 'Child becomes a zombie for a moment' },
      { from: 'kern', to: 'shell', label: '501 exited, status 0', tone: 'res', detail: 'Wakes the parent (SIGCHLD)' },
      { from: 'shell', to: 'child', label: 'Zombie reaped, PID freed', tone: 'ok', note: true },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Where do new processes come from?',
      body:
        'When you type `ls` in a terminal, a new process starts to run it. But who makes it? On Linux, a new process is always made by an existing one. The one that makes it is the **parent**. The new one is the **child**. Your terminal’s **shell** (the program that reads your commands) is the parent here.',
      analogy: 'It’s like a class worksheet. A new copy is never made from nothing. The teacher always photocopies one that already exists.',
      deeper:
        'Unix splits process creation into two calls: `fork()` creates a new process by duplicating the caller, and `execve()` replaces the current program image with a new one. The combination is flexible: between them, the child can change its own environment (redirect files, change directory, drop privileges) before running the new program.\n\nWindows instead uses a single `CreateProcess()` call that creates the process and loads the program at once.',
      scene: { upTo: 0 },
    },
    {
      label: 'fork',
      tag: 'technique',
      title: 'fork(): make a copy',
      body:
        'The shell calls `fork()`. The kernel makes a **child** process that is almost an exact copy of the parent. It has the same code, the same variables and the same open files. Only one thing is different at first: the child gets its own **PID** (process ID number).',
      analogy: 'Think of the photocopier. Out comes a copy of the worksheet with all the same writing on it. It just has a different number in the corner.',
      deeper:
        '`fork()` (implemented on Linux via `clone()`) creates a new task with a new PID whose parent PID (PPID) is the caller. The child gets a duplicate of the parent’s address space, file descriptor table (pointing to the same open files and offsets), signal handlers, environment, working directory and credentials.\n\nNot copied: PID, pending signals, timers, file locks, and all threads except the calling one, which is why mixing `fork()` with threads is dangerous.',
      scene: { upTo: 2 },
    },
    {
      label: 'Two returns',
      tag: 'concept',
      title: 'One call, two answers',
      body:
        'Here’s the strange part. `fork()` is called once but **returns twice**: once in the parent and once in the child. The parent gets the child’s PID, like 501. The child gets 0. Both run the same code, so each checks the answer to know which one it is.',
      analogy: 'Both worksheets now say “If your number is 0, you are the copy.” Each student looks at their own sheet and does the right job.',
      deeper:
        'The return value distinguishes the two:\n\n- `> 0`: in the parent, the child’s PID.\n- `0`: in the child.\n- `-1`: fork failed (no child; `errno` is `EAGAIN` or `ENOMEM`, e.g. hitting `ulimit -u`).\n\nA typical pattern is `pid_t pid = fork(); if (pid == 0) { /* child */ } else if (pid > 0) { /* parent */ }`. After fork both processes are scheduled independently, so either may run first.',
      callout: { kind: 'key', text: 'fork() returns the child’s PID to the parent and 0 to the child.' },
      scene: { upTo: 4, hi: [2, 3] },
    },
    {
      label: 'CoW',
      tag: 'technique',
      title: 'Copy-on-write: copy only when needed',
      body:
        'Copying all of a big program’s memory would be slow. So the kernel cheats cleverly. At first, parent and child **share** the same memory, marked read-only. Only when one of them changes a piece does the kernel copy that piece. This is called **copy-on-write**. Most pieces never get copied at all.',
      analogy: 'Instead of photocopying a 100-page book, you both read the same book. Only when someone wants to write on a page do they get their own copy of that one page.',
      deeper:
        'With **copy-on-write** (CoW), `fork()` copies only the page tables and marks all writable pages read-only in both processes. When either writes, the MMU raises a page fault; the kernel copies just that 4 KB page and makes it writable for the writer.\n\nThis makes `fork()` of a multi-GB process take milliseconds, and since the child usually calls `exec()` right away, most pages are never copied. `vfork()` and `posix_spawn()` avoid even the page-table copy.',
      scene: { upTo: 4, hi: [1] },
    },
    {
      label: 'exec',
      tag: 'technique',
      title: 'exec(): become a new program',
      body:
        'Usually the child doesn’t want to be a copy of the shell. It wants to run `ls`. So it calls `exec()`. This throws away the child’s old program and loads the new one into the same process. The PID stays the same, but now a completely different program is running.',
      analogy: 'The student rubs out the copied worksheet and writes a brand-new task on the same sheet. Same sheet, same number, new job.',
      deeper:
        '`execve(path, argv, envp)` replaces the calling process’s memory image with a new program: the old text, data, heap and stack are discarded; the new ELF is mapped; a fresh stack with `argv`/`envp` is built. The PID, PPID and open file descriptors (unless marked `O_CLOEXEC`) are kept.\n\nOn success `exec` **never returns**, since the code that called it is gone. Shells use the gap between fork and exec to set up redirections like `ls > out.txt` with `dup2()`.',
      callout: { kind: 'tip', text: 'Typing `ls > files.txt` works because the child sets up the output file after `fork()` and before `exec()`.' },
      scene: { upTo: 6 },
    },
    {
      label: 'wait',
      tag: 'technique',
      title: 'wait(): the parent waits',
      body:
        'Meanwhile the parent calls `wait()`. This means: “Pause me until my child finishes.” That’s why your terminal doesn’t show a new prompt until `ls` is done. If you add `&` at the end of a command, the shell doesn’t wait, and the child runs in the **background**.',
      analogy: 'The teacher sits at the desk and waits for the student to hand the worksheet back before starting the next lesson.',
      deeper:
        '`wait()` / `waitpid(pid, &status, 0)` blocks the parent (state S) until a child changes state, then returns its PID and exit status (decoded with `WIFEXITED`, `WEXITSTATUS`, `WIFSIGNALED`). With `WNOHANG` it returns immediately if no child has finished.\n\nFor background jobs (`cmd &`) the shell instead handles **SIGCHLD** and reaps children asynchronously, which is how `jobs` and `fg` work.',
      scene: { upTo: 7 },
    },
    {
      label: 'Zombie',
      tag: 'concept',
      title: 'Exit, and a moment as a zombie',
      body:
        'When `ls` finishes, it calls `exit(0)`. Its memory is freed at once. But the kernel keeps a tiny leftover: its PID and the exit code. This leftover is called a **zombie**. It waits there until the parent collects the result. If the parent never does, zombies pile up.',
      analogy: 'The student has gone home, but their finished worksheet is still on the desk, waiting for the teacher to pick it up and record the mark.',
      deeper:
        'After `exit()`, the kernel releases the address space and files but keeps a minimal task entry (state **Z**, shown as `<defunct>` in `ps`) so the parent can read the exit status. The kernel sends the parent **SIGCHLD**.\n\nZombies use no CPU or memory, but each holds a PID. A buggy long-running parent that never calls `wait()` can accumulate thousands and eventually exhaust the PID space. You cannot `kill` a zombie; you fix or kill its parent.',
      callout: { kind: 'warn', text: 'You can’t kill a zombie: it is already dead. The fix is for its parent to collect it.' },
      scene: { upTo: 8, hi: [7] },
    },
    {
      label: 'Reaped',
      tag: 'technique',
      title: 'Collecting the child',
      body:
        'The kernel tells the parent: “Child 501 finished, and its exit code was 0.” The parent’s `wait()` returns with that answer. Now the zombie is cleared away and its PID can be reused. The shell prints a new prompt, ready for your next command.',
      analogy: 'The teacher picks up the worksheet, writes the mark in the book and throws the sheet away. The desk is clear for the next student.',
      deeper:
        'When `wait()` returns, the kernel removes the zombie’s task entry and the PID becomes free for reuse. The shell stores the status in `$?`.\n\nIf a child was killed by a signal, the status records which one, and shells report it as `128 + signal`, so `137` means killed by SIGKILL (9) and `143` by SIGTERM (15). Languages wrap all of this: Python’s `subprocess.run`, Node’s `child_process.spawn`, Go’s `os/exec`.',
      scene: { upTo: 10 },
    },
    {
      label: 'Tree',
      tag: 'example',
      title: 'The family tree, and orphans',
      body:
        'Because every process has a parent, they form a **process tree**. At the top is process 1, **systemd**. What if a parent dies before its child? The child becomes an **orphan**. Process 1 adopts it and will collect it when it finishes, so nothing is left lying around.',
      analogy: 'If the teacher goes home early, the head teacher takes over and collects that student’s worksheet instead.',
      deeper:
        'Run `pstree -p` or `ps -ef --forest` to see the tree: `systemd(1) → sshd → bash → ls`. When a parent exits, its children are **reparented** to PID 1 (or to a “subreaper” set with `prctl(PR_SET_CHILD_SUBREAPER)`, as systemd user managers and container runtimes do). PID 1 reaps them automatically.\n\nDaemons historically double-forked on purpose to become orphans and detach from the terminal. Windows tracks a parent PID too, but doesn’t reparent.',
      scene: { upTo: 10, hi: [0, 4] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- `fork()` makes a child that is a copy of the parent.\n- It returns the child’s PID to the parent, and 0 to the child.\n- `exec()` swaps the child’s program for a new one.\n- `wait()` lets the parent collect the child’s exit code.\n- Uncollected children are **zombies**. Children of a dead parent are **orphans**, adopted by process 1.',
      deeper:
        '- `fork()` duplicates the process; copy-on-write makes it cheap.\n- `execve()` replaces the image, keeping PID and (non-CLOEXEC) fds.\n- `waitpid()` reaps children and returns their status; SIGCHLD signals readiness.\n- Zombies = exited but unreaped; orphans = reparented to PID 1 or a subreaper.\n- Alternatives: `posix_spawn`, `vfork`, `clone` (threads, containers), Windows `CreateProcess`.',
      scene: { upTo: 10 },
    },
  ],
  devNotes: [
    'Prefer high-level APIs (`subprocess.run`, `ProcessBuilder`, `child_process.spawn`, `posix_spawn`) over raw fork/exec; they handle errors, fds and reaping for you.',
    'Set `O_CLOEXEC` (or `close_fds=True`) so secrets like database sockets don’t leak into child programs.',
    'In Docker your app is often PID 1 and must reap zombies and forward signals; use `docker run --init` or `tini`.',
    'Don’t `fork()` in a multithreaded program unless you `exec()` immediately; only the forking thread survives, and locks held by others stay locked forever.',
  ],
  interview: [
    {
      q: 'What does fork() return, and why does it return twice?',
      a: '`fork()` creates a new process that is a copy of the caller, and both continue executing from the return of the same call. The kernel sets a different return value in each: the child’s PID in the parent, 0 in the child, or -1 in the parent if creation failed. That lets the same code branch into parent and child behaviour.',
    },
    {
      q: 'What is copy-on-write and why does it matter for fork()?',
      a: 'Instead of copying the parent’s memory, `fork()` shares all pages between parent and child and marks them read-only. On the first write to a page, a page fault makes the kernel copy just that page. This makes `fork()` fast and memory-efficient, especially for the fork-then-exec pattern where the child discards its memory almost immediately. It’s also used by Redis for snapshotting.',
    },
    {
      q: 'What is the difference between a zombie and an orphan process?',
      a: 'A **zombie** has exited but its parent hasn’t called `wait()` yet, so a minimal entry with its exit status remains; it can’t be killed, only reaped. An **orphan** is still running but its parent has died; the kernel reparents it to PID 1 or a subreaper, which will reap it when it exits. Many zombies indicate a parent bug; orphans are normal.',
    },
    {
      q: 'Why does Unix separate fork() and exec()?',
      a: 'It lets the child customise its environment between the two calls using ordinary system calls: redirect stdin/stdout with `dup2`, close fds, change directory, set limits, drop privileges or join namespaces. This keeps process creation simple and composable, which is how shells implement pipes and redirection. The downside is complexity and cost, which `posix_spawn` and `vfork` address.',
    },
  ],
  pitfalls: [
    'Forgetting to `wait()` for children in long-running servers, leaving zombies that eventually exhaust PIDs.',
    'Writing code after a successful `exec()` and expecting it to run. It never does; only error-handling code belongs there.',
    'Assuming fork copies all threads. Only the calling thread exists in the child.',
  ],
};

/* ───────────────────────── Lesson: Context switch ───────────────────────── */
const contextSwitch: Lesson = {
  id: 'os-context-switch',
  title: 'Context Switching',
  minutes: 10,
  level: 'Intermediate',
  summary: 'A context switch is how the CPU stops one process, saves exactly where it was, and picks up another, many times every second.',
  bigIdea: 'A CPU is like a kid reading several library books at once, one chapter at a time, with a bookmark in each so they never lose their place.',
  learn: [
    'How one CPU core seems to run many processes at once',
    'What registers are and why they must be saved',
    'How the timer interrupt triggers a switch',
    'What gets saved into and restored from the PCB',
    'Why context switches cost time, and how to measure them',
  ],
  metrics: ['Time slice', 'Switch cost'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pA', kind: 'process', x: 120, y: 100, label: 'Process A', sub: 'browser', info: 'One of the processes sharing this CPU core.' },
      { id: 'pB', kind: 'process', x: 120, y: 340, label: 'Process B', sub: 'music', info: 'Another process waiting for its turn on the same core.' },
      { id: 'pcbA', kind: 'file', x: 400, y: 70, label: 'PCB A', sub: 'saved registers', info: 'Process A’s bookmark: its saved registers and state.' },
      { id: 'cpu', kind: 'cpu', x: 400, y: 215, label: 'CPU core', sub: 'registers', info: 'Holds the running process’s registers: program counter, stack pointer, general registers, flags.' },
      { id: 'pcbB', kind: 'file', x: 400, y: 360, label: 'PCB B', sub: 'saved registers', info: 'Process B’s bookmark.' },
      { id: 'clock', kind: 'clock', x: 660, y: 80, label: 'Timer', info: 'A hardware timer that interrupts the CPU so the kernel can take control.' },
      { id: 'sched', kind: 'kernel', x: 660, y: 230, label: 'Scheduler', sub: 'kernel', info: 'The kernel code that decides which process runs next.' },
    ],
    links: [
      { from: 'pA', to: 'cpu' },
      { from: 'pB', to: 'cpu' },
      { from: 'cpu', to: 'pcbA' },
      { from: 'cpu', to: 'pcbB' },
      { from: 'clock', to: 'cpu', label: 'interrupt' },
      { from: 'cpu', to: 'sched' },
      { from: 'pA', to: 'pcbA', dashed: true },
      { from: 'pB', to: 'pcbB', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Juggling',
      tag: 'problem',
      title: 'One core, many processes',
      body:
        'Your music plays while your browser loads a page, even on a computer with one core. But a core can only follow one list of instructions at a time. The trick is switching. The CPU runs one process for a moment, then another, then back again, so fast you never notice.',
      analogy: 'Imagine reading three library books at once. You read a chapter of one, then a chapter of the next, and round again. Over an afternoon, you make progress on all three.',
      deeper:
        'On a single core, concurrency is an illusion created by **time-sharing**: the kernel switches between runnable tasks every few milliseconds. Switching from one task to another is a **context switch**.\n\nWith multiple cores, each core does the same thing independently. A busy Linux server commonly performs tens of thousands of context switches per second; see the `cs` column in `vmstat 1`.',
      scene: {
        active: ['cpu'],
        packets: [
          { path: ['pA', 'cpu'], label: 'A runs', tone: 'req' },
          { path: ['pB', 'cpu'], label: 'B runs', tone: 'data', delay: 1.4 },
        ],
        notes: [{ at: 'cpu', text: 'Only one at a time!', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Registers',
      tag: 'concept',
      title: 'The CPU’s scratch notes',
      body:
        'While a process runs, the CPU keeps its quick notes in **registers** (tiny, super-fast storage slots inside the CPU). One register holds the address of the next instruction. Others hold numbers being worked on. If we switch away and lose these notes, the process would forget where it was.',
      analogy: 'Registers are like the page you’re on and the sentence you’re halfway through. If you shut the book without a bookmark, you’d have to search for your place.',
      deeper:
        'The **context** of a running task is mainly its CPU state: the **program counter** (instruction pointer, `rip`), **stack pointer** (`rsp`), general-purpose registers (`rax`…`r15`), flags, segment/TLS base registers, and the floating-point/SIMD state (x87, SSE, AVX; AVX-512 adds 2 KB+).\n\nIt also includes the memory context: the page-table root (`CR3` on x86) that defines the address space.',
      scene: {
        active: ['pA', 'cpu'],
        dim: ['pB', 'pcbB'],
        hot: ['pA-cpu'],
        notes: [{ at: 'cpu', text: 'next instr = 104\nx = 7, y = 3', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Timer',
      tag: 'concept',
      title: 'The timer taps the CPU',
      body:
        'How does the OS get control back from a busy process? A hardware **timer** (a tiny clock in the computer) taps the CPU every few milliseconds. This tap is called an **interrupt** (a signal that makes the CPU stop and run kernel code). Now the kernel is in charge again.',
      analogy: 'It’s like a kitchen timer going ding! after each chapter, reminding you it’s time to swap books.',
      deeper:
        'A **timer interrupt** (local APIC timer on x86, generic timer on ARM) forces the CPU into kernel mode, saving the minimal user state on the kernel stack. The kernel’s tick handler updates the running task’s runtime and decides whether it should be preempted.\n\nClassic Linux ticks at `HZ` = 100–1000 times a second; modern kernels are often **tickless** (`NO_HZ`), programming one-shot timers only when needed. Other triggers for a switch: blocking system calls, I/O completion waking a higher-priority task, or `sched_yield()`.',
      callout: { kind: 'key', text: 'The timer interrupt is how the kernel takes the CPU back, even from a program stuck in an endless loop.' },
      scene: {
        active: ['clock', 'cpu'],
        hot: ['clock-cpu'],
        packets: [{ path: ['clock', 'cpu'], label: 'tick!', tone: 'bad' }],
        notes: [{ at: 'clock', text: '4 ms are up', tone: 'bad', pos: 'bottom' }],
      },
      metrics: { 'Time slice': '~4 ms' },
    },
    {
      label: 'Save',
      tag: 'technique',
      title: 'Save A’s bookmark',
      body:
        'First the kernel saves all of process A’s registers into A’s **PCB** (process control block, the kernel’s record card for each process). Now A’s exact place is safely written down. A moves back to the **ready** line to wait for another turn.',
      analogy: 'You slip a bookmark into book A and note the sentence you were on. Then you put the book back on the pile.',
      deeper:
        'The kernel stores A’s user registers (already pushed on its kernel stack at interrupt entry) and its kernel callee-saved registers and stack pointer in its `task_struct` / `thread_struct`. FPU/SIMD state is saved with `XSAVE` (Linux saves it lazily or on return to user space, depending on version).\n\nA’s state is set back to runnable (if preempted) and it is reinserted into the run queue.',
      scene: {
        active: ['cpu', 'pcbA'],
        dim: ['pB', 'pcbB'],
        hot: ['cpu-pcbA'],
        packets: [{ path: ['cpu', 'pcbA'], label: 'save A’s registers', tone: 'data' }],
      },
    },
    {
      label: 'Pick',
      tag: 'technique',
      title: 'The scheduler picks who’s next',
      body:
        'Now the **scheduler** (the part of the kernel that decides who runs next) looks at the ready line. It picks the process that should go next, using fair rules. This time it picks process B. Choosing well is a big topic, and it has its own chapter later.',
      analogy: 'You glance at your pile of books and choose which one to read next, maybe the one you haven’t touched for the longest.',
      deeper:
        'The scheduler’s `pick_next_task()` selects a runnable task according to policy: EEVDF for normal tasks on Linux (lowest eligible virtual deadline), `SCHED_FIFO`/`SCHED_RR` for real-time tasks, `SCHED_DEADLINE` for deadline tasks. Windows picks the highest-priority ready thread, round-robin within a level.\n\nPolicies weigh fairness, priority (`nice`), CPU affinity and cache warmth. See the Scheduling chapter for algorithms.',
      scene: {
        active: ['sched'],
        hot: ['cpu-sched'],
        packets: [
          { path: ['cpu', 'sched'], label: 'who’s next?', tone: 'ctrl' },
          { path: ['sched', 'cpu'], label: 'run B', tone: 'ok', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Restore',
      tag: 'technique',
      title: 'Load B’s bookmark and go',
      body:
        'The kernel copies B’s saved registers from B’s PCB back into the CPU. It also switches to B’s memory. Then it jumps to exactly the instruction where B stopped last time. B carries on as if nothing happened. It never knew it was paused.',
      analogy: 'You open book B at its bookmark and read on from the very sentence you left. The story continues smoothly.',
      deeper:
        'The kernel’s `context_switch()` calls `switch_mm()` to load B’s page-table root into `CR3` (skipped if B is a thread of the same process), then `switch_to()` swaps kernel stacks and callee-saved registers. On return to user space, B’s user registers are popped and `iret`/`sysret` resumes it at its saved instruction pointer.\n\nPCID/ASID tags let the TLB keep entries from several address spaces, so switching page tables need not flush it entirely.',
      scene: {
        active: ['pB', 'cpu', 'pcbB'],
        dim: ['pA', 'pcbA'],
        hot: ['cpu-pcbB', 'pB-cpu'],
        packets: [
          { path: ['pcbB', 'cpu'], label: 'load B’s registers', tone: 'res' },
          { path: ['cpu', 'pB'], label: 'B continues', tone: 'ok', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Round again',
      tag: 'example',
      title: 'Round and round, very fast',
      body:
        'A few milliseconds later, the timer taps again. The kernel saves B and restores A. Then saves A and restores B. This happens hundreds or thousands of times a second. Each process gets a fair share, and all of them seem to run at the same time.',
      analogy: 'Chapter of A, chapter of B, chapter of A again. By the end of the day both books are nearly finished.',
      deeper:
        'A trace of one core might look like the table: short slices alternating between tasks, interleaved with kernel work. Measure on Linux with:\n\n- `vmstat 1`: `cs` column, system-wide switches per second.\n- `pidstat -w 1`: per-process voluntary (`cswch/s`) and involuntary (`nvcswch/s`) switches.\n- `/proc/<pid>/status`: `voluntary_ctxt_switches`, `nonvoluntary_ctxt_switches`.\n- `perf sched` for detailed timelines.\n\nVoluntary = the task blocked; involuntary = it was preempted.',
      callout: { kind: 'tip', text: 'Run `vmstat 1` on Linux and look at the `cs` column: that is how many switches happen every second.' },
      scene: {
        active: ['cpu'],
        packets: [
          { path: ['cpu', 'pcbB'], label: 'save B', tone: 'data' },
          { path: ['pcbA', 'cpu'], label: 'load A', tone: 'res', delay: 1.2 },
          { path: ['cpu', 'pA'], label: 'A runs', tone: 'ok', delay: 2.4 },
        ],
        tables: [
          {
            title: 'One core, 20 ms',
            cols: ['Time', 'Running'],
            rows: [
              ['0–4 ms', 'A'],
              ['4–8 ms', 'B'],
              ['8–12 ms', 'A'],
              ['12–16 ms', 'B'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'Switching isn’t free',
      body:
        'Every switch takes a little time, a few **microseconds** (millionths of a second). During that time, no real work gets done. Worse, the CPU’s **cache** (a small, fast memory full of recently used data) is filled with A’s stuff, so B starts slowly. Too many switches waste a lot of time.',
      analogy: 'Every time you swap books, you spend a moment finding the bookmark and remembering the story. Swap after every sentence and you’d hardly read at all.',
      deeper:
        'Direct cost: roughly **1–5 µs** per switch (saving/restoring state, scheduler logic, page-table switch). Indirect cost is often larger: cold **L1/L2 caches**, TLB misses and branch-predictor state, sometimes tens of microseconds of slower execution.\n\nThat’s why time slices aren’t made tiny, why thread-per-connection servers with thousands of threads struggle, and why event loops (Node.js, nginx), async runtimes and pinning threads to cores (`taskset`) improve throughput.',
      callout: { kind: 'warn', text: 'Thousands of busy threads on a few cores can spend more time switching than working.' },
      scene: {
        active: ['cpu', 'pcbA', 'pcbB'],
        hot: ['cpu-pcbA', 'cpu-pcbB'],
        packets: [
          { path: ['cpu', 'pcbA'], label: 'save', tone: 'bad' },
          { path: ['pcbB', 'cpu'], label: 'restore', tone: 'bad', delay: 1.2 },
        ],
        notes: [{ at: 'sched', text: 'No useful work\nduring the switch', tone: 'bad', pos: 'bottom' }],
      },
      metrics: { 'Switch cost': '~2–5 µs + cache misses' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- One core runs one process at a time, but switches very fast.\n- **Registers** hold a process’s exact place.\n- A **timer interrupt** gives control back to the kernel.\n- The kernel **saves** A’s registers in its PCB and **restores** B’s.\n- Switches cost time, so too many slow things down.',
      deeper:
        '- Context = CPU registers + FPU/SIMD state + address space (page-table root).\n- Triggers: timer preemption, blocking syscalls, wake-ups of higher-priority tasks, yields.\n- Mechanism: save to `task_struct`, `pick_next_task()`, `switch_mm()` + `switch_to()`, return to user.\n- Cost: a few µs direct plus cache/TLB pollution; thread switches within a process skip the page-table change.\n\nTry it: `pidstat -w 1`.',
      scene: { active: ['pA', 'pB', 'pcbA', 'pcbB', 'cpu', 'clock', 'sched'] },
    },
  ],
  devNotes: [
    'High involuntary switches (`nvcswch/s`) mean CPU contention; high voluntary switches mean lots of blocking I/O or lock waits.',
    'Size thread pools near the core count for CPU-bound work; more threads only add switching overhead.',
    'Switching between threads of the same process is cheaper than between processes because the address space (and TLB) stays.',
    'Latency-critical services pin threads to cores (`taskset`, `isolcpus`, Windows processor affinity) to keep caches warm and avoid switches.',
  ],
  interview: [
    {
      q: 'What happens during a context switch?',
      a: 'An event (timer interrupt, blocking syscall, wake-up) enters the kernel. The kernel saves the current task’s registers, stack pointer and FPU state into its PCB, updates its state and run-queue position, calls the scheduler to pick the next task, switches the address space if it belongs to another process (loading its page-table root), restores that task’s saved registers and kernel stack, and returns to user mode at its saved instruction pointer.',
    },
    {
      q: 'Why is a context switch expensive?',
      a: 'The direct cost is saving/restoring state and running scheduler code, typically a few microseconds. The indirect cost is larger: the new task finds caches, TLB and branch predictors full of the old task’s data, so it runs slowly until they warm up. Switching address spaces may also flush TLB entries unless PCID/ASID tagging is used. This is why excessive threads hurt throughput.',
    },
    {
      q: 'What is the difference between a mode switch and a context switch?',
      a: 'A **mode switch** is a transition between user and kernel mode within the same task, such as a system call or interrupt; it saves only the minimal state and returns to the same task. A **context switch** replaces the running task with a different one, saving and restoring full CPU state and possibly the address space. Every context switch involves mode switches, but most syscalls don’t cause a context switch.',
    },
  ],
  pitfalls: [
    'Assuming more threads means more speed; past the core count, CPU-bound threads just add switches.',
    'Measuring only the direct switch cost and ignoring cache and TLB effects, which often dominate.',
    'Thinking a busy-looping process can freeze a modern OS; preemption via the timer interrupt prevents that.',
  ],
};

/* ───────────────────────── Lesson: IPC ───────────────────────── */
const ipc: Lesson = {
  id: 'os-ipc',
  title: 'Inter-Process Communication',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Processes are walled off from each other, so the OS gives them safe ways to talk: pipes, message queues, shared memory, sockets and signals.',
  bigIdea: 'Processes are like kids in separate bedrooms with closed doors; to talk they can use a tube under the door, a mailbox, a shared whiteboard, a phone, or a quick knock.',
  learn: [
    'Why processes can’t just read each other’s memory',
    'How pipes and message queues pass data along',
    'Why shared memory is fastest, and what makes it tricky',
    'How sockets let processes talk on one machine or across a network',
    'What signals are, and SIGTERM vs `kill -9`',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pA', kind: 'process', x: 100, y: 220, label: 'Process A', sub: 'sender', info: 'Has its own private memory that B cannot see.' },
      { id: 'kernel', kind: 'kernel', x: 400, y: 220, label: 'Kernel', info: 'Every IPC channel is created and policed by the kernel.' },
      { id: 'pB', kind: 'process', x: 700, y: 220, label: 'Process B', sub: 'receiver', info: 'Also has private memory that A cannot see.' },
      { id: 'pipe', kind: 'queue', x: 260, y: 80, label: 'Pipe', sub: 'byte stream', info: 'A one-way stream of bytes through a kernel buffer. `ls | grep txt` uses one.' },
      { id: 'mq', kind: 'queue', x: 540, y: 80, label: 'Message queue', sub: 'whole messages', info: 'Keeps separate messages, in order, possibly with priorities.' },
      { id: 'shm', kind: 'ram', x: 220, y: 360, label: 'Shared memory', info: 'One region of RAM mapped into both processes. Fastest, but needs locking.' },
      { id: 'sock', kind: 'cloud', x: 580, y: 360, label: 'Socket', sub: 'local or network', info: 'Two-way channel; Unix domain sockets on one machine, TCP/UDP across machines.' },
    ],
    links: [
      { from: 'pA', to: 'pipe' },
      { from: 'pipe', to: 'pB' },
      { from: 'pA', to: 'mq' },
      { from: 'mq', to: 'pB' },
      { from: 'pA', to: 'shm' },
      { from: 'shm', to: 'pB' },
      { from: 'pA', to: 'sock' },
      { from: 'sock', to: 'pB' },
      { from: 'pA', to: 'kernel' },
      { from: 'kernel', to: 'pB' },
    ],
  },
  steps: [
    {
      label: 'Walls',
      tag: 'problem',
      title: 'Processes live behind walls',
      body:
        'Each process has its own private memory. That keeps it safe: a crash or a bug in one can’t mess up another. But sometimes processes **need** to work together, like a video app and a sound app, or a web server and a database. So how do they talk through the walls?',
      analogy: 'Imagine two kids in separate bedrooms with closed doors. That keeps their toys safe, but they still want to play a game together.',
      deeper:
        'Virtual memory isolation means process A has no address that points into process B. Cooperation therefore needs a channel set up and mediated by the kernel: **IPC**.\n\nThe main mechanisms are pipes (anonymous and named), message queues, shared memory, sockets (Unix domain and network), signals, plus files, memory-mapped files and higher-level systems like D-Bus, COM or gRPC built on top.',
      scene: {
        hide: ['pipe', 'mq', 'shm', 'sock'],
        active: ['pA', 'pB'],
        zones: [
          { label: 'A’s memory', x: 30, y: 155, w: 140, h: 135, tone: 'req' },
          { label: 'B’s memory', x: 630, y: 155, w: 140, h: 135, tone: 'data' },
        ],
        notes: [{ at: 'kernel', text: 'How can A and B\ntalk?', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Pipe',
      tag: 'technique',
      title: 'Pipes: a tube for data',
      body:
        'A **pipe** is a one-way tube for data. Process A pushes bytes in one end, and process B reads them out of the other, in the same order. You use pipes all the time on the command line: `ls | grep txt` sends the list from `ls` straight into `grep`.',
      analogy: 'It’s like a paper tube slid under the doors. One kid pushes notes in, and the other pulls them out, in order.',
      deeper:
        '`pipe(fds)` returns two file descriptors: write end and read end, backed by a kernel buffer (64 KB by default on Linux, adjustable with `F_SETPIPE_SZ`). Writes block when it’s full, reads block when it’s empty, and EOF arrives when all write ends close.\n\nShells create a pipe, `fork()` twice and use `dup2()` to wire stdout to stdin. **Named pipes** (FIFOs, `mkfifo`) let unrelated processes connect via a path. Windows has anonymous and named pipes (`\\\\.\\pipe\\name`).',
      callout: { kind: 'tip', text: 'Try `ps aux | grep python | wc -l`: three processes connected by two pipes.' },
      scene: {
        active: ['pipe'],
        dim: ['mq', 'shm', 'sock', 'kernel'],
        hot: ['pA-pipe', 'pipe-pB'],
        packets: [
          { path: ['pA', 'pipe', 'pB'], label: 'bytes', tone: 'data' },
          { path: ['pA', 'pipe', 'pB'], label: 'more bytes', tone: 'data', delay: 1.0 },
        ],
      },
    },
    {
      label: 'Queue',
      tag: 'technique',
      title: 'Message queues: a mailbox',
      body:
        'A pipe is one long stream, like water. A **message queue** keeps each message separate, like letters. Process A drops in “message 1” and “message 2”. Process B takes them out one at a time, in order. Some queues even let urgent messages jump to the front.',
      analogy: 'It’s like a mailbox in the hallway. Each note is folded on its own, and the other kid collects them one by one.',
      deeper:
        'POSIX message queues (`mq_open`, `mq_send`, `mq_receive`) preserve **message boundaries** and support priorities; they appear under `/dev/mqueue`. Older System V queues (`msgget`, `msgsnd`) are still around (`ipcs -q`).\n\nUnlike a pipe, the queue persists until unlinked and the sender need not wait for the reader. In practice, many systems use user-space brokers (Redis, RabbitMQ, Kafka) for the same idea across machines.',
      scene: {
        active: ['mq'],
        dim: ['pipe', 'shm', 'sock', 'kernel'],
        hot: ['pA-mq', 'mq-pB'],
        packets: [
          { path: ['pA', 'mq', 'pB'], label: 'msg 1', tone: 'req' },
          { path: ['pA', 'mq', 'pB'], label: 'msg 2', tone: 'req', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Shared memory',
      tag: 'technique',
      title: 'Shared memory: one whiteboard for two',
      body:
        'With **shared memory**, the OS lets two processes use the same piece of memory. When A writes there, B can see it instantly. Nothing has to be copied, so it’s the fastest way. But if both write at the same moment, things get muddled. They need a **lock** (a rule that only one writes at a time).',
      analogy: 'It’s like a whiteboard on the wall between the two rooms that both kids can see. Super quick, but if both draw at once, the picture becomes a mess.',
      deeper:
        'Shared memory maps the same physical pages into both address spaces: POSIX `shm_open` + `mmap`, System V `shmget`, or `mmap(MAP_SHARED)` on a file; Windows uses `CreateFileMapping`. After setup, data transfer needs **no system calls** and no copying.\n\nThe cost is synchronisation: you must coordinate with mutexes, semaphores or atomics placed in the shared region (`pthread_mutexattr_setpshared`). Databases (PostgreSQL shared buffers), browsers and video pipelines use it heavily.',
      callout: { kind: 'key', text: 'Shared memory is the fastest way to share data, but it needs a lock to stay safe.' },
      scene: {
        active: ['shm'],
        dim: ['pipe', 'mq', 'sock', 'kernel'],
        hot: ['pA-shm', 'shm-pB'],
        packets: [
          { path: ['pA', 'shm'], label: 'write score=10', tone: 'data' },
          { path: ['shm', 'pB'], label: 'read score=10', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Socket',
      tag: 'technique',
      title: 'Sockets: a phone line',
      body:
        'A **socket** is a two-way connection, like a phone call. Both processes can talk and listen. The great thing is that the other process can be on the same computer or on a computer across the world. Web browsers and web servers talk through sockets.',
      analogy: 'It’s like giving both kids walkie-talkies. They can chat both ways, and it still works if one goes to a friend’s house down the street.',
      deeper:
        '**Unix domain sockets** (`AF_UNIX`, a path like `/run/docker.sock`) connect processes on one host with no network stack overhead, and can even pass file descriptors and credentials. **Network sockets** (`AF_INET`/`AF_INET6`, TCP/UDP) work across machines, as covered in the Networking course.\n\nBoth use the same API: `socket`, `bind`, `listen`, `accept`, `connect`, `send`, `recv`. Windows supports AF_UNIX too, since Windows 10. List them with `ss -x` or `lsof -U`.',
      scene: {
        active: ['sock'],
        dim: ['pipe', 'mq', 'shm', 'kernel'],
        hot: ['pA-sock', 'sock-pB'],
        packets: [
          { path: ['pA', 'sock', 'pB'], label: 'request', tone: 'req' },
          { path: ['pB', 'sock', 'pA'], label: 'reply', tone: 'res', delay: 2.4 },
        ],
      },
    },
    {
      label: 'Signals',
      tag: 'concept',
      title: 'Signals: a quick knock on the door',
      body:
        'A **signal** is a tiny message with no data, just a number with a meaning. It’s like a tap on the shoulder from the kernel: “please stop”, “you pressed Ctrl+C”, or “your child finished”. The process can run a small piece of code to react, or ignore some of them.',
      analogy: 'It’s like a quick knock on the bedroom door. It doesn’t carry a letter. It just means “hey, something happened!”',
      deeper:
        'Signals are asynchronous notifications delivered by the kernel: `SIGINT` (2, Ctrl+C), `SIGTERM` (15, polite stop), `SIGKILL` (9), `SIGHUP` (1), `SIGCHLD` (child exited), `SIGSEGV` (bad memory access), `SIGSTOP`/`SIGCONT`, `SIGUSR1`/`SIGUSR2`.\n\nA process installs handlers with `sigaction()`. Handlers interrupt normal flow, so they may only call async-signal-safe functions; a common pattern is to set a flag or write to a self-pipe. Windows uses console control events and `TerminateProcess` instead.',
      scene: {
        hide: ['pipe', 'mq', 'shm', 'sock'],
        active: ['kernel', 'pB'],
        hot: ['pA-kernel', 'kernel-pB'],
        packets: [{ path: ['pA', 'kernel', 'pB'], label: 'SIGTERM', tone: 'ctrl' }],
        notes: [{ at: 'pB', text: 'Saving work,\nthen exiting', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'kill -9',
      tag: 'tradeoff',
      title: 'SIGTERM vs kill -9',
      body:
        '`kill` sends **SIGTERM** by default. It politely asks: “Please finish up and close.” The program can save its work first. `kill -9` sends **SIGKILL**. The kernel stops the program instantly, with no chance to save or clean up. Always try the polite way first.',
      analogy: 'SIGTERM is knocking and saying “Time for dinner, tidy up your toys.” SIGKILL is a grown-up scooping you up mid-game, with toys left everywhere.',
      deeper:
        '`SIGTERM` (15) can be caught: well-behaved programs flush buffers, finish in-flight requests, release locks and exit. `SIGKILL` (9) and `SIGSTOP` **cannot be caught, blocked or ignored**; the kernel terminates the process directly, leaving temp files, half-written data or stale lock files.\n\nStandard practice (systemd, Docker, Kubernetes): send SIGTERM, wait a grace period (`docker stop` 10 s, Kubernetes 30 s), then SIGKILL. Windows: `taskkill /PID n` asks politely; `taskkill /F` forces it.',
      callout: { kind: 'warn', text: '`kill -9` is a last resort. The program can’t save anything.' },
      scene: {
        hide: ['pipe', 'mq', 'shm', 'sock'],
        active: ['pB'],
        hot: ['pA-kernel', 'kernel-pB'],
        packets: [
          { path: ['pA', 'kernel', 'pB'], label: 'SIGTERM (15)', tone: 'ctrl' },
          { path: ['pA', 'kernel', 'pB'], label: 'SIGKILL (9)', tone: 'bad', delay: 2.6 },
        ],
        tables: [
          {
            title: 'Common signals',
            cols: ['Signal', 'No.', 'Can catch?'],
            rows: [
              ['SIGINT', '2', 'Yes (Ctrl+C)'],
              ['SIGTERM', '15', 'Yes'],
              ['SIGKILL', '9', 'No'],
              ['SIGCHLD', '17', 'Yes'],
            ],
            hi: [1, 2],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Choosing',
      tag: 'tradeoff',
      title: 'Which one should you use?',
      body:
        'Each way of talking is good at something. Pipes are simple for passing data along a chain. Message queues keep messages tidy. Shared memory is the fastest, but needs care. Sockets work across the network. Signals are just quick nudges. Pick the simplest one that does the job.',
      analogy: 'You choose the tube for quick notes, the mailbox for letters, the whiteboard for big drawings, the walkie-talkie for long chats, and a knock when it’s urgent.',
      deeper:
        'Rules of thumb:\n\n- **Pipes**: parent/child streaming, shell pipelines.\n- **Unix sockets**: local client/server (Docker, PostgreSQL, X11/Wayland); flexible and fast.\n- **Shared memory**: very high bandwidth (video frames, large datasets); pair with a lock or lock-free ring buffer.\n- **Message queues / brokers**: decoupled producers and consumers.\n- **TCP sockets / gRPC**: across machines or containers.\n- **Signals**: lifecycle control only, never for data.',
      scene: {
        hide: ['pipe', 'mq'],
        active: ['shm', 'sock'],
        tables: [
          {
            title: 'IPC at a glance',
            cols: ['Method', 'Speed', 'Across network?'],
            rows: [
              ['Pipe', 'Fast', 'No'],
              ['Msg queue', 'Fast', 'No'],
              ['Shared mem', 'Fastest', 'No'],
              ['Socket', 'Good', 'Yes'],
              ['Signal', 'No data', 'No'],
            ],
            hi: [2, 3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Processes can’t see each other’s memory, so the kernel provides **IPC**.\n- **Pipes** are one-way byte tubes; **message queues** keep separate messages.\n- **Shared memory** is fastest but needs a lock.\n- **Sockets** work locally or across the network.\n- **Signals** are nudges; try SIGTERM before `kill -9`.',
      deeper:
        '- Copying channels (pipes, queues, sockets) are simple and safe; each transfer costs syscalls and a copy.\n- Shared memory is zero-copy after setup but needs explicit synchronisation.\n- Unix domain sockets are the usual default for local services.\n- SIGKILL/SIGSTOP can’t be handled; graceful shutdown means handling SIGTERM.\n\nTry it: `ipcs` lists System V IPC objects; `ls /dev/shm` shows POSIX shared memory.',
      scene: { active: ['pA', 'pB', 'kernel', 'pipe', 'mq', 'shm', 'sock'] },
    },
  ],
  devNotes: [
    'Handle SIGTERM in every service: stop accepting work, finish in-flight requests, flush logs, exit within the grace period. Containers and systemd depend on it.',
    'Reading from both stdout and stderr pipes of a child sequentially can deadlock when a buffer fills; read them concurrently or use your language’s `communicate()` helper.',
    'Prefer Unix domain sockets over localhost TCP for local services: lower latency, and file permissions control access.',
    'If you use shared memory, put the synchronisation primitive in the shared region and plan for a process crashing while holding the lock (robust mutexes).',
  ],
  interview: [
    {
      q: 'Compare pipes, shared memory and sockets for IPC.',
      a: '**Pipes** are unidirectional kernel-buffered byte streams, simple and ideal for parent/child or pipelines, but every transfer is a copy plus syscalls. **Shared memory** maps the same pages into both processes, so it is zero-copy and fastest, but you need your own synchronisation. **Sockets** are bidirectional; Unix domain sockets serve local client/server, and TCP/UDP sockets extend across machines with the same API.',
    },
    {
      q: 'What is the difference between SIGTERM and SIGKILL?',
      a: 'SIGTERM (15) is a request to terminate: the process can catch it, clean up (flush data, release locks, close connections) and exit, or even ignore it. SIGKILL (9) can’t be caught, blocked or ignored; the kernel kills the process immediately with no cleanup. Orchestrators send SIGTERM, wait a grace period, then SIGKILL.',
    },
    {
      q: 'Why can’t you safely call printf() in a signal handler?',
      a: 'A signal can arrive at any instruction, including while the main code is inside `printf` or `malloc` holding an internal lock or mid-update of a buffer. Re-entering those functions from the handler can deadlock or corrupt state. Only async-signal-safe functions (like `write`, `_exit`) are allowed; the usual pattern is to set a `volatile sig_atomic_t` flag or write a byte to a self-pipe and handle it in the main loop.',
    },
  ],
  pitfalls: [
    'Reaching for `kill -9` first, causing corrupted files, stale locks and lost data.',
    'Using shared memory without a lock and getting rare, hard-to-reproduce data races.',
    'Expecting a pipe to keep message boundaries; it’s a byte stream, so frame your messages (length prefix or newline).',
    'Forgetting to close unused pipe ends, so the reader never sees EOF and hangs.',
  ],
};

const chapter: Chapter = {
  id: 'os-processes',
  num: 2,
  title: 'Processes',
  blurb: 'See how a program comes alive as a process, moves between states, gets created and switched, and talks to other processes.',
  lessons: [whatIsAProcess, processStates, forkExec, contextSwitch, ipc],
  quiz: [
    {
      q: 'What is the difference between a program and a process?',
      options: [
        'A program is a file of instructions; a process is that program running',
        'They are the same thing',
        'A process is stored on disk; a program lives in RAM',
        'A program has a PID; a process does not',
      ],
      answer: 0,
      explain: 'A program is passive code on disk. A process is a running instance with its own memory, PID and kernel state; one program can have many processes.',
    },
    {
      q: 'A function calls itself forever until the program crashes. Which memory area ran out?',
      options: ['The heap', 'The code (text) segment', 'The stack', 'The data segment'],
      answer: 2,
      explain: 'Each call pushes a stack frame. Infinite recursion keeps pushing until the stack limit is hit, causing a stack overflow.',
    },
    {
      q: 'A process asks to read a file from a slow disk. Which state does it move to?',
      options: ['Ready', 'Waiting (blocked)', 'Terminated', 'New'],
      answer: 1,
      explain: 'A blocking I/O call moves the process from running to waiting. When the data arrives it becomes ready again, not running directly.',
    },
    {
      q: 'After `pid = fork()`, what value does the child process see in `pid`?',
      options: ['The parent’s PID', 'Its own PID', '-1', '0'],
      answer: 3,
      explain: 'fork() returns 0 in the child and the child’s PID in the parent, so the same code can tell which copy it is.',
    },
    {
      q: '`ps` shows many processes marked `<defunct>` (state Z). What is the real fix?',
      options: [
        'Run `kill -9` on each zombie',
        'Add more RAM',
        'Fix or restart the parent so it calls wait() on its children',
        'Reboot the disk',
      ],
      answer: 2,
      explain: 'Zombies are already dead and can’t be killed. They remain until their parent reaps them with wait(); if the parent dies, PID 1 adopts and reaps them.',
    },
    {
      q: 'During a context switch, where does the kernel save the old process’s registers?',
      options: ['In its PCB (process control block)', 'On the disk', 'In the other process’s stack', 'They are thrown away'],
      answer: 0,
      explain: 'The PCB holds each process’s saved CPU state, so the kernel can later restore it and resume exactly where it stopped.',
    },
    {
      q: 'Two local processes need to exchange large video frames as fast as possible. Which IPC is the best fit?',
      options: ['Signals', 'Shared memory with a lock', 'A TCP socket to another server', 'Writing frames to a text file'],
      answer: 1,
      explain: 'Shared memory avoids copying data through the kernel, giving the highest bandwidth, but it needs a lock or similar synchronisation.',
    },
  ],
  terms: {
    PCB: { full: 'Process Control Block', desc: 'The kernel’s record for one process: its ID, state, saved registers, memory map and open files.' },
    PID: { full: 'Process ID', desc: 'The number the OS gives each running process.' },
    PPID: { full: 'Parent Process ID', desc: 'The PID of the process that created this one.' },
    IPC: { full: 'Inter-Process Communication', desc: 'Ways for separate processes to exchange data or signals: pipes, queues, shared memory, sockets.' },
    RAM: { full: 'Random Access Memory', desc: 'Fast, temporary memory where running programs and their data live.' },
    CoW: { full: 'Copy-on-Write', desc: 'Sharing memory pages until someone writes to one; only then is that page copied.' },
    BSS: { full: 'Block Started by Symbol', desc: 'The part of a program’s memory for global variables that start at zero.' },
    ASLR: { full: 'Address Space Layout Randomization', desc: 'Placing a process’s memory regions at random addresses to make attacks harder.' },
    RSS: { full: 'Resident Set Size', desc: 'How much of a process’s memory is actually in RAM right now.' },
    ELF: { full: 'Executable and Linkable Format', desc: 'The file format for programs and libraries on Linux.' },
    FIFO: { full: 'First In, First Out', desc: 'Items leave in the order they arrived; also the name for a Unix named pipe.' },
    TLB: { full: 'Translation Lookaside Buffer', desc: 'A small CPU cache of recent virtual-to-physical address translations.' },
    FPU: { full: 'Floating-Point Unit', desc: 'The part of the CPU that does maths with decimal (floating-point) numbers.' },
    SIMD: { full: 'Single Instruction, Multiple Data', desc: 'CPU instructions (like SSE, AVX) that work on many numbers at once.' },
    PCID: { full: 'Process-Context Identifier', desc: 'An x86 feature that tags TLB entries per address space so switches need not flush it.' },
    MMU: { full: 'Memory Management Unit', desc: 'CPU hardware that translates virtual addresses to physical ones and enforces memory protection.' },
  },
};

export default chapter;
