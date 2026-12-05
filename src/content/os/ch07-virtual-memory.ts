import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Virtual memory (topology) ───────────────────────── */
const virtualMemory: Lesson = {
  id: 'os-virtual-memory',
  title: 'Virtual Memory',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Virtual memory lets every program act as if it has lots of memory to itself, by keeping only the parts in use in RAM and parking the rest on disk.',
  bigIdea: 'Virtual memory is like a small desk with a big cupboard next to it: you keep only the pages you are working on out on the desk, and the rest wait in the cupboard.',
  learn: [
    'Why programs need more memory than the RAM chips hold',
    'How pretend (virtual) addresses are turned into real ones',
    'What pages, frames and the page table are',
    'How demand paging loads a page only when it is used',
    'What swap space (the pagefile on Windows) is, and why it is slow',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'process', x: 100, y: 110, label: 'Your game', sub: 'wants 6 GB', info: 'A process. It only ever sees virtual addresses, never real RAM addresses.' },
      { id: 'cpu', kind: 'cpu', x: 100, y: 250, label: 'CPU + MMU', info: 'The MMU (memory management unit) inside the CPU translates every virtual address on the fly.' },
      { id: 'pt', kind: 'file', x: 330, y: 250, label: 'Page table', sub: 'one per process', info: 'Maps virtual page numbers to physical frame numbers, plus flag bits such as present, writable and user.' },
      { id: 'ram', kind: 'ram', x: 600, y: 250, label: 'RAM', sub: '8 GB', info: 'Physical memory, split into 4 KB frames.' },
      { id: 'disk', kind: 'disk', x: 600, y: 380, label: 'Disk', sub: 'swap space', info: 'A swap partition or swap file (pagefile.sys on Windows) that holds pages evicted from RAM.' },
      { id: 'kernel', kind: 'kernel', x: 330, y: 380, label: 'Kernel', sub: 'memory manager', info: 'Decides which pages live in RAM, and moves pages between RAM and swap.' },
    ],
    links: [
      { from: 'app', to: 'cpu' },
      { from: 'cpu', to: 'pt', label: 'look up' },
      { from: 'pt', to: 'ram' },
      { from: 'ram', to: 'disk', label: 'swap in / out', dashed: true },
      { from: 'kernel', to: 'pt', dashed: true },
      { from: 'kernel', to: 'disk', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Too small',
      tag: 'problem',
      title: 'Your apps want more memory than you have',
      body:
        'Your computer has 8 GB of **RAM** (the fast memory programs work in). But your game wants 6 GB, your browser 3 GB and your music app 1 GB. That adds up to 10 GB. It does not fit! Yet everything keeps running. How is that possible?',
      analogy: 'Imagine a small desk. You have ten books of homework, but only room for eight on the desk. You need a trick to work on all of them.',
      deeper:
        'Physical memory is finite (say 8 GB), but the sum of what running processes have allocated is often larger. On Linux, `free -h` will happily show applications using more *virtual* memory than there is physical RAM.\n\nThe OS solves this with **virtual memory**: each process gets its own large address space (on x86-64, 128 TB for user space), and only the parts actually in use are backed by RAM. The rest is unallocated, shared, or parked on disk.',
      scene: {
        active: ['app', 'ram'],
        hide: ['kernel', 'disk'],
        notes: [{ at: 'ram', text: '8 GB of RAM\napps want 10 GB', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Pretend',
      tag: 'concept',
      title: 'Every program gets pretend addresses',
      body:
        'Each program gets its own **virtual memory** (pretend memory that looks huge and private). When the game asks for address 5,000, that is a pretend address. A small helper in the CPU, the **MMU** (memory management unit), quickly turns it into a real RAM address. The game never knows where its data really sits.',
      analogy: 'It’s like each student having a notebook with page numbers starting at 1. The teacher secretly keeps a list of where each page is really stored.',
      deeper:
        'Every load and store uses a **virtual address**. The **MMU** in the CPU translates it to a **physical address** using the current process’s page tables (pointed to by the `CR3` register on x86, `TTBR0` on ARM).\n\nBecause each process has its own tables, address `0x5000` in one process and `0x5000` in another map to different physical memory. That gives isolation (one process cannot read another’s memory) and lets every program be linked as if it owns the whole address space.',
      callout: { kind: 'key', text: 'Programs only see pretend (virtual) addresses. The MMU turns them into real ones, every single time.' },
      scene: {
        active: ['cpu', 'pt'],
        hide: ['kernel', 'disk'],
        hot: ['app-cpu', 'cpu-pt', 'pt-ram'],
        packets: [{ path: ['app', 'cpu', 'pt', 'ram'], label: 'address 5000', tone: 'req' }],
      },
    },
    {
      label: 'Pages',
      tag: 'concept',
      title: 'Memory is cut into pages',
      body:
        'Keeping a list for every single byte would be far too long. So memory is cut into equal pieces of 4 KB. A piece of pretend memory is a **page**. A matching slot in real RAM is a **frame**. The **page table** (a list kept for each program) says which page sits in which frame.',
      analogy: 'Think of your homework split into loose sheets. The desk has numbered spots, and a little list says “sheet 0 is in spot 3, sheet 1 is in spot 7”.',
      deeper:
        'Memory is managed in fixed-size **pages** (4 KB on most systems; 16 KB on Apple Silicon; plus 2 MB / 1 GB **huge pages**). Physical memory is divided into **frames** of the same size.\n\nA virtual address splits into a **virtual page number** and an **offset**. With 4 KB pages the low 12 bits are the offset. The page table maps page number → frame number; the offset is copied unchanged. x86-64 uses a 4-level (or 5-level) tree of tables so empty regions cost nothing.',
      scene: {
        active: ['pt'],
        hide: ['kernel', 'disk'],
        tables: [
          {
            title: 'Game’s page table',
            cols: ['Page', 'Frame'],
            rows: [
              ['0', '3'],
              ['1', '7'],
              ['2', '12'],
              ['3', '(none yet)'],
            ],
            hi: [1],
          },
        ],
      },
    },
    {
      label: 'On demand',
      tag: 'technique',
      title: 'Load a page only when it’s needed',
      body:
        'When the game starts, the OS does not copy all 6 GB into RAM. That would be slow and wasteful. It loads a page only when the game actually touches it. This is called **demand paging**. Levels you never play are never loaded at all.',
      analogy: 'You don’t pull every book out of the cupboard at the start. You grab a book only when you need it for the next question.',
      deeper:
        '**Demand paging**: on `exec()`, the kernel maps the program file and libraries into the address space but loads nothing. The first access to each page triggers a **page fault**, and only then is the page read from the executable (or zero-filled for fresh heap/stack).\n\nThis makes startup fast and means a 6 GB virtual size may only have a few hundred MB **resident** (RSS). Compare the `VIRT` and `RES` columns in `top` or `htop`.',
      scene: {
        active: ['disk', 'ram'],
        hide: [],
        hot: ['ram-disk'],
        packets: [{ path: ['disk', 'ram'], label: 'page 3', tone: 'data' }],
        notes: [{ at: 'disk', text: 'Only when touched!', tone: 'ctrl', pos: 'right' }],
      },
    },
    {
      label: 'Present bit',
      tag: 'concept',
      title: 'The present bit: “is it on the desk?”',
      body:
        'Each line in the page table has a tiny yes/no flag called the **present bit**. 1 means “this page is in RAM, here is its frame”. 0 means “not in RAM right now”. When the CPU sees a 0, it stops and asks the OS for help. That call for help is a **page fault**.',
      analogy: 'Your list has a tick next to each sheet that is on the desk. No tick means the sheet is still in the cupboard, so you have to go and fetch it.',
      deeper:
        'Each **page table entry** (PTE) holds the frame number plus flags: **present/valid**, **writable**, **user/supervisor**, **accessed**, **dirty**, and **NX** (no-execute).\n\nIf the MMU finds present = 0, it raises a **page fault** exception. The kernel then decides: is the page on swap, in a file, never allocated yet, or is the address simply illegal (giving `SIGSEGV`)? The accessed and dirty bits later help the kernel pick which pages to evict.',
      scene: {
        active: ['pt'],
        tables: [
          {
            title: 'Page table entries',
            cols: ['Page', 'Frame', 'Present'],
            rows: [
              ['0', '3', '1'],
              ['1', '7', '1'],
              ['2', '–', '0 (on disk)'],
              ['3', '12', '1'],
            ],
            hi: [2],
          },
        ],
        notes: [{ at: 'pt', text: 'Present = 0?\nCall the OS!', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Swap',
      tag: 'technique',
      title: 'When RAM fills up, use the disk',
      body:
        'When RAM is full, the **kernel** (the boss part of the OS) picks a page nobody has used for a while. It copies that page to a special area of the disk called **swap space**, and frees its frame. Windows calls this file the **pagefile**. Later, if the page is needed, it is copied back.',
      analogy: 'When the desk is full, you put a sheet you haven’t looked at in a while back in the cupboard, to make room for a new one.',
      deeper:
        'Linux uses a **swap partition** or **swap file** (`swapon --show`); Windows uses `C:\\pagefile.sys`; macOS creates swap files under `/private/var/vm`. Modern systems also compress pages in RAM first (**zswap/zram** on Linux, memory compression on Windows and macOS).\n\nOnly **anonymous** pages (heap, stack) go to swap. Clean pages backed by files, like program code, are simply dropped and re-read from the original file. **Dirty** file pages are written back to their file first.',
      callout: { kind: 'tip', text: 'Swap is a safety net, not extra RAM. A little swap use is normal. Lots of swapping all the time means you need more RAM.' },
      scene: {
        active: ['kernel', 'disk'],
        hot: ['ram-disk', 'kernel-disk'],
        packets: [
          { path: ['ram', 'disk'], label: 'old page out', tone: 'data' },
          { path: ['disk', 'ram'], label: 'page 2 in', tone: 'data', delay: 1.6 },
        ],
      },
    },
    {
      label: 'Slow disk',
      tag: 'tradeoff',
      title: 'The disk is much slower than RAM',
      body:
        'The trick has a price. Reading RAM takes about 100 **nanoseconds** (billionths of a second). Reading an **SSD** (a fast flash drive) is about 1,000 times slower. An old spinning **HDD** is about 100,000 times slower! So a page that keeps going back and forth to disk makes your computer crawl.',
      analogy: 'Grabbing a sheet from your desk takes a second. Walking to the cupboard in the basement takes ten minutes. You don’t want to make that trip often.',
      deeper:
        'Rough 2026 latencies for a 4 KB access:\n\n- DRAM: ~100 ns\n- NVMe SSD: ~20–100 µs (200–1,000× slower)\n- SATA SSD: ~100–200 µs\n- HDD: ~5–10 ms (50,000–100,000× slower)\n\nVirtual memory works because of **locality**: programs reuse a small set of pages most of the time, so faults are rare. When they are not rare, you get **thrashing** (later in this chapter).',
      scene: {
        active: ['ram', 'disk'],
        tables: [
          {
            title: 'Time to read 4 KB',
            cols: ['Where', 'Time'],
            rows: [
              ['RAM', '~0.0001 ms'],
              ['NVMe SSD', '~0.05 ms'],
              ['Spinning HDD', '~8 ms'],
            ],
            hi: [2],
          },
        ],
      },
    },
    {
      label: 'Try it',
      tag: 'example',
      title: 'See virtual memory on your computer',
      body:
        'You can watch this yourself. On Linux, type `free -h` to see how much RAM and swap are used. On Windows, open **Task Manager**, then Performance, then Memory. On a Mac, open **Activity Monitor** and look at “Swap Used”. If swap used keeps growing, your computer is short on RAM.',
      analogy: 'It’s like peeking at your desk and the cupboard to count how many sheets are in each place.',
      deeper:
        '- `free -h`: total/used/free RAM, **buff/cache** (reclaimable file cache) and swap usage. Look at **available**, not free.\n- `swapon --show`, `cat /proc/meminfo`, `cat /proc/<pid>/status` (VmRSS, VmSwap).\n- `vmstat 1`: the `si`/`so` columns show pages swapped in/out per second.\n- Windows: Task Manager shows **Committed** (e.g. 14/20 GB = virtual commit vs RAM + pagefile); Resource Monitor shows hard faults/sec.\n- macOS: `vm_stat`, `sysctl vm.swapusage`.',
      scene: {
        active: ['ram', 'disk', 'kernel'],
        tables: [
          {
            title: '$ free -h',
            cols: ['', 'total', 'used', 'avail'],
            rows: [
              ['Mem', '7.6Gi', '5.1Gi', '2.2Gi'],
              ['Swap', '4.0Gi', '0.6Gi', '3.4Gi'],
            ],
            hi: [1],
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Every program gets its own pretend (virtual) memory.\n- The MMU turns pretend addresses into real ones using the page table.\n- Memory moves in 4 KB pages; pages load only when used.\n- The present bit says if a page is in RAM.\n- Swap holds extra pages on disk, but disk is slow.',
      deeper:
        '- Each process has a private **virtual address space**; the **MMU** translates via per-process **page tables**.\n- Pages (4 KB typical) map to frames; virtual address = page number + offset.\n- **Demand paging** loads pages lazily on first access.\n- PTE flags: present, writable, user, accessed, dirty, NX.\n- **Swap/pagefile** backs anonymous pages; it works thanks to locality, and fails badly without it.',
      scene: { active: ['app', 'cpu', 'pt', 'ram', 'disk', 'kernel'] },
    },
  ],
  devNotes: [
    '`VIRT` (virtual size) is almost meaningless for capacity planning; watch `RES`/RSS and, on Linux, PSS (`smem`) for shared pages.',
    'Large allocations are lazy: `malloc(1 GB)` returns instantly and pages are only backed on first write. Linux overcommits by default (`vm.overcommit_memory=0`), so failure shows up later as an OOM kill, not a NULL return.',
    'For latency-critical services, `mlock()`/`mlockall()` pins pages in RAM; databases often disable swap or set `vm.swappiness` low.',
    'Huge pages (2 MB) cut TLB misses for big heaps (JVMs, databases); try Transparent Huge Pages, but check vendor advice, since some databases recommend turning THP off.',
  ],
  interview: [
    {
      q: 'What is virtual memory and why do we use it?',
      a: 'Virtual memory gives each process its own private address space that the MMU maps to physical frames via page tables. Benefits: **isolation** between processes, a simple uniform address layout for every program, **demand paging** so programs start fast and use RAM only for touched pages, sharing (shared libraries, copy-on-write `fork`), and the ability to overcommit physical RAM using swap.',
    },
    {
      q: 'How is a virtual address translated to a physical address?',
      a: 'The address is split into a virtual page number and an offset (low 12 bits for 4 KB pages). The MMU first checks the **TLB**; on a miss it walks the multi-level page table starting from the base register (CR3). If the PTE is present it combines the frame number with the offset; if not, it raises a page fault for the kernel to handle.',
    },
    {
      q: 'What is the difference between swap and the page cache?',
      a: 'The **page cache** holds file contents in RAM; clean cached pages can be dropped instantly and re-read from the file. **Swap** is backing store for **anonymous** memory (heap, stack) that has no file behind it. Under memory pressure the kernel balances reclaiming page cache against swapping anonymous pages, tuned by `vm.swappiness`.',
    },
  ],
  pitfalls: [
    'Reading “free” memory in `free -h` and panicking; Linux deliberately fills spare RAM with cache. Look at **available**.',
    'Thinking swap is “extra RAM”. It is thousands of times slower; heavy swap activity is a problem to fix, not capacity.',
    'Confusing virtual size with real usage: a process with 20 GB VIRT may use only 300 MB of RAM.',
  ],
};

/* ───────────────────────── Lesson: Page faults (sequence) ───────────────────────── */
const pageFaults: Lesson = {
  id: 'os-page-faults',
  title: 'Page Faults, Step by Step',
  minutes: 10,
  level: 'Intermediate',
  summary: 'A page fault happens when a program touches a page that is not in RAM. The OS pauses the program, fetches the page and lets it try again.',
  bigIdea: 'A page fault is like a librarian fetching a book from the basement: you ask for it, wait while they fetch it, and then carry on reading as if nothing happened.',
  learn: [
    'What makes a page fault happen',
    'The steps the OS takes: trap, check, load, update, retry',
    'The difference between minor and major faults',
    'Why a major fault costs so much time',
    'How to count page faults on Linux and Windows',
  ],
  metrics: ['Fault type', 'Time spent'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'p', label: 'Process', kind: 'process' },
      { id: 'c', label: 'CPU / MMU', kind: 'cpu' },
      { id: 'k', label: 'Kernel', kind: 'kernel' },
      { id: 'd', label: 'Disk (swap)', kind: 'disk' },
    ],
    messages: [
      { from: 'p', to: 'c', label: 'Read address 0x5014', tone: 'req', detail: 'page 5, offset 20' },
      { from: 'c', to: 'k', label: 'Page fault! (trap)', tone: 'bad', detail: 'page 5: present bit = 0' },
      { from: 'c', to: 'k', label: 'Kernel checks: legal address', tone: 'ctrl', note: true },
      { from: 'k', to: 'd', label: 'Read page 5 from swap', tone: 'req', detail: 'after picking a free frame' },
      { from: 'd', to: 'k', label: 'Page 5 data (4 KB)', tone: 'data', detail: 'SSD ~0.1 ms, HDD ~10 ms' },
      { from: 'k', to: 'c', label: 'Map page 5 → frame 6', tone: 'ctrl', detail: 'present bit = 1' },
      { from: 'k', to: 'p', label: 'Resume: retry instruction', tone: 'ctrl' },
      { from: 'p', to: 'c', label: 'Read address 0x5014 again', tone: 'req' },
      { from: 'c', to: 'p', label: 'Hit! value = 42', tone: 'ok' },
      { from: 'p', to: 'd', label: 'Minor fault: no disk needed', tone: 'ok', note: true },
    ],
  },
  steps: [
    {
      label: 'Missing',
      tag: 'problem',
      title: 'The program asks for a page that isn’t in RAM',
      body:
        'Your program wants to read a number at address 0x5014. That address is on page 5. The CPU looks in the **page table** (the list of where each page lives). But page 5 has its present bit set to 0. It is not in RAM right now! The CPU cannot finish the job by itself.',
      analogy: 'Imagine asking the librarian for a book. It isn’t on the shelf in front of you, because it is stored down in the basement.',
      deeper:
        'The instruction (say `mov eax, [0x5014]`) is issued with a virtual address. The MMU checks the TLB, misses, walks the page table, and finds the PTE for page 5 with **present = 0**.\n\nThe CPU cannot complete the access, so it raises a **page-fault exception** (vector 14 on x86) and saves the faulting address in the `CR2` register.',
      scene: { upTo: 1 },
      metrics: { 'Fault type': '?', 'Time spent': '0' },
    },
    {
      label: 'Trap',
      tag: 'concept',
      title: 'The CPU calls the OS for help',
      body:
        'The CPU stops the program in the middle of its work. It jumps into the **kernel** (the boss part of the OS). This sudden jump is called a **trap**. The program is frozen, but it doesn’t know. It doesn’t crash. It is just paused.',
      analogy: 'You put up your hand, and the librarian takes over. You wait at the desk while they deal with it.',
      deeper:
        'A **trap** is a synchronous exception caused by the current instruction. The CPU switches to kernel mode, saves the user registers, and runs the kernel’s page-fault handler (`do_page_fault` / `handle_mm_fault` on Linux, `MmAccessFault` on Windows).\n\nThe faulting instruction has **not** completed; its saved instruction pointer still points at it, so it can be re-executed later.',
      callout: { kind: 'key', text: 'A page fault is not an error. It is a normal call for help, and it happens thousands of times a second.' },
      scene: { upTo: 2 },
    },
    {
      label: 'Check',
      tag: 'technique',
      title: 'Is this address allowed?',
      body:
        'First, the kernel checks that the address belongs to the program. Did the program really reserve that memory? If yes, the kernel will fetch the page. If no, the program made a mistake. The kernel stops it with a **segmentation fault** (an error for touching memory that isn’t yours).',
      analogy: 'The librarian checks that the book is really on your library card. If you ask for a book from a locked staff room, you get told off instead.',
      deeper:
        'The kernel looks up the address in the process’s memory map (**VMAs** on Linux, **VADs** on Windows; see `/proc/<pid>/maps`).\n\n- Address not mapped, or the access breaks the permissions (writing to read-only code, executing NX data): send `SIGSEGV` (Linux) or raise `STATUS_ACCESS_VIOLATION` (Windows).\n- Address valid: work out where the data is: swap, a file, the page cache, or nowhere yet (fresh zero page).',
      callout: { kind: 'warn', text: '“Segmentation fault (core dumped)” means the address was not allowed. The page was never yours to load.' },
      scene: { upTo: 3 },
    },
    {
      label: 'Load',
      tag: 'technique',
      title: 'Find a free frame and read the disk',
      body:
        'Now the kernel needs an empty **frame** (a 4 KB slot in RAM). If none is free, it first moves an old page out. Then it asks the disk to copy page 5 into that frame. The disk is slow, so this is the long part.',
      analogy: 'The librarian clears a space on your desk, then walks down to the basement to fetch the book.',
      deeper:
        'The kernel allocates a physical frame from the free lists. If memory is low it runs **page reclaim**, possibly evicting another page (writing it out first if dirty). See the next lesson for how the victim is chosen.\n\nIt then issues a block I/O read for the swap slot (or file offset) holding page 5. Linux usually reads a few neighbouring pages too (**readahead**, `vm.page-cluster`), betting they will be needed soon.',
      scene: { upTo: 4 },
    },
    {
      label: 'Wait',
      tag: 'tradeoff',
      title: 'While it waits, other programs run',
      body:
        'Reading from the disk can take thousands of times longer than reading RAM. The CPU doesn’t sit around doing nothing. The OS puts your program to sleep and lets other programs run. When the disk finishes, it sends an **interrupt** (a “done!” signal), and your program is woken up.',
      analogy: 'While the librarian is in the basement, the next person in the queue gets helped. You are called back when your book arrives.',
      deeper:
        'The faulting thread is put in an uninterruptible sleep (state `D` in `ps`/`top`) and the scheduler runs something else. When the I/O completes, the disk controller raises an **interrupt**, the kernel marks the thread runnable, and it is scheduled again later.\n\nThat is why heavy paging shows up as high **I/O wait** (`wa` in `top`/`vmstat`) rather than high user CPU.',
      scene: { upTo: 5 },
      metrics: { 'Time spent': '~0.1 ms (SSD) to ~10 ms (HDD)' },
    },
    {
      label: 'Update',
      tag: 'technique',
      title: 'Update the page table',
      body:
        'Page 5 is now sitting in frame 6. The kernel writes that into the page table: “page 5 is in frame 6”. It also flips the present bit to 1. Next time, the CPU will find the page straight away without any help.',
      analogy: 'The librarian writes in the catalogue: “this book is now on desk spot 9”. Next time, anyone can find it straight away.',
      deeper:
        'The kernel fills in the **PTE**: frame number, present = 1, plus the right permission bits. If another page was evicted to make room, its PTE was cleared and its TLB entry flushed (on multi-core systems via a **TLB shootdown** using inter-processor interrupts).\n\nThe kernel also updates its own bookkeeping (LRU lists, reverse mappings, the swap cache).',
      scene: { upTo: 6, hi: [5] },
    },
    {
      label: 'Retry',
      tag: 'technique',
      title: 'Try the same instruction again',
      body:
        'The kernel hands control back to the program. The program runs the exact same instruction again, as if nothing happened. This time the page is in RAM, so the read works and the number 42 comes back. The program never knew it was paused.',
      analogy: 'You get the book back and carry on reading from the same line. To you, it just felt like a short wait.',
      deeper:
        'The handler returns with `iret`/`sysret` (x86) or `eret` (ARM), restoring the saved registers. Because the saved instruction pointer still points at the faulting instruction, the CPU **re-executes** it.\n\nThe MMU walk now succeeds, the TLB is filled, and the load completes. Page faults are **transparent** to the program; only the extra time is visible.',
      scene: { upTo: 9, hi: [6, 7, 8] },
      metrics: { 'Fault type': 'Major (disk read)' },
    },
    {
      label: 'Minor vs major',
      tag: 'concept',
      title: 'Small faults and big faults',
      body:
        'Not every fault needs the disk. A **minor fault** is when the page is already in RAM somewhere, just not linked to your program yet. Fixing it takes about a microsecond. A **major fault** needs a slow read from disk. Major faults are the ones that make computers feel slow.',
      analogy: 'Sometimes the book is already on a cart next to the desk, so the librarian just hands it over. Other times, it is a trip to the basement.',
      deeper:
        '- **Minor (soft) fault**: no I/O. Examples: the page is in the page cache (a shared library already loaded by another process), the first touch of a new heap page (map a zeroed frame), or a **copy-on-write** fault after `fork()`.\n- **Major (hard) fault**: requires disk I/O, from swap or a file.\n\nMeasure them: `ps -o min_flt,maj_flt -p <pid>`, `/usr/bin/time -v cmd`, `perf stat -e page-faults`, or Windows Resource Monitor → Memory → Hard Faults/sec.',
      scene: { upTo: 10, hi: [9] },
      metrics: { 'Fault type': 'Minor ≈ 1 µs, Major ≈ 0.1–10 ms' },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'Why a few big faults hurt so much',
      body:
        'Let’s do some maths. Reading RAM takes 100 nanoseconds. A big fault on an old hard disk takes 8 milliseconds. That is 80,000 times longer! If just 1 in every 1,000 reads is a big fault, the average read gets about 80 times slower. Faults must be very rare.',
      analogy: 'If one book in a thousand needs a basement trip, the whole library suddenly feels much slower.',
      deeper:
        '**Effective access time** = (1 − p) × memory time + p × fault time.\n\nWith 100 ns RAM, an 8 ms HDD fault and p = 0.001: 0.999 × 100 ns + 0.001 × 8,000,000 ns ≈ **8.1 µs**, about 80× slower than no faults. To keep the slowdown under 10%, p must be below ~1 in 800,000.\n\nNVMe (~50 µs) is far better, but the lesson holds: performance depends on locality, and a growing major-fault rate is an early warning of memory pressure.',
      callout: { kind: 'tip', text: 'Fast SSDs make big faults less painful, but they are still hundreds of times slower than RAM.' },
      scene: { upTo: 10, hi: [3, 4] },
      metrics: { 'Time spent': '1 fault in 1,000 → ~80× slower' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A page fault happens when a page is not in RAM.\n- Steps: trap → check → find a frame → read disk → update table → retry.\n- A bad address gives a segmentation fault.\n- Minor faults are quick; major faults need the slow disk.\n- Even a few major faults slow everything down.',
      deeper:
        '- Fault → trap into the kernel (CR2 holds the address).\n- Validate against VMAs; invalid → `SIGSEGV`.\n- Allocate a frame (reclaim if needed), read from swap/file, wake on interrupt.\n- Update the PTE, return, **re-execute** the instruction.\n- Minor faults: no I/O. Major faults: disk I/O; EAT = (1−p)·t_mem + p·t_fault.',
      scene: { upTo: 10 },
    },
  ],
  devNotes: [
    'Track `maj_flt` per process (`ps -o pid,min_flt,maj_flt,cmd`) and system-wide `pgmajfault` in `/proc/vmstat`; a rising major fault rate usually precedes latency spikes.',
    'Pre-touch or pre-fault memory for latency-sensitive code (`MAP_POPULATE`, JVM `-XX:+AlwaysPreTouch`) to avoid first-touch faults on the hot path.',
    'Memory-mapped files (`mmap`) turn reads into page faults; great for random access, but a cold mmap scan causes many major faults. Use `madvise(MADV_SEQUENTIAL/WILLNEED)` to hint readahead.',
    'After `fork()`, every first write to a shared page is a copy-on-write minor fault; large forking servers (e.g. Redis `BGSAVE`) can see RSS jump because of this.',
  ],
  interview: [
    {
      q: 'Walk me through what happens on a page fault.',
      a: 'The MMU finds a non-present PTE and raises an exception. The CPU traps to the kernel, saving state and the faulting address. The kernel checks the address against the process’s memory map; if invalid it sends SIGSEGV. Otherwise it gets a free frame (evicting a page if needed), reads the page from swap or the file (the thread sleeps meanwhile), updates the PTE, and returns, so the faulting instruction re-executes.',
    },
    {
      q: 'What is the difference between a minor and a major page fault?',
      a: 'A **minor** fault is resolved without disk I/O: the page is already in memory (page cache, shared library, zero page, copy-on-write copy) and just needs mapping. It costs around a microsecond. A **major** fault needs a read from disk (swap or file) and costs tens of microseconds on NVMe to milliseconds on HDD. Major faults are what hurt performance.',
    },
    {
      q: 'Is a segmentation fault a kind of page fault?',
      a: 'It starts as one. The hardware raises a page-fault exception; the kernel then finds the address is not in any valid mapping, or the access violates permissions (e.g. writing read-only memory). Instead of loading a page, it delivers `SIGSEGV`. So every segfault begins as a page fault, but most page faults are perfectly legitimate and handled silently.',
    },
  ],
  pitfalls: [
    'Treating all page faults as bad. Minor faults are normal and constant; only sustained major faults indicate memory pressure.',
    'Benchmarking code once, cold: the first run pays demand-paging faults that later runs do not. Warm up first.',
    'Assuming a fault only costs the disk time: the context switch, TLB flushes and lost cache contents add overhead too.',
  ],
};

/* ───────────────────────── Lesson: Page replacement (custom widget) ───────────────────────── */
const pageReplacement: Lesson = {
  id: 'os-page-replacement',
  title: 'Page Replacement: Who Gets Kicked Out?',
  minutes: 13,
  level: 'Intermediate',
  summary: 'When RAM is full and a new page is needed, the OS must pick an old page to remove. Different rules for picking cause very different numbers of page faults.',
  bigIdea: 'Page replacement is like a toy box with only three spaces: to take out a new toy, you must put one back on the high shelf, and choosing wisely means fewer trips up the ladder.',
  learn: [
    'Why the OS must evict a page when RAM is full',
    'How to read a reference string, hits and faults',
    'How FIFO, LRU and Optimal choose their victim',
    'What Belady’s anomaly is',
    'How real systems use the Clock algorithm to approximate LRU',
  ],
  visual: { type: 'custom', widget: 'PageReplacement' },
  steps: [
    {
      label: 'Full',
      tag: 'problem',
      title: 'RAM is full, and a new page is needed',
      body:
        'Your program has 3 **frames** (slots in RAM). It has used pages 7, 0 and 1, so all 3 slots are full. Now it asks for page 2. There is no empty slot! The OS must pick one page to throw out. Which one should it be?',
      analogy: 'Imagine a toy box with just three spaces, already full. You want a new toy, so one toy has to go back up on the high shelf.',
      deeper:
        'When a page fault occurs and no frame is free, the kernel must choose a **victim** page to evict. If the victim is dirty, it is written to swap or its file first.\n\nThe **page replacement algorithm** decides which victim to pick. The goal: minimise future page faults. We measure algorithms on a **reference string**, the sequence of page numbers a program touches.',
      scene: { algo: 'fifo', frames: 3, refs: [7, 0, 1, 2] },
    },
    {
      label: 'Hits & faults',
      tag: 'concept',
      title: 'Reading the reference string',
      body:
        'The row of numbers along the top is the **reference string** (the order in which pages are used). For each number, look down. If the page is already in a frame, that is a **hit**: nothing to do. If not, it is a **page fault**: the page must be loaded, and maybe another kicked out.',
      analogy: 'Each number is a toy you want to play with. If it’s already in the box, great. If not, you climb the ladder to fetch it.',
      deeper:
        'We count **hits** and **faults** per algorithm. The first few references always fault while frames are empty (**compulsory** or cold-start misses).\n\nThe default string here is `7 0 1 2 0 3 0 4 2 3 0 3 2` (13 references) with 3 frames. The **hit ratio** = hits ÷ references. Press play and watch each column fill in.',
      scene: { algo: 'fifo', frames: 3 },
    },
    {
      label: 'FIFO',
      tag: 'technique',
      title: 'FIFO: the oldest page leaves first',
      body:
        '**FIFO** means “first in, first out”. The page that came into RAM first is the first to leave, like a queue. It is very simple. But it ignores whether a page is still being used. On our string with 3 frames, FIFO gets **10 faults** and only 3 hits.',
      analogy: 'You always put back the toy that has been in the box the longest, even if it’s your favourite one you play with all the time.',
      deeper:
        '**FIFO** keeps a queue of resident pages in load order and evicts the head. It is O(1) and needs no hardware support, but it ignores usage: a heavily used page loaded early gets evicted just because it is old.\n\nTrace: `7 0 1` fault, `2` evicts 7, `0` hit, `3` evicts 0, `0` evicts 1, `4` evicts 2, `2` evicts 3, `3` evicts 0, `0` evicts 4, then `3 2` hit. Total: **10 faults, 3 hits**.',
      scene: { algo: 'fifo', frames: 3, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2] },
    },
    {
      label: 'More frames',
      tag: 'example',
      title: 'Give it one more frame',
      body:
        'What if the program gets 4 frames instead of 3? Now more pages fit, so fewer get kicked out. FIFO drops from 10 faults to **7 faults**. That makes sense: a bigger toy box means fewer trips up the ladder. Usually, more frames means fewer faults.',
      analogy: 'A toy box with four spaces lets you keep more favourites close, so you climb the ladder less often.',
      deeper:
        'With 4 frames on the same string, FIFO faults on `7 0 1 2` (cold), `3` (evicts 7), `4` (evicts 0) and `0` (evicts 1): **7 faults, 6 hits**.\n\nFor well-behaved algorithms, the fault count never rises as frames increase. That intuition is so strong that it was a surprise to discover FIFO can break it, as the next step shows.',
      scene: { algo: 'fifo', frames: 4, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2] },
    },
    {
      label: 'Belady 3',
      tag: 'tradeoff',
      title: 'Belady’s anomaly, part 1',
      body:
        'Here is a famous puzzle. Take a new string: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5. With FIFO and 3 frames, count the faults. You get **9 faults**. Remember that number, then go to the next step.',
      analogy: 'Watch carefully how many ladder trips you make with a three-space toy box.',
      deeper:
        'This is the classic string from László Bélády’s 1969 paper. FIFO with 3 frames: `1 2 3` cold faults, `4 1 2 5` fault (each evicting the oldest), `1 2` hit, `3 4` fault, `5` hit. Total: **9 faults**.\n\nKeep the number in mind and compare it with 4 frames.',
      scene: { algo: 'fifo', frames: 3, refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] },
    },
    {
      label: 'Belady 4',
      tag: 'tradeoff',
      title: 'More frames, but more faults!',
      body:
        'Now give FIFO 4 frames, with the same string. You might expect fewer faults. But you get **10 faults**, one more! More memory made things worse. This odd result is called **Belady’s anomaly**. It happens with FIFO, but never with LRU or Optimal.',
      analogy: 'It’s like getting a bigger toy box and somehow climbing the ladder more often. The silly “oldest goes first” rule is to blame.',
      deeper:
        'FIFO with 4 frames: `1 2 3 4` cold, `1 2` hit, then `5 1 2 3 4 5` **all fault**, because each eviction removes exactly the page needed next. Total: **10 faults**.\n\n**Belady’s anomaly**: for some algorithms, adding frames increases faults. **Stack algorithms** (LRU, OPT) cannot suffer it: the set of pages held with n frames is always a subset of the set held with n+1 frames.',
      callout: { kind: 'key', text: 'With FIFO, more memory can sometimes mean MORE page faults. That surprise is Belady’s anomaly.' },
      scene: { algo: 'fifo', frames: 4, refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] },
    },
    {
      label: 'LRU',
      tag: 'technique',
      title: 'LRU: kick out the one unused the longest',
      body:
        '**LRU** means “least recently used”. It kicks out the page that has not been touched for the longest time. The idea: if you haven’t used it lately, you probably won’t need it soon. Back on our first string with 3 frames, LRU gets **9 faults**, one better than FIFO.',
      analogy: 'You put back the toy you haven’t played with for the longest time. The ones you just used stay in the box.',
      deeper:
        '**LRU** uses the recent past to predict the near future (**temporal locality**). On `7 0 1 2 0 3 0 4 2 3 0 3 2` with 3 frames it gives **9 faults, 4 hits**.\n\nExact LRU needs a timestamp or list update on **every** memory access, far too expensive in hardware, so real kernels approximate it using the PTE **accessed** bit. Software caches (Redis, CPU caches, `functools.lru_cache`) use LRU or close variants widely.',
      scene: { algo: 'lru', frames: 3, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2] },
    },
    {
      label: 'Optimal',
      tag: 'technique',
      title: 'Optimal: the one needed furthest in the future',
      body:
        'The **Optimal** rule kicks out the page that won’t be needed for the longest time from now. It gets only **7 faults**, the best possible. There’s just one problem: it needs to know the future! Real computers can’t do that, so Optimal is used as a scorecard to judge the others.',
      analogy: 'Imagine knowing exactly which toys you will want tomorrow. You’d put back the one you won’t touch for ages. Great, if only you could see the future!',
      deeper:
        '**OPT / MIN** (Bélády’s optimal algorithm) evicts the page whose next use is furthest away, or never. On our string with 3 frames: **7 faults, 6 hits**, the theoretical minimum.\n\nIt is not implementable online, since it needs future references, but it gives a lower bound. You can compute it offline from a recorded trace to see how close LRU or Clock get.',
      callout: { kind: 'tip', text: 'Score so far on the same string with 3 frames: FIFO 10 faults, LRU 9, Optimal 7.' },
      scene: { algo: 'opt', frames: 3, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2] },
    },
    {
      label: 'Clock',
      tag: 'concept',
      title: 'Clock: the real-world shortcut',
      body:
        'Real computers use a cheaper trick called **Clock**. Each page gets a “used recently” flag. A pointer goes round the pages like a clock hand. If a page’s flag is on, the OS clears it and gives a second chance. If the flag is off, that page is kicked out. It behaves a lot like LRU, but costs much less.',
      analogy: 'A helper walks around the toy box. Toys you played with today get a sticker removed and stay. A toy with no sticker goes back on the shelf.',
      deeper:
        '**Clock (second chance)**: frames form a circular list. The hardware sets the PTE **accessed (reference) bit** on use. On eviction, the hand advances: bit = 1 → clear it and move on; bit = 0 → evict. It approximates LRU in O(1) amortised work.\n\nLinux uses a refinement: active/inactive LRU lists, and since 6.1 the **multi-gen LRU** (MGLRU). Windows uses working-set trimming with aging. The widget shows exact LRU with 4 frames: **6 faults**, the same as Optimal here.',
      scene: { algo: 'lru', frames: 4, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- When RAM is full, one page must be kicked out.\n- **FIFO**: oldest out. Simple, but can be silly.\n- **LRU**: least recently used out. Good, but costly to do exactly.\n- **Optimal**: best score, but needs the future.\n- **Clock** is the cheap, real-world version of LRU.\n- With FIFO, more frames can mean more faults (Belady).',
      deeper:
        '- Replacement minimises future faults; evaluate on reference strings.\n- Default string, 3 frames: FIFO 10, LRU 9, OPT 7 faults. With 4 frames: FIFO 7, LRU 6, OPT 6.\n- **Belady’s anomaly** affects FIFO, not stack algorithms (LRU, OPT).\n- Real kernels approximate LRU with reference bits: Clock, active/inactive lists, MGLRU.\n- Dirty victims must be written back first, so kernels prefer clean pages.',
      scene: { algo: 'opt', frames: 4, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2] },
    },
  ],
  devNotes: [
    'The same algorithms power application caches: LRU for in-memory caches (`lru_cache`, Guava, Caffeine uses W-TinyLFU), Redis `maxmemory-policy allkeys-lru`.',
    'A full table or file scan can flush a pure LRU cache of hot data; scan-resistant variants (2Q, ARC, LRU-K, MGLRU) exist for that reason.',
    'Evicting a dirty page costs a write; kernels prefer clean pages, so heavy write workloads make memory pressure worse. Watch `Dirty:` in `/proc/meminfo`.',
    'Exam-style trace questions: write the frames as columns and mark F/H per reference; check that the first `frames` distinct pages are always faults.',
  ],
  interview: [
    {
      q: 'Compare FIFO, LRU and Optimal page replacement.',
      a: '**FIFO** evicts the oldest-loaded page: trivial to implement, but ignores usage and suffers Belady’s anomaly. **LRU** evicts the page unused longest, exploiting temporal locality; it performs well but exact tracking is expensive. **Optimal** evicts the page used furthest in the future; it gives the minimum possible faults but needs future knowledge, so it is only a benchmark.',
    },
    {
      q: 'What is Belady’s anomaly?',
      a: 'The counter-intuitive case where giving an algorithm more frames produces more page faults. The classic example is FIFO on `1 2 3 4 1 2 5 1 2 3 4 5`: 9 faults with 3 frames, 10 with 4. Stack algorithms such as LRU and OPT are immune, because the pages kept with n frames are always a subset of those kept with n+1.',
    },
    {
      q: 'How do real operating systems implement LRU?',
      a: 'They approximate it. The MMU sets an **accessed** bit in each PTE when a page is used. The **Clock** algorithm sweeps a circular list, clearing set bits (second chance) and evicting pages whose bit is clear. Linux keeps active/inactive lists and, since 6.1, multi-generational LRU; Windows trims per-process working sets based on page age.',
    },
  ],
  pitfalls: [
    'Forgetting that the first references always fault (cold misses) when counting faults by hand.',
    'Assuming more RAM always helps every algorithm; it does for LRU and OPT, not necessarily for FIFO.',
    'Believing the kernel tracks exact LRU; it only has coarse reference bits, sampled periodically.',
  ],
};

/* ───────────────────────── Lesson: Thrashing (topology) ───────────────────────── */
const thrashing: Lesson = {
  id: 'os-thrashing',
  title: 'Thrashing & Running Out of Memory',
  minutes: 11,
  level: 'Advanced',
  summary: 'When programs together need more memory than the computer has, the OS spends all its time swapping pages instead of doing real work. That is thrashing.',
  bigIdea: 'Thrashing is like four kids sharing one tiny table: they spend all their time swapping books on and off it, and nobody gets any homework done.',
  learn: [
    'What thrashing is and why it happens',
    'What a working set is',
    'How to spot thrashing with `vmstat`, `free -h` and Task Manager',
    'What the OOM killer does when memory runs out',
    'How to fix and prevent thrashing',
  ],
  metrics: ['CPU busy', 'Disk busy'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'p1', kind: 'process', x: 100, y: 90, label: 'Browser', sub: 'needs 3 GB', info: 'Dozens of tabs, each with its own renderer process.' },
      { id: 'p2', kind: 'process', x: 100, y: 220, label: 'Game', sub: 'needs 4 GB', info: 'Large textures and level data.' },
      { id: 'p3', kind: 'process', x: 100, y: 350, label: 'Video editor', sub: 'needs 2 GB', info: 'Frame buffers and preview cache.' },
      { id: 'ram', kind: 'ram', x: 360, y: 220, label: 'RAM', sub: '8 GB', info: 'Shared by every process. When the sum of working sets exceeds it, trouble begins.' },
      { id: 'disk', kind: 'disk', x: 620, y: 220, label: 'Swap', sub: 'on disk', info: 'Swap partition or file. Thousands of times slower than RAM.' },
      { id: 'cpu', kind: 'cpu', x: 360, y: 370, label: 'CPU', info: 'Mostly idle during thrashing: every process is waiting for the disk.' },
      { id: 'kernel', kind: 'kernel', x: 620, y: 370, label: 'Kernel', sub: 'OOM killer', info: 'When memory and swap are exhausted, the OOM killer picks a process to kill.' },
    ],
    links: [
      { from: 'p1', to: 'ram' },
      { from: 'p2', to: 'ram' },
      { from: 'p3', to: 'ram' },
      { from: 'ram', to: 'disk', label: 'swap', dashed: true },
      { from: 'cpu', to: 'ram' },
      { from: 'kernel', to: 'ram', dashed: true },
      { from: 'kernel', to: 'disk', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Crawl',
      tag: 'problem',
      title: 'Everything suddenly slows to a crawl',
      body:
        'You open one more app, and your whole computer freezes up. The mouse jerks. Clicks take ten seconds. The disk light stays on all the time. Nothing has crashed, but nothing gets done either. This horrible state has a name: **thrashing**.',
      analogy: 'Imagine four kids doing homework at one tiny table. Each time one opens a book, someone else’s book has to go back on the shelf. Soon they only shuffle books around.',
      deeper:
        '**Thrashing** is when the system spends most of its time servicing page faults instead of executing instructions. Each process runs a few instructions, faults, and waits for disk. By then its other pages have been evicted for someone else, so it faults again.\n\nSymptoms: a very high major-fault rate, high I/O wait, low useful CPU, the UI stalling for seconds, and the disk saturated.',
      scene: {
        active: ['p1', 'p2', 'p3', 'ram'],
        notes: [{ at: 'ram', text: 'Needed: 9 GB\nHave: 8 GB', tone: 'bad', pos: 'top' }],
      },
      metrics: { 'CPU busy': '?', 'Disk busy': '?' },
    },
    {
      label: 'Working set',
      tag: 'concept',
      title: 'Each program has a working set',
      body:
        'At any moment, a program only uses some of its pages over and over. That group of busy pages is its **working set**. If every program’s working set fits in RAM, life is fine. Here, the working sets add up to 9 GB, but RAM is only 8 GB. Something has to give.',
      analogy: 'Each kid needs only a few books open right now, not their whole school bag. The trouble starts when even those few books don’t fit on the table together.',
      deeper:
        'Peter Denning’s **working set** W(t, Δ) is the set of pages a process referenced in the last Δ time units. It reflects **locality**: programs focus on a small region for a while, then move.\n\nRule: if the sum of working sets ≤ available frames, faults stay rare. If the sum exceeds it, the system thrashes. Approximate RSS per process with `ps -eo pid,rss,comm --sort=-rss | head` or the Working Set column in Task Manager.',
      scene: {
        active: ['p1', 'p2', 'p3'],
        tables: [
          {
            title: 'Working sets',
            cols: ['Program', 'Needs'],
            rows: [
              ['Browser', '3 GB'],
              ['Game', '4 GB'],
              ['Video editor', '2 GB'],
              ['Total', '9 GB > 8 GB'],
            ],
            hi: [3],
          },
        ],
      },
    },
    {
      label: 'The loop',
      tag: 'concept',
      title: 'The swapping never stops',
      body:
        'The game needs a page, so the OS moves a browser page out to disk. Then the browser needs that page back, so a game page goes out. Then the game needs that one again. Pages fly back and forth all day. Each trip is slow, so all three programs spend their time waiting.',
      analogy: 'One kid puts a book away so another can open theirs. Then the first kid needs it back. The books never stay still long enough to be read.',
      deeper:
        'Each fault evicts a page that is part of **another** process’s working set, which then faults, evicting yet another. Fault rate climbs until the swap device is saturated (100% util in `iostat -x`).\n\nThe old scheduler mistake: seeing low CPU use, a naive OS admits *more* processes, which makes it worse. This feedback loop is why thrashing collapses throughput so sharply rather than gracefully.',
      scene: {
        active: ['ram', 'disk'],
        hot: ['ram-disk'],
        packets: [
          { path: ['ram', 'disk'], label: 'browser page out', tone: 'data' },
          { path: ['disk', 'ram'], label: 'game page in', tone: 'data', delay: 1.2 },
          { path: ['ram', 'disk'], label: 'game page out', tone: 'bad', delay: 2.4 },
          { path: ['disk', 'ram'], label: 'browser page in', tone: 'bad', delay: 3.6 },
        ],
      },
      metrics: { 'Disk busy': '100%' },
    },
    {
      label: 'Idle CPU',
      tag: 'example',
      title: 'The CPU is bored, the disk is exhausted',
      body:
        'Here is the strange part. The CPU is barely working, maybe 5% busy. Every program is just waiting for the disk. The disk is working flat out at 100%. So buying a faster CPU would not help at all. The problem is memory, not speed.',
      analogy: 'The kids are not slow thinkers. They are just stuck waiting at the shelf. A smarter kid wouldn’t help; a bigger table would.',
      deeper:
        'In `top`, thrashing looks like low `us`/`sy`, high `wa` (I/O wait), many processes in state `D`, and a high load average (Linux counts `D` state tasks in load). Pressure Stall Information makes it explicit: `cat /proc/pressure/memory` shows the share of time tasks were stalled on memory (`some` and `full` averages).\n\n`full avg10` above a few percent means real user-visible stalls.',
      callout: { kind: 'warn', text: 'High disk use plus low CPU use plus a frozen screen almost always means you are out of RAM.' },
      scene: {
        active: ['cpu', 'disk'],
        dim: ['p1', 'p2', 'p3'],
        notes: [
          { at: 'cpu', text: 'CPU: 5% busy\n(everyone waiting)', tone: 'ctrl', pos: 'right' },
          { at: 'disk', text: 'Disk: 100% busy', tone: 'bad', pos: 'top' },
        ],
      },
      metrics: { 'CPU busy': '5%', 'Disk busy': '100%' },
    },
    {
      label: 'vmstat',
      tag: 'technique',
      title: 'Spot it with vmstat',
      body:
        'On Linux, type `vmstat 1`. It prints one line every second. Look at the **si** and **so** columns: pages **s**wapped **i**n and **o**ut. Near zero is healthy. Big numbers every second mean thrashing. The **wa** column shows how much time the CPU spends waiting for the disk.',
      analogy: 'It’s like a counter by the shelf that clicks every time a book goes on or off the table. If it’s clicking non-stop, you have a problem.',
      deeper:
        '`vmstat 1` columns to watch: `si`/`so` (KB/s swapped in/out), `free`, `cache`, `wa` (I/O wait %), `b` (processes blocked on I/O). Occasional `so` is fine; **sustained `si` and `so` together** means active thrashing.\n\nAlso useful: `sar -B` (`majflt/s`), `sar -W` (`pswpin/s`, `pswpout/s`), `iostat -x 1` for swap device utilisation, and `grep -E "pgmajfault|pswp" /proc/vmstat`.',
      scene: {
        active: ['disk', 'kernel'],
        tables: [
          {
            title: '$ vmstat 1',
            cols: ['free', 'si', 'so', 'us', 'wa'],
            rows: [
              ['112M', '0', '0', '40', '1'],
              ['48M', '3120', '4410', '6', '71'],
              ['51M', '2980', '3890', '5', '74'],
            ],
            hi: [1, 2],
          },
        ],
      },
    },
    {
      label: 'free & Task Mgr',
      tag: 'technique',
      title: 'Check with free -h or Task Manager',
      body:
        '`free -h` shows how much RAM is **available** and how much swap is used. If available is tiny and swap used keeps growing, RAM is too small. On Windows, open **Task Manager**, go to Performance, then Memory. On a Mac, Activity Monitor shows a “Memory Pressure” graph. Red means trouble.',
      analogy: 'It’s like looking at the table and the shelf: the table is crammed, and the pile on the shelf keeps growing.',
      deeper:
        '- `free -h`: watch **available** (an estimate of reclaimable memory) and Swap **used**.\n- `htop`: sort by RES (`M`), show swap per process by adding the SWAP column.\n- `smem -s swap -r` lists per-process swap.\n- Windows: Task Manager → Performance → Memory (In use, Committed, Paged pool); Resource Monitor → Memory → Hard Faults/sec; `Get-Counter "\\Memory\\Pages/sec"`.\n- macOS: Activity Monitor’s Memory Pressure graph (green/yellow/red), `vm_stat`.',
      scene: {
        active: ['ram', 'disk'],
        tables: [
          {
            title: '$ free -h',
            cols: ['', 'total', 'used', 'avail'],
            rows: [
              ['Mem', '7.6Gi', '7.4Gi', '0.1Gi'],
              ['Swap', '4.0Gi', '3.7Gi', '0.3Gi'],
            ],
            hi: [0, 1],
          },
        ],
      },
    },
    {
      label: 'OOM killer',
      tag: 'technique',
      title: 'The OOM killer steps in',
      body:
        'What if RAM and swap both fill up completely? The Linux kernel has an emergency tool: the **OOM killer** (out-of-memory killer). It picks the program using the most memory and stops it, instantly. Here, the game gets killed. That is harsh, but it saves the rest of the computer.',
      analogy: 'When the table is about to collapse, the teacher sends the kid with the biggest pile of books out of the room, so the others can carry on.',
      deeper:
        'When reclaim fails, Linux invokes the **OOM killer**. It scores each process (`/proc/<pid>/oom_score`, mainly by RSS + swap) adjusted by `oom_score_adj` (−1000 = never kill, +1000 = kill first), then sends `SIGKILL`.\n\nYou see it in `dmesg` or `journalctl -k` as “Out of memory: Killed process 1234 (game)”. In containers, exceeding a cgroup `memory.max` triggers a cgroup-local OOM kill (Kubernetes shows `OOMKilled`, exit code 137). `systemd-oomd` and `earlyoom` act earlier using PSI. Windows instead fails allocations when the commit limit is hit.',
      callout: { kind: 'warn', text: 'If a program vanishes with no error message, check `dmesg` for “Out of memory: Killed process”.' },
      scene: {
        active: ['kernel', 'p2'],
        hot: ['kernel-ram', 'p2-ram'],
        packets: [{ path: ['kernel', 'ram', 'p2'], label: 'SIGKILL', tone: 'bad' }],
        notes: [{ at: 'p2', text: 'Killed by\nOOM killer', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Fixes',
      tag: 'technique',
      title: 'How to fix thrashing',
      body:
        'The cure is simple: make the working sets fit. Close programs you don’t need. Fewer browser tabs help a lot. Add more RAM if you can. On servers, give each program a **memory limit** so one greedy program can’t starve the others. Once everything fits, the swapping stops.',
      analogy: 'Send one kid to another table, or get a bigger table. Once everyone’s books fit, homework gets done again.',
      deeper:
        '- **Reduce load**: fewer concurrent processes; the OS-level version is *load control* (swap out whole processes).\n- **Add RAM**, or compressed RAM: zram/zswap on Linux, which Windows and macOS do by default.\n- **Limit memory**: cgroups v2 `memory.max`/`memory.high`, `docker run --memory=2g`, Kubernetes `resources.limits.memory`, JVM `-Xmx`.\n- **Shrink the working set**: fix leaks, use streaming instead of loading whole files, tune caches.\n- Tune `vm.swappiness` (default 60) to prefer dropping cache over swapping, or the reverse.',
      scene: {
        active: ['ram'],
        dim: ['p3'],
        hot: ['p1-ram', 'p2-ram'],
        notes: [{ at: 'ram', text: 'Now: 7 GB of 8 GB\nit fits!', tone: 'ok', pos: 'top' }],
      },
      metrics: { 'CPU busy': '60%', 'Disk busy': '3%' },
    },
    {
      label: 'Swappiness',
      tag: 'tradeoff',
      title: 'How eager should the OS be to swap?',
      body:
        'Linux has a dial called **swappiness**, from 0 to 200. A low number tells the OS: “avoid swapping, throw away cached files instead”. A high number says: “swap quiet pages out early, keep the cache”. Neither is always right. Desktops and databases often prefer a lower value.',
      analogy: 'It’s like deciding whether to clear old drawings off the table first, or put whole books away first. Each choice suits different homework.',
      deeper:
        '`vm.swappiness` (0–200, default 60) sets the relative cost of reclaiming anonymous pages (swap) versus file-backed page cache. Check with `sysctl vm.swappiness`; set with `sysctl -w vm.swappiness=10` and persist it in `/etc/sysctl.d/`.\n\nSwappiness does not stop thrashing when working sets truly exceed RAM; it only shifts *which* pages get evicted. Having some swap is still recommended, so idle pages can leave RAM and free it for useful cache.',
      scene: {
        active: ['kernel', 'disk'],
        hot: ['kernel-disk'],
        tables: [
          {
            title: 'vm.swappiness',
            cols: ['Value', 'Behaviour'],
            rows: [
              ['10', 'swap reluctantly'],
              ['60', 'default balance'],
              ['100+', 'swap eagerly'],
            ],
            hi: [1],
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Thrashing: so much swapping that no real work gets done.\n- It happens when working sets add up to more than RAM.\n- Signs: busy disk, idle CPU, frozen screen.\n- Check with `vmstat 1`, `free -h` or Task Manager.\n- The OOM killer stops a big program when memory runs out.\n- Fix it: close programs, add RAM, set memory limits.',
      deeper:
        '- Thrashing = fault rate so high that throughput collapses; the cause is Σ working sets > physical frames.\n- Diagnose: `vmstat` si/so and wa, `/proc/pressure/memory`, major faults, `iostat` on the swap device.\n- Linux OOM killer: `oom_score`/`oom_score_adj`, `SIGKILL`, logged in `dmesg`; cgroup OOM in containers (exit 137).\n- Remedies: load control, more RAM/zram, cgroup limits, smaller working sets, `vm.swappiness` tuning.',
      scene: { active: ['p1', 'p2', 'p3', 'ram', 'disk', 'cpu', 'kernel'] },
    },
  ],
  devNotes: [
    'Always set memory limits in containers; with no limit, one leaking pod can push the whole node into thrashing or a node-wide OOM.',
    'Exit code **137** (128 + 9) means SIGKILL, usually an OOM kill; check `kubectl describe pod` for `OOMKilled` or `dmesg` on the host.',
    'Size the JVM heap (`-Xmx`) below the container limit, leaving room for metaspace, thread stacks and native buffers; otherwise the kernel kills the JVM before the GC complains.',
    'Use PSI (`/proc/pressure/memory`) or `systemd-oomd` for early warning; by the time the kernel OOM killer runs, users have often suffered minutes of stalls.',
    'Protect critical daemons with `oom_score_adj=-1000` (or `OOMScoreAdjust=` in a systemd unit), but sparingly, or the killer has nothing left to choose.',
  ],
  interview: [
    {
      q: 'What is thrashing and how do you detect it?',
      a: 'Thrashing is when the combined working sets exceed physical memory, so processes constantly evict each other’s pages and the system spends its time servicing major faults. Detect it by sustained swap in **and** out (`vmstat` si/so), high I/O wait with low user CPU, many tasks in D state, high major-fault rates and memory PSI. Fix it by reducing load, adding memory or setting limits.',
    },
    {
      q: 'How does the Linux OOM killer choose a victim?',
      a: 'It computes a badness score per process, mainly its memory footprint (RSS, swap and page tables) as a share of available memory, then adds `oom_score_adj` (−1000 to +1000). The highest score gets SIGKILL. In a cgroup with `memory.max`, the OOM is scoped to that cgroup. Results are logged in the kernel log with a memory dump.',
    },
    {
      q: 'What is a working set and why does it matter?',
      a: 'The working set is the set of pages a process has referenced in a recent window of time. Thanks to locality it is usually far smaller than the full address space. If each running process’s working set fits in RAM, page faults are rare. Working-set-based schedulers admit or suspend processes so the total fits, preventing thrashing.',
    },
  ],
  pitfalls: [
    'Adding CPU cores to fix a slow, swapping server; the bottleneck is memory and the disk, not compute.',
    'Disabling swap entirely “for performance”: idle pages can no longer leave RAM, so you hit the OOM killer sooner.',
    'Treating any non-zero swap usage as a problem; swap *used* is fine, swap *activity* (si/so) is what matters.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'os-vm',
  num: 7,
  title: 'Virtual Memory',
  blurb: 'How the OS gives every program a huge private memory by moving pages between RAM and disk, and what happens when that trick is pushed too far.',
  lessons: [virtualMemory, pageFaults, pageReplacement, thrashing],
  quiz: [
    {
      q: 'What does the present (valid) bit in a page table entry tell the CPU?',
      options: [
        'Whether the page may be written to',
        'Whether the page is currently in RAM',
        'Whether the page belongs to the kernel',
        'Whether the page was recently copied to disk',
      ],
      answer: 1,
      explain: 'Present = 1 means the page is in a RAM frame. Present = 0 makes the MMU raise a page fault so the OS can deal with it.',
    },
    {
      q: 'A program uses the pages 1, 2, 3, 1, 4, 2 in that order. It has 3 empty frames and uses LRU. How many page faults happen?',
      options: ['3', '4', '5', '6'],
      answer: 2,
      explain: '1, 2 and 3 fault (empty frames), 1 is a hit, 4 faults and evicts 2 (least recently used), then 2 faults again. That is 5 faults.',
    },
    {
      q: 'After a page fault has been handled, what does the process do?',
      options: [
        'It restarts from the beginning of the program',
        'It skips the instruction that faulted',
        'It runs the same instruction again, which now succeeds',
        'It receives a signal and must handle the error itself',
      ],
      answer: 2,
      explain: 'The saved instruction pointer still points at the faulting instruction, so it is re-executed. The fault is invisible to the program apart from the delay.',
    },
    {
      q: 'Which page replacement algorithm can suffer from Belady’s anomaly?',
      options: ['FIFO', 'LRU', 'Optimal', 'None of them'],
      answer: 0,
      explain: 'FIFO can get more faults with more frames. LRU and Optimal are stack algorithms, so adding frames never increases their faults.',
    },
    {
      q: 'Your server feels frozen. `top` shows CPU 5% user, 70% I/O wait, and `vmstat` shows large si and so numbers every second. What is the most likely cause?',
      options: [
        'The CPU is too slow',
        'A network outage',
        'The disk is full',
        'Thrashing: the working sets do not fit in RAM',
      ],
      answer: 3,
      explain: 'Constant swap-in and swap-out with a mostly idle CPU is the signature of thrashing. More RAM, fewer processes or memory limits fix it.',
    },
    {
      q: 'Which of these is a minor page fault?',
      options: [
        'Reading a page back from the swap file',
        'Touching a shared library page that another process already loaded',
        'Reading a file page from an HDD for the first time',
        'Writing to a read-only code page',
      ],
      answer: 1,
      explain: 'The library page is already in RAM, so the kernel only needs to map it: no disk I/O. Writing to read-only code is a protection error (SIGSEGV), not a minor fault.',
    },
    {
      q: 'A container keeps disappearing with exit code 137 and no error in its logs. What should you check first?',
      options: [
        'Whether it was killed for exceeding its memory limit (OOM)',
        'Whether its disk quota is full',
        'Whether its CPU limit is too low',
        'Whether DNS is resolving correctly',
      ],
      answer: 0,
      explain: '137 = 128 + 9, which means SIGKILL, usually from the OOM killer. Check `kubectl describe pod` for OOMKilled or `dmesg` on the host.',
    },
  ],
  terms: {
    RAM: { full: 'Random Access Memory', desc: 'The computer’s fast, temporary working memory; it is wiped when the power goes off.' },
    MMU: { full: 'Memory Management Unit', desc: 'Hardware in the CPU that translates virtual addresses to physical addresses using page tables.' },
    TLB: { full: 'Translation Lookaside Buffer', desc: 'A small, fast cache in the CPU of recent virtual-to-physical page translations.' },
    PTE: { full: 'Page Table Entry', desc: 'One row of a page table: a frame number plus flags such as present, writable and dirty.' },
    FIFO: { full: 'First In, First Out', desc: 'A queue order where the oldest item leaves first; also a simple page replacement policy.' },
    LRU: { full: 'Least Recently Used', desc: 'A replacement policy that evicts the item unused for the longest time.' },
    OPT: { full: 'Optimal page replacement', desc: 'Bélády’s algorithm: evict the page used furthest in the future. The theoretical best, used as a benchmark.' },
    OOM: { full: 'Out Of Memory', desc: 'The state where RAM and swap are exhausted; Linux then runs the OOM killer.' },
    SSD: { full: 'Solid-State Drive', desc: 'Storage built from flash memory chips, with no moving parts.' },
    HDD: { full: 'Hard Disk Drive', desc: 'Storage that keeps data on spinning magnetic platters read by a moving head.' },
    NVMe: { full: 'Non-Volatile Memory Express', desc: 'A fast protocol for SSDs connected directly over PCIe.' },
    PSI: { full: 'Pressure Stall Information', desc: 'Linux metrics in /proc/pressure showing how much time tasks wait for CPU, memory or I/O.' },
    RSS: { full: 'Resident Set Size', desc: 'How much of a process’s memory is actually in RAM right now.' },
    VMA: { full: 'Virtual Memory Area', desc: 'A Linux kernel record describing one mapped region of a process’s address space.' },
    PID: { full: 'Process ID', desc: 'The number the OS uses to identify a running process.' },
  },
};

export default chapter;
