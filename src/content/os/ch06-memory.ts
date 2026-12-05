import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Memory hierarchy (stack) ───────────────────────── */
const memoryHierarchy: Lesson = {
  id: 'os-memory-hierarchy',
  title: 'The Memory Hierarchy',
  minutes: 9,
  level: 'Beginner',
  summary: 'Computers keep data in layers, from tiny super-fast registers to huge slow disks, and use clever guessing to keep the right data close.',
  bigIdea: 'The memory hierarchy is like where you keep your things: what you’re using is in your hands, the rest on your desk, in your backpack, in your locker, and finally at home.',
  learn: [
    'The layers: registers, caches, RAM, SSD and hard disk',
    'Why faster memory is smaller and more expensive',
    'How big the speed gaps really are',
    'Locality: why recently used and nearby data matters',
    'How caches move data in small chunks called lines',
  ],
  visual: {
    type: 'stack',
    layers: [
      { name: 'Registers', sub: '~1 KB · under 1 ns', tone: 'ok', info: 'Inside the CPU core itself: a few dozen named slots like rax, rbx.' },
      { name: 'Level-1 cache', sub: '32–64 KB per core · ~1 ns', tone: 'ok', info: 'Split into instruction and data caches, built from SRAM.' },
      { name: 'Level-2 cache', sub: '1–3 MB per core · ~4 ns', tone: 'res', info: 'Bigger, a bit slower, still private to each core on most chips.' },
      { name: 'Level-3 cache', sub: '16–128 MB shared · ~12 ns', tone: 'res', info: 'The last-level cache, shared by all cores on the chip.' },
      { name: 'Main memory (RAM)', sub: '8–128 GB · ~80–100 ns', tone: 'data', info: 'DRAM sticks on the motherboard. Lost when power goes off.' },
      { name: 'SSD', sub: '0.5–4 TB · ~50–100 µs', tone: 'req', info: 'Flash storage over NVMe. Keeps data without power.' },
      { name: 'Hard disk (HDD)', sub: '2–24 TB · ~5–10 ms', tone: 'bad', info: 'Spinning platters and a moving arm; cheapest per GB, slowest.' },
    ],
    compare: {
      title: 'If 1 ns took 1 second',
      leftTitle: 'Real speed',
      layers: [
        { name: 'under 1 second', spans: 1, tone: 'ok' },
        { name: '1 second', spans: 1, tone: 'ok' },
        { name: '4 seconds', spans: 1, tone: 'res' },
        { name: '12 seconds', spans: 1, tone: 'res' },
        { name: 'about 1.5 minutes', spans: 1, tone: 'data' },
        { name: 'about 1 day', spans: 1, tone: 'req' },
        { name: 'about 4 months', spans: 1, tone: 'bad' },
      ],
    },
  },
  steps: [
    {
      label: 'Too slow',
      tag: 'problem',
      title: 'The CPU is hungry and memory is slow',
      body:
        'The **CPU** (the brain of the computer) can do billions of tiny jobs every second. But to work, it needs data. Fetching data from main memory takes about 100 times longer than one job. If the CPU had to wait every time, it would spend most of its life just waiting.',
      analogy: 'Imagine doing homework where every time you need a pencil, you have to walk home to fetch it. You’d spend all day walking, not writing.',
      deeper:
        'A modern core retires several instructions per cycle at 3–5 GHz (a cycle is ~0.2–0.3 ns). A DRAM access costs ~80–100 ns, i.e. **300+ cycles**. This gap, the **memory wall**, grew for decades because CPU speed improved much faster than DRAM latency. The answer is a **hierarchy**: small, fast storage near the core that holds the data most likely to be used next.',
      scene: { active: [4], flow: 'up' },
    },
    {
      label: 'Registers',
      tag: 'concept',
      title: 'Registers: right in the CPU’s hands',
      body:
        'At the very top are **registers**. They are tiny storage slots built right inside the CPU. There are only a few dozen of them, each holding one number. They are the fastest memory there is. The CPU does all its adding and comparing using registers.',
      analogy: 'Registers are like the pencil and eraser already in your hands. No reaching, no walking, just use them.',
      deeper:
        'x86-64 has 16 general-purpose 64-bit registers (`rax`…`r15`; 32 with APX), plus vector registers (`xmm`/`ymm`/`zmm`, up to 512 bits with AVX-512); ARM64 has 31 general-purpose registers. They are read in **0 to 1 cycles**. The compiler’s **register allocator** decides which variables live in registers; when there are too many, it “spills” them to the stack in memory.',
      scene: { active: [0] },
    },
    {
      label: 'Caches',
      tag: 'concept',
      title: 'Caches: a desk next to the CPU',
      body:
        'Next come the **caches**: small, very fast memories on the CPU chip. They keep copies of data you used recently. Level 1 is the tiniest and quickest. Level 2 is bigger. Level 3 is bigger again and shared by all the cores. If the data is in a cache, that’s a **hit**. If not, it’s a **miss**.',
      analogy: 'The caches are like your desk, your backpack and your locker. The closer one is smaller, but you reach it faster.',
      deeper:
        'Caches are built from **SRAM** (6 transistors per bit, fast but large and costly). The level-1 cache is split into instruction and data halves of 32–64 KB each, ~4–5 cycles. Level 2 is 1–3 MB per core, ~12–15 cycles. The shared last-level cache is tens of MB (AMD 3D V-Cache reaches 96+ MB), ~40–50 cycles. Hardware manages them automatically; programs don’t see them directly. Check sizes with `lscpu` or `getconf -a | grep CACHE`.',
      callout: { kind: 'key', text: 'A cache is a small, fast copy of data you’re likely to need again soon.' },
      scene: { active: [1, 2, 3] },
    },
    {
      label: 'RAM',
      tag: 'concept',
      title: 'RAM: the big working space',
      body:
        '**RAM** (random-access memory) is the main memory where running programs and their data live. It is much bigger than the caches, often 16 GB, but slower. It also forgets everything when the power goes off. That’s why you must save your work to the disk.',
      analogy: 'RAM is like your whole classroom. Everything you need today is there, but you have to walk over to get it.',
      deeper:
        'Main memory is **DRAM**: one transistor and one capacitor per bit, dense and cheap, but the charge leaks and must be **refreshed** every ~64 ms, and access needs row activation. DDR5 offers ~50–70 GB/s per channel-pair with ~80–100 ns latency. On multi-socket servers, **NUMA** makes memory attached to another socket slower still. Check usage with `free -h`, `vmstat 1` or Task Manager → Performance → Memory.',
      scene: { active: [4] },
    },
    {
      label: 'Storage',
      tag: 'concept',
      title: 'SSDs and hard disks: the storeroom',
      body:
        'At the bottom is **storage**: an **SSD** (fast flash chips) or an **HDD** (spinning disks with a moving arm). Storage is huge and cheap, and it remembers things even without power. But it is very slow compared with RAM. Programs and files live here when they’re not being used.',
      analogy: 'Storage is like your house. Everything you own is there, safe, even over the holidays. But going home to fetch something takes ages.',
      deeper:
        'An NVMe SSD reads a 4 KiB block in ~50–100 µs (about 1,000× slower than DRAM) and streams several GB/s. A 7,200 RPM hard disk needs ~5–10 ms for a seek plus rotation, about 100,000× slower than DRAM, though sequential reads reach ~250 MB/s. The OS hides this with the **page cache**: recently read file data is kept in spare RAM (the “buff/cache” column in `free -h`).',
      scene: { active: [5, 6] },
    },
    {
      label: 'Trade-off',
      tag: 'tradeoff',
      title: 'Fast, big, cheap: pick two',
      body:
        'Why not make all memory super fast? Because fast memory is **expensive** and takes lots of space on the chip. So the faster a layer is, the smaller it is. Going down the stack, each layer is slower, but bigger and cheaper. The trick is to keep the right data near the top.',
      analogy: 'Your desk is small but handy. Your house is huge but far away. You can’t fit your whole house on your desk, so you choose what to keep close.',
      deeper:
        'Rough cost per GB in 2026: SRAM is only sold inside CPUs (it consumes a large share of the die area), DRAM is a few dollars per GB, NVMe flash is cents per GB, and HDD is about a cent per GB. Each level acts as a **cache for the level below**: CPU caches cache RAM, RAM (page cache) caches disk, and the disk may cache the network. The design goal is the speed of the top at the cost per byte of the bottom.',
      callout: { kind: 'tip', text: 'Every layer acts as a helper for the layer below it. That idea, caching, is used all over computing.' },
      scene: { active: [0, 1, 2, 3, 4, 5, 6], flow: 'down' },
    },
    {
      label: 'Scale',
      tag: 'example',
      title: 'How big are the gaps, really?',
      body:
        'Let’s stretch time so one billionth of a second becomes **one second**. A register is instant. A cache takes a few seconds. RAM takes about a minute and a half. An SSD takes about a day. A hard disk takes about **four months**! Now you can see why the CPU hates waiting for the disk.',
      analogy: 'It’s like asking a friend a question. Some answer straight away, some after lunch, and the hard disk sends a postcard that arrives next term.',
      deeper:
        'These are the famous “latency numbers every programmer should know” (Jeff Dean / Peter Norvig), updated: register <1 ns, level-1 hit ~1 ns, level-2 ~4 ns, last-level cache ~12 ns, DRAM ~100 ns, NVMe read ~80 µs, HDD seek ~5–10 ms, same-region network round trip ~0.5 ms, cross-continent ~150 ms. A single cache miss to DRAM costs as much time as hundreds of arithmetic instructions.',
      scene: { active: [4, 5, 6], showCompare: true },
    },
    {
      label: 'Time',
      tag: 'concept',
      title: 'Locality in time: you’ll use it again',
      body:
        'Caches work because programs are predictable. If you used something a moment ago, you’ll probably use it again soon. This is **temporal locality** (“time-closeness”). Think of a loop counter: it’s used on every turn of the loop. So the cache keeps recently used data close by.',
      analogy: 'If you just used the glue stick, you leave it on your desk instead of putting it back in your locker. You’ll need it again in a minute.',
      deeper:
        '**Temporal locality**: recently accessed data is likely to be accessed again. Loop variables, hot functions and frequently used objects stay resident. Caches evict using approximations of **LRU** (pseudo-LRU, RRIP), keeping recently used lines and dropping cold ones. Working sets bigger than the cache cause **thrashing**: the hit rate collapses and performance falls off a cliff.',
      scene: { active: [1], flow: 'up' },
    },
    {
      label: 'Space',
      tag: 'technique',
      title: 'Locality in space: neighbours come too',
      body:
        'Programs also use things that sit **next to each other**, like going through a list from start to end. This is **spatial locality** (“space-closeness”). So the cache never fetches just one number. It grabs a chunk of 64 bytes called a **cache line**. Reading item 0 brings items 1 to 15 along for free.',
      analogy: 'When you take one book out of the library for a project, you grab the books next to it on the shelf too. You’ll probably want them.',
      deeper:
        'Data moves between memory and cache in **cache lines**, 64 bytes on x86 and most ARM cores (128 B on Apple M-series). Hardware **prefetchers** detect sequential or strided patterns and fetch ahead. That is why iterating an array row by row in C (row-major) is many times faster than column by column, and why arrays of structs vs structs of arrays matters. Measure misses with `perf stat -e cache-misses ./app`.',
      callout: { kind: 'tip', text: 'Going through data in order, start to end, is much faster than jumping around randomly.' },
      scene: { active: [1, 4], flow: 'up', packet: [{ label: '64-byte cache line', tone: 'ctrl' }, { label: 'arr[0] … arr[15]', tone: 'data' }] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Memory comes in layers: registers, caches, RAM, SSD, hard disk.\n- Higher layers are faster but smaller and pricier.\n- The gaps are huge: RAM is about 100 times slower than a register.\n- Caches work because of **locality**: reuse and neighbours.\n- Data moves in 64-byte **cache lines**.',
      deeper:
        '- Hierarchy: registers → level-1/2/3 SRAM caches → DRAM → NVMe SSD → HDD.\n- Each level caches the one below; hit rate decides effective speed.\n- Temporal and spatial locality make caching work; prefetchers exploit patterns.\n- Write cache-friendly code: sequential access, compact data, small working sets. Inspect with `lscpu`, `free -h`, `vmstat`, `perf stat`.',
      scene: { active: [] },
    },
  ],
  devNotes: [
    'Iterate arrays in memory order; nested loops over a 2-D C array should vary the last index fastest.',
    'Prefer contiguous containers (`std::vector`, arrays, `ArrayList`) over linked lists for hot paths; pointer-chasing defeats the cache and prefetcher.',
    'Watch for **false sharing**: two threads writing different variables on the same 64-byte line slow each other down. Pad or align hot per-thread counters.',
    'Use `perf stat -e cache-references,cache-misses` (Linux) or Intel VTune / AMD uProf to measure cache behaviour before optimising.',
  ],
  interview: [
    {
      q: 'Explain the memory hierarchy and why it exists.',
      a: 'Fast memory (SRAM) is expensive and power-hungry, while cheap dense memory (DRAM, flash, disk) is slow. So systems stack small fast levels (registers, level-1/2/3 caches) above large slow ones (RAM, SSD, HDD). Each level caches the one below. Thanks to locality, most accesses hit the fast levels, giving near-register speed at near-disk cost per byte.',
    },
    {
      q: 'What are temporal and spatial locality? Give a code example.',
      a: '**Temporal locality**: data used recently is reused soon, e.g. a loop counter or an accumulator `sum`. **Spatial locality**: data near recently used data is used soon, e.g. `for (i = 0; i < n; i++) sum += a[i];` walking an array. Caches exploit the first by keeping recent lines and the second by loading whole 64-byte lines and prefetching.',
    },
    {
      q: 'What is false sharing?',
      a: 'Two threads on different cores write to different variables that happen to share a cache line. The coherence protocol (MESI) bounces the line between cores on each write, so they slow each other down despite sharing no data. Fix by padding/aligning per-thread data to 64 bytes (e.g. `alignas(64)`, Java `@Contended`).',
    },
  ],
  pitfalls: [
    'Thinking RAM speed is uniform; a cache hit and a DRAM miss differ by ~100×.',
    'Benchmarking with tiny data sets that fit in cache, then being surprised in production.',
    'Confusing storage (SSD/HDD, persistent) with memory (RAM, volatile) when people say “memory”.',
  ],
};

/* ───────────────────────── Lesson: Address spaces (topology with zones) ───────────────────────── */
const asZones = [
  { label: 'What programs see', x: 40, y: 40, w: 140, h: 380, tone: 'req' as const },
  { label: 'Real RAM', x: 590, y: 40, w: 150, h: 380, tone: 'data' as const },
];
const chipZone = { label: 'CPU chip (hardware)', x: 225, y: 150, w: 310, h: 140, tone: 'ctrl' as const };

const addressSpaces: Lesson = {
  id: 'os-address-spaces',
  title: 'Address Spaces & the MMU',
  minutes: 10,
  level: 'Beginner',
  summary: 'Every program thinks it has the computer’s memory all to itself. The MMU quietly translates its make-believe addresses into real ones and keeps programs apart.',
  bigIdea: 'Address spaces are like hotel room numbers: every guest says “take this to my room 12”, and the front desk knows which real room in the building that is.',
  learn: [
    'The difference between logical and physical addresses',
    'Why every process seems to have its own memory',
    'How base and limit registers move and fence a program',
    'What the MMU does on every memory access',
    'How this keeps programs and the kernel safe from each other',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pA', kind: 'process', x: 110, y: 110, label: 'Process A', sub: 'sees 0 – 999', info: 'Thinks its memory starts at address 0.' },
      { id: 'pB', kind: 'process', x: 110, y: 330, label: 'Process B', sub: 'sees 0 – 999', info: 'Also thinks its memory starts at address 0.' },
      { id: 'cpu', kind: 'cpu', x: 300, y: 220, label: 'CPU', info: 'Runs instructions that use logical addresses.' },
      { id: 'mmu', kind: 'cpu', x: 460, y: 220, label: 'MMU', sub: 'base + limit', info: 'Memory Management Unit: hardware that checks and translates every address.' },
      { id: 'ramA', kind: 'ram', x: 665, y: 100, label: 'A’s memory', sub: 'real 3000 – 3999', info: 'Where Process A really lives in RAM.' },
      { id: 'ramK', kind: 'kernel', x: 665, y: 220, label: 'Kernel memory', sub: 'off-limits', info: 'Only the kernel may touch this.' },
      { id: 'ramB', kind: 'ram', x: 665, y: 340, label: 'B’s memory', sub: 'real 7000 – 7999', info: 'Where Process B really lives in RAM.' },
    ],
    links: [
      { from: 'pA', to: 'cpu' },
      { from: 'pB', to: 'cpu' },
      { from: 'cpu', to: 'mmu', label: 'logical' },
      { from: 'mmu', to: 'ramA', label: 'physical' },
      { from: 'mmu', to: 'ramK' },
      { from: 'mmu', to: 'ramB' },
    ],
  },
  steps: [
    {
      label: 'Clash',
      tag: 'problem',
      title: 'Two programs, one address',
      body:
        'Every spot in memory has a number, called an **address**. Program A wants to save its score at address 200. Program B also wants to use address 200 for its own thing. If they both used the real address 200, they would overwrite each other. Chaos! We need a way to keep them apart.',
      analogy: 'Imagine two hotel guests who both say “put my bags in room 12”. If there were only one room 12, their bags would get mixed up.',
      deeper:
        'Early systems ran one program at a time at a fixed location. With **multiprogramming**, several programs share RAM, and a compiled program can’t know where it will be loaded. Hard-coding physical addresses would cause **collisions** and let any bug, or any malicious program, scribble over others and the OS. The solution is **address translation**: programs use addresses in their own space, and hardware maps them.',
      scene: {
        zones: asZones,
        active: ['pA', 'pB'],
        notes: [
          { at: 'pA', text: 'Save at 200!', tone: 'req', pos: 'right' },
          { at: 'pB', text: 'Also 200!', tone: 'bad', pos: 'right' },
        ],
      },
    },
    {
      label: 'Two kinds',
      tag: 'concept',
      title: 'Pretend addresses and real addresses',
      body:
        'So there are two kinds of address. A **logical address** (or virtual address) is the pretend number a program uses. A **physical address** is the real spot in RAM. Program A says “200”. The computer secretly turns that into the real address 3200. Program A never knows.',
      analogy: 'It’s like a guest saying “room 12” meaning their own room. The front desk knows guest A’s room 12 is really room 312 in the building.',
      deeper:
        'The CPU generates **logical (virtual) addresses**; the memory bus sees **physical addresses**. The mapping happens at run time on every load, store and instruction fetch. On Linux you can see a process’s virtual layout with `cat /proc/<pid>/maps` or `pmap <pid>`; a user process never sees physical addresses (since Linux 4.0, `/proc/<pid>/pagemap` hides them from non-root).',
      callout: { kind: 'key', text: 'Logical address = what the program thinks. Physical address = where it really is in RAM.' },
      scene: {
        zones: asZones,
        hot: ['pA-cpu', 'cpu-mmu', 'mmu-ramA'],
        packets: [
          { path: ['pA', 'cpu', 'mmu'], label: 'logical 200', tone: 'req' },
          { path: ['mmu', 'ramA'], label: 'physical 3200', tone: 'res', delay: 2.3 },
        ],
      },
    },
    {
      label: 'Own space',
      tag: 'concept',
      title: 'Every program gets its own pretend memory',
      body:
        'Each program has its own **address space**: a full set of pretend addresses, starting at 0. A’s 200 and B’s 200 are different places, just like two guests’ “room 12”. Programs can be written as if they own the whole computer. The OS works out where they really go.',
      analogy: 'Every guest gets their own little numbered map of “my rooms”. Each map starts at room 1, but the real rooms are all over the hotel.',
      deeper:
        'An **address space** is the range of addresses a process can use. On 64-bit Linux, a process typically gets 128 TiB of user virtual space (47-bit; 56-bit with 5-level paging) whatever the RAM size. The same virtual address in two processes maps to different physical memory, except where they deliberately share (shared libraries, `mmap` shared mappings, shared memory segments).',
      scene: {
        zones: asZones,
        active: ['pA', 'pB', 'ramA', 'ramB'],
        hot: ['pA-cpu', 'pB-cpu'],
      },
    },
    {
      label: 'Base',
      tag: 'technique',
      title: 'The base register: just add a number',
      body:
        'The simplest trick uses a **base register** (a little number holder in the CPU). It stores where the program really starts in RAM. For program A that’s 3000. Every address A uses gets 3000 added to it. So 200 becomes 3200, and 0 becomes 3000. Easy!',
      analogy: 'The front desk knows guest A’s rooms start at room 300. So “my room 12” just means 300 + 12 = room 312.',
      deeper:
        'With **dynamic relocation**, `physical = base + logical`. The OS can load a program anywhere and just set the base register when it runs. Moving a program in memory only needs a copy and a new base. This scheme (base/bounds) was used on machines like the CDC 6600 and, in a richer form, in x86 segmentation, where each segment register selects a base.',
      scene: {
        zones: [...asZones, chipZone],
        active: ['mmu'],
        notes: [{ at: 'mmu', text: 'base = 3000\n200 + 3000 = 3200', tone: 'ctrl', pos: 'top' }],
        packets: [{ path: ['pA', 'cpu', 'mmu', 'ramA'], label: '200 → 3200', tone: 'req' }],
      },
    },
    {
      label: 'Limit',
      tag: 'technique',
      title: 'The limit register: a fence',
      body:
        'Adding a base is not enough. What if A asks for address 1500, past the end of its own space? A second number, the **limit register**, stores how big A’s space is: 1000. Before adding, the computer checks: is the address less than 1000? If yes, fine. If not, stop!',
      analogy: 'Guest A has rented 10 rooms. If they ask for “my room 15”, the front desk says “sorry, you only have 10 rooms”.',
      deeper:
        'Translation becomes: `if (logical >= limit) trap; else physical = base + logical`. The check happens in hardware in parallel with the add, so it costs nothing extra. Only the kernel, in **privileged mode**, may change base and limit; user code trying to do so causes a fault. That makes the fence trustworthy.',
      scene: {
        zones: [...asZones, chipZone],
        active: ['mmu'],
        notes: [{ at: 'mmu', text: 'limit = 1000\nIs 200 < 1000? Yes ✓', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Blocked',
      tag: 'example',
      title: 'Caught going out of bounds',
      body:
        'Now A asks for address 1500. The check fails, because 1500 is not less than 1000. The computer stops the access and tells the OS. Usually the OS ends the program with an error. On Linux you see **Segmentation fault**. B’s memory stays safe.',
      analogy: 'Guest A tries to walk into a room that isn’t theirs. The key card doesn’t work, an alarm rings, and security walks them out.',
      deeper:
        'An out-of-bounds access raises a hardware **exception**; the kernel handles it and, for a bad user access, sends **SIGSEGV** to the process (“Segmentation fault (core dumped)”). On Windows it is an **access violation** (`0xC0000005`). The same mechanism catches null-pointer dereferences, because page 0 is never mapped. Debug with `gdb`, `valgrind` or AddressSanitizer (`-fsanitize=address`).',
      callout: { kind: 'warn', text: 'A “segmentation fault” is the memory guard catching a program touching memory it doesn’t own.' },
      scene: {
        zones: [...asZones, chipZone],
        active: ['mmu'],
        dim: ['ramB'],
        packets: [{ path: ['pA', 'cpu', 'mmu'], label: 'addr 1500', tone: 'bad', lost: true }],
        notes: [{ at: 'mmu', text: '1500 ≥ 1000\nStop! Segfault', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'MMU',
      tag: 'concept',
      title: 'The MMU: a translator in the chip',
      body:
        'All this checking and adding is done by the **MMU** (memory management unit). It is a special piece of hardware inside the CPU chip. It works on **every single** memory access, billions of times a second. Because it’s hardware, it is super fast. The OS only sets it up.',
      analogy: 'The MMU is like a super-quick front-desk robot. It translates every room number instantly, so guests never notice the wait.',
      deeper:
        'Modern MMUs don’t use a single base/limit pair; they use **paging**, with per-process **page tables** pointed to by a register (`CR3` on x86, `TTBR0_EL1` on ARM64), plus a **TLB** cache. The OS builds the tables; the MMU walks them in hardware. Each page entry also carries permission bits (read, write, execute, user/kernel), enforcing W^X and protection. You will meet paging and the TLB in the next lessons.',
      scene: {
        zones: [...asZones, chipZone],
        active: ['cpu', 'mmu'],
        hot: ['cpu-mmu'],
        packets: [
          { path: ['cpu', 'mmu', 'ramA'], label: 'load', tone: 'req' },
          { path: ['cpu', 'mmu', 'ramB'], label: 'store', tone: 'data', delay: 0.8 },
        ],
      },
    },
    {
      label: 'Kernel',
      tag: 'concept',
      title: 'Keeping out of the kernel’s memory',
      body:
        'The **kernel** (the boss part of the OS) also lives in RAM. If a normal program could change kernel memory, it could take over the whole computer. So the CPU runs programs in **user mode**, and the MMU blocks them from kernel memory. Only code in **kernel mode** may touch it.',
      analogy: 'It’s like the hotel’s staff-only office. Guests can’t get in with their key cards, but staff can.',
      deeper:
        'Page entries carry a **user/supervisor bit**: user-mode code touching supervisor pages faults. To mitigate the **Meltdown** side-channel (2018), Linux added **KPTI**, keeping most kernel mappings out of user page tables entirely. CPUs also add **SMEP/SMAP** so even the kernel can’t accidentally execute or read user memory. Syscalls are the only legal doorway into kernel mode.',
      scene: {
        zones: [...asZones, chipZone],
        active: ['ramK'],
        packets: [{ path: ['pB', 'cpu', 'mmu', 'ramK'], label: 'poke kernel', tone: 'bad', lost: true }],
        notes: [{ at: 'ramK', text: 'Kernel only!', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'Switch',
      tag: 'example',
      title: 'Switching programs swaps the map',
      body:
        'When the OS switches from A to B, it changes the base and limit numbers. Now base is 7000. B says “200”, and the MMU turns it into 7200, inside B’s own memory. Same pretend address, different real place. Each program stays in its own bubble.',
      analogy: 'When a new guest walks up, the front desk pulls out that guest’s map. “Room 12” now leads to a completely different real room.',
      deeper:
        'On a **context switch** the kernel saves the old process’s state and loads the new one’s translation context: base/limit in old designs, or the page-table root (`CR3`) in modern ones. Switching address spaces can flush the TLB; tagging entries with **PCID/ASID** avoids that. Threads in the same process share one address space, so switching between them needs no change, which is part of why threads are cheaper.',
      callout: { kind: 'tip', text: 'Threads of the same program share one address space. Different programs get different ones.' },
      scene: {
        zones: [...asZones, chipZone],
        active: ['pB', 'ramB'],
        dim: ['pA', 'ramA'],
        packets: [{ path: ['pB', 'cpu', 'mmu', 'ramB'], label: '200 → 7200', tone: 'res' }],
        notes: [{ at: 'mmu', text: 'base = 7000\nlimit = 1000', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Programs use pretend **logical** addresses; RAM uses real **physical** ones.\n- Each program gets its own **address space**, starting at 0.\n- **Base** moves a program; **limit** fences it in.\n- The **MMU** checks and translates every access, in hardware.\n- Breaking the fence gives a **segmentation fault**.',
      deeper:
        '- Virtual → physical translation on every access, done by the MMU.\n- Base + limit = simplest relocation and protection; modern systems use paging with per-process page tables.\n- Only kernel mode can change translation state; user/supervisor bits protect the kernel.\n- Violations raise exceptions → SIGSEGV / access violation.\n- Inspect: `/proc/<pid>/maps`, `pmap`, VMMap on Windows.',
      scene: { zones: [...asZones, chipZone], active: ['pA', 'pB', 'mmu'] },
    },
  ],
  devNotes: [
    'Pointers you print (`%p`, `id()` in CPython) are virtual addresses; they are meaningless in another process.',
    'Inspect a process’s memory map with `cat /proc/<pid>/maps` or `pmap -x <pid>` (Linux), `vmmap` (macOS), or Sysinternals VMMap (Windows).',
    'Treat any segfault/access violation as a real bug; build with AddressSanitizer (`-fsanitize=address`) to pinpoint it.',
    'ASLR randomises where stacks, heaps and libraries land in your virtual space; don’t rely on fixed addresses.',
  ],
  interview: [
    {
      q: 'What is the difference between a logical and a physical address?',
      a: 'A **logical (virtual) address** is generated by the CPU while running a program and is relative to that process’s address space. A **physical address** is the actual location on the memory bus. The MMU translates logical to physical at run time, using base/limit registers in simple systems or page tables and a TLB in modern ones.',
    },
    {
      q: 'How do base and limit registers provide protection?',
      a: 'For every access, hardware checks `logical < limit`; if not, it traps to the kernel. Otherwise it computes `base + logical`. Because only privileged (kernel-mode) code can load these registers, a user process cannot widen its own window. The OS reloads them on each context switch, so each process is confined to its own region.',
    },
    {
      q: 'What happens when a program dereferences a NULL pointer on Linux?',
      a: 'Address 0 lies in a page that is deliberately unmapped (`vm.mmap_min_addr` keeps the low 64 KiB unmapped). The MMU finds no valid translation and raises a page fault. The kernel sees the address isn’t part of any mapping in the process, so it sends **SIGSEGV**, which by default terminates the process and may write a core dump.',
    },
  ],
  pitfalls: [
    'Thinking two processes with the same pointer value are looking at the same memory.',
    'Assuming “virtual memory” only means swapping to disk; its main job is translation and isolation.',
    'Believing a 64-bit process’s address space is limited by installed RAM.',
  ],
};

/* ───────────────────────── Lesson: Allocation & fragmentation (topology) ───────────────────────── */
const memRow = ['b1', 'h1', 'b2', 'h2', 'h3'];
const heapRow = ['stk', 'heap', 'gc'];

const allocation: Lesson = {
  id: 'os-allocation-fragmentation',
  title: 'Allocation & Fragmentation',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Finding room in memory for programs and data is like packing a shelf: choose a gap well, watch out for wasted bits, and clean up after yourself.',
  bigIdea: 'Memory allocation is like parking cars along one long street: you look for a gap that fits, small leftover gaps get wasted, and cars that never leave fill the street.',
  learn: [
    'Contiguous allocation and holes',
    'First fit, best fit and worst fit',
    'External vs internal fragmentation, and compaction',
    'The stack vs the heap, and `malloc` / `free`',
    'Memory leaks and garbage collection',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'req', kind: 'app', x: 400, y: 75, label: 'New program', sub: 'needs 2 KB', info: 'Wants one unbroken piece of memory.' },
      { id: 'b1', kind: 'process', x: 100, y: 230, label: 'P1', sub: '4 KB used' },
      { id: 'h1', kind: 'ram', x: 250, y: 230, label: 'Hole', sub: '5 KB free' },
      { id: 'b2', kind: 'process', x: 400, y: 230, label: 'P2', sub: '3 KB used' },
      { id: 'h2', kind: 'ram', x: 550, y: 230, label: 'Hole', sub: '2 KB free' },
      { id: 'h3', kind: 'ram', x: 700, y: 230, label: 'Hole', sub: '8 KB free' },
      { id: 'stk', kind: 'queue', x: 160, y: 360, label: 'Stack', sub: 'local variables', info: 'Grows and shrinks automatically with function calls.' },
      { id: 'heap', kind: 'ram', x: 400, y: 360, label: 'Heap', sub: 'malloc / new', info: 'Memory you ask for and give back yourself.' },
      { id: 'gc', kind: 'app', x: 640, y: 360, label: 'Garbage collector', sub: 'Java, C#, Go, JS', info: 'Finds heap objects nobody can reach and frees them.' },
    ],
    links: [
      { from: 'b1', to: 'h1' },
      { from: 'h1', to: 'b2' },
      { from: 'b2', to: 'h2' },
      { from: 'h2', to: 'h3' },
      { from: 'req', to: 'h1', dashed: true },
      { from: 'req', to: 'h2', dashed: true },
      { from: 'req', to: 'h3', dashed: true },
      { from: 'stk', to: 'heap', label: 'pointer' },
      { from: 'gc', to: 'heap', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Gaps',
      tag: 'problem',
      title: 'Where does the new program fit?',
      body:
        'Picture memory as one long strip. Some parts are used by programs. The free gaps between them are called **holes**. A new program needs 2 KB in **one unbroken piece**. That’s called **contiguous allocation** (all in one row). There are three holes: 5 KB, 2 KB and 8 KB. Which one should it get?',
      analogy: 'Imagine parking on a long street. Some cars are parked, with gaps between them. Your car needs one gap long enough. Which gap should you choose?',
      deeper:
        'In **contiguous allocation** each process (or each heap block) occupies a single range `[start, start+size)`. The allocator keeps a **free list** of holes. As blocks are allocated and freed, holes of many sizes appear. Choosing a hole is a **placement policy**. The same problem appears in OS partition allocation, `malloc` inside a process, GPU memory pools and disk extent allocation.',
      scene: {
        hide: heapRow,
        active: ['req'],
        notes: [{ at: 'req', text: 'Where do\nI fit?', tone: 'req', pos: 'right' }],
      },
    },
    {
      label: 'First fit',
      tag: 'technique',
      title: 'First fit: take the first gap that works',
      body:
        '**First fit** walks along memory from the start. It takes the first hole that is big enough. Here, the first hole is 5 KB, which fits 2 KB. So the program goes there, leaving a 3 KB hole behind. First fit is quick, because it stops searching early.',
      analogy: 'You drive down the street and park in the first gap your car fits into. No fuss, no driving to the end of the road.',
      deeper:
        '**First fit** scans the free list and stops at the first hole with `size >= request`, splitting it. It is fast and works well in practice, but small leftovers pile up near the start. **Next fit** resumes the scan from where the last one ended, spreading allocations, though studies show it often fragments more. Many allocators combine first fit with **segregated free lists** (one list per size class) to make the search O(1).',
      scene: {
        hide: heapRow,
        active: ['h1'],
        hot: ['req-h1'],
        packets: [{ path: ['req', 'h1'], label: 'first fit', tone: 'ok' }],
        notes: [{ at: 'h1', text: '5 KB → 2 KB used\n3 KB left over', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Best / worst',
      tag: 'tradeoff',
      title: 'Best fit and worst fit',
      body:
        '**Best fit** looks at every hole and picks the **smallest** one that fits. Here, the 2 KB hole fits exactly, with nothing wasted. **Worst fit** picks the **biggest** hole, the 8 KB one, hoping the leftover 6 KB is still useful. Both must check every hole, so they are slower than first fit.',
      analogy: 'Best fit is squeezing into the tightest gap that fits your car. Worst fit is parking in the longest gap, so another car can still fit behind you.',
      deeper:
        '**Best fit** minimises the leftover but tends to create many tiny, useless slivers. **Worst fit** leaves large remainders but quickly destroys big holes needed by large requests. Simulations (Knuth; Johnstone and Wilson 1998) found first fit and best fit perform similarly and both beat worst fit. Best fit is efficient with a size-ordered tree (as in glibc’s large bins and dlmalloc).',
      callout: { kind: 'key', text: 'First fit = first gap that fits. Best fit = smallest gap that fits. Worst fit = biggest gap.' },
      scene: {
        hide: heapRow,
        active: ['h2', 'h3'],
        hot: ['req-h2', 'req-h3'],
        packets: [
          { path: ['req', 'h2'], label: 'best fit', tone: 'ok' },
          { path: ['req', 'h3'], label: 'worst fit', tone: 'ctrl', delay: 1.3 },
        ],
      },
    },
    {
      label: 'External',
      tag: 'problem',
      title: 'External fragmentation: lots of space, no room',
      body:
        'Now a bigger program needs 10 KB. Add up the holes: 5 + 2 + 8 = 15 KB free. That’s plenty! But no **single** hole is 10 KB. The free space is broken into pieces scattered between programs. This is **external fragmentation**: free memory exists, but it’s split up outside the used blocks.',
      analogy: 'There’s 15 metres of free kerb in total, but in three separate gaps. Your 10-metre bus can’t park in any of them.',
      deeper:
        '**External fragmentation** is free memory that is unusable because it is not contiguous. Knuth’s **fifty-percent rule** says that with first fit, at steady state, the number of holes is about half the number of allocated blocks, so up to a third of memory can be lost. Paging (next lesson) removes external fragmentation for physical memory by allocating in fixed-size frames.',
      scene: {
        hide: heapRow,
        active: ['h1', 'h2', 'h3'],
        dim: ['b1', 'b2'],
        notes: [{ at: 'req', text: 'Need 10 KB:\nno hole is big enough', tone: 'bad', pos: 'right' }],
        tables: [
          {
            title: 'Free holes',
            cols: ['Hole', 'Size'],
            rows: [
              ['1', '5 KB'],
              ['2', '2 KB'],
              ['3', '8 KB'],
              ['Total', '15 KB'],
            ],
            hi: [3],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Compact',
      tag: 'technique',
      title: 'Compaction: slide everything together',
      body:
        'One fix is **compaction**. The OS slides all the used blocks to one end of memory. All the little holes join up into one big 15 KB hole. Now the 10 KB program fits. But moving everything takes time, and programs must pause while it happens.',
      analogy: 'It’s like asking every parked car to drive forward until it’s bumper to bumper. Now all the gaps join up into one long space at the end.',
      deeper:
        '**Compaction** copies blocks and updates every reference to them, which requires **dynamic relocation** (e.g. base registers or an indirection table). It is expensive, O(memory) copying, and pauses the system. Raw pointers in C make it impossible for a heap. **Compacting garbage collectors** (Java G1/ZGC, .NET, V8’s old generation) do it, because the runtime knows where every pointer is.',
      scene: {
        hide: heapRow,
        active: ['b1', 'b2'],
        hot: ['h1-b2'],
        packets: [{ path: ['b2', 'h1'], label: 'slide P2 left', tone: 'ctrl' }],
        notes: [{ at: 'h3', text: 'One 15 KB hole', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Internal',
      tag: 'concept',
      title: 'Internal fragmentation: waste inside',
      body:
        'Some systems hand out memory only in fixed-size boxes, say 4 KB each. That makes holes easy to manage. But if you need 2.5 KB, you still get a whole 4 KB box. The unused 1.5 KB sits **inside** your box, wasted. That’s **internal fragmentation**.',
      analogy: 'Imagine a car park where every space is bus-sized. Your small car fits easily, but most of the space around it is wasted.',
      deeper:
        '**Internal fragmentation** is the gap between the requested and allocated size. Causes: fixed partitions, page granularity (on average half a page wasted per region), allocator size classes (a 33-byte request may get a 48-byte slot), and alignment padding. It is the price for simpler, faster allocation and zero external fragmentation. The Linux **buddy allocator** rounds to powers of two pages; the **slab allocator** cuts it for small kernel objects (`/proc/slabinfo`).',
      callout: { kind: 'tip', text: 'External = wasted gaps between blocks. Internal = wasted space inside a block.' },
      scene: {
        hide: heapRow,
        active: ['h2'],
        notes: [{ at: 'h2', text: 'Gets a 4 KB box,\nuses 2.5 KB', tone: 'data', pos: 'top' }],
      },
    },
    {
      label: 'Stack / heap',
      tag: 'concept',
      title: 'Inside a program: the stack and the heap',
      body:
        'Inside each program, memory is split up too. The **stack** holds small, short-lived things like a function’s local variables. It cleans itself up when the function ends. The **heap** is for things you create while running, of any size, that must live longer. On the heap, **you** ask for memory and give it back.',
      analogy: 'The stack is like a pile of plates: you add one on top and take the top one off. The heap is like a big storeroom where you rent shelves and must hand back the keys.',
      deeper:
        'Each thread has a **stack** (default 8 MiB on Linux, see `ulimit -s`; 1 MiB on Windows) with LIFO frames for locals, return addresses and saved registers. Allocation is a pointer bump, so it is essentially free. The **heap** is managed by an allocator (glibc `ptmalloc`, jemalloc, tcmalloc, mimalloc, Windows `HeapAlloc`) that requests big regions from the kernel via `brk`/`mmap` or `VirtualAlloc` and carves them up.',
      scene: {
        hide: [...memRow, 'req'],
        active: ['stk', 'heap'],
        hot: ['stk-heap'],
        notes: [
          { at: 'stk', text: 'Auto cleanup when\nfunction returns', tone: 'ok', pos: 'top' },
          { at: 'heap', text: 'You ask, you\ngive back', tone: 'data', pos: 'top' },
        ],
      },
    },
    {
      label: 'Leaks',
      tag: 'example',
      title: '`malloc`, `free`, and memory leaks',
      body:
        'In C you ask for heap memory with `malloc(100)`, which means “give me 100 bytes”. When finished, you must call `free()` to give it back. If you forget, that memory stays taken, even though nobody uses it. Do that over and over, and the program slowly eats all the RAM. That’s a **memory leak**.',
      analogy: 'It’s like renting storeroom shelves and losing the key. You never use them again, but nobody else can either, and soon the storeroom is full.',
      deeper:
        '`malloc` returns a pointer to at least `n` bytes; `free(p)` returns it to the allocator. Bugs: **leaks** (lost pointer, never freed), **double free**, **use-after-free** and buffer overflows, often security holes. C++ avoids most with RAII (`std::unique_ptr`, `std::vector`); Rust enforces ownership at compile time. Find leaks with Valgrind `--leak-check=full`, LeakSanitizer (`-fsanitize=address`), `heaptrack`, or watching RSS grow in `top`/Task Manager.',
      callout: { kind: 'warn', text: 'A small leak in a program that runs for weeks, like a server, can eventually use up all the memory.' },
      scene: {
        hide: [...memRow, 'req'],
        active: ['heap'],
        packets: [
          { path: ['stk', 'heap'], label: 'malloc(100)', tone: 'req' },
          { path: ['heap', 'stk'], label: 'pointer', tone: 'res', delay: 1.3 },
        ],
        notes: [{ at: 'heap', text: 'Never freed\n= leak 💧', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'GC',
      tag: 'technique',
      title: 'Garbage collection: an automatic tidy-up',
      body:
        'Languages like Java, C#, Go, Python and JavaScript don’t make you call `free`. Instead, a **garbage collector** visits the heap now and then. It finds things no part of your program can reach any more, and frees them for you. It’s safer, but the tidy-up costs some time and memory.',
      analogy: 'It’s like a caretaker who walks the storeroom each night. Any shelf nobody holds a key to gets emptied and made available again.',
      deeper:
        'A **tracing GC** marks every object reachable from **roots** (stacks, globals, registers) and reclaims the rest; generational collectors exploit the fact that most objects die young. Modern Java ZGC and Shenandoah keep pauses under a millisecond; Go uses a concurrent mark-sweep. CPython mainly uses **reference counting** plus a cycle collector. GC can still leak: objects kept reachable by forgotten caches, listeners or static maps.',
      scene: {
        hide: [...memRow, 'req'],
        active: ['gc'],
        hot: ['gc-heap'],
        packets: [
          { path: ['gc', 'heap'], label: 'mark', tone: 'ctrl' },
          { path: ['gc', 'heap'], label: 'sweep', tone: 'ok', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Programs need memory in one piece; the gaps are **holes**.\n- First fit, best fit and worst fit pick a hole.\n- **External** fragmentation: wasted gaps between blocks. **Internal**: waste inside a block.\n- The **stack** cleans itself; the **heap** needs `free` or a garbage collector.\n- Forgetting to free memory is a **leak**.',
      deeper:
        '- Contiguous allocation with a free list and placement policies (first/next/best/worst fit).\n- External fragmentation → compaction (needs relocation) or paging; internal fragmentation from fixed sizes and alignment.\n- Stack: per-thread LIFO, automatic. Heap: allocator over `brk`/`mmap`.\n- Manual (`malloc`/`free`, RAII, Rust ownership) vs automatic (tracing GC, reference counting) memory management.',
      scene: { active: ['h1', 'h2', 'h3', 'heap'] },
    },
  ],
  devNotes: [
    'Watch a service’s RSS over time (`ps -o rss,cmd -p <pid>`, `top`, Grafana); steady growth under steady load is a leak.',
    'In C/C++ build tests with `-fsanitize=address,undefined`, and run Valgrind or `heaptrack` for leak hunting.',
    'In GC languages, leaks are usually unbounded caches, static collections, or event listeners never removed; heap dumps (`jmap`, `dotnet-gcdump`, Chrome DevTools) reveal them.',
    'Long-running C/C++ services often switch to jemalloc or mimalloc to reduce fragmentation and RSS bloat.',
    'Large objects on the stack can overflow it (`ulimit -s`, default 8 MiB per thread on Linux); allocate them on the heap.',
  ],
  interview: [
    {
      q: 'What is the difference between internal and external fragmentation?',
      a: '**External fragmentation**: total free memory is enough, but it is split into non-contiguous holes, so a large request fails. It arises with variable-size contiguous allocation; fix with compaction or paging. **Internal fragmentation**: memory allocated in fixed units is larger than requested, so the remainder inside the block is wasted, as in paging or size-class allocators.',
    },
    {
      q: 'Compare first fit, best fit and worst fit.',
      a: '**First fit** takes the first hole big enough: fast and generally good. **Best fit** takes the smallest adequate hole, minimising leftover but creating tiny unusable slivers, and needs a full search or sorted structure. **Worst fit** takes the largest hole so the remainder stays usable, but it breaks up big holes and performs worst in practice.',
    },
    {
      q: 'Stack vs heap: what goes where, and why does it matter?',
      a: 'The **stack** holds function frames: locals, arguments, return addresses. Allocation is a pointer move and it is freed automatically on return, but it is small and per thread. The **heap** holds dynamically sized or long-lived data, allocated with `malloc`/`new` and freed manually or by a GC. Stack is faster and cache-friendly; heap is flexible but costs allocator work and risks leaks.',
    },
    {
      q: 'Can a garbage-collected program leak memory?',
      a: 'Yes. A GC only frees **unreachable** objects. If code keeps references alive, for example an ever-growing cache or map, listeners never unregistered, or a static collection, those objects are reachable and never collected. Native resources such as file handles or off-heap buffers also leak if not closed. Heap dumps and profilers find the retaining paths.',
    },
  ],
  pitfalls: [
    'Returning a pointer to a local (stack) variable from a function in C; it is invalid once the function returns.',
    'Assuming `free()` immediately returns memory to the OS; allocators often keep it for reuse, so RSS may not drop.',
    'Thinking garbage collection makes memory leaks impossible.',
  ],
};

/* ───────────────────────── Lesson: Paging (custom AddressTranslation) ───────────────────────── */
const paging: Lesson = {
  id: 'os-paging',
  title: 'Paging',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Paging cuts memory into equal-size pieces so a program can be scattered anywhere in RAM, and a page table keeps track of where each piece went.',
  bigIdea: 'Paging is like a book whose pages are stored in any free slots of a big filing cabinet, with an index card saying which drawer holds each page.',
  learn: [
    'Pages (pretend memory) and frames (real memory)',
    'What a page table stores',
    'How to split an address into page number and offset',
    'Why paging ends external fragmentation',
    'How segmentation differs, in brief',
  ],
  visual: { type: 'custom', widget: 'AddressTranslation' },
  steps: [
    {
      label: 'One piece?',
      tag: 'problem',
      title: 'Needing one big piece is a pain',
      body:
        'Last lesson, programs needed memory in **one unbroken piece**. That caused gaps nobody could use. What if a program didn’t need one piece? What if we chopped it into small equal bits and put each bit in any free spot? Then every gap would be useful. That idea is called **paging**.',
      analogy: 'Imagine storing a long book. Instead of finding one shelf long enough for the whole book, you file each page in any empty slot of a big cabinet.',
      deeper:
        'Contiguous allocation suffers external fragmentation and makes growing a process hard. **Paging** makes a process’s physical memory **non-contiguous**: the virtual address space is divided into fixed-size **pages**, physical memory into same-size **frames**, and any page can map to any frame. Every mainstream OS (Linux, Windows, macOS, Android, iOS) and CPU (x86-64, ARM64, RISC-V) uses paging.',
      scene: { va: 20500, pageSize: 4096 },
    },
    {
      label: 'Pages',
      tag: 'concept',
      title: 'Pages and frames: equal-size pieces',
      body:
        'Paging cuts a program’s pretend memory into **pages**, each exactly the same size, often 4 KB (4,096 bytes). Real RAM is cut into **frames** of the same size. Any page can go into any free frame. Page 0 might be in frame 5, and page 1 in frame 2. They don’t need to be in order.',
      analogy: 'The book’s pages are all the same size, and so are the cabinet slots. Page 0 can sit in slot 5, page 1 in slot 2. Any page fits any slot.',
      deeper:
        'A **page** is a fixed block of virtual memory; a **frame** (page frame) is the matching block of physical memory. The standard size is **4 KiB** on x86-64 and most ARM systems; Apple Silicon uses **16 KiB**; ARM64 Linux can be built with 4, 16 or 64 KiB. Check with `getconf PAGESIZE`. Sizes are powers of two so that splitting an address is just a bit operation.',
      callout: { kind: 'key', text: 'Page = a piece of pretend memory. Frame = a same-size piece of real RAM.' },
      scene: { va: 8200, pageSize: 4096 },
    },
    {
      label: 'Page table',
      tag: 'concept',
      title: 'The page table: where did each page go?',
      body:
        'With pages scattered everywhere, we need a list. The **page table** is that list. For every page, it says which frame holds it. Each program has its own page table, kept by the OS. The **MMU** (the address translator in the CPU) reads it to find the real spot.',
      analogy: 'The page table is the index card at the front of the cabinet: “page 5 is in slot 1, page 6 is in slot 6…”. You check it to find any page.',
      deeper:
        'A **page table entry (PTE)** holds the frame number plus flag bits: **present**, **writable**, **user/supervisor**, **accessed**, **dirty**, and **NX** (no-execute). A register points at the current table (`CR3` on x86, `TTBR0_EL1` on ARM64), switched on every process context switch. The OS builds and edits entries; the MMU only reads them (and sets accessed/dirty). On Linux, `/proc/<pid>/pagemap` exposes them to root.',
      scene: { va: 20500, pageSize: 4096 },
    },
    {
      label: 'Split',
      tag: 'technique',
      title: 'Splitting an address: which page, how far in',
      body:
        'Take the address 20500 with 4,096-byte pages. Divide: 20500 ÷ 4096 = **5**, remainder **20**. So it’s on **page 5**, and 20 bytes into it. That remainder is the **offset**. Look up page 5 in the page table, find its frame, and go 20 bytes in. Try other addresses in the widget!',
      analogy: 'It’s like finding “line 20 on page 5” of the book. Look up which slot holds page 5, open it, and go down to line 20.',
      deeper:
        '`page = va / page_size`, `offset = va % page_size`, and `pa = frame × page_size + offset`. For va 20500 and 4 KiB pages: page 5 (5 × 4096 = 20480), offset 20. In the widget page 5 maps to frame 1, so pa = 1 × 4096 + 20 = 4116. The offset is **never translated**: it is copied straight across, because pages and frames are the same size.',
      scene: { va: 20500, pageSize: 4096 },
    },
    {
      label: 'Bits',
      tag: 'technique',
      title: 'The computer’s shortcut: just cut the bits',
      body:
        'Computers don’t really divide. Since 4,096 is 2 multiplied by itself 12 times, the last **12 binary digits** of an address are the offset. The rest is the page number. Cutting an address in two is instant. Address 4100 is page 1, offset 4.',
      analogy: 'It’s like a book where page numbers are the first digits and line numbers the last two. “0520” means page 5, line 20, with no sums needed.',
      deeper:
        'With 4 KiB pages: `offset = va & 0xFFF` (low 12 bits) and `vpn = va >> 12`. For a 32-bit address that gives a 20-bit page number (about 1 million pages). x86-64 uses 48-bit virtual addresses (57-bit with 5-level paging): 36 bits of page number split across 4 levels of 9 bits, plus the 12-bit offset. Hardware wires this split directly; no arithmetic unit is involved.',
      scene: { va: 4100, pageSize: 4096 },
    },
    {
      label: 'Page size',
      tag: 'tradeoff',
      title: 'Smaller pages: more of them',
      body:
        'Take address 5140. With 4 KB pages it is page 1, offset 1044. With 1 KB (1,024-byte) pages it is page **5**, offset 20. Smaller pages waste less space at the end of a program’s last page. But you get many more pages, so the page table gets much longer. Bigger pages mean a shorter table but more waste.',
      analogy: 'Small cabinet slots fit thin booklets with little wasted space, but your index card gets very long. Big slots mean a short card, but half-empty slots.',
      deeper:
        'Page size trades **internal fragmentation** (on average half a page wasted per mapped region) against **page-table size** and TLB reach. For a 4 GiB space: 1 KiB pages need 4M entries, 4 KiB pages 1M entries. Bigger pages also make disk I/O more efficient per fault. That’s why systems settled on 4–16 KiB base pages, plus optional **huge pages** (2 MiB, 1 GiB) for big data.',
      scene: { va: 5140, pageSize: 1024 },
    },
    {
      label: 'No gaps',
      tag: 'concept',
      title: 'Why paging ends wasted gaps',
      body:
        'With paging, every free frame is the same size, and any page fits any frame. So there are no awkward gaps left over between programs. If there are 3 free frames anywhere, a program needing 3 pages fits. That’s why paging removes **external fragmentation**. The only waste is a little at the end of the last page.',
      analogy: 'Every empty slot in the cabinet can take any page. You never have to say “there’s room, but not in one row”.',
      deeper:
        'Because allocation unit = frame, any free frame satisfies any page request: **no external fragmentation** of physical memory. Internal fragmentation remains, bounded by one page per region. Example: va 12345 with 4 KiB pages is page 3, offset 57. The kernel tracks free frames with the **buddy allocator** (`/proc/buddyinfo`), which can still fragment when it needs *physically contiguous* multi-page blocks, e.g. for huge pages or DMA buffers.',
      callout: { kind: 'tip', text: 'Paging lets a program be scattered all over RAM while it still looks like one tidy, unbroken block to the program.' },
      scene: { va: 12345, pageSize: 4096 },
    },
    {
      label: 'Segments',
      tag: 'tradeoff',
      title: 'Segmentation: pieces with meaning',
      body:
        'An older idea is **segmentation**. Instead of equal-size pages, memory is split into pieces that mean something: one for code, one for data, one for the stack. Each piece can be a different size. That matches how programmers think, but different sizes bring back the gaps problem.',
      analogy: 'Instead of equal pages, you file the book by chapter. Chapters have different lengths, so finding a slot that fits a long chapter gets hard again.',
      deeper:
        '**Segmentation** maps (segment, offset) pairs using per-segment base and limit, giving natural protection per region but causing external fragmentation. Intel x86 had segmentation (CS, DS, SS) plus paging; in 64-bit long mode segments are flat (base 0), with only FS/GS kept, used for **thread-local storage**. Today the “segments” idea lives on as Linux **VMAs** (the regions in `/proc/<pid>/maps`), implemented on top of paging.',
      scene: { va: 3000, pageSize: 1024 },
    },
    {
      label: 'Not in RAM',
      tag: 'example',
      title: 'What if the page isn’t there?',
      body:
        'Sometimes the page table says “this page isn’t in RAM right now”. Maybe it was never loaded, or it was moved out to the disk to make room. The MMU stops and calls the OS. This is a **page fault**. The OS fetches the page, updates the table, and tries again. Turn on the fault in the widget to see it.',
      analogy: 'You look up page 5 on the index card and it says “in the basement archive”. Someone runs down, brings it back, files it in a slot, and you carry on reading.',
      deeper:
        'If the PTE’s **present** bit is 0, the MMU raises a **page fault** exception. The kernel checks the faulting address against the process’s VMAs: if legal, it allocates a frame, reads data from the file or swap if needed (a **major** fault) or just zero-fills or links an existing page (a **minor** fault), updates the PTE and restarts the instruction. If illegal, it sends SIGSEGV. Watch faults with `ps -o min_flt,maj_flt -p <pid>` or `perf stat -e page-faults`.',
      callout: { kind: 'key', text: 'A page fault is not a crash. It’s the OS quietly fetching a page that wasn’t in RAM yet.' },
      scene: { va: 20500, pageSize: 4096, fault: true },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Memory is cut into equal **pages**; RAM into equal **frames**.\n- The **page table** says which frame holds each page.\n- Address = page number + offset (20500 = page 5, offset 20).\n- Any page fits any frame, so no wasted gaps between programs.\n- **Segmentation** uses meaningful, different-size pieces instead.',
      deeper:
        '- `vpn = va >> log2(page_size)`, `offset = va & (page_size − 1)`, `pa = frame × page_size + offset`.\n- PTEs hold the frame number plus present, writable, user, accessed, dirty and NX bits.\n- Paging removes external fragmentation; internal fragmentation is ≤ 1 page per region.\n- Missing pages cause page faults handled by the kernel.\n- Segmentation survives as FS/GS for TLS and as VMAs layered on paging.',
      scene: { va: 20500, pageSize: 4096 },
    },
  ],
  devNotes: [
    'Get the page size at run time (`sysconf(_SC_PAGESIZE)`, `getconf PAGESIZE`, `Environment.SystemPageSize`) rather than hard-coding 4096; Apple Silicon and some ARM servers use 16 or 64 KiB.',
    '`mmap`, `mprotect` and `madvise` work in whole pages; offsets and lengths must be page-aligned.',
    'Minor page faults are cheap; major faults hit the disk. Track `maj_flt` in `ps` or `perf stat -e major-faults` when a service stalls.',
    'Memory that is “allocated” but never touched usually has no frame yet; that’s why VIRT is much bigger than RES in `top`.',
  ],
  interview: [
    {
      q: 'How does paging translate a virtual address to a physical one?',
      a: 'The virtual address is split into a virtual page number (high bits) and an offset (low log2(page size) bits). The MMU uses the page number to index the process’s page table, finds the frame number in the PTE (checking present and permission bits), and forms `physical = frame × page_size + offset`. A TLB caches recent translations to avoid the table lookup.',
    },
    {
      q: 'With 4 KiB pages, what are the page number and offset of virtual address 20500? If that page is in frame 1, what is the physical address?',
      a: '4 KiB = 4096. 20500 / 4096 = 5 remainder 20, so page 5, offset 20. In bits: offset = `20500 & 0xFFF` = 20, page = `20500 >> 12` = 5. Physical address = 1 × 4096 + 20 = **4116**. The offset is unchanged by translation.',
    },
    {
      q: 'Why does paging eliminate external fragmentation but not internal fragmentation?',
      a: 'All frames are the same size and any page can go in any frame, so any free frame is usable: there are no unusable holes between allocations. But a region’s size is rarely an exact multiple of the page size, so its last page is partially empty, wasting on average half a page per region. That waste inside the allocation unit is internal fragmentation.',
    },
  ],
  pitfalls: [
    'Thinking the offset is translated; only the page number changes, the offset is copied as is.',
    'Assuming consecutive virtual pages are in consecutive physical frames; they usually are not.',
    'Treating every page fault as an error; most are normal, cheap minor faults.',
  ],
};

/* ───────────────────────── Lesson: TLB, multi-level tables, huge pages (custom AddressTranslation) ───────────────────────── */
const tlb: Lesson = {
  id: 'os-tlb',
  title: 'The TLB & Multi-Level Page Tables',
  minutes: 13,
  level: 'Advanced',
  summary: 'Looking up the page table on every access would double memory time. A tiny cache called the TLB, smart table layouts and huge pages keep translation fast.',
  bigIdea: 'The TLB is like a sticky note on your desk with the shelf numbers you looked up most recently, so you don’t have to walk to the big library catalogue every time.',
  learn: [
    'Why page-table lookups are slow',
    'The TLB: a small cache of recent translations',
    'TLB hits, misses and the effective access time',
    'Why page tables are split into several levels',
    'How huge pages help big programs',
  ],
  metrics: ['Lookup', 'Cost'],
  visual: { type: 'custom', widget: 'AddressTranslation' },
  steps: [
    {
      label: 'Double trip',
      tag: 'problem',
      title: 'Every access needs two trips',
      body:
        'The page table lives in RAM. So to read one number, the computer first reads the page table (trip 1) to find the frame. Then it reads the real data (trip 2). That makes every memory access **twice as slow**. With bigger tables, it can be even more trips. That’s far too slow.',
      analogy: 'Imagine that every time you want a library book, you first walk to the big catalogue to find its shelf, then walk to the shelf. Two walks for every book!',
      deeper:
        'With a single-level table, each load or store needs one extra memory reference for the PTE, roughly **doubling** effective access time (~100 ns → ~200 ns). With x86-64’s 4-level tables, a translation costs up to **4 extra references** (5 with 5-level paging), and under virtualization a nested 2-D walk can need up to 24. Without caching, paging would be unusable.',
      scene: { va: 20500, pageSize: 4096, tlb: false },
      metrics: { Lookup: 'page table in RAM', Cost: '2 memory trips' },
    },
    {
      label: 'TLB',
      tag: 'concept',
      title: 'The TLB: a sticky note of recent answers',
      body:
        'The fix is a tiny, super-fast memory inside the CPU called the **TLB** (translation lookaside buffer). It remembers recent answers, like “page 3 is in frame 0”. Before reading the page table, the MMU checks the TLB first. If the answer’s there, no extra trip is needed.',
      analogy: 'You write the shelf numbers of books you just looked up on a sticky note on your desk. Next time, you check the note first and skip the catalogue.',
      deeper:
        'The **TLB** is a small associative cache mapping virtual page numbers to PTE contents (frame number + permissions). Typical modern cores have a first-level data TLB of ~64–96 entries and a unified second-level TLB of ~1,500–3,000 entries, often with separate entries for 4 KiB, 2 MiB and 1 GiB pages. Lookup happens in parallel with the level-1 cache access, so a hit costs ~0–1 cycles.',
      callout: { kind: 'key', text: 'The TLB is a cache for page-table answers, not for your data.' },
      scene: { va: 12345, pageSize: 4096, tlb: true },
      metrics: { Lookup: 'TLB first' },
    },
    {
      label: 'Hit',
      tag: 'example',
      title: 'A TLB hit: instant answer',
      body:
        'Now the program reads address 4100. That’s **page 1**, offset 4. The TLB already knows page 1 is in frame 2. That’s a **TLB hit**. The real address is built straight away, with no page-table trip. Programs touch the same pages over and over, so hits are very common.',
      analogy: 'You need a book from a shelf you looked up a moment ago. It’s already on your sticky note, so you walk straight there.',
      deeper:
        'Because of **locality**, typical programs see TLB hit rates of 99%+. One 4 KiB entry covers 4,096 bytes, so a loop scanning a 4 KiB array needs a single translation for 1,024 four-byte accesses. **TLB reach** = entries × page size: 1,536 entries × 4 KiB ≈ 6 MiB. Workloads with bigger random working sets (databases, graph analytics, JVM heaps) miss more often.',
      scene: { va: 4100, pageSize: 4096, tlb: true },
      metrics: { Lookup: 'TLB hit', Cost: '1 memory trip' },
    },
    {
      label: 'Miss',
      tag: 'example',
      title: 'A TLB miss: go and look it up',
      body:
        'Now the program jumps to address 20500. That’s **page 5**, offset 20. Page 5 isn’t on the sticky note: a **TLB miss**. So the MMU walks the page table in RAM, finds frame 1, and saves the answer in the TLB. If the TLB is full, an old entry gets thrown out.',
      analogy: 'A new book you’ve never looked up! You walk to the catalogue, find the shelf, and jot it on your sticky note, crossing off the oldest line.',
      deeper:
        'On x86 and ARM a miss triggers a **hardware page-table walker**, which reads PTEs (often from the data caches) and refills the TLB; MIPS and some older RISC chips used **software-managed TLBs**, where the OS handler refilled it. Replacement is usually pseudo-LRU. Page-walk caches keep upper-level entries to shorten walks. Measure with `perf stat -e dTLB-load-misses,iTLB-load-misses ./app`.',
      scene: { va: 20500, pageSize: 4096, tlb: true },
      metrics: { Lookup: 'TLB miss → walk', Cost: '2+ memory trips' },
    },
    {
      label: 'Average',
      tag: 'tradeoff',
      title: 'How fast is it on average?',
      body:
        'Say a memory trip takes 100 time units and the TLB check is almost free. A hit costs 100. A miss costs 200: one trip for the table, one for the data. If 99 out of 100 lookups hit, the average is about **101**. Nearly as fast as having no page table at all!',
      analogy: 'If your sticky note has the answer 99 times out of 100, you hardly ever walk to the catalogue. On average, you barely notice it exists.',
      deeper:
        '**Effective access time** = h × (t_tlb + t_mem) + (1 − h) × (t_tlb + walk + t_mem). With t_mem = 100 ns, single-level walk = 100 ns, t_tlb ≈ 1 ns, h = 0.99: EAT ≈ 0.99 × 101 + 0.01 × 201 ≈ **102 ns**. At h = 0.90 it becomes ~111 ns. Real walks often hit in the data caches, so they’re cheaper than full DRAM trips, but TLB-miss-heavy workloads can still spend 10–30% of cycles walking.',
      callout: { kind: 'tip', text: 'A tiny cache that’s right almost every time makes the slow lookup almost disappear.' },
      scene: { va: 12400, pageSize: 4096, tlb: true },
      metrics: { Lookup: '99% hits', Cost: '≈ 1.01 trips' },
    },
    {
      label: 'Switch',
      tag: 'concept',
      title: 'Switching programs and the TLB',
      body:
        'Each program has its own page table. So program A’s “page 2” and program B’s “page 2” point to different frames. When the OS switches programs, old TLB answers would be wrong! The simple fix is to wipe the TLB, but then everything misses for a while. Smarter CPUs label each answer with the program’s ID instead.',
      analogy: 'Two students share a desk. If the sticky note doesn’t say whose shelf numbers they are, you must tear it up every time you swap. Better to write a name next to each line.',
      deeper:
        'Writing `CR3` on x86 flushes non-global TLB entries unless **PCID** (process-context identifier, 12 bits) is used; ARM64 tags entries with an **ASID** (8 or 16 bits). Kernel pages can be marked **global** to survive switches (reduced by KPTI). When the kernel changes a PTE, other cores caching it must be told via **TLB shootdown** IPIs (`invlpg` locally), which is a hidden cost of `munmap` and `mprotect` in multi-threaded programs.',
      scene: { va: 8200, pageSize: 4096, tlb: true },
      metrics: { Lookup: 'tagged by ASID/PCID' },
    },
    {
      label: 'Levels',
      tag: 'technique',
      title: 'Multi-level page tables: a book of indexes',
      body:
        'A simple page table for every possible page would be enormous, even for pages a program never uses. So the table is split into **levels**, like a tree. The top level points to smaller tables, which point to frames. Parts of memory nobody uses simply get no table at all. That saves lots of space.',
      analogy: 'Instead of one giant catalogue listing every shelf in the city, you have a city index pointing to library indexes, pointing to shelf lists. Empty libraries need no list.',
      deeper:
        'A flat table for 32-bit addresses and 4 KiB pages is 2^20 entries × 4 B = **4 MiB per process**; for 48-bit addresses it would be 512 GiB. Multi-level tables store only the parts in use. x86-64 uses **4 levels** (PML4 → PDPT → PD → PT), each a 4 KiB page of 512 eight-byte entries, indexed by 9 bits each; 5-level paging (LA57) adds one for 57-bit addresses. The cost: a TLB miss walks up to 4–5 levels.',
      scene: { va: 28000, pageSize: 4096, tlb: true },
      metrics: { Lookup: 'TLB miss → 4-level walk', Cost: 'up to 5 trips' },
    },
    {
      label: 'Small pages',
      tag: 'tradeoff',
      title: 'Small pages strain the TLB',
      body:
        'With small pages, each sticky-note line covers only a little memory. A program using lots of memory needs lots of lines, and the TLB has room for only a few thousand. Try 1 KB pages in the widget: address 5140 lands on page 5 instead of page 1. More pages means more misses.',
      analogy: 'If each line on your sticky note only covered one small shelf, you’d need a huge note. Covering whole aisles per line would be easier.',
      deeper:
        'TLB **reach** is the problem: 1,536 entries × 4 KiB ≈ 6 MiB, tiny next to a 64 GiB database buffer pool. With 1 KiB pages, va 5140 is page 5 instead of page 1 with 4 KiB pages, and reach shrinks 4×. Random access over a large heap then misses on most accesses. The fix is not smaller pages but bigger ones.',
      scene: { va: 5140, pageSize: 1024, tlb: true },
      metrics: { Lookup: 'more pages, more misses' },
    },
    {
      label: 'Huge pages',
      tag: 'technique',
      title: 'Huge pages: one line covers a lot',
      body:
        '**Huge pages** are extra-big pages, like 2 MB instead of 4 KB. One TLB line then covers 512 times more memory. Big programs, like databases, miss the TLB far less and run faster. The catch: a huge page needs a big unbroken chunk of real RAM, and some space can be wasted inside it.',
      analogy: 'Instead of noting every single shelf, your sticky note says “aisle 3 is all science books”. One line covers a whole aisle.',
      deeper:
        'x86-64 supports **2 MiB** and **1 GiB** pages (ARM64 with 4 KiB granule: 2 MiB and 1 GiB as well). Linux offers explicit **hugetlbfs** (`vm.nr_hugepages`, `MAP_HUGETLB`) and **Transparent Huge Pages** (`/sys/kernel/mm/transparent_hugepage/enabled`: always / madvise / never). Windows calls them **large pages** (`MEM_LARGE_PAGES`, needs the “Lock pages in memory” privilege). Databases (PostgreSQL `huge_pages`, Oracle) and the JVM (`-XX:+UseLargePages`) benefit; THP compaction can cause latency spikes, so Redis and some databases recommend `madvise` or `never`.',
      callout: { kind: 'warn', text: 'Huge pages help big memory users, but they can waste memory and cause pauses. Test before turning them on everywhere.' },
      scene: { va: 20500, pageSize: 4096, tlb: true },
      metrics: { Lookup: '1 entry = 2 MB', Cost: 'far fewer misses' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Page tables live in RAM, so each access could need extra trips.\n- The **TLB** remembers recent page-to-frame answers.\n- A **hit** is instant; a **miss** walks the page table.\n- Page tables have **levels**, so unused areas take no space.\n- **Huge pages** let one TLB entry cover much more memory.',
      deeper:
        '- EAT ≈ h × t_mem + (1 − h) × (walk + t_mem); hit rates above 99% are typical.\n- TLBs: tens of first-level entries, a few thousand second-level, tagged with PCID/ASID; shootdowns on PTE changes.\n- x86-64: 4- or 5-level radix tables of 512 entries, hardware walker.\n- Huge pages (2 MiB/1 GiB) increase TLB reach; use hugetlbfs or THP (`madvise`), measure with `perf stat -e dTLB-load-misses`.',
      scene: { va: 20500, pageSize: 4096, tlb: true },
      metrics: { Lookup: 'TLB + page table', Cost: '≈ 1 trip on average' },
    },
  ],
  devNotes: [
    'Profile TLB behaviour with `perf stat -e dTLB-load-misses,dTLB-loads,iTLB-load-misses` before reaching for huge pages.',
    'For big in-memory workloads (databases, JVMs with large heaps), try huge pages: PostgreSQL `huge_pages = try`, JVM `-XX:+UseTransparentHugePages`, and set THP to `madvise` system-wide.',
    'Frequent `mmap`/`munmap`/`mprotect` in multi-threaded programs triggers TLB shootdowns across cores; reuse mappings or arenas instead.',
    'Data layout affects the TLB as well as caches: a dense hot set touches fewer pages than objects scattered across a huge heap.',
  ],
  interview: [
    {
      q: 'What is a TLB and why is it needed?',
      a: 'The **translation lookaside buffer** is a small, fast associative cache in the MMU holding recent virtual-page → frame translations with their permission bits. Without it, every memory access would first need one or more page-table reads (up to four or five on x86-64). With hit rates usually above 99%, the TLB makes translation nearly free.',
    },
    {
      q: 'Compute the effective access time: memory 100 ns, TLB lookup 0 ns, single-level page table, 95% hit rate.',
      a: 'A hit needs one memory access: 100 ns. A miss needs one access for the PTE and one for the data: 200 ns. EAT = 0.95 × 100 + 0.05 × 200 = 95 + 10 = **105 ns**, a 5% overhead. At 80% hits it would be 0.8 × 100 + 0.2 × 200 = 120 ns.',
    },
    {
      q: 'Why are page tables multi-level?',
      a: 'A flat table must have an entry for every possible virtual page: 4 MiB per process for 32-bit addresses, and impossibly large for 48-bit. Address spaces are sparse, so a radix tree lets the OS allocate lower-level tables only for regions actually mapped. The trade-off is that a TLB miss needs one memory reference per level, which page-walk caches and huge pages mitigate.',
    },
    {
      q: 'What happens to the TLB on a context switch?',
      a: 'The new process has a different page table, so cached translations are invalid. Without tags, the CPU flushes the TLB (on x86, writing CR3 flushes non-global entries), causing a burst of misses. With PCID (x86) or ASID (ARM), entries are tagged by address space and can survive the switch. Global entries for kernel pages also survive.',
    },
  ],
  pitfalls: [
    'Confusing the TLB with the data cache; the TLB caches translations, not the data itself.',
    'Turning on Transparent Huge Pages `always` for latency-sensitive services without testing; compaction stalls can hurt tail latency.',
    'Forgetting that a TLB miss is not a page fault: a miss walks the table; a fault happens only if the entry says the page isn’t present.',
  ],
};

const chapter: Chapter = {
  id: 'os-memory',
  num: 6,
  title: 'Memory Management',
  blurb: 'How the OS gives every program its own private memory, from the cache hierarchy to paging, page tables and the TLB.',
  lessons: [memoryHierarchy, addressSpaces, allocation, paging, tlb],
  quiz: [
    {
      q: 'Which list goes from fastest to slowest?',
      options: [
        'RAM, registers, cache, SSD',
        'Registers, cache, RAM, SSD',
        'Cache, registers, SSD, RAM',
        'Registers, RAM, cache, SSD',
      ],
      answer: 1,
      explain: 'Registers sit inside the core, then on-chip caches, then main memory (RAM), then storage like an SSD.',
    },
    {
      q: 'A loop reads `a[0]`, `a[1]`, `a[2]`… in order and runs fast because the cache fetched neighbours early. Which idea is this?',
      options: ['Temporal locality', 'Internal fragmentation', 'Spatial locality', 'Priority inversion'],
      answer: 2,
      explain: 'Spatial locality: data near recently used data is used soon, so loading a whole 64-byte cache line pays off.',
    },
    {
      q: 'What does the MMU do?',
      options: [
        'Translates logical (virtual) addresses to physical addresses and checks permissions',
        'Decides which process runs next',
        'Writes dirty pages to disk',
        'Compresses memory to save space',
      ],
      answer: 0,
      explain: 'The memory management unit translates every address the CPU uses and raises a fault on illegal access.',
    },
    {
      q: 'Free holes are 5 KB, 2 KB and 8 KB, and a 10 KB request fails. What is this called?',
      options: ['Internal fragmentation', 'A TLB miss', 'A memory leak', 'External fragmentation'],
      answer: 3,
      explain: 'There are 15 KB free in total but no single hole is big enough: free space scattered between blocks is external fragmentation.',
    },
    {
      q: 'Pages are 4 KB (4096 bytes). Virtual address 8200 is on page 2, and the page table maps page 2 to frame 7. What is the physical address?',
      options: ['8200', '28680', '28672', '15'],
      answer: 1,
      explain: '8200 = 2 × 4096 + 8, so offset 8. Physical = 7 × 4096 + 8 = 28672 + 8 = 28680.',
    },
    {
      q: 'Why does paging remove external fragmentation?',
      options: [
        'Because pages are stored on disk',
        'Because the TLB merges free holes',
        'Because every frame is the same size, so any free frame can hold any page',
        'Because programs no longer use the heap',
      ],
      answer: 2,
      explain: 'With equal-size frames, any free frame is usable, so there are no leftover gaps too small to use.',
    },
    {
      q: 'A database with a 64 GB buffer pool shows many dTLB misses in `perf`. What is most likely to help?',
      options: ['Using huge pages (e.g. 2 MB)', 'Using smaller 1 KB pages', 'Turning off the TLB', 'Adding more swap space'],
      answer: 0,
      explain: 'Huge pages let each TLB entry cover far more memory (bigger TLB reach), cutting misses for large working sets.',
    },
  ],
  terms: {
    RAM: { full: 'Random-Access Memory', desc: 'The computer’s main working memory; fast, but loses its contents when power is off.' },
    SRAM: { full: 'Static RAM', desc: 'Fast, costly memory used for CPU caches; keeps data without refreshing.' },
    DRAM: { full: 'Dynamic RAM', desc: 'Dense, cheap memory used for main memory; must be refreshed constantly.' },
    SSD: { full: 'Solid-State Drive', desc: 'Storage built from flash chips: no moving parts, much faster than a hard disk.' },
    HDD: { full: 'Hard Disk Drive', desc: 'Storage using spinning magnetic platters and a moving read/write arm.' },
    NVMe: { full: 'Non-Volatile Memory Express', desc: 'A fast interface for SSDs connected over PCIe.' },
    MMU: { full: 'Memory Management Unit', desc: 'CPU hardware that translates virtual addresses to physical ones and enforces memory protection.' },
    TLB: { full: 'Translation Lookaside Buffer', desc: 'A small cache in the MMU holding recent virtual-to-physical page translations.' },
    PTE: { full: 'Page Table Entry', desc: 'One row of a page table: the frame number plus flags like present, writable and dirty.' },
    ASID: { full: 'Address Space Identifier', desc: 'A tag on TLB entries (ARM and others) saying which process they belong to.' },
    PCID: { full: 'Process-Context Identifier', desc: 'The x86 tag on TLB entries that avoids flushing the TLB on every context switch.' },
    THP: { full: 'Transparent Huge Pages', desc: 'A Linux feature that automatically backs memory with 2 MB pages when possible.' },
    NUMA: { full: 'Non-Uniform Memory Access', desc: 'A design where each CPU socket has its own nearby memory; remote memory is slower.' },
    KPTI: { full: 'Kernel Page-Table Isolation', desc: 'A Linux defence against Meltdown that keeps kernel memory out of user page tables.' },
    SMEP: { full: 'Supervisor Mode Execution Prevention', desc: 'A CPU feature that stops the kernel from running code located in user memory.' },
    SMAP: { full: 'Supervisor Mode Access Prevention', desc: 'A CPU feature that stops the kernel from reading or writing user memory by accident.' },
    ASLR: { full: 'Address Space Layout Randomization', desc: 'Placing stacks, heaps and libraries at random addresses to make attacks harder.' },
    GC: { full: 'Garbage Collection', desc: 'Automatic freeing of heap memory that a program can no longer reach.' },
    RAII: { full: 'Resource Acquisition Is Initialization', desc: 'A C++ idiom where an object’s lifetime manages a resource, freeing it automatically.' },
    VMA: { full: 'Virtual Memory Area', desc: 'A Linux kernel record for one contiguous region of a process’s address space, as listed in /proc/<pid>/maps.' },
    TLS: { full: 'Thread-Local Storage', desc: 'Variables that each thread has its own copy of.' },
    LRU: { full: 'Least Recently Used', desc: 'A replacement policy that evicts the item not used for the longest time.' },
    IPI: { full: 'Inter-Processor Interrupt', desc: 'An interrupt one CPU core sends to another, e.g. to flush its TLB.' },
    DMA: { full: 'Direct Memory Access', desc: 'Devices copying data to or from RAM without the CPU doing each byte.' },
    PCIe: { full: 'Peripheral Component Interconnect Express', desc: 'The high-speed bus connecting SSDs, GPUs and network cards to the CPU.' },
    JVM: { full: 'Java Virtual Machine', desc: 'The runtime that executes Java bytecode and manages its garbage-collected heap.' },
  },
};

export default chapter;
