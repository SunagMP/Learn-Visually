import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Interrupts (sequence) ───────────────────────── */
const interrupts: Lesson = {
  id: 'os-interrupts',
  title: 'Polling vs Interrupts',
  minutes: 10,
  level: 'Beginner',
  summary: 'Devices tap the CPU on the shoulder when they need attention, so the CPU never has to keep checking on them.',
  bigIdea: 'An interrupt is like a doorbell: instead of running to the door every second to check for visitors, you get on with your day until it rings.',
  learn: [
    'Why checking a device again and again (polling) wastes time',
    'How an interrupt works like a doorbell for the CPU',
    'What IRQ numbers and interrupt handlers are',
    'Why handlers are split into a quick top half and a later bottom half',
    'How the timer interrupt lets the OS share the CPU fairly',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'kb', label: 'Keyboard', kind: 'keyboard' },
      { id: 'cpu', label: 'CPU', kind: 'cpu' },
      { id: 'k', label: 'Kernel', kind: 'kernel' },
      { id: 'app', label: 'Your app', kind: 'app' },
    ],
    messages: [
      { from: 'cpu', to: 'kb', label: 'Any key yet? (poll)', tone: 'ctrl', detail: 'Asked again and again, 1,000s of times a second' },
      { from: 'kb', to: 'cpu', label: 'No…', tone: 'bad', detail: 'Almost every check is wasted work' },
      { from: 'kb', to: 'cpu', label: 'IRQ 1: key pressed!', tone: 'req', detail: 'Device raises its interrupt line' },
      { from: 'cpu', to: 'k', label: 'Save state, run handler', tone: 'ctrl', detail: 'CPU looks up the handler in the IDT' },
      { from: 'k', to: 'kb', label: 'Read scancode 0x1E', tone: 'data', detail: 'Top half: grab the data, fast' },
      { from: 'k', to: 'cpu', label: 'Ack IRQ, resume old work', tone: 'ok', detail: 'Interrupted code carries on' },
      { from: 'k', to: 'app', label: 'Bottom half: softirq / workqueue', tone: 'ctrl', note: true },
      { from: 'k', to: 'app', label: 'Deliver "a" to read()', tone: 'res', detail: 'Wakes the sleeping app' },
      { from: 'cpu', to: 'k', label: 'Timer tick (every 4 ms)', tone: 'ctrl', detail: 'Local APIC timer, CONFIG_HZ=250' },
      { from: 'k', to: 'app', label: 'Time slice used: switch', tone: 'bad', detail: 'Scheduler may preempt the app' },
    ],
  },
  steps: [
    {
      label: 'Polling',
      tag: 'problem',
      title: 'Are we there yet? Are we there yet?',
      body:
        'Devices like your keyboard are very slow compared with the **CPU** (the chip that runs programs). One simple plan is **polling**: the CPU asks the keyboard “any key yet?” over and over. Almost every answer is “no”. All that asking burns time the CPU could spend running your games and apps.',
      analogy: 'Imagine waiting for a friend by running to the front door every second to peek outside. You can’t do anything else all afternoon.',
      deeper:
        '**Polling** (busy-waiting) means the CPU repeatedly reads a device status register until a “ready” bit is set. A 4 GHz core can execute billions of instructions while a human types one key, so a polling loop for slow devices wastes nearly 100 % of the cycles it spends.\n\nEarly systems and tiny microcontrollers still poll because it is simple and predictable, but a general-purpose OS cannot afford to burn a core per device.',
      scene: { upTo: 2 },
    },
    {
      label: 'Doorbell',
      tag: 'concept',
      title: 'An interrupt is a doorbell',
      body:
        'Instead, the keyboard rings a bell when something happens. This signal is called an **interrupt**. The CPU gets on with its normal work. When the bell rings, it pauses, deals with the key press, and then carries on exactly where it stopped. No more wasted checking!',
      analogy: 'It’s like having a doorbell. You read your book in peace, and only get up when it actually rings.',
      deeper:
        'An **interrupt** is an asynchronous hardware signal. The device asserts an interrupt line (or, on modern PCIe devices, writes a small message to a special address: **MSI/MSI-X**). At the next instruction boundary the CPU stops the current instruction stream, saves enough state (instruction pointer, flags, stack pointer) and jumps to a handler.\n\nThe CPU only does work when there is work to do, which is why idle laptops can sleep the core between events and save battery.',
      callout: { kind: 'key', text: 'Polling = you keep asking. Interrupt = the device tells you. Interrupts free the CPU to do useful work.' },
      scene: { upTo: 3 },
    },
    {
      label: 'IRQ',
      tag: 'concept',
      title: 'Every device has its own bell number',
      body:
        'A computer has many doorbells: keyboard, mouse, disk, network card and more. Each one gets a number called an **IRQ** (interrupt request number). When IRQ 1 rings, the CPU knows it is the keyboard. A small chip called the interrupt controller collects all the bells and passes them to the CPU one at a time.',
      analogy: 'Think of a hotel front desk with a panel of lights, one per room. When light 1 flashes, the receptionist knows exactly which room is calling.',
      deeper:
        'Each interrupt source has an **IRQ** number. On x86 the **APIC** (I/O APIC plus a local APIC per core) routes IRQs to cores and maps them to **vectors** 0–255. Vectors 0–31 are CPU exceptions (page fault is 14); the rest are for devices and inter-processor interrupts.\n\nOn Linux, `cat /proc/interrupts` shows per-CPU counts for every IRQ, and `/proc/irq/N/smp_affinity` controls which cores handle it. On Windows, Device Manager → View → Resources by type lists IRQs.',
      scene: { upTo: 3, hi: [2] },
    },
    {
      label: 'Handler',
      tag: 'technique',
      title: 'Pause, save, jump to the handler',
      body:
        'When the bell rings, the CPU saves a bookmark of what it was doing. Then it looks up a list to find the right **interrupt handler** (a small piece of kernel code for that device). The **kernel** (the boss part of the OS) runs the handler. Afterwards, the CPU opens the bookmark and continues.',
      analogy: 'It’s like putting a bookmark in your book before you answer the door, so you can find your page again afterwards.',
      deeper:
        'The CPU indexes the **IDT** (Interrupt Descriptor Table) with the vector, switches to kernel mode and the kernel stack, and pushes the interrupted context. The kernel’s entry code saves the remaining registers and calls the registered **ISR** (interrupt service routine), e.g. one registered by a driver with `request_irq()`.\n\nWhen the ISR returns, `iret` restores the saved state. The interrupted program never notices, apart from a few microseconds lost.',
      scene: { upTo: 4 },
    },
    {
      label: 'Top half',
      tag: 'technique',
      title: 'The top half: be quick!',
      body:
        'While a handler runs, other bells may have to wait. So the first part, the **top half**, does only the urgent job. Here it grabs the key code from the keyboard and tells the bell “got it”. Then the CPU quickly goes back to what it was doing. The top half takes just a few millionths of a second.',
      analogy: 'When the doorbell rings, you grab the parcel and say thanks. You don’t unpack it on the doorstep while other visitors queue up.',
      deeper:
        'The **top half** (hard IRQ context) runs with that interrupt line masked, often with local interrupts disabled, and cannot sleep. So it must be short: read the device status, copy out data that would otherwise be overwritten (here the scancode), acknowledge the interrupt at the device and controller, and schedule further work.\n\nLong ISRs increase interrupt latency for everything else on that core, which hurts audio, networking and real-time tasks.',
      callout: { kind: 'warn', text: 'A handler that takes too long makes the whole computer feel laggy, because other devices are kept waiting.' },
      scene: { upTo: 6, hi: [4, 5] },
    },
    {
      label: 'Bottom half',
      tag: 'concept',
      title: 'The bottom half: finish the job later',
      body:
        'The slower work is saved for the **bottom half**. This runs a moment later, when nothing is urgent. It turns the key code into the letter “a” and hands it to your app. Your app was asleep, waiting for a key. Now it wakes up and shows the letter on screen.',
      analogy: 'Later, when things are calm, you sit down and unpack the parcel properly, then give the contents to whoever ordered them.',
      deeper:
        'Linux defers work through **softirqs**, **tasklets**, **workqueues** and **threaded IRQs** (`request_threaded_irq()`). Softirqs run soon after the hard IRQ with interrupts enabled; workqueues run in kernel threads and may sleep.\n\nHere the input subsystem translates the scancode to a key event and wakes the task blocked in `read()` on `/dev/input/event*` or the terminal. Windows uses the same idea: an ISR queues a **DPC** (Deferred Procedure Call).',
      scene: { upTo: 8, hi: [6, 7] },
    },
    {
      label: 'Timer',
      tag: 'concept',
      title: 'The timer bell keeps things fair',
      body:
        'One special bell rings by itself: the **timer interrupt**. It goes off every few thousandths of a second. Each time, the kernel checks: has this program had its turn on the CPU for long enough? If so, it can switch to another program. That is how one CPU seems to run many apps at once.',
      analogy: 'It’s like a school bell that rings at the end of each lesson. Even if a teacher wants to keep talking, the bell says it’s time to switch.',
      deeper:
        'Each core has a programmable timer (the local APIC timer on x86, the generic timer on ARM). With `CONFIG_HZ=250` the classic tick fires every 4 ms; modern kernels are **tickless** (`NO_HZ`), programming the next timer only when needed.\n\nOn each tick the scheduler updates the running task’s runtime and sets a “need resched” flag if another task should run. This is what makes **preemptive multitasking** possible: a program stuck in `while(1);` still gets interrupted.',
      callout: { kind: 'key', text: 'Without the timer interrupt, a program that never gave up the CPU could freeze the whole computer.' },
      scene: { upTo: 10, hi: [8, 9] },
    },
    {
      label: 'Trade-off',
      tag: 'tradeoff',
      title: 'Sometimes polling wins',
      body:
        'Bells have a cost too: every ring means pausing and saving a bookmark. A super-fast network card may get a million messages a second. A million bells would drown the CPU! So for very busy devices, the OS switches to polling for a while. When things calm down, it goes back to bells.',
      analogy: 'If visitors arrive every few seconds, you stop waiting for the bell. You just stand at the open door and greet them as they come.',
      deeper:
        'Each interrupt costs roughly 1–5 µs of context save, cache disturbance and handler work. At very high rates this causes an **interrupt storm** or livelock. Solutions:\n\n- **Interrupt coalescing**: the device fires once per batch of packets.\n- **NAPI** (Linux networking): after the first IRQ, the driver disables interrupts and polls until the queue drains.\n- **io_uring SQPOLL**, **DPDK** and **SPDK** poll from user space for the lowest latency, dedicating cores to it.',
      scene: { upTo: 10, hi: [0, 1] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Polling** keeps asking; it wastes CPU time on slow devices.\n- An **interrupt** is a doorbell from a device.\n- Each device has an **IRQ** number and a **handler**.\n- The **top half** is quick; the **bottom half** finishes later.\n- The **timer interrupt** lets the OS swap programs fairly.',
      deeper:
        '- Interrupts are asynchronous signals routed by the APIC to vectors in the IDT.\n- The CPU saves context, runs the ISR in kernel mode, then returns with `iret`.\n- Split work: hard IRQ (fast, can’t sleep) vs softirq / tasklet / workqueue / threaded IRQ (Windows: ISR + DPC).\n- The timer interrupt drives preemptive scheduling; tickless kernels program it on demand.\n- Very high event rates switch to polling (NAPI, coalescing, io_uring, DPDK).\n\nTry it: `watch -n1 cat /proc/interrupts` and move your mouse.',
      scene: { upTo: 10 },
    },
  ],
  devNotes: [
    '`cat /proc/interrupts` and `/proc/softirqs` show which devices and softirqs are busy; `mpstat -I SUM 1` gives interrupt rates per CPU.',
    'For low-latency network servers, spread NIC queues over cores with `irqbalance` or explicit `smp_affinity`, and keep your hot threads off those cores.',
    'In driver or embedded code, never sleep, allocate with `GFP_KERNEL` or take a mutex inside a hard IRQ handler; defer that work to a threaded IRQ or workqueue.',
    'User-space “interrupts” are signals (`SIGINT` from Ctrl+C, `SIGALRM`); signal handlers have the same rule: do minimal, async-signal-safe work.',
  ],
  interview: [
    {
      q: 'What is the difference between polling and interrupt-driven I/O?',
      a: 'With **polling** the CPU repeatedly checks a device status register, which is simple and low-latency but wastes cycles when events are rare. With **interrupts** the device signals the CPU when it needs service, so the CPU does other work meanwhile, at the cost of a context save per event. High-rate devices often use a hybrid: interrupt to start, then poll while busy (Linux NAPI).',
    },
    {
      q: 'Why are interrupt handlers split into top and bottom halves?',
      a: 'The top half runs in hard IRQ context with that line (often all local interrupts) masked and cannot sleep, so it must be very short to keep interrupt latency low. It acknowledges the device and captures volatile data. The heavier processing runs later in a bottom half (softirq, tasklet, workqueue or threaded IRQ) with interrupts enabled, and in workqueues it may even sleep.',
    },
    {
      q: 'What is the difference between an interrupt, an exception and a system call?',
      a: 'An **interrupt** is asynchronous and comes from hardware (disk, NIC, timer). An **exception** is synchronous and caused by the current instruction, such as a page fault or divide by zero. A **system call** is a deliberate, synchronous trap into the kernel (`syscall` on x86-64). All three enter the kernel through the same kind of vector table and save the interrupted context.',
    },
  ],
  pitfalls: [
    'Thinking interrupts are always better than polling: at millions of events per second, per-interrupt overhead dominates and polling wins.',
    'Doing heavy work (logging, allocation, locks that may sleep) in an interrupt or signal handler, which leads to latency spikes or deadlocks.',
    'Forgetting that the timer interrupt is what enforces time slices; disabling interrupts for long periods breaks scheduling and timekeeping.',
  ],
};

/* ───────────────────────── Lesson: Drivers, DMA & caching (topology) ───────────────────────── */
const dmaDrivers: Lesson = {
  id: 'os-dma-drivers',
  title: 'Drivers, DMA & the Page Cache',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Drivers translate the OS’s requests into each device’s own language, DMA moves data without the CPU copying every byte, and the page cache keeps recent file data in fast memory.',
  bigIdea: 'Reading a file is like a restaurant: the waiter (driver) translates your order for the kitchen (device), a delivery cart (DMA) carries the food so the manager (CPU) doesn’t, and popular dishes wait warm on the counter (page cache).',
  learn: [
    'Why every device needs a driver that speaks its language',
    'What a device controller is, and how memory-mapped I/O lets the CPU talk to it',
    'How DMA moves data without the CPU copying every byte',
    'How buffering and the page cache make files fast',
    'Why written data may not be on the disk yet, and what `fsync` does',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'app', x: 140, y: 70, label: 'Your app', sub: 'read(fd, buf, 4096)', info: 'A normal program asking for 4 KB of a file.' },
      { id: 'kernel', kind: 'kernel', x: 140, y: 190, label: 'Kernel', sub: 'VFS + block layer', info: 'Turns “bytes of a file” into “blocks on a device”.' },
      { id: 'cache', kind: 'ram', x: 360, y: 190, label: 'Page cache', sub: 'file pages in RAM', info: 'Recently used file data kept in spare RAM. Shows as “buff/cache” in `free -h`.' },
      { id: 'driver', kind: 'kernel', x: 580, y: 190, label: 'NVMe driver', sub: 'speaks the SSD’s language', info: 'Kernel code that knows the exact commands and registers of this device type.' },
      { id: 'ram', kind: 'ram', x: 140, y: 320, label: 'RAM', info: 'Main memory. DMA writes data straight here.' },
      { id: 'cpu', kind: 'cpu', x: 360, y: 380, label: 'CPU', info: 'Runs programs. With DMA it does not copy each byte itself.' },
      { id: 'disk', kind: 'disk', x: 580, y: 320, label: 'NVMe SSD', sub: 'controller + flash', info: 'The device. Its controller is a small computer that runs the device.' },
    ],
    links: [
      { from: 'app', to: 'kernel', label: 'syscall' },
      { from: 'kernel', to: 'cache' },
      { from: 'cache', to: 'driver', label: 'miss → I/O' },
      { from: 'driver', to: 'disk', label: 'MMIO / IRQ' },
      { from: 'cache', to: 'ram', dashed: true, label: 'lives in' },
      { from: 'disk', to: 'cpu' },
      { from: 'cpu', to: 'ram' },
      { from: 'ram', to: 'disk', label: 'DMA over PCIe' },
    ],
  },
  steps: [
    {
      label: 'The gap',
      tag: 'problem',
      title: 'Every device speaks a different language',
      body:
        'Your app asks the **kernel** (the boss part of the OS) for part of a file. But the file lives on an **SSD** (a fast storage chip), and there are thousands of SSD, printer and camera models. Each one has its own commands. The kernel can’t possibly know them all by heart. So who does the talking?',
      analogy: 'Imagine a restaurant manager taking orders for a kitchen where every chef speaks a different language. The manager needs a translator for each chef.',
      deeper:
        'User code calls `read(fd, buf, 4096)`. The **VFS** (Virtual File System) maps the file offset to a filesystem block, and the block layer turns that into a request for sectors on a block device.\n\nBut every device family has its own register layout, command format and error codes. Hard-coding all of them into the core kernel would be impossible to maintain, so the kernel defines generic interfaces (block, network, input, sound) and leaves device specifics to drivers.',
      scene: {
        hide: ['driver', 'cache'],
        active: ['app', 'kernel', 'disk'],
        packets: [{ path: ['app', 'kernel'], label: 'read()', tone: 'req' }],
        notes: [{ at: 'kernel', text: 'How do I talk\nto this SSD?', pos: 'right' }],
      },
    },
    {
      label: 'Driver',
      tag: 'concept',
      title: 'A driver is a translator',
      body:
        'A **device driver** is a piece of code that knows one kind of device really well. The kernel says something simple, like “read block 42”. The driver turns that into the exact commands this SSD understands. Swap in a different SSD, and only the driver changes. Your app and the kernel stay the same.',
      analogy: 'It’s like a waiter who speaks the chef’s language. You say “one pizza please”, and the waiter tells the kitchen exactly how this chef likes orders written.',
      deeper:
        'A **driver** implements a kernel interface (e.g. `struct block_device_operations`, `struct net_device_ops`) for specific hardware. On Linux most drivers are **loadable kernel modules**: `lsmod` lists them, `modinfo nvme` describes one, and `lspci -k` shows which driver is bound to each PCI device.\n\nWindows uses kernel-mode drivers under the WDM/KMDF frameworks (plus user-mode UMDF drivers); macOS uses DriverKit extensions. Because drivers run in kernel mode, a buggy driver can crash the whole system.',
      callout: { kind: 'tip', text: 'When a new gadget “needs drivers”, it means the OS needs a translator for it.' },
      scene: {
        dim: ['cache'],
        active: ['driver'],
        packets: [{ path: ['kernel', 'cache', 'driver'], label: 'read block 42', tone: 'req' }],
        notes: [{ at: 'driver', text: 'I speak NVMe!', pos: 'top', tone: 'ok' }],
      },
    },
    {
      label: 'Controller',
      tag: 'concept',
      title: 'Inside the device: a tiny computer',
      body:
        'The driver doesn’t touch the storage chips directly. It talks to the device’s **controller**: a tiny computer inside the SSD. The controller has a few special mailboxes called **registers**. The driver drops a command in, like “read block 42 into this spot in memory”. The controller does the hard work itself.',
      analogy: 'The waiter doesn’t cook. He pins the order slip on the kitchen board, and the head chef takes it from there.',
      deeper:
        'A **device controller** has its own processor and firmware plus a set of **registers**: command, status, data and configuration. An NVMe SSD’s controller manages flash translation, wear levelling and error correction internally.\n\nNVMe uses **submission and completion queues** in RAM (up to 64K queues of 64K entries). The driver writes a 64-byte command into a submission queue, then rings a **doorbell register** to tell the controller there is work.',
      scene: {
        active: ['driver', 'disk'],
        hot: ['driver-disk'],
        packets: [{ path: ['driver', 'disk'], label: 'NVMe READ cmd', tone: 'ctrl' }],
        notes: [{ at: 'disk', text: 'Controller: a tiny\ncomputer in the SSD', pos: 'right' }],
      },
    },
    {
      label: 'MMIO',
      tag: 'technique',
      title: 'Talking to a device like it’s memory',
      body:
        'How does the driver reach those mailboxes? With **memory-mapped I/O**: some memory addresses don’t lead to **RAM** (the computer’s working memory) at all. They lead to the device’s registers instead. Writing a number to that address is like ringing the device’s bell. Reading it tells you how the device is doing.',
      analogy: 'Think of a row of postboxes outside the restaurant. Most are for houses, but a few go straight into the kitchen. Drop a note in one of those, and the chef gets it.',
      deeper:
        'With **MMIO**, device registers are mapped into the physical address space through PCIe **BARs** (Base Address Registers). The kernel maps them with `ioremap()` and accesses them with `readl()`/`writel()`, which prevent the compiler and CPU from reordering or caching the accesses.\n\nThe older alternative, **port-mapped I/O**, uses separate x86 `in`/`out` instructions and a 64K port space. See the map with `cat /proc/iomem` and `cat /proc/ioports` (as root).',
      scene: {
        active: ['driver', 'disk'],
        hot: ['driver-disk'],
        packets: [{ path: ['driver', 'disk'], label: 'write doorbell', tone: 'ctrl' }],
        tables: [
          {
            title: 'Physical address map',
            cols: ['Address', 'Leads to'],
            rows: [
              ['0x0000_0000…', 'RAM'],
              ['0xFB00_0000', 'GPU registers'],
              ['0xFC00_0000', 'NVMe registers'],
              ['0xFEE0_0000', 'Local APIC'],
            ],
            hi: [2],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'CPU copy',
      tag: 'problem',
      title: 'Copying every byte by hand is slow',
      body:
        'Now the data must travel from the SSD into memory. The old way: the CPU picks up each **byte** (one tiny piece of data) from the device and puts it in RAM, one after another. A big file has billions of bytes. The CPU would be stuck doing nothing but carrying data around.',
      analogy: 'Imagine the restaurant manager carrying every single chip from the kitchen to the tables, one chip at a time. Nobody else gets served.',
      deeper:
        '**Programmed I/O** (PIO) means the CPU executes a load from the device register and a store to RAM for every word. At a few bytes per instruction, a 3 GB/s SSD would need an entire core (or several) just to move data, plus every byte would pollute the CPU caches.\n\nPIO survives for tiny transfers and simple devices (some UARTs, legacy IDE PIO modes), but anything fast uses DMA.',
      scene: {
        active: ['cpu'],
        hot: ['disk-cpu', 'cpu-ram'],
        packets: [
          { path: ['disk', 'cpu', 'ram'], label: 'byte 1', tone: 'data' },
          { path: ['disk', 'cpu', 'ram'], label: 'byte 2', tone: 'data', delay: 0.5 },
          { path: ['disk', 'cpu', 'ram'], label: 'byte 3', tone: 'data', delay: 1.0 },
        ],
        notes: [{ at: 'cpu', text: 'Busy copying\nevery byte 😩', tone: 'bad', pos: 'left' }],
      },
    },
    {
      label: 'DMA',
      tag: 'technique',
      title: 'DMA: the delivery cart',
      body:
        'With **DMA** (direct memory access), the CPU just says: “SSD, please put block 42 at this spot in RAM, and ring me when done.” The device copies the whole block into memory by itself. Meanwhile, the CPU runs other programs. At the end, the SSD sends an **interrupt** (a doorbell signal) to say “finished!”',
      analogy: 'It’s like the kitchen sending a whole trolley of food straight to the table. The manager is free to greet guests and only hears a bell when it arrives.',
      deeper:
        'With **DMA** the device is a **bus master**: it reads or writes RAM directly over PCIe. The driver gives it a list of physical (or IOMMU-translated) addresses, a **scatter-gather list**, and the controller transfers the data, then posts a completion entry and raises an MSI-X interrupt.\n\nThe **IOMMU** (Intel VT-d, AMD-Vi) restricts which memory a device may touch, protecting against buggy or malicious devices. Drivers use the DMA API (`dma_map_single()`, `dma_alloc_coherent()`).',
      callout: { kind: 'key', text: 'With DMA, the CPU only gives the order and hears “done”. The device moves the data itself.' },
      scene: {
        active: ['disk', 'ram'],
        hot: ['ram-disk'],
        packets: [
          { path: ['disk', 'ram'], label: '4 KB via DMA', tone: 'data' },
          { path: ['disk', 'driver'], label: 'IRQ: done!', tone: 'ctrl', delay: 1.4 },
        ],
        notes: [{ at: 'cpu', text: 'Free to run\nother programs 🎉', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Buffering',
      tag: 'concept',
      title: 'Buffers smooth out speed differences',
      body:
        'The data first lands in a **buffer** (a waiting area in memory). Then it is copied into your app’s own memory. Why the waiting area? Devices and apps work at different speeds and in different sizes. The SSD likes big blocks. Your app might want just 10 bytes. The buffer lets each side work its own way.',
      analogy: 'It’s like the serving counter between kitchen and dining room. The chef puts out big trays, and the waiter takes a plate at a time.',
      deeper:
        '**Buffering** decouples producer and consumer: it absorbs speed mismatches (network bursts vs a slow app), size mismatches (4 KB device blocks vs small `read()`s) and lets DMA target stable kernel memory.\n\nThe kernel then copies into the user buffer (`copy_to_user()`). That extra copy costs CPU time, so high-throughput code uses **zero-copy** paths: `sendfile()`, `splice()`, `mmap()`, or `O_DIRECT` to bypass the cache. User-space libraries (stdio’s `FILE*`, Java’s `BufferedReader`) add their own buffers to avoid a syscall per byte.',
      scene: {
        dim: ['cpu', 'disk'],
        hot: ['cache-ram', 'kernel-cache', 'app-kernel'],
        packets: [{ path: ['ram', 'cache', 'kernel', 'app'], label: 'copy to buf', tone: 'res' }],
      },
    },
    {
      label: 'Page cache',
      tag: 'technique',
      title: 'The page cache remembers recent files',
      body:
        'The kernel keeps a copy of recently used file pieces in spare RAM. This is the **page cache**. If you read the same file again, the data comes straight from memory. Reading RAM is about **1,000 times** faster than an SSD. That’s why a program often starts faster the second time you open it.',
      analogy: 'Think of popular dishes kept warm on the counter. When someone orders one again, the waiter grabs it right away instead of asking the kitchen to cook it.',
      deeper:
        'Linux caches file data in 4 KB pages indexed by (inode, offset). A hit costs ~100 ns; an NVMe read ~50–100 µs; a spinning disk ~5–10 ms. The cache uses otherwise idle RAM and is evicted under memory pressure (an LRU-like active/inactive list).\n\n`free -h` shows it as **buff/cache**, and most of it counts as **available**. `vmtouch` or `fincore` show which files are cached; `echo 3 > /proc/sys/vm/drop_caches` (root) empties it for cold-cache benchmarks. Windows calls this the **standby list**.',
      callout: { kind: 'tip', text: 'Lots of RAM “used” by cache is good news. The OS hands it back to apps the moment they need it.' },
      scene: {
        dim: ['disk', 'driver', 'cpu'],
        active: ['cache'],
        packets: [
          { path: ['app', 'kernel', 'cache'], label: 'read again', tone: 'req' },
          { path: ['cache', 'kernel', 'app'], label: 'cache hit ⚡', tone: 'ok', delay: 2.2 },
        ],
        tables: [
          {
            title: 'free -h',
            cols: ['', 'value'],
            rows: [
              ['total', '16Gi'],
              ['used', '5.1Gi'],
              ['buff/cache', '7.8Gi'],
              ['available', '10Gi'],
            ],
            hi: [2],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Write-back',
      tag: 'tradeoff',
      title: 'Saved… but not on the disk yet',
      body:
        'Writing works the same way. When your app saves, the data goes into the page cache first, and the app carries on right away. The kernel writes it to the SSD a few seconds later. That is fast, but if the power cuts out first, the newest data is lost. Important apps ask the kernel to write it **now**.',
      analogy: 'It’s like the waiter jotting your order on a notepad and promising to give it to the kitchen soon. If he drops the notepad, your order is gone.',
      deeper:
        '**Write-back caching**: `write()` copies into the page cache and marks pages **dirty**; kernel flusher threads write them out after ~30 s (`vm.dirty_expire_centisecs`) or when dirty memory exceeds `vm.dirty_ratio`.\n\nTo make data durable, call `fsync(fd)` (or `fdatasync`); on Windows, `FlushFileBuffers`. Databases call `fsync` on their write-ahead log at every commit. Note the SSD has its own volatile cache too; `fsync` asks the device to flush it as well.',
      callout: { kind: 'warn', text: 'A finished “save” does not always mean the data is safely on disk. Unplugging a USB stick without ejecting can lose files.' },
      scene: {
        dim: ['cpu'],
        hot: ['cache-driver', 'driver-disk'],
        packets: [
          { path: ['app', 'kernel', 'cache'], label: 'write()', tone: 'req' },
          { path: ['cache', 'driver', 'disk'], label: 'flush later', tone: 'data', delay: 2.6 },
        ],
        notes: [{ at: 'cache', text: 'dirty pages:\nnot on SSD yet', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **driver** translates the kernel’s requests for one kind of device.\n- The device’s **controller** is a tiny computer with registers.\n- **Memory-mapped I/O** lets the CPU reach those registers like memory.\n- **DMA** moves data without the CPU copying each byte.\n- The **page cache** keeps file data in RAM; `fsync` forces writes to disk.',
      deeper:
        '- Drivers implement generic kernel interfaces for specific hardware (`lspci -k`, `lsmod`).\n- Controllers expose registers via MMIO (PCIe BARs) or port I/O; NVMe uses queues + doorbells.\n- DMA (bus mastering, scatter-gather, IOMMU-protected) + completion interrupts replace PIO.\n- Buffering absorbs speed/size mismatches; zero-copy paths avoid extra copies.\n- The page cache gives ~1000× faster re-reads; write-back means durability requires `fsync`.\n\nTry it: `cat bigfile > /dev/null` twice with `time` and compare.',
      scene: { active: ['app', 'kernel', 'cache', 'driver', 'disk', 'ram'] },
    },
  ],
  devNotes: [
    'Benchmark I/O cold and warm: the second run usually measures the page cache, not the disk. Use `fio` with `--direct=1` to bypass it.',
    'Call `fsync()` (and `fsync` the directory after creating or renaming a file) when durability matters; write-to-temp + `rename()` is the standard atomic-save pattern.',
    'Avoid tiny unbuffered writes: one `write()` syscall per line can be 10–100× slower than buffered output.',
    'Use `iostat -x 1`, `iotop` and `vmstat 1` (the `bi`/`bo` and `wa` columns) to see whether a slow service is I/O-bound.',
    'For serving static files, `sendfile()` (used by nginx) avoids copying data through user space.',
  ],
  interview: [
    {
      q: 'What is DMA and why is it important?',
      a: '**Direct Memory Access** lets a device transfer data to or from RAM without the CPU moving each word. The driver programs the device with buffer addresses (often a scatter-gather list), the device masters the bus, and it raises an interrupt on completion. This frees the CPU for other work and avoids cache pollution. The IOMMU restricts which memory each device can access.',
    },
    {
      q: 'Explain memory-mapped I/O versus port-mapped I/O.',
      a: 'With **MMIO**, device registers appear at physical addresses, so ordinary load/store instructions reach the device; the kernel maps them uncached and uses barriers/`readl`/`writel` to preserve ordering. **Port-mapped I/O** uses a separate address space and special instructions (`in`/`out` on x86). Modern PCIe devices are almost entirely MMIO; port I/O remains for legacy devices.',
    },
    {
      q: 'Your app’s `write()` returned successfully, then the machine lost power and the data was gone. Why?',
      a: '`write()` normally just copies data into the page cache and marks it dirty; the kernel flushes it later (write-back). Until then the data exists only in RAM. To guarantee durability, call `fsync()`/`fdatasync()` (which also flushes the device’s volatile cache), open with `O_SYNC`/`O_DSYNC`, or rely on a database that does so at commit.',
    },
    {
      q: 'What is the page cache and how does it show up in memory statistics?',
      a: 'It is the kernel’s cache of file contents in otherwise free RAM, used for both reads and buffered writes. In `free -h` it appears under **buff/cache**; most of it is reclaimable and is counted in **available**. High cache usage is healthy, not a memory leak. It is evicted under pressure, and `O_DIRECT` bypasses it.',
    },
  ],
  pitfalls: [
    'Panicking that “Linux ate my RAM”: memory used by the page cache is reclaimable and is the OS doing its job.',
    'Assuming data is durable after `write()` or `close()`; only `fsync` (or sync flags) gives that guarantee.',
    'Benchmarking file reads only once and attributing cache speed to the disk.',
    'Thinking drivers are “just apps”: most run in kernel mode, so a faulty driver can crash or compromise the whole system.',
  ],
};

/* ───────────────────────── Lesson: Putting it together (topology + metrics) ───────────────────────── */
const runAProgram: Lesson = {
  id: 'os-run-a-program',
  title: 'Putting It Together: Running a Program',
  minutes: 14,
  level: 'Intermediate',
  summary: 'Follow one program from the moment you type `./app` to the moment it exits, and see every OS idea from this course working together.',
  bigIdea: 'Running a program is like putting on a school play: the shell books the stage, the kernel builds the set, the loader hands out the scripts, the scheduler calls “you’re on!”, and the play ends with a bow.',
  learn: [
    'How the shell uses `fork` and `exec` to start a new program',
    'How the loader maps an executable file (ELF or PE) into memory',
    'What dynamic linking does with shared libraries',
    'Why the code is loaded lazily through page faults',
    'How the scheduler, syscalls and exit finish the story',
  ],
  metrics: ['Stage', 'Elapsed', 'Page faults'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'user', x: 90, y: 70, label: 'You', sub: 'types ./app', info: 'The person at the keyboard.' },
      { id: 'shell', kind: 'app', x: 260, y: 70, label: 'Shell', sub: 'bash, PID 100', info: 'Reads your command line and starts programs.' },
      { id: 'child', kind: 'process', x: 450, y: 70, label: 'New process', sub: 'PID 4242', info: 'Starts as a copy of the shell, then becomes your app.' },
      { id: 'term', kind: 'laptop', x: 640, y: 70, label: 'Terminal', sub: 'screen output', info: 'Where the app’s output appears.' },
      { id: 'exe', kind: 'file', x: 90, y: 200, label: 'app', sub: 'ELF file on disk', info: 'The executable file: headers, code and data.' },
      { id: 'kernel', kind: 'kernel', x: 260, y: 200, label: 'Kernel', info: 'Creates the process, maps memory, handles faults and syscalls.' },
      { id: 'loader', kind: 'app', x: 450, y: 200, label: 'Dynamic loader', sub: 'ld-linux.so', info: 'Runs first inside the new process to link shared libraries.' },
      { id: 'libc', kind: 'file', x: 640, y: 200, label: 'libc.so.6', sub: 'shared library', info: 'The C library shared by almost every program.' },
      { id: 'ram', kind: 'ram', x: 260, y: 340, label: 'RAM', sub: 'page frames', info: 'Physical memory where code pages land when first touched.' },
      { id: 'queue', kind: 'queue', x: 450, y: 340, label: 'Run queue', info: 'Processes ready to run, waiting for a CPU.' },
      { id: 'cpu', kind: 'cpu', x: 640, y: 340, label: 'CPU core', info: 'Runs the app’s instructions.' },
    ],
    links: [
      { from: 'user', to: 'shell' },
      { from: 'shell', to: 'kernel', label: 'syscalls' },
      { from: 'shell', to: 'child', dashed: true, label: 'fork' },
      { from: 'child', to: 'kernel', label: 'execve' },
      { from: 'exe', to: 'kernel' },
      { from: 'kernel', to: 'ram' },
      { from: 'exe', to: 'ram', dashed: true },
      { from: 'child', to: 'loader', dashed: true },
      { from: 'loader', to: 'libc', label: 'mmap' },
      { from: 'kernel', to: 'queue' },
      { from: 'queue', to: 'cpu' },
      { from: 'cpu', to: 'kernel', label: 'fault / syscall' },
      { from: 'child', to: 'term', label: 'write()' },
    ],
  },
  steps: [
    {
      label: 'Enter',
      tag: 'problem',
      title: 'You type ./app and press Enter',
      body:
        'Your program is just a file sitting on the disk. It isn’t running yet. Something must turn that file into a living **process** (a running program with its own memory). You type `./app` into the **shell** (the program that reads your commands). Let’s follow every step until the program finishes.',
      analogy: 'Imagine a play script sitting on a shelf. It is only words on paper until someone books a stage, builds the set and calls the actors on.',
      deeper:
        'An **executable** is a file in a format the OS loader understands: **ELF** on Linux, **PE** on Windows (`.exe`), **Mach-O** on macOS. It contains headers, machine code (`.text`), initialised data (`.data`), and metadata about required libraries.\n\nThe shell (bash, zsh, PowerShell) reads the line, expands variables and globs, and decides `./app` is an external command rather than a builtin. Double-clicking in a GUI does the same through the desktop shell (Explorer, Finder, a Linux launcher).',
      scene: {
        hide: ['child', 'loader', 'libc'],
        active: ['user', 'shell', 'exe'],
        packets: [{ path: ['user', 'shell'], label: './app ⏎', tone: 'req' }],
      },
      metrics: { Stage: 'Typed', Elapsed: '0 ms', 'Page faults': '0' },
    },
    {
      label: 'fork',
      tag: 'technique',
      title: 'fork: the shell makes a copy of itself',
      body:
        'The shell asks the kernel for `fork()`. The kernel makes a new process that is a copy of the shell, with its own **PID** (process ID number), here 4242. It doesn’t really copy all the memory. Both share it until one of them changes something. So the copy takes well under a millisecond.',
      analogy: 'It’s like a stage manager cloning themselves. The clone will soon change costume and become the actor.',
      deeper:
        '`fork()` (on Linux implemented via `clone()`) creates a child with a copy of the parent’s file descriptors, environment and address space. Pages are shared **copy-on-write**, so only the page tables are duplicated; a 50 MB shell forks in tens of microseconds.\n\nThe parent gets the child’s PID back; the child gets 0. Shells often use `vfork()` or `posix_spawn()` for even less overhead. Windows has no fork: `CreateProcess()` creates and loads the new program in one call.',
      scene: {
        hide: ['loader', 'libc'],
        active: ['shell', 'child'],
        packets: [
          { path: ['shell', 'kernel'], label: 'fork()', tone: 'ctrl' },
          { path: ['shell', 'child'], label: 'copy (COW)', tone: 'ok', delay: 1.3 },
        ],
      },
      metrics: { Stage: 'fork', Elapsed: '0.1 ms' },
    },
    {
      label: 'exec',
      tag: 'technique',
      title: 'exec: swap in the new program',
      body:
        'The copy now calls `execve("./app")`. This tells the kernel: “throw away my old memory and become this program instead.” The kernel opens the file and reads its header, a small label at the front. The header says what kind of file it is, and where the code and data are.',
      analogy: 'The clone takes off the manager’s clothes and puts on the actor’s costume. Same person, totally new role.',
      deeper:
        '`execve()` keeps the PID and open file descriptors (unless marked `O_CLOEXEC`) but discards the old address space. The kernel checks permissions (the execute bit, `noexec` mounts), then reads the **ELF header**: magic bytes `7F 45 4C 46`, architecture, entry point, and the **program headers** listing loadable segments and the `PT_INTERP` interpreter (e.g. `/lib64/ld-linux-x86-64.so.2`).\n\nInspect one yourself with `readelf -h -l /bin/ls` or `file /bin/ls`.',
      callout: { kind: 'key', text: '**fork** makes a new process. **exec** puts a new program inside it. Together they start every program on Linux.' },
      scene: {
        hide: ['loader', 'libc', 'queue', 'cpu'],
        active: ['child', 'exe'],
        packets: [
          { path: ['child', 'kernel'], label: 'execve("./app")', tone: 'req' },
          { path: ['exe', 'kernel'], label: 'ELF header', tone: 'data', delay: 1.3 },
        ],
        tables: [
          {
            title: 'readelf -h app',
            cols: ['Field', 'Value'],
            rows: [
              ['Magic', '7F 45 4C 46'],
              ['Type', 'DYN (PIE)'],
              ['Machine', 'x86-64'],
              ['Entry', '0x1040'],
            ],
            corner: 'br',
          },
        ],
      },
      metrics: { Stage: 'execve', Elapsed: '0.3 ms' },
    },
    {
      label: 'Map',
      tag: 'concept',
      title: 'The loader maps the file into memory',
      body:
        'The kernel now builds the new program’s memory. It **maps** the file: it marks which parts of memory belong to the code and which to the data. Here’s the surprise: it doesn’t copy anything yet! It just writes a plan. It also sets up a **stack** (scratch space) holding your command-line words.',
      analogy: 'It’s like drawing the set on the stage floor with chalk: “the castle goes here, the forest there.” The real scenery arrives only when an actor needs it.',
      deeper:
        'For each `PT_LOAD` segment the kernel creates a **VMA** (virtual memory area) with the right permissions: `.text` as `r-x`, `.rodata` as `r--`, `.data`/`.bss` as `rw-`. With ASLR, the base addresses are randomised. It also sets up the stack (with `argv`, `envp` and the auxiliary vector) and the heap start.\n\nNo file data is read at this point; the page table entries are simply absent. You can see the result in `/proc/<pid>/maps` or with `pmap <pid>`.',
      scene: {
        hide: ['loader', 'libc', 'queue', 'cpu'],
        active: ['kernel', 'ram'],
        hot: ['kernel-ram'],
        packets: [{ path: ['kernel', 'ram'], label: 'map segments', tone: 'ctrl' }],
        tables: [
          {
            title: 'Memory map (plan only)',
            cols: ['Region', 'Perms'],
            rows: [
              ['.text (code)', 'r-x'],
              ['.data / .bss', 'rw-'],
              ['heap', 'rw-'],
              ['stack', 'rw-'],
            ],
            hi: [0],
            corner: 'br',
          },
        ],
      },
      metrics: { Stage: 'Mapped', Elapsed: '0.5 ms' },
    },
    {
      label: 'Linking',
      tag: 'technique',
      title: 'Dynamic linking: borrowing shared tools',
      body:
        'Most programs don’t carry every tool inside them. They borrow common ones, like “print text”, from **shared libraries** (tool kits that many programs use). A helper called the **dynamic loader** runs first. It finds the libraries, maps them into memory and connects your program’s calls to them. Then it jumps to your code.',
      analogy: 'Instead of every actor bringing their own ladder, the theatre has one shared ladder. A stagehand tells each actor where to find it.',
      deeper:
        'The kernel actually starts the **interpreter** named in `PT_INTERP`, `ld-linux-x86-64.so.2`. It reads the `DT_NEEDED` entries, finds libraries via `RPATH`, `LD_LIBRARY_PATH`, `/etc/ld.so.cache`, maps them with `mmap()`, applies relocations, and fills the **GOT**. Function calls go through **PLT** stubs, often bound lazily on first call (unless `-z now`/full RELRO).\n\nThen it runs library constructors and jumps to `_start` → `__libc_start_main` → `main`. List dependencies with `ldd ./app`; Windows does the same with DLLs and the import table.',
      scene: {
        hide: ['queue', 'cpu'],
        active: ['loader', 'libc'],
        packets: [
          { path: ['child', 'loader'], label: 'start ld.so', tone: 'ctrl' },
          { path: ['loader', 'libc'], label: 'mmap libc', tone: 'data', delay: 1.3 },
        ],
        notes: [{ at: 'libc', text: 'printf, malloc,\nopen… live here', pos: 'bottom' }],
      },
      metrics: { Stage: 'Linked', Elapsed: '1.2 ms', 'Page faults': '~40' },
    },
    {
      label: 'Schedule',
      tag: 'concept',
      title: 'The scheduler says “you’re on!”',
      body:
        'The process is ready, but it still needs a turn on the **CPU** (the chip that runs instructions). The kernel puts it in the **run queue**, a waiting line of ready programs. When a CPU core is free, the **scheduler** (the part that decides who runs next) picks it. Now your code really starts running.',
      analogy: 'The actor waits in the wings with the others. The stage manager calls “you’re on!” when the stage is free.',
      deeper:
        'After `execve` returns to user mode the task is **runnable**. Linux’s **EEVDF** scheduler (the successor to CFS since 6.6) keeps runnable tasks per core and picks the one with the earliest virtual deadline; a newly started task gets a fair share right away.\n\nOn a busy machine it may wait a few milliseconds; on an idle one, microseconds. `ps -o pid,stat,psr,cmd -p 4242` shows its state (`R` = running/runnable) and which core it is on.',
      scene: {
        active: ['queue', 'cpu'],
        hot: ['kernel-queue', 'queue-cpu'],
        packets: [{ path: ['kernel', 'queue', 'cpu'], label: 'PID 4242 ready', tone: 'ok' }],
      },
      metrics: { Stage: 'Running', Elapsed: '1.3 ms' },
    },
    {
      label: 'Faults',
      tag: 'technique',
      title: 'Page faults bring the code in',
      body:
        'The CPU jumps to the first instruction… but it isn’t in RAM yet! That causes a **page fault**: a signal that says “this piece of memory is missing”. The kernel quickly loads that piece (a **page**, 4 KB) from the file and lets the CPU try again. Only the parts actually used ever get loaded.',
      analogy: 'The actor walks to where the castle should be, and finds only chalk. A stagehand rushes in with that one piece of scenery, and the play carries on.',
      deeper:
        'The first instruction fetch hits a non-present page and raises a **page fault** (#PF, vector 14). The handler finds the VMA, sees a file-backed page, and either maps it straight from the **page cache** (a **minor** fault, ~1 µs) or issues disk I/O first (a **major** fault, ~100 µs on NVMe). Then the instruction restarts.\n\nThis **demand paging** keeps startup cheap. Kernels also read ahead neighbouring pages. Count them with `/usr/bin/time -v ./app` (major/minor faults) or `perf stat -e page-faults`.',
      callout: { kind: 'tip', text: 'Opening a program the second time is faster because its pages are still in the page cache.' },
      scene: {
        active: ['cpu', 'ram', 'exe'],
        hot: ['cpu-kernel', 'exe-ram'],
        packets: [
          { path: ['cpu', 'kernel'], label: 'page fault @main', tone: 'bad' },
          { path: ['exe', 'ram'], label: 'load 4 KB page', tone: 'data', delay: 1.4 },
        ],
      },
      metrics: { Stage: 'Faulting in', Elapsed: '1.6 ms', 'Page faults': '~120' },
    },
    {
      label: 'Syscalls',
      tag: 'example',
      title: 'Asking the kernel for help: syscalls',
      body:
        'Your app wants to print “Hello” on the screen. Apps aren’t allowed to touch the screen directly. So it makes a **system call** (a polite request to the kernel), here `write()`. The kernel checks it, sends the text to the terminal, and returns to the app. Opening files and using the network work the same way.',
      analogy: 'An actor can’t work the stage lights themselves. They signal the crew, and the crew flips the switch for them.',
      deeper:
        '`printf` buffers in libc and eventually calls `write(1, "Hello\\n", 6)`. The `syscall` instruction switches to kernel mode; the kernel validates the fd and buffer, then passes the bytes to the TTY/pseudo-terminal driver, and the terminal emulator draws them.\n\nWatch every call with `strace ./app` (you’ll see `execve`, `mmap`, `openat`, `write`, `exit_group`), or `strace -c` for counts. Windows: Process Monitor; macOS: `dtruss`.',
      scene: {
        active: ['child', 'term'],
        hot: ['child-term'],
        packets: [{ path: ['child', 'term'], label: 'write("Hello")', tone: 'res' }],
        notes: [{ at: 'term', text: 'Hello', tone: 'ok', pos: 'bottom' }],
      },
      metrics: { Stage: 'Doing I/O', Elapsed: '2.0 ms' },
    },
    {
      label: 'Exit',
      tag: 'concept',
      title: 'The final bow: exit',
      body:
        'When `main` finishes, the program calls `exit(0)`. The number 0 means “all went well”. The kernel frees its memory, closes its files and removes it from the run queue. It keeps one tiny note: the exit number. The shell picks that up, and shows you a fresh prompt.',
      analogy: 'The actors bow, the set is packed away, and the stage manager writes “show went fine” in the logbook before the next show.',
      deeper:
        '`exit()` runs `atexit` handlers and flushes stdio, then `exit_group()` tears down the address space, closes fds and releases locks. The process becomes a **zombie** holding only its exit status and resource usage until the parent calls `wait()`/`waitpid()`; then it is reaped. If the parent dies first, the child is re-parented to `init`/`systemd`.\n\nIn bash, `echo $?` prints the status. By convention 0 = success; 128+N means killed by signal N (e.g. 137 = `SIGKILL`).',
      scene: {
        dim: ['loader', 'libc', 'queue', 'cpu', 'ram', 'exe'],
        active: ['shell', 'child'],
        hot: ['shell-child'],
        packets: [{ path: ['child', 'shell'], label: 'exit(0) → wait()', tone: 'ok' }],
      },
      metrics: { Stage: 'Exited (0)', Elapsed: '2.4 ms' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- The shell uses **fork** to copy itself and **exec** to become your app.\n- The kernel **maps** the file into memory, as a plan.\n- The **dynamic loader** connects shared libraries.\n- The **scheduler** gives it CPU time, and **page faults** load code as needed.\n- **Syscalls** do the I/O, and **exit** cleans up.',
      deeper:
        '- `fork()` (COW) + `execve()`; Windows uses `CreateProcess()`.\n- ELF/PE/Mach-O headers describe segments; the kernel creates VMAs (with ASLR) without reading the data.\n- `ld.so` maps `DT_NEEDED` libraries, relocates, fills GOT/PLT, runs constructors, jumps to `_start`.\n- Runnable task → scheduler → demand paging via minor/major page faults.\n- Syscalls cross into the kernel for I/O; `exit_group()` → zombie → reaped by `wait()`.\n\nTry it: `strace -f -tt bash -c ./app` shows the whole story with timestamps.',
      scene: { active: ['shell', 'child', 'kernel', 'loader', 'cpu', 'ram'] },
    },
  ],
  devNotes: [
    '`strace -f -e trace=process,memory ./app` shows fork/exec/mmap; `ltrace` shows library calls; `ldd` lists shared-library dependencies.',
    'Slow startup? Measure with `perf stat` and `LD_DEBUG=statistics`; many shared libraries and lazy symbol binding add milliseconds. Static linking or prelinking trades disk size for startup time.',
    'Mark fds you don’t want inherited across `exec` with `O_CLOEXEC`; leaked descriptors are a classic security and resource bug.',
    'Always `wait()` for children (or handle `SIGCHLD`); otherwise they pile up as zombies with `Z` state in `ps`.',
  ],
  interview: [
    {
      q: 'What happens when you type `./app` in a Linux shell?',
      a: 'The shell parses the command and calls `fork()`, creating a copy-on-write child. The child calls `execve()`; the kernel checks permissions, reads the ELF headers, builds a new address space (VMAs for code, data, stack, with ASLR) and starts the dynamic loader, which maps shared libraries and resolves symbols before jumping to `_start`/`main`. The scheduler runs it, page faults load code on demand, syscalls perform I/O, and on `exit` the parent reaps it with `wait()`.',
    },
    {
      q: 'Why does Unix split process creation into fork and exec?',
      a: 'Between `fork()` and `exec()` the child can set up its own environment with normal code: redirect file descriptors (pipes, `>` files), change directory, drop privileges, set resource limits or join namespaces. That makes shells and supervisors simple and flexible. The cost is avoided by copy-on-write, and `posix_spawn()`/`vfork()` exist for the fast path. Windows instead uses one `CreateProcess()` call with many parameters.',
    },
    {
      q: 'What is the difference between a minor and a major page fault?',
      a: 'Both occur when a virtual page has no valid mapping. In a **minor** fault the data is already in RAM (e.g. in the page cache or a shared library page), so the kernel only updates the page table, taking about a microsecond. In a **major** fault the kernel must read from disk or swap first, costing tens of microseconds on NVMe to milliseconds on HDDs.',
    },
    {
      q: 'What is a zombie process?',
      a: 'A process that has exited but whose parent has not yet called `wait()`. Its memory and files are already released; only the PID and exit status remain in the process table. Zombies are harmless in small numbers but can exhaust PIDs if a buggy parent never reaps them. Killing the parent re-parents them to init/systemd, which reaps them.',
    },
  ],
  pitfalls: [
    'Thinking `exec` loads the whole program into RAM: it only maps it; pages arrive lazily on first access.',
    'Assuming `fork()` copies all memory: copy-on-write shares pages until someone writes.',
    'Forgetting that a statically linked binary has no dynamic loader step, and a missing `.so` shows up as a confusing “not found” error at exec time.',
  ],
};

const chapter: Chapter = {
  id: 'os-io',
  num: 9,
  title: 'I/O & Devices',
  blurb: 'How the OS talks to keyboards, disks and other devices with interrupts, drivers and DMA, and how all the pieces work together to run a program.',
  lessons: [interrupts, dmaDrivers, runAProgram],
  quiz: [
    {
      q: 'Why does a modern OS use interrupts instead of polling for a keyboard?',
      options: [
        'Interrupts make the keyboard type faster',
        'The CPU can do useful work and only react when a key is actually pressed',
        'Polling is not possible on modern CPUs',
        'Interrupts use less memory than polling',
      ],
      answer: 1,
      explain: 'Polling burns CPU time asking a slow device again and again. An interrupt lets the device signal the CPU only when something happens.',
    },
    {
      q: 'An interrupt handler needs to process a large amount of data from a network card. What is the best design?',
      options: [
        'Do all the work in the hard IRQ handler with interrupts disabled',
        'Make the CPU poll the card forever',
        'Do the minimum in the top half and defer the heavy work to a bottom half (softirq, workqueue or threaded IRQ)',
        'Restart the network card after each packet',
      ],
      answer: 2,
      explain: 'The top half must be short to keep interrupt latency low. Heavy processing runs later in a bottom half with interrupts enabled.',
    },
    {
      q: 'What makes preemptive multitasking possible, so a program stuck in an infinite loop cannot freeze the system?',
      options: [
        'The timer interrupt, which regularly hands control back to the kernel’s scheduler',
        'The page cache',
        'DMA transfers',
        'Dynamic linking',
      ],
      answer: 0,
      explain: 'The timer fires every few milliseconds, entering the kernel even if the program never makes a syscall, so the scheduler can switch tasks.',
    },
    {
      q: 'What does DMA allow?',
      options: [
        'Programs to access hardware without the kernel',
        'The CPU to run two programs in one instruction',
        'Files to be compressed on disk',
        'A device to copy data to or from RAM itself, without the CPU moving every byte',
      ],
      answer: 3,
      explain: 'With Direct Memory Access the device masters the bus and transfers whole buffers, then raises an interrupt when done.',
    },
    {
      q: '`free -h` shows 7.8 GiB in “buff/cache” and 10 GiB “available” on a 16 GiB machine. What should you conclude?',
      options: [
        'There is a memory leak and the server needs a reboot',
        'The kernel is caching file data in spare RAM, which it will release when apps need it',
        'Swap is full',
        'The disk is failing',
      ],
      answer: 1,
      explain: 'The page cache uses otherwise idle RAM to speed up file access. Most of it is reclaimable and counted as available.',
    },
    {
      q: 'In the `fork` + `exec` model, what does `execve()` do?',
      options: [
        'Creates a brand-new process with a new PID',
        'Waits for a child process to finish',
        'Replaces the current process’s program with a new one, keeping the same PID',
        'Copies all of the parent’s memory to the child',
      ],
      answer: 2,
      explain: '`fork()` creates the new process; `execve()` discards its old address space and loads the new program into it under the same PID.',
    },
    {
      q: 'A program starts noticeably faster the second time you run it. What is the most likely reason?',
      options: [
        'The CPU has learned the program',
        'The program file was defragmented',
        'The scheduler gives returning programs higher priority',
        'Its code pages are still in the page cache, so page faults are minor instead of major',
      ],
      answer: 3,
      explain: 'Executables are loaded lazily through page faults. On a second run the pages are usually already cached in RAM, so no disk reads are needed.',
    },
  ],
  terms: {
    IRQ: { full: 'Interrupt Request', desc: 'A numbered hardware signal a device uses to ask the CPU for attention.' },
    ISR: { full: 'Interrupt Service Routine', desc: 'The kernel function that runs when a particular interrupt fires; also called an interrupt handler.' },
    IDT: { full: 'Interrupt Descriptor Table', desc: 'The x86 table that maps each interrupt or exception vector to its handler.' },
    APIC: { full: 'Advanced Programmable Interrupt Controller', desc: 'x86 hardware that routes device interrupts to CPU cores and provides a per-core timer.' },
    MSI: { full: 'Message Signaled Interrupts', desc: 'PCIe devices signal interrupts by writing a small message to a special memory address instead of using a wire.' },
    DPC: { full: 'Deferred Procedure Call', desc: 'Windows mechanism for running the slower part of interrupt handling later, like a Linux bottom half.' },
    NAPI: { full: 'New API (Linux networking)', desc: 'Linux network drivers switch from interrupts to polling while traffic is heavy.' },
    DPDK: { full: 'Data Plane Development Kit', desc: 'Libraries for very fast packet processing by polling network cards from user space.' },
    DMA: { full: 'Direct Memory Access', desc: 'A device copies data to or from RAM itself, without the CPU moving each byte.' },
    MMIO: { full: 'Memory-Mapped I/O', desc: 'Device registers appear at memory addresses, so normal loads and stores talk to the device.' },
    PIO: { full: 'Programmed I/O', desc: 'The CPU moves every word of data between a device and memory itself.' },
    IOMMU: { full: 'Input-Output Memory Management Unit', desc: 'Translates and restricts the memory addresses devices may access with DMA.' },
    NVMe: { full: 'Non-Volatile Memory Express', desc: 'A fast storage protocol for SSDs over PCIe using many parallel command queues.' },
    PCIe: { full: 'Peripheral Component Interconnect Express', desc: 'The high-speed bus that connects GPUs, SSDs and network cards to the CPU.' },
    BAR: { full: 'Base Address Register', desc: 'A PCIe setting that tells the system where a device’s registers appear in the address space.' },
    SSD: { full: 'Solid-State Drive', desc: 'Storage made of flash memory chips with no moving parts.' },
    HDD: { full: 'Hard Disk Drive', desc: 'Storage that uses spinning magnetic platters and a moving head.' },
    RAM: { full: 'Random-Access Memory', desc: 'The computer’s fast, temporary working memory; its contents vanish when power is lost.' },
    VFS: { full: 'Virtual File System', desc: 'The kernel layer that gives all filesystems one common interface.' },
    ELF: { full: 'Executable and Linkable Format', desc: 'The file format for programs and shared libraries on Linux and most Unix systems.' },
    PE: { full: 'Portable Executable', desc: 'The file format for Windows programs (.exe) and libraries (.dll).' },
    PID: { full: 'Process ID', desc: 'A number the OS gives each process to identify it.' },
    COW: { full: 'Copy-On-Write', desc: 'Memory is shared until someone writes to it; only then is a private copy made.' },
    VMA: { full: 'Virtual Memory Area', desc: 'A Linux kernel record describing one contiguous region of a process’s address space.' },
    GOT: { full: 'Global Offset Table', desc: 'A table in a program that holds the real addresses of shared-library functions and data.' },
    PLT: { full: 'Procedure Linkage Table', desc: 'Small stubs a program calls to reach shared-library functions through the GOT.' },
    ASLR: { full: 'Address Space Layout Randomization', desc: 'Places code, libraries, heap and stack at random addresses each run to make attacks harder.' },
    EEVDF: { full: 'Earliest Eligible Virtual Deadline First', desc: 'The default Linux CPU scheduler since kernel 6.6, replacing CFS.' },
    TTY: { full: 'Teletypewriter (terminal device)', desc: 'The kernel’s terminal device that connects programs to a text console or terminal window.' },
  },
};

export default chapter;
